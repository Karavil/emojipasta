import collections, glob, json, math, os, random, re, time
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

WORK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA = f"{WORK}/data"
OUT  = f"{WORK}/model"
os.makedirs(OUT, exist_ok=True)

random.seed(42)
np.random.seed(42)
torch.manual_seed(42)

# ---------------------------------------------------------------------------
# 1. Load GPT-distilled corpus + scored 3,200-word lexicon
# ---------------------------------------------------------------------------
raw_sents = []
for b in sorted(glob.glob(f"{DATA}/batch_*.json")):
    raw_sents.extend(json.load(open(b)))

lex = {}
for lx in sorted(glob.glob(f"{DATA}/lex_*.json")):
    lex.update(json.load(open(lx)))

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
C2I = {c: i for i, c in enumerate(CONCEPTS)}
VIBE_MAP = {"N": 0, "W": 1, "S": 2, "H": 3, "F": 4, "E": 5}

# Build clean vocabulary: every word in lexicon + every word occurring in corpus (>=1 time) + common English stop/function words
def tok(s):
    return re.findall(r"[a-z]+", s.lower())

corpus_counts = collections.Counter()
for r in raw_sents:
    for w in tok(r["t"]):
        if 2 <= len(w) <= 18:
            corpus_counts[w] += 1

g10k = [w.strip().lower() for w in open(f"{DATA}/google10k.txt") if w.strip().isalpha() and 2 <= len(w.strip()) <= 18]

# Prioritize: all lexicon words + all corpus words + top common words up to 3,800 words
vocab_set = []
seen = set()
for w in list(lex.keys()) + [w for w, _ in corpus_counts.most_common()] + g10k:
    if w not in seen and w.isalpha() and 2 <= len(w) <= 18:
        seen.add(w)
        vocab_set.append(w)
    if len(vocab_set) >= 3800:
        break

W2I = {w: i for i, w in enumerate(vocab_set)}
N_WORDS = len(vocab_set)
OOV_ID = N_WORDS
PAD_ID = N_WORDS + 1
print(f"Vocab size: {N_WORDS} (lexicon={len(lex)}, corpus_unique={len(corpus_counts)})")

# ---------------------------------------------------------------------------
# 2. Build held-out split BEFORE augmenting so validation is 100% honest!
# ---------------------------------------------------------------------------
shuffled = list(raw_sents)
random.shuffle(shuffled)
n_val = max(120, int(len(shuffled) * 0.18))
val_sents = shuffled[:n_val]
train_sents = shuffled[n_val:]
print(f"Split: train={len(train_sents)} real sentences, val={len(val_sents)} held-out real sentences")

# Map each sentence to token IDs + vibe target + per-token hit mask
def encode_sent(r):
    ws = tok(r["t"])
    ids = [W2I.get(w, OOV_ID) for w in ws if len(w) >= 2]
    if not ids: return None
    hit_map = {w: C2I.get(c, 0) for w, c in r.get("w", [])}
    c_targets = [hit_map.get(w, 0) for w in ws if len(w) >= 2]
    return (ids, int(r["v"]), c_targets)

val_enc = [x for x in (encode_sent(r) for r in val_sents) if x]
train_enc = [x for x in (encode_sent(r) for r in train_sents) if x]

# Build synthetic compositional training sentences from the 1,592 GPT-scored lexicon words
# so the RNN generalizes across ALL 1,592+ words (not just the ~700 words in the 640 train sentences)!
# Also synthesize prefix-truncated & multi-clause mood-shift sentences so state transitions are rock-solid!
vibe_words = collections.defaultdict(list)
for w, (c1, c2, vn, de) in lex.items():
    if w in W2I:
        vibe_words[VIBE_MAP[vn]].append(w)

