import array as _arr
import glob, json, os, re, sys, time
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables import otTables as ot
from fontTools.ttLib.tables.sbixStrike import Strike
from fontTools.ttLib.tables.sbixGlyph import Glyph as SbixGlyph
from fontTools.ttLib.tables._g_l_y_f import Glyph as _GlyfGlyph, GlyphCoordinates as _GlyphCoords
from fontTools.ttLib.tables import ttProgram as _ttProgram
from fontTools.otlLib import builder as otl
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.subset import Subsetter, Options
import uharfbuzz as hb

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))

BANNED_SEXUAL_EMOJIS = frozenset({
    "sweat_drops", "biting_lip", "lips", "kiss_heart", "kiss_mark",
    "eggplant", "peach", "drool", "hot", "tongue", "tongue_wink",
    "bed", "chains", "devil_smile", "devil_imp", "smirk", "wink",
    "weary", "woozy", "bikini", "underwear", "lotion", "cherries",
    "banana", "tongue_squint",
})

IGNORE_BASE = 0x0002
SUBTABLE_BUDGET = 48000

def _lookup(lookup_type, subtables, flag=0, extension=False):
    lk = ot.Lookup()
    lk.LookupFlag = flag
    if extension:
        wrapped = []
        for st in subtables:
            ext = ot.ExtensionSubst()
            ext.Format = 1
            ext.ExtensionLookupType = lookup_type
            ext.ExtSubTable = st
            wrapped.append(ext)
        lk.LookupType = 7
        lk.SubTable = wrapped
    else:
        lk.LookupType = lookup_type
        lk.SubTable = subtables
    lk.SubTableCount = len(lk.SubTable)
    return lk

def _classdef(m):
    cd = ot.ClassDef()
    cd.classDefs = dict(m)
    return cd

def _record(si, li):
    rec = ot.SubstLookupRecord()
    rec.SequenceIndex = si
    rec.LookupListIndex = li
    return rec

def _class_rule(bt, inp, recs, la=()):
    r = ot.ChainSubClassRule()
    r.Backtrack = list(bt)
    r.Input = list(inp)
    r.LookAhead = list(la)
    r.SubstLookupRecord = list(recs)
    r.BacktrackGlyphCount = len(r.Backtrack)
    r.InputGlyphCount = len(r.Input) + 1
    r.LookAheadGlyphCount = len(r.LookAhead)
    r.SubstCount = len(r.SubstLookupRecord)
    return r

def _rule_bytes(r):
    return 10 + 2 * (len(r.Backtrack) + len(r.Input) + len(r.LookAhead)) + 4 * len(r.SubstLookupRecord) + 2

def _class_subtable(gmap, firsts, bt_cd, in_cd, la_cd, sets, n_in):
    st = ot.ChainContextSubst()
    st.Format = 2
    st.Coverage = otl.buildCoverage(set(firsts), gmap)
    st.BacktrackClassDef = _classdef(bt_cd)
    st.InputClassDef = _classdef(in_cd)
    st.LookAheadClassDef = _classdef(la_cd)
    st.ChainSubClassSet = []
    for cls in range(n_in):
        rs = sets.get(cls)
        if not rs:
            st.ChainSubClassSet.append(None)
        else:
            s = ot.ChainSubClassSet()
            s.ChainSubClassRule = rs
            s.ChainSubClassRuleCount = len(rs)
            st.ChainSubClassSet.append(s)
    st.ChainSubClassSetCount = len(st.ChainSubClassSet)
    return st

def _coverage_rule(gmap, bt, inp, la, recs):
    st = ot.ChainContextSubst()
    st.Format = 3
    st.BacktrackCoverage = [otl.buildCoverage(set(g), gmap) for g in bt]
    st.InputCoverage = [otl.buildCoverage(set(g), gmap) for g in inp]
    st.LookAheadCoverage = [otl.buildCoverage(set(g), gmap) for g in la]
    st.SubstLookupRecord = list(recs)
    st.BacktrackGlyphCount = len(st.BacktrackCoverage)
    st.InputGlyphCount = len(st.InputCoverage)
    st.LookAheadGlyphCount = len(st.LookAheadCoverage)
    st.SubstCount = len(st.SubstLookupRecord)
    return st

def _make_sbix_bbox_glyph(xmin, ymin, xmax, ymax):
    # Exact Apple Color Emoji pattern: 2 degenerate 1-point contours marking the bbox.
    # Invisible in outline rasterizers, required by macOS Chrome (Skia/CoreText) & Safari/iOS
    # so sbix bitmaps are never clipped to 0x0.
    g = _GlyfGlyph()
    g.numberOfContours = 2
    g.coordinates = _GlyphCoords([(xmin, ymin), (xmax, ymax)])
    g.flags = _arr.array("B", [1, 1])
    g.endPtsOfContours = [0, 1]
    g.program = _ttProgram.Program()
    g.program.fromBytecode(b"")
    g.recalcBounds(None)
    return g

