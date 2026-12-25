import glob, json, os, re, time
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables import otTables as ot
from fontTools.ttLib.tables.sbixStrike import Strike
from fontTools.ttLib.tables.sbixGlyph import Glyph as SbixGlyph
from fontTools.otlLib import builder as otl
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.subset import Subsetter, Options
import uharfbuzz as hb

WORK_V1 = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
WORK_V2 = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
EMOJI_DIR = f"{WORK_V1}/assets/emojis_q80"
BASE_INTER = f"{WORK_V1}/assets/base_fonts/Inter-Clean.ttf"
SPEC_PATH = f"{WORK_V2}/model/vibe_rnn_final_spec.json"
DIST_DIR = f"{WORK_V2}/fonts/v2"
os.makedirs(DIST_DIR, exist_ok=True)

IGNORE_BASE = 0x0002
SUBTABLE_BUDGET = 48000

# Check if we want to inspect the 4 trained spice_readouts in spec!
spec = json.load(open(SPEC_PATH))
vocab = spec["vocab"]
auto = spec["automaton"]
lex = spec["lexicon"]
w_codes = auto["w_codes"]
chA, chB = auto["chains"][0], auto["chains"][1]
rv = auto["readout_vibe"]
sp_ro = auto["spice_readouts"]  # 4 trained 16x16 readout heads (one per spice level!)

# Verify how the 4 trained spice heads differ across the 256 (sA, sB) states!
for lvl in range(4):
    cnt = [0,0,0,0]
    for i in range(16):
        for j in range(16):
            cnt[sp_ro[lvl][i][j]] += 1
    print(f"Trained Spice Head {lvl} state distribution (0=calm,1=silly,2=hype,3=spicy): {cnt}", flush=True)

