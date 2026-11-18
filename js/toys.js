/* =====================================================================
   ИНТЕРАКТИВЧИК, ЧАСТЬ 2: «ИНТЕРАКТИВНАЯ» (js/toys.js) — страница interactive.html
   ---------------------------------------------------------------------
   Что тут:
     1. Переключатель «Игровая / Интерактивная» (казино и рабочий стол).
        Запоминается в localStorage (northling-ix) и в адресе: #games / #toys.
     2. «Рабочий стол»: значки, окна (таскаются, сворачиваются, разворачиваются),
        мини-таскбар внизу.
     3. Программы: Рисовалка, Сапёр, Блокнот, Калькулятор, Заставки, Пузырьки, Ошибка.exe.
   Тексты и список скрытых программ лежат в data/toys.json (админка → «Интерактивная»).
   Чтобы добавить свою программу: допиши объект в APPS (id, иконка, ширина, build) и
   символ иконки в ICONS. build(body, ctx) рисует содержимое и может вернуть функцию очистки.
   Всё работает без внешних библиотек, ничего никуда не отправляется.
   ===================================================================== */
(() => {
  "use strict";
  const NL = window.NL;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("no-anim");
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const mobile = () => matchMedia("(max-width:760px)").matches;

  /* ——— Иконки программ (одна картинка 48×48 на программу) ——— */
  const ICONS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
<linearGradient id="tg-lav" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#cdbbff"/></linearGradient>
<linearGradient id="tg-blue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe6ff"/><stop offset="1" stop-color="#4a86ff"/></linearGradient>
<linearGradient id="tg-red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb4aa"/><stop offset=".5" stop-color="#ee3b2e"/><stop offset="1" stop-color="#b3150d"/></linearGradient>
<linearGradient id="tg-dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a4bb0"/><stop offset="1" stop-color="#1b1245"/></linearGradient>
<radialGradient id="tg-bub" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".35" stop-color="#bff3ff" stop-opacity=".5"/><stop offset="1" stop-color="#7ab8ff" stop-opacity=".25"/></radialGradient>
<symbol id="tk-paint" viewBox="0 0 48 48"><path d="M24 5C12 5 4 13 4 23s8 19 17 19c4 0 5-3 3-6-2-3 0-6 4-6h8c5 0 8-3 8-8C44 12 35 5 24 5z" fill="url(#tg-lav)" stroke="#5a3cc0" stroke-width="2"/><circle cx="14" cy="21" r="3.6" fill="#ff4d6d"/><circle cx="22" cy="13.5" r="3.6" fill="#ffd23f"/><circle cx="32" cy="15" r="3.6" fill="#38d9a9"/><circle cx="37" cy="25" r="3.2" fill="#4dabf7"/><path d="M10 14c3-5 9-7 14-7" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none" opacity=".8"/></symbol>
<symbol id="tk-mines" viewBox="0 0 48 48"><g stroke="#2a1d66" stroke-width="3" stroke-linecap="round"><path d="M24 5v6M24 37v6M5 24h6M37 24h6M10.5 10.5l4 4M33.5 33.5l4 4M37.5 10.5l-4 4M14.5 33.5l-4 4"/></g><circle cx="24" cy="24" r="13" fill="url(#tg-dark)" stroke="#120a38" stroke-width="2"/><circle cx="19" cy="19" r="4" fill="#fff" opacity=".85"/><path d="M34 6c3 0 5 2 5 5" stroke="#ffb02e" stroke-width="3" stroke-linecap="round" fill="none"/></symbol>
<symbol id="tk-notepad" viewBox="0 0 48 48"><rect x="9" y="6" width="30" height="37" rx="4" fill="#fff" stroke="#5a3cc0" stroke-width="2"/><path d="M9 10a4 4 0 0 1 4-4h22a4 4 0 0 1 4 4v6H9z" fill="url(#tg-blue)" stroke="#5a3cc0" stroke-width="2"/><g stroke="#9a8ad8" stroke-width="2" stroke-linecap="round"><path d="M15 23h18M15 29h18M15 35h11"/></g><g fill="#5a3cc0"><circle cx="15" cy="6" r="2"/><circle cx="24" cy="6" r="2"/><circle cx="33" cy="6" r="2"/></g></symbol>
<symbol id="tk-calc" viewBox="0 0 48 48"><rect x="8" y="4" width="32" height="40" rx="5" fill="url(#tg-lav)" stroke="#5a3cc0" stroke-width="2"/><rect x="12" y="8" width="24" height="9" rx="2" fill="#d6fbff" stroke="#5a3cc0" stroke-width="1.5"/><g><rect x="12" y="21" width="6" height="5" rx="1.4" fill="#7a5cff"/><rect x="21" y="21" width="6" height="5" rx="1.4" fill="#7a5cff"/><rect x="30" y="21" width="6" height="5" rx="1.4" fill="#ff5fb8"/><rect x="12" y="29" width="6" height="5" rx="1.4" fill="#7a5cff"/><rect x="21" y="29" width="6" height="5" rx="1.4" fill="#7a5cff"/><rect x="30" y="29" width="6" height="5" rx="1.4" fill="#ff5fb8"/><rect x="12" y="37" width="6" height="4" rx="1.4" fill="#7a5cff"/><rect x="21" y="37" width="6" height="4" rx="1.4" fill="#7a5cff"/><rect x="30" y="37" width="6" height="4" rx="1.4" fill="#3ddc97"/></g></symbol>
<symbol id="tk-saver" viewBox="0 0 48 48"><rect x="5" y="7" width="38" height="27" rx="4" fill="#d9d2ff" stroke="#5a3cc0" stroke-width="2"/><rect x="9" y="11" width="30" height="19" rx="2" fill="url(#tg-dark)"/><path d="M12 26l7-9 6 6 4-5 6 8" stroke="#7ff3ff" stroke-width="2" fill="none" stroke-linejoin="round"/><path d="M18 34l-2 8h16l-2-8" fill="#b5a6f2" stroke="#5a3cc0" stroke-width="2" stroke-linejoin="round"/><path d="M10 12h20l-8 8z" fill="#fff" opacity=".18"/></symbol>
<symbol id="tk-bubbles" viewBox="0 0 48 48"><circle cx="22" cy="26" r="16" fill="url(#tg-bub)" stroke="#8ec9ff" stroke-width="2"/><ellipse cx="16" cy="18" rx="6" ry="3.4" fill="#fff" opacity=".9" transform="rotate(-35 16 18)"/><circle cx="37" cy="12" r="6.5" fill="url(#tg-bub)" stroke="#8ec9ff" stroke-width="1.6"/><circle cx="35" cy="10" r="1.8" fill="#fff"/><circle cx="38" cy="38" r="4" fill="url(#tg-bub)" stroke="#8ec9ff" stroke-width="1.4"/></symbol>
<symbol id="tk-bytebeat" viewBox="0 0 48 48"><rect x="4" y="8" width="40" height="32" rx="6" fill="url(#tg-dark)" stroke="#5a3cc0" stroke-width="2"/><path d="M8 28h4v-9h4v15h4v-11h4v7h4v-13h4v17h4v-9h4" fill="none" stroke="#7ff3ff" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><path d="M8 35h32" stroke="#ff6bd6" stroke-width="1.8" stroke-linecap="round" opacity=".8"/><circle cx="9.5" cy="12.5" r="1.6" fill="#ff6bd6"/><circle cx="14.5" cy="12.5" r="1.6" fill="#ffd23f"/><circle cx="19.5" cy="12.5" r="1.6" fill="#38d9a9"/><path d="M7 14.5c1-4 4-5.5 8-5.5" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/></symbol>
<symbol id="tk-errors" viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="url(#tg-red)" stroke="#8c0d07" stroke-width="2"/><path d="M16 16l16 16M32 16L16 32" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/><path d="M10 15c3-6 9-9 15-9" stroke="#fff" stroke-width="2.6" stroke-linecap="round" fill="none" opacity=".7"/></symbol>
<symbol id="tk-info" viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="url(#tg-blue)" stroke="#2457c8" stroke-width="2"/><rect x="21" y="20" width="6" height="14" rx="2" fill="#fff"/><circle cx="24" cy="14" r="3.4" fill="#fff"/></symbol>
<symbol id="tk-warn" viewBox="0 0 48 48"><path d="M24 4 45 41H3z" fill="#ffd23f" stroke="#b07d00" stroke-width="2.4" stroke-linejoin="round"/><rect x="21.5" y="16" width="5" height="14" rx="2" fill="#3a2a00"/><circle cx="24" cy="35" r="3" fill="#3a2a00"/></symbol>
</defs></svg>`;
  const ico = (id, cls = "") => `<svg class="tki ${cls}" viewBox="0 0 48 48" aria-hidden="true"><use href="#tk-${id}"/></svg>`;

  /* ===================================================================
     ПРОГРАММЫ
     =================================================================== */

  /* ——— Рисовалка ——— */
  const buildPaint = (body, c) => {
    const W = 600, H = 380;
    const PAL = ["#000000", "#808080", "#800000", "#808000", "#008000", "#008080", "#000080", "#800080", "#808040", "#004040", "#0080ff", "#004080", "#8000ff", "#804000",
      "#ffffff", "#c0c0c0", "#ff0000", "#ffff00", "#00ff00", "#00ffff", "#0000ff", "#ff00ff", "#ffff80", "#00ff80", "#80ffff", "#8080ff", "#ff0080", "#ff8040"];
    const TOOLS = [
      ["pencil", "Карандаш", "M3 13l.8-3L11 2.8 13.2 5 6 12.2z M10 3.8l2.2 2.2"],
      ["brush", "Кисть", "M13 2c-3 2-5 4-6 6l1.5 1.5c2-1 4-3 5-6z M6.5 9.5C4.5 9.5 4 11 3 13c2.2.3 4-.4 4-2.5"],
      ["spray", "Баллончик", "M5 3h4v3H5z M7 6v1.2 M3 9h.01 M5.5 11h.01 M9 9h.01 M11 11h.01 M7.5 12.5h.01 M12.5 8.5h.01"],
      ["eraser", "Ластик", "M3 10l5-6 5 4-4 5H5z M6.5 7l5 4"],
      ["fill", "Заливка", "M3 9l5-5 5 5-4 4z M12.5 11.5c.8 1 1.2 1.7 1.2 2.2a1.2 1.2 0 0 1-2.4 0c0-.5.4-1.2 1.2-2.2z"],
      ["picker", "Пипетка", "M12.5 2.5l1 1-2 2 1 1-1 1-4-4 1-1 1 1z M6.5 7.5L3 11v2h2l3.5-3.5"],
      ["line", "Линия", "M3 13L13 3"],
      ["rect", "Прямоугольник", "M3.5 4.5h9v7h-9z"],
      ["ellipse", "Эллипс", "M2.5 8a5.5 4 0 1 0 11 0a5.5 4 0 1 0-11 0"],
      ["stamp", "Звёздочка", "M8 2l1.8 3.8 4.2.6-3 3 .7 4.2L8 11.6 4.3 13.6 5 9.4 2 6.4l4.2-.6z"]
    ];
    body.classList.add("ap-paint");
    body.innerHTML = `<div class="menu"><button type="button" data-a="new">Новый</button><button type="button" data-a="save">Сохранить PNG</button><button type="button" data-a="undo">Отменить</button><button type="button" data-a="clear">Очистить</button></div>
<div class="pt-main"><div class="pt-side"><div class="pt-tools">${TOOLS.map((t, i) => `<button type="button" class="pt-tool${i ? "" : " on"}" data-t="${t[0]}" title="${t[1]}" aria-label="${t[1]}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${t[2]}"/></svg></button>`).join("")}</div>
<div class="pt-sizes" aria-label="Толщина">${[1, 2, 4, 8].map((n, i) => `<button type="button" class="${i === 1 ? "on" : ""}" data-s="${n}" aria-label="Толщина ${n}"><i style="height:${Math.min(8, n)}px"></i></button>`).join("")}</div>
<div class="pt-fill"><button type="button" class="on" data-f="0">контур</button><button type="button" data-f="1">залив.</button></div></div>
<div class="pt-wrap"><canvas width="${W}" height="${H}" aria-label="Холст"></canvas></div></div>
<div class="pt-bottom"><div class="pt-cur"><i class="bgc"></i><i class="fgc"></i></div><button type="button" class="pt-swap" title="Поменять цвета" aria-label="Поменять цвета">⇄</button>
<div class="pt-pal">${PAL.map((p) => `<button type="button" data-c="${p}" style="background:${p}" aria-label="Цвет ${p}"></button>`).join("")}<label class="pt-custom" title="Свой цвет">+<input type="color" value="#7a5cff"></label></div></div>
<div class="status"><span class="pt-pos">0, 0</span><span>${W} × ${H}</span><span class="pt-hint">ЛКМ — основной, ПКМ — фоновый цвет</span></div>`;
    const cv = $("canvas", body), g = cv.getContext("2d", { willReadFrequently: true });
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
    let fg = "#000000", bg = "#ffffff", tool = "pencil", size = 2, filled = false, prevTool = "pencil";
    const undo = [];
    const snap = () => { undo.push(g.getImageData(0, 0, W, H)); if (undo.length > 15) undo.shift(); };
    const paintCur = () => { $(".fgc", body).style.background = fg; $(".bgc", body).style.background = bg; };
    paintCur();
    const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [clamp((e.clientX - r.left) * W / r.width, 0, W - 1), clamp((e.clientY - r.top) * H / r.height, 0, H - 1)]; };
    const flood = (sx, sy, hex) => {
      sx |= 0; sy |= 0;
      const img = g.getImageData(0, 0, W, H), d = img.data, i0 = (sy * W + sx) * 4;
      const t = [d[i0], d[i0 + 1], d[i0 + 2]], [r, gg, b] = rgb(hex);
      if (Math.abs(t[0] - r) + Math.abs(t[1] - gg) + Math.abs(t[2] - b) < 6) return;
      const seen = new Uint8Array(W * H), stack = [sy * W + sx], near = (i) => Math.abs(d[i] - t[0]) + Math.abs(d[i + 1] - t[1]) + Math.abs(d[i + 2] - t[2]) < 90;
      while (stack.length) {
        const p = stack.pop(); if (seen[p]) continue; seen[p] = 1;
        const i = p * 4; if (!near(i)) continue;
        d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
        const x = p % W;
        if (x > 0) stack.push(p - 1); if (x < W - 1) stack.push(p + 1);
        if (p >= W) stack.push(p - W); if (p < W * (H - 1)) stack.push(p + W);
      }
      g.putImageData(img, 0, 0);
    };
    const star = (x, y, R, col) => {
      g.beginPath();
      for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? R * 0.45 : R; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      g.closePath(); g.fillStyle = col; g.fill();
    };
    let drawing = false, col = fg, last = null, start = null, base = null, sprayT = 0, stampAt = null;
    const stroke = (a, b) => {
      g.strokeStyle = col; g.lineJoin = "round";
      g.lineCap = tool === "eraser" ? "square" : "round";
      g.lineWidth = tool === "brush" ? size * 2.6 : tool === "eraser" ? size * 3 + 3 : size;
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0] + 0.01, b[1] + 0.01); g.stroke();
    };
    const spray = () => { for (let k = 0; k < 14; k++) { const a = Math.random() * 6.283, r = Math.random() * size * 4 + 2; g.fillStyle = col; g.fillRect(last[0] + Math.cos(a) * r, last[1] + Math.sin(a) * r, 1.4, 1.4); } };
    const shape = (a, b) => {
      g.putImageData(base, 0, 0);
      g.strokeStyle = col; g.fillStyle = col; g.lineWidth = size; g.lineJoin = "round"; g.lineCap = "round";
      g.beginPath();
      if (tool === "line") { g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); return; }
      if (tool === "rect") { g.rect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); }
      else g.ellipse((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) / 2, Math.abs(b[1] - a[1]) / 2, 0, 0, 6.283);
      if (filled) g.fill(); else g.stroke();
    };
    cv.addEventListener("contextmenu", (e) => e.preventDefault());
    cv.addEventListener("pointerdown", (e) => {
      if (e.button > 2) return;
      e.preventDefault(); cv.setPointerCapture(e.pointerId);
      col = e.button === 2 ? bg : fg;
      const p = pos(e);
      if (tool === "picker") { const px = g.getImageData(p[0] | 0, p[1] | 0, 1, 1).data, hex = "#" + [...px.slice(0, 3)].map((v) => v.toString(16).padStart(2, "0")).join(""); if (e.button === 2) bg = hex; else fg = hex; paintCur(); setTool(prevTool); return; }
      snap();
      if (tool === "fill") { flood(p[0], p[1], col); return; }
      drawing = true; last = p; start = p;
      if (tool === "line" || tool === "rect" || tool === "ellipse") { base = g.getImageData(0, 0, W, H); return; }
      if (tool === "stamp") { star(p[0], p[1], size * 5 + 8, col); stampAt = p; return; }
      if (tool === "spray") { spray(); clearInterval(sprayT); sprayT = setInterval(() => drawing && spray(), 24); return; }
      stroke(p, p);
    });
    cv.addEventListener("pointermove", (e) => {
      const p = pos(e); $(".pt-pos", body).textContent = (p[0] | 0) + ", " + (p[1] | 0);
      if (!drawing) return;
      if (tool === "line" || tool === "rect" || tool === "ellipse") { shape(start, p); return; }
      if (tool === "stamp") { if (Math.hypot(p[0] - stampAt[0], p[1] - stampAt[1]) > size * 5 + 14) { star(p[0], p[1], size * 5 + 8, col); stampAt = p; } return; }
      if (tool === "spray") { last = p; return; }
      stroke(last, p); last = p;
    });
    const end = () => { drawing = false; clearInterval(sprayT); };
    cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
    const setTool = (t) => { if (t !== "picker") prevTool = t; tool = t; $$(".pt-tool", body).forEach((b) => b.classList.toggle("on", b.dataset.t === t)); };
    body.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.t) setTool(b.dataset.t);
      else if (b.dataset.s) { size = +b.dataset.s; $$("[data-s]", body).forEach((x) => x.classList.toggle("on", x === b)); }
      else if (b.dataset.f) { filled = b.dataset.f === "1"; $$("[data-f]", body).forEach((x) => x.classList.toggle("on", x === b)); }
      else if (b.dataset.c) { fg = b.dataset.c; paintCur(); }
      else if (b.classList.contains("pt-swap")) { [fg, bg] = [bg, fg]; paintCur(); }
      else if (b.dataset.a === "undo") { const s = undo.pop(); if (s) g.putImageData(s, 0, 0); }
      else if (b.dataset.a === "new" || b.dataset.a === "clear") { snap(); g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H); }
      else if (b.dataset.a === "save") cv.toBlob((bl) => { if (!bl) return; const a = document.createElement("a"); a.href = URL.createObjectURL(bl); a.download = "northling-paint.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); });
    });
    body.addEventListener("contextmenu", (e) => { const b = e.target.closest("[data-c]"); if (b) { e.preventDefault(); bg = b.dataset.c; paintCur(); } });
    $(".pt-custom input", body).addEventListener("input", (e) => { fg = e.target.value; paintCur(); });
    document.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && c.win.classList.contains("front")) { e.preventDefault(); const s = undo.pop(); if (s) g.putImageData(s, 0, 0); } }, { signal: NL.signal });
    return () => clearInterval(sprayT);
  };

  /* ——— Сапёр ——— */
  const buildMines = (body, c) => {
    const LEVELS = { easy: [9, 9, 10, "Новичок"], mid: [12, 12, 24, "Любитель"], hard: [16, 16, 40, "Профи"] };
    let lv = "easy", W, H, M, cells, over, started, flags, opened, timer = 0, secs = 0, flagMode = false;
    body.classList.add("ap-mines");
    body.innerHTML = `<div class="mn-top"><select aria-label="Сложность">${Object.entries(LEVELS).map(([k, v]) => `<option value="${k}">${v[3]} ${v[0]}×${v[1]}</option>`).join("")}</select><button type="button" class="mn-flag" aria-pressed="false" title="Режим флажка (для телефона)">Флажок</button></div>
<div class="mn-bar"><output class="mn-cnt" aria-label="Мин осталось">010</output><button type="button" class="mn-face" aria-label="Новая игра">:)</button><output class="mn-time" aria-label="Время">000</output></div>
<div class="mn-grid" role="grid"></div><p class="mn-msg" aria-live="polite"></p>`;
    const grid = $(".mn-grid", body), face = $(".mn-face", body), msg = $(".mn-msg", body);
    const pad = (n) => String(clamp(n, -99, 999)).padStart(3, "0");
    const nb = (i) => { const x = i % W, y = i / W | 0, o = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < W && ny < H) o.push(ny * W + nx); } return o; };
    const stop = () => { clearInterval(timer); timer = 0; };
    const paintCell = (i) => {
      const el = grid.children[i], s = cells[i]; let cls = "mc", t = "";
      if (s.r) { cls += " open"; if (s.m) { cls += " boom"; t = "✸"; } else if (s.n) { cls += " n" + s.n; t = s.n; } }
      else if (s.f) { cls += " flag"; t = "⚑"; }
      else if (over && s.m) { cls += " open mine"; t = "✸"; }
      if (over && s.f && !s.m) { cls += " wrong"; }
      if (el.className !== cls) el.className = cls; if (el.textContent !== String(t)) el.textContent = t;
    };
    const reset = () => {
      stop(); [W, H, M] = LEVELS[lv]; secs = 0; over = false; started = false; flags = 0; opened = 0; msg.textContent = "";
      cells = Array.from({ length: W * H }, () => ({ m: false, n: 0, r: false, f: false }));
      grid.style.setProperty("--cols", W); grid.innerHTML = cells.map((_, i) => `<button type="button" class="mc" data-i="${i}" aria-label="Клетка"></button>`).join("");
      face.textContent = ":)"; $(".mn-cnt", body).value = pad(M); $(".mn-time", body).value = pad(0);
    };
    const plant = (safe) => {
      const ban = new Set([safe, ...nb(safe)]); let left = M;
      while (left) { const i = Math.random() * W * H | 0; if (!cells[i].m && !ban.has(i)) { cells[i].m = true; left--; } }
      cells.forEach((s, i) => { s.n = nb(i).filter((j) => cells[j].m).length; });
      started = true; timer = setInterval(() => { secs++; $(".mn-time", body).value = pad(secs); }, 1000);
    };
    const finish = (won) => {
      over = true; stop(); face.textContent = won ? "B)" : "X(";
      cells.forEach((s, i) => { if (won && s.m && !s.f) { s.f = true; } paintCell(i); });
      $(".mn-cnt", body).value = pad(won ? 0 : M - flags);
      msg.textContent = won ? `Чисто! ${secs} с. Ты красавчик.` : "БАБАХ. Бывает, пробуй ещё.";
    };
    const open = (i) => {
      const q = [i];
      while (q.length) {
        const k = q.pop(), s = cells[k]; if (s.r || s.f) continue;
        s.r = true; opened++; paintCell(k);
        if (s.m) return finish(false);
        if (!s.n) nb(k).forEach((j) => { if (!cells[j].r && !cells[j].f) q.push(j); });
      }
      if (opened === W * H - M) finish(true);
    };
    const flag = (i) => { const s = cells[i]; if (over || s.r) return; s.f = !s.f; flags += s.f ? 1 : -1; paintCell(i); $(".mn-cnt", body).value = pad(M - flags); };
    const act = (i) => {
      if (over) return; const s = cells[i];
      if (flagMode) return flag(i);
      if (s.f) return;
      if (s.r) { if (s.n && nb(i).filter((j) => cells[j].f).length === s.n) nb(i).forEach((j) => { if (!cells[j].r && !cells[j].f && !over) open(j); }); return; }
      if (!started) plant(i);
      face.textContent = ":O"; setTimeout(() => { if (!over) face.textContent = ":)"; }, 160);
      open(i);
    };
    let press = 0, longDone = false;
    grid.addEventListener("pointerdown", (e) => { const b = e.target.closest(".mc"); if (!b || e.pointerType === "mouse") return; longDone = false; clearTimeout(press); press = setTimeout(() => { longDone = true; flag(+b.dataset.i); }, 420); });
    ["pointerup", "pointercancel", "pointermove"].forEach((n) => grid.addEventListener(n, () => clearTimeout(press)));
    grid.addEventListener("click", (e) => { const b = e.target.closest(".mc"); if (!b) return; if (longDone) { longDone = false; return; } act(+b.dataset.i); });
    grid.addEventListener("contextmenu", (e) => { e.preventDefault(); const b = e.target.closest(".mc"); if (b) flag(+b.dataset.i); });
    face.addEventListener("click", reset);
    $("select", body).addEventListener("change", (e) => { lv = e.target.value; reset(); });
    $(".mn-flag", body).addEventListener("click", (e) => { flagMode = !flagMode; e.currentTarget.setAttribute("aria-pressed", flagMode); e.currentTarget.classList.toggle("on", flagMode); });
    reset();
    return stop;
  };

  /* ——— Блокнот ——— */
  const buildNotepad = (body) => {
    const KEY = "northling-notepad";
    body.classList.add("ap-note");
    body.innerHTML = `<div class="menu"><button type="button" data-a="new">Новый</button><button type="button" data-a="dl">Скачать .txt</button><button type="button" data-a="time">Время и дата</button></div>
<textarea spellcheck="false" aria-label="Текст" placeholder="Пиши сюда. Всё сохраняется само, только в твоём браузере."></textarea><div class="status"><span class="np-n">0 символов</span><span class="np-s">сохранено</span></div>`;
    const ta = $("textarea", body), n = $(".np-n", body), s = $(".np-s", body);
    try { ta.value = localStorage.getItem(KEY) || ""; } catch (_) {}
    let t = 0;
    const count = () => { n.textContent = ta.value.length + " симв."; };
    ta.addEventListener("input", () => { count(); s.textContent = "..."; clearTimeout(t); t = setTimeout(() => { try { localStorage.setItem(KEY, ta.value); s.textContent = "сохранено"; } catch (_) { s.textContent = "не удалось сохранить"; } }, 400); });
    ta.addEventListener("keydown", (e) => { if (e.key === "F5") { e.preventDefault(); ins(); } });
    const ins = () => { const d = new Date().toLocaleString("ru-RU"); const a = ta.selectionStart; ta.setRangeText(d, a, ta.selectionEnd, "end"); ta.dispatchEvent(new Event("input")); };
    body.addEventListener("click", (e) => {
      const b = e.target.closest("[data-a]"); if (!b) return;
      if (b.dataset.a === "new") { if (ta.value && !confirm("Очистить блокнот?")) return; ta.value = ""; ta.dispatchEvent(new Event("input")); }
      if (b.dataset.a === "time") ins();
      if (b.dataset.a === "dl") { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ta.value], { type: "text/plain;charset=utf-8" })); a.download = "northling-note.txt"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); }
    });
    count();
    return () => { clearTimeout(t); try { localStorage.setItem(KEY, ta.value); } catch (_) {} };
  };

  /* ——— Калькулятор ——— */
  const buildCalc = (body, c) => {
    body.classList.add("ap-calc");
    const KEYS = [["C", "fn"], ["⌫", "fn"], ["%", "fn"], ["÷", "op"], ["7"], ["8"], ["9"], ["×", "op"], ["4"], ["5"], ["6"], ["−", "op"], ["1"], ["2"], ["3"], ["+", "op"], ["±", "fn"], ["0"], [",", ""], ["=", "eq"]];
    body.innerHTML = `<output class="cl-scr" aria-live="polite"><small></small><b>0</b></output><div class="cl-pad">${KEYS.map((k) => `<button type="button" class="${k[1] || ""}" data-k="${k[0]}">${k[0]}</button>`).join("")}</div>`;
    const scr = $("b", body), hist = $("small", body);
    let cur = "0", acc = null, op = null, fresh = true, err = false;
    const fmt = (v) => String(Number(v.toPrecision(12))).replace(".", ",").replace("e+", "e");
    const show = () => { scr.textContent = cur; scr.style.fontSize = cur.length > 11 ? "20px" : cur.length > 8 ? "26px" : ""; };
    const num = () => parseFloat(cur.replace(",", "."));
    const calc = (a, b, o) => o === "+" ? a + b : o === "−" ? a - b : o === "×" ? a * b : b === 0 ? NaN : a / b;
    const press = (k) => {
      if (err && k !== "C") return;
      if (/^\d$/.test(k)) { cur = fresh || cur === "0" ? k : cur + k; fresh = false; }
      else if (k === ",") { if (fresh) { cur = "0,"; fresh = false; } else if (!cur.includes(",")) cur += ","; }
      else if (k === "C") { cur = "0"; acc = null; op = null; fresh = true; err = false; hist.textContent = ""; }
      else if (k === "⌫") { if (!fresh) { cur = cur.length > 1 && !(cur.length === 2 && cur[0] === "-") ? cur.slice(0, -1) : "0"; } }
      else if (k === "±") { if (cur !== "0") cur = cur[0] === "-" ? cur.slice(1) : "-" + cur; }
      else if (k === "%") { cur = fmt(num() / 100); fresh = true; }
      else if ("+−×÷".includes(k) || k === "=") {
        if (op && !fresh) { const r = calc(acc, num(), op); if (Number.isNaN(r)) { cur = "Деление на ноль"; err = true; show(); hist.textContent = ""; return; } acc = r; cur = fmt(r); }
        else if (!op) acc = num();
        hist.textContent = k === "=" ? "" : fmt(acc) + " " + k;
        op = k === "=" ? null : k; fresh = true;
      }
      show();
    };
    body.addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (b) press(b.dataset.k); });
    document.addEventListener("keydown", (e) => {
      if (!c.win.classList.contains("front") || /^(input|textarea|select)$/i.test(e.target.tagName || "")) return;
      const m = { "*": "×", "/": "÷", "-": "−", "+": "+", Enter: "=", "=": "=", Backspace: "⌫", Escape: "C", Delete: "C", ".": ",", ",": ",", "%": "%" };
      const k = /^\d$/.test(e.key) ? e.key : m[e.key]; if (k) { e.preventDefault(); press(k); }
    }, { signal: NL.signal });
  };

  /* ——— Заставки ——— */
  const buildSaver = (body, c) => {
    body.classList.add("ap-saver");
    body.innerHTML = `<div class="menu"><select aria-label="Заставка"><option value="mystify">Лучи</option><option value="stars">Звёзды</option><option value="logo">Логотип</option></select><span class="muted">клик по картинке меняет заставку</span></div><canvas width="520" height="330" aria-label="Заставка"></canvas>`;
    const cv = $("canvas", body), g = cv.getContext("2d"), sel = $("select", body), W = 520, H = 330;
    let mode = "mystify", raf = 0, hue = 0, st = null;
    const init = () => {
      g.fillStyle = "#050014"; g.fillRect(0, 0, W, H);
      if (mode === "mystify") st = [0, 1].map(() => ({ p: Array.from({ length: 4 }, () => ({ x: rnd(0, W), y: rnd(0, H), vx: rnd(1.2, 2.6) * (Math.random() < .5 ? -1 : 1), vy: rnd(1.2, 2.6) * (Math.random() < .5 ? -1 : 1) })), h: [] }));
      else if (mode === "stars") st = Array.from({ length: 170 }, () => ({ x: rnd(-W, W), y: rnd(-H, H), z: rnd(1, W) }));
      else st = { x: rnd(40, 200), y: rnd(30, 120), vx: 1.8, vy: 1.4, h: 270, flash: 0 };
    };
    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (c.win.classList.contains("min") || document.hidden || !cv.offsetParent) return;
      hue = (hue + .6) % 360;
      if (mode === "mystify") {
        g.fillStyle = "#050014"; g.fillRect(0, 0, W, H);
        st.forEach((s, si) => {
          s.p.forEach((p) => { p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1; });
          s.h.push(s.p.map((p) => [p.x, p.y])); if (s.h.length > 16) s.h.shift();
          s.h.forEach((poly, k) => { g.strokeStyle = `hsla(${(hue + si * 120 + k * 4) % 360},100%,${55 + k * 1.5}%,${(k + 1) / s.h.length * .9})`; g.lineWidth = 1.5; g.beginPath(); poly.forEach((q, j) => j ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.stroke(); });
        });
      } else if (mode === "stars") {
        g.fillStyle = "rgba(5,0,20,.35)"; g.fillRect(0, 0, W, H);
        st.forEach((s) => {
          const px = W / 2 + s.x / s.z * 170, py = H / 2 + s.y / s.z * 170; s.z -= 5;
          if (s.z < 1 || px < 0 || px > W || py < 0 || py > H) { s.x = rnd(-W, W); s.y = rnd(-H, H); s.z = W; return; }
          const r = (1 - s.z / W) * 2.6 + .3; g.fillStyle = `hsl(${(hue + s.z) % 360},90%,${75 + (1 - s.z / W) * 20}%)`; g.beginPath(); g.arc(px, py, r, 0, 6.283); g.fill();
        });
      } else {
        g.fillStyle = "rgba(5,0,20,.22)"; g.fillRect(0, 0, W, H);
        g.font = "800 30px Unbounded, Nunito, sans-serif"; const tw = g.measureText("northling").width + 40, th = 44;
        st.x += st.vx; st.y += st.vy; let hit = 0;
        if (st.x < 0 || st.x + tw > W) { st.vx *= -1; st.x = clamp(st.x, 0, W - tw); hit++; }
        if (st.y < 0 || st.y + th > H) { st.vy *= -1; st.y = clamp(st.y, 0, H - th); hit++; }
        if (hit) { st.h = (st.h + 47) % 360; if (hit === 2) st.flash = 20; }
        g.fillStyle = `hsl(${st.h},90%,66%)`; g.beginPath(); g.arc(st.x + 20, st.y + th / 2, 14, 0, 6.283); g.fill();
        g.fillStyle = "rgba(255,255,255,.75)"; g.beginPath(); g.arc(st.x + 15, st.y + th / 2 - 5, 4.5, 0, 6.283); g.fill();
        g.fillStyle = `hsl(${st.h},95%,82%)`; g.textBaseline = "middle"; g.fillText("northling", st.x + 36, st.y + th / 2 + 1);
        if (st.flash > 0) { g.fillStyle = `rgba(255,255,255,${st.flash / 40})`; g.fillRect(0, 0, W, H); st.flash--; }
      }
    };
    const setMode = (m) => { mode = m; sel.value = m; init(); };
    sel.addEventListener("change", () => setMode(sel.value));
    cv.addEventListener("click", () => setMode(["mystify", "stars", "logo"][(["mystify", "stars", "logo"].indexOf(mode) + 1) % 3]));
    init(); frame();
    return () => cancelAnimationFrame(raf);
  };

  /* ——— Пузырьки ——— */
  const buildBubbles = (body, c) => {
    body.classList.add("ap-bub");
    body.innerHTML = `<canvas width="540" height="360" aria-label="Пузырьки: лопай кликом или тапом"></canvas><div class="status"><span class="bb-n">Лопнуто: 0</span><span class="bb-b">рекорд 0</span><span>золотые дают x5</span></div>`;
    const cv = $("canvas", body), g = cv.getContext("2d"), W = 540, H = 360;
    let score = 0, best = 0; try { best = +localStorage.getItem("northling-bubbles") || 0; } catch (_) {}
    const sprite = (tint) => {
      const s = document.createElement("canvas"); s.width = s.height = 128; const x = s.getContext("2d");
      let gr = x.createRadialGradient(54, 50, 6, 64, 64, 62);
      gr.addColorStop(0, `hsla(${tint},100%,95%,.12)`); gr.addColorStop(.7, `hsla(${tint},100%,80%,.16)`); gr.addColorStop(.93, `hsla(${tint},100%,85%,.62)`); gr.addColorStop(1, `hsla(${tint},100%,92%,.9)`);
      x.fillStyle = gr; x.beginPath(); x.arc(64, 64, 61, 0, 6.283); x.fill();
      gr = x.createRadialGradient(64, 130, 6, 64, 120, 66); gr.addColorStop(0, "rgba(255,160,235,.45)"); gr.addColorStop(1, "rgba(255,160,235,0)"); x.fillStyle = gr; x.beginPath(); x.arc(64, 64, 61, 0, 6.283); x.fill();
      x.save(); x.translate(40, 34); x.rotate(-.6); x.fillStyle = "rgba(255,255,255,.95)"; x.beginPath(); x.ellipse(0, 0, 17, 8, 0, 0, 6.283); x.fill(); x.restore();
      x.fillStyle = "rgba(255,255,255,.75)"; x.beginPath(); x.arc(92, 96, 5, 0, 6.283); x.fill();
      return s;
    };
    const SP = [sprite(195), sprite(280), sprite(45)];
    const bubs = [], fxs = []; let raf = 0, t0 = 0, spawn = 0;
    const add = () => { const r = rnd(16, 44), gold = Math.random() < .06; bubs.push({ x: rnd(r, W - r), y: H + r, r: gold ? 22 : r, vy: rnd(.35, 1.1) * (gold ? 1.6 : 1), ph: rnd(0, 6.28), wob: rnd(.3, 1.1), sp: gold ? 2 : Math.random() < .5 ? 0 : 1, gold }); };
    for (let i = 0; i < 10; i++) { add(); bubs[i].y = rnd(40, H); }
    const pop = (b) => {
      const pts = b.gold ? 5 : 1; score += pts; if (score > best) { best = score; try { localStorage.setItem("northling-bubbles", best); } catch (_) {} }
      fxs.push({ x: b.x, y: b.y, r: b.r, t: 0, gold: b.gold, d: Array.from({ length: 8 }, (_, i) => ({ a: i * .785 + rnd(-.2, .2), s: rnd(1.4, 3.2) })) });
      $(".bb-n", body).textContent = "Лопнуто: " + score; $(".bb-b", body).textContent = "рекорд " + best;
    };
    cv.addEventListener("pointerdown", (e) => {
      e.preventDefault(); const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
      for (let i = bubs.length - 1; i >= 0; i--) if (Math.hypot(bubs[i].x - x, bubs[i].y - y) <= bubs[i].r + 4) { pop(bubs[i]); bubs.splice(i, 1); return; }
    });
    const frame = (t) => {
      raf = requestAnimationFrame(frame);
      if (c.win.classList.contains("min") || document.hidden || !cv.offsetParent) { t0 = t; return; }
      const dt = Math.min(40, t - (t0 || t)) / 16.7; t0 = t;
      g.clearRect(0, 0, W, H);
      spawn -= dt; if (spawn <= 0 && bubs.length < 26) { add(); spawn = rnd(14, 44); }
      for (let i = bubs.length - 1; i >= 0; i--) {
        const b = bubs[i]; b.y -= b.vy * dt; b.ph += .03 * dt; b.x += Math.sin(b.ph) * b.wob * dt;
        if (b.y < -b.r) { bubs.splice(i, 1); continue; }
        const wob = 1 + Math.sin(b.ph * 2) * .035; g.drawImage(SP[b.sp], b.x - b.r * wob, b.y - b.r / wob, b.r * 2 * wob, b.r * 2 / wob);
      }
      for (let i = fxs.length - 1; i >= 0; i--) {
        const f = fxs[i]; f.t += dt; if (f.t > 26) { fxs.splice(i, 1); continue; }
        const k = f.t / 26; g.strokeStyle = f.gold ? `rgba(255,220,90,${1 - k})` : `rgba(255,255,255,${.9 - k * .9})`; g.lineWidth = 3 * (1 - k) + .5; g.beginPath(); g.arc(f.x, f.y, f.r * (1 + k * .6), 0, 6.283); g.stroke();
        f.d.forEach((d) => { g.fillStyle = f.gold ? `rgba(255,225,110,${1 - k})` : `rgba(190,240,255,${1 - k})`; g.beginPath(); g.arc(f.x + Math.cos(d.a) * (f.r * .6 + f.t * d.s), f.y + Math.sin(d.a) * (f.r * .6 + f.t * d.s) + k * 8, 2.6 * (1 - k) + .4, 0, 6.283); g.fill(); });
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  };

  /* ——— Ошибка.exe ——— */
  const CHAOS = ["Курсор не найден. Нажмите любую клавишу, чтобы продолжить.", "Клавиатура не обнаружена. Нажмите F1 для продолжения.", "Корзина переполнена мыслями.", "Недостаточно оперативной памяти. Скачайте ещё.", "Ошибка 404: смысл жизни не найден.", "Вы уверены, что хотите нажать OK?", "Нажмите OK, чтобы не нажимать OK.", "Системе стало грустно. Обнимите системный блок.", "Файл прочитан, но не понят.", "Программа выполнила недопустимую операцию и теперь стесняется.", "Эта ошибка была вызвана другой ошибкой.", "Обнаружен Oasis. Громкость повышена автоматически."];
  const buildErrors = (body, c) => {
    body.classList.add("ap-err");
    body.innerHTML = `<label>Заголовок<input type="text" value="Ошибка" maxlength="40"></label><label>Текст<textarea rows="3" maxlength="200">Что-то пошло не так, но мы вам не скажем что.</textarea></label>
<div class="er-row"><select aria-label="Тип"><option value="errors">Ошибка</option><option value="warn">Предупреждение</option><option value="info">Сообщение</option></select><button type="button" class="btn sm primary" data-a="one">Показать</button><button type="button" class="btn sm" data-a="chaos">Хаос ×8</button><button type="button" class="btn sm ghost" data-a="clear">Убрать все</button></div>`;
    const inp = $("input", body), ta = $("textarea", body), sel = $("select", body);
    body.addEventListener("click", (e) => {
      const b = e.target.closest("[data-a]"); if (!b) return;
      if (b.dataset.a === "one") c.dialog({ title: inp.value || "Ошибка", text: ta.value || "...", kind: sel.value });
      if (b.dataset.a === "clear") c.closeDialogs();
      if (b.dataset.a === "chaos") for (let i = 0; i < 8; i++) setTimeout(() => c.dialog({ title: ["Ошибка", "Внимание", "Системная ошибка", "Упс"][i % 4], text: CHAOS[Math.floor(Math.random() * CHAOS.length)], kind: ["errors", "warn", "info"][i % 3] }), i * 130);
    });
  };

  const APPS = [
    { id: "bytebeat", name: "Bytebeat", w: 820, build: (body, ctx) => window.NLBytebeat ? window.NLBytebeat.build(body, ctx) : void (body.textContent = "Студия не загрузилась (js/bytebeat.js). Обнови страницу.") },
    { id: "paint", name: "Рисовалка", w: 700, build: buildPaint },
    { id: "mines", name: "Сапёр", w: 0, build: buildMines },
    { id: "notepad", name: "Блокнот", w: 430, build: buildNotepad },
    { id: "calc", name: "Калькулятор", w: 268, build: buildCalc },
    { id: "saver", name: "Заставки", w: 552, build: buildSaver },
    { id: "bubbles", name: "Пузырьки", w: 572, build: buildBubbles },
    { id: "errors", name: "Ошибка.exe", w: 380, build: buildErrors }
  ];

  /* ===================================================================
     ОКНА РАБОЧЕГО СТОЛА
     =================================================================== */
  NL.onPage(() => {
    const paneGames = $("#paneGames"), paneToys = $("#paneToys");
    if (!paneGames || !paneToys) return;
    const signal = NL.signal, root = document.documentElement;
    const tabs = $$(".ix-tab");
    let started = false, C = {}, cur = null;

    /* ——— переключатель частей ——— */
    const hiddenSet = () => NL.hidden || new Set(String((NL.site && NL.site.hidden_tabs) || "").split("|"));
    const allowed = (p) => !hiddenSet().has("interactive-" + p);
    const show = (p, save = true) => {
      if (!allowed(p)) p = p === "games" ? "toys" : "games";
      if (cur === p) return;
      cur = p;
      tabs.forEach((t) => t.setAttribute("aria-selected", String(t.dataset.pane === p)));
      paneGames.hidden = p !== "games"; paneToys.hidden = p !== "toys";
      root.classList.toggle("ix-toys", p === "toys");
      if (p === "toys" && !started) startDesk();
      if (save) { try { localStorage.setItem("northling-ix", p); } catch (_) {} try { history.replaceState(history.state, "", location.pathname + location.search + "#" + p); } catch (_) {} }
    };
    tabs.forEach((t) => t.addEventListener("click", () => show(t.dataset.pane), { signal }));
    const wanted = () => { const h = location.hash.slice(1); if (h === "games" || h === "toys") return h; try { const s = localStorage.getItem("northling-ix"); if (s === "games" || s === "toys") return s; } catch (_) {} return "games"; };
    NL.onCleanup(() => root.classList.remove("ix-toys"));

    fetch("data/toys.json", { cache: "no-cache" }).then((r) => r.ok ? r.json() : {}).catch(() => ({})).then((d) => {
      if (signal.aborted) return; C = d || {};
      $$("[data-tt]").forEach((n) => { const v = C[n.dataset.tt]; if (typeof v === "string" && v.trim()) n.textContent = v; });
      if (started) buildIcons();
    });

    /* ——— рабочий стол ——— */
    const desk = $("#desk"), layer = $("#deskWins"), iconsBox = $("#deskIcons"), tasks = $("#deskTasks");
    const wins = new Map(); let z = 20, spawnN = 0;
    const timers = [];
    NL.onCleanup(() => { wins.forEach((w) => w.close(true)); timers.forEach(clearInterval); });

    const startDesk = () => {
      started = true; desk.insertAdjacentHTML("afterbegin", ICONS);
      const clk = $("#deskClock"), tick = () => { clk.textContent = new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" }); }; tick(); timers.push(setInterval(tick, 15000));
      buildIcons();
      desk.addEventListener("pointerdown", (e) => { if (!e.target.closest(".dk-ico")) $$(".dk-ico.sel", desk).forEach((x) => x.classList.remove("sel")); }, { signal });
    };
    const buildIcons = () => {
      const hid = new Set(String(C.hidden_toys || "").split("|").map((s) => s.trim()));
      iconsBox.innerHTML = APPS.filter((a) => !hid.has(a.id)).map((a) => `<button type="button" class="dk-ico" data-app="${a.id}">${ico(a.id)}<span>${esc(C["name_" + a.id] || a.name)}</span></button>`).join("");
      const coarse = matchMedia("(pointer:coarse)").matches;
      $$(".dk-ico", iconsBox).forEach((b) => {
        b.addEventListener("click", () => { $$(".dk-ico.sel", desk).forEach((x) => x.classList.remove("sel")); b.classList.add("sel"); if (coarse || mobile()) launch(b.dataset.app); }, { signal });
        b.addEventListener("dblclick", () => launch(b.dataset.app), { signal });
        b.addEventListener("keydown", (e) => { if (e.key === "Enter") launch(b.dataset.app); }, { signal });
      });
    };

    const front = (w) => { wins.forEach((x) => x.el.classList.remove("front")); w.el.classList.add("front"); w.el.style.zIndex = ++z; $$(".dk-task", tasks).forEach((t) => t.classList.toggle("on", t.dataset.id === w.id)); };

    /* создать окно: {id, title, icon, w, dialog, build(body, ctx)} */
    const createWindow = (o) => {
      const el = document.createElement("div");
      el.className = "xw" + (o.dialog ? " dlg" : ""); el.setAttribute("role", o.dialog ? "alertdialog" : "dialog"); el.setAttribute("aria-label", o.title);
      el.innerHTML = `<div class="xw-bar"><span class="xw-ico">${ico(o.icon)}</span><span class="xw-t">${esc(o.title)}</span><span class="xw-btns">${o.dialog ? "" : '<button type="button" class="xw-min" aria-label="Свернуть"><i></i></button><button type="button" class="xw-max" aria-label="Развернуть"><i></i></button>'}<button type="button" class="xw-x" aria-label="Закрыть"><i></i></button></span></div><div class="xw-body"></div>`;
      const body = $(".xw-body", el), bar = $(".xw-bar", el);
      layer.append(el);
      const lw = layer.clientWidth || 800, lh = layer.clientHeight || 600;
      const n = spawnN++ % 6;
      if (o.w) el.style.width = Math.min(o.w, lw - 10) + "px";
      const w = { id: o.id, el, body, close: null };
      if (o.pos) { el.style.left = o.pos[0] + "px"; el.style.top = o.pos[1] + "px"; }
      else {
        /* новые окна появляются правее колонок со значками, а не поверх них (значков теперь больше одной колонки) */
        const base = mobile() ? 6 : Math.max(130, iconsBox.scrollWidth + 22);
        el.style.left = Math.max(6, Math.min(base + n * 30, lw - (o.w || 300) - 10)) + "px"; el.style.top = 14 + n * 26 + "px";
      }
      const ctx = { win: el, dialog: (d) => spawnDialog(d), closeDialogs: () => wins.forEach((x) => x.dlg && x.close()) };
      let cleanup = null;
      try { cleanup = o.build ? o.build(body, ctx) : null; } catch (e) { console.error(e); body.textContent = "Программа упала. Это не шутка."; }
      let task = null;
      w.close = (quiet) => { try { cleanup && cleanup(); } catch (_) {} el.remove(); wins.delete(o.id); task && task.remove(); if (!quiet) { const last = [...wins.values()].filter((x) => !x.el.classList.contains("min")).pop(); last && front(last); } };
      wins.set(o.id, w); w.dlg = !!o.dialog;
      if (!o.dialog) {
        task = document.createElement("button"); task.type = "button"; task.className = "dk-task"; task.dataset.id = o.id; task.innerHTML = ico(o.icon) + `<span>${esc(o.title)}</span>`;
        task.addEventListener("click", () => { if (el.classList.contains("min")) { el.classList.remove("min"); front(w); } else if (el.classList.contains("front")) el.classList.add("min"), task.classList.remove("on"); else front(w); }, { signal });
        tasks.append(task);
      }
      el.addEventListener("pointerdown", () => front(w), { capture: true });
      $(".xw-x", el).addEventListener("click", () => w.close());
      const mn = $(".xw-min", el), mx = $(".xw-max", el);
      mn && mn.addEventListener("click", () => { el.classList.add("min"); task && task.classList.remove("on"); const l = [...wins.values()].filter((x) => !x.el.classList.contains("min")).pop(); l && front(l); });
      mx && mx.addEventListener("click", () => el.classList.toggle("max"));
      bar.addEventListener("dblclick", (e) => { if (mx && !e.target.closest("button")) el.classList.toggle("max"); });
      /* перетаскивание за заголовок */
      bar.addEventListener("pointerdown", (e) => {
        if (e.target.closest("button") || el.classList.contains("max") || mobile()) return;
        const r = el.getBoundingClientRect(), lr = layer.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
        bar.setPointerCapture(e.pointerId); el.classList.add("drag");
        const mv = (m) => { el.style.left = clamp(m.clientX - lr.left - dx, -r.width + 90, lr.width - 60) + "px"; el.style.top = clamp(m.clientY - lr.top - dy, 0, lr.height - 34) + "px"; };
        const up = () => { el.classList.remove("drag"); bar.removeEventListener("pointermove", mv); bar.removeEventListener("pointerup", up); bar.removeEventListener("pointercancel", up); };
        bar.addEventListener("pointermove", mv); bar.addEventListener("pointerup", up); bar.addEventListener("pointercancel", up);
      });
      front(w);
      if (!calm()) { el.classList.add("opening"); setTimeout(() => el.classList.remove("opening"), 400); }
      return w;
    };

    const launch = (id) => {
      const app = APPS.find((a) => a.id === id); if (!app) return;
      const ex = wins.get(id);
      if (ex) { ex.el.classList.remove("min"); front(ex); return; }
      createWindow({ id, title: C["name_" + id] || app.name, icon: id, w: app.w, build: app.build });
    };

    let dlgN = 0;
    const spawnDialog = (d) => {
      const lw = layer.clientWidth || 600, lh = layer.clientHeight || 500, k = dlgN++;
      const pos = [clamp(lw / 2 - 160 + (k % 7) * 26 - 60, 6, Math.max(6, lw - 330)), clamp(lh / 2 - 90 + (k % 7) * 22 - 60, 6, Math.max(6, lh - 190))];
      const w = createWindow({
        id: "dlg" + Date.now() + "_" + k, title: d.title, icon: d.kind === "warn" ? "warn" : d.kind === "info" ? "info" : "errors", w: 320, dialog: true, pos,
        build: (body, ctx) => { body.classList.add("ap-dlg"); body.innerHTML = `${ico(d.kind === "warn" ? "warn" : d.kind === "info" ? "info" : "errors", "big")}<p>${esc(d.text)}</p><div class="dl-btns"><button type="button" class="btn sm primary">OK</button></div>`; $("button", body).addEventListener("click", () => w.close()); }
      });
      $("button", w.body).focus({ preventScroll: true });
    };

    /* первый показ — только когда всё выше объявлено */
    show(wanted(), false);
    document.addEventListener("nl:hidden", () => { const c = cur; cur = null; show(c || "games", false); }, { signal });
  });
})();
