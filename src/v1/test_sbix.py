import base64, io, os, urllib.request
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables.sbixStrike import Strike
from fontTools.ttLib.tables.sbixGlyph import Glyph as SbixGlyph
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from PIL import Image

os.makedirs("test_out", exist_ok=True)
png_path = "test_out/1f525.png"
if not os.path.exists(png_path):
    urllib.request.urlretrieve("https://raw.githubusercontent.com/iamcal/emoji-data/master/img-apple-160/1f525.png", png_path)

raw_png = open(png_path, "rb").read()
img = Image.open(io.BytesIO(raw_png)).convert("RGBA")
img128 = img.resize((128, 128), Image.Resampling.LANCZOS)
buf = io.BytesIO()
img128.save(buf, format="PNG", optimize=True)
png128 = buf.getvalue()

font = TTFont("/usr/share/fonts/truetype/lato/Lato-Regular.ttf")
upem = font["head"].unitsPerEm
print("Lato upem:", upem, "ascent:", font["hhea"].ascent, "descent:", font["hhea"].descent)

gname = "em.fire"
glyph_order = font.getGlyphOrder()
if gname not in glyph_order:
    glyph_order.append(gname)
    font.setGlyphOrder(glyph_order)

pen = TTGlyphPen(None)
font["glyf"][gname] = pen.glyph()
adv = int(upem * 1.15)
font["hmtx"][gname] = (adv, 0)

sbix = newTable("sbix")
sbix.version = 1
sbix.flags = 1
strike = Strike()
strike.ppem = 128
strike.resolution = 72
for gn in font.getGlyphOrder():
    sg = SbixGlyph()
    sg.glyphName = gn
    if gn == gname:
        sg.graphicType = "png "
        sg.originOffsetX = 0
        sg.originOffsetY = -16
        sg.imageData = png128
    else:
        sg.graphicType = None
        sg.originOffsetX = 0
        sg.originOffsetY = 0
        sg.imageData = b""
    strike.glyphs[gn] = sg
sbix.strikes[128] = strike
font["sbix"] = sbix

fea = """
languagesystem DFLT dflt;
languagesystem latn dflt;
feature calt {
  sub f i r e' by e space em.fire;
} calt;
"""
addOpenTypeFeaturesFromString(font, fea)
font.save("test_out/test_sbix.ttf")
font.flavor = "woff2"
font.save("test_out/test_sbix.woff2")
b64 = base64.b64encode(open("test_out/test_sbix.woff2", "rb").read()).decode()
html = f"""<!doctype html>
<html><head><meta charset="utf-8"><style>
@font-face {{ font-family: "TestSbix"; src: url("data:font/woff2;base64,{b64}") format("woff2"); }}
body {{ font-family: "TestSbix", sans-serif; font-size: 48px; padding: 40px; background: white; color: black; font-feature-settings: "calt" 1; }}
</style></head><body>
<div>this fire is literal fire!</div>
</body></html>"""
open("test_out/test_sbix.html", "w").write(html)
print("Saved test_sbix.woff2 bytes:", os.path.getsize("test_out/test_sbix.woff2"))
