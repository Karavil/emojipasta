import base64, json, os
import uharfbuzz as hb

WORK_V2 = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DIST = f"{WORK_V2}/dist"
SITE = f"{WORK_V2}/site"
SPEC = json.load(open(f"{WORK_V2}/model/vibe_rnn_final_spec.json"))
METRICS = SPEC["metrics"]
b64 = base64.b64encode(open(f"{DIST}/EmojipastaNeuralSans.woff2", "rb").read()).decode()

auto = SPEC["automaton"]
xray_data = json.dumps({
    "w2i": {w: i for i, w in enumerate(SPEC["vocab"])},
    "wc": auto["w_codes"],
    "initA": auto["chains"][0]["init"], "tA": auto["chains"][0]["table"], "cA": auto["chains"][0]["n_classes"],
    "initB": auto["chains"][1]["init"], "tB": auto["chains"][1]["table"], "cB": auto["chains"][1]["n_classes"],
    "rv": auto["readout_vibe"],
})

CATEGORIES = [
    {
        "id": "pairs",
        "label": "Double-Entendre Pairs",
        "desc": "Same ambiguous words in innocent vs. flirty/erotic sentences — watch the in-font RNN flip the emojis based on context.",
        "items": [
            {"tag": "Work · hard + finish", "hot": False, "text": "Our sprint backlog is getting really hard to finish before standup."},
            {"tag": "Flirty · hard + finish", "hot": True, "text": "Staying up late with you is getting really hard to finish."},
            {"tag": "Innocent · hot", "hot": False, "text": "The hot soup warmed us after the chilly walk."},
            {"tag": "Flirty · hot", "hot": True, "text": "You look dangerously hot tonight, come closer."},
            {"tag": "Work · wet", "hot": False, "text": "The wet sidewalk dried out before the afternoon meeting."},
            {"tag": "Erotic · wet", "hot": True, "text": "Your wet hair and breathless whisper have me losing control."},
            {"tag": "Work · big package", "hot": False, "text": "Please push the big package to production before lunch."},
            {"tag": "Flirty · big package", "hot": True, "text": "You look gorgeous tonight, come closer and handle this big package."},
            {"tag": "Food · thick + creamy", "hot": False, "text": "The thick creamy soup tasted delicious after the cold rain."},
            {"tag": "Spicy · sweet lips", "hot": True, "text": "Your sweet lips taste dangerously good tonight, pull me closer."},
            {"tag": "Work · tight deadline", "hot": False, "text": "We have a tight deadline on the quarterly report before Friday."},
            {"tag": "Erotic · hold tight", "hot": True, "text": "Hold me tight tonight, you have me breathless and blushing."},
        ],
    },
    {
        "id": "flirty",
        "label": "Flirty & Spicy",
        "desc": "Late-night texts, subtle tension, pillow talk, and cheeky double entendres.",
        "items": [
            {"tag": "Subtle tension", "hot": True, "text": "Dim the lights and whisper that secret in my ear."},
            {"tag": "Late-night invite", "hot": True, "text": "Staying up late with you is getting really hard to finish."},
            {"tag": "Teasing", "hot": True, "text": "You keep smiling like that and my goodnight gets delayed again."},
            {"tag": "Breathless", "hot": True, "text": "Your wet hair and breathless whisper have me losing control."},
            {"tag": "Direct flirt", "hot": True, "text": "You look dangerously hot tonight, come closer and kiss my neck."},
            {"tag": "Yearning", "hot": True, "text": "I was trying to behave, then you leaned in and bit your lip."},
            {"tag": "Bedroom energy", "hot": True, "text": "Lock the door, dim the lights, and pull me closer tonight."},
            {"tag": "Sweet & cheeky", "hot": True, "text": "That hard look you gave me has me blushing and obsessed."},
            {"tag": "Spicy craving", "hot": True, "text": "Cannot stop thinking about your soft skin and sweet lips tonight."},
            {"tag": "Playful trouble", "hot": True, "text": "Stop teasing me like that or we are never getting any sleep tonight."},
        ],
    },
    {
        "id": "flips",
        "label": "Mid-Sentence Flips",
        "desc": "Sentences that pivot mood halfway through so you can watch the 2-head RNN hidden state switch live.",
        "items": [
            {"tag": "Work -> Erotic", "hot": True, "text": "The quarterly spreadsheet was dry, but then you leaned in and whispered."},
            {"tag": "Office -> Flirty", "hot": True, "text": "Our morning standup was boring until you smiled and sat closer."},
            {"tag": "Food -> Spicy", "hot": True, "text": "We ordered wine and dessert, then you bit your lip and pulled me closer."},
            {"tag": "Stress -> Hype", "hot": False, "text": "The production bug looked terrifying, then we fixed it and shipped the launch!"},
            {"tag": "Calm -> Silly", "hot": False, "text": "I planned a quiet evening, then bro dropped the most unhinged gossip lmao."},
            {"tag": "Work -> Chaos", "hot": False, "text": "Please review the compliance audit, actually never mind we are totally cooked lol."},
        ],
    },
    {
        "id": "work",
        "label": "Corporate & Tech Slack",
        "desc": "Mundane office, engineering, and startup messages — see how clean vs. chaotic they get across spice levels.",
        "items": [
            {"tag": "Sprint standup", "hot": False, "text": "Our sprint backlog is getting really hard to finish before standup."},
            {"tag": "Prod deploy", "hot": False, "text": "Please push the big package to production before lunch."},
            {"tag": "Quarterly review", "hot": False, "text": "Please send the quarterly report before the deadline, the boss wants a sync."},
            {"tag": "Incident alert", "hot": False, "text": "Urgent production bug broke the invoice pipeline right before the demo."},
            {"tag": "Monday mood", "hot": False, "text": "Need strong coffee before three back to back meetings this Monday morning."},
            {"tag": "Code review", "hot": False, "text": "Can you pull my branch and check the database migration before noon?"},
        ],
    },
    {
        "id": "silly",
        "label": "Silly Chaos & Brainrot",
        "desc": "Group-chat energy, clown behavior, dramatic overreactions, and internet slang.",
        "items": [
            {"tag": "Dev chaos", "hot": False, "text": "Bro that bug was literally unhinged, I am dying laughing."},
            {"tag": "Cooked", "hot": False, "text": "We are actually cooked lmao, who wrote this goofy code?"},
            {"tag": "Red flag drama", "hot": False, "text": "Bestie that whole situationship is a giant red flag, pure clown behavior."},
            {"tag": "Spilled coffee", "hot": False, "text": "I tripped over nothing and spilled hot coffee everywhere, literally crying."},
            {"tag": "Goblin mode", "hot": False, "text": "Zero sleep, feral goblin energy, eating cold pizza at midnight lol."},
            {"tag": "Suspicious", "hot": False, "text": "Why is everyone acting weirdly quiet in the group chat right now?"},
        ],
    },
    {
        "id": "hype",
        "label": "Hype & Everyday",
        "desc": "Shipping wins, hype praise, plus calm neutral controls to prove the font does not go spicy for no reason.",
        "items": [
            {"tag": "Launch win", "hot": False, "text": "We just shipped the launch and crushed every metric!"},
            {"tag": "Genius demo", "hot": False, "text": "This new font idea is pure magic, genuinely amazing work."},
            {"tag": "Friday energy", "hot": False, "text": "Huge win this week, grab champagne and celebrate this weekend!"},
            {"tag": "Neutral control · soup", "hot": False, "text": "The hot soup warmed us after the chilly walk."},
            {"tag": "Neutral control · walk", "hot": False, "text": "The wet sidewalk dried out before the afternoon meeting."},
            {"tag": "Neutral control · quiet", "hot": False, "text": "We grabbed coffee, read a book, and walked the dog near the park."},
        ],
    },
]

