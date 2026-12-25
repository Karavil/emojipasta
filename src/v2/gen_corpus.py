import concurrent.futures, json, os, re, subprocess, time

WORK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA = f"{WORK}/data"
os.makedirs(DATA, exist_ok=True)

# Generate rich, natural, diverse sentences + per-word emoji/vibe supervision from GPT-6 Luna in parallel batches!
# Every batch asks for 45 realistic everyday sentences covering a specific domain & ambiguity pattern.
# Output format per item: {"text": "...", "vibe": 0..5, "hits": [[word_lower, concept_name], ...]}
# Wait — even better! We want TWO datasets:
#   (A) Contextual sentence corpus (~1,800 diverse sentences) labeled with:
#       - per-word context vibe (0=neutral/casual, 1=work/serious/stress, 2=silly/funny/chaos, 3=hype/excited/praise, 4=flirty/romantic/cheeky, 5=erotic/spicy/innuendo)
#       - AND per-word semantic emoji cluster when an emoji belongs there!
#   (B) Word-level semantic prior across the top ~5,000 English words (for vocab coverage beyond corpus words!)

CONCEPTS = [
    "NONE",
    "FIRE_HYPE", "HEART_LOVE", "FLIRT_SMIRK", "HOT_SWEAT", "SPICY_SUGGESTIVE",
    "PEACH_THICK", "EGGPLANT_BIG", "LIPS_KISS", "BED_NIGHT", "TONGUE_TASTE",
    "CHAINS_WILD", "PLEAD_NEED", "LAUGH_ROFL", "SKULL_DEAD", "SOB_CRY",
    "SILLY_CLOWN", "MIND_BLOWN", "EYES_SUS", "SPARKLE_MAGIC", "STAR_AMAZING",
    "WORK_LAPTOP", "STRESS_SIREN", "MONEY_CASH", "ROCKET_SHIP", "BRAIN_SMART",
    "COFFEE_TIRED", "DRINK_PARTY", "FOOD_YUM", "TIME_CLOCK", "ANGRY_RAGE",
    "CAT_DOG_CUTE", "CROWN_KING", "CHECK_YES", "CROSS_NO", "PRAY_THANKS",
    "MUSCLE_HARD", "BUG_CODE", "SAD_BROKEN", "OCEAN_WET", "MUSIC_GAME",
]

PROMPTS = [
    ("work_ambiguity_1", "Generate 45 realistic workplace/Slack/email sentences (8-18 words each) using ambiguous words like hard, finish, come, deep, tight, big, package, push, pull, grind, load, hot, raw, stroke, mount, blow, bang, screw, suck, dirty, mess, head, top, bottom, slide, slip, strip, penetrate, thrust, stiff, ride, pound, juicy, thick, cream, nut, wood, meat, wet, dry, long, slow, fast, sweet — STRICTLY in ordinary office/engineering/business contexts (vibe=1 work or 0 neutral)."),
    ("work_ambiguity_2", "Generate 45 realistic corporate/startup/coding/school sentences (8-18 words each) about deadlines, meetings, spreadsheets, PRs, deploys, bugs, exams, math problems, coffee, tired Mondays, and budgets. Mix calm neutral (vibe=0), stressed work (vibe=1), and shipping hype (vibe=3)."),
    ("flirty_ambiguity_1", "Generate 45 realistic flirty/suggestive/playful late-night texting sentences (8-18 words each) using double-entendre words like hard, finish, come, deep, tight, big, package, push, pull, hot, wet, sweat, bed, tonight, lips, kiss, bite, touch, ride, slow, fast, rough, gentle, sweet, juicy, thick, peach, snack, taste, thirsty, whisper, knees, arch, bend, neck, skin, sheets, shower (vibe=4 flirty or 5 spicy). Keep it cheeky/playful/PG-13 to R-rated flirting without slurs."),
    ("flirty_ambiguity_2", "Generate 45 realistic cheeky/erotic-humor/romantic sentences (8-18 words each) where the context makes ordinary words sound suggestive: staying up late, coming over, bedroom tension, teasing, flirting, wanting/needing someone, melting, obsessed, dripping, spicy/wild/naughty energy, pillow talk, wine by candlelight (vibe=4 or 5)."),
    ("flirty_contrast_pairs", "Generate 44 CONTRAST PAIRS (22 pairs = 44 sentences) where the EXACT SAME ambiguous word appears once in a totally innocent/work/food/weather context (vibe=0 or 1 or 2) and once in a cheeky/flirty/suggestive context (vibe=4 or 5). Cover: hard, wet, hot, come, finish, deep, tight, big, thick, juicy, creamy, raw, ride, push, blow, suck, grind, bang, smash, nut, snack, taste."),
    ("silly_chaos_1", "Generate 45 hilarious, chaotic, goofy, unhinged internet/group-chat sentences (8-18 words each): bro, literally, cooked, dying, clown, cap, sus, weird, crazy, insane, hilarious, raccoon/goblin energy, silly mistakes, brainrot, drama, gossip, red flags, unhinged observations (vibe=2 silly/chaos)."),
    ("silly_chaos_2", "Generate 45 funny everyday stories, absurd complaints, goofy animal/food/dating jokes, dramatic overreactions (crying laughing, dead, chaotic messes, awkward moments, silly fonts, bad puns) (vibe=2 silly/chaos)."),
    ("hype_praise_1", "Generate 45 hyped-up, enthusiastic, celebratory sentences (8-18 words each): shipping products, winning, launching, genius ideas, fire music, gorgeous designs, crushing goals, Friday parties, getting paid, magic demos, besties hyping each other up (vibe=3 hype)."),
    ("mixed_transitions_1", "Generate 45 multi-clause sentences (12-20 words each) that START in one mood and SHIFT mid-sentence into another! E.g. starts as a boring work email then turns wildly flirty, or starts flirty then turns hilarious/goofy, or starts stressed then turns hyped. Mark the dominant/ending vibe."),
    ("everyday_chat_1", "Generate 45 casual everyday text messages (7-16 words each) about food, coffee, weather, movies, travel, sleep, workouts, pets, family, weekends, music, games, friends, feelings — balanced across vibe=0 neutral, vibe=2 silly, vibe=3 hype, vibe=4 flirty."),
    ("erotic_subtle_1", "Generate 45 playful/cheeky/seductive sentences (8-18 words each) that DO NOT use obvious explicit words — instead the erotic/flirty vibe comes from phrasing and context like dim lights, close to my ear, tracing your collarbone, lock the door, stay the night, cannot keep my hands off, losing control, breathless, shiver, pull me closer (vibe=4 or 5)."),
    ("corporate_dry_1", "Generate 45 super dry, deadpan corporate/academic/legal/technical sentences (8-18 words each) about Q4 roadmaps, quarterly reports, database migrations, latency, compliance, invoices, syncs, calendars, and standups (vibe=0 or 1)."),
]

