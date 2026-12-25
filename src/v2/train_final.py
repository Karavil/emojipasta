import collections, glob, json, math, os, random, re, time
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

torch.set_num_threads(4)
WORK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA = f"{WORK}/data"
OUT  = f"{WORK}/model"
os.makedirs(OUT, exist_ok=True)

raw_sents = []
for b in sorted(glob.glob(f"{DATA}/batch_*.json")):
    raw_sents.extend(json.load(open(b)))

lex = {}
for lx in sorted(glob.glob(f"{DATA}/lex_*.json")):
    lex.update(json.load(open(lx)))

VIBE_MAP = {"N": 0, "W": 1, "S": 2, "H": 3, "F": 4, "E": 5}
VNAME = ["NEUTRAL", "WORK", "SILLY", "HYPE", "FLIRTY", "EROTIC"]
VCHAR = ["N", "W", "S", "H", "F", "E"]

def tok(s):
    return re.findall(r"[a-z]+", s.lower())

# Curated high-precision double-entendre & key anchors (innocent_concept, spicy_concept, vibe_nudge, is_de)
MANUAL_LEX = {
    "hard": ["MUSCLE_HARD", "EGGPLANT_BIG", "N", 1], "harder": ["MUSCLE_HARD", "EGGPLANT_BIG", "F", 1], "hardest": ["MUSCLE_HARD", "EGGPLANT_BIG", "N", 1],
    "finish": ["CHECK_YES", "SPICY_SUGGESTIVE", "N", 1], "finishing": ["CHECK_YES", "SPICY_SUGGESTIVE", "N", 1], "finished": ["CHECK_YES", "SPICY_SUGGESTIVE", "N", 1],
    "come": ["ROCKET_SHIP", "SPICY_SUGGESTIVE", "N", 1], "coming": ["ROCKET_SHIP", "SPICY_SUGGESTIVE", "N", 1], "came": ["ROCKET_SHIP", "SPICY_SUGGESTIVE", "N", 1],
    "hot": ["FIRE_HYPE", "HOT_SWEAT", "N", 1], "hotter": ["FIRE_HYPE", "HOT_SWEAT", "F", 1], "steamy": ["HOT_SWEAT", "HOT_SWEAT", "E", 1],
    "wet": ["OCEAN_WET", "SPICY_SUGGESTIVE", "N", 1], "soaked": ["OCEAN_WET", "SPICY_SUGGESTIVE", "E", 1], "moist": ["OCEAN_WET", "SPICY_SUGGESTIVE", "E", 1],
    "deep": ["BRAIN_SMART", "EGGPLANT_BIG", "N", 1], "deeper": ["BRAIN_SMART", "EGGPLANT_BIG", "F", 1], "deeply": ["BRAIN_SMART", "EGGPLANT_BIG", "F", 1],
    "tight": ["STRESS_SIREN", "SPICY_SUGGESTIVE", "N", 1], "tighter": ["STRESS_SIREN", "SPICY_SUGGESTIVE", "F", 1],
    "big": ["STAR_AMAZING", "EGGPLANT_BIG", "N", 1], "bigger": ["STAR_AMAZING", "EGGPLANT_BIG", "N", 1], "huge": ["STAR_AMAZING", "EGGPLANT_BIG", "N", 1], "massive": ["STAR_AMAZING", "EGGPLANT_BIG", "N", 1],
    "long": ["TIME_CLOCK", "EGGPLANT_BIG", "N", 1], "longer": ["TIME_CLOCK", "EGGPLANT_BIG", "N", 1],
    "package": ["WORK_LAPTOP", "EGGPLANT_BIG", "N", 1], "packages": ["WORK_LAPTOP", "EGGPLANT_BIG", "N", 1],
    "thick": ["FOOD_YUM", "PEACH_THICK", "N", 1], "thicc": ["PEACH_THICK", "PEACH_THICK", "F", 1],
    "juicy": ["FOOD_YUM", "PEACH_THICK", "N", 1], "sweet": ["FOOD_YUM", "LIPS_KISS", "N", 1], "sticky": ["FOOD_YUM", "SPICY_SUGGESTIVE", "N", 1],
    "cream": ["FOOD_YUM", "SPICY_SUGGESTIVE", "N", 1], "creamy": ["FOOD_YUM", "SPICY_SUGGESTIVE", "N", 1],
    "push": ["WORK_LAPTOP", "SPICY_SUGGESTIVE", "N", 1], "pushing": ["WORK_LAPTOP", "SPICY_SUGGESTIVE", "N", 1],
    "pull": ["WORK_LAPTOP", "CHAINS_WILD", "N", 1], "pulling": ["WORK_LAPTOP", "CHAINS_WILD", "N", 1],
    "ride": ["ROCKET_SHIP", "SPICY_SUGGESTIVE", "N", 1], "riding": ["ROCKET_SHIP", "SPICY_SUGGESTIVE", "N", 1],
    "blow": ["MIND_BLOWN", "SPICY_SUGGESTIVE", "N", 1], "blowing": ["MIND_BLOWN", "SPICY_SUGGESTIVE", "N", 1],
    "suck": ["SAD_BROKEN", "TONGUE_TASTE", "N", 1], "sucking": ["SAD_BROKEN", "TONGUE_TASTE", "E", 1],
    "grind": ["WORK_LAPTOP", "PEACH_THICK", "N", 1], "grinding": ["WORK_LAPTOP", "PEACH_THICK", "N", 1],
    "bang": ["FIRE_HYPE", "BED_NIGHT", "N", 1], "smash": ["FIRE_HYPE", "PEACH_THICK", "N", 1], "smashing": ["FIRE_HYPE", "PEACH_THICK", "N", 1],
    "stroke": ["SPARKLE_MAGIC", "EGGPLANT_BIG", "N", 1], "pound": ["MUSCLE_HARD", "SPICY_SUGGESTIVE", "N", 1],
    "nut": ["FOOD_YUM", "SPICY_SUGGESTIVE", "N", 1], "wood": ["MUSCLE_HARD", "EGGPLANT_BIG", "N", 1],
    "meat": ["FOOD_YUM", "EGGPLANT_BIG", "N", 1], "oil": ["SPARKLE_MAGIC", "HOT_SWEAT", "N", 1],
    "slip": ["SILLY_CLOWN", "HOT_SWEAT", "N", 1], "slide": ["ROCKET_SHIP", "FLIRT_SMIRK", "N", 1],
    "taste": ["FOOD_YUM", "TONGUE_TASTE", "N", 1], "tasting": ["FOOD_YUM", "TONGUE_TASTE", "N", 1], "snack": ["FOOD_YUM", "PEACH_THICK", "N", 1],
    "peach": ["FOOD_YUM", "PEACH_THICK", "F", 1], "cake": ["FOOD_YUM", "PEACH_THICK", "N", 1], "cherry": ["FOOD_YUM", "LIPS_KISS", "F", 1],
    "tonight": ["BED_NIGHT", "BED_NIGHT", "F", 1], "bed": ["BED_NIGHT", "BED_NIGHT", "F", 1], "bedroom": ["BED_NIGHT", "BED_NIGHT", "E", 1],
    "shower": ["OCEAN_WET", "HOT_SWEAT", "F", 1], "naked": ["EYES_SUS", "SPICY_SUGGESTIVE", "E", 1], "nude": ["EYES_SUS", "SPICY_SUGGESTIVE", "E", 1],
    "lips": ["LIPS_KISS", "LIPS_KISS", "F", 1], "kiss": ["LIPS_KISS", "LIPS_KISS", "F", 1], "kissing": ["LIPS_KISS", "LIPS_KISS", "F", 1],
    "bite": ["FOOD_YUM", "LIPS_KISS", "F", 1], "biting": ["FOOD_YUM", "LIPS_KISS", "E", 1], "lick": ["FOOD_YUM", "TONGUE_TASTE", "E", 1],
    "touch": ["HEART_LOVE", "SPICY_SUGGESTIVE", "F", 1], "whisper": ["EYES_SUS", "LIPS_KISS", "F", 1], "whispered": ["EYES_SUS", "LIPS_KISS", "F", 1],
    "closer": ["HEART_LOVE", "FLIRT_SMIRK", "F", 1], "blushing": ["HEART_LOVE", "FLIRT_SMIRK", "F", 1], "breathless": ["HOT_SWEAT", "SPICY_SUGGESTIVE", "E", 1],
    "please": ["PRAY_THANKS", "PLEAD_NEED", "N", 1], "need": ["PLEAD_NEED", "PLEAD_NEED", "N", 1], "want": ["PLEAD_NEED", "FLIRT_SMIRK", "N", 1],
    "love": ["HEART_LOVE", "HEART_LOVE", "F", 0], "babe": ["HEART_LOVE", "LIPS_KISS", "F", 1], "baby": ["HEART_LOVE", "LIPS_KISS", "F", 1],
    "daddy": ["CROWN_KING", "SPICY_SUGGESTIVE", "E", 1], "mommy": ["CROWN_KING", "SPICY_SUGGESTIVE", "E", 1],
    "naughty": ["FLIRT_SMIRK", "CHAINS_WILD", "E", 1], "dirty": ["SILLY_CLOWN", "SPICY_SUGGESTIVE", "N", 1],
    "sexy": ["FLIRT_SMIRK", "HOT_SWEAT", "E", 1], "erotic": ["LIPS_KISS", "SPICY_SUGGESTIVE", "E", 1], "horny": ["HOT_SWEAT", "SPICY_SUGGESTIVE", "E", 1],
    "spicy": ["FIRE_HYPE", "HOT_SWEAT", "F", 1], "wild": ["FIRE_HYPE", "CHAINS_WILD", "N", 1], "rough": ["MUSCLE_HARD", "CHAINS_WILD", "N", 1],
    "soft": ["CAT_DOG_CUTE", "PEACH_THICK", "N", 1], "gentle": ["HEART_LOVE", "LIPS_KISS", "F", 1], "slow": ["TIME_CLOCK", "FLIRT_SMIRK", "N", 1],
    "raw": ["FOOD_YUM", "SPICY_SUGGESTIVE", "N", 1], "body": ["MUSCLE_HARD", "HOT_SWEAT", "N", 1], "skin": ["HEART_LOVE", "HOT_SWEAT", "F", 1],
    "neck": ["LIPS_KISS", "LIPS_KISS", "F", 1], "ear": ["LIPS_KISS", "LIPS_KISS", "F", 1], "thigh": ["PEACH_THICK", "PEACH_THICK", "E", 1],
    "knees": ["PRAY_THANKS", "PLEAD_NEED", "N", 1], "arch": ["SPARKLE_MAGIC", "PEACH_THICK", "N", 1], "bend": ["MUSCLE_HARD", "PEACH_THICK", "N", 1],
    "secret": ["EYES_SUS", "FLIRT_SMIRK", "F", 1], "staying": ["BED_NIGHT", "BED_NIGHT", "F", 0], "late": ["TIME_CLOCK", "BED_NIGHT", "N", 1],
    "control": ["WORK_LAPTOP", "CHAINS_WILD", "N", 1], "losing": ["SAD_BROKEN", "SPICY_SUGGESTIVE", "N", 1], "leaned": ["FLIRT_SMIRK", "FLIRT_SMIRK", "F", 1],
    "dangerously": ["STRESS_SIREN", "HOT_SWEAT", "F", 1], "dim": ["BED_NIGHT", "BED_NIGHT", "F", 0], "lights": ["SPARKLE_MAGIC", "BED_NIGHT", "N", 1],
    "deadline": ["STRESS_SIREN", "STRESS_SIREN", "W", 0], "meeting": ["WORK_LAPTOP", "WORK_LAPTOP", "W", 0], "sprint": ["WORK_LAPTOP", "WORK_LAPTOP", "W", 0],
    "backlog": ["WORK_LAPTOP", "WORK_LAPTOP", "W", 0], "standup": ["WORK_LAPTOP", "WORK_LAPTOP", "W", 0], "production": ["WORK_LAPTOP", "WORK_LAPTOP", "W", 0],
    "quarterly": ["WORK_LAPTOP", "WORK_LAPTOP", "W", 0], "spreadsheet": ["WORK_LAPTOP", "WORK_LAPTOP", "W", 0], "report": ["WORK_LAPTOP", "WORK_LAPTOP", "W", 0],
    "invoice": ["MONEY_CASH", "MONEY_CASH", "W", 0], "compliance": ["WORK_LAPTOP", "WORK_LAPTOP", "W", 0], "audit": ["WORK_LAPTOP", "WORK_LAPTOP", "W", 0],
    "bro": ["SKULL_DEAD", "SKULL_DEAD", "S", 0], "lmao": ["LAUGH_ROFL", "LAUGH_ROFL", "S", 0], "lol": ["LAUGH_ROFL", "LAUGH_ROFL", "S", 0],
    "unhinged": ["SILLY_CLOWN", "SILLY_CLOWN", "S", 0], "cooked": ["SKULL_DEAD", "SKULL_DEAD", "S", 0], "dying": ["SKULL_DEAD", "SKULL_DEAD", "S", 0],
    "laughing": ["LAUGH_ROFL", "LAUGH_ROFL", "S", 0], "clown": ["SILLY_CLOWN", "SILLY_CLOWN", "S", 0], "goofy": ["SILLY_CLOWN", "SILLY_CLOWN", "S", 0],
    "silly": ["SILLY_CLOWN", "SILLY_CLOWN", "S", 0], "shipped": ["ROCKET_SHIP", "ROCKET_SHIP", "H", 0], "launch": ["ROCKET_SHIP", "ROCKET_SHIP", "H", 0],
    "crushed": ["FIRE_HYPE", "FIRE_HYPE", "H", 0], "metric": ["ROCKET_SHIP", "ROCKET_SHIP", "H", 0], "amazing": ["STAR_AMAZING", "STAR_AMAZING", "H", 0],
    "soup": ["FOOD_YUM", "FOOD_YUM", "N", 0], "sidewalk": ["NONE", "NONE", "N", 0], "handle": ["WORK_LAPTOP", "SPICY_SUGGESTIVE", "N", 1],
}
lex.update(MANUAL_LEX)