# Curate tighter, funnier, non-repetitive emoji mappings so consecutive words feel punchy!
# Format: concept -> (mild_inn, mild_spy, cheeky_inn, cheeky_spy, spicy_inn, spicy_spy, unhinged_inn, unhinged_spy)
# Notice: Mild stays silly/cute even in spicy contexts; Cheeky blends playful winks + emojis;
#         Spicy flips double-entendres sharply; Unhinged goes full r/emojipasta chaos!
CONCEPT_TO_EMOJIS = {
    "FIRE_HYPE":        (["fire"],           ["fire"],            ["fire"],                 ["hot","fire"],                   ["fire","100"],             ["hot","fire","sweat_drops"],        ["fire","boom","100"],             ["hot","fire","biting_lip","sweat_drops"]),
    "HEART_LOVE":       (["heart_red"],      ["smiling_hearts"],  ["heart_eyes"],           ["heart_fire","kiss_heart"],      ["heart_eyes","sparkles"],  ["heart_fire","kiss_mark"],          ["heart_eyes","sob","heart_red"],  ["heart_fire","kiss_mark","biting_lip","weary"]),
    "FLIRT_SMIRK":      (["wink"],           ["wink"],            ["smirk"],                ["smirk","biting_lip"],           ["smirk","eyes"],           ["biting_lip","smirk","hot"],        ["smirk","eyes","sparkles"],       ["biting_lip","devil_smile","hot","sweat_drops"]),
    "HOT_SWEAT":        (["fire"],           ["hot"],             ["fire"],                 ["hot","sweat_drops"],            ["fire","sweat_drops"],     ["hot","hot_pepper","sweat_drops"],  ["hot","fire","sweat_drops"],      ["hot","biting_lip","sweat_drops","weary"]),
    "SPICY_SUGGESTIVE": (["sparkles"],       ["wink"],            ["eyes"],                 ["weary","sweat_drops"],          ["eyes","smirk"],           ["weary","sweat_drops","biting_lip"],["skull","eyes","fire"],           ["weary","sweat_drops","hot","biting_lip"]),
    "PEACH_THICK":      (["peach"],          ["peach"],           ["peach"],                ["peach","drool"],                ["peach","yum"],            ["peach","drool","hot"],             ["peach","cake","drool"],          ["peach","peach","drool","biting_lip"]),
    "EGGPLANT_BIG":     (["star_struck"],    ["muscle"],          ["muscle"],               ["eggplant","smirk"],             ["star_struck"],            ["rock","eggplant","weary"],         ["star_struck","boom","100"],      ["eggplant","hot","weary","sweat_drops"]),
    "LIPS_KISS":        (["kiss_heart"],     ["kiss_heart"],      ["kiss_heart"],           ["lips","biting_lip"],            ["lips","kiss_heart"],      ["lips","kiss_mark","biting_lip"],   ["lips","kiss_mark","sparkles"],   ["lips","tongue","kiss_mark","hot"]),
    "BED_NIGHT":        (["moon"],           ["moon"],            ["moon"],                 ["moon","bed"],                   ["moon","sparkles"],        ["moon","bed","devil_smile"],        ["moon","sparkles","zzz"],         ["moon","bed","hot","sweat_drops"]),
    "TONGUE_TASTE":     (["yum"],            ["yum"],             ["yum"],                  ["tongue","sweat_drops"],         ["yum","drool"],            ["tongue","drool","sweat_drops"],    ["yum","drool","fire"],            ["tongue","peach","sweat_drops","woozy"]),
    "CHAINS_WILD":      (["fire"],           ["zany"],            ["zany","fire"],          ["chains","devil_smile"],         ["fire","boom"],            ["chains","biting_lip","devil_smile"],["zany","fire","boom"],           ["chains","devil_imp","biting_lip","hot"]),
    "PLEAD_NEED":       (["pleading"],       ["pleading"],        ["pleading"],             ["pleading","biting_lip"],        ["pleading","pray"],        ["pleading","weary","biting_lip"],   ["pleading","sob","pray"],         ["pleading","weary","biting_lip","sweat_drops"]),
    "LAUGH_ROFL":       (["joy"],            ["joy"],             ["rofl"],                 ["rofl","smirk"],                 ["rofl","skull"],           ["rofl","skull","smirk"],            ["skull","rofl","sob"],            ["skull","rofl","devil_smile","sob"]),
    "SKULL_DEAD":       (["skull"],          ["skull"],           ["skull"],                ["skull","weary"],                ["skull","coffin"],         ["skull","weary","sweat_drops"],     ["skull","coffin","sob"],          ["skull","weary","hot","sob"]),
    "SOB_CRY":          (["sob"],            ["sob"],             ["sob"],                  ["sob","pleading"],               ["sob","weary"],            ["sob","weary","pleading"],          ["sob","sob","skull"],             ["sob","weary","biting_lip","sweat_drops"]),
    "SILLY_CLOWN":      (["zany"],           ["clown"],           ["clown","zany"],         ["zany","tongue_wink"],           ["clown","zany"],           ["clown","devil_smile","zany"],      ["clown","zany","skull","siren"],  ["clown","devil_imp","tongue_wink","siren"]),
    "MIND_BLOWN":       (["mind_blown"],     ["mind_blown"],      ["mind_blown"],           ["mind_blown","woozy"],           ["mind_blown","fire"],      ["woozy","mind_blown","sweat_drops"],["mind_blown","boom","skull"],     ["woozy","mind_blown","sweat_drops","weary"]),
    "EYES_SUS":         (["eyes"],           ["eyes"],            ["eyes"],                 ["eyes","smirk"],                 ["eyes","monocle"],         ["eyes","biting_lip","smirk"],       ["eyes","siren","monocle"],        ["eyes","peeking","biting_lip","devil_smile"]),
    "SPARKLE_MAGIC":    (["sparkles"],       ["sparkles"],        ["sparkles"],             ["sparkles","heart_sparkle"],     ["magic_wand","sparkles"],  ["sparkles","biting_lip"],           ["magic_wand","sparkles","fire"],  ["sparkles","kiss_mark","heart_fire"]),
    "STAR_AMAZING":     (["star"],           ["star_struck"],     ["star_struck"],          ["star_struck","heart_eyes"],     ["star_struck","fire"],     ["heart_fire","star_struck"],        ["star_struck","100","fire"],      ["heart_fire","drool","star_struck"]),
    "WORK_LAPTOP":      (["laptop"],         ["laptop"],          ["laptop"],               ["laptop","smirk"],               ["laptop","memo"],          ["laptop","weary","sweat_drops"],    ["laptop","skull","coffee"],       ["laptop","weary","devil_smile","sweat_drops"]),
    "STRESS_SIREN":     (["siren"],          ["siren"],           ["siren"],                ["siren","hot"],                  ["siren","sweat_drops"],    ["siren","hot","sweat_drops"],       ["siren","fire","skull"],          ["siren","hot","biting_lip","sweat_drops"]),
    "MONEY_CASH":       (["money_bag"],      ["money_bag"],       ["money_bag"],            ["money_face","smirk"],           ["money_face","money_bag"], ["money_face","crown","smirk"],      ["money_face","money_bag","100"],  ["money_face","crown","devil_smile","fire"]),
    "ROCKET_SHIP":      (["rocket"],         ["rocket"],          ["rocket"],               ["rocket","sweat_drops"],         ["rocket","fire"],          ["rocket","weary","sweat_drops"],    ["rocket","boom","fire","100"],    ["rocket","boom","sweat_drops","weary"]),
    "BRAIN_SMART":      (["brain"],          ["brain"],           ["brain"],                ["brain","smirk"],                ["brain","nerd"],           ["brain","woozy","smirk"],           ["brain","mind_blown","100"],      ["brain","woozy","biting_lip"]),
    "COFFEE_TIRED":     (["coffee"],         ["yawn"],            ["coffee","yawn"],        ["coffee","bed"],                 ["coffee","melting"],       ["bed","yawn","smirk"],              ["coffee","coffin","melting"],     ["bed","melting","sweat_drops","smirk"]),
    "DRINK_PARTY":      (["party_popper"],   ["wine"],            ["wine"],                 ["wine","candle"],                ["champagne","party_face"], ["wine","candle","smirk"],           ["champagne","party_popper","zany"],["wine","kiss_mark","candle","woozy"]),
    "FOOD_YUM":         (["pizza"],          ["yum"],             ["yum"],                  ["drool","peach"],                ["yum","drool"],            ["drool","tongue","peach"],          ["drool","yum","fire"],            ["drool","tongue","peach","hot"]),
    "TIME_CLOCK":       (["clock"],          ["moon"],            ["clock"],                ["clock","moon"],                 ["clock","hourglass"],      ["moon","clock","smirk"],            ["clock","hourglass","skull"],     ["moon","clock","devil_smile","sweat_drops"]),
    "ANGRY_RAGE":       (["rage"],           ["steam"],           ["steam","rage"],         ["devil_imp","fire"],             ["rage","cursing"],         ["devil_imp","chains","fire"],       ["rage","cursing","volcano"],      ["devil_imp","cursing","chains","fire"]),
    "CAT_DOG_CUTE":     (["cat"],            ["cat"],             ["smiling_hearts","cat"], ["cat","kiss_heart"],             ["heart_eyes","cat"],       ["devil_cat","smirk","kiss_heart"],  ["smiling_hearts","cat","sob"],    ["devil_cat","peach","kiss_mark","sparkles"]),
    "CROWN_KING":       (["crown"],          ["crown"],           ["crown"],                ["crown","smirk"],                ["crown","fire"],           ["crown","weary","biting_lip"],      ["crown","fire","100"],            ["crown","pleading","weary","sweat_drops"]),
    "CHECK_YES":        (["check"],          ["check"],           ["check"],                ["check","smirk"],                ["check","100"],            ["weary","check","sweat_drops"],     ["check","100","fire"],            ["weary","sweat_drops","boom","100"]),
    "CROSS_NO":         (["cross"],          ["cross"],           ["cross"],                ["cross","peeking"],              ["cross","skull"],          ["cross","biting_lip","smirk"],      ["cross","siren","skull"],         ["cross","devil_smile","siren","sob"]),
    "PRAY_THANKS":      (["pray"],           ["pray"],            ["pray"],                 ["pleading","pray"],              ["pray","heart_hands"],     ["pleading","biting_lip","pray"],    ["pray","heart_hands","sob"],      ["pleading","weary","pray","sweat_drops"]),
    "MUSCLE_HARD":      (["muscle"],         ["muscle"],          ["muscle"],               ["rock","eggplant"],              ["muscle","rock"],          ["rock","eggplant","weary"],         ["muscle","rock","fire"],          ["hot","rock","eggplant","weary"]),
    "BUG_CODE":         (["bug"],            ["bug"],             ["bug"],                  ["bug","eyes"],                   ["bug","cursing"],          ["bug","devil_smile","siren"],       ["bug","siren","skull"],           ["bug","siren","devil_imp","skull"]),
    "SAD_BROKEN":       (["wilted_rose"],    ["pleading"],        ["sob","wilted_rose"],    ["pleading","heart_broken"],      ["sob","heart_broken"],     ["pleading","sob","biting_lip"],     ["sob","heart_broken","skull"],    ["pleading","sob","weary","heart_broken"]),
    "OCEAN_WET":        (["ocean"],          ["ocean"],           ["ocean"],                ["sweat_drops","hot"],            ["ocean","sweat_drops"],    ["sweat_drops","peach","hot"],       ["ocean","sweat_drops","sparkles"],["sweat_drops","sweat_drops","tongue","hot"]),
    "MUSIC_GAME":       (["music"],          ["music"],           ["headphones"],           ["music","candle"],               ["headphones","fire"],      ["music","candle","smirk"],          ["music","headphones","fire"],     ["music","candle","biting_lip","fire"]),
}

