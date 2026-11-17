/* =====================================================================
   AERO-ЭФФЕКТЫ 2.6 (js/aero.js) — общий слой анимаций для всех страниц
   ---------------------------------------------------------------------
   Что тут (всё декоративное, ничего не ломает, если выключить):
     1. Стеклянные пузыри, плывущие вверх за страницей (создаются один раз).
     2. Тонкая «зелёная Aero-полоска» загрузки сверху при переходах между страницами
        (NL.progress.start() / NL.progress.done(), вызывает js/router.js).
     3. Наклон карточек за курсором: любой элемент с data-tilt="градусы".
        Внутри можно положить <i class="ab-glare"></i>: блик ездит за курсором.
     4. Параллакс: элемент с data-par="пиксели" слегка смещается за курсором.
     5. Блёстки за курсором (Y2K). Только мышь, только на фоне страницы.
   Всё отключается настройками сайта: «Отключить анимации» и «Лёгкий режим»,
   а также системным «уменьшить движение».
   ===================================================================== */
(() => {
  "use strict";
  const NL = window.NL;
  const root = document.documentElement;
  const reduceMq = matchMedia("(prefers-reduced-motion: reduce)");
  const fineMq = matchMedia("(hover: hover) and (pointer: fine)");
  const fxOn = () => !reduceMq.matches && !root.classList.contains("no-anim") && !root.classList.contains("lite");

  /* ——— 1. пузыри ——— */
  const bubbles = document.createElement("div");
  bubbles.className = "aero-bubbles"; bubbles.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 9; i++) {
    const b = document.createElement("i"), s = 22 + Math.random() * 84;
    b.style.cssText = `--s:${s.toFixed(0)}px;left:${(Math.random() * 100).toFixed(1)}%;--dur:${(26 + Math.random() * 30).toFixed(1)}s;--del:${(-Math.random() * 50).toFixed(1)}s;--sw:${(10 + Math.random() * 40).toFixed(0)}px;--o:${(.35 + Math.random() * .4).toFixed(2)}`;
    bubbles.append(b);
  }
  document.body.prepend(bubbles);
  /* 2.6.1: мягкие цветные свечения за страницей (цвет задаётся переменными --amb1..3 в css/v261.css) */
  const amb = document.createElement("div"); amb.className = "amb"; amb.setAttribute("aria-hidden", "true"); amb.innerHTML = "<i></i><i></i><i></i>"; document.body.prepend(amb);

  /* ——— 2. полоска загрузки ——— */
  const bar = document.createElement("div");
  bar.id = "aeroBar"; bar.setAttribute("aria-hidden", "true"); bar.innerHTML = "<i></i>";
  document.body.append(bar);
  let barT = 0, barV = 0;
  NL.progress = {
    start() {
      clearTimeout(barT); barV = 0.08; bar.style.setProperty("--p", barV); bar.className = "on";
      const grow = () => { barV += (0.9 - barV) * 0.12; bar.style.setProperty("--p", barV.toFixed(3)); barT = setTimeout(grow, 140); };
      barT = setTimeout(grow, 140);
    },
    done() {
      clearTimeout(barT); bar.style.setProperty("--p", 1); bar.className = "on done";
      barT = setTimeout(() => { bar.className = ""; bar.style.setProperty("--p", 0); }, 420);
    }
  };

  /* ——— 3 и 4. наклон и параллакс ——— */
  let cur = null, raf = 0, ev = null;
  const reset = (n) => { n.style.removeProperty("--rx"); n.style.removeProperty("--ry"); n.classList.remove("tilting"); };
  const frame = () => {
    raf = 0; if (!ev) return;
    const e = ev;
    if (cur) {
      const r = cur.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, k = parseFloat(cur.dataset.tilt) || 4;
      cur.style.setProperty("--rx", ((.5 - y) * k * 2).toFixed(2) + "deg");
      cur.style.setProperty("--ry", ((x - .5) * k * 2).toFixed(2) + "deg");
      cur.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
      cur.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
    }
    const px = e.clientX / innerWidth - .5, py = e.clientY / innerHeight - .5;
    document.querySelectorAll("[data-par]").forEach((n) => { const k = parseFloat(n.dataset.par) || 10; n.style.translate = `${(px * k).toFixed(1)}px ${(py * k).toFixed(1)}px`; });
  };
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || !fxOn()) return;
    ev = e;
    const t = e.target.closest ? e.target.closest("[data-tilt],.card,.concert-card,.bside-card") : null;
    if (t !== cur) { if (cur) reset(cur); cur = t; if (cur) cur.classList.add("tilting"); }
    if (!raf) raf = requestAnimationFrame(frame);
    sparkle(e);
  }, { passive: true });
  document.addEventListener("pointerleave", () => { if (cur) { reset(cur); cur = null; } }, true);

  /* ——— 5. блёстки за курсором ——— */
  let lx = 0, ly = 0, lt = 0, live = 0;
  const sparkle = (e) => {
    if (!fineMq.matches || live > 14) return;
    const now = performance.now();
    if (now - lt < 40 || Math.hypot(e.clientX - lx, e.clientY - ly) < 26) return;
    if (e.target.closest && e.target.closest("canvas,input,textarea,select,.xw-body,.player,.ipod,.settings,.lightbox")) return;
    lt = now; lx = e.clientX; ly = e.clientY; live++;
    const s = document.createElement("i"); s.className = "aero-spark";
    const size = 7 + Math.random() * 9;
    s.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;--s:${size.toFixed(1)}px;--dx:${(Math.random() * 30 - 15).toFixed(0)}px;--dy:${(8 + Math.random() * 26).toFixed(0)}px;--h:${Math.random() < .35 ? 190 : Math.random() < .5 ? 315 : 265}`;
    s.addEventListener("animationend", () => { s.remove(); live--; }, { once: true });
    document.body.append(s);
  };


  /* ——— 6. кнопки окон и перетаскивание (2.6.2) ———
     Три круглые кнопки в углу окна — псевдоэлемент :after (84×22 px, right 10, top 8), поэтому ловим клик по координатам.
     «–» сворачивает окно до заголовка, «□» подпрыгивает с блёстками, «×» не закрывает, а встряхивает окно.
     Заголовок можно тащить мышью: окно пружинит обратно на место. */
  const WIN = ".sec>.wrap,.hero>.wrap,.win";
  const toast = (txt) => {
    let t = document.querySelector(".nl-toast"); if (!t) { t = document.createElement("div"); t.className = "nl-toast"; document.body.append(t); }
    t.textContent = txt; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 2200);
  };
  const burstAt = (x, y) => { if (!fxOn()) return; for (let i = 0; i < 9; i++) { const s = document.createElement("i"); s.className = "aero-spark"; s.style.cssText = `left:${x}px;top:${y}px;--s:${(8 + Math.random() * 12).toFixed(0)}px;--dx:${(Math.random() * 120 - 60).toFixed(0)}px;--dy:${(-30 + Math.random() * 80).toFixed(0)}px;--h:${[190, 315, 265][i % 3]}`; s.addEventListener("animationend", () => s.remove(), { once: true }); document.body.append(s); } };
  const hit = (w, e) => { const r = w.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, rx = r.width - 10 - 84; return y >= 6 && y <= 32 && x >= rx - 2 && x <= r.width - 6 ? Math.floor((x - rx) / 28) : -1; };
  document.addEventListener("click", (e) => {
    const w = e.target.closest && e.target.closest(WIN); if (!w || e.target !== w && !e.target.classList.contains("eyebrow")) return;
    const b = hit(w, e); if (b < 0) return;
    if (b === 0) {
      if (w.classList.contains("nl-min")) { w.style.height = w._h + "px"; setTimeout(() => { w.classList.remove("nl-min"); w.style.height = ""; }, 350); }
      else { w._h = w.offsetHeight; w.style.height = w._h + "px"; void w.offsetHeight; w.classList.add("nl-min"); w.style.height = "40px"; }
    } else if (b === 1) { w.classList.remove("nl-pop"); void w.offsetWidth; w.classList.add("nl-pop"); const r = w.getBoundingClientRect(); burstAt(r.left + r.width - 50, r.top + 20); }
    else { w.classList.remove("nl-shake"); void w.offsetWidth; w.classList.add("nl-shake"); setTimeout(() => w.classList.remove("nl-shake"), 560); }
  });
  document.addEventListener("pointermove", (e) => {   // курсор-«рука» только над кнопками
    if (e.pointerType !== "mouse") return;
    const w = e.target.closest && e.target.closest(WIN); if (w && (e.target === w || e.target.classList.contains("eyebrow"))) w.style.cursor = hit(w, e) >= 0 ? "pointer" : ""; 
  }, { passive: true });
  let drag = null;
  document.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || !fxOn() || innerWidth < 900) return;
    const w = e.target.closest && e.target.closest(WIN); if (!w || (e.target !== w && !e.target.classList.contains("eyebrow"))) return;
    const r = w.getBoundingClientRect(); if (e.clientY - r.top > 38 || hit(w, e) >= 0) return;
    drag = { w, x: e.clientX, y: e.clientY }; w.classList.add("nl-dragging"); e.preventDefault();
  });
  document.addEventListener("pointermove", (e) => { if (drag) drag.w.style.translate = `${e.clientX - drag.x}px ${e.clientY - drag.y}px`; });
  const drop = () => { if (!drag) return; const w = drag.w; drag = null; w.classList.remove("nl-dragging"); w.style.translate = "0px 0px"; setTimeout(() => { if (!w.classList.contains("nl-dragging")) w.style.translate = ""; }, 700); };
  document.addEventListener("pointerup", drop); document.addEventListener("pointercancel", drop);


  /* ——— 7. баннер «Обо мне» на главной: подтягиваем текст из data/about.json ——— */
  const fillAbout = () => {
    const box = document.getElementById("homeAbout"); if (!box || box.dataset.ready) return; box.dataset.ready = "1";
    fetch("data/about.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : null).then(a => {
      if (!a) return;
      const set = (k, v) => { if (v) box.querySelectorAll(`[data-wa="${k}"]`).forEach(n => { n.textContent = v; }); };
      set("name", (a.name || "").replace(/\s*\(.*?\)\s*$/, "") || a.name); set("role", a.role); set("intro", a.intro); set("status", a.status);
    }).catch(() => {});
  };

  /* ——— 8. пасхалка: скин Aero = Windows 7 (меню «Пуск», «Свернуть всё», завершение работы) ——— */
  const skin = () => root.dataset.skin || "classic";
  let start = null, peek = null, bye = null;
  const NAV = [["index.html", "Главная", "⌂"], ["about.html", "Обо мне", "☻"], ["arts.html", "Арты", "✎"], ["photos.html", "Фотки", "◉"], ["oasis.html", "Oasis", "♫"], ["webdev.html", "webdev", "</>"], ["interactive.html", "Интерактивчик", "★"]];
  const buildW7 = () => {
    if (start) return;
    start = document.createElement("div"); start.className = "w7-start"; start.setAttribute("role", "menu");
    start.innerHTML = `<div class="w7-l"></div><div class="w7-r"><h4>Скин</h4><button data-sk="classic">Классика</button><button data-sk="aero">Frutiger Aero</button><button data-sk="fluent">Fluent</button><div class="w7-sep"></div><h4>Тема</h4><button data-th="light">☼ Светлая</button><button data-th="dark">☾ Тёмная</button></div><div class="w7-off"><button type="button">Завершение работы ▸</button></div>`;
    const L = start.querySelector(".w7-l");
    NAV.forEach(([h, t, g]) => { if (NL.hidden && NL.hidden.has(h.replace(".html", ""))) return; const a = document.createElement("a"); a.href = h; a.innerHTML = `<i>${g}</i>${t}`; L.append(a); });
    document.body.append(start);
    peek = document.createElement("div"); peek.className = "w7-peek"; peek.title = "Свернуть все окна"; document.body.append(peek);
    bye = document.createElement("div"); bye.className = "w7-bye"; bye.innerHTML = "<span><i></i>Завершение работы…</span>"; document.body.append(bye);
    start.addEventListener("click", (e) => {
      const b = e.target.closest("button"), a = e.target.closest("a");
      if (a) { closeStart(); return; }
      if (!b) return;
      if (b.dataset.sk) { NL.setSkin(b.dataset.sk); closeStart(); }
      else if (b.dataset.th) { NL.setTheme(b.dataset.th); paintStart(); }
      else { closeStart(); bye.classList.add("on"); setTimeout(() => bye.classList.remove("on"), 2200); }
    });
    peek.addEventListener("mouseenter", () => root.classList.add("w7-peeking"));
    peek.addEventListener("mouseleave", () => root.classList.remove("w7-peeking"));
    peek.addEventListener("click", () => { root.classList.toggle("w7-desktop"); root.classList.remove("w7-peeking"); });
  };
  const paintStart = () => { if (!start) return; start.querySelectorAll("[data-sk]").forEach(b => b.classList.toggle("on", b.dataset.sk === skin())); start.querySelectorAll("[data-th]").forEach(b => b.classList.toggle("on", b.dataset.th === (root.dataset.theme || "dark"))); };
  const closeStart = () => start && start.classList.remove("open");
  document.addEventListener("click", (e) => {
    if (skin() !== "aero") return;
    const orb = e.target.closest && e.target.closest(".brand");
    if (orb) { e.preventDefault(); buildW7(); paintStart(); start.classList.toggle("open"); return; }
    if (start && start.classList.contains("open") && !start.contains(e.target)) closeStart();
  }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeStart(); });
  document.addEventListener("nl:skin", () => { closeStart(); root.classList.remove("w7-desktop", "w7-peeking"); });

  /* страница могла перерисоваться: сбросить текущую карточку */
  NL.onPage(() => { cur = null; fillAbout(); });
})();
