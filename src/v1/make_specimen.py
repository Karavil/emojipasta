import base64, os

import os; DIST = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "fonts", "v1")
FONTS = [
    ("EmojipastaSansInter",       "Emojipasta Sans (Inter)",      f"{DIST}/EmojipastaSans-Inter.woff2",       25),
    ("EmojipastaGeist",           "Emojipasta Geist",             f"{DIST}/EmojipastaGeist.woff2",            25),
    ("EmojipastaSerifInstrument", "Emojipasta Serif (Instrument)",f"{DIST}/EmojipastaSerif-Instrument.woff2", 31),
    ("EmojipastaMonoGeist",       "Emojipasta Mono (Geist Mono)", f"{DIST}/EmojipastaMono-Geist.woff2",       22),
    ("EmojipastaComic",           "Emojipasta Comic (Neue Bold)", f"{DIST}/EmojipastaComic.woff2",            25),
]
faces = []
for fam, _, p, _ in FONTS:
    b64 = base64.b64encode(open(p, "rb").read()).decode()
    faces.append(f'@font-face {{ font-family: "{fam}"; src: url("data:font/woff2;base64,{b64}") format("woff2"); font-display: block; }}')

# 1. Specimen card comparing all 4 spice levels + 5 fonts!
html = f"""<!doctype html>
<html><head><meta charset="utf-8"><style>
{chr(10).join(faces)}
* {{ box-sizing: border-box; }}
body {{
  margin: 0; padding: 36px 40px; width: 1200px;
  background: #f5f5f2; color: #121214;
  font-family: -apple-system, BlinkMacSystemFont, "Inter", sans-serif;
}}
.banner {{
  display: flex; justify-content: space-between; align-items: baseline;
  margin-bottom: 22px; padding-bottom: 14px; border-bottom: 1px solid #dfdfd9;
}}
.banner h1 {{ font-size: 28px; margin: 0; letter-spacing: -0.03em; }}
.banner .meta {{ font-size: 13px; color: #63656e; font-weight: 600; }}
.grid2 {{ display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }}
.card {{
  background: #fff; border: 1px solid #e4e4de; border-radius: 16px; padding: 18px 20px;
}}
.tag {{
  display: inline-block; font-size: 11px; font-weight: 700; letter-spacing: 0.05em;
  text-transform: uppercase; padding: 3px 8px; border-radius: 6px;
  background: #f1f1ec; color: #333; margin-bottom: 10px;
}}
.tag.hot {{ background: #ffe4e6; color: #be123c; }}
.tag.max {{ background: #881337; color: #fff; }}
.sample {{
  font-family: "EmojipastaSansInter", sans-serif;
  font-size: 21px; line-height: 1.5;
}}
h2 {{ font-size: 14px; text-transform: uppercase; letter-spacing: 0.06em; color: #63656e; margin: 0 0 12px; }}
.stack {{ display: flex; flex-direction: column; gap: 12px; }}
.frow {{
  background: #fff; border: 1px solid #e4e4de; border-radius: 14px; padding: 13px 18px;
}}
.fhead {{ font-size: 12px; font-weight: 700; color: #63656e; margin-bottom: 6px; display: flex; justify-content: space-between; }}
</style></head><body>
  <div class="banner">
    <h1>Emojipasta Fonts · Real Apple Emoji OpenType Prototype</h1>
    <div class="meta">Plain ASCII input · Zero JS · 165 Apple sbix PNGs · Spice controlled via OpenType ss01–ss03</div>
  </div>

  <h2>Part 1 — One font file (Emojipasta Sans / Inter), 4 spice levels</h2>
  <div class="grid2">
    <div class="card">
      <div class="tag">Level 1 · Mild &amp; Silly (ss01)</div>
      <div class="sample" style='font-feature-settings: "calt" 1, "ss01" 1;'>this is going to be so hard to finish tonight, please come over and help me work on this big package.</div>
    </div>
    <div class="card">
      <div class="tag">Level 2 · Cheeky Default (calt)</div>
      <div class="sample" style='font-feature-settings: "calt" 1;'>this is going to be so hard to finish tonight, please come over and help me work on this big package.</div>
    </div>
    <div class="card">
      <div class="tag hot">Level 3 · Flirty / Spicy (ss02)</div>
      <div class="sample" style='font-feature-settings: "calt" 1, "ss02" 1;'>this is going to be so hard to finish tonight, please come over and help me work on this big package.</div>
    </div>
    <div class="card">
      <div class="tag max">Level 4 · Unhinged Max (ss03)</div>
      <div class="sample" style='font-feature-settings: "calt" 1, "ss03" 1;'>this is going to be so hard to finish tonight, please come over and help me work on this big package.</div>
    </div>
  </div>

  <h2>Part 2 — 5 base typefaces (all at Level 3 · Flirty / Spicy)</h2>
  <div class="stack">
    {"".join(f'''<div class="frow">
      <div class="fhead"><span>{label}</span><span>478 KB .woff2 · font-feature-settings: "calt" 1, "ss02" 1</span></div>
      <div style='font-family: "{fam}", sans-serif; font-size: {sz}px; line-height: 1.5; font-feature-settings: "calt" 1, "ss02" 1;'>please send the quarterly report before the deadline, you look hot tonight and this big project is so hard to finish.</div>
    </div>''' for fam, label, _, sz in FONTS)}
  </div>
</body></html>
"""

spec_html = f"{DIST}/specimen.html"
open(spec_html, "w").write(html)