# End-of-sentence RNN vibe stamp: driven by trained (hA, hB) 6-way vibe 0..5 across 4 spice levels!
VIBE_END_EMOJIS = {
    0: ([],                ["sparkles"],            ["eyes","sparkles"],                ["skull","sparkles","100"]),
    1: (["laptop"],        ["laptop","coffee"],     ["laptop","weary","skull"],         ["laptop","coffin","fire","skull"]),
    2: (["joy"],           ["zany","skull"],        ["clown","rofl","skull"],           ["clown","zany","rofl","skull"]),
    3: (["fire"],          ["rocket","fire"],       ["rocket","fire","100"],            ["rocket","boom","fire","100"]),
    4: (["wink"],          ["smirk","kiss_heart"],  ["biting_lip","kiss_mark","hot"],   ["biting_lip","kiss_mark","heart_fire","smirk"]),
    5: (["smirk"],         ["hot","biting_lip"],    ["hot","biting_lip","sweat_drops"], ["hot","biting_lip","sweat_drops","weary"]),
}

# Mid-sentence comma beat: driven by trained (hA, hB) vibe!
VIBE_BEAT_EMOJIS = {
    0: ([], [], [],           ["sparkles"]),
    1: ([], [], [],           ["coffee","skull"]),
    2: ([], [], ["skull"],    ["clown","skull"]),
    3: ([], [], ["fire"],     ["fire","100"]),
    4: ([], [], ["smirk"],    ["biting_lip","kiss_mark"]),
    5: ([], [], ["sweat_drops"], ["hot","sweat_drops"]),
}

# For UNHINGED mode (ss03), ALSO let a few high-frequency glue words ("really","literally","just","like","very","so")
# carry a special `gl.beat` glyph that stays INVISIBLE in Mild/Cheeky/Spicy (or tiny in Spicy) and fires vibe-matched
# RNN bursts in Unhinged — driven by the live (hA, hB) hidden state!!
GLUE_WORDS = {"really", "literally", "just", "like", "very", "so", "actually", "always", "never", "totally"}
for gw in GLUE_WORDS:
    if gw in lex and lex[gw][3] == 0:
        # Keep glue words clean in Mild/Cheeky/Spicy and let RNN vibe-beat fire in Unhinged!
        lex[gw] = ["NONE", "NONE", lex[gw][2], 0]

CONCEPTS = list(CONCEPT_TO_EMOJIS.keys())
USED_EMOJIS = sorted({e for tup in list(CONCEPT_TO_EMOJIS.values()) + list(VIBE_END_EMOJIS.values()) + list(VIBE_BEAT_EMOJIS.values()) for lst in tup for e in lst})
for e in USED_EMOJIS: assert os.path.exists(f"{EMOJI_DIR}/{e}.png"), f"Missing {e}"