TEMPLATES = {
    0: [["this","is","a",None,"day","for",None], ["we","should","check","the",None,"and",None,"soon"], ["just","talking","about",None,"and",None]],
    1: [["please","send","the",None,"before","the",None,"meeting"], ["our","team","needs","to","fix","the",None,"and",None,"today"], ["review","the",None,"for","this",None,"deadline"]],
    2: [["bro","that",None,"was","literally","so",None,"lmao"], ["why","is","this",None,"being","so",None,"right","now"], ["i","am","actually","crying","over","this",None,"and",None]],
    3: [["we","are","about","to",None,"this",None,"so","well"], ["this",None,"is","genuinely",None,"and","pure","magic"], ["lets","go","this",None,"looks",None]],
    4: [["you","look","so",None,"tonight","come","closer",None], ["cannot","stop","thinking","about","your",None,"and",None], ["stay","over","tonight","for",None,"and",None]],
    5: [["please","come","over","tonight","it","is","so",None,"and",None], ["i","want","you","so",None,"right","now",None], ["keep","going",None,"and",None,"do","not","stop"]],
}
synth_enc = []
for _ in range(2800):
    v = random.choices([0,1,2,3,4,5], weights=[1.0, 1.3, 1.3, 1.2, 1.6, 1.6])[0]
    tmpl = random.choice(TEMPLATES[v])
    pool = vibe_words[v] or vibe_words[0]
    ws = []
    for slot in tmpl:
        if slot is None:
            ws.append(random.choice(pool))
        else:
            ws.append(slot)
    # 25% chance: prepend a DIFFERENT-vibe prefix clause so the RNN learns to SHIFT state cleanly!
    if random.random() < 0.25:
        v_pre = random.choice([x for x in range(6) if x != v])
        pre_pool = vibe_words[v_pre] or vibe_words[0]
        pre = ["the", random.choice(pre_pool), "was", random.choice(pre_pool), "but"] 
        ws = pre + ws
    ids = [W2I.get(w, OOV_ID) for w in ws if len(w) >= 2]
    synth_enc.append((ids, v, [0]*len(ids)))

# Also add word-dropout & random-prefix augmentations of real train sentences
aug_enc = []
for ids, v, ct in train_enc:
    aug_enc.append((ids, v, ct))
    aug_enc.append((ids, v, ct))  # 2x weight on real sentences
    aug_enc.append((ids, v, ct))  # 3x weight on real sentences
    if len(ids) >= 6:
        # random suffix / prefix crop keeps state fast-reacting
        cut = random.randint(2, len(ids) - 2)
        aug_enc.append((ids[cut:], v, ct[cut:]))
    # OOV word dropout so OOV transition stays stable (identity-ish)
    dropped = [OOV_ID if (random.random() < 0.15) else x for x in ids]
    aug_enc.append((dropped, v, ct))

all_train = aug_enc + synth_enc
print(f"Total training sequences: {len(all_train)} (real+aug={len(aug_enc)}, synth={len(synth_enc)})")

# ---------------------------------------------------------------------------
# 3. Finite-Scalar-Quantized Discrete-State RNN (ShaperNet architecture)
#    Single recurrent head with S=24 discrete states (levels=[4, 6]) and
#    C=48 learned word classes (levels=[3, 4, 4])!
#    WAIT — let us check GSUB size for S=24, C=48:
#      - Tokenizer: 3,800 words -> ~55 KB in GSUB!
#      - Transition table: S * (C+1) = 24 * 49 = 1,176 rules -> ~18 KB in GSUB!!
#      - Contextual emission readout: (S=24) x (E_word=32 word-emotion bins) = 768 rules -> ~12 KB!!
#    Wait: we can go EVEN RICHER without breaking Chrome/CoreText!
#    Let us use S=36 discrete recurrent states (levels=[3, 3, 4] -> 36 states)
#    and C=64 learned word classes (levels=[4, 4, 4] -> 64 classes)!
#      - Transition table: 36 * 65 = 2,340 rules (~35 KB in GSUB — tiny, instant shaping!)
#      - 36 discrete hidden states encode BOTH sentence vibe (6 vibes) AND intensity/momentum/ambiguity!
#      - Every hidden state s in 0..35 predicts a 6-way vibe distribution AND
#        4 spice-specific readout actions!
# ---------------------------------------------------------------------------