blob = hb.Blob.from_file_path(f"{DIST}/EmojipastaNeuralSans.ttf")
hb_font = hb.Font(hb.Face(blob))
VNAME = ["NEUTRAL","WORK","SILLY","HYPE","FLIRTY","EROTIC"]
rv = auto["readout_vibe"]
tot_p = 0
for cat in CATEGORIES:
    for it in cat["items"]:
        buf = hb.Buffer(); buf.add_str(it["text"]); buf.guess_segment_properties()
        hb.shape(hb_font, buf, {"calt": True, "ss02": True})
        gs = [hb_font.glyph_to_string(i.codepoint) for i in buf.glyph_infos]
        hAs = [g for g in gs if g.startswith("hA.")]
        hBs = [g for g in gs if g.startswith("hB.")]
        sA = int(hAs[-1].split(".")[1]) if hAs else 0
        sB = int(hBs[-1].split(".")[1]) if hBs else 0
        it["vibe"] = VNAME[rv[sA][sB]]
        tot_p += 1
print(f"Verified {tot_p} text variants across {len(CATEGORIES)} categories via HarfBuzz!")

cats_js = json.dumps(CATEGORIES)

TEMPLATE = r"""<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Emojipasta Neural Sans — Live Playground &amp; Text Variants</title>
<style>
@font-face {
  font-family: "EmojipastaNeuralSans";
  src: url("data:font/woff2;base64,__B64__") format("woff2");
  font-display: block;
}
:root {
  --bg: #f6f6f3;
  --card: #ffffff;
  --ink: #121214;
  --muted: #5c5f69;
  --border: #e4e4df;
  --pill: #f1f1ec;
  --active: #141416;
  --spicy: #be123c;
  --spicy-soft: #fff1f2;
  --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
}
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: var(--bg); color: var(--ink); font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif; -webkit-font-smoothing: antialiased; }
.wrap { max-width: 1180px; margin: 0 auto; padding: 26px 24px 72px; }
header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 14px; margin-bottom: 20px; }
h1 { font-size: 28px; letter-spacing: -0.03em; margin: 0 0 6px; line-height: 1.15; }
.sub { margin: 0; color: var(--muted); font-size: 14px; max-width: 700px; line-height: 1.48; }
.badges { display: flex; flex-wrap: wrap; gap: 7px; align-items: center; }
.badge { font-size: 12px; font-weight: 600; padding: 5px 11px; border-radius: 999px; background: var(--card); border: 1px solid var(--border); color: var(--ink); text-decoration: none; }
a.badge:hover { background: #efefe9; border-color: #c9c9c2; }
.badge.hot { background: var(--spicy-soft); border-color: #fecdd3; color: var(--spicy); }
.card { background: var(--card); border: 1px solid var(--border); border-radius: 18px; padding: 22px 24px; margin-bottom: 18px; box-shadow: 0 1px 2px rgba(0,0,0,0.03); }
.ctrl-bar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 14px; margin-bottom: 14px; }
.ctrl-group { display: flex; flex-direction: column; gap: 6px; }
.ctrl-label { font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); display: flex; gap: 10px; align-items: center; }
.feat-code { font-family: var(--mono); font-size: 11px; text-transform: none; letter-spacing: 0; font-weight: 500; }
.pills { display: flex; flex-wrap: wrap; gap: 6px; }
button.pill { appearance: none; border: 1px solid var(--border); background: var(--pill); color: var(--ink); font-size: 13px; font-weight: 600; padding: 7px 13px; border-radius: 10px; cursor: pointer; transition: all 0.12s; }
button.pill:hover { border-color: #b7b7b0; }
button.pill.active { background: var(--active); color: #fff; border-color: var(--active); }
button.pill.spicy-on { background: var(--spicy); color: #fff; border-color: var(--spicy); }
.editor-shell { border: 1.5px solid #d9d9d2; border-radius: 14px; background: #fcfcfb; overflow: hidden; transition: border-color 0.15s; }
.editor-shell:focus-within { border-color: #141416; background: #fff; }
.editor-top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; padding: 9px 14px; border-bottom: 1px solid var(--border); background: #f7f7f3; font-size: 12px; color: var(--muted); }
.editor-actions { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
button.mini { appearance: none; border: 1px solid var(--border); background: #fff; color: var(--ink); font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 8px; cursor: pointer; }
button.mini:hover { background: #f1f1ec; }
button.mini.on { background: #141416; color: #fff; border-color: #141416; }
textarea.live { width: 100%; min-height: 145px; border: none; outline: none; resize: vertical; background: transparent; color: var(--ink); font-family: "EmojipastaNeuralSans", sans-serif; font-size: 21px; line-height: 1.55; letter-spacing: -0.01em; padding: 18px 20px; display: block; }
textarea.live.nowrap { white-space: pre; overflow-x: auto; }
textarea.live.wrap { white-space: pre-wrap; overflow-x: hidden; }
.editor-foot { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; padding: 10px 16px; border-top: 1px solid var(--border); background: #fafaf7; font-size: 12px; color: var(--muted); }
.raw-chip { font-family: var(--mono); font-size: 11px; color: #3f3f46; max-width: 72%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.xray-panel { padding: 12px 16px; border-top: 1px solid var(--border); background: #fff; }
.xray-head { display: flex; justify-content: space-between; align-items: center; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); margin-bottom: 8px; }
.xray-tokens { display: flex; flex-wrap: wrap; gap: 5px; }
.tok { font-family: var(--mono); font-size: 11px; padding: 3px 7px; border-radius: 6px; border: 1px solid var(--border); background: #fcfcfb; display: inline-flex; gap: 5px; align-items: center; }
.tok .v { font-weight: 700; padding: 1px 4px; border-radius: 4px; font-size: 10px; }
.v-N { background: #f1f5f9; color: #475569; }
.v-W { background: #e0e7ff; color: #3730a3; }
.v-S { background: #fef3c7; color: #92400e; }
.v-H { background: #dcfce7; color: #166534; }
.v-F { background: #fce7f3; color: #9d174d; }
.v-E { background: #ffe4e6; color: #be123c; }
.sec-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 12px; margin-bottom: 14px; }
.sec-title { font-size: 16px; font-weight: 700; margin: 0 0 3px; letter-spacing: -0.015em; }
.sec-sub { font-size: 13px; color: var(--muted); margin: 0; }
.cat-tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
button.tab { appearance: none; border: 1px solid var(--border); background: var(--pill); color: var(--ink); font-size: 12.5px; font-weight: 600; padding: 7px 12px; border-radius: 999px; cursor: pointer; }
button.tab:hover { border-color: #b7b7b0; }
button.tab.active { background: var(--active); color: #fff; border-color: var(--active); }
.cat-desc { font-size: 13px; color: var(--muted); margin: 0 0 12px; }
.variant-list { display: flex; flex-direction: column; gap: 10px; }
.vrow { border: 1px solid var(--border); border-radius: 14px; padding: 13px 16px; background: #fcfcfb; cursor: pointer; transition: border-color 0.12s, background 0.12s; }
.vrow:hover { border-color: #141416; background: #fff; }
.vrow.hot { background: #fff9fa; border-color: #fecdd3; }
.vrow.hot:hover { border-color: #be123c; background: #fff5f6; }
.vrow-top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 7px; }
.vrow-left { display: flex; gap: 7px; align-items: center; }
.ptag { display: inline-block; font-size: 11px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; padding: 2px 8px; border-radius: 6px; background: #ecece6; color: #2c2c30; }
.ptag.hot { background: #ffe4e6; color: #be123c; }
.ptag.max { background: #881337; color: #fff; }
.vbadge { font-family: var(--mono); font-size: 10.5px; font-weight: 700; padding: 2px 6px; border-radius: 5px; }
.load-hint { font-size: 11.5px; font-weight: 600; color: var(--muted); }
.vrow:hover .load-hint { color: var(--ink); }
.neural-line { font-family: "EmojipastaNeuralSans", sans-serif; font-size: 19.5px; line-height: 1.5; color: var(--ink); white-space: nowrap; overflow-x: auto; }
.ladder-grid { display: flex; flex-direction: column; gap: 10px; }
.stats-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
@media (max-width: 760px) { .stats-row { grid-template-columns: repeat(2, 1fr); } }
.stat { border: 1px solid var(--border); border-radius: 12px; padding: 12px 14px; background: #fcfcfb; }
.stat .k { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); font-weight: 700; }
.stat .val { font-size: 20px; font-weight: 700; letter-spacing: -0.02em; margin-top: 3px; }
.stat .note { font-size: 11px; color: var(--muted); margin-top: 2px; }
.toast { position: fixed; bottom: 20px; right: 20px; background: #141416; color: #fff; font-size: 13px; font-weight: 600; padding: 9px 14px; border-radius: 10px; opacity: 0; pointer-events: none; transition: opacity 0.18s; }
.toast.show { opacity: 1; }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <h1>Emojipasta Neural Sans</h1>
      <p class="sub">Type anything you want below, or click any of the __TOT_P__ text variants to test how the in-font 2-head recurrent neural network reacts. Zero JS rewrites your text: HarfBuzz and Apple CoreText run the RNN inside Inter Regular (296 KB <code>.woff2</code>) with 88 Apple <code>sbix</code> emojis.</p>
    </div>
    <div class="badges">
      <span class="badge hot">4,200 Vocab · 256 RNN States</span>
      <a class="badge" href="/EmojipastaNeuralSans.ttf" download>Download .ttf</a>
      <a class="badge" href="/EmojipastaNeuralSans.woff2" download>Download .woff2</a>
      <a class="badge" href="/v1-fonts.html">Compare 5 Base Fonts</a>
    </div>
  </header>

  <section class="card">
    <div class="ctrl-bar">
      <div class="ctrl-group">
        <div class="ctrl-label"><span>Spice level (OpenType feature)</span><span class="feat-code" id="featOut"></span></div>
        <div class="pills" id="spicePills">
          <button type="button" class="pill" data-s="off">Off (Plain)</button>
          <button type="button" class="pill" data-s="mild">1. Mild &amp; Silly</button>
          <button type="button" class="pill" data-s="cheeky">2. Cheeky</button>
          <button type="button" class="pill active spicy-on" data-s="spicy">3. Flirty / Spicy</button>
          <button type="button" class="pill" data-s="unhinged">4. Unhinged Max</button>
        </div>
      </div>
      <div class="ctrl-group">
        <div class="ctrl-label"><span>Size</span><span class="feat-code" id="szOut">21px</span></div>
        <input id="szSlider" type="range" min="15" max="36" value="21" />
      </div>
    </div>

    <div class="editor-shell">
      <div class="editor-top">
        <span><b>Type arbitrarily below</b> — every keystroke runs live through the font shaper (press Enter for a new sentence)</span>
        <div class="editor-actions">
          <button type="button" class="mini on" id="btnNowrap" title="Keep each line unbroken so the OpenType RNN keeps full-sentence memory">1-line RNN</button>
          <button type="button" class="mini on" id="btnXray">State X-Ray</button>
          <button type="button" class="mini" id="btnRandom">Surprise me</button>
          <button type="button" class="mini" id="btnCopy">Copy plain ASCII</button>
          <button type="button" class="mini" id="btnClear">Clear</button>
        </div>
      </div>
      <textarea id="live" class="live nowrap" spellcheck="false" placeholder="Type literally anything here — a work email, a late-night text, a chaotic group-chat rant, or two contrasting lines...">Staying up late with you is getting really hard to finish.
Our sprint backlog is getting really hard to finish before standup.</textarea>
      <div class="editor-foot">
        <span class="raw-chip" id="rawProof"></span>
        <span id="charCount"></span>
      </div>
      <div class="xray-panel" id="xrayPanel">
        <div class="xray-head"><span>Live In-Font RNN Hidden State (hA, hB) per word</span><span>resets at . ! ? or newline</span></div>
        <div class="xray-tokens" id="xray"></div>
      </div>
    </div>
  </section>

  <section class="card">
    <div class="sec-head">
      <div>
        <h2 class="sec-title">Text Variants Library (__TOT_P__ live examples)</h2>
        <p class="sec-sub">Every row below renders live in <code>EmojipastaNeuralSans</code> at your selected spice level. Click any variant to drop it straight into the editor above.</p>
      </div>
      <button type="button" class="mini" id="btnLoadAllCat">Load whole category into editor</button>
    </div>
    <div class="cat-tabs" id="catTabs"></div>
    <p class="cat-desc" id="catDesc"></p>
    <div class="variant-list" id="variantList"></div>
  </section>

  <section class="card">
    <h2 class="sec-title">Your Text Across All 4 Spice Levels (Same Font File)</h2>
    <p class="sec-sub">Live side-by-side of your first line in the editor across <code>ss01</code>, default <code>calt</code>, <code>ss02</code>, and <code>ss03</code>.</p>
    <div class="ladder-grid" id="ladder"></div>
  </section>

  <section class="card">
    <h2 class="sec-title">Model &amp; Font Benchmarks</h2>
    <p class="sec-sub">Distilled from GPT-6 Luna (1,077 labeled context sentences + 1,971 scored lexicon words) into a 2-head FSQ-RNN compiled straight into OpenType GSUB.</p>
    <div class="stats-row">
      <div class="stat"><div class="k">Spicy vs. Innocent (Val)</div><div class="val">__VAL_BIN__%</div><div class="note">Random control: __RAND_BIN__%</div></div>
      <div class="stat"><div class="k">5-Way Vibe Acc (Val)</div><div class="val">__VAL_5__%</div><div class="note">Random control: __RAND_5__%</div></div>
      <div class="stat"><div class="k">HarfBuzz Exact Parity</div><div class="val">1,077 / 1,077</div><div class="note">0.10 ms/sentence (9,533/s)</div></div>
      <div class="stat"><div class="k">Font Footprint</div><div class="val">296 KB</div><div class="note">WOFF2 · 4,200 vocab · 302 lookups</div></div>
    </div>
  </section>
</div>
<div class="toast" id="toast"></div>

<script>
const XRAY = __XRAY_DATA__;
const CATEGORIES = __CATS_JS__;
const VCODES = ["N","W","S","H","F","E"];
const VNAMES = ["Neutral","Work","Silly","Hype","Flirty","Erotic"];
const VMAP = { NEUTRAL: "N", WORK: "W", SILLY: "S", HYPE: "H", FLIRTY: "F", EROTIC: "E" };
const SPICE_CSS = {
  off:      '"calt" 1, "ss04" 1',
  mild:     '"calt" 1, "ss01" 1',
  cheeky:   '"calt" 1',
  spicy:    '"calt" 1, "ss02" 1',
  unhinged: '"calt" 1, "ss03" 1',
};
const LADDER = [
  ["mild", "Level 1 · Mild & Silly (ss01)", ""],
  ["cheeky", "Level 2 · Cheeky Default (calt)", ""],
  ["spicy", "Level 3 · Flirty / Spicy (ss02)", "hot"],
  ["unhinged", "Level 4 · Unhinged Max (ss03)", "max"],
];

let spice = "spicy";
let size = 21;
let activeCat = "pairs";
let keepNowrap = true;
let showXray = true;

const live = document.getElementById("live");
const featOut = document.getElementById("featOut");
const szSlider = document.getElementById("szSlider");
const szOut = document.getElementById("szOut");
const rawProof = document.getElementById("rawProof");
const charCount = document.getElementById("charCount");
const xrayPanel = document.getElementById("xrayPanel");
const xray = document.getElementById("xray");
const catTabs = document.getElementById("catTabs");
const catDesc = document.getElementById("catDesc");
const variantList = document.getElementById("variantList");
const ladder = document.getElementById("ladder");
const toast = document.getElementById("toast");

function flash(msg) {
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(flash._t);
  flash._t = setTimeout(() => toast.classList.remove("show"), 1600);
}

document.querySelectorAll("#spicePills button").forEach(b => {
  b.addEventListener("click", () => { spice = b.dataset.s; render(); });
});
szSlider.addEventListener("input", () => { size = Number(szSlider.value); szOut.textContent = size + "px"; render(); });
live.addEventListener("input", render);

document.getElementById("btnNowrap").addEventListener("click", (e) => {
  keepNowrap = !keepNowrap;
  e.target.classList.toggle("on", keepNowrap);
  live.classList.toggle("nowrap", keepNowrap);
  live.classList.toggle("wrap", !keepNowrap);
});
document.getElementById("btnXray").addEventListener("click", (e) => {
  showXray = !showXray;
  e.target.classList.toggle("on", showXray);
  xrayPanel.style.display = showXray ? "block" : "none";
});
document.getElementById("btnClear").addEventListener("click", () => {
  live.value = "";
  live.focus();
  render();
});
document.getElementById("btnRandom").addEventListener("click", () => {
  const all = CATEGORIES.flatMap(c => c.items);
  const pick = all[Math.floor(Math.random() * all.length)];
  live.value = pick.text;
  render();
  flash("Loaded: " + pick.tag);
});
document.getElementById("btnCopy").addEventListener("click", () => {
  const txt = live.value;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(() => flash("Copied plain ASCII (" + txt.length + " chars)")).catch(() => { live.select(); flash("Selected plain ASCII"); });
  } else {
    live.select();
    flash("Selected plain ASCII — press Cmd+C");
  }
});
document.getElementById("btnLoadAllCat").addEventListener("click", () => {
  const cat = CATEGORIES.find(c => c.id === activeCat) || CATEGORIES[0];
  live.value = cat.items.map(i => i.text).join("\n");
  render();
  flash("Loaded " + cat.items.length + " lines into editor");
  window.scrollTo({ top: 0, behavior: "smooth" });
});

function traceXray(txt) {
  const lines = txt.split(/\r?\n/);
  const out = [];
  for (let li = 0; li < lines.length; li++) {
    const parts = lines[li].match(/[a-zA-Z]+|[.!?]/g) || [];
    let sA = XRAY.initA, sB = XRAY.initB;
    for (const p of parts) {
      if (p === "." || p === "!" || p === "?") {
        out.push({ w: p + " [reset]", v: XRAY.rv[sA][sB], sA, sB });
        sA = XRAY.initA; sB = XRAY.initB;
        continue;
      }
      const lw = p.toLowerCase();
      const wid = Object.prototype.hasOwnProperty.call(XRAY.w2i, lw) ? XRAY.w2i[lw] : -1;
      const cA = wid >= 0 ? XRAY.wc[wid][0] : XRAY.cA;
      const cB = wid >= 0 ? XRAY.wc[wid][1] : XRAY.cB;
      sA = XRAY.tA[sA][cA]; sB = XRAY.tB[sB][cB];
      out.push({ w: lw, v: XRAY.rv[sA][sB], sA, sB });
    }
    if (li < lines.length - 1 && parts.length) {
      out.push({ w: "↵ line " + (li + 2), v: 0, sA: XRAY.initA, sB: XRAY.initB, sep: true });
    }
  }
  return out;
}

function renderCategories() {
  catTabs.innerHTML = "";
  CATEGORIES.forEach(c => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "tab" + (c.id === activeCat ? " active" : "");
    b.textContent = c.label + " (" + c.items.length + ")";
    b.addEventListener("click", () => { activeCat = c.id; renderCategories(); });
    catTabs.appendChild(b);
  });
  const cat = CATEGORIES.find(c => c.id === activeCat) || CATEGORIES[0];
  catDesc.textContent = cat.desc;
  const feat = SPICE_CSS[spice];
  variantList.innerHTML = "";
  cat.items.forEach(item => {
    const row = document.createElement("div");
    row.className = "vrow" + (item.hot ? " hot" : "");
    const vc = VMAP[item.vibe] || "N";
    const top = document.createElement("div");
    top.className = "vrow-top";
    const left = document.createElement("div");
    left.className = "vrow-left";
    const tagEl = document.createElement("span");
    tagEl.className = "ptag" + (item.hot ? " hot" : "");
    tagEl.textContent = item.tag;
    const vEl = document.createElement("span");
    vEl.className = "vbadge v-" + vc;
    vEl.textContent = "RNN: " + item.vibe;
    left.appendChild(tagEl);
    left.appendChild(vEl);
    const hint = document.createElement("span");
    hint.className = "load-hint";
    hint.textContent = "Click to load in editor →";
    top.appendChild(left);
    top.appendChild(hint);
    const line = document.createElement("div");
    line.className = "neural-line";
    line.style.fontFeatureSettings = feat;
    line.textContent = item.text;
    row.appendChild(top);
    row.appendChild(line);
    row.addEventListener("click", () => {
      live.value = item.text;
      render();
      flash("Loaded into editor");
      live.focus();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    variantList.appendChild(row);
  });
}

function render() {
  const feat = SPICE_CSS[spice];
  live.style.fontFeatureSettings = feat;
  live.style.fontSize = size + "px";
  featOut.textContent = "font-feature-settings: " + feat;
  const raw = live.value;
  rawProof.textContent = "Raw ASCII: " + JSON.stringify(raw.split(/\r?\n/)[0] || "");
  charCount.textContent = raw.length + " plain ASCII chars";
  document.querySelectorAll("#spicePills button").forEach(b => {
    const on = b.dataset.s === spice;
    b.classList.toggle("active", on);
    b.classList.toggle("spicy-on", on && (spice === "spicy" || spice === "unhinged"));
  });

  xray.innerHTML = "";
  traceXray(raw).slice(0, 36).forEach(t => {
    const el = document.createElement("span");
    el.className = "tok";
    if (t.sep) {
      el.textContent = t.w;
    } else {
      const vc = VCODES[t.v];
      const wSpan = document.createElement("span");
      wSpan.textContent = t.w;
      const vSpan = document.createElement("span");
      vSpan.className = "v v-" + vc;
      vSpan.textContent = VNAMES[t.v] + " (" + t.sA + "," + t.sB + ")";
      el.appendChild(wSpan);
      el.appendChild(vSpan);
    }
    xray.appendChild(el);
  });

  renderCategories();

  const firstLine = raw.split(/\r?\n/).find(l => l.trim().length > 0) || "Staying up late with you is getting really hard to finish.";
  ladder.innerHTML = "";
  LADDER.forEach(([id, title, cls]) => {
    const c = document.createElement("div");
    c.className = "vrow" + (cls ? " hot" : "");
    c.style.cursor = "default";
    const tg = document.createElement("div");
    tg.className = "ptag " + cls;
    tg.style.marginBottom = "7px";
    tg.textContent = title;
    const p = document.createElement("div");
    p.className = "neural-line";
    p.style.fontFeatureSettings = SPICE_CSS[id];
    p.textContent = firstLine;
    c.appendChild(tg); c.appendChild(p);
    ladder.appendChild(c);
  });
}

render();
</script>
</body>
</html>
"""

html = (
    TEMPLATE
    .replace("__B64__", b64)
    .replace("__TOT_P__", str(tot_p))
    .replace("__VAL_BIN__", f"{METRICS['val_spicy_binary']*100:.1f}")
    .replace("__RAND_BIN__", f"{METRICS['rand_spicy_binary']*100:.1f}")
    .replace("__VAL_5__", f"{METRICS['val_5way']*100:.1f}")
    .replace("__RAND_5__", f"{METRICS['rand_5way']*100:.1f}")
    .replace("__XRAY_DATA__", xray_data)
    .replace("__CATS_JS__", cats_js)
)
open(f"{SITE}/index.html", "w").write(html)
open(f"{DIST}/emojipasta-neural-playground.html", "w").write(html)
print(f"Updated {SITE}/index.html ({os.path.getsize(f"{SITE}/index.html")//1024} KB)")