def _lookup(lookup_type, subtables, flag=0, extension=False):
    lk = ot.Lookup(); lk.LookupFlag = flag
    if extension:
        wrapped = []
        for st in subtables:
            ext = ot.ExtensionSubst(); ext.Format = 1; ext.ExtensionLookupType = lookup_type; ext.ExtSubTable = st
            wrapped.append(ext)
        lk.LookupType = 7; lk.SubTable = wrapped
    else:
        lk.LookupType = lookup_type; lk.SubTable = subtables
    lk.SubTableCount = len(lk.SubTable)
    return lk

def _classdef(m): cd = ot.ClassDef(); cd.classDefs = dict(m); return cd
def _record(si, li): rec = ot.SubstLookupRecord(); rec.SequenceIndex = si; rec.LookupListIndex = li; return rec
def _class_rule(bt, inp, recs, la=()):
    r = ot.ChainSubClassRule(); r.Backtrack = list(bt); r.Input = list(inp); r.LookAhead = list(la); r.SubstLookupRecord = list(recs)
    r.BacktrackGlyphCount = len(r.Backtrack); r.InputGlyphCount = len(r.Input) + 1; r.LookAheadGlyphCount = len(r.LookAhead); r.SubstCount = len(r.SubstLookupRecord)
    return r
def _rule_bytes(r): return 10 + 2 * (len(r.Backtrack) + len(r.Input) + len(r.LookAhead)) + 4 * len(r.SubstLookupRecord) + 2
def _class_subtable(gmap, firsts, bt_cd, in_cd, la_cd, sets, n_in):
    st = ot.ChainContextSubst(); st.Format = 2; st.Coverage = otl.buildCoverage(set(firsts), gmap)
    st.BacktrackClassDef = _classdef(bt_cd); st.InputClassDef = _classdef(in_cd); st.LookAheadClassDef = _classdef(la_cd)
    st.ChainSubClassSet = []
    for cls in range(n_in):
        rs = sets.get(cls)
        if not rs: st.ChainSubClassSet.append(None)
        else:
            s = ot.ChainSubClassSet(); s.ChainSubClassRule = rs; s.ChainSubClassRuleCount = len(rs); st.ChainSubClassSet.append(s)
    st.ChainSubClassSetCount = len(st.ChainSubClassSet)
    return st
def _coverage_rule(gmap, bt, inp, la, recs):
    st = ot.ChainContextSubst(); st.Format = 3
    st.BacktrackCoverage = [otl.buildCoverage(set(g), gmap) for g in bt]
    st.InputCoverage = [otl.buildCoverage(set(g), gmap) for g in inp]
    st.LookAheadCoverage = [otl.buildCoverage(set(g), gmap) for g in la]
    st.SubstLookupRecord = list(recs)
    st.BacktrackGlyphCount = len(st.BacktrackCoverage); st.InputGlyphCount = len(st.InputCoverage)
    st.LookAheadGlyphCount = len(st.LookAheadCoverage); st.SubstCount = len(st.SubstLookupRecord)
    return st

t0 = time.time()
valid_c = set(CONCEPT_TO_EMOJIS.keys())
pair_to_id, id_to_pair, word_pair = {}, [], {}
for w in vocab:
    if w in lex:
        c1, c2, vn, de = lex[w]
        if c1 not in valid_c: c1 = "NONE"
        if c2 not in valid_c: c2 = c1
        if c1 == "NONE" and c2 == "NONE": continue
        if c1 == "NONE": c1 = c2
        if c2 == "NONE": c2 = c1
        key = (c1, c2)
        if key not in pair_to_id:
            pair_to_id[key] = len(id_to_pair); id_to_pair.append(key)
        word_pair[w] = pair_to_id[key]

# Load & subset Inter Clean TTF
font = TTFont(BASE_INTER)
keep_u = list(range(0x0020, 0x007F)) + [0x00A0, 0x00A9, 0x00AE, 0x00B0, 0x00B7, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x2192]
opts = Options(); opts.layout_features = ["kern"]; opts.hinting = False; opts.name_IDs = ["*"]; opts.glyph_names = True
sub = Subsetter(options=opts); sub.populate(unicodes=keep_u); sub.subset(font)

cmap = font.getBestCmap()
ch_g = {chr(cp): cmap[cp] for cp in range(0x20, 0x7F) if cp in cmap}
letter_glyphs = [ch_g[c] for c in "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"]
upem = font["head"].unitsPerEm

CA, SA = chA["n_classes"], chA["n_states"]
CB, SB = chB["n_classes"], chB["n_states"]
wA_g = [f"wA.{c:02d}" for c in range(CA)]; wB_g = [f"wB.{c:02d}" for c in range(CB)]
wA_oov, wB_oov = "wA.oov", "wB.oov"
hA_g = [f"hA.{s:02d}" for s in range(SA)]; hB_g = [f"hB.{s:02d}" for s in range(SB)]
hA_blank, hB_blank = "hA.blank", "hB.blank"
slot_none, slot_glue = "sl.none", "sl.glue"
slot_pairs = [f"sl.p{i:03d}" for i in range(len(id_to_pair))]
sc_inn = [f"sc.i.{c}" for c in CONCEPTS]
sc_spy = [f"sc.s.{c}" for c in CONCEPTS]
end_trig = "end.trig"; end_v = [f"end.v{v}" for v in range(6)]
beat_trig = "beat.trig"; beat_v = [f"beat.v{v}" for v in range(6)]
m_null = "m.null"; em_sp, em_gap = "em.sp", "em.gap"
em_glyphs = [f"em.{e}" for e in USED_EMOJIS]