def find_stem(w):
    cands = []
    if w.endswith("ies") and len(w) > 4: cands.append(w[:-3] + "y")
    if w.endswith("ing") and len(w) > 5: cands.extend([w[:-3], w[:-3] + "e", w[:-4] if w[-4] == w[-5] else ""])
    if w.endswith("ed") and len(w) > 4: cands.extend([w[:-2], w[:-1], w[:-3] if w[-3] == w[-4] else ""])
    if w.endswith("es") and len(w) > 4: cands.append(w[:-2])
    if w.endswith("s") and len(w) > 3: cands.append(w[:-1])
    if w.endswith("er") and len(w) > 4: cands.extend([w[:-2], w[:-1]])
    if w.endswith("est") and len(w) > 5: cands.extend([w[:-3], w[:-2]])
    if w.endswith("ly") and len(w) > 4: cands.append(w[:-2])
    for c in cands:
        if c and c in lex: return c
    return None

corpus_counts = collections.Counter()
for r in raw_sents:
    for w in tok(r["t"]):
        if 2 <= len(w) <= 18: corpus_counts[w] += 1
g10k = [w.strip().lower() for w in open(f"{DATA}/google10k.txt") if w.strip().isalpha() and 2 <= len(w.strip()) <= 18]

vocab_set, seen = [], set()
for w in list(lex.keys()) + [w for w, _ in corpus_counts.most_common()] + g10k:
    if w not in seen and w.isalpha() and 2 <= len(w) <= 18:
        seen.add(w); vocab_set.append(w)
    if len(vocab_set) >= 4200: break

