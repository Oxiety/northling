/* =====================================================================
   СТРАНИЦА «ОБО МНЕ» (js/about.js) — версия 2.6
   Всё берётся из data/about.json (правится в админке, вкладка «Обо мне»).
   Пустые разделы скрываются сами. Показывается всегда, в том числе в деловом режиме.

   Что умеет сверх обычных текстов:
     • status          — «в сети» рядом с фото (пусто = не показывать)
     • rotator         — слова под именем через | (печатаются по кругу)
     • facts[].icon    — иконка факта (по умолчанию подбирается по названию)
     • skills          — строка «Название | 80» рисует шкалу уровня, просто «Название» — капсулу
     • contacts        — иконка подбирается по названию и ссылке; рядом кнопка «копировать»
   Справа от текста — оглавление, оно подсвечивает раздел, который сейчас на экране.
   ===================================================================== */
(() => {
  "use strict";
  const NL = window.NL;
  const SVGNS = "http://www.w3.org/2000/svg";
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const safeUrl = (u) => /^(https?:|mailto:|tel:)/i.test(u || "") ? u : "";
  const has = (v) => typeof v === "string" && v.trim();
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("no-anim");

  const IC = {
    pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.2 3.2 3.2 14.8 0 18M12 3c-3.2 3.2-3.2 14.8 0 18"/>',
    code: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
    heart: '<path d="M12 20.5S4.5 16 4.5 10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 6-7.5 10.5-7.5 10.5z"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    camera: '<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2l1.3-2h6l1.3 2h1.2A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.4"/>',
    game: '<rect x="3" y="7" width="18" height="11" rx="4"/><path d="M8 10v5M5.5 12.5h5"/><circle cx="16" cy="11.5" r=".7"/><circle cx="18" cy="13.5" r=".7"/>',
    coffee: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10h2a2.5 2.5 0 0 1 0 5h-2M8 3v3M12 3v3"/>',
    cap: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.5V16c3 2.5 9 2.5 12 0v-4.5"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 8 8 6 8-6"/>',
    tg: '<path d="M21 4 3 11l6 2.2L11 20l3-4 5 3.5z"/><path d="m9 13.2 7-5"/>',
    discord: '<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4 3.5V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><circle cx="9" cy="11" r="1"/><circle cx="15" cy="11" r="1"/>',
    github: '<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/>',
    arrow: '<path d="M7 17 17 7M8 7h9v9"/>'
  };
  const icon = (name, cls = "") => { const s = document.createElementNS(SVGNS, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "abi " + cls); s.setAttribute("aria-hidden", "true"); s.innerHTML = IC[name] || IC.star; return s; };

  const guessFact = (t) => {
    t = t.toLowerCase();
    if (/город|локац|страна|живу|откуда|регион/.test(t)) return "pin";
    if (/язык|english|русск/.test(t)) return "globe";
    if (/работ|код|стек|разраб|html|css|js|програм|профес|должн/.test(t)) return "code";
    if (/музык|слуш|плейлист|oasis|групп|трек/.test(t)) return "music";
    if (/фото|снима|камер/.test(t)) return "camera";
    if (/игр|гейм|steam/.test(t)) return "game";
    if (/кофе|чай|еда|кухн/.test(t)) return "coffee";
    if (/учёб|учеб|школ|универ|образ|курс/.test(t)) return "cap";
    if (/люб|хобби|увлеч|интерес/.test(t)) return "heart";
    if (/возраст|лет|рожд|день/.test(t)) return "bolt";
    return "star";
  };
  const guessContact = (c) => {
    const t = ((c.label || "") + " " + (c.url || "") + " " + (c.value || "")).toLowerCase();
    if (/mailto:|e-?mail|почт|@.+\..+/.test(t) && !/t\.me/.test(t)) return "mail";
    if (/telegram|t\.me|телег|\btg\b/.test(t)) return "tg";
    if (/discord|дискорд/.test(t)) return "discord";
    if (/github/.test(t)) return "github";
    return "link";
  };

  NL.onPage(() => {
    const root = document.getElementById("about");
    if (!root) return;
    const timers = new Set();
    const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
    NL.onCleanup(() => { timers.forEach(clearTimeout); timers.clear(); });

    NL.loadTx("data/about.json", root).then((C) => {
      if (NL.signal.aborted) return;
      const $ = (id) => root.querySelector("#" + id);
      const list = (k) => (Array.isArray(C[k]) ? C[k] : []);
      const fill = (box, section, nodes) => { box.replaceChildren(...nodes); section.hidden = !nodes.length; };
      const stagger = (nodes) => nodes.forEach((n, i) => { n.classList.add("ab-r"); n.style.setProperty("--i", Math.min(i, 8)); });

      /* ——— фото или заглушка, статус ——— */
      const hasPhoto = has(C.photo), photo = $("abPhoto"), img = photo.querySelector("img");
      photo.hidden = !hasPhoto; $("abInitial").hidden = hasPhoto;
      $("abAvatar").classList.toggle("no-photo", !hasPhoto);
      if (hasPhoto) NL.applyFit(img, C.photo_fit, C.photo_fit_mobile);
      $("abStatus").hidden = !has(C.status);
      if (!has(C.role)) root.querySelector(".ab-role").hidden = true;
      if (!has(C.intro)) root.querySelector(".ab-bubble").hidden = true;

      /* ——— бегущие слова под именем ——— */
      const words = String(C.rotator || "").split("|").map((s) => s.trim()).filter(Boolean);
      const rot = $("abRot");
      if (words.length) {
        rot.hidden = false;
        const out = rot.querySelector("b");
        if (calm() || words.length === 1) out.textContent = words.join(" · ");
        else {
          let w = 0, i = 0, del = false;
          const step = () => {
            const word = words[w];
            out.textContent = word.slice(0, i);
            if (!del && i === word.length) { del = true; return later(step, 1500); }
            if (del && i === 0) { del = false; w = (w + 1) % words.length; return later(step, 300); }
            i += del ? -1 : 1;
            later(step, del ? 28 : 70);
          };
          step();
        }
      }

      /* ——— быстрые контакты в шапке ——— */
      const contacts = list("contacts").filter((c) => has(c.value));
      const quick = $("abQuick"); quick.replaceChildren();
      contacts.filter((c) => safeUrl(c.url)).slice(0, 4).forEach((c) => {
        const a = el("a", "ab-qk"); a.href = safeUrl(c.url); a.title = (c.label || "") + ": " + c.value; a.setAttribute("aria-label", c.label || c.value);
        if (/^https?:/i.test(a.href)) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
        a.append(icon(guessContact(c))); quick.append(a);
      });
      quick.hidden = !quick.children.length;

      /* ——— о себе ——— */
      $("abBio").hidden = !has(C.bio);

      /* ——— факты ——— */
      const facts = list("facts").filter((f) => has(f.label) || has(f.value)).map((f, i) => {
        const li = el("li", "ab-fact t" + (i % 4)); li.dataset.tilt = "6";
        const orb = el("span", "ab-orbi"); orb.append(icon(f.icon && f.icon !== "auto" ? f.icon : guessFact((f.label || "") + " " + (f.value || ""))));
        const t = el("span", "ab-ft"); t.append(el("small", "", f.label || ""), el("b", "", f.value || ""));
        li.append(orb, t, el("i", "ab-glare")); return li;
      });
      stagger(facts); fill($("abFactsList"), $("abFacts"), facts);

      /* ——— навыки: «Название | 80» = шкала, иначе капсула ——— */
      const parsed = list("skills").filter(has).map((s) => { const m = String(s).split("|"); const lv = parseFloat(m[1]); return { name: m[0].trim(), lv: Number.isFinite(lv) ? Math.max(0, Math.min(100, lv)) : null }; }).filter((s) => s.name);
      const bars = parsed.filter((s) => s.lv != null).map((s) => {
        const d = el("div", "ab-bar"); d.style.setProperty("--lv", s.lv + "%");
        const top = el("div", "ab-bar-t"); top.append(el("b", "", s.name), el("span", "", Math.round(s.lv) + "%"));
        const tr = el("div", "ab-track"); tr.append(el("i", ""));
        d.append(top, tr); return d;
      });
      const chips = parsed.filter((s) => s.lv == null).map((s, i) => { const li = el("li", "ab-chip g" + (i % 4)); li.append(el("i", "gem"), document.createTextNode(s.name)); return li; });
      stagger(bars); stagger(chips);
      $("abBars").replaceChildren(...bars); $("abBars").hidden = !bars.length;
      fill($("abSkillsList"), $("abSkills"), chips); $("abSkills").hidden = !parsed.length;

      /* ——— опыт ——— */
      const exp = list("experience").filter((e) => has(e.title)).map((e) => {
        const li = el("li", "ab-ev"), card = el("div", "ab-ev-card");
        if (has(e.period)) card.append(el("span", "ab-when", e.period));
        card.append(el("h3", "", e.title));
        if (has(e.place)) card.append(el("p", "where", e.place));
        if (has(e.text)) card.append(el("p", "txt", e.text));
        li.append(el("i", "ab-bead"), card); return li;
      });
      stagger(exp); fill($("abExpList"), $("abExp"), exp);

      /* ——— проекты ——— */
      const MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
      const projDate = (v) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v).trim()); return m ? `${+m[3]} ${MONTHS[+m[2] - 1] || ""} ${m[1]}` : String(v).trim(); };
      const projs = list("projects").filter((p) => has(p.title)).map((p) => {
        const url = safeUrl(p.url), a = el(url ? "a" : "div", "ab-proj"); a.dataset.tilt = "5";
        if (url) { a.href = url; if (/^https?:/i.test(url)) { a.target = "_blank"; a.rel = "noopener noreferrer"; } }
        const bar = el("div", "ab-proj-bar"); bar.append(el("i", ""), el("i", ""), el("i", ""));
        let host = ""; try { host = url ? new URL(url).hostname.replace(/^www\./, "") : ""; } catch (_) {}
        bar.append(el("span", "", host || "project"));
        const body = el("div", "ab-proj-body"); body.append(el("h3", "", p.title)); if (has(p.text)) body.append(el("p", "", p.text));
        if (has(p.date)) { const dt = el("div", "ab-proj-date"); dt.append(el("i", ""), el("span", "", "создан"), el("b", "", projDate(p.date))); body.append(dt); }
        a.append(bar, body);
        if (url) { const go = el("span", "ab-go"); go.append(icon("arrow")); a.append(go); }
        a.append(el("i", "ab-glare")); return a;
      });
      stagger(projs); fill($("abProjList"), $("abProj"), projs);

      /* ——— контакты ——— */
      const cts = contacts.map((c) => {
        const wrap = el("div", "ab-ct"), url = safeUrl(c.url), a = el(url ? "a" : "div", "ab-ct-main");
        if (url) { a.href = url; if (/^https?:/i.test(url)) { a.target = "_blank"; a.rel = "noopener noreferrer"; } }
        const orb = el("span", "ab-orbi big"); orb.append(icon(guessContact(c)));
        const t = el("span", "ab-ft"); t.append(el("small", "", c.label || ""), el("b", "", c.value));
        a.append(orb, t); wrap.append(a);
        const cp = el("button", "ab-cp"); cp.type = "button"; cp.title = "Копировать"; cp.setAttribute("aria-label", "Копировать: " + c.value); cp.append(icon("copy"));
        cp.addEventListener("click", async () => {
          try { await navigator.clipboard.writeText(c.value); }
          catch (_) { const ta = el("textarea"); ta.value = c.value; ta.style.cssText = "position:fixed;opacity:0"; document.body.append(ta); ta.select(); try { document.execCommand("copy"); } catch (_) {} ta.remove(); }
          NL.toast && NL.toast("Скопировано: " + c.value);
          cp.classList.add("done"); later(() => cp.classList.remove("done"), 1200);
        });
        wrap.append(cp); return wrap;
      });
      stagger(cts); fill($("abContactsList"), $("abContacts"), cts);

      /* ——— номера разделов и оглавление ——— */
      const secs = [...root.querySelectorAll(".ab-pane")].filter((s) => !s.hidden);
      const rail = $("abRail"); rail.replaceChildren();
      secs.forEach((s, i) => {
        const n = String(i + 1).padStart(2, "0"); s.querySelector(".ab-n").textContent = n;
        const a = el("a"); a.href = "#" + s.id; a.dataset.for = s.id; a.append(el("i", "", n), document.createTextNode(s.querySelector("h2").textContent.trim()));
        rail.append(a);
      });
      rail.hidden = secs.length < 2;
      root.querySelector(".ab-body").classList.toggle("no-rail", rail.hidden);

      /* ——— появление при прокрутке и подсветка оглавления ——— */
      const reveal = [...root.querySelectorAll(".ab-r")];
      if (!("IntersectionObserver" in window) || calm()) reveal.forEach((n) => n.classList.add("in"));
      else {
        const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.1, rootMargin: "0px 0px -6% 0px" });
        reveal.forEach((n) => io.observe(n));
        NL.onCleanup(() => io.disconnect());
      }
      if ("IntersectionObserver" in window && secs.length) {
        const spy = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) rail.querySelectorAll("a").forEach((a) => a.classList.toggle("on", a.dataset.for === e.target.id)); }), { rootMargin: "-30% 0px -60% 0px" });
        secs.forEach((s) => spy.observe(s));
        NL.onCleanup(() => spy.disconnect());
      }
      document.dispatchEvent(new CustomEvent("nl:fx"));      // js/aero.js подцепит наклон карточек
    });
  });
})();