orig_order = list(font.getGlyphOrder())
carrier_glyphs = ([wA_oov] + wA_g + [wB_oov] + wB_g + [hA_blank] + hA_g + [hB_blank] + hB_g
                  + [slot_none, slot_glue] + slot_pairs + sc_inn + sc_spy
                  + [end_trig] + end_v + [beat_trig] + beat_v + [m_null])
order = orig_order + carrier_glyphs + [em_sp, em_gap] + em_glyphs
font.setGlyphOrder(order)
glyph_map = {g: i for i, g in enumerate(order)}

import array as _arr
from fontTools.ttLib.tables._g_l_y_f import Glyph as _GlyfGlyph, GlyphCoordinates as _GlyphCoords
from fontTools.ttLib.tables import ttProgram as _ttProgram

def _make_sbix_bbox_glyph(xmin, ymin, xmax, ymax):
    # Exact Apple Color Emoji pattern: 2 degenerate 1-point contours marking the bbox.
    # Invisible in outline rasterizers, required by macOS Chrome (Skia/CoreText) so sbix is not clipped to 0x0.
    g = _GlyfGlyph()
    g.numberOfContours = 2
    g.coordinates = _GlyphCoords([(xmin, ymin), (xmax, ymax)])
    g.flags = _arr.array("B", [1, 1])
    g.endPtsOfContours = [0, 1]
    g.program = _ttProgram.Program()
    g.program.fromBytecode(b"")
    g.recalcBounds(None)
    return g

empty_g = TTGlyphPen(None).glyph()
for g in carrier_glyphs: font["glyf"][g] = empty_g; font["hmtx"][g] = (0, 0)
font["glyf"][em_sp] = empty_g; font["hmtx"][em_sp] = (int(upem * 0.20), 0)
font["glyf"][em_gap] = empty_g; font["hmtx"][em_gap] = (int(upem * 0.05), 0)
em_adv = int(upem * 1.12)
# Place glyf bbox at (xMin=80, yMin=-360, xMax=2128, yMax=1688) (1.0 em square sitting cleanly on baseline).
# Because CoreText places the sbix bottom-left at (xMin, yMin) + originOffset, setting originOffset=(0, 0)
# aligns macOS Chrome/Safari/iOS and Linux FreeType/Fontations cleanly!
em_lsb = int(upem * 0.04)
em_ymin = -int(upem * 0.175)
em_ymax = em_ymin + upem
for g in em_glyphs:
    font["glyf"][g] = _make_sbix_bbox_glyph(em_lsb, em_ymin, em_lsb + upem, em_ymax)
    font["hmtx"][g] = (em_adv, em_lsb)

# sbix table (80ppem Apple PNGs)
sbix = newTable("sbix"); sbix.version = 1; sbix.flags = 1
strike = Strike(); strike.ppem = 80; strike.resolution = 72
em_png = {f"em.{e}": open(f"{EMOJI_DIR}/{e}.png", "rb").read() for e in USED_EMOJIS}
for g in order:
    sg = SbixGlyph(); sg.glyphName = g
    if g in em_png:
        sg.graphicType = "png "; sg.originOffsetX = 0; sg.originOffsetY = 0; sg.imageData = em_png[g]
    else:
        sg.graphicType = None; sg.originOffsetX = 0; sg.originOffsetY = 0; sg.imageData = b""
    strike.glyphs[g] = sg
sbix.strikes[80] = strike
font["sbix"] = sbix

# GDEF
gdef_cls = {g: 1 for g in orig_order + [em_sp, em_gap] + em_glyphs}
for g in carrier_glyphs: gdef_cls[g] = 2
gdef = newTable("GDEF"); gdef.table = ot.GDEF(); gdef.table.Version = 0x00010000
gdef.table.GlyphClassDef = _classdef(gdef_cls)
gdef.table.AttachList = gdef.table.LigCaretList = gdef.table.MarkAttachClassDef = None
font["GDEF"] = gdef

# Main lookup layout (11 main lookups + aux):
#   0: L0_CARRIERS (word-end carriers + end.trig on .!?)
#   1: L1_TOKENIZE (4,200 words -> wA, wB, sl.pNNN or sl.glue)
#   2: L2_HEAD_A   (Recurrent Head A, IgnoreBaseGlyphs)
#   3: L3_HEAD_B   (Recurrent Head B, IgnoreBaseGlyphs)
#   4: L4_BEATS    (comma -> beat.trig)
#   5: L5_READOUT  (Joint (hA, hB) -> end.v0..5, beat.v0..5, sl.glue -> beat.v0..5, sl.pNNN -> sc.i vs sc.s)
#   6: L6_OFF      (ss04)
#   7: L7_MILD     (ss01)
#   8: L8_SPICY    (ss02)
#   9: L9_UNHINGED (ss03)
#  10: L10_CHEEKY  (calt default)
lookups = [None] * 11
def add_aux(lk): lookups.append(lk); return len(lookups) - 1

boundary_glyphs = [g for g in orig_order if g not in letter_glyphs]
carriers_5 = [wA_oov, wB_oov, hA_blank, hB_blank, slot_none]