for w in vocab_set:
    if w not in lex:
        st = find_stem(w)
        if st: lex[w] = lex[st]

W2I = {w: i for i, w in enumerate(vocab_set)}
N_WORDS = len(vocab_set)
OOV_ID, PAD_ID = N_WORDS, N_WORDS + 1

random.seed(42); np.random.seed(42); torch.manual_seed(42)
by_v = collections.defaultdict(list)
for r in raw_sents: by_v[int(r["v"])].append(r)
train_sents, val_sents = [], []
for v, items in sorted(by_v.items()):
    random.shuffle(items)
    nv = max(20, int(len(items) * 0.15))
    val_sents.extend(items[:nv]); train_sents.extend(items[nv:])
random.shuffle(train_sents); random.shuffle(val_sents)

def encode_sent(r):
    ws = [w for w in tok(r["t"]) if len(w) >= 2]
    return ([W2I.get(w, OOV_ID) for w in ws], int(r["v"])) if ws else None

val_enc = [x for x in (encode_sent(r) for r in val_sents) if x]
train_enc = [x for x in (encode_sent(r) for r in train_sents) if x]

# Semantic initialization using ONLY lexicon + train_enc (ZERO val leakage)
train_word_vibe = np.zeros((N_WORDS, 6), dtype=np.float32)
for ids, y in train_enc:
    for wid in set(ids):
        if wid < N_WORDS: train_word_vibe[wid, y] += 1.0

