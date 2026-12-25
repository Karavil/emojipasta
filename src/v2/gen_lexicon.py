import concurrent.futures, json, os, re, subprocess, time

WORK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA = f"{WORK}/data"
os.makedirs(DATA, exist_ok=True)

# Load top 4,000 clean English words (>= 2 letters, alpha only) from google10k + curated slang/spice words
raw_words = [w.strip().lower() for w in open(f"{DATA}/google10k.txt") if w.strip().isalpha() and 2 <= len(w.strip()) <= 16]
EXTRA = [
    "emojipasta","thicc","baddie","bestie","slay","slaying","cooked","unhinged","brainrot","rizz","sus","lmao","lmfao","omg","wtf","af","fr","bruh","bro","daddy","mommy","babe","flirt","flirting","flirty","tease","teasing","moan","moaning","groan","pant","panting","breathless","shiver","collarbone","makeout","spank","spanking","choke","choking","kinky","freaky","horny","erotic","sensual","seductive","sultry","steamy","soaking","dripping","thirsty","obsessed","addicted","climax","cuddle","snuggle","cuddling","spooning","lingerie","undress","undressing","unzip","caress","nibble","grind","grinding","thrust","straddle","lap","thigh","thighs","waist","hips","booty","butt","ass","boobs","tits","dick","cock","pussy","cum","nut","lube","oiled","glowing","gorgeous","handsome","adorable","goofy","chaotic","hilarious","dead","dying","crying","clown","vibes","vibe","goat","ship","shipped","shipping","deploy","deployed","prod","bug","bugs","refactor","standup","jira","slack","spreadsheet","deadline","deliverable","roadmap","quarterly","invoice","compliance","sync","ping","pls","plz","yep","nope","yeah","nah","ugh","oof","yikes","woah","whoa","aww","hmm","shh","uwu","delulu","situationship","ghosted","ghosting","ick","toxic","gaslight","gatekeep","girlboss","slapped","slaps","bussin","mid","cringe","based","chad","sigma","goblin","raccoon","feral","gremlin","unserious","menace","diabolical","devious","nefarious","insane","unreal","wild","spicy","saucy","juicy","creamy","sticky","moist","damp","sweaty","sweating","blush","blushing","flushed","smirk","smirking","wink","winking","drool","drooling","lick","licking","bite","biting","suck","sucking","blow","blowing","stroke","stroking","pound","pounding","smash","smashing","bang","banging","ride","riding","arch","arching","bend","bending","knees","whisper","whispering","secret","candlelight","midnight","pillow","sheets","bedroom","shower","bathtub","naked","nude","skin","neck","lips","tongue","peach","cherries","cherry","eggplant","banana","honey","candy","cupcake","donut","cookie","milk","wine","champagne","cocktail","beer","coffee","espresso","matcha","pizza","taco","sushi","ramen","pasta","cake","chocolate","strawberry",
]
seen = set()
vocab = []
for w in EXTRA + raw_words:
    if w not in seen and w.isalpha() and 2 <= len(w) <= 16:
        seen.add(w)
        vocab.append(w)
vocab = vocab[:3200]
print("Total target vocab to score:", len(vocab))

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
VALID_C = set(CONCEPTS)

SYSTEM = f"""You classify English words for a context-aware emojipasta neural font.
For each input word, ONLY output an entry if the word carries real emotional, visual, humorous, slang, work, or cheeky/flirty/double-entendre energy (skip bland function words like "the", "about", "there", "also", "which", "would", "from").
Return ONLY a compact JSON object mapping word -> [innocent_concept, spicy_concept, vibe_nudge, double_entendre_0_or_1]:
- innocent_concept: best concept from {json.dumps(CONCEPTS)} when used normally/literally
- spicy_concept: best concept from {json.dumps(CONCEPTS)} when the sentence has flirty/erotic/spicy context (same as innocent_concept if not suggestive, or a cheeky double-entendre concept if it can be suggestive!)
- vibe_nudge: one of "N" (neutral), "W" (work/stress), "S" (silly/chaos), "H" (hype/praise), "F" (flirty/romantic), "E" (erotic/spicy)
- double_entendre: 1 if the word has a funny suggestive/cheeky double meaning in emojipasta, else 0.
No markdown fences, JSON object only."""

BATCH_SIZE = 160
chunks = [(i, vocab[i:i+BATCH_SIZE]) for i in range(0, len(vocab), BATCH_SIZE)]

def score_chunk(item):
    idx, words = item
    out_p = f"{DATA}/lex_{idx:04d}.json"
    if os.path.exists(out_p) and os.path.getsize(out_p) > 20:
        return (idx, "cached")
    prompt = "Classify these words (omit bland function/neutral words with no emoji hook):\n" + ", ".join(words)
    cmd = [
        "llm-cli", "ai", "invoke",
        "--gateway", "proxy",
        "--model", "openai/gpt-6-luna",
        "--effort", "low",
        "--system", SYSTEM,
        "--prompt", prompt,
        "--max-output-tokens", "6000",
    ]
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=90)
    txt = r.stdout.strip()
    m = re.search(r"\{.*\}", txt, re.S)
    if not m:
        return (idx, f"FAIL: {txt[:120]}")
    try:
        d = json.loads(m.group(0))
    except Exception as e:
        return (idx, f"JSON_ERR: {e}")
    clean = {}
    for k, v in d.items():
        kw = re.sub(r"[^a-z]", "", str(k).lower())
        if kw and isinstance(v, list) and len(v) >= 4:
            c1 = v[0] if v[0] in VALID_C else "NONE"
            c2 = v[1] if v[1] in VALID_C else c1
            vn = v[2] if v[2] in ("N","W","S","H","F","E") else "N"
            de = 1 if str(v[3]).strip() in ('1', 'true', 'True') else 0
            if c1 != "NONE" or c2 != "NONE" or vn != "N":
                clean[kw] = [c1, c2, vn, de]
    with open(out_p, "w") as f:
        json.dump(clean, f)
    return (idx, f"ok:{len(clean)}")

t0 = time.time()
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
    res = list(ex.map(score_chunk, chunks))
print(f"Lexicon scoring done in {time.time()-t0:.1f}s:")
print(res)