aux_insert_word = add_aux(_lookup(2, [otl.buildMultipleSubstSubtable({g: [g] + carriers_5 for g in letter_glyphs})]))
aux_insert_end = add_aux(_lookup(2, [otl.buildMultipleSubstSubtable({ch_g[c]: [ch_g[c], end_trig] for c in ".!?"})]))
aux_insert_beat = add_aux(_lookup(2, [otl.buildMultipleSubstSubtable({ch_g[","]: [ch_g[","], beat_trig]})]))
aux_set_wA = [add_aux(_lookup(1, [otl.buildSingleSubstSubtable({wA_oov: g})])) for g in wA_g]
aux_set_wB = [add_aux(_lookup(1, [otl.buildSingleSubstSubtable({wB_oov: g})])) for g in wB_g]
aux_set_slot = [add_aux(_lookup(1, [otl.buildSingleSubstSubtable({slot_none: g})])) for g in slot_pairs]
aux_set_glue = add_aux(_lookup(1, [otl.buildSingleSubstSubtable({slot_none: slot_glue})]))
aux_set_hA = [add_aux(_lookup(1, [otl.buildSingleSubstSubtable({hA_blank: g})])) for g in hA_g]
aux_set_hB = [add_aux(_lookup(1, [otl.buildSingleSubstSubtable({hB_blank: g})])) for g in hB_g]
aux_set_end = [add_aux(_lookup(1, [otl.buildSingleSubstSubtable({end_trig: g})])) for g in end_v]
aux_set_beat = [add_aux(_lookup(1, [otl.buildSingleSubstSubtable({beat_trig: g})])) for g in beat_v]
aux_glue_to_beat = [add_aux(_lookup(1, [otl.buildSingleSubstSubtable({slot_glue: g})])) for g in beat_v]
aux_sl_to_inn = add_aux(_lookup(1, [otl.buildSingleSubstSubtable({f"sl.p{i:03d}": f"sc.i.{c1}" for i, (c1, c2) in enumerate(id_to_pair)})]))
aux_sl_to_spy = add_aux(_lookup(1, [otl.buildSingleSubstSubtable({f"sl.p{i:03d}": f"sc.s.{c2}" for i, (c1, c2) in enumerate(id_to_pair)})]))

# L0: Word boundary carrier insertion (handles BOTH letter followed by non-letter AND end-of-line word!)
# Wait: to handle EOL words too: ignore sub @LET' @LET; sub @LET' lookup aux_insert_word!
# OH!! THAT MEANS EVEN THE VERY LAST WORD BEFORE YOU HIT SPACE OR PERIOD ALREADY GETS LIVE NEURAL EMOJIS AS YOU TYPE!!
l0_subs = [
    _coverage_rule(glyph_map, [], [letter_glyphs], [letter_glyphs], []),
    _coverage_rule(glyph_map, [], [letter_glyphs], [], [_record(0, aux_insert_word)]),
    _coverage_rule(glyph_map, [], [[ch_g["."]]], [[ch_g["."]]], []),
    _coverage_rule(glyph_map, [], [[ch_g["!"]]], [[ch_g["!"]]], []),
    _coverage_rule(glyph_map, [], [[ch_g["?"]]], [[ch_g["?"]]], []),
    _coverage_rule(glyph_map, [], [[ch_g["."], ch_g["!"], ch_g["?"]]], [], [_record(0, aux_insert_end)]),
]
lookups[0] = _lookup(6, l0_subs)

# L1: 4,200-word tokenizer
in_cd, sym_cls = {}, {}
for i in range(26):
    lo, up = ch_g[chr(97 + i)], ch_g[chr(65 + i)]
    in_cd[lo] = in_cd[up] = i + 1; sym_cls[chr(97 + i)] = i + 1
in_cd[wA_oov] = 27; in_cd[wB_oov] = 28; in_cd[hA_blank] = 29; in_cd[hB_blank] = 30; in_cd[slot_none] = 31
bt_cd = {g: 1 for g in letter_glyphs}
tok_subs = [_class_subtable(glyph_map, letter_glyphs, bt_cd, in_cd, {}, {cls: [_class_rule([1], [], [])] for cls in range(1, 27)}, 32)]
by_first = {}
w_tail = [27, 28, 29, 30, 31]
for idx, w in enumerate(vocab):
    cA, cB = w_codes[idx]
    L = len(w)
    recs = [_record(L, aux_set_wA[cA]), _record(L + 1, aux_set_wB[cB])]
    if w in word_pair: recs.append(_record(L + 4, aux_set_slot[word_pair[w]]))
    elif w in GLUE_WORDS: recs.append(_record(L + 4, aux_set_glue))
    by_first.setdefault(sym_cls[w[0]], []).append(_class_rule([], [sym_cls[ch] for ch in w[1:]] + w_tail, recs))
cur, cur_b = {}, 0
def flush_tok():
    global cur, cur_b
    if cur:
        firsts = [g for g in letter_glyphs if in_cd[g] in cur]
        tok_subs.append(_class_subtable(glyph_map, firsts, {}, in_cd, {}, cur, 32))
    cur, cur_b = {}, 0
for cls in sorted(by_first):
    for rule in by_first[cls]:
        rb = _rule_bytes(rule)
        if cur_b + rb > SUBTABLE_BUDGET: flush_tok()
        cur.setdefault(cls, []).append(rule); cur_b += rb
flush_tok()
lookups[1] = _lookup(6, tok_subs, extension=True)