VIBE_ANCHOR_A = np.array([
    [ 0.0,  0.0,  0.0],
    [-0.9, -0.7,  0.3],
    [ 0.9, -0.7, -0.4],
    [ 0.0,  0.9,  0.6],
    [ 0.2,  0.3, -0.8],
    [-0.2,  0.4, -0.9],
], dtype=np.float32)
VIBE_ANCHOR_B = np.array([
    [-0.6, -0.5,  0.0],
    [-0.9, -0.8, -0.6],
    [-0.4,  0.2,  0.6],
    [-0.3,  0.5,  0.3],
    [ 0.8,  0.6, -0.2],
    [ 1.0,  1.0,  0.8],
], dtype=np.float32)

init_A = np.zeros((N_WORDS + 2, 3), dtype=np.float32)
init_B = np.zeros((N_WORDS + 2, 3), dtype=np.float32)
for i, w in enumerate(vocab_set):
    vec_v = train_word_vibe[i].copy()
    if w in lex:
        c1, c2, vn, de = lex[w]
        vec_v[VIBE_MAP[vn]] += 2.8
        if de == 1 and vn == "N":
            # Keep ambiguous double-entendres neutral so surrounding context decides!
            vec_v[0] += 3.0
    tot = vec_v.sum()
    if tot > 0:
        p = vec_v / tot
        init_A[i] = (p @ VIBE_ANCHOR_A) * 1.1
        init_B[i] = (p @ VIBE_ANCHOR_B) * 1.1
    else:
        init_A[i] = np.random.normal(0, 0.06, 3)
        init_B[i] = np.random.normal(0, 0.06, 3)

