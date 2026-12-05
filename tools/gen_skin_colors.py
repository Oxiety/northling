#!/usr/bin/env python3
"""
Генератор css/skins-auto.css (запускать из корня проекта: python3 tools/gen_skin_colors.py).

Зачем: в стилях сотни захардкоженных фиолетовых и розовых цветов (градиенты, тени, свечения). Вместо ручной подгонки каждого,
скрипт берёт все правила, где есть такие цвета, и для скинов Aero и Fluent выпускает копии с цветами, сдвинутыми по оттенку:
  Aero:   фиолетовый -> голубой (hue 207), розовый -> мятно-зелёный (hue 150)
  Fluent: фиолетовый -> индиго (hue 232, чуть тусклее), розовый -> бирюзовый (hue 172)
В Oasis красные, а во Fluent ещё и зелёные webdev-цвета тоже уходят в палитру скина.
Глобальные переменные (на html / :root / body) не трогаются: их задаёт css/skins.css; переменные внутри компонентов (.arcade-page{--pg}, .ab-proj{--tile}) пересчитываются. После правок в base.css / skins.css запусти заново.
"""
import re, colorsys, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = ["css/base.css", "css/theme.css", "css/player.css", "css/interactive.css", "css/toys-about.css", "css/tiles.css"]
V262 = "css/skins.css"
OUT = "css/skins-auto.css"

def strip_comments(s): return re.sub(r"/\*.*?\*/", "", s, flags=re.S)

def split_top(s, sep=","):
    out, d, cur = [], 0, ""
    for ch in s:
        if ch in "([": d += 1
        elif ch in ")]": d -= 1
        if ch == sep and d == 0: out.append(cur); cur = ""
        else: cur += ch
    out.append(cur); return out

def parse_blocks(css):
    """-> список (prelude, body); у @media body — вложенный текст."""
    i, n, res = 0, len(css), []
    while i < n:
        j = css.find("{", i)
        if j < 0: break
        prelude = css[i:j].strip(); d, k = 1, j + 1
        while k < n and d:
            if css[k] == "{": d += 1
            elif css[k] == "}": d -= 1
            k += 1
        res.append((prelude, css[j + 1:k - 1])); i = k
    return res

HEX = re.compile(r"(?<![\w-])#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b|%23([0-9a-fA-F]{6})(?![0-9a-fA-F])")
RGB = re.compile(r"rgba?\(\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)\s*(?:[,/]\s*([\d.]+%?)\s*)?\)")

def hsl_of(r, g, b):
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255); return h * 360, s, l

def classify(h, s, extra):
    if s < .22: return None
    if 225 <= h < 300: return "purple"
    if 300 <= h <= 348: return "pink"
    if "red" in extra and (h >= 340 or h <= 18) and s > .45: return "red"
    if "green" in extra and 95 <= h <= 165 and s > .35: return "green"
    return None

PAL = {"aero": {"purple": 207, "pink": 150, "red": 207, "green": None}, "fluent": {"purple": 232, "pink": 172, "red": 232, "green": 172}}

def shift(r, g, b, skin, extra):
    h, s, l = hsl_of(r, g, b); c = classify(h, s, extra)
    if not c or PAL[skin][c] is None: return None
    nh = PAL[skin][c]; ns = s * (0.72 if skin == "fluent" else 1)
    rr, gg, bb = colorsys.hls_to_rgb(nh / 360, l, ns); return round(rr * 255), round(gg * 255), round(bb * 255)

def recolor(text, skin, extra):
    def hx(m):
        raw = m.group(1) or m.group(2); pre = "#" if m.group(1) else "%23"
        if len(raw) == 3: raw = "".join(ch * 2 for ch in raw)
        a = raw[6:] if len(raw) == 8 else ""
        r, g, b = int(raw[0:2], 16), int(raw[2:4], 16), int(raw[4:6], 16)
        t = shift(r, g, b, skin, extra)
        return pre + "%02x%02x%02x" % t + a if t else m.group(0)
    def rg(m):
        r, g, b = float(m.group(1)), float(m.group(2)), float(m.group(3)); t = shift(r, g, b, skin, extra)
        if not t: return m.group(0)
        al = m.group(4)
        return f"rgba({t[0]},{t[1]},{t[2]},{al})" if al else f"rgb({t[0]},{t[1]},{t[2]})"
    return RGB.sub(rg, HEX.sub(hx, text))