# L2 & L3: Recurrent Head A and Head B
def build_chain(src_glyphs, blank_g, state_glyphs, aux_set_st, table, init_s, mid, gap):
    n_src, S = len(src_glyphs), len(state_glyphs)
    in_c = {g: c + 1 for c, g in enumerate(src_glyphs)}; in_c[blank_g] = n_src + 1
    bt_c = {g: s + 1 for s, g in enumerate(state_glyphs)}
    subs, cur, cur_b, cur_src = [], {}, 0, []
    for c in range(n_src):
        rules = [_class_rule([0]*gap + [s+1], [0]*mid + [n_src+1], [_record(mid+1, aux_set_st[table[s][c]])]) for s in range(S)]
        rules.append(_class_rule([], [0]*mid + [n_src+1], [_record(mid+1, aux_set_st[table[init_s][c]])]))
        rb = sum(_rule_bytes(r) for r in rules) + 2
        if cur and cur_b + rb > SUBTABLE_BUDGET:
            subs.append(_class_subtable(glyph_map, [src_glyphs[i] for i in cur_src], bt_c, in_c, {}, cur, n_src + 2))
            cur, cur_b, cur_src = {}, 0, []
        cur[c + 1] = rules; cur_src.append(c); cur_b += rb
    if cur: subs.append(_class_subtable(glyph_map, [src_glyphs[i] for i in cur_src], bt_c, in_c, {}, cur, n_src + 2))
    return _lookup(6, subs, flag=IGNORE_BASE, extension=True)

lookups[2] = build_chain(wA_g + [wA_oov], hA_blank, hA_g, aux_set_hA, chA["table"], chA["init"], mid=1, gap=2)
lookups[3] = build_chain(wB_g + [wB_oov], hB_blank, hB_g, aux_set_hB, chB["table"], chB["init"], mid=1, gap=2)

# L4: Comma beat insertion (runs AFTER recurrence!)
lookups[4] = _lookup(6, [_coverage_rule(glyph_map, [], [[ch_g[","]]], [], [_record(0, aux_insert_beat)])])

# L5: Joint (hA, hB) Neural Readout!
row_key, col_key = {}, {}
row_cls = [row_key.setdefault(tuple(rv[i]), len(row_key)) for i in range(SA)]
col_cls = [col_key.setdefault(tuple(rv[i][j] for i in range(SA)), len(col_key)) for j in range(SB)]
rep_r = {c: i for i, c in reversed(list(enumerate(row_cls)))}
rep_c = {c: j for j, c in reversed(list(enumerate(col_cls)))}
n_rc, n_cc = len(row_key), len(col_key)
cells = {(rc, cc): rv[rep_r[rc]][rep_c[cc]] for rc in range(n_rc) for cc in range(n_cc)}
bt_ro = {hB_g[j]: col_cls[j] + 1 for j in range(SB)}
bt_ro.update({hA_g[i]: n_cc + 1 + row_cls[i] for i in range(SA)})

in_sl = {g: 1 for g in slot_pairs}; in_sl[slot_glue] = 2
sl_rules = [_class_rule([cc + 1, n_cc + 1 + rc], [], [_record(0, aux_sl_to_spy)]) for (rc, cc), v in sorted(cells.items()) if v >= 4]
sl_rules.append(_class_rule([], [], [_record(0, aux_sl_to_inn)]))
glue_rules = [_class_rule([cc + 1, n_cc + 1 + rc], [], [_record(0, aux_glue_to_beat[v])]) for (rc, cc), v in sorted(cells.items())]
glue_rules.append(_class_rule([], [], [_record(0, aux_glue_to_beat[0])]))
sub_5a = _class_subtable(glyph_map, slot_pairs + [slot_glue], bt_ro, in_sl, {}, {1: sl_rules, 2: glue_rules}, 3)

in_eb = {end_trig: 1, beat_trig: 2}
end_rules = [_class_rule([0, cc + 1, n_cc + 1 + rc], [], [_record(0, aux_set_end[v])]) for (rc, cc), v in sorted(cells.items())]
end_rules.append(_class_rule([], [], [_record(0, aux_set_end[0])]))
beat_rules = [_class_rule([0, cc + 1, n_cc + 1 + rc], [], [_record(0, aux_set_beat[v])]) for (rc, cc), v in sorted(cells.items())]
beat_rules.append(_class_rule([], [], [_record(0, aux_set_beat[0])]))
sub_5b = _class_subtable(glyph_map, [end_trig, beat_trig], bt_ro, in_eb, {}, {1: end_rules, 2: beat_rules}, 3)
lookups[5] = _lookup(6, [sub_5a, sub_5b], flag=IGNORE_BASE, extension=True)

# L6..L10: 4 Spice Tiers + Off
def em_seq(lst):
    if not lst: return [m_null]
    out = [em_sp]
    for i, e in enumerate(lst):
        if i > 0: out.append(em_gap)
        out.append(f"em.{e}")
    return out

def make_expand(mode):
    m = {}
    if mode == "off":
        for c in CONCEPTS: m[f"sc.i.{c}"] = [m_null]; m[f"sc.s.{c}"] = [m_null]
        for v in range(6): m[f"end.v{v}"] = [m_null]; m[f"beat.v{v}"] = [m_null]
    else:
        # tuple indices: (mild_i=0, mild_s=1, ch_i=2, ch_s=3, sp_i=4, sp_s=5, un_i=6, un_s=7)
        tm = {"mild": (0, 1, 0), "cheeky": (2, 3, 1), "spicy": (4, 5, 2), "unhinged": (6, 7, 3)}
        ii, ispy, ivb = tm[mode]
        for c in CONCEPTS:
            tup = CONCEPT_TO_EMOJIS[c]
            m[f"sc.i.{c}"] = em_seq(tup[ii])
            m[f"sc.s.{c}"] = em_seq(tup[ispy])
        for v in range(6):
            m[f"end.v{v}"] = em_seq(VIBE_END_EMOJIS[v][ivb])
            m[f"beat.v{v}"] = em_seq(VIBE_BEAT_EMOJIS[v][ivb])
    return _lookup(2, [otl.buildMultipleSubstSubtable(m)])