class Grid:
    def __init__(self, levels):
        self.levels = list(levels)
        self.d = len(self.levels)
        self.n = int(np.prod(self.levels))
        self.half = torch.tensor([(l - 1) / 2.0 for l in self.levels])
        radix = [1]
        for l in self.levels[:-1]:
            radix.append(radix[-1] * l)
        self.radix = torch.tensor(radix)

    def quant(self, x, noise=0.0):
        xc = x.clamp(-1.0, 1.0)
        s = (xc + 1.0) * self.half
        if noise > 0.0:
            s = s + (torch.rand_like(s) - 0.5) * noise
        q = torch.round(s).clamp_min(0.0).minimum(2 * self.half) / self.half - 1.0
        return x + (q - x).detach()

    def code(self, xq):
        idx = torch.round((xq + 1.0) * self.half).long()
        return (idx * self.radix).sum(-1)

    def points(self):
        codes = torch.arange(self.n)
        cols = [(codes // self.radix[i]) % l for i, l in enumerate(self.levels)]
        idx = torch.stack(cols, -1).float()
        return idx / self.half - 1.0

def mlp(d_in, d_h, d_out):
    return nn.Sequential(nn.Linear(d_in, d_h), nn.SiLU(), nn.Linear(d_h, d_h), nn.SiLU(), nn.Linear(d_h, d_out))

class VibeFsqRnn(nn.Module):
    def __init__(self, n_words, w_levels=(4,4,4), h_levels=(3,3,4), emb_dim=32, hidden=160):
        super().__init__()
        self.n_words = n_words
        self.gw = Grid(w_levels)   # 64 learned word classes
        self.gh = Grid(h_levels)   # 36 discrete recurrent hidden states
        dw, dh = self.gw.d, self.gh.d
        self.word = nn.Embedding(n_words + 2, dw)
        nn.init.normal_(self.word.weight, std=0.35)
        self.oov = nn.Parameter(torch.zeros(dw))
        self.lift = nn.Sequential(nn.Linear(dw, emb_dim), nn.SiLU())
        self.step_mlp = mlp(emb_dim + dh, hidden, 2 * dh)
        self.h0 = nn.Parameter(torch.zeros(dh))
        # Readout from hidden state -> 6 vibes (0..5) + continuous spice-readiness score
        self.read_vibe = mlp(dh, 96, 6)
        # Also auxiliary word-vibe head directly on word class so word classes stay semantically clean!
        self.word_aux = nn.Linear(emb_dim, 6)
        self.noise = 0.0

    def word_vec(self, ids):
        e = self.gw.quant(torch.tanh(self.word(ids)), self.noise)
        is_oov = (ids == self.n_words).unsqueeze(-1)
        return torch.where(is_oov, self.oov.expand_as(e), e)

    def step(self, h, e):
        out = self.step_mlp(torch.cat([self.lift(e), h], -1))
        z, n = out.chunk(2, -1)
        h_next = h + torch.sigmoid(z) * (torch.tanh(n) - h)
        return self.gh.quant(h_next, self.noise)

    def forward(self, ids, lengths):
        B, T = ids.shape
        h = self.gh.quant(self.h0).expand(B, -1)
        e_all = self.word_vec(ids)
        hs = []
        for t in range(T):
            m = (t < lengths).unsqueeze(-1)
            h_new = self.step(h, e_all[:, t])
            h = torch.where(m, h_new, h)
            hs.append(h)
        h_seq = torch.stack(hs, 1)  # (B, T, dh)
        return self.read_vibe(h), self.read_vibe(h_seq), self.word_aux(self.lift(e_all))

    @torch.no_grad()
    def extract_automaton(self):
        old_n = self.noise
        self.noise = 0.0
        ids = torch.arange(self.n_words)
        w_codes = self.gw.code(self.gw.quant(torch.tanh(self.word(ids)))).tolist()
        C = self.gw.n
        S = self.gh.n
        e_cls = torch.cat([self.gw.points(), self.oov.unsqueeze(0)], 0)  # (C+1, dw)
        p_h = self.gh.points()  # (S, dh)
        h_in = p_h.unsqueeze(1).expand(S, C + 1, -1).reshape(-1, p_h.shape[1])
        e_in = e_cls.unsqueeze(0).expand(S, C + 1, -1).reshape(-1, e_cls.shape[1])
        trans = self.gh.code(self.step(h_in, e_in)).reshape(S, C + 1).tolist()
        init_state = int(self.gh.code(self.gh.quant(self.h0)).item())
        state_logits = self.read_vibe(p_h)
        state_probs = F.softmax(state_logits, dim=-1).tolist()
        state_vibe = state_logits.argmax(dim=-1).tolist()
        self.noise = old_n
        return {
            "n_classes": C,
            "n_states": S,
            "init_state": init_state,
            "w_codes": w_codes,
            "transition": trans,
            "state_vibe": state_vibe,
            "state_probs": state_probs,
        }

def make_batches(enc_list, bs=64, shuffle=True):
    idxs = list(range(len(enc_list)))
    if shuffle: random.shuffle(idxs)
    for i in range(0, len(idxs), bs):
        chunk = [enc_list[j] for j in idxs[i:i+bs]]
        max_t = max(len(x[0]) for x in chunk)
        ids = torch.full((len(chunk), max_t), PAD_ID, dtype=torch.long)
        lens = torch.zeros(len(chunk), dtype=torch.long)
        ys = torch.zeros(len(chunk), dtype=torch.long)
        for b, (seq, y, _) in enumerate(chunk):
            ids[b, :len(seq)] = torch.tensor(seq, dtype=torch.long)
            lens[b] = len(seq)
            ys[b] = y
        yield ids, lens, ys

# Precompute lexicon word-level vibe supervision tensor for auxiliary grounding!
lex_w_ids = []
lex_w_ys = []
for w, (c1, c2, vn, de) in lex.items():
    if w in W2I:
        lex_w_ids.append(W2I[w])
        lex_w_ys.append(VIBE_MAP[vn])
lex_w_ids_t = torch.tensor(lex_w_ids, dtype=torch.long)
lex_w_ys_t  = torch.tensor(lex_w_ys, dtype=torch.long)

model = VibeFsqRnn(N_WORDS, w_levels=(4,4,4), h_levels=(3,3,4), emb_dim=32, hidden=160)
opt = torch.optim.AdamW(model.parameters(), lr=3e-3, weight_decay=1e-4)
EPOCHS = 38
sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, T_max=EPOCHS)

def eval_exact_automaton(auto, enc_list):
    w_codes = auto["w_codes"]
    C = auto["n_classes"]
    trans = auto["transition"]
    init = auto["init_state"]
    sv = auto["state_vibe"]
    correct6 = 0
    correct_spicy = 0
    for ids, y, _ in enc_list:
        s = init
        for wid in ids:
            c = w_codes[wid] if wid < len(w_codes) else C
            s = trans[s][c]
        pred = sv[s]
        if pred == y: correct6 += 1
        if (pred >= 4) == (y >= 4): correct_spicy += 1
    return correct6 / len(enc_list), correct_spicy / len(enc_list)

best_val = 0.0
best_auto = None
t0 = time.time()
for ep in range(1, EPOCHS + 1):
    model.train()
    model.noise = max(0.0, 0.35 * (1.0 - ep / (EPOCHS * 0.85)))
    tot_loss = 0.0
    nb = 0
    for ids, lens, ys in make_batches(all_train, bs=64, shuffle=True):
        opt.zero_grad()
        logits_final, logits_seq, _ = model(ids, lens)
        loss_final = F.cross_entropy(logits_final, ys)
        # Light mid-sentence supervision on last 35% of tokens so state converges rapidly!
        B, T, _ = logits_seq.shape
        t_idx = torch.arange(T).unsqueeze(0).expand(B, T)
        mask_tail = (t_idx >= (lens.unsqueeze(1) * 0.65).long()) & (t_idx < lens.unsqueeze(1))
        if mask_tail.any():
            loss_mid = F.cross_entropy(logits_seq[mask_tail], ys.unsqueeze(1).expand(B, T)[mask_tail])
        else:
            loss_mid = 0.0
        # Auxiliary word-class semantic anchoring on the 1,592 GPT-scored lexicon words
        lex_logits = model.word_aux(model.lift(model.word_vec(lex_w_ids_t)))
        loss_lex = F.cross_entropy(lex_logits, lex_w_ys_t)
        loss = loss_final + 0.35 * loss_mid + 0.25 * loss_lex
        loss.backward()
        nn.utils.clip_grad_norm_(model.parameters(), 2.0)
        opt.step()
        tot_loss += loss.item()
        nb += 1
    sched.step()
    if ep in (1, 5, 10, 15, 20, 25, 30, 34, 38) or ep == EPOCHS:
        model.eval()
        auto = model.extract_automaton()
        v6, vsp = eval_exact_automaton(auto, val_enc)
        t6, tsp = eval_exact_automaton(auto, train_enc)
        used_c = len(set(auto["w_codes"]))
        used_s = len({auto["transition"][s][c] for s in range(auto["n_states"]) for c in range(auto["n_classes"]+1)})
        score = v6 + 0.5 * vsp
        print(f"ep {ep:2d} | loss={tot_loss/nb:.3f} | train6={t6:.1%} spicy={tsp:.1%} | VAL6={v6:.1%} VAL_SPICY={vsp:.1%} | usedC={used_c}/64 usedS={used_s}/36")
        if score > best_val:
            best_val = score
            best_auto = auto

print(f"Training done in {time.time()-t0:.1f}s")
# Compute exact metrics + contrast-pair accuracy on held-out val set!
v6, vsp = eval_exact_automaton(best_auto, val_enc)
print(f"BEST EXTRACTED AUTOMATON -> Held-out 6-way vibe acc: {v6:.1%}, Flirty/Spicy vs Innocent binary acc: {vsp:.1%}")

# Also check state behavior on iconic contrast pairs!
PROBE = [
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
]
VNAME = ["NEUTRAL","WORK","SILLY","HYPE","FLIRTY","SPICY"]
print("\n--- Live Extracted Automaton Probes (EXACT table that compiles into OpenType GSUB!) ---")
for s_txt in PROBE:
    ws = [w for w in tok(s_txt) if len(w) >= 2]
    st = best_auto["init_state"]
    trace = []
    for w in ws:
        wid = W2I.get(w, OOV_ID)
        c = best_auto["w_codes"][wid] if wid < N_WORDS else best_auto["n_classes"]
        st = best_auto["transition"][st][c]
        trace.append(f"{w}:{VNAME[best_auto["state_vibe"][st]][0]}")
    final_v = VNAME[best_auto["state_vibe"][st]]
    print(f"  [{final_v:7s} s={st:2d}] {s_txt}")
    print(f"             trace: {' '.join(trace)}")

# Save full model spec + vocab + lexicon for OpenType compiler!
spec = {
    "vocab": vocab_set,
    "automaton": best_auto,
    "lexicon": lex,
    "metrics": {"val_6way": v6, "val_spicy_binary": vsp, "n_train": len(train_enc), "n_val": len(val_enc), "n_vocab": N_WORDS},
}
with open(f"{OUT}/vibe_rnn_spec.json", "w") as f:
    json.dump(spec, f)
print("Saved spec:", f"{OUT}/vibe_rnn_spec.json")