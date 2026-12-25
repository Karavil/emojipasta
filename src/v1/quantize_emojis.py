import os, glob
from PIL import Image

os.makedirs(os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "assets", "emojis_q80"), exist_ok=True)
total = 0
for p in sorted(glob.glob("assets/emojis_raw/*.png")):
    name = os.path.basename(p)
    out = f"assets/emojis_q80/{name}"
    im = Image.open(p).convert("RGBA").resize((80, 80), Image.Resampling.LANCZOS)
    # Pillow FASTOCTREE preserves alpha cleanly in 256-color RGBA palette PNG
    q = im.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    q.save(out, format="PNG", optimize=True)
    total += os.path.getsize(out)
print(f"232 emojis quantized @ 80x80: {total/1024:.1f} KB total ({total/232:.0f} B avg)")