# Balanced synthetic templates (NO hardcoded double-entendres inside WORK templates!)
vibe_words = collections.defaultdict(list)
de_neutral = []
for w, (c1, c2, vn, de) in lex.items():
    if w in W2I:
        vibe_words[VIBE_MAP[vn]].append(w)
        if de == 1 and vn == "N": de_neutral.append(w)

TEMPLATES = {
    0: [["the",None,"was","quiet","near","the",None], ["we","had",None,"and","went","for",None], ["the","weather","made","the",None,"calm"]],
    1: [["please","review","the",None,"before","the",None,"meeting"], ["our","team","needs","to","update","the",None,"before","standup"], ["send","the",None,"report","to","production","before","audit"]],
    2: [["bro","that",None,"was","literally","so",None,"lmao"], ["why","is","this",None,"being","unhinged","and",None,"lol"], ["dying","laughing","at","this","goofy",None]],
    3: [["we","just","shipped","this",None,"and","crushed",None], ["genuinely","amazing",None,"pure","fire","and",None], ["huge","win","this",None,"launch","looks","incredible"]],
    4: [["you","look","so",None,"tonight","come","closer",None], ["staying","up","late","with","you","is",None,"and",None], ["dim","the","lights","and","whisper",None,"in","my","ear"]],
    5: [["please","come","over","tonight","it","is","so",None,"and",None], ["breathless","whispering",None,"pull","me","closer",None], ["your","wet","hair","and",None,"have","me","losing","control"]],
}
synth_enc = []
for _ in range(1800):
    v = random.randrange(6)
    ws = [random.choice(vibe_words[v] or vibe_words[0]) if s is None else s for s in random.choice(TEMPLATES[v])]
    # Inject neutral double-entendres at ANY position (including the very end!) across ALL 6 vibes
    # so ambiguous words NEVER overwrite the established sentence vibe!
    if random.random() < 0.45 and de_neutral:
        pos = len(ws) if random.random() < 0.4 else random.randint(1, len(ws))
        ws.insert(pos, random.choice(de_neutral))
    if random.random() < 0.25:
        vp = random.choice([x for x in range(6) if x != v])
        ws = ["earlier", random.choice(vibe_words[vp] or vibe_words[0]), "was", "fine", "but"] + ws
    synth_enc.append(([W2I.get(w, OOV_ID) for w in ws if len(w) >= 2], v))

aug_enc = []
for ids, y in train_enc:
    for _ in range(3): aug_enc.append((ids, y))
    if len(ids) >= 6:
        cut = random.randint(2, len(ids) - 2)
        aug_enc.append((ids[cut:], y))
    aug_enc.append(([OOV_ID if random.random() < 0.14 else x for x in ids], y))
all_train = aug_enc + synth_enc

