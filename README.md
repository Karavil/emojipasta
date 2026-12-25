# Emojipasta Neural Sans

A discrete-state recurrent neural network compiled directly into a **296 KB OpenType `.woff2` font** (`.ttf` also included). Zero JavaScript rewrites your text: HarfBuzz and Apple CoreText execute the RNN live inside OpenType `GSUB` shaping tables and inject contextual color emojis while keeping the underlying text 100% plain ASCII.

## Live Interactive Slack Clone

Try **Emojipasta Neural Sans** live in a full Slack clone (with `Off | Mild | Medium | Spicy` switcher, shimmer animation, live message sending, reactions, threads, and a Plain ASCII byte inspector) at **https://karavil.github.io/emojipasta/** (or open the RNN State X-Ray at **https://karavil.github.io/emojipasta/xray.html**).

## Highlights

- **296 KB `.woff2` / 513 KB `.ttf`** built on Inter Regular with 86 embedded color `sbix` emoji glyphs
- **256 discrete recurrent states (`16 x 16`)** across **302 OpenType `GSUB` lookups** and a **4,200-word vocabulary**
- **0.10 ms/sentence** in HarfBuzz, with **100% (1,077 / 1,077)** parity between the PyTorch/NumPy discrete RNN and HarfBuzz shaping
- **Works across platforms:** Chrome on macOS & Linux, Safari on macOS & iOS (includes degenerate `glyf` bounding-box contours so CoreText/Skia never clip `sbix` bitmaps)
- **Multiple intensity tiers in one font file** via OpenType stylistic sets (`ss01`, `calt`, `ss02`, `ss03`, `ss04` for off)

## Repository Layout

- `fonts/v2/` — **Emojipasta Neural Sans** (`EmojipastaNeuralSans.woff2`, `EmojipastaNeuralSans.ttf`), the trained RNN OpenType font
- `fonts/v1/` — Earlier rule-based v1 font family (`Inter`, `Geist`, `Geist Mono`, `Instrument Serif`, `Comic`) plus `.fea` feature sources
- `src/v2/` — Training pipeline (`train_final.py`, earlier experiments), OpenType RNN compiler (`compile_neural_font.py`, `shaper_fontc.py`), corpus/lexicon helpers, and playground builder (`build_site.py`)
- `src/v1/` — v1 font compiler and emoji quantization scripts
- `data/` — Labeled sentence batches (`batch_*.json`), word lexicon shards (`lex_*.json`), and `google10k.txt`
- `model/` — Exported discrete RNN automaton weights (`vibe_rnn_final_spec.json`)
- `assets/` — Base Latin fonts (`assets/base_fonts/`) and quantized emoji PNGs (`assets/emojis_q80/`) used to compile the fonts
- `playground/` — Standalone static HTML playground (`playground/index.html` and `playground/v1-fonts.html`)

## Quick Start

### Use the font in CSS

```css
@font-face {
  font-family: "Emojipasta Neural Sans";
  src: url("fonts/v2/EmojipastaNeuralSans.woff2") format("woff2");
}

.mild   { font-family: "Emojipasta Neural Sans", sans-serif; font-feature-settings: "calt" 1, "ss01" 1; }
.medium { font-family: "Emojipasta Neural Sans", sans-serif; font-feature-settings: "calt" 1; }
.spicy  { font-family: "Emojipasta Neural Sans", sans-serif; font-feature-settings: "calt" 1, "ss03" 1; }
.off    { font-family: "Emojipasta Neural Sans", sans-serif; font-feature-settings: "calt" 0, "ss04" 1; }
```

### Run the local playground

```bash
python3 -m http.server 8000 --directory playground
# open http://localhost:8000
```

### Retrain the discrete RNN & recompile the font

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

# 1. Train the 2-head 16x16 discrete RNN and export model/vibe_rnn_final_spec.json
python3 src/v2/train_final.py

# 2. Compile model/vibe_rnn_final_spec.json -> fonts/v2/EmojipastaNeuralSans.{ttf,woff2} and run HarfBuzz parity checks
python3 src/v2/compile_neural_font.py
```

## Notes

- Inspired by Shu Ding's `Geist Mono Highlight` and the OpenType-as-compute wave.
- The compiled sample fonts embed Apple-style `sbix` emoji bitmaps for demonstration; swap `assets/emojis_q80/` with open-licensed emoji PNGs (e.g. Twemoji or OpenMoji) if redistributing commercially.
