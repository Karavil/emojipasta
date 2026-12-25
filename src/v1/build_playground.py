import base64, json, os

WORK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DIST = f"{WORK}/fonts/v1"

FONTS = [
    ("inter", "Emojipasta Sans (Inter)",     "Clean modern sans — deadpan contrast makes the emoji chaos hit hardest",   f"{DIST}/EmojipastaSans-Inter.woff2",       "EmojipastaSansInter"),
    ("geist", "Emojipasta Geist",            "Crisp Vercel tech-UI sans — like an unhinged changelog or docs site",      f"{DIST}/EmojipastaGeist.woff2",            "EmojipastaGeist"),
    ("serif", "Emojipasta Serif (Instrument)","High-fashion editorial serif — luxury magazine meets feral texts",        f"{DIST}/EmojipastaSerif-Instrument.woff2", "EmojipastaSerifInstrument"),
    ("mono",  "Emojipasta Mono (Geist Mono)","Developer terminal mono — makes code comments & PRs deeply inappropriate", f"{DIST}/EmojipastaMono-Geist.woff2",       "EmojipastaMonoGeist"),
    ("comic", "Emojipasta Comic (Neue)",     "Bold comic sans energy — full chaotic shitpost aesthetic",                 f"{DIST}/EmojipastaComic.woff2",            "EmojipastaComic"),
]

font_faces = []
for fid, label, desc, path, fam in FONTS:
    b64 = base64.b64encode(open(path, "rb").read()).decode()
    font_faces.append(f"""@font-face {{
  font-family: "{fam}";
  src: url("data:font/woff2;base64,{b64}") format("woff2");
  font-display: block;
}}""")

font_meta_js = json.dumps([
    {"id": fid, "label": label, "desc": desc, "fam": fam}
    for fid, label, desc, _, fam in FONTS
])