def _get_palettes(spec):
    n_vibes = int(spec.get("n_vibes", 8))
    spicy_start = int(spec.get("spicy_vibe_start", 6))
    auto = spec["automaton"]
    rv = auto["readout_vibe"]
    SA, SB = len(rv), len(rv[0])

    if "readout_end" in auto and "end_palettes" in spec:
        readout_end = auto["readout_end"]
        end_palettes = spec["end_palettes"]
        end_vibe_of = spec.get("end_palette_vibe")
        if end_vibe_of is None:
            # Infer vibe for each end palette from readout_vibe
            end_vibe_of = [0] * len(end_palettes)
            for i in range(SA):
                for j in range(SB):
                    end_vibe_of[readout_end[i][j]] = rv[i][j]
    else:
        vend_raw = spec["vibe_end_emojis"]
        end_palettes = [vend_raw[str(v)] if str(v) in vend_raw else vend_raw[v] for v in range(n_vibes)]
        readout_end = rv
        end_vibe_of = list(range(n_vibes))

    if "readout_beat" in auto and "beat_palettes" in spec:
        readout_beat = auto["readout_beat"]
        beat_palettes = spec["beat_palettes"]
        beat_vibe_of = spec.get("beat_palette_vibe")
        if beat_vibe_of is None:
            beat_vibe_of = [0] * len(beat_palettes)
            for i in range(SA):
                for j in range(SB):
                    beat_vibe_of[readout_beat[i][j]] = rv[i][j]
    else:
        vbeat_raw = spec["vibe_beat_emojis"]
        beat_palettes = [vbeat_raw[str(v)] if str(v) in vbeat_raw else vbeat_raw[v] for v in range(n_vibes)]
        readout_beat = rv
        beat_vibe_of = list(range(n_vibes))

    return readout_end, end_palettes, end_vibe_of, readout_beat, beat_palettes, beat_vibe_of, n_vibes, spicy_start

def validate_spec_bans(spec):
    c2e = spec["concept_to_emojis"]
    readout_end, end_palettes, end_vibe_of, readout_beat, beat_palettes, beat_vibe_of, n_vibes, spicy_start = _get_palettes(spec)
    rv = spec["automaton"]["readout_vibe"]
    SA, SB = len(rv), len(rv[0])

    for c, d in c2e.items():
        for tier in ("mild", "medium", "spicy_ns", "spicy_lite_ns"):
            if tier not in d:
                continue
            bad = [e for e in d[tier] if e in BANNED_SEXUAL_EMOJIS]
            assert not bad, f"STRUCTURAL BAN VIOLATION: {bad} in concept {c} tier {tier}"

    # Verify every cell maps to a palette whose vibe agrees with spicy boundary
    for i in range(SA):
        for j in range(SB):
            v = rv[i][j]
            pe = readout_end[i][j]
            pb = readout_beat[i][j]
            if v < spicy_start:
                for idx in (0, 1, 2, 3):
                    bad_e = [e for e in end_palettes[pe][idx] if e in BANNED_SEXUAL_EMOJIS]
                    assert not bad_e, f"STRUCTURAL BAN VIOLATION: {bad_e} in non-spicy end_palette[{pe}][{idx}] at cell ({i},{j}) v={v}"
                    bad_b = [e for e in beat_palettes[pb][idx] if e in BANNED_SEXUAL_EMOJIS]
                    assert not bad_b, f"STRUCTURAL BAN VIOLATION: {bad_b} in non-spicy beat_palette[{pb}][{idx}] at cell ({i},{j}) v={v}"

    for p_idx, tup in enumerate(end_palettes):
        for idx, name in ((0, "mild"), (1, "medium")):
            bad = [e for e in tup[idx] if e in BANNED_SEXUAL_EMOJIS]
            assert not bad, f"STRUCTURAL BAN VIOLATION: {bad} in end_palettes[{p_idx}] {name}"
        if end_vibe_of[p_idx] < spicy_start:
            for idx in (2, 3):
                bad = [e for e in tup[idx] if e in BANNED_SEXUAL_EMOJIS]
                assert not bad, f"STRUCTURAL BAN VIOLATION: {bad} in non-spicy end_palettes[{p_idx}][{idx}]"

    for p_idx, btup in enumerate(beat_palettes):
        for idx, name in ((0, "mild"), (1, "medium")):
            bad = [e for e in btup[idx] if e in BANNED_SEXUAL_EMOJIS]
            assert not bad, f"STRUCTURAL BAN VIOLATION: {bad} in beat_palettes[{p_idx}] {name}"
        if beat_vibe_of[p_idx] < spicy_start:
            for idx in (2, 3):
                bad = [e for e in btup[idx] if e in BANNED_SEXUAL_EMOJIS]
                assert not bad, f"STRUCTURAL BAN VIOLATION: {bad} in non-spicy beat_palettes[{p_idx}][{idx}]"

    # Also validate short-reply override palette if present
    if "short_end_palette" in spec:
        st = spec["short_end_palette"]
        for idx in (0, 1, 2, 3):
            bad = [e for e in st[idx] if e in BANNED_SEXUAL_EMOJIS]
            assert not bad, f"STRUCTURAL BAN VIOLATION: {bad} in short_end_palette[{idx}]"

