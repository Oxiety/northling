/* =====================================================================
   BYTEBEAT-СТУДИЯ (js/bytebeat.js) — программа на рабочем столе «Интерактивной»
   ---------------------------------------------------------------------
   Bytebeat — музыка из одной формулы: t растёт на единицу на каждый сэмпл, результат — звук.
   Что умеет окно:
     · готовые мелодии из data/bytebeat.json (правятся там же; поля: id, name, by, rate, mode, len, desc, code);
     · свои мелодии: «Сохранить» кладёт их в localStorage (northling-bytebeat), список «Мои»;
     · живая правка: пока играет, формула перекомпилируется на лету, t не сбрасывается;
     · осциллограф и спектр, громкость, частота дискретизации, режимы byte / signed / float;
     · экспорт в .wav (8 бит для byte/signed, 16 бит для float).
   Формулы считаются в Web Worker (js/bytebeat-worker.js): зависший цикл не вешает страницу.
   Подключается в toys.js как программа «bytebeat» (APPS) и значок tk-bytebeat в ICONS.
   ===================================================================== */
(() => {
  "use strict";
  const VER = (document.currentScript && document.currentScript.src.split("?")[1]) || "";
  const WORKER_URL = () => new URL("js/bytebeat-worker.js" + (VER ? "?" + VER : ""), document.baseURI).href;
  const KEY = "northling-bytebeat", KEY_VOL = "northling-bytebeat-vol";
  const RATES = [8000, 11025, 16000, 22050, 32000, 44100, 48000];
  const MODES = [["byte", "Bytebeat (0–255)"], ["signed", "Signed (−128…127)"], ["float", "Floatbeat (−1…1)"]];
  const STARTER = `// Твоя формула. t — номер сэмпла, он растёт сам.
// Результат: число 0–255 (режим Bytebeat). Меняй цифры и жми Ctrl+Enter.
t*8*[1,1.25,1.5,1.875][t>>11&3]&128`;
  const AHEAD = 0.35, AHEAD_HIDDEN = 1.6, CHUNK = 0.12, WATCHDOG = 3500;

  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmtTime = (sec) => { sec = Math.max(0, Math.floor(sec)); return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0"); };
  const uid = () => "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

  /* ——— свои мелодии ——— */
  const loadMine = () => { try { const d = JSON.parse(localStorage.getItem(KEY) || "{}"); return Array.isArray(d.mine) ? d.mine.filter((m) => m && typeof m.code === "string") : []; } catch (_) { return []; } };
  const saveMine = (mine) => { try { localStorage.setItem(KEY, JSON.stringify({ mine })); return true; } catch (_) { return false; } };

  let presetsP = null;
  const loadPresets = () => presetsP || (presetsP = fetch("data/bytebeat.json", { cache: "no-cache" }).then((r) => r.ok ? r.json() : {}).catch(() => ({})).then((d) => (d && Array.isArray(d.presets) ? d.presets : [])));

  const HELP = `<h4>Как это работает</h4>
<p><b>t</b> — номер текущего сэмпла: 0, 1, 2… Формула считается на каждый сэмпл, результат и есть звук. Частота дискретизации (8000, 32000…) говорит, сколько раз в секунду t растёт на единицу.</p>
<h4>Что можно писать</h4>
<ul>
<li>Обычное выражение. Несколько действий — через запятую, последнее значение и есть звук: <code>a=t/8000, b=sin(a*400), b*127+128</code>.</li>
<li>Переменные объявлять не надо: всё, чему ты присваиваешь, студия объявит сама.</li>
<li>Функции Math работают без префикса: <code>sin cos pow floor abs min max sqrt random PI</code> и остальные.</li>
<li>Побитовые операторы: <code>&amp; | ^ &lt;&lt; &gt;&gt; ~</code>. Именно они делают bytebeat-звук грязным и классным.</li>
<li>Стрелочные функции тоже можно: <code>f=(x)=>sin(x*.05)*40</code>. Так делается эхо: <code>f(t)+f(t-9000)*.5</code>.</li>
<li>Комментарии <code>// такие</code> и <code>/* такие */</code> разрешены.</li>
<li>Если пишешь несколько строк с <code>var</code> и циклами, в конце поставь <code>return …;</code></li>
</ul>
<h4>Режимы</h4>
<ul>
<li><b>Bytebeat</b>: берётся остаток от деления на 256, 128 — тишина. Классика.</li>
<li><b>Signed</b>: то же самое, но ноль в середине (−128…127).</li>
<li><b>Floatbeat</b>: ждёт числа от −1 до 1, обрезает всё, что больше.</li>
</ul>
<h4>Ноты</h4>
<p>Чтобы получить ноту <i>f</i> Гц, возьми <code>t*f*256/rate&amp;128</code> — это квадратная волна. Для пилы убери <code>&amp;128</code>, оставь <code>&amp;255</code>. Октава вверх — частота ×2, полутон — ×1.0595 (<code>pow(2,n/12)</code>).</p>
<h4>Клавиши</h4>
<p><kbd>Ctrl</kbd>+<kbd>Enter</kbd> — перекомпилировать и играть, <kbd>Tab</kbd> в редакторе — отступ. Всё работает у тебя в браузере, ничего никуда не отправляется.</p>`;

  const build = (body, ctx) => {
    body.classList.add("ap-bb");
    const C = {
      mine: loadMine(), presets: [],
      cur: { kind: "new", id: "", name: "Без названия", by: "", rate: 8000, mode: "byte", code: STARTER, len: 30, desc: "" },
      playing: false, dirty: false, compiled: false, gen: 0, inflight: false,
      tPos: 0, nextTime: 0, sources: [], ac: null, nodes: null, worker: null, wdog: 0, pump: 0, raf: 0, dead: false, compileTimer: 0, exportW: null
    };
    body.innerHTML = `
<div class="bb-bar">
  <button type="button" class="btn sm primary" data-a="play" aria-label="Играть">▶ Играть</button>
  <button type="button" class="btn sm" data-a="stop" aria-label="Стоп">■ Стоп</button>
  <button type="button" class="btn sm" data-a="rew" title="Вернуть t в ноль">⟲ сначала</button>
  <label class="bb-f">Частота <select data-k="rate">${RATES.map((r) => `<option value="${r}">${r} Гц</option>`).join("")}</select></label>
  <label class="bb-f">Режим <select data-k="mode">${MODES.map((m) => `<option value="${m[0]}">${m[1]}</option>`).join("")}</select></label>
  <label class="bb-f bb-vol"><span title="Громкость" aria-hidden="true">🔊</span><input type="range" min="0" max="100" value="55" data-k="vol" aria-label="Громкость"></label>
</div>
<div class="bb-main">
  <aside class="bb-list" aria-label="Мелодии"><h4>Мелодии</h4><ul data-l="presets"></ul><h4>Мои</h4><ul data-l="mine"></ul><button type="button" class="btn sm" data-a="new">＋ Новая</button></aside>
  <section class="bb-ed">
    <div class="bb-name"><input type="text" data-k="name" maxlength="48" spellcheck="false" aria-label="Название мелодии"><span class="bb-by"></span></div>
    <p class="bb-desc"></p>
    <textarea data-k="code" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Формула"></textarea>
    <div class="bb-status" role="status"><i></i><span>…</span></div>
    <div class="bb-scopebox"><canvas class="bb-scope" aria-label="Осциллограф"></canvas><div class="bb-clock">t = 0 · 0:00</div></div>
    <div class="bb-foot">
      <button type="button" class="btn sm" data-a="save">💾 Сохранить</button>
      <button type="button" class="btn sm" data-a="copy">⧉ Копировать код</button>
      <button type="button" class="btn sm" data-a="del" hidden>🗑 Удалить</button>
      <span class="bb-sp"></span>
      <label class="bb-f">WAV, сек <input type="number" min="1" max="300" value="30" data-k="len"></label>
      <button type="button" class="btn sm" data-a="wav">⬇ .wav</button>
      <button type="button" class="btn sm ghost" data-a="help" aria-pressed="false">? Справка</button>
    </div>
  </section>
</div>
<div class="bb-help" hidden>${HELP}</div>`;

    const $ = (s) => body.querySelector(s), $$ = (s) => [...body.querySelectorAll(s)];
    const el = {
      rate: $('[data-k=rate]'), mode: $('[data-k=mode]'), vol: $('[data-k=vol]'), name: $('[data-k=name]'), code: $('[data-k=code]'), len: $('[data-k=len]'),
      by: $(".bb-by"), desc: $(".bb-desc"), status: $(".bb-status"), scope: $(".bb-scope"), clock: $(".bb-clock"), play: $('[data-a=play]'),
      lp: $('[data-l=presets]'), lm: $('[data-l=mine]'), del: $('[data-a=del]'), help: $(".bb-help"), helpBtn: $('[data-a=help]')
    };
    try { const v = parseInt(localStorage.getItem(KEY_VOL), 10); if (v >= 0 && v <= 100) el.vol.value = v; } catch (_) {}

    /* ——— статус ——— */
    const setStatus = (kind, text) => { el.status.dataset.k = kind; el.status.lastElementChild.textContent = text; };
    const okText = () => `формула в порядке · ${C.cur.rate} Гц · ${C.cur.mode === "float" ? "float" : "8 бит"}`;

    /* ——— воркер ——— */
    const spawn = () => {
      try { C.worker = new Worker(WORKER_URL()); } catch (e) { C.worker = null; setStatus("err", "браузер не дал запустить воркер: " + (e && e.message || e)); return; }
      C.worker.onmessage = onMsg;
      C.worker.onerror = (e) => { setStatus("err", "воркер упал: " + (e && e.message || "неизвестная ошибка")); };
    };
    const killWorker = () => { clearTimeout(C.wdog); if (C.worker) { C.worker.onmessage = null; C.worker.terminate(); C.worker = null; } C.inflight = false; };
    const hang = (what) => {
      killWorker(); hardStop(); C.compiled = false;
      setStatus("err", what + " не уложилась в " + WATCHDOG / 1000 + " с. Похоже на бесконечный цикл или слишком тяжёлую формулу.");
      spawn();
    };
    const armDog = (what) => { clearTimeout(C.wdog); C.wdog = setTimeout(() => hang(what), WATCHDOG); };

    const compile = () => {
      clearTimeout(C.compileTimer);
      if (!C.worker) spawn(); if (!C.worker) return;
      C.compiled = false; C.gen++; C.inflight = false;
      setStatus("wait", "компилирую…");
      armDog("Компиляция");
      C.worker.postMessage({ cmd: "compile", code: C.cur.code, mode: C.cur.mode });
    };
    const compileSoon = () => { clearTimeout(C.compileTimer); C.compileTimer = setTimeout(compile, 380); };

    function onMsg(e) {
      const m = e.data;
      if (m.ev === "compiled") {
        clearTimeout(C.wdog);
        if (m.ok) { C.compiled = true; setStatus("ok", okText()); if (C.playing) { startPump(); } }
        else { C.compiled = false; setStatus("err", m.error || "ошибка"); }
      } else if (m.ev === "rt-error") {
        setStatus("err", "ошибка во время расчёта: " + m.error);
      } else if (m.ev === "chunk") {
        clearTimeout(C.wdog); C.inflight = false;
        if (m.id !== C.gen || !C.playing || !C.ac) return;
        const ac = C.ac, n = m.buf.length, buf = ac.createBuffer(1, n, ac.sampleRate);
        buf.copyToChannel(m.buf, 0);
        const src = ac.createBufferSource(); src.buffer = buf; src.connect(C.nodes.in);
        const at = Math.max(C.nextTime, ac.currentTime + 0.02);
        src.start(at); C.nextTime = at + n / ac.sampleRate;
        C.sources.push(src); src.onended = () => { const i = C.sources.indexOf(src); if (i >= 0) C.sources.splice(i, 1); src.disconnect(); };
        C.tPos += n * (C.cur.rate / ac.sampleRate);
        tick();
      }
    }

    /* ——— звук ——— */
    const ensureAudio = () => {
      if (C.ac) return true;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { setStatus("err", "этот браузер не умеет Web Audio"); return false; }
      try {
        const ac = new AC({ latencyHint: "interactive" });
        const inp = ac.createGain(), hp = ac.createBiquadFilter(), gain = ac.createGain(), an = ac.createAnalyser(), mute = ac.createGain();
        hp.type = "highpass"; hp.frequency.value = 22; /* убирает постоянную составляющую 8-битного сигнала */
        an.fftSize = 1024; an.smoothingTimeConstant = .72; mute.gain.value = 0;
        /* осциллограф смотрит сигнал до регулятора громкости, чтобы картинка не зависела от ползунка */
        inp.connect(hp); hp.connect(gain); gain.connect(ac.destination); hp.connect(an); an.connect(mute); mute.connect(ac.destination);
        C.ac = ac; C.nodes = { in: inp, gain, an };
        applyVol();
      } catch (err) { setStatus("err", "не удалось включить звук: " + (err && err.message || err)); return false; }
      return true;
    };
    const applyVol = () => { if (C.nodes) C.nodes.gain.gain.value = Math.pow(el.vol.value / 100, 1.6) * 0.9; };
    const startPump = () => {
      clearInterval(C.pump);
      C.pump = setInterval(pump, 40); pump();
    };
    const pump = () => {
      if (!C.playing || !C.compiled || !C.worker || C.inflight || !C.ac) return;
      const ahead = document.hidden ? AHEAD_HIDDEN : AHEAD;
      if (C.nextTime - C.ac.currentTime > ahead) return;
      const n = Math.round(C.ac.sampleRate * (document.hidden ? 0.4 : CHUNK));
      C.inflight = true; armDog("Расчёт звука");
      C.worker.postMessage({ cmd: "render", id: C.gen, n, t0: C.tPos, step: C.cur.rate / C.ac.sampleRate });
    };
    /* перейти на новое место/скорость: фиксируем реально сыгранный t, выкидываем запланированный звук */
    const settle = () => { if (C.playing && C.ac) { C.tPos = tNow(); C.gen++; C.inflight = false; C.nextTime = 0; dropSources(); } };
    const dropSources = () => { C.sources.forEach((s) => { s.onended = null; try { s.stop(); } catch (_) {} try { s.disconnect(); } catch (_) {} }); C.sources = []; };
    const pauseSite = () => { try { const p = window.NL && window.NL.player; if (p && p.playing) p.toggle(); } catch (_) {} };

    const play = () => {
      if (!ensureAudio()) return;
      pauseSite();
      C.ac.resume && C.ac.resume();
      C.playing = true; C.nextTime = 0; C.gen++; C.inflight = false; dropSources();
      /* t в начале «буфера»: восстанавливаем реальный t по тому, что уже сыграно */
      el.play.textContent = "⏸ Пауза"; el.play.setAttribute("aria-label", "Пауза");
      if (!C.compiled) compile(); else startPump();
      loop();
    };
    const pausePlay = () => {
      if (!C.playing) return;
      /* вычитаем то, что запланировано, но ещё не сыграно, чтобы продолжить с того же места */
      if (C.ac) C.tPos = Math.max(0, C.tPos - Math.max(0, C.nextTime - C.ac.currentTime) * C.cur.rate);
      C.playing = false; C.gen++; C.inflight = false; clearInterval(C.pump); clearTimeout(C.wdog); dropSources();
      el.play.textContent = "▶ Играть"; el.play.setAttribute("aria-label", "Играть");
      tick(true);
    };
    const hardStop = () => { pausePlay(); C.tPos = 0; tick(true); };
    const rewind = () => {
      C.tPos = 0;
      if (C.playing) { C.gen++; C.inflight = false; C.nextTime = 0; dropSources(); }
      tick(true);
    };

    /* ——— часы и осциллограф ——— */
    const tNow = () => {
      if (!C.playing || !C.ac) return C.tPos;
      return Math.max(0, C.tPos - Math.max(0, C.nextTime - C.ac.currentTime) * C.cur.rate);
    };
    const tick = (force) => {
      const t = Math.floor(tNow());
      el.clock.textContent = "t = " + t + " · " + fmtTime(t / C.cur.rate);
      if (force) draw();
    };
    const cv = el.scope, g2 = cv.getContext("2d");
    let wave = null, spec = null;
    const fit = () => {
      const r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(60, Math.round(r.width * d)), h = Math.max(40, Math.round(r.height * d));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    };
    const draw = () => {
      fit();
      const w = cv.width, h = cv.height;
      g2.clearRect(0, 0, w, h);
      const bg = g2.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#1a1050"); bg.addColorStop(1, "#0b0730");
      g2.fillStyle = bg; g2.fillRect(0, 0, w, h);
      g2.strokeStyle = "rgba(160,140,255,.14)"; g2.lineWidth = 1; g2.beginPath();
      for (let i = 1; i < 8; i++) { const x = Math.round(w * i / 8) + .5; g2.moveTo(x, 0); g2.lineTo(x, h); }
      for (let i = 1; i < 4; i++) { const y = Math.round(h * i / 4) + .5; g2.moveTo(0, y); g2.lineTo(w, y); }
      g2.stroke();
      const an = C.nodes && C.nodes.an;
      if (an && C.playing) {
        if (!wave) { wave = new Uint8Array(an.fftSize); spec = new Uint8Array(an.frequencyBinCount); }
        an.getByteFrequencyData(spec); an.getByteTimeDomainData(wave);
      } else if (wave) { wave.fill(128); spec.fill(0); }
      if (spec) {
        const bars = 48, bw = w / bars;
        for (let i = 0; i < bars; i++) {
          const k = Math.floor(Math.pow(i / bars, 1.8) * spec.length * 0.7), v = spec[k] / 255;
          const bh = v * h * .9, x = i * bw;
          const gr = g2.createLinearGradient(0, h, 0, h - bh); gr.addColorStop(0, "rgba(255,90,200,.55)"); gr.addColorStop(1, "rgba(120,210,255,.25)");
          g2.fillStyle = gr; g2.fillRect(x + 1, h - bh, Math.max(1, bw - 2), bh);
        }
      }
      g2.lineWidth = Math.max(1.5, w / 420); g2.lineJoin = "round"; g2.strokeStyle = "#8ff7ff"; g2.shadowColor = "#4fe3ff"; g2.shadowBlur = 8;
      g2.beginPath();
      if (wave) { const n = wave.length, step = Math.max(1, Math.floor(n / w * 2)); let first = true; for (let i = 0; i < n; i += step) { const x = i / (n - 1) * w, y = (1 - wave[i] / 255) * h; if (first) { g2.moveTo(x, y); first = false; } else g2.lineTo(x, y); } }
      else { g2.moveTo(0, h / 2); g2.lineTo(w, h / 2); }
      g2.stroke(); g2.shadowBlur = 0;
    };
    const loop = () => {
      cancelAnimationFrame(C.raf);
      const f = () => { if (C.dead) return; tick(); draw(); if (C.playing) C.raf = requestAnimationFrame(f); };
      C.raf = requestAnimationFrame(f);
    };
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => { fit(); draw(); }) : null; ro && ro.observe(cv);

    /* ——— мелодии ——— */
    const renderLists = () => {
      const row = (m, kind) => `<li><button type="button" class="bb-it${C.cur.kind === kind && C.cur.id === m.id ? " on" : ""}" data-kind="${kind}" data-id="${esc(m.id)}"><b>${esc(m.name)}</b><small>${esc(m.by || (kind === "mine" ? "моё" : ""))}${m.rate ? " · " + m.rate + " Гц" : ""}</small></button></li>`;
      el.lp.innerHTML = C.presets.map((m) => row(m, "preset")).join("") || '<li class="muted">…</li>';
      el.lm.innerHTML = C.mine.map((m) => row(m, "mine")).join("") || '<li class="muted bb-none">пока пусто: напиши формулу и нажми «Сохранить»</li>';
    };
    const showCur = () => {
      const c = C.cur;
      el.name.value = c.name; el.code.value = c.code; el.rate.value = String(c.rate); el.mode.value = c.mode;
      el.by.textContent = c.by ? "автор: " + c.by : ""; el.desc.textContent = c.desc || ""; el.desc.hidden = !c.desc;
      el.len.value = String(clamp(Math.round(c.len || 30), 1, 300));
      el.del.hidden = c.kind !== "mine";
      renderLists();
    };
    const open = (kind, id) => {
      const src = kind === "preset" ? C.presets.find((m) => m.id === id) : C.mine.find((m) => m.id === id); if (!src) return;
      C.cur = { kind, id: src.id, name: src.name, by: src.by || "", rate: src.rate || 8000, mode: src.mode || "byte", code: src.code, len: src.len || 30, desc: src.desc || "" };
      C.tPos = 0; if (C.playing) { C.nextTime = 0; dropSources(); }
      showCur(); compile(); tick(true);
    };
    const newOne = () => {
      C.cur = { kind: "new", id: "", name: "Без названия", by: "", rate: 8000, mode: "byte", code: STARTER, len: 30, desc: "" };
      C.tPos = 0; if (C.playing) { C.nextTime = 0; dropSources(); }
      showCur(); compile(); tick(true); el.code.focus();
    };
    const save = () => {
      const name = (el.name.value.trim() || "Без названия").slice(0, 48);
      const item = { name, rate: C.cur.rate, mode: C.cur.mode, code: C.cur.code, len: C.cur.len, ts: Date.now() };
      if (C.cur.kind === "mine") { const i = C.mine.findIndex((m) => m.id === C.cur.id); if (i >= 0) C.mine[i] = { ...C.mine[i], ...item }; else C.mine.push({ id: C.cur.id, ...item }); }
      else { item.id = uid(); item.by = ""; C.mine.push(item); C.cur.kind = "mine"; C.cur.id = item.id; C.cur.by = ""; C.cur.desc = ""; }
      C.cur.name = name;
      if (!saveMine(C.mine)) { setStatus("err", "браузер не дал сохранить (localStorage закрыт или переполнен)"); return; }
      showCur(); setStatus(C.compiled ? "ok" : "err", "сохранено в «Мои»");
      setTimeout(() => { if (!C.dead && C.compiled) setStatus("ok", okText()); }, 1800);
    };
    const del = () => {
      if (C.cur.kind !== "mine" || !confirm("Удалить «" + C.cur.name + "» из своих мелодий?")) return;
      C.mine = C.mine.filter((m) => m.id !== C.cur.id); saveMine(C.mine);
      if (C.presets[0]) open("preset", C.presets[0].id); else newOne();
    };
    const copy = async () => {
      try { await navigator.clipboard.writeText(C.cur.code); setStatus("ok", "код скопирован"); }
      catch (_) { el.code.select(); try { document.execCommand("copy"); setStatus("ok", "код скопирован"); } catch (__) { setStatus("err", "не удалось скопировать, выдели и скопируй вручную"); } }
      setTimeout(() => { if (!C.dead && C.compiled) setStatus("ok", okText()); }, 1800);
    };

    /* ——— экспорт .wav (отдельный воркер, плеер не трогаем) ——— */
    const exportWav = () => {
      if (C.exportW) { C.exportW.terminate(); C.exportW = null; setStatus(C.compiled ? "ok" : "err", C.compiled ? okText() : "экспорт отменён"); return; }
      if (!C.compiled) { setStatus("err", "сначала нужна рабочая формула"); return; }
      const secs = clamp(parseInt(el.len.value, 10) || 30, 1, 300), rate = C.cur.rate;
      let w; try { w = new Worker(WORKER_URL()); } catch (e) { setStatus("err", "не удалось запустить воркер"); return; }
      C.exportW = w; const btn = $('[data-a=wav]'); btn.textContent = "✕ Отмена";
      const done = () => { btn.textContent = "⬇ .wav"; C.exportW = null; w.terminate(); };
      setStatus("wait", "считаю .wav: 0%");
      w.onmessage = (e) => {
        const m = e.data;
        if (m.ev === "compiled") { if (m.ok) w.postMessage({ cmd: "wav", id: 1, seconds: secs, rate }); else { setStatus("err", m.error); done(); } }
        else if (m.ev === "progress") setStatus("wait", "считаю .wav: " + Math.round(m.p * 100) + "%");
        else if (m.ev === "wav") {
          done();
          if (!m.bytes) { setStatus("err", "не вышло посчитать"); return; }
          const a = document.createElement("a"), base = (el.name.value.trim() || "bytebeat").replace(/[^\p{L}\p{N}_-]+/gu, "_");
          a.href = URL.createObjectURL(new Blob([m.bytes], { type: "audio/wav" })); a.download = base + ".wav"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
          setStatus("ok", "готово: " + base + ".wav (" + secs + " с, " + rate + " Гц)");
        }
      };
      w.onerror = () => { setStatus("err", "экспорт упал"); done(); };
      w.postMessage({ cmd: "compile", code: C.cur.code, mode: C.cur.mode });
    };

    /* ——— события ——— */
    const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); offs.push(() => t.removeEventListener(ev, fn, o)); };
    const offs = [];
    on(body, "click", (e) => {
      const it = e.target.closest(".bb-it"); if (it) { open(it.dataset.kind, it.dataset.id); return; }
      const b = e.target.closest("[data-a]"); if (!b) return;
      const a = b.dataset.a;
      if (a === "play") { C.playing ? pausePlay() : play(); }
      else if (a === "stop") hardStop();
      else if (a === "rew") rewind();
      else if (a === "new") newOne();
      else if (a === "save") save();
      else if (a === "del") del();
      else if (a === "copy") copy();
      else if (a === "wav") exportWav();
      else if (a === "help") { const h = el.help.hidden; el.help.hidden = !h; b.setAttribute("aria-pressed", String(h)); if (h) el.help.scrollIntoView({ block: "nearest" }); }
    });
    on(el.code, "input", () => { C.cur.code = el.code.value; compileSoon(); });
    on(el.code, "keydown", (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); compile(); if (!C.playing) play(); }
      else if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); el.code.setRangeText("  ", el.code.selectionStart, el.code.selectionEnd, "end"); el.code.dispatchEvent(new Event("input")); }
      e.stopPropagation();
    });
    on(el.name, "input", () => { C.cur.name = el.name.value; });
    on(el.rate, "change", () => { settle(); C.cur.rate = +el.rate.value; setStatus(C.compiled ? "ok" : "err", C.compiled ? okText() : "…"); tick(true); });
    on(el.mode, "change", () => { settle(); C.cur.mode = el.mode.value; compile(); });
    on(el.len, "input", () => { C.cur.len = clamp(parseInt(el.len.value, 10) || 30, 1, 300); });
    on(el.vol, "input", () => { applyVol(); try { localStorage.setItem(KEY_VOL, el.vol.value); } catch (_) {} });
    on(document, "visibilitychange", () => { if (C.playing) pump(); });

    /* ——— старт ——— */
    spawn(); showCur(); fit(); draw(); tick(true);
    loadPresets().then((list) => {
      if (C.dead) return;
      C.presets = list; renderLists();
      if (list[0] && C.cur.kind === "new" && C.cur.code === STARTER) open("preset", list[0].id);
      else compile();
    });

    /* закрытие окна */
    return () => {
      C.dead = true; clearInterval(C.pump); clearTimeout(C.wdog); clearTimeout(C.compileTimer); cancelAnimationFrame(C.raf);
      offs.forEach((f) => f()); ro && ro.disconnect();
      dropSources(); killWorker(); if (C.exportW) { C.exportW.terminate(); C.exportW = null; }
      if (C.ac) { try { C.ac.close(); } catch (_) {} C.ac = null; }
    };
  };

  window.NLBytebeat = { build };
})();