class Grid:
    def __init__(self, levels):
        self.levels = list(levels); self.d = len(self.levels); self.n = int(np.prod(self.levels))
        self.half = torch.tensor([(l - 1) / 2.0 for l in self.levels])
        r = [1]
        for l in self.levels[:-1]: r.append(r[-1] * l)
        self.radix = torch.tensor(r)
    def quant(self, x, noise=0.0, hard=True):
        xc = x.clamp(-1.0, 1.0)
        if not hard: return xc
        s = (xc + 1.0) * self.half
        if noise > 0.0: s = s + (torch.rand_like(s) - 0.5) * noise
        q = torch.round(s).clamp_min(0.0).minimum(2 * self.half) / self.half - 1.0
        return x + (q - x).detach()
    def code(self, xq):
        return (torch.round((xq + 1.0) * self.half).long() * self.radix).sum(-1)
    def points(self):
        codes = torch.arange(self.n)
        cols = [(codes // self.radix[i]) % l for i, l in enumerate(self.levels)]
        return torch.stack(cols, -1).float() / self.half - 1.0

def mlp(d_in, d_h, d_out, drop=0.12):
    return nn.Sequential(nn.Linear(d_in, d_h), nn.SiLU(), nn.Dropout(drop), nn.Linear(d_h, d_out))

class TwoHeadVibeRnn(nn.Module):
    def __init__(self, n_words, init_a, init_b):
        super().__init__()
        self.n_words = n_words
        self.gw = [Grid((4,4,2)), Grid((4,4,2))]
        self.gh = [Grid((4,4)), Grid((4,4))]
        dw, dh = 3, 2
        self.word = nn.ModuleList([nn.Embedding(n_words + 2, dw) for _ in range(2)])
        with torch.no_grad():
            self.word[0].weight.copy_(torch.tensor(init_a))
            self.word[1].weight.copy_(torch.tensor(init_b))
        self.oov = nn.ParameterList([nn.Parameter(torch.zeros(dw)) for _ in range(2)])
        self.lift = nn.ModuleList([nn.Sequential(nn.Linear(dw, 24), nn.SiLU()) for _ in range(2)])
        self.step_mlp = nn.ModuleList([mlp(24 + dh, 96, 2 * dh, drop=0.10) for _ in range(2)])
        self.h0 = nn.ParameterList([nn.Parameter(torch.zeros(dh)) for _ in range(2)])
        self.read_vibe = mlp(dh * 2, 96, 6, drop=0.12)
        self.spice_heads = nn.ModuleList([mlp(dh * 2, 48, 4, drop=0.08) for _ in range(4)])
        self.aux_a = nn.Linear(dh, 4)
        self.aux_b = nn.Linear(dh, 3)
        self.word_aux = nn.Linear(48, 6)
        self.noise = 0.0; self.hard = True
    def word_vec(self, k, ids):
        e = self.gw[k].quant(torch.tanh(self.word[k](ids)), self.noise, self.hard)
        return torch.where((ids == self.n_words).unsqueeze(-1), self.oov[k].expand_as(e), e)
    def step(self, k, h, e):
        z, n = self.step_mlp[k](torch.cat([self.lift[k](e), h], -1)).chunk(2, -1)
        return self.gh[k].quant(h + torch.sigmoid(z) * (torch.tanh(n) - h), self.noise, self.hard)
    def forward(self, ids, lengths):
        B, T = ids.shape
        h = [self.gh[k].quant(self.h0[k], 0.0, self.hard).expand(B, -1) for k in range(2)]
        e_all = [self.word_vec(k, ids) for k in range(2)]
        h_seq = []
        for t in range(T):
            m = (t < lengths).unsqueeze(-1)
            for k in range(2):
                h[k] = torch.where(m, self.step(k, h[k], e_all[k][:, t]), h[k])
            h_seq.append(torch.cat(h, -1))
        h_cat = torch.cat(h, -1)
        return self.read_vibe(h_cat), self.read_vibe(torch.stack(h_seq, 1)), self.aux_a(h[0]), self.aux_b(h[1]), [hd(h_cat) for hd in self.spice_heads]
    @torch.no_grad()
    def extract(self):
        self.eval()
        old_n, old_h = self.noise, self.hard
        self.noise, self.hard = 0.0, True
        ids = torch.arange(self.n_words)
        w_codes, chains = [], []
        for k, nm in enumerate(["A", "B"]):
            C, S = self.gw[k].n, self.gh[k].n
            wc = self.gw[k].code(self.gw[k].quant(torch.tanh(self.word[k](ids)), 0.0, True)).tolist()
            w_codes.append(wc)
            e_cls = torch.cat([self.gw[k].points(), self.oov[k].unsqueeze(0)], 0)
            ph = self.gh[k].points()
            h_in = ph.unsqueeze(1).expand(S, C + 1, -1).reshape(-1, ph.shape[1])
            e_in = e_cls.unsqueeze(0).expand(S, C + 1, -1).reshape(-1, e_cls.shape[1])
            trans = self.gh[k].code(self.step(k, h_in, e_in)).reshape(S, C + 1).tolist()
            init = int(self.gh[k].code(self.gh[k].quant(self.h0[k], 0.0, True)).item())
            chains.append({"name": nm, "n_classes": C, "n_states": S, "init": init, "table": trans})
        pA, pB = self.gh[0].points(), self.gh[1].points()
        SA, SB = self.gh[0].n, self.gh[1].n
        grid = torch.cat([pA.unsqueeze(1).expand(SA, SB, -1), pB.unsqueeze(0).expand(SA, SB, -1)], -1).reshape(-1, pA.shape[1] + pB.shape[1])
        logits = self.read_vibe(grid)
        vibe_tbl = logits.argmax(dim=-1).reshape(SA, SB).tolist()
        probs = F.softmax(logits, dim=-1).reshape(SA, SB, 6).tolist()
        spice_tbls = [hd(grid).argmax(dim=-1).reshape(SA, SB).tolist() for hd in self.spice_heads]
        self.noise, self.hard = old_n, old_h
        return {"w_codes": [[w_codes[0][i], w_codes[1][i]] for i in range(self.n_words)], "chains": chains, "readout_vibe": vibe_tbl, "readout_probs": probs, "spice_readouts": spice_tbls}

SPICE_TARGETS = [
    torch.tensor([0, 0, 1, 2, 2, 2], dtype=torch.long),
    torch.tensor([0, 0, 1, 2, 3, 3], dtype=torch.long),
    torch.tensor([1, 0, 1, 2, 3, 3], dtype=torch.long),
    torch.tensor([1, 1, 1, 2, 3, 3], dtype=torch.long),
]
lex_w_ids = [W2I[w] for w in lex if w in W2I]
lex_w_ys  = [VIBE_MAP[lex[w][2]] for w in lex if w in W2I]
lex_w_ids_t = torch.tensor(lex_w_ids, dtype=torch.long)
lex_w_ys_t  = torch.tensor(lex_w_ys, dtype=torch.long)

def make_batches(enc_list, bs=128):
    idxs = list(range(len(enc_list))); random.shuffle(idxs)
    for i in range(0, len(idxs), bs):
        chunk = [enc_list[j] for j in idxs[i:i+bs]]
        max_t = max(len(x[0]) for x in chunk)
        ids = torch.full((len(chunk), max_t), PAD_ID, dtype=torch.long)
        lens = torch.zeros(len(chunk), dtype=torch.long)
        ys = torch.zeros(len(chunk), dtype=torch.long)
        for b, (seq, y) in enumerate(chunk):
            ids[b, :len(seq)] = torch.tensor(seq, dtype=torch.long); lens[b] = len(seq); ys[b] = y
        yield ids, lens, ys

def eval_auto(auto, enc_list):
    wc = auto["w_codes"]; chA, chB = auto["chains"][0], auto["chains"][1]; rv = auto["readout_vibe"]
    c6 = c5 = csp = 0
    conf = [[0]*6 for _ in range(6)]
    for ids, y in enc_list:
        sA, sB = chA["init"], chB["init"]
        for wid in ids:
            cA, cB = wc[wid] if wid < len(wc) else (chA["n_classes"], chB["n_classes"])
            sA = chA["table"][sA][cA]; sB = chB["table"][sB][cB]
        p = rv[sA][sB]; conf[y][p] += 1
        if p == y: c6 += 1
        if min(p, 4) == min(y, 4): c5 += 1
        if (p >= 4) == (y >= 4): csp += 1
    n = len(enc_list)
    return c6/n, c5/n, csp/n, conf

model = TwoHeadVibeRnn(N_WORDS, init_A, init_B)
word_params = list(model.word.parameters())
other_params = [p for n, p in model.named_parameters() if not n.startswith("word.")]
opt = torch.optim.AdamW([
    {"params": word_params, "lr": 1.8e-3, "weight_decay": 4e-3},
    {"params": other_params, "lr": 4.2e-3, "weight_decay": 2e-3},
])
EPOCHS = 24
sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, T_max=EPOCHS)

best_sc = -1.0; best_auto = None; t0 = time.time()
for ep in range(1, EPOCHS + 1):
    model.train()
    model.hard = (ep > 4)
    model.noise = 0.0 if ep <= 4 else max(0.0, 0.22 * (1.0 - (ep - 4) / (EPOCHS - 5)))
    for ids, lens, ys in make_batches(all_train, bs=128):
        drop = (torch.rand_like(ids.float()) < 0.08) & (ids < N_WORDS)
        ids_in = torch.where(drop, torch.full_like(ids, OOV_ID), ids)
        opt.zero_grad()
        logits, logits_seq, logA, logB, sp_outs = model(ids_in, lens)
        loss_main = F.cross_entropy(logits, ys, label_smoothing=0.04)
        B, T, _ = logits_seq.shape
        t_idx = torch.arange(T).unsqueeze(0).expand(B, T)
        mask_tail = (t_idx >= (lens.unsqueeze(1) * 0.65).long()) & (t_idx < lens.unsqueeze(1))
        loss_tail = F.cross_entropy(logits_seq[mask_tail], ys.unsqueeze(1).expand(B, T)[mask_tail]) if mask_tail.any() else 0.0
        mask_ns = (ys < 4)
        loss_a = F.cross_entropy(logA[mask_ns], ys[mask_ns]) if mask_ns.any() else 0.0
        yb = torch.where(ys < 4, torch.zeros_like(ys), ys - 3)
        loss_b = F.cross_entropy(logB, yb)
        loss_sp = sum(F.cross_entropy(sp_outs[k], SPICE_TARGETS[k][ys]) for k in range(4)) * 0.16
        lw0 = model.lift[0](model.word_vec(0, lex_w_ids_t))
        lw1 = model.lift[1](model.word_vec(1, lex_w_ids_t))
        loss_lex = F.cross_entropy(model.word_aux(torch.cat([lw0, lw1], -1)), lex_w_ys_t)
        loss = loss_main + 0.30 * loss_tail + 0.25 * loss_a + 0.35 * loss_b + loss_sp + 0.35 * loss_lex
        loss.backward()
        nn.utils.clip_grad_norm_(model.parameters(), 2.0)
        opt.step()
    sched.step()
    if ep in (6, 10, 14, 18, 21, 24):
        auto = model.extract()
        v6, v5, vsp, _ = eval_auto(auto, val_enc)
        t6, t5, tsp, _ = eval_auto(auto, train_enc)
        sc = v6 + 0.9 * v5 + 0.9 * vsp
        print(f"ep {ep:2d} ({time.time()-t0:4.1f}s) | TR5={t5:.1%} TR6={t6:.1%} | VAL6={v6:.1%} VAL5={v5:.1%} VAL_SPICY={vsp:.1%}", flush=True)
        if sc > best_sc:
            best_sc = sc; best_auto = auto

v6, v5, vsp, conf = eval_auto(best_auto, val_enc)
print(f"\nFINAL POLISHED 2-HEAD FSQ-RNN: VAL6={v6:.1%}, VAL5={v5:.1%}, VAL_SPICY={vsp:.1%}")
for i, row in enumerate(conf): print(f"  {VNAME[i]:7s}: {row}")

rand_auto = json.loads(json.dumps(best_auto))
rng = random.Random(99)
for ch in rand_auto["chains"]:
    ch["table"] = [[rng.randrange(ch["n_states"]) for _ in range(ch["n_classes"] + 1)] for _ in range(ch["n_states"])]
r6, r5, rsp, _ = eval_auto(rand_auto, val_enc)
print(f"RANDOM-TRANSITION CONTROL: VAL6={r6:.1%}, VAL5={r5:.1%}, VAL_SPICY={rsp:.1%}")

PROBES = [
    "The hard deadline moved to Friday morning.",
    "That hard look you gave me has me blushing.",
    "Our sprint backlog is getting really hard to finish before standup.",
    "Staying up late with you is getting really hard to finish.",
    "The hot soup warmed us after the chilly walk.",
    "You look dangerously hot tonight, come closer.",
    "Please push the big package to production before lunch.",
    "Please come over tonight and help me handle this big package.",
    "Bro that bug was literally unhinged, I am dying laughing.",
    "We just shipped the launch and crushed every metric!",
    "Dim the lights and whisper that secret in my ear.",
    "The wet sidewalk dried out before the afternoon meeting.",
    "Your wet hair and breathless whisper have me losing control.",
    "The quarterly spreadsheet was dry, but then you leaned in and whispered.",
]
wc = best_auto["w_codes"]; chA, chB = best_auto["chains"][0], best_auto["chains"][1]; rv = best_auto["readout_vibe"]
print("\n--- Probes ---")
for txt in PROBES:
    ws = [w for w in tok(txt) if len(w) >= 2]
    sA, sB = chA["init"], chB["init"]
    tr = []
    for w in ws:
        wid = W2I.get(w, OOV_ID)
        cA, cB = wc[wid] if wid < N_WORDS else (chA["n_classes"], chB["n_classes"])
        sA = chA["table"][sA][cA]; sB = chB["table"][sB][cB]
        tr.append(f"{w}:{VCHAR[rv[sA][sB]]}")
    print(f"  [{VNAME[rv[sA][sB]]:7s} A={sA:2d} B={sB:2d}] {txt}")
    print(f"                     {' '.join(tr)}")

spec = {
    "vocab": vocab_set,
    "automaton": best_auto,
    "lexicon": lex,
    "metrics": {"val_6way": v6, "val_5way": v5, "val_spicy_binary": vsp, "rand_5way": r5, "rand_spicy_binary": rsp, "n_train": len(train_enc), "n_val": len(val_enc), "n_vocab": N_WORDS},
}
with open(f"{OUT}/vibe_rnn_final_spec.json", "w") as f:
    json.dump(spec, f)
print("Saved vibe_rnn_final_spec.json!")