/* =====================================================================
   BYTEBEAT: ДВИЖОК (js/bytebeat-worker.js)
   ---------------------------------------------------------------------
   Работает в Web Worker, поэтому кривая формула (бесконечный цикл, тяжёлый расчёт) не вешает страницу:
   главный поток просто убивает воркер по таймауту. Из воркера нет доступа к DOM, куки, localStorage.
   Тот же файл можно подключить в Node (module.exports) — так проверяются мелодии.

   Сообщения в воркер:
     {cmd:"compile", code, mode}                     → {ev:"compiled", ok, error}
     {cmd:"render", id, n, t0, step}                 → {ev:"chunk", id, buf:Float32Array(n)}  (sample i: t = floor(t0 + i*step))
     {cmd:"wav", id, seconds, rate}                  → {ev:"progress", p} … {ev:"wav", id, bytes:Uint8Array}
   Режимы: "byte" (0..255), "signed" (-128..127), "float" (-1..1).
   ===================================================================== */
(function () {
  "use strict";

  /* всё из Math доступно в формуле без префикса: sin(t), pow(2, x), PI ... */
  const MATH_NAMES = ["abs", "acos", "acosh", "asin", "asinh", "atan", "atan2", "atanh", "cbrt", "ceil", "clz32", "cos", "cosh", "exp", "expm1", "floor", "fround", "hypot", "imul", "log", "log10", "log1p", "log2", "max", "min", "pow", "random", "round", "sign", "sin", "sinh", "sqrt", "tan", "tanh", "trunc", "PI", "E"];
  const MATH_VALS = MATH_NAMES.map((k) => Math[k]);
  const RESERVED = new Set(["t", "Math", "var", "let", "const", "function", "return", "if", "else", "for", "while", "do", "new", "typeof", "in", "of", "true", "false", "null", "undefined", "this", "case", "switch", "break", "continue", "void", "delete", "instanceof"]);

  /* убираем комментарии и строки, чтобы искать присваивания только в настоящем коде */
  const stripCode = (src) => src
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\/\/[^\n]*/g, " ")
    .replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`/g, '""');

  /* имена, которым формула что-то присваивает (s=..., step=..., acc+=...), объявляем как var сами */
  const assigned = (src) => {
    const code = stripCode(src), out = new Set();
    const re = /(?:^|[^\w$.])([A-Za-z_$][\w$]*)\s*(?:\*\*|>>>|<<|>>|[-+*/%&|^])?=(?![=>])/g;
    let m;
    while ((m = re.exec(code))) { const n = m[1]; if (!RESERVED.has(n)) out.add(n); }
    /* x++ / ++x */
    const re2 = /(?:^|[^\w$.])([A-Za-z_$][\w$]*)\s*(?:\+\+|--)|(?:\+\+|--)\s*([A-Za-z_$][\w$]*)/g;
    while ((m = re2.exec(code))) { const n = m[1] || m[2]; if (n && !RESERVED.has(n)) out.add(n); }
    return [...out];
  };

  /* Компиляция: сначала как выражение (классический bytebeat), если не вышло — как тело функции с return */
  const compile = (code) => {
    const vars = assigned(code), decl = vars.length ? "var " + vars.join(",") + ";" : "";
    const make = (body) => new Function(...MATH_NAMES, "return function(t){" + body + "};")(...MATH_VALS);
    let fn, err = null;
    try { fn = make(decl + "return (\n" + code + "\n);"); }
    catch (e1) {
      if (!(e1 instanceof SyntaxError)) throw e1;
      try { fn = make(decl + "\n" + code + "\n"); } catch (e2) { err = e1; }
    }
    if (err) throw err;
    return fn;
  };

  const toSample = (v, mode) => {
    if (typeof v !== "number") {
      if (v && typeof v === "object" && v.length) { let s = 0; for (let i = 0; i < v.length; i++) s += +v[i] || 0; v = s / v.length; }
      else v = +v;
    }
    if (v !== v) return 0;
    if (mode === "float") return v > 1 ? 1 : v < -1 ? -1 : v;
    if (mode === "signed") return (((v + 128) & 255) - 128) / 128;
    return ((v & 255) - 128) / 128;
  };

  /* для WAV: исходное целое значение 0..255 (byte/signed) или float */
  const toByte = (v, mode) => {
    if (typeof v !== "number") v = +v || 0;
    if (v !== v) return 128;
    if (mode === "signed") return (v + 128) & 255;
    return v & 255;
  };

  const wavHeader = (frames, rate, bits) => {
    const bps = bits / 8, dataLen = frames * bps, buf = new ArrayBuffer(44), dv = new DataView(buf);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    w(0, "RIFF"); dv.setUint32(4, 36 + dataLen, true); w(8, "WAVE"); w(12, "fmt "); dv.setUint32(16, 16, true);
    dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, rate, true); dv.setUint32(28, rate * bps, true);
    dv.setUint16(32, bps, true); dv.setUint16(34, bits, true); w(36, "data"); dv.setUint32(40, dataLen, true);
    return new Uint8Array(buf);
  };

  const api = { compile, toSample, toByte, wavHeader, assigned, MATH_NAMES };

  /* ——— воркер ——— */
  if (typeof self !== "undefined" && typeof importScripts === "function") {
    let fn = null, mode = "byte", rtErr = false;

    const safe = (t) => {
      try { return fn(t); }
      catch (e) { if (!rtErr) { rtErr = true; self.postMessage({ ev: "rt-error", error: String(e && e.message || e) }); } return 0; }
    };

    self.onmessage = (e) => {
      const m = e.data;
      if (m.cmd === "compile") {
        mode = m.mode || "byte"; rtErr = false;
        try {
          const f = compile(m.code);
          /* пробный прогон: ловим ReferenceError и «формула ничего не вернула» сразу */
          const probe = f(0);
          if (probe === undefined) throw new Error("формула ничего не вернула: в конце нужно выражение или return");
          fn = f; self.postMessage({ ev: "compiled", ok: true });
        } catch (err) { self.postMessage({ ev: "compiled", ok: false, error: String(err && err.message || err) }); }
        return;
      }
      if (m.cmd === "render") {
        const out = new Float32Array(m.n);
        if (fn) { let last = -1, v = 0; for (let i = 0; i < m.n; i++) { const t = Math.floor(m.t0 + i * m.step); if (t !== last) { v = toSample(safe(t), mode); last = t; } out[i] = v; } }
        self.postMessage({ ev: "chunk", id: m.id, buf: out }, [out.buffer]);
        return;
      }
      if (m.cmd === "wav") {
        if (!fn) { self.postMessage({ ev: "wav", id: m.id, bytes: null }); return; }
        const frames = Math.floor(m.seconds * m.rate), bits = mode === "float" ? 16 : 8, hdr = wavHeader(frames, m.rate, bits);
        const data = new Uint8Array(frames * (bits / 8));
        const dv = new DataView(data.buffer);
        for (let t = 0; t < frames; t++) {
          if (bits === 8) data[t] = toByte(safe(t), mode);
          else dv.setInt16(t * 2, Math.round(toSample(safe(t), mode) * 32767), true);
          if ((t & 0x3ffff) === 0 && t) self.postMessage({ ev: "progress", id: m.id, p: t / frames });
        }
        const all = new Uint8Array(hdr.length + data.length); all.set(hdr, 0); all.set(data, hdr.length);
        self.postMessage({ ev: "wav", id: m.id, bytes: all }, [all.buffer]);
      }
    };
  } else if (typeof module !== "undefined") module.exports = api;
})();
