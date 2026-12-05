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
  /* 2.6.1: мягкие цветные свечения за страницей (цвет задаётся переменными --amb1..3 в css/base.css) */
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


  /* ——— 6. окна: настоящие кнопки –, □, × и перетаскивание (2.6.2.2) ———
     В заголовок каждого окна (есть дочерний .eyebrow) добавляется блок из трёх <button>.
       –  сворачивает окно до заголовка и разворачивает обратно
       □  разворачивает окно на весь экран (Esc или повторный клик возвращают)
       ×  не закрывает, а встряхивает окно
     Заголовок можно тащить мышью (только на компьютере): окно пружинит обратно. */
  const WIN = ".sec>.wrap,.hero>.wrap,.win";
  const GL = {
    min: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 8.5h7" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    max: '<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="2.4" y="2.6" width="7.2" height="6.8" rx="1.3" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>',
    cls: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3L3 9" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>'
  };
  /* Кнопки в заголовке окна — чистая декорация: не кнопки, не фокусируются, ничего не делают. */
  const decorate = () => {
    document.querySelectorAll(WIN).forEach((w) => {
      if (w.querySelector(":scope>.nl-wc") || !(w.querySelector(":scope>.eyebrow") || (w.matches(".hero>.wrap") && w.querySelector(".eyebrow.pillish")))) return;
      const box = document.createElement("span"); box.className = "nl-wc"; box.setAttribute("aria-hidden", "true");
      box.innerHTML = `<i class="wc-min">${GL.min}</i><i class="wc-max">${GL.max}</i><i class="wc-x">${GL.cls}</i>`;
      w.append(box);
    });
  };
  let drag = null;
  document.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || !fxOn() || innerWidth < 900) return;
    const eb = e.target.closest && e.target.closest(".eyebrow"); if (!eb) return;
    const w = eb.closest(WIN); if (!w || !w.querySelector(":scope>.nl-wc") || getComputedStyle(eb).position !== "absolute" || w.classList.contains("nl-max") || w.classList.contains("nl-min")) return;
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


  /* ——— 9. «(В РАЗРАБОТКЕ)» в заголовке («Интерактивчик», «Обо мне») уходит в бейдж, а не клеится к слову ——— */
  const badgeTitle = () => {
    document.querySelectorAll("h1.neon [data-tx=title], .ab-hero h1[data-tx=name]").forEach(t => {
      if (t.dataset.badgeWatch) return; t.dataset.badgeWatch = "1";
      const h = t.closest("h1");
      const run = () => {
        const m = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(t.textContent); if (!m) return;
        t.textContent = m[1];
        let b = h.nextElementSibling && h.nextElementSibling.classList.contains("neon-badge") ? h.nextElementSibling : null;
        if (!b) { b = document.createElement("span"); b.className = "neon-badge"; h.after(b); }
        b.textContent = m[2];
      };
      run(); new MutationObserver(run).observe(t, { childList: true, characterData: true, subtree: true });
    });
  };

  /* страница могла перерисоваться: сбросить текущую карточку */
  NL.onPage(() => { cur = null; fillAbout(); decorate(); badgeTitle(); });
})();