html = f"""<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Emojipasta Font Lab — Real Apple-Emoji OpenType Fonts</title>
<style>
{chr(10).join(font_faces)}

:root {{
  --bg: #f6f6f4;
  --card: #ffffff;
  --ink: #121214;
  --muted: #62646d;
  --border: #e5e5e2;
  --accent: #e11d48;
  --accent-soft: #fff1f2;
  --pill: #f1f1ee;
  --pill-active: #141416;
  --pill-active-text: #ffffff;
}}

* {{ box-sizing: border-box; }}
html, body {{
  margin: 0;
  padding: 0;
  background: var(--bg);
  color: var(--ink);
  font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
  -webkit-font-smoothing: antialiased;
}}

.wrap {{
  max-width: 1120px;
  margin: 0 auto;
  padding: 28px 24px 64px;
}}

header {{
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
}}

h1 {{
  font-size: 28px;
  line-height: 1.15;
  letter-spacing: -0.03em;
  margin: 0 0 6px;
}}

.sub {{
  color: var(--muted);
  font-size: 14px;
  margin: 0;
  max-width: 680px;
  line-height: 1.45;
}}

.badge-row {{
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}}

.badge {{
  font-size: 12px;
  font-weight: 600;
  padding: 5px 10px;
  border-radius: 999px;
  background: var(--card);
  border: 1px solid var(--border);
  color: var(--ink);
}}

.badge.hot {{
  background: var(--accent-soft);
  border-color: #fecdd3;
  color: #be123c;
}}

.card {{
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 18px;
  padding: 22px 24px;
  margin-bottom: 20px;
  box-shadow: 0 1px 2px rgba(0,0,0,0.03);
}}

.controls-grid {{
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;
  margin-bottom: 18px;
}}

@media (max-width: 820px) {{
  .controls-grid {{ grid-template-columns: 1fr; }}
}}

.ctrl-label {{
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--muted);
  margin-bottom: 8px;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}}

.pills {{
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}}

button.pill {{
  appearance: none;
  border: 1px solid var(--border);
  background: var(--pill);
  color: var(--ink);
  font-size: 13px;
  font-weight: 600;
  padding: 7px 12px;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.12s ease;
}}

button.pill:hover {{
  border-color: #bdbdb8;
}}

button.pill.active {{
  background: var(--pill-active);
  color: var(--pill-active-text);
  border-color: var(--pill-active);
}}

button.pill.spicy-active {{
  background: #be123c;
  color: #fff;
  border-color: #be123c;
}}

.stage-wrap {{
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 20px 22px;
  background: #fcfcfb;
}}

textarea.live-input {{
  width: 100%;
  min-height: 148px;
  border: none;
  outline: none;
  resize: vertical;
  background: transparent;
  color: var(--ink);
  font-size: 28px;
  line-height: 1.55;
  letter-spacing: -0.01em;
  padding: 0;
  margin: 0;
}}

.stage-meta {{
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--border);
  font-size: 12px;
  color: var(--muted);
}}

.raw-proof {{
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  background: #f3f3ef;
  padding: 5px 10px;
  border-radius: 8px;
  color: #3f3f46;
  max-width: 100%;
  overflow-x: auto;
  white-space: nowrap;
}}

.presets {{
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}}

button.preset {{
  appearance: none;
  border: 1px solid var(--border);
  background: #fff;
  color: var(--ink);
  font-size: 12px;
  font-weight: 500;
  padding: 6px 11px;
  border-radius: 999px;
  cursor: pointer;
}}

button.preset:hover {{
  background: #f5f5f2;
  border-color: #c7c7c2;
}}

.section-title {{
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.01em;
  margin: 0 0 4px;
}}

.section-sub {{
  font-size: 13px;
  color: var(--muted);
  margin: 0 0 16px;
}}

.compare-list {{
  display: flex;
  flex-direction: column;
  gap: 12px;
}}

.compare-row {{
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 16px 18px;
  background: #fff;
}}

.compare-head {{
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  margin-bottom: 8px;
}}

.compare-name {{
  font-size: 13px;
  font-weight: 700;
  color: var(--ink);
}}

.compare-desc {{
  font-size: 12px;
  color: var(--muted);
}}

.compare-sample {{
  font-size: 24px;
  line-height: 1.55;
  color: var(--ink);
  word-break: break-word;
}}

.spice-grid {{
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}}

@media (max-width: 820px) {{
  .spice-grid {{ grid-template-columns: 1fr; }}
}}

.spice-card {{
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 15px 17px;
  background: #fcfcfb;
}}

.spice-tag {{
  display: inline-block;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 3px 8px;
  border-radius: 6px;
  background: var(--pill);
  color: var(--ink);
  margin-bottom: 8px;
}}

.spice-tag.t2 {{ background: #ffe4e6; color: #be123c; }}
.spice-tag.t3 {{ background: #881337; color: #fff; }}

.size-row {{
  display: flex;
  align-items: center;
  gap: 8px;
}}

input[type="range"] {{
  accent-color: #141416;
  width: 110px;
}}

.feat-code {{
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  text-transform: none;
  letter-spacing: 0;
  font-weight: 500;
  color: var(--muted);
}}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <h1>Emojipasta Font Lab</h1>
      <p class="sub">Real standalone OpenType fonts with embedded Apple emojis (<code>sbix</code> PNGs), 400+ word/phrase rules, sentence-level recurrent mood memory, and 4 built-in spice levels controlled purely by OpenType stylistic sets. Zero JavaScript does any text rewriting — the browser font shaper draws every emoji from plain ASCII.</p>
    </div>
    <div class="badge-row">
      <span class="badge">5 Real .woff2 Fonts</span>
      <span class="badge">165 Apple Emojis</span>
      <span class="badge hot">Pure OpenType GSUB</span>
    </div>
  </header>

  <section class="card">
    <div class="controls-grid">
      <div>
        <div class="ctrl-label">
          <span>1. Spice level</span>
          <span class="feat-code" id="featReadout">font-feature-settings: "calt" 1, "ss02" 1</span>
        </div>
        <div class="pills" id="spicePills">
          <button type="button" class="pill" data-spice="off">Off (Plain)</button>
          <button type="button" class="pill" data-spice="mild">1. Mild &amp; Silly</button>
          <button type="button" class="pill" data-spice="medium">2. Cheeky</button>
          <button type="button" class="pill active spicy-active" data-spice="spicy">3. Flirty / Spicy</button>
          <button type="button" class="pill" data-spice="unhinged">4. Unhinged Max</button>
        </div>
      </div>

      <div>
        <div class="ctrl-label">
          <span>2. Base typeface</span>
          <span class="size-row">Size <input id="sizeSlider" type="range" min="18" max="42" value="28" /> <span id="sizeVal">28px</span></span>
        </div>
        <div class="pills" id="fontPills"></div>
      </div>
    </div>

    <div class="stage-wrap">
      <textarea id="liveBox" class="live-input" spellcheck="false">this is going to be so hard to finish tonight, please come over and help me work on this big package.</textarea>
      <div class="stage-meta">
        <span>Actual underlying text (copy-pasting stays 100% plain ASCII):</span>
        <span class="raw-proof" id="rawProof"></span>
      </div>
    </div>

    <div class="presets">
      <button type="button" class="preset" data-text="this is going to be so hard to finish tonight, please come over and help me work on this big package.">Double entendre</button>
      <button type="button" class="preset" data-text="please send the quarterly report before the deadline, the boss wants a quick sync and check in.">Corporate Slack</button>
      <button type="button" class="preset" data-text="you look hot tonight and i literally cannot stop thinking about your sweet lips, come over.">Late-night text</button>
      <button type="button" class="preset" data-text="bro that bug was crazy, we are cooked, lol literally dying trying to ship this code fast!">Dev shitpost</button>
      <button type="button" class="preset" data-text="you look hot today and i hope the quarterly spreadsheet goes well.">Mood carryover test</button>
      <button type="button" class="preset" data-text="that thick juicy peach cake tasted so good i am obsessed, no cap.">Food / brainrot</button>
    </div>
  </section>

  <section class="card">
    <h2 class="section-title">Same sentence across all 4 spice levels (Emojipasta Sans / Inter)</h2>
    <p class="section-sub">One single <code>.ttf</code> / <code>.woff2</code> file — switching <code>ss01</code> / default / <code>ss02</code> / <code>ss03</code> changes the emoji density and spice with zero JS.</p>
    <div class="spice-grid" id="spiceLadder"></div>
  </section>

  <section class="card">
    <h2 class="section-title">Same text across 5 different base fonts</h2>
    <p class="section-sub">Every row below renders your live text above using the selected spice level, showing how different base typefaces change the comedic contrast.</p>
    <div class="compare-list" id="fontCompare"></div>
  </section>
</div>

<script>
const FONTS = {font_meta_js};
const SPICE_CSS = {{
  off:      '"calt" 1, "ss04" 1',
  mild:     '"calt" 1, "ss01" 1',
  medium:   '"calt" 1',
  spicy:    '"calt" 1, "ss02" 1',
  unhinged: '"calt" 1, "ss03" 1',
}};
const SPICE_META = [
  {{ id: "mild",     name: "Level 1 — Mild & Silly (ss01)",       cls: "" }},
  {{ id: "medium",   name: "Level 2 — Cheeky Default (calt)",     cls: "" }},
  {{ id: "spicy",    name: "Level 3 — Flirty / Spicy (ss02)",     cls: "t2" }},
  {{ id: "unhinged", name: "Level 4 — Unhinged Max (ss03)",       cls: "t3" }},
];

let state = {{ fontId: "inter", spice: "spicy", size: 28 }};

const liveBox = document.getElementById("liveBox");
const rawProof = document.getElementById("rawProof");
const featReadout = document.getElementById("featReadout");
const fontPills = document.getElementById("fontPills");
const spicePills = document.getElementById("spicePills");
const spiceLadder = document.getElementById("spiceLadder");
const fontCompare = document.getElementById("fontCompare");
const sizeSlider = document.getElementById("sizeSlider");
const sizeVal = document.getElementById("sizeVal");

FONTS.forEach(f => {{
  const b = document.createElement("button");
  b.type = "button";
  b.className = "pill" + (f.id === state.fontId ? " active" : "");
  b.dataset.font = f.id;
  b.textContent = f.label.replace("Emojipasta ", "");
  b.addEventListener("click", () => {{ state.fontId = f.id; render(); }});
  fontPills.appendChild(b);
}});

spicePills.querySelectorAll("button").forEach(b => {{
  b.addEventListener("click", () => {{ state.spice = b.dataset.spice; render(); }});
}});

document.querySelectorAll(".preset").forEach(b => {{
  b.addEventListener("click", () => {{ liveBox.value = b.dataset.text; render(); }});
}});

sizeSlider.addEventListener("input", () => {{
  state.size = Number(sizeSlider.value);
  sizeVal.textContent = state.size + "px";
  render();
}});

liveBox.addEventListener("input", render);

function render() {{
  const font = FONTS.find(f => f.id === state.fontId) || FONTS[0];
  const feat = SPICE_CSS[state.spice];
  const txt = liveBox.value;

  liveBox.style.fontFamily = '"' + font.fam + '", sans-serif';
  liveBox.style.fontFeatureSettings = feat;
  liveBox.style.fontSize = state.size + "px";
  featReadout.textContent = "font-feature-settings: " + feat;
  rawProof.textContent = JSON.stringify(txt);

  fontPills.querySelectorAll("button").forEach(b => {{
    b.classList.toggle("active", b.dataset.font === state.fontId);
  }});
  spicePills.querySelectorAll("button").forEach(b => {{
    const on = b.dataset.spice === state.spice;
    b.classList.toggle("active", on);
    b.classList.toggle("spicy-active", on && (state.spice === "spicy" || state.spice === "unhinged"));
  }});

  spiceLadder.innerHTML = "";
  SPICE_META.forEach(s => {{
    const card = document.createElement("div");
    card.className = "spice-card";
    const tag = document.createElement("div");
    tag.className = "spice-tag " + s.cls;
    tag.textContent = s.name;
    const p = document.createElement("div");
    p.className = "compare-sample";
    p.style.fontFamily = '"EmojipastaSansInter", sans-serif';
    p.style.fontFeatureSettings = SPICE_CSS[s.id];
    p.style.fontSize = "21px";
    p.textContent = txt;
    card.appendChild(tag);
    card.appendChild(p);
    spiceLadder.appendChild(card);
  }});

  fontCompare.innerHTML = "";
  FONTS.forEach(f => {{
    const row = document.createElement("div");
    row.className = "compare-row";
    const head = document.createElement("div");
    head.className = "compare-head";
    head.innerHTML = '<span class="compare-name">' + f.label + '</span><span class="compare-desc">' + f.desc + '</span>';
    const sample = document.createElement("div");
    sample.className = "compare-sample";
    sample.style.fontFamily = '"' + f.fam + '", sans-serif';
    sample.style.fontFeatureSettings = feat;
    sample.style.fontSize = (f.id === "serif" ? 27 : 23) + "px";
    sample.textContent = txt;
    row.appendChild(head);
    row.appendChild(sample);
    fontCompare.appendChild(row);
  }});
}}

render();
</script>
</body>
</html>
"""

out_html = f"{DIST}/emojipasta-font-playground.html"
with open(out_html, "w") as f:
    f.write(html)
print("Wrote playground:", out_html, f"{os.path.getsize(out_html)/1024:.0f} KB")
