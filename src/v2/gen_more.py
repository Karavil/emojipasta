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
    ("silly_chaos_4", "Generate 45 distinctly SILLY / FUNNY / CHAOTIC / MEME sentences (v=2): bro, lmao, dead, dying, laughing, clown, goofy, unhinged, raccoon, goblin, cooked, cringe, sus, weird, drama, red flag, crying laughing, absurd jokes, chaotic messes."),
    ("silly_chaos_5", "Generate 45 distinctly SILLY / FUNNY / SELF-DEPRECATING internet-slang texts (v=2): tripping over nothing, spilling coffee on myself, unhinged group chat stories, hilarious typos, goofy pets, chaotic dating disasters, brainrot memes."),
    ("hype_celebrate_2", "Generate 45 distinctly HYPE / CELEBRATORY / PRAISE sentences (v=3): we shipped it, huge win, crushed every goal, genius idea, fire track, gorgeous design, launch day, getting promoted, pure magic, besties hyping each other up, 100 percent legend."),
    ("hype_celebrate_3", "Generate 45 distinctly EXCITED / HYPE / PROUD sentences (v=3): winning a game, hitting revenue targets, amazing concert, incredible food, unbelievable comeback, epic launch, legendary performance, spotless execution."),
    ("neutral_plain_2", "Generate 45 distinctly CALM / NEUTRAL / EVERYDAY factual sentences (v=0): weather, groceries, walking the dog, making pasta, reading a book, taking the train, watering plants, cleaning the kitchen, watching a documentary."),
    ("work_stress_4", "Generate 45 distinctly WORK / OFFICE / ENGINEERING / DEADLINE sentences (v=1): quarterly reviews, spreadsheets, standup meetings, urgent invoices, compliance audits, production bugs, latency spikes, blocked pull requests, endless emails."),
    ("erotic_intense_5", "Generate 45 distinctly SPICY / EROTIC / UNHINGED-HORNY playful sentences (v=5): panting, trembling, biting lips, pinned against the wall, pulling closer, rough/deep/hard/wet/hot/finish/come, dripping, breathless, losing control, begging for more, midnight bedroom energy."),
    ("flirty_sweet_5", "Generate 45 distinctly FLIRTY / ROMANTIC / TEASING (not explicit) sentences (v=4): blushing, butterflies, holding eye contact, smiling across the table, stealing kisses, dim lights, candlelight, late-night drive, texting you back instantly, obsessed with your voice."),
]
SYSTEM = f"""Return ONLY a valid JSON array of objects (no markdown fences).
Each object: {{"t": "<ASCII sentence>", "v": <int 0..5>, "w": [[<lowercase_word>, <concept>], ...]}}
v: 0=neutral, 1=work/stress, 2=silly/funny/chaos, 3=hype/excited/praise, 4=flirty/romantic, 5=erotic/spicy.
Make each sentence unmistakably match its assigned v label! Use clean ASCII only."""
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
t0 = time.time()
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
    res = list(ex.map(run_one, PROMPTS))
print(f"Done in {time.time()-t0:.1f}s:", res)