lookups[6]  = make_expand("off")
lookups[7]  = make_expand("mild")
lookups[8]  = make_expand("spicy")
lookups[9]  = make_expand("unhinged")
lookups[10] = make_expand("cheeky")

gsub = newTable("GSUB"); gsub.table = ot.GSUB(); gsub.table.Version = 0x00010000
ll = ot.LookupList(); ll.Lookup = lookups; ll.LookupCount = len(lookups); gsub.table.LookupList = ll
def mkf(tag, idxs):
    fr = ot.FeatureRecord(); fr.FeatureTag = tag; fr.Feature = ot.Feature(); fr.Feature.FeatureParams = None
    fr.Feature.LookupListIndex = list(idxs); fr.Feature.LookupCount = len(idxs); return fr
CORE = [0, 1, 2, 3, 4, 5]
feats = [mkf("calt", CORE + [10]), mkf("ss01", CORE + [7]), mkf("ss02", CORE + [8]), mkf("ss03", CORE + [9]), mkf("ss04", [6])]
fl = ot.FeatureList(); fl.FeatureRecord = feats; fl.FeatureCount = len(feats); gsub.table.FeatureList = fl
sl = ot.ScriptList(); sl.ScriptRecord = []
for stag in ("DFLT", "latn"):
    sr = ot.ScriptRecord(); sr.ScriptTag = stag; sr.Script = ot.Script(); sr.Script.DefaultLangSys = ot.LangSys()
    sr.Script.DefaultLangSys.LookupOrder = None; sr.Script.DefaultLangSys.ReqFeatureIndex = 0xFFFF
    sr.Script.DefaultLangSys.FeatureIndex = list(range(len(feats))); sr.Script.DefaultLangSys.FeatureCount = len(feats)
    sr.Script.LangSysRecord = []; sr.Script.LangSysCount = 0; sl.ScriptRecord.append(sr)
sl.ScriptCount = len(sl.ScriptRecord); gsub.table.ScriptList = sl
font["GSUB"] = gsub

family_name = "Emojipasta Neural Sans"
ps_name = "EmojipastaNeuralSans-Regular"
for rec in font["name"].names:
    if rec.nameID in (1, 16): rec.string = family_name.encode(rec.getEncoding())
    elif rec.nameID == 4: rec.string = f"{family_name} Regular".encode(rec.getEncoding())
    elif rec.nameID == 6: rec.string = ps_name.encode(rec.getEncoding())
    elif rec.nameID == 3: rec.string = f"2.000;NEURAL;{ps_name}".encode(rec.getEncoding())

ttf_path = f"{DIST_DIR}/EmojipastaNeuralSans.ttf"
woff2_path = f"{DIST_DIR}/EmojipastaNeuralSans.woff2"
font.flavor = None; font.save(ttf_path)
font.flavor = "woff2"; font.save(woff2_path)
print(f"Compiled polished Neural Inter -> TTF={os.path.getsize(ttf_path)/1024:.0f} KB, WOFF2={os.path.getsize(woff2_path)/1024:.0f} KB, glyphs={len(order)}, lookups={len(lookups)}", flush=True)

# Full parity test on ALL 1,077 corpus sentences (including EOL without trailing punctuation!)
blob = hb.Blob.from_file_path(ttf_path); hb_font = hb.Font(hb.Face(blob))
W2I = {w: i for i, w in enumerate(vocab)}
raw_sents = []
for b in sorted(glob.glob(f"{WORK_V2}/data/batch_*.json")): raw_sents.extend(json.load(open(b)))
ok_cnt = 0; tot_cnt = 0
t_shape0 = time.time()
for r in raw_sents:
    s_clean = re.sub(r"[.!?]+", " ", r["t"]).strip() + "."
    ws = re.findall(r"[a-z]+", s_clean.lower())
    if not ws: continue
    sA, sB = chA["init"], chB["init"]
    for w in ws:
        wid = W2I.get(w, -1)
        cA, cB = w_codes[wid] if wid >= 0 else (CA, CB)
        sA = chA["table"][sA][cA]; sB = chB["table"][sB][cB]
    buf = hb.Buffer(); buf.add_str(s_clean); buf.guess_segment_properties()
    hb.shape(hb_font, buf, {"calt": True})
    gs = [hb_font.glyph_to_string(i.codepoint) for i in buf.glyph_infos]
    hAs = [g for g in gs if g.startswith("hA.")]
    hBs = [g for g in gs if g.startswith("hB.")]
    if hAs and hBs and hAs[-1] == f"hA.{sA:02d}" and hBs[-1] == f"hB.{sB:02d}":
        ok_cnt += 1
    tot_cnt += 1
dt = time.time() - t_shape0
print(f"HARFBUZZ FULL CORPUS PARITY: {ok_cnt}/{tot_cnt} ({ok_cnt/tot_cnt:.1%}) at {tot_cnt/dt:.0f} sentences/sec ({dt/tot_cnt*1000:.2f} ms/sentence)", flush=True)

# Also test EOL (no trailing period!) works live as you type
for probe in ["staying up late with you is getting hard", "our sprint backlog is getting hard"]:
    buf = hb.Buffer(); buf.add_str(probe); buf.guess_segment_properties()
    hb.shape(hb_font, buf, {"calt": True, "ss02": True})
    gs = [hb_font.glyph_to_string(i.codepoint) for i in buf.glyph_infos]
    ems = [g[3:] for g in gs if g.startswith("em.") and g not in ("em.sp", "em.gap")]
    print(f"EOL live test: {probe!r} -> {ems}")