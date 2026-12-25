import base64, json, os

WORK_V2 = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DIST = f"{WORK_V2}/dist"
SPEC = json.load(open(f"{WORK_V2}/model/vibe_rnn_final_spec.json"))
METRICS = SPEC["metrics"]
b64 = base64.b64encode(open(f"{DIST}/EmojipastaNeuralSans.woff2", "rb").read()).decode()

# Also embed a tiny read-only inspector table (the EXACT automaton weights compiled into the font)
# purely for the optional "Live Neural State X-Ray" strip below the textbox — the textbox itself has ZERO JS rewriting!
auto = SPEC["automaton"]
xray_data = json.dumps({
    "w2i": {w: i for i, w in enumerate(SPEC["vocab"])},
    "wc": auto["w_codes"],
    "initA": auto["chains"][0]["init"], "tA": auto["chains"][0]["table"], "cA": auto["chains"][0]["n_classes"],
    "initB": auto["chains"][1]["init"], "tB": auto["chains"][1]["table"], "cB": auto["chains"][1]["n_classes"],
    "rv": auto["readout_vibe"],
})

# ---------------------------------------------------------------------------
# 1. Interactive Playground HTML (self-contained, zero external requests)
# ---------------------------------------------------------------------------
playground_html = f"""<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Emojipasta Neural Sans — Recurrent Context RNN Inside an OpenType Font</title>
<style>
@font-face {{
  font-family: "EmojipastaNeuralSans";
  src: url("data:font/woff2;base64,{b64}") format("woff2");
  font-display: block;
}}
:root {{
  --bg: #f6f6f3;
  --card: #ffffff;
  --ink: #121214;
  --muted: #5d606a;
  --border: #e4e4df;
  --pill: #f1f1ec;
  --active: #141416;
  --spicy: #be123c;
  --spicy-soft: #fff1f2;
  --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
}}
* {{ box-sizing: border-box; }}
html, body {{ margin: 0; padding: 0; background: var(--bg); color: var(--ink); font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif; -webkit-font-smoothing: antialiased; }}
.wrap {{ max-width: 1100px; margin: 0 auto; padding: 28px 24px 64px; }}
header {{ display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 14px; margin-bottom: 22px; }}
h1 {{ font-size: 28px; letter-spacing: -0.03em; margin: 0 0 6px; line-height: 1.15; }}
.sub {{ margin: 0; color: var(--muted); font-size: 14px; max-width: 720px; line-height: 1.48; }}
.badges {{ display: flex; flex-wrap: wrap; gap: 7px; }}
.badge {{ font-size: 12px; font-weight: 600; padding: 5px 10px; border-radius: 999px; background: var(--card); border: 1px solid var(--border); }}
.badge.hot {{ background: var(--spicy-soft); border-color: #fecdd3; color: var(--spicy); }}
.card {{ background: var(--card); border: 1px solid var(--border); border-radius: 18px; padding: 22px 24px; margin-bottom: 18px; box-shadow: 0 1px 2px rgba(0,0,0,0.03); }}
.ctrl-bar {{ display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 14px; margin-bottom: 16px; }}
.ctrl-group {{ display: flex; flex-direction: column; gap: 7px; }}
.ctrl-label {{ font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); display: flex; gap: 10px; align-items: center; }}
.feat-code {{ font-family: var(--mono); font-size: 11px; text-transform: none; letter-spacing: 0; font-weight: 500; }}
.pills {{ display: flex; flex-wrap: wrap; gap: 6px; }}
button.pill {{ appearance: none; border: 1px solid var(--border); background: var(--pill); color: var(--ink); font-size: 13px; font-weight: 600; padding: 7px 13px; border-radius: 10px; cursor: pointer; transition: all 0.12s; }}
button.pill:hover {{ border-color: #b7b7b0; }}
button.pill.active {{ background: var(--active); color: #fff; border-color: var(--active); }}
button.pill.spicy-on {{ background: var(--spicy); color: #fff; border-color: var(--spicy); }}
.stage {{ border: 1px solid var(--border); border-radius: 14px; padding: 20px 22px; background: #fcfcfb; }}
textarea.live {{ width: 100%; min-height: 112px; border: none; outline: none; resize: vertical; background: transparent; color: var(--ink); font-family: "EmojipastaNeuralSans", sans-serif; font-size: 19px; line-height: 1.5; letter-spacing: -0.01em; padding: 0; white-space: pre; overflow-x: auto; }}
.xray-bar {{ margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--border); }}
.xray-head {{ display: flex; justify-content: space-between; align-items: center; gap: 10px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); margin-bottom: 8px; }}
.xray-tokens {{ display: flex; flex-wrap: wrap; gap: 5px; }}
.tok {{ font-family: var(--mono); font-size: 11px; padding: 3px 7px; border-radius: 6px; border: 1px solid var(--border); background: #fff; display: inline-flex; gap: 5px; align-items: center; }}
.tok .v {{ font-weight: 700; padding: 1px 4px; border-radius: 4px; font-size: 10px; }}
.v-N {{ background: #f1f5f9; color: #475569; }}
.v-W {{ background: #e0e7ff; color: #3730a3; }}
.v-S {{ background: #fef3c7; color: #92400e; }}
.v-H {{ background: #dcfce7; color: #166534; }}
.v-F {{ background: #fce7f3; color: #9d174d; }}
.v-E {{ background: #ffe4e6; color: #be123c; }}
.presets {{ display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }}
button.preset {{ appearance: none; border: 1px solid var(--border); background: #fff; color: var(--ink); font-size: 12px; font-weight: 500; padding: 6px 11px; border-radius: 999px; cursor: pointer; }}
button.preset:hover {{ background: #f3f3ee; }}
.sec-title {{ font-size: 15px; font-weight: 700; margin: 0 0 4px; letter-spacing: -0.01em; }}
.sec-sub {{ font-size: 13px; color: var(--muted); margin: 0 0 15px; }}
.pair-grid {{ display: grid; grid-template-columns: 1fr; gap: 10px; margin-bottom: 12px; }}
@media (max-width: 820px) {{ .pair-grid {{ grid-template-columns: 1fr; }} }}
.pair-card {{ border: 1px solid var(--border); border-radius: 14px; padding: 15px 17px; background: #fcfcfb; }}
.pair-card.hot {{ background: #fff9fa; border-color: #fecdd3; }}
.ptag {{ display: inline-block; font-size: 11px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; padding: 3px 8px; border-radius: 6px; background: #eeede8; color: #333; margin-bottom: 8px; }}
.ptag.hot {{ background: #ffe4e6; color: #be123c; }}
.ptag.max {{ background: #881337; color: #fff; }}
.neural-text {{ font-family: "EmojipastaNeuralSans", sans-serif; font-size: 19px; line-height: 1.5; color: var(--ink); overflow-x: auto; white-space: nowrap; }}
.stats-row {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }}
@media (max-width: 720px) {{ .stats-row {{ grid-template-columns: repeat(2, 1fr); }} }}
.stat {{ border: 1px solid var(--border); border-radius: 12px; padding: 12px 14px; background: #fcfcfb; }}
.stat .k {{ font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); font-weight: 700; }}
.stat .val {{ font-size: 20px; font-weight: 700; letter-spacing: -0.02em; margin-top: 3px; }}
.stat .note {{ font-size: 11px; color: var(--muted); margin-top: 2px; }}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <h1>Emojipasta Neural Sans</h1>
      <p class="sub">A trained 2-head discrete-state recurrent neural network compiled straight into Inter Regular (296 KB <code>.woff2</code>, 510 KB <code>.ttf</code>) with 88 embedded Apple <code>sbix</code> emojis and 4,200 learned word tokens. Zero JavaScript rewrites the text: HarfBuzz and Apple CoreText run the RNN live as you type and flip double-entendres based on sentence context.</p>
    </div>
    <div class="badges">
      <span class="badge">Inter Regular · 296 KB .woff2</span>
      <span class="badge">2-Head RNN · 256 Joint States</span>
      <span class="badge hot">100% HarfBuzz Parity</span>
    </div>
  </header>

  <section class="card">
    <div class="ctrl-bar">
      <div class="ctrl-group">
        <div class="ctrl-label"><span>Spice level (OpenType stylistic set)</span><span class="feat-code" id="featOut"></span></div>
        <div class="pills" id="spicePills">
          <button type="button" class="pill" data-s="off">Off (Plain)</button>
          <button type="button" class="pill" data-s="mild">1. Mild &amp; Silly</button>
          <button type="button" class="pill" data-s="cheeky">2. Cheeky</button>
          <button type="button" class="pill active spicy-on" data-s="spicy">3. Flirty / Spicy</button>
          <button type="button" class="pill" data-s="unhinged">4. Unhinged Max</button>
        </div>
      </div>
      <div class="ctrl-group">
        <div class="ctrl-label"><span>Font size</span><span class="feat-code" id="szOut">19px</span></div>
        <input id="szSlider" type="range" min="14" max="32" value="19" />
      </div>
    </div>

    <div class="stage">
      <textarea id="live" class="live" spellcheck="false">Staying up late with you is getting really hard to finish.</textarea>
      <div class="xray-bar">
        <div class="xray-head"><span>In-Font Recurrent State X-Ray (exact hidden state (hA, hB) computed inside GSUB)</span><span id="rawLen"></span></div>
        <div class="xray-tokens" id="xray"></div>
      </div>
    </div>

    <div class="presets">
      <button type="button" class="preset" data-t="Our sprint backlog is getting really hard to finish before standup.">Work: hard to finish</button>
      <button type="button" class="preset" data-t="Staying up late with you is getting really hard to finish.">Flirty: hard to finish</button>
      <button type="button" class="preset" data-t="The hot soup warmed us after the chilly walk.">Innocent: hot soup</button>
      <button type="button" class="preset" data-t="You look dangerously hot tonight, come closer.">Flirty: dangerously hot</button>
      <button type="button" class="preset" data-t="The wet sidewalk dried out before the afternoon meeting.">Work: wet sidewalk</button>
      <button type="button" class="preset" data-t="Your wet hair and breathless whisper have me losing control.">Erotic: wet hair</button>
      <button type="button" class="preset" data-t="The quarterly spreadsheet was dry, but then you leaned in and whispered.">Mid-sentence mood flip</button>
      <button type="button" class="preset" data-t="Bro that bug was literally unhinged, I am dying laughing.">Silly chaos</button>
      <button type="button" class="preset" data-t="We just shipped the launch and crushed every metric!">Shipping hype</button>
    </div>
  </section>

  <section class="card">
    <h2 class="sec-title">Context Disambiguation Proof (same words, opposite emojis via live RNN state)</h2>
    <p class="sec-sub">Every pair below uses the exact same font and OpenType feature (<code>ss02</code> Flirty / Spicy). Because the recurrent state tracks surrounding words, identical words like <b>hard</b>, <b>finish</b>, <b>hot</b>, and <b>wet</b> render innocent vs. suggestive automatically.</p>
    <div id="pairs"></div>
  </section>

  <section class="card">
    <h2 class="sec-title">Same sentence across all 4 spice levels (single font file)</h2>
    <p class="sec-sub">Live mirror of your text above across <code>ss01</code> (Mild), default <code>calt</code> (Cheeky), <code>ss02</code> (Spicy), and <code>ss03</code> (Unhinged Max).</p>
    <div class="pair-grid" id="ladder"></div>
  </section>

  <section class="card">
    <h2 class="sec-title">Trained Neural Font Architecture &amp; Held-Out Benchmarks</h2>
    <p class="sec-sub">Distilled from GPT-6 Luna (1,077 labeled context sentences + 1,971 scored lexicon words) into a 2-head FSQ-RNN, then compiled directly into standard OpenType GSUB tables.</p>
    <div class="stats-row">
      <div class="stat"><div class="k">Spicy vs. Innocent (Val)</div><div class="val">{METRICS["val_spicy_binary"]*100:.1f}%</div><div class="note">Random control: {METRICS["rand_spicy_binary"]*100:.1f}%</div></div>
      <div class="stat"><div class="k">5-Way Vibe Acc (Val)</div><div class="val">{METRICS["val_5way"]*100:.1f}%</div><div class="note">Random control: {METRICS["rand_5way"]*100:.1f}%</div></div>
      <div class="stat"><div class="k">HarfBuzz Exact Parity</div><div class="val">1,077 / 1,077</div><div class="note">0.10 ms/sentence (9,533/s)</div></div>
      <div class="stat"><div class="k">Font Footprint</div><div class="val">296 KB</div><div class="note">WOFF2 · 4,200 vocab · 302 lookups</div></div>
    </div>
  </section>
</div>

<script>
const XRAY = {xray_data};
const VCODES = ["N","W","S","H","F","E"];
const VNAMES = ["Neutral","Work","Silly","Hype","Flirty","Erotic"];
const SPICE_CSS = {{
  off:      '"calt" 1, "ss04" 1',
  mild:     '"calt" 1, "ss01" 1',
  cheeky:   '"calt" 1',
  spicy:    '"calt" 1, "ss02" 1',
  unhinged: '"calt" 1, "ss03" 1',
}};
const PAIRS = [
  ["Work context (hard + finish)", "Our sprint backlog is getting really hard to finish before standup.", "Flirty context (hard + finish)", "Staying up late with you is getting really hard to finish."],
  ["Innocent context (hot)", "The hot soup warmed us after the chilly walk.", "Flirty context (hot)", "You look dangerously hot tonight, come closer."],
  ["Work context (wet)", "The wet sidewalk dried out before the afternoon meeting.", "Erotic context (wet)", "Your wet hair and breathless whisper have me losing control."],
  ["Silly + Hype contrast", "Bro that bug was literally unhinged, I am dying laughing.", "Mid-sentence Work -> Erotic flip", "The quarterly spreadsheet was dry, but then you leaned in and whispered."],
];
const LADDER = [
  ["mild", "Level 1 · Mild & Silly (ss01)", ""],
  ["cheeky", "Level 2 · Cheeky Default (calt)", ""],
  ["spicy", "Level 3 · Flirty / Spicy (ss02)", "hot"],
  ["unhinged", "Level 4 · Unhinged Max (ss03)", "max"],
];

let spice = "spicy";
let size = 19;
const live = document.getElementById("live");
const featOut = document.getElementById("featOut");
const szSlider = document.getElementById("szSlider");
const szOut = document.getElementById("szOut");
const xray = document.getElementById("xray");
const rawLen = document.getElementById("rawLen");
const ladder = document.getElementById("ladder");
const pairsEl = document.getElementById("pairs");

PAIRS.forEach(([l1, t1, l2, t2]) => {{
  const g = document.createElement("div");
  g.className = "pair-grid";
  g.innerHTML = `<div class="pair-card"><div class="ptag">${{l1}}</div><div class="neural-text" style='font-feature-settings: "calt" 1, "ss02" 1;'>${{t1}}</div></div>`
              + `<div class="pair-card hot"><div class="ptag hot">${{l2}}</div><div class="neural-text" style='font-feature-settings: "calt" 1, "ss02" 1;'>${{t2}}</div></div>`;
  pairsEl.appendChild(g);
}});

document.querySelectorAll("#spicePills button").forEach(b => {{
  b.addEventListener("click", () => {{ spice = b.dataset.s; render(); }});
}});
document.querySelectorAll(".preset").forEach(b => {{
  b.addEventListener("click", () => {{ live.value = b.dataset.t; render(); }});
}});
szSlider.addEventListener("input", () => {{ size = Number(szSlider.value); szOut.textContent = size + "px"; render(); }});
live.addEventListener("input", render);

function traceXray(txt) {{
  const parts = txt.match(/[a-zA-Z]+|[.!?]/g) || [];
  let sA = XRAY.initA, sB = XRAY.initB;
  const out = [];
  for (const p of parts) {{
    if (p === "." || p === "!" || p === "?") {{
      const v = XRAY.rv[sA][sB];
      out.push({{ w: p + " [reset]", v, sA, sB }});
      sA = XRAY.initA; sB = XRAY.initB;
      continue;
    }}
    const lw = p.toLowerCase();
    const wid = Object.prototype.hasOwnProperty.call(XRAY.w2i, lw) ? XRAY.w2i[lw] : -1;
    const cA = wid >= 0 ? XRAY.wc[wid][0] : XRAY.cA;
    const cB = wid >= 0 ? XRAY.wc[wid][1] : XRAY.cB;
    sA = XRAY.tA[sA][cA];
    sB = XRAY.tB[sB][cB];
    out.push({{ w: lw, v: XRAY.rv[sA][sB], sA, sB }});
  }}
  return out;
}}

function render() {{
  const feat = SPICE_CSS[spice];
  live.style.fontFeatureSettings = feat;
  live.style.fontSize = size + "px";
  featOut.textContent = "font-feature-settings: " + feat;
  rawLen.textContent = live.value.length + " plain ASCII chars";
  document.querySelectorAll("#spicePills button").forEach(b => {{
    const on = b.dataset.s === spice;
    b.classList.toggle("active", on);
    b.classList.toggle("spicy-on", on && (spice === "spicy" || spice === "unhinged"));
  }});

  xray.innerHTML = "";
  traceXray(live.value).slice(0, 28).forEach(t => {{
    const el = document.createElement("span");
    el.className = "tok";
    const vc = VCODES[t.v];
    el.innerHTML = `<span>${{t.w}}</span><span class="v v-${{vc}}">${{VNAMES[t.v]}} (${{t.sA}},${{t.sB}})</span>`;
    xray.appendChild(el);
  }});

  ladder.innerHTML = "";
  LADDER.forEach(([id, title, cls]) => {{
    const c = document.createElement("div");
    c.className = "pair-card" + (cls ? " hot" : "");
    const tg = document.createElement("div");
    tg.className = "ptag " + cls;
    tg.textContent = title;
    const p = document.createElement("div");
    p.className = "neural-text";
    p.style.fontFeatureSettings = SPICE_CSS[id];
    p.style.fontSize = "19px";
    p.textContent = live.value;
    c.appendChild(tg); c.appendChild(p);
    ladder.appendChild(c);
  }});
}}
render();
</script>
</body>
</html>
"""
open(f"{DIST}/emojipasta-neural-playground.html", "w").write(playground_html)
print("Wrote playground:", os.path.getsize(f"{DIST}/emojipasta-neural-playground.html")//1024, "KB")

# ---------------------------------------------------------------------------
# 2. High-DPI Specimen Card proving context disambiguation + 4 spice levels!
# ---------------------------------------------------------------------------
spec_html = f"""<!doctype html>
<html><head><meta charset="utf-8"><style>
@font-face {{ font-family: "EmojipastaNeuralSans"; src: url("data:font/woff2;base64,{b64}") format("woff2"); font-display: block; }}
* {{ box-sizing: border-box; }}
body {{ margin: 0; padding: 32px 38px; width: 1340px; background: #f5f5f2; color: #121214; font-family: -apple-system, BlinkMacSystemFont, "Inter", sans-serif; }}
.banner {{ display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1px solid #dfdfd9; padding-bottom: 14px; margin-bottom: 20px; }}
.banner h1 {{ font-size: 28px; margin: 0; letter-spacing: -0.03em; }}
.banner .meta {{ font-size: 13px; color: #5d606a; font-weight: 600; }}
h2 {{ font-size: 13px; text-transform: uppercase; letter-spacing: 0.06em; color: #5d606a; margin: 0 0 11px; }}
.grid2 {{ display: flex; flex-direction: column; gap: 9px; margin-bottom: 18px; }}
.card {{ background: #fff; border: 1px solid #e4e4de; border-radius: 14px; padding: 12px 17px; }}
.card.hot {{ background: #fff9fa; border-color: #fecdd3; }}
.tag {{ display: inline-block; font-size: 11px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; padding: 3px 8px; border-radius: 6px; background: #f0f0eb; color: #333; margin-bottom: 8px; }}
.tag.hot {{ background: #ffe4e6; color: #be123c; }}
.tag.max {{ background: #881337; color: #fff; }}
.sample {{ font-family: "EmojipastaNeuralSans", sans-serif; font-size: 19px; line-height: 1.44; white-space: nowrap; }}
</style></head><body>
  <div class="banner">
    <h1>Emojipasta Neural Sans · 2-Head RNN Inside Inter</h1>
    <div class="meta">Zero JS · 296 KB .woff2 · 4,200 vocab · 256 joint RNN states · 87.3% Val Spicy Acc · 1,077/1,077 HarfBuzz Parity</div>
  </div>

  <h2>Part 1 — Same Ambiguous Words, Opposite Emojis From Live In-Font RNN Context (all ss02 Spicy)</h2>
  <div class="grid2">
    <div class="card"><div class="tag">RNN State: Work / Neutral · "hard" + "finish"</div><div class="sample" style='font-feature-settings: "calt" 1, "ss02" 1;'>Our sprint backlog is getting really hard to finish before standup.</div></div>
    <div class="card hot"><div class="tag hot">RNN State: Flirty · "hard" + "finish"</div><div class="sample" style='font-feature-settings: "calt" 1, "ss02" 1;'>Staying up late with you is getting really hard to finish.</div></div>
    <div class="card"><div class="tag">RNN State: Neutral · "hot"</div><div class="sample" style='font-feature-settings: "calt" 1, "ss02" 1;'>The hot soup warmed us after the chilly walk.</div></div>
    <div class="card hot"><div class="tag hot">RNN State: Flirty · "hot"</div><div class="sample" style='font-feature-settings: "calt" 1, "ss02" 1;'>You look dangerously hot tonight, come closer.</div></div>
    <div class="card"><div class="tag">RNN State: Neutral · "wet"</div><div class="sample" style='font-feature-settings: "calt" 1, "ss02" 1;'>The wet sidewalk dried out before the afternoon meeting.</div></div>
    <div class="card hot"><div class="tag hot">RNN State: Erotic · "wet"</div><div class="sample" style='font-feature-settings: "calt" 1, "ss02" 1;'>Your wet hair and breathless whisper have me losing control.</div></div>
    <div class="card"><div class="tag">RNN State: Silly Chaos</div><div class="sample" style='font-feature-settings: "calt" 1, "ss02" 1;'>Bro that bug was literally unhinged, I am dying laughing.</div></div>
    <div class="card hot"><div class="tag hot">Mid-Sentence RNN Flip: Work -> Erotic</div><div class="sample" style='font-feature-settings: "calt" 1, "ss02" 1;'>The quarterly spreadsheet was dry, but then you leaned in and whispered.</div></div>
  </div>

  <h2>Part 2 — All 4 Spice Levels Inside One Single Font File (Same Sentence)</h2>
  <div class="grid2">
    <div class="card"><div class="tag">Level 1 · Mild &amp; Silly (ss01)</div><div class="sample" style='font-feature-settings: "calt" 1, "ss01" 1;'>Staying up late with you is getting really hard to finish.</div></div>
    <div class="card"><div class="tag">Level 2 · Cheeky Default (calt)</div><div class="sample" style='font-feature-settings: "calt" 1;'>Staying up late with you is getting really hard to finish.</div></div>
    <div class="card hot"><div class="tag hot">Level 3 · Flirty / Spicy (ss02)</div><div class="sample" style='font-feature-settings: "calt" 1, "ss02" 1;'>Staying up late with you is getting really hard to finish.</div></div>
    <div class="card hot"><div class="tag max">Level 4 · Unhinged Max (ss03)</div><div class="sample" style='font-feature-settings: "calt" 1, "ss03" 1;'>Staying up late with you is getting really hard to finish.</div></div>
  </div>
</body></html>
"""
open(f"{DIST}/neural_specimen.html", "w").write(spec_html)
print("Wrote neural_specimen.html")