def has_target(text, extra):
    for m in HEX.finditer(text):
        raw = m.group(1) or m.group(2)
        if len(raw) == 3: raw = "".join(ch * 2 for ch in raw)
        if classify(*hsl_of(int(raw[0:2], 16), int(raw[2:4], 16), int(raw[4:6], 16))[:2], extra): return True
    for m in RGB.finditer(text):
        if classify(*hsl_of(float(m.group(1)), float(m.group(2)), float(m.group(3)))[:2], extra): return True
    return False

def skin_selector(sel, skin):
    sel = sel.strip()
    if sel.startswith(":root"): return None
    if sel.startswith("html") and not re.match(r"html\w", sel): return f'html[data-skin="{skin}"]' + sel[4:]
    return f'html[data-skin="{skin}"] ' + sel

def decls(body):
    return [d.strip() for d in split_top(body, ";") if d.strip()]

def gen_rules(blocks, skin, kf_names, out):
    for prelude, body in blocks:
        if prelude.startswith("@media") or prelude.startswith("@supports"):
            inner = []; gen_rules(parse_blocks(body), skin, kf_names, inner)
            if inner: out.append(prelude + "{" + "\n".join(inner) + "}")
            continue
        if prelude.startswith("@"): continue
        sels = split_top(prelude)
        sel_text = prelude.lower()
        extra = set()
        if any(w in sel_text for w in ("oasis", "bside", "concert")): extra.add("red")
        if skin == "fluent" and ("webdev" in sel_text or "app-web" in sel_text or "b-web" in sel_text): extra.add("green")
        scoped = not any(re.match(r"\s*(html|:root|body)\b", x) for x in sels)
        ds = [d for d in decls(body) if scoped or not d.startswith("--")]
        keep = []
        for d in ds:
            uses_kf = any(re.search(r"\b" + re.escape(k) + r"\b", d) for k in kf_names) if d.startswith("animation") else False
            if has_target(d, extra) or uses_kf:
                nd = recolor(d, skin, extra)
                for k in kf_names: nd = re.sub(r"\b" + re.escape(k) + r"\b", k + "-" + skin, nd) if nd.startswith("animation") else nd
                keep.append(nd)
        # шорthand `background:` сбрасывает background-clip/size/position — тянем за собой соседние background-* из правила
        if any(k.startswith("background:") for k in keep):
            have = set(keep)
            keep = keep + [d for d in ds if re.match(r"(-webkit-)?background-(clip|size|position|repeat|origin)", d) and d not in have]
        if not keep: continue
        ss = [skin_selector(s, skin) for s in sels]; ss = [s for s in ss if s]
        if ss: out.append(",".join(ss) + "{" + ";".join(keep) + "}")

def main():
    os.chdir(ROOT)
    v262 = open(V262, encoding="utf-8").read()
    cut = v262.find("СКИН: FRUTIGER AERO"); base262 = v262[:cut] if cut > 0 else v262
    css = "\n".join(strip_comments(open(p, encoding="utf-8").read()) for p in SRC) + "\n" + strip_comments(base262)
    blocks = parse_blocks(css)
    def flat(bl):
        for p_, b_ in bl:
            if p_.startswith("@media") or p_.startswith("@supports"): yield from flat(parse_blocks(b_))
            else: yield p_, b_
    allb = list(flat(blocks))
    kfs = {p_.split()[1]: b_ for p_, b_ in allb if p_.startswith("@keyframes")}
    kf_names = [k for k, b_ in kfs.items() if has_target(b_, {"red", "green"})]
    head = "/* АВТОГЕНЕРАЦИЯ tools/gen_skin_colors.py — не править руками. Цвета Классики, сдвинутые под скины Aero и Fluent. */\n"
    parts = [head]
    for skin in ("aero", "fluent"):
        for k in kf_names:
            nb = recolor(kfs[k], skin, {"red", "green"} if False else set())
            parts.append(f"@keyframes {k}-{skin}{{{nb}}}")
        out = []; gen_rules([(p_, b_) for p_, b_ in blocks if not p_.startswith("@keyframes")], skin, kf_names, out)
        parts.append(f"/* ——— {skin} ——— */"); parts += out
    open(OUT, "w", encoding="utf-8").write("\n".join(parts) + "\n")
    print(OUT, os.path.getsize(OUT) // 1024, "KB;", "keyframes:", kf_names)
main()