SYSTEM = f"""You generate training data for a recurrent neural network compiled into an OpenType font.
Return ONLY a valid JSON array (no markdown fences, no commentary).
Each element MUST be an object:
{{"t": "<sentence using ASCII letters/spaces/basic punctuation only>", "v": <int 0..5>, "w": [[<lowercase_word>, <concept>], ...]}}
where:
- "v" is the overall/ending sentence vibe: 0=neutral/casual, 1=work/serious/stress, 2=silly/funny/chaos, 3=hype/praise/excited, 4=flirty/romantic/cheeky, 5=erotic/spicy/innuendo.
- "w" lists 2 to 6 key words from the sentence that deserve an emoji in emojipasta, paired with the BEST concept from this EXACT list: {json.dumps(CONCEPTS[1:])}.
- Make sure every word in "w" actually appears verbatim (case-insensitive) in "t", and match the concept to the sentence CONTEXT (e.g., "hard" in a math test -> MUSCLE_HARD or STRESS_SIREN; "hard" in a flirty text -> EGGPLANT_BIG or SPICY_SUGGESTIVE).
- Keep all text clean ASCII (straight quotes, no emojis inside "t")."""

def run_batch(item):
    tag, prompt = item
    out_path = f"{DATA}/batch_{tag}.json"
    if os.path.exists(out_path) and os.path.getsize(out_path) > 200:
        return (tag, "cached")
    cmd = [
        "llm-cli", "ai", "invoke",
        "--gateway", "proxy",
        "--model", "openai/gpt-6-luna",
        "--effort", "low",
        "--system", SYSTEM,
        "--prompt", prompt,
        "--max-output-tokens", "8192",
    ]
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=90)
    txt = r.stdout.strip()
    # Extract JSON array
    m = re.search(r"\[.*\]", txt, re.S)
    if not m:
        return (tag, f"FAIL_PARSE: {txt[:200]} | err={r.stderr[:150]}")
    try:
        arr = json.loads(m.group(0))
    except Exception as e:
        return (tag, f"FAIL_JSON: {e}")
    clean = []
    valid_c = set(CONCEPTS[1:])
    for row in arr:
        if not isinstance(row, dict) or "t" not in row or "v" not in row:
            continue
        t = str(row["t"]).strip()
        v = int(row["v"])
        if not (0 <= v <= 5) or len(t) < 8:
            continue
        ws = []
        for pair in row.get("w", []):
            if isinstance(pair, list) and len(pair) == 2:
                wl = re.sub(r"[^a-z]", "", str(pair[0]).lower())
                cc = str(pair[1]).strip()
                if wl and cc in valid_c:
                    ws.append([wl, cc])
        clean.append({"t": t, "v": v, "w": ws})
    with open(out_path, "w") as f:
        json.dump(clean, f, indent=2)
    return (tag, f"ok:{len(clean)}")

t0 = time.time()
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
    res = list(ex.map(run_batch, PROMPTS))
print(f"Done in {time.time()-t0:.1f}s:")
for r in res:
    print(" ", r)