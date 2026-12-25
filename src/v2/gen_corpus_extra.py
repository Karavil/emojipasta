import concurrent.futures, json, os, re, subprocess, time
WORK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA = f"{WORK}/data"
CONCEPTS = [
    "NONE","FIRE_HYPE","HEART_LOVE","FLIRT_SMIRK","HOT_SWEAT","SPICY_SUGGESTIVE",
    "PEACH_THICK","EGGPLANT_BIG","LIPS_KISS","BED_NIGHT","TONGUE_TASTE",
    "CHAINS_WILD","PLEAD_NEED","LAUGH_ROFL","SKULL_DEAD","SOB_CRY",
    "SILLY_CLOWN","MIND_BLOWN","EYES_SUS","SPARKLE_MAGIC","STAR_AMAZING",
    "WORK_LAPTOP","STRESS_SIREN","MONEY_CASH","ROCKET_SHIP","BRAIN_SMART",
    "COFFEE_TIRED","DRINK_PARTY","FOOD_YUM","TIME_CLOCK","ANGRY_RAGE",
    "CAT_DOG_CUTE","CROWN_KING","CHECK_YES","CROSS_NO","PRAY_THANKS",
    "MUSCLE_HARD","BUG_CODE","SAD_BROKEN","OCEAN_WET","MUSIC_GAME",
]
PROMPTS = [
    ("dating_flirt_3", "Generate 45 realistic flirty/romantic/suggestive text messages and dating-app banter (6-16 words each) covering late nights, coming over, dressing up, compliments, longing, tension, spicy jokes, playful teasing (vibe=4 or 5)."),
    ("spicy_erotic_4", "Generate 45 realistic cheeky/erotic/playful bedroom-energy sentences (6-16 words each) with natural phrasing around touch, heat, whispering, sheets, breathless, biting lip, slow/fast/hard/deep, wanting more, losing control (vibe=5)."),
    ("work_tech_3", "Generate 45 realistic engineering/startup/finance/product Slack messages (6-16 words each) using words like ship, deploy, push, pull, hard, merge, bug, crash, scale, tight, deadline, launch, investor, sync, ping, package, load (vibe=0, 1, or 3)."),
    ("silly_drama_3", "Generate 45 chaotic group-chat / meme / dramatic / unhinged sentences (6-16 words each): gossip, unhinged takes, crying laughing, cooked, delulu, red flags, clown behavior, silly rants, absurd animal/food chaos (vibe=2)."),
    ("contrast_pairs_2", "Generate 44 CONTRAST PAIRS (22 pairs = 44 sentences) where everyday words (slip, slide, oil, cream, cake, cherry, meat, wood, tight, long, wet, hot, finish, come, deep, grind, blow, push, pull, stroke, bite, sweet) appear once in a mundane/work/cooking context (vibe=0 or 1) and once in a flirty/spicy context (vibe=4 or 5)."),
    ("short_texts_1", "Generate 50 short 3-to-7 word realistic text messages covering all 6 vibes equally (0 neutral, 1 work, 2 silly, 3 hype, 4 flirty, 5 spicy), so the recurrent model learns fast context lock-in even on short messages!"),
]
SYSTEM = f"""Return ONLY a valid JSON array of objects (no markdown fences, no commentary).
Each object: {{"t": "<ASCII sentence>", "v": <int 0..5>, "w": [[<lowercase_word>, <concept>], ...]}}
v: 0=neutral, 1=work/stress, 2=silly/chaos, 3=hype/praise, 4=flirty/romantic, 5=erotic/spicy.
w: 2-5 context-matched words from "t" using ONLY concepts in {json.dumps(CONCEPTS[1:])}. ASCII only."""
def run_one(item):
    tag, prompt = item
    out_path = f"{DATA}/batch_{tag}.json"
    if os.path.exists(out_path) and os.path.getsize(out_path) > 200:
        return (tag, "cached")
    r = subprocess.run(["llm-cli","ai","invoke","--gateway","proxy","--model","openai/gpt-6-luna","--effort","low","--system",SYSTEM,"--prompt",prompt,"--max-output-tokens","8192"], capture_output=True, text=True, timeout=90)
    m = re.search(r"\[.*\]", r.stdout.strip(), re.S)
    if not m: return (tag, "FAIL_PARSE")
    try: arr = json.loads(m.group(0))
    except Exception as e: return (tag, f"FAIL_JSON:{e}")
    valid_c = set(CONCEPTS[1:])
    clean = []
    for row in arr:
        if not isinstance(row, dict) or "t" not in row or "v" not in row: continue
        t = str(row["t"]).strip()
        try: v = int(row["v"])
        except: continue
        if not (0 <= v <= 5) or len(t) < 5: continue
        ws = [[re.sub(r"[^a-z]","",str(p[0]).lower()), str(p[1]).strip()] for p in row.get("w",[]) if isinstance(p,list) and len(p)==2 and str(p[1]).strip() in valid_c]
        clean.append({"t": t, "v": v, "w": [x for x in ws if x[0]]})
    with open(out_path, "w") as f: json.dump(clean, f, indent=2)
    return (tag, f"ok:{len(clean)}")
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
    print(list(ex.map(run_one, PROMPTS)))