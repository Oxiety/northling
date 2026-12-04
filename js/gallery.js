/* Запускается при загрузке страницы и при каждом бесшовном переходе (см. js/core.js) */
NL.onPage(() => {
  "use strict";
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[ch]));
  // Ссылки в описаниях делаем кликабельными (текст сначала экранируется).
  const linkify = (value) => esc(value).replace(/https?:\/\/[^\s<]+?(?=[.,!?)]*(\s|$))/g, url => `<a href="${url}" target="_blank" rel="noopener">${url}</a>`);

  /* ——— просмотрщик: <dialog> поверх всего сайта ——— */
  const viewer = document.getElementById("viewer");
  const gallery = document.querySelector("[data-gallery]");
  if (!viewer || !gallery) return;
  const signal = NL.signal;
  const q = (sel) => viewer.querySelector(sel);
  const big = q(".v-stage img"), strip = q(".v-strip"), stage = q(".v-stage");
  let items = [], current = 0, startX = null;

  const show = (index) => {
    current = (index + items.length) % items.length;
    const item = items[current];
    viewer.classList.remove("zoomed");
    big.src = item.image;
    big.alt = item.title;
    q(".v-count").textContent = `${current + 1} / ${items.length}`;
    q(".v-title").textContent = item.title;
    q(".v-meta").textContent = [item.date, item.place].filter(Boolean).join(" · ");
    q(".v-text").innerHTML = item.text.map(t => `<p>${linkify(t)}</p>`).join("");
    q(".v-open").href = item.image;
    [...strip.children].forEach((thumb, i) => thumb.setAttribute("aria-current", String(i === current)));
    const thumb = strip.children[current];
    strip.scrollLeft = thumb.offsetLeft - strip.clientWidth / 2 + thumb.clientWidth / 2;
  };
  const open = (index) => {
    viewer.showModal();
    document.documentElement.classList.add("menu-open");     // страница под окном не прокручивается
    show(index);
  };
  viewer.addEventListener("close", () => document.documentElement.classList.remove("menu-open"));
  NL.onCleanup(() => { if (viewer.open) viewer.close(); });

  q(".v-close").addEventListener("click", () => viewer.close());
  q(".v-prev").addEventListener("click", () => show(current - 1));
  q(".v-next").addEventListener("click", () => show(current + 1));
  big.addEventListener("click", () => viewer.classList.toggle("zoomed"));
  stage.addEventListener("click", e => { if (e.target === stage) viewer.close(); });
  document.addEventListener("keydown", e => {
    if (!viewer.open) return;
    if (e.key === "ArrowLeft") show(current - 1);
    if (e.key === "ArrowRight") show(current + 1);
  }, { signal });
  stage.addEventListener("touchstart", e => { startX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  stage.addEventListener("touchend", e => {
    if (startX === null || viewer.classList.contains("zoomed")) return;
    const dx = e.changedTouches[0].clientX - startX;
    startX = null;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
  });

  /* ——— сетка: картинки целиком, ряды выравниваются по ширине ——— */
  (async () => {
    const type = gallery.dataset.gallery;
    try {
      const response = await fetch(`data/${type}.json`, { cache: "no-cache" });
      if (!response.ok) throw new Error("Не удалось загрузить галерею");
      const data = await response.json();
      items = (Array.isArray(data.items) ? data.items : []).filter(item => item.image).map(item => {
        // В старых записях location повторяет описание (alt): повторы убираем.
        const text = [...new Set([item.caption, item.alt].map(t => String(t || "").trim()).filter(Boolean))];
        const place = String(item.location || "").trim();
        return { image: item.image, title: item.title || "Без названия", date: item.date || "", place: text.includes(place) ? "" : place, text };
      });
      if (!items.length) {
        gallery.innerHTML = '<p class="gallery-empty">Пока здесь пусто.</p>';
        return;
      }
      gallery.innerHTML = items.map(item => `<button class="tile-art" type="button" aria-label="Открыть: ${esc(item.title)}"><img src="${esc(item.image)}" alt="${esc(item.title)}" loading="lazy" decoding="async"><span class="cap">${esc(item.title)}</span></button>`).join("");
      strip.innerHTML = items.map(item => `<button type="button" aria-label="${esc(item.title)}"><img src="${esc(item.image)}" alt="" loading="lazy" decoding="async"></button>`).join("");
      [...gallery.children].forEach((tile, i) => {
        const img = tile.querySelector("img");
        const size = () => { if (img.naturalHeight) tile.style.setProperty("--ar", (img.naturalWidth / img.naturalHeight).toFixed(3)); };
        img.complete ? size() : img.addEventListener("load", size, { once: true });
        tile.addEventListener("click", () => open(i));
      });
      [...strip.children].forEach((thumb, i) => thumb.addEventListener("click", () => show(i)));
    } catch (error) {
      gallery.innerHTML = '<p class="gallery-empty">Не получилось загрузить галерею.</p>';
      console.error(error);
    }
  })();
});