def compile_font(spec_path, base_inter_path, emoji_dir, out_dir, verify_sentences=None):
    t0 = time.time()
    spec = json.load(open(spec_path))
    validate_spec_bans(spec)

    vocab = spec["vocab"]
    auto = spec["automaton"]
    lex = spec["lexicon"]
    c2e = spec["concept_to_emojis"]
    drama_vibes = set(spec.get("drama_vibes", [2, 3, 4]))
    glue_words = set(spec.get("glue_words", []))
    cooldown_on_medium = bool(spec.get("cooldown_on_medium", False))

    readout_end, end_palettes, end_vibe_of, readout_beat, beat_palettes, beat_vibe_of, n_vibes, spicy_start = _get_palettes(spec)
    n_end_pal = len(end_palettes)
    n_beat_pal = len(beat_palettes)
    default_end_idx = int(spec.get("default_end_idx", 0))
    default_beat_idx = int(spec.get("default_beat_idx", 0))

    w_codes = auto["w_codes"]
    chA, chB = auto["chains"][0], auto["chains"][1]
    rv = auto["readout_vibe"]

    CONCEPTS = list(c2e.keys())
    valid_c = set(CONCEPTS)

    tuple_to_id, id_to_tuple, word_slot = {}, [], {}
    for w in vocab:
        if w not in lex:
            continue
        entry = lex[w]
        if isinstance(entry, dict):
            c_base = entry.get("c_base", "NONE")
            c_drama = entry.get("c_drama", c_base)
            c_spicy = entry.get("c_spicy", c_base)
            min_tier = int(entry.get("min_tier", 1))
        else:
            c_base = entry[0] if len(entry) > 0 else "NONE"
            c_spicy = entry[1] if len(entry) > 1 else c_base
            c_drama = c_base
            min_tier = 0
        if c_base not in valid_c: c_base = "NONE"
        if c_drama not in valid_c: c_drama = c_base
        if c_spicy not in valid_c: c_spicy = c_base
        if c_base == "NONE" and c_drama == "NONE" and c_spicy == "NONE":
            continue
        key = (c_base, c_drama, c_spicy, min_tier)
        if key not in tuple_to_id:
            tuple_to_id[key] = len(id_to_tuple)
            id_to_tuple.append(key)
        word_slot[w] = tuple_to_id[key]

    used_set = set()
    for d in c2e.values():
        for lst in d.values():
            used_set.update(lst)
    for tup in end_palettes + beat_palettes:
        for lst in tup:
            used_set.update(lst)
    if "short_end_palette" in spec:
        for lst in spec["short_end_palette"]:
            used_set.update(lst)
    USED_EMOJIS = sorted(used_set)
    for e in USED_EMOJIS:
        assert os.path.exists(f"{emoji_dir}/{e}.png"), f"Missing emoji PNG: {emoji_dir}/{e}.png"

    font = TTFont(base_inter_path)
    keep_u = list(range(0x0020, 0x007F)) + [
        0x00A0, 0x00A9, 0x00AE, 0x00B0, 0x00B7,
        0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x2192,
    ]
    opts = Options()
    opts.layout_features = ["kern"]
    opts.hinting = False
    opts.name_IDs = ["*"]
    opts.glyph_names = True
    sub = Subsetter(options=opts)
    sub.populate(unicodes=keep_u)
    sub.subset(font)

    cmap = font.getBestCmap()
    ch_g = {chr(cp): cmap[cp] for cp in range(0x20, 0x7F) if cp in cmap}
    letter_glyphs = [ch_g[c] for c in "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"]
    digit_glyphs = [ch_g[c] for c in "0123456789"]
    alnum_glyphs = letter_glyphs + digit_glyphs
    token_join_glyphs = [ch_g[c] for c in "-_/@#$%&+*=~\\"]
    no_pre_emoji_punct = [ch_g[c] for c in '.!?,;:)"\x27']
    for cp in (0x2019, 0x201D):
        if cp in cmap:
            no_pre_emoji_punct.append(cmap[cp])
    suppress_word_emoji_la = sorted(set(no_pre_emoji_punct + token_join_glyphs + digit_glyphs))

    upem = font["head"].unitsPerEm
    CA, SA = chA["n_classes"], chA["n_states"]
    CB, SB = chB["n_classes"], chB["n_states"]

    wA_g = [f"wA.{c:02d}" for c in range(CA)]
    wB_g = [f"wB.{c:02d}" for c in range(CB)]
    wA_oov, wB_oov = "wA.oov", "wB.oov"
    hA_g = [f"hA.{s:02d}" for s in range(SA)]
    hB_g = [f"hB.{s:02d}" for s in range(SB)]
    hA_blank, hB_blank = "hA.blank", "hB.blank"
    slot_none, slot_glue = "sl.none", "sl.glue"
    slot_tuples = [f"sl.p{i:03d}" for i in range(len(id_to_tuple))]

    sc_glyphs = []
    for t in (0, 1, 2):
        for mode in ("i", "s"):
            for c in CONCEPTS:
                sc_glyphs.append(f"sc.t{t}.{mode}.{c}")

    end_trig = "end.trig"
    end_v = [f"end.p{k:02d}" for k in range(n_end_pal)]
    beat_trig = "beat.trig"
    beat_v = [f"beat.p{k:02d}" for k in range(n_beat_pal)]
    m_null = "m.null"
    em_sp, em_gap = "em.sp", "em.gap"
    em_glyphs = [f"em.{e}" for e in USED_EMOJIS]

    orig_order = list(font.getGlyphOrder())
    carrier_glyphs = (
        [wA_oov] + wA_g + [wB_oov] + wB_g + [hA_blank] + hA_g + [hB_blank] + hB_g
        + [slot_none, slot_glue] + slot_tuples + sc_glyphs
        + [end_trig] + end_v + [beat_trig] + beat_v + [m_null]
    )
    order = orig_order + carrier_glyphs + [em_sp, em_gap] + em_glyphs
    font.setGlyphOrder(order)
    glyph_map = {g: i for i, g in enumerate(order)}

    empty_g = TTGlyphPen(None).glyph()
    for g in carrier_glyphs:
        font["glyf"][g] = empty_g
        font["hmtx"][g] = (0, 0)
    font["glyf"][em_sp] = empty_g
    font["hmtx"][em_sp] = (int(upem * 0.22), 0)
    font["glyf"][em_gap] = empty_g
    font["hmtx"][em_gap] = (int(upem * 0.05), 0)

    em_adv = int(upem * 1.12)
    em_lsb = int(upem * 0.04)
    em_ymin = -int(upem * 0.175)
    em_ymax = em_ymin + upem
    for g in em_glyphs:
        font["glyf"][g] = _make_sbix_bbox_glyph(em_lsb, em_ymin, em_lsb + upem, em_ymax)
        font["hmtx"][g] = (em_adv, em_lsb)

    sbix = newTable("sbix")
    sbix.version = 1
    sbix.flags = 1
    strike = Strike()
    strike.ppem = 80
    strike.resolution = 72
    em_png = {f"em.{e}": open(f"{emoji_dir}/{e}.png", "rb").read() for e in USED_EMOJIS}
    for g in order:
        sg = SbixGlyph()
        sg.glyphName = g
        if g in em_png:
            sg.graphicType = "png "
            sg.originOffsetX = 0
            sg.originOffsetY = 0
            sg.imageData = em_png[g]
        else:
            sg.graphicType = None
            sg.originOffsetX = 0
            sg.originOffsetY = 0
            sg.imageData = b""
        strike.glyphs[g] = sg
    sbix.strikes[80] = strike
    font["sbix"] = sbix

    gdef_cls = {g: 1 for g in orig_order + [em_sp, em_gap] + em_glyphs}
    for g in carrier_glyphs:
        gdef_cls[g] = 2
    gdef = newTable("GDEF")
    gdef.table = ot.GDEF()
    gdef.table.Version = 0x00010000
    gdef.table.GlyphClassDef = _classdef(gdef_cls)
    gdef.table.AttachList = gdef.table.LigCaretList = gdef.table.MarkAttachClassDef = None
    font["GDEF"] = gdef

    lookups = [None] * 13
    def add_aux(lk):
        lookups.append(lk)
        return len(lookups) - 1

    carriers_5 = [wA_oov, wB_oov, hA_blank, hB_blank, slot_none]
    aux_insert_word = add_aux(_lookup(2, [otl.buildMultipleSubstSubtable({g: [g] + carriers_5 for g in letter_glyphs})]))
    aux_insert_end = add_aux(_lookup(2, [otl.buildMultipleSubstSubtable({ch_g[c]: [ch_g[c], end_trig] for c in ".!?"})]))
    aux_insert_beat = add_aux(_lookup(2, [otl.buildMultipleSubstSubtable({ch_g[","]: [ch_g[","], beat_trig]})]))
    aux_set_wA = [add_aux(_lookup(1, [otl.buildSingleSubstSubtable({wA_oov: g})])) for g in wA_g]
    aux_set_wB = [add_aux(_lookup(1, [otl.buildSingleSubstSubtable({wB_oov: g})])) for g in wB_g]
    aux_set_slot = [add_aux(_lookup(1, [otl.buildSingleSubstSubtable({slot_none: g})])) for g in slot_tuples]
    aux_set_glue = add_aux(_lookup(1, [otl.buildSingleSubstSubtable({slot_none: slot_glue})]))
    aux_set_hA = [add_aux(_lookup(1, [otl.buildSingleSubstSubtable({hA_blank: g})])) for g in hA_g]
    aux_set_hB = [add_aux(_lookup(1, [otl.buildSingleSubstSubtable({hB_blank: g})])) for g in hB_g]
    aux_set_end = [add_aux(_lookup(1, [otl.buildSingleSubstSubtable({end_trig: g})])) for g in end_v]
    aux_set_beat = [add_aux(_lookup(1, [otl.buildSingleSubstSubtable({beat_trig: g})])) for g in beat_v]
    aux_glue_to_beat = [add_aux(_lookup(1, [otl.buildSingleSubstSubtable({slot_glue: g})])) for g in beat_v]

    mute_slot_map = {g: slot_none for g in slot_tuples + [slot_glue]}
    aux_mute_slot = add_aux(_lookup(1, [otl.buildSingleSubstSubtable(mute_slot_map)]))

    sl_base_map, sl_drama_map, sl_spicy_map = {}, {}, {}
    for i, (cb, cd, cs, mt) in enumerate(id_to_tuple):
        sg = f"sl.p{i:03d}"
        sl_base_map[sg]  = m_null if cb == "NONE" else f"sc.t{mt}.i.{cb}"
        sl_drama_map[sg] = m_null if cd == "NONE" else f"sc.t{mt}.i.{cd}"
        sl_spicy_map[sg] = m_null if cs == "NONE" else f"sc.t{mt}.s.{cs}"
    aux_sl_to_base  = add_aux(_lookup(1, [otl.buildSingleSubstSubtable(sl_base_map)]))
    aux_sl_to_drama = add_aux(_lookup(1, [otl.buildSingleSubstSubtable(sl_drama_map)]))
    aux_sl_to_spicy = add_aux(_lookup(1, [otl.buildSingleSubstSubtable(sl_spicy_map)]))
    aux_mute_sc = add_aux(_lookup(1, [otl.buildSingleSubstSubtable({g: m_null for g in sc_glyphs})]))

    punct_end = [ch_g["."], ch_g["!"], ch_g["?"]]
    dot_g = [ch_g["."]]
    non_break_after_dot = sorted(set(alnum_glyphs + [ch_g[c] for c in "/-_\x27\""]))
    l0_subs = [
        _coverage_rule(glyph_map, [], [letter_glyphs], [letter_glyphs], []),
        _coverage_rule(glyph_map, [], [letter_glyphs], [], [_record(0, aux_insert_word)]),
        _coverage_rule(glyph_map, [], [punct_end], [punct_end], []),
        _coverage_rule(glyph_map, [], [dot_g], [non_break_after_dot], []),
        _coverage_rule(glyph_map, [], [dot_g], [[ch_g[" "]], [ch_g[c] for c in "abcdefghijklmnopqrstuvwxyz"]], []),
        _coverage_rule(glyph_map, [], [punct_end], [], [_record(0, aux_insert_end)]),
    ]
    lookups[0] = _lookup(6, l0_subs)

    in_cd, sym_cls = {}, {}
    for i in range(26):
        lo, up = ch_g[chr(97 + i)], ch_g[chr(65 + i)]
        in_cd[lo] = in_cd[up] = i + 1
        sym_cls[chr(97 + i)] = i + 1
    in_cd[wA_oov] = 27
    in_cd[wB_oov] = 28
    in_cd[hA_blank] = 29
    in_cd[hB_blank] = 30
    in_cd[slot_none] = 31

    l1_ignore_bt = set(letter_glyphs + digit_glyphs + [ch_g[c] for c in "./_@'"])
    if 0x2019 in cmap:
        l1_ignore_bt.add(cmap[0x2019])
    bt_cd = {g: 1 for g in l1_ignore_bt}
    tok_subs = [
        _class_subtable(
            glyph_map, letter_glyphs, bt_cd, in_cd, {},
            {cls: [_class_rule([1], [], [])] for cls in range(1, 27)}, 32
        )
    ]

    by_first = {}
    w_tail = [27, 28, 29, 30, 31]
    for idx, w in enumerate(vocab):
        cA, cB = w_codes[idx]
        L = len(w)
        recs = [_record(L, aux_set_wA[cA]), _record(L + 1, aux_set_wB[cB])]
        if w in word_slot:
            recs.append(_record(L + 4, aux_set_slot[word_slot[w]]))
        elif w in glue_words:
            recs.append(_record(L + 4, aux_set_glue))
        by_first.setdefault(sym_cls[w[0]], []).append(
            _class_rule([], [sym_cls[ch] for ch in w[1:]] + w_tail, recs)
        )

    cur, cur_b = {}, 0
    def flush_tok():
        nonlocal cur, cur_b
        if cur:
            firsts = [g for g in letter_glyphs if in_cd[g] in cur]
            tok_subs.append(_class_subtable(glyph_map, firsts, {}, in_cd, {}, cur, 32))
        cur, cur_b = {}, 0

    for cls in sorted(by_first):
        for rule in by_first[cls]:
            rb = _rule_bytes(rule)
            if cur_b + rb > SUBTABLE_BUDGET:
                flush_tok()
            cur.setdefault(cls, []).append(rule)
            cur_b += rb
    flush_tok()
    lookups[1] = _lookup(6, tok_subs, extension=True)

    def build_chain(src_glyphs, blank_g, state_glyphs, aux_set_st, table, init_s, mid, gap):
        n_src, S = len(src_glyphs), len(state_glyphs)
        in_c = {g: c + 1 for c, g in enumerate(src_glyphs)}
        in_c[blank_g] = n_src + 1
        bt_c = {g: s + 1 for s, g in enumerate(state_glyphs)}
        subs, cur_m, cur_mb, cur_src = [], {}, 0, []
        for c in range(n_src):
            rules = [
                _class_rule([0] * gap + [s + 1], [0] * mid + [n_src + 1], [_record(mid + 1, aux_set_st[table[s][c]])])
                for s in range(S)
            ]
            rules.append(_class_rule([], [0] * mid + [n_src + 1], [_record(mid + 1, aux_set_st[table[init_s][c]])]))
            rb = sum(_rule_bytes(r) for r in rules) + 2
            if cur_m and cur_mb + rb > SUBTABLE_BUDGET:
                subs.append(_class_subtable(glyph_map, [src_glyphs[i] for i in cur_src], bt_c, in_c, {}, cur_m, n_src + 2))
                cur_m, cur_mb, cur_src = {}, 0, []
            cur_m[c + 1] = rules
            cur_src.append(c)
            cur_mb += rb
        if cur_m:
            subs.append(_class_subtable(glyph_map, [src_glyphs[i] for i in cur_src], bt_c, in_c, {}, cur_m, n_src + 2))
        return _lookup(6, subs, flag=IGNORE_BASE, extension=True)

    lookups[2] = build_chain(wA_g + [wA_oov], hA_blank, hA_g, aux_set_hA, chA["table"], chA["init"], mid=1, gap=2)
    lookups[3] = build_chain(wB_g + [wB_oov], hB_blank, hB_g, aux_set_hB, chB["table"], chB["init"], mid=1, gap=2)

    active_slots = slot_tuples + [slot_glue]
    l4_subs = [
        _coverage_rule(glyph_map, [], [active_slots], [suppress_word_emoji_la], [_record(0, aux_mute_slot)]),
        _coverage_rule(glyph_map, [], [[ch_g[","]]], [[ch_g[" "]]], [_record(0, aux_insert_beat)]),
    ]
    lookups[4] = _lookup(6, l4_subs, extension=True)

    # Joint cell signature: (vibe_mode, end_palette_idx, beat_palette_idx)
    # Row/col deduplication merges identical rows/cols while preserving exact cell -> (vibe, end_pal, beat_pal)!
    def cell_sig(i, j):
        return (rv[i][j], readout_end[i][j], readout_beat[i][j])

    row_key, col_key = {}, {}
    row_cls = [row_key.setdefault(tuple(cell_sig(i, j) for j in range(SB)), len(row_key)) for i in range(SA)]
    col_cls = [col_key.setdefault(tuple(cell_sig(i, j) for i in range(SA)), len(col_key)) for j in range(SB)]
    rep_r = {c: i for i, c in reversed(list(enumerate(row_cls)))}
    rep_c = {c: j for j, c in reversed(list(enumerate(col_cls)))}
    n_rc, n_cc = len(row_key), len(col_key)
    cells = {(rc, cc): cell_sig(rep_r[rc], rep_c[cc]) for rc in range(n_rc) for cc in range(n_cc)}
    bt_ro = {hB_g[j]: col_cls[j] + 1 for j in range(SB)}
    bt_ro.update({hA_g[i]: n_cc + 1 + row_cls[i] for i in range(SA)})

    in_sl = {g: 1 for g in slot_tuples}
    in_sl[slot_glue] = 2
    sl_rules = []
    for (rc, cc), (v, _ep, _bp) in sorted(cells.items()):
        if v >= spicy_start:
            sl_rules.append(_class_rule([cc + 1, n_cc + 1 + rc], [], [_record(0, aux_sl_to_spicy)]))
        elif v in drama_vibes:
            sl_rules.append(_class_rule([cc + 1, n_cc + 1 + rc], [], [_record(0, aux_sl_to_drama)]))
    sl_rules.append(_class_rule([], [], [_record(0, aux_sl_to_base)]))

    glue_rules = [
        _class_rule([cc + 1, n_cc + 1 + rc], [], [_record(0, aux_glue_to_beat[bp])])
        for (rc, cc), (_v, _ep, bp) in sorted(cells.items())
    ]
    glue_rules.append(_class_rule([], [], [_record(0, aux_glue_to_beat[default_beat_idx])]))
    sub_5a = _class_subtable(glyph_map, slot_tuples + [slot_glue], bt_ro, in_sl, {}, {1: sl_rules, 2: glue_rules}, 3)

    in_eb = {end_trig: 1, beat_trig: 2}
    end_rules = [
        _class_rule([0, cc + 1, n_cc + 1 + rc], [], [_record(0, aux_set_end[ep])])
        for (rc, cc), (_v, ep, _bp) in sorted(cells.items())
    ]
    end_rules.append(_class_rule([], [], [_record(0, aux_set_end[default_end_idx])]))
    beat_rules = [
        _class_rule([0, cc + 1, n_cc + 1 + rc], [], [_record(0, aux_set_beat[bp])])
        for (rc, cc), (_v, _ep, bp) in sorted(cells.items())
    ]
    beat_rules.append(_class_rule([], [], [_record(0, aux_set_beat[default_beat_idx])]))
    sub_5b = _class_subtable(glyph_map, [end_trig, beat_trig], bt_ro, in_eb, {}, {1: end_rules, 2: beat_rules}, 3)
    lookups[5] = _lookup(6, [sub_5a, sub_5b], flag=IGNORE_BASE, extension=True)

    # Lookup 6: 1-word cooldown (ONLY enabled on Mild ss01, and optionally Medium calt; NEVER on Spicy ss02/ss03!)
    bt_cd6, in_cd6 = {}, {}
    for g in sc_glyphs:
        if g.startswith("sc.t0."):
            bt_cd6[g] = 1; in_cd6[g] = 1
        elif g.startswith("sc.t1."):
            bt_cd6[g] = 2; in_cd6[g] = 2
        else:
            bt_cd6[g] = 3; in_cd6[g] = 3
    l6_sets = {
        1: [_class_rule([0, 0, 0, 0, 1], [], [_record(0, aux_mute_sc)])],
        2: [_class_rule([0, 0, 0, 0, 1], [], [_record(0, aux_mute_sc)]), _class_rule([0, 0, 0, 0, 2], [], [_record(0, aux_mute_sc)])],
        3: [_class_rule([0, 0, 0, 0, 1], [], [_record(0, aux_mute_sc)]), _class_rule([0, 0, 0, 0, 2], [], [_record(0, aux_mute_sc)]), _class_rule([0, 0, 0, 0, 3], [], [_record(0, aux_mute_sc)])],
    }
    lookups[6] = _lookup(6, [_class_subtable(glyph_map, sc_glyphs, bt_cd6, in_cd6, {}, l6_sets, 4)], flag=IGNORE_BASE, extension=True)

    def em_seq(lst):
        if not lst:
            return [m_null]
        out = [em_sp]
        for i, e in enumerate(lst):
            if i > 0:
                out.append(em_gap)
            out.append(f"em.{e}")
        return out

    def make_expand(mode):
        m = {}
        if mode == "off":
            for g in sc_glyphs: m[g] = [m_null]
            for k in range(n_end_pal): m[f"end.p{k:02d}"] = [m_null]
            for k in range(n_beat_pal): m[f"beat.p{k:02d}"] = [m_null]
        elif mode == "mild":
            for c in CONCEPTS:
                seq = em_seq(c2e[c]["mild"])
                m[f"sc.t0.i.{c}"] = seq
                m[f"sc.t0.s.{c}"] = seq
                m[f"sc.t1.i.{c}"] = [m_null]
                m[f"sc.t1.s.{c}"] = [m_null]
                m[f"sc.t2.i.{c}"] = [m_null]
                m[f"sc.t2.s.{c}"] = [m_null]
            for k in range(n_end_pal): m[f"end.p{k:02d}"] = em_seq(end_palettes[k][0])
            for k in range(n_beat_pal): m[f"beat.p{k:02d}"] = em_seq(beat_palettes[k][0])
        elif mode == "medium":
            for c in CONCEPTS:
                seq = em_seq(c2e[c]["medium"])
                m[f"sc.t0.i.{c}"] = seq
                m[f"sc.t0.s.{c}"] = seq
                m[f"sc.t1.i.{c}"] = seq
                m[f"sc.t1.s.{c}"] = seq
                m[f"sc.t2.i.{c}"] = [m_null]
                m[f"sc.t2.s.{c}"] = [m_null]
            for k in range(n_end_pal): m[f"end.p{k:02d}"] = em_seq(end_palettes[k][1])
            for k in range(n_beat_pal): m[f"beat.p{k:02d}"] = em_seq(beat_palettes[k][1])
        elif mode == "spicy_ss02":
            for c in CONCEPTS:
                ns_list = c2e[c].get("spicy_lite_ns", c2e[c]["spicy_ns"][:2])
                sp_list = c2e[c].get("spicy_lite_sp", c2e[c]["spicy_sp"][:2])
                seq_i = em_seq(ns_list)
                seq_s = em_seq(sp_list)
                for t in (0, 1, 2):
                    m[f"sc.t{t}.i.{c}"] = seq_i
                    m[f"sc.t{t}.s.{c}"] = seq_s
            for k in range(n_end_pal): m[f"end.p{k:02d}"] = em_seq(end_palettes[k][2])
            for k in range(n_beat_pal): m[f"beat.p{k:02d}"] = em_seq(beat_palettes[k][2])
        elif mode == "spicy_ss03":
            for c in CONCEPTS:
                seq_i = em_seq(c2e[c]["spicy_ns"])
                seq_s = em_seq(c2e[c]["spicy_sp"])
                for t in (0, 1, 2):
                    m[f"sc.t{t}.i.{c}"] = seq_i
                    m[f"sc.t{t}.s.{c}"] = seq_s
            for k in range(n_end_pal): m[f"end.p{k:02d}"] = em_seq(end_palettes[k][3])
            for k in range(n_beat_pal): m[f"beat.p{k:02d}"] = em_seq(beat_palettes[k][3])
        return _lookup(2, [otl.buildMultipleSubstSubtable(m)])

    lookups[7]  = make_expand("off")
    lookups[8]  = make_expand("mild")
    lookups[9]  = make_expand("spicy_ss02")
    lookups[10] = make_expand("spicy_ss03")
    lookups[11] = make_expand("medium")

    aux_em_null = add_aux(_lookup(1, [otl.buildSingleSubstSubtable({g: m_null for g in em_glyphs})]))
    bt_12 = {em_gap: 1}
    in_12 = {}
    sets_12 = {}
    for idx, eg in enumerate(em_glyphs):
        cid = idx + 2
        bt_12[eg] = cid
        in_12[eg] = cid
        sets_12[cid] = [_class_rule([1, cid], [], [_record(0, aux_em_null)])]
    lookups[12] = _lookup(6, [_class_subtable(glyph_map, em_glyphs, bt_12, in_12, {}, sets_12, len(em_glyphs) + 2)], extension=True)

    gsub = newTable("GSUB")
    gsub.table = ot.GSUB()
    gsub.table.Version = 0x00010000
    ll = ot.LookupList()
    ll.Lookup = lookups
    ll.LookupCount = len(lookups)
    gsub.table.LookupList = ll

    def mkf(tag, idxs):
        fr = ot.FeatureRecord()
        fr.FeatureTag = tag
        fr.Feature = ot.Feature()
        fr.Feature.FeatureParams = None
        fr.Feature.LookupListIndex = list(idxs)
        fr.Feature.LookupCount = len(idxs)
        return fr

    # v6 CRITICAL: Lookup 6 (word cooldown) is REMOVED from CORE!
    # - ss01 (Mild): runs CORE_BASE + [6, 8, 12] (clean cooldown)
    # - calt (Medium): runs CORE_BASE + ([6] if cooldown_on_medium else []) + [11, 12]
    # - ss02 (Spicy-lite): runs CORE_BASE + [9, 12] (NO word cooldown!)
    # - ss03 (Spicy OG): runs CORE_BASE + [10, 12] (NO word cooldown!)
    # - ss04 (Off): [7] (100% clean Inter text)
    # Note: HarfBuzz applies active lookups in LookupListIndex order!
    # Since calt is default-on when ss01/ss02/ss03 is also enabled, if calt included lookup 6,
    # enabling (calt=1, ss03=1) would STILL run lookup 6!
    # Therefore, lookup 6 MUST NOT be in calt if we want (calt=1, ss03=1) to have NO cooldown!
    # And for ss01 (calt=1, ss01=1), lookup 6 IS in ss01 so Mild gets cooldown while Medium/Spicy do NOT!
    CORE_BASE = [0, 1, 2, 3, 4, 5]
    calt_lks = CORE_BASE + ([6] if cooldown_on_medium else []) + [11, 12]
    feats = [
        mkf("calt", calt_lks),
        mkf("ss01", CORE_BASE + [6, 8, 12]),
        mkf("ss02", CORE_BASE + [9, 12]),
        mkf("ss03", CORE_BASE + [10, 12]),
        mkf("ss04", [7]),
    ]
    fl = ot.FeatureList()
    fl.FeatureRecord = feats
    fl.FeatureCount = len(feats)
    gsub.table.FeatureList = fl

    sl = ot.ScriptList()
    sl.ScriptRecord = []
    for stag in ("DFLT", "latn"):
        sr = ot.ScriptRecord()
        sr.ScriptTag = stag
        sr.Script = ot.Script()
        sr.Script.DefaultLangSys = ot.LangSys()
        sr.Script.DefaultLangSys.LookupOrder = None
        sr.Script.DefaultLangSys.ReqFeatureIndex = 0xFFFF
        sr.Script.DefaultLangSys.FeatureIndex = list(range(len(feats)))
        sr.Script.DefaultLangSys.FeatureCount = len(feats)
        sr.Script.LangSysRecord = []
        sr.Script.LangSysCount = 0
        sl.ScriptRecord.append(sr)
    sl.ScriptCount = len(sl.ScriptRecord)
    gsub.table.ScriptList = sl
    font["GSUB"] = gsub

    family_name = "Emojipasta Neural Sans"
    ps_name = "EmojipastaNeuralSans-Regular"
    for rec in font["name"].names:
        if rec.nameID in (1, 16):
            rec.string = family_name.encode(rec.getEncoding())
        elif rec.nameID == 4:
            rec.string = f"{family_name} Regular".encode(rec.getEncoding())
        elif rec.nameID == 6:
            rec.string = ps_name.encode(rec.getEncoding())
        elif rec.nameID == 3:
            rec.string = f"6.000;NEURAL-RL-V6;{ps_name}".encode(rec.getEncoding())

    os.makedirs(out_dir, exist_ok=True)
    ttf_path = os.path.join(out_dir, "EmojipastaNeuralSans.ttf")
    woff2_path = os.path.join(out_dir, "EmojipastaNeuralSans.woff2")
    font.flavor = None
    font.save(ttf_path)
    font.flavor = "woff2"
    font.save(woff2_path)
    dt = time.time() - t0
    ttf_kb = os.path.getsize(ttf_path) / 1024
    woff2_kb = os.path.getsize(woff2_path) / 1024
    print(f"Compiled v6 Neural Sans in {dt:.1f}s -> TTF={ttf_kb:.1f} KB, WOFF2={woff2_kb:.1f} KB, glyphs={len(order)}, lookups={len(lookups)}, emojis={len(USED_EMOJIS)}, end_pals={n_end_pal}, beat_pals={n_beat_pal}", flush=True)

    parity = None
    if verify_sentences:
        blob = hb.Blob.from_file_path(ttf_path)
        hb_font = hb.Font(hb.Face(blob))
        W2I = {w: i for i, w in enumerate(vocab)}
        ok_cnt = 0
        tot_cnt = 0
        t_s = time.time()
        ignore_bt_chars = set("./_@'0123456789\u2019")
        non_break_dot = set("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/-_\x27\"")
        for text in verify_sentences:
            sA, sB = chA["init"], chB["init"]
            last_sA, last_sB = sA, sB
            has_w = False
            n_t = len(text)
            i_t = 0
            while i_t < n_t:
                ch = text[i_t]
                if ("a" <= ch <= "z") or ("A" <= ch <= "Z"):
                    j_t = i_t
                    while j_t < n_t and (("a" <= text[j_t] <= "z") or ("A" <= text[j_t] <= "Z")):
                        j_t += 1
                    has_w = True
                    if i_t > 0 and text[i_t - 1] in ignore_bt_chars:
                        cA, cB = CA, CB
                    else:
                        wid = W2I.get(text[i_t:j_t].lower(), -1)
                        cA, cB = w_codes[wid] if wid >= 0 else (CA, CB)
                    sA = chA["table"][sA][cA]
                    sB = chB["table"][sB][cB]
                    last_sA, last_sB = sA, sB
                    i_t = j_t
                elif ch in ".!?":
                    if i_t + 1 < n_t and text[i_t + 1] in ".!?":
                        i_t += 1
                        continue
                    if ch == ".":
                        if i_t + 1 < n_t and text[i_t + 1] in non_break_dot:
                            i_t += 1
                            continue
                        if i_t + 2 < n_t and text[i_t + 1] == " " and ("a" <= text[i_t + 2] <= "z"):
                            i_t += 1
                            continue
                    sA, sB = chA["init"], chB["init"]
                    i_t += 1
                else:
                    i_t += 1
            if not has_w:
                continue
            buf = hb.Buffer()
            buf.add_str(text)
            buf.guess_segment_properties()
            hb.shape(hb_font, buf, {"calt": True})
            gs = [hb_font.glyph_to_string(i.codepoint) for i in buf.glyph_infos]
            hAs = [g for g in gs if g.startswith("hA.")]
            hBs = [g for g in gs if g.startswith("hB.")]
            if hAs and hBs and hAs[-1] == f"hA.{last_sA:02d}" and hBs[-1] == f"hB.{last_sB:02d}":
                ok_cnt += 1
            tot_cnt += 1
        sdt = time.time() - t_s
        parity = {"ok": ok_cnt, "total": tot_cnt, "pct": round(100.0 * ok_cnt / max(1, tot_cnt), 2), "ms_per_sent": round(sdt / max(1, tot_cnt) * 1000.0, 3)}
        print(f"HARFBUZZ PARITY: {ok_cnt}/{tot_cnt} ({parity['pct']:.2f}%) at {parity['ms_per_sent']:.3f} ms/sent", flush=True)

    return {"ttf_path": ttf_path, "woff2_path": woff2_path, "ttf_kb": ttf_kb, "woff2_kb": woff2_kb, "parity": parity}

if __name__ == "__main__":
    spec_p = sys.argv[1] if len(sys.argv) > 1 else os.path.join(SCRIPT_DIR, "vibe_rnn_final_spec.json")
    out_d = sys.argv[2] if len(sys.argv) > 2 else os.path.join(SCRIPT_DIR, "dist")
    repo_d = sys.argv[3] if len(sys.argv) > 3 else "/home/user/mounts/org/handoffs/emojipasta-font-rl/repo"
    eval_p = sys.argv[4] if len(sys.argv) > 4 else None
    vsents = [x["text"] for x in json.load(open(eval_p))] if eval_p and os.path.exists(eval_p) else None
    compile_font(
        spec_p,
        os.path.join(repo_d, "assets/base_fonts/Inter-Clean.ttf"),
        os.path.join(repo_d, "assets/emojis_q80"),
        out_d,
        verify_sentences=vsents,
    )
