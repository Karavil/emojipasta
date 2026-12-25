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

random.seed(42)
np.random.seed(42)
torch.manual_seed(42)

raw_sents = []
for b in sorted(glob.glob(f"{DATA}/batch_*.json")):
    raw_sents.extend(json.load(open(b)))

lex = {}
for lx in sorted(glob.glob(f"{DATA}/lex_*.json")):
    lex.update(json.load(open(lx)))

VIBE_MAP = {"N": 0, "W": 1, "S": 2, "H": 3, "F": 4, "E": 5}
VNAME = ["NEUTRAL", "WORK", "SILLY", "HYPE", "FLIRTY", "SPICY"]

def tok(s):
    return re.findall(r"[a-z]+", s.lower())

corpus_counts = collections.Counter()
for r in raw_sents:
    for w in tok(r["t"]):
        if 2 <= len(w) <= 18:
            corpus_counts[w] += 1

g10k = [w.strip().lower() for w in open(f"{DATA}/google10k.txt") if w.strip().isalpha() and 2 <= len(w.strip()) <= 18]

# 4,200-word vocabulary: all 1,592 GPT-scored lexicon words + all corpus words + top English words
vocab_set = []
seen = set()
for w in list(lex.keys()) + [w for w, _ in corpus_counts.most_common()] + g10k:
    if w not in seen and w.isalpha() and 2 <= len(w) <= 18:
        seen.add(w)
        vocab_set.append(w)
    if len(vocab_set) >= 4200:
        break

W2I = {w: i for i, w in enumerate(vocab_set)}
N_WORDS = len(vocab_set)
OOV_ID = N_WORDS
PAD_ID = N_WORDS + 1

# Stratified train/val split (85% train, 15% held-out real val = ~162 unseen sentences)
by_v = collections.defaultdict(list)
for r in raw_sents:
    by_v[int(r["v"])].append(r)
train_sents, val_sents = [], []
for v, items in sorted(by_v.items()):
    random.shuffle(items)
    nv = max(20, int(len(items) * 0.15))
    val_sents.extend(items[:nv])
    train_sents.extend(items[nv:])
random.shuffle(train_sents)
random.shuffle(val_sents)
print(f"Vocab={N_WORDS}, Train real={len(train_sents)}, Held-out val real={len(val_sents)}", flush=True)

def encode_sent(r):
    ws = [w for w in tok(r["t"]) if len(w) >= 2]
    if not ws: return None
    return ([W2I.get(w, OOV_ID) for w in ws], int(r["v"]))

val_enc = [x for x in (encode_sent(r) for r in val_sents) if x]
train_enc = [x for x in (encode_sent(r) for r in train_sents) if x]

# Lexicon-grounded synthetic sentences (compact, balanced, NO val leakage)
vibe_words = collections.defaultdict(list)
for w, (c1, c2, vn, de) in lex.items():
    if w in W2I:
        vibe_words[VIBE_MAP[vn]].append(w)

TEMPLATES = {
    0: [["the",None,"was","quiet","near","the",None], ["we","grabbed",None,"and","went","for",None], ["just","checking",None,"before",None]],
    1: [["please","review","the",None,"before","the",None,"meeting"], ["our","team","needs","to","fix","the",None,"and",None,"deadline"], ["send","the",None,"report","for",None,"sync"]],
    2: [["bro","that",None,"was","literally","so",None,"lmao"], ["why","is","this",None,"being","unhinged","and",None], ["actually","crying","laughing","at","this",None,"clown",None]],
    3: [["we","just","shipped","this",None,"and","crushed",None], ["genuinely","amazing",None,"pure","fire","and",None], ["huge","win","this",None,"looks","incredible",None]],
    4: [["you","look","so",None,"tonight","come","closer",None], ["cannot","stop","blushing","about","your",None,"and",None], ["dim","the","lights","and","stay","for",None,"tonight"]],
    5: [["please","come","over","tonight","it","is","so",None,"and",None], ["breathless","whispering",None,"pull","me","closer",None], ["keep","going",None,"and",None,"losing","control"]],
}

synth_enc = []
for _ in range(1100):
    v = random.randrange(6)
    tmpl = random.choice(TEMPLATES[v])
    pool = vibe_words[v] or vibe_words[0]
    ws = [random.choice(pool) if s is None else s for s in tmpl]
    if random.random() < 0.25:
        v_pre = random.choice([x for x in range(6) if x != v])
        pre_pool = vibe_words[v_pre] or vibe_words[0]
        ws = ["earlier", random.choice(pre_pool), "was", random.choice(pre_pool), "but"] + ws
    ids = [W2I.get(w, OOV_ID) for w in ws if len(w) >= 2]
    synth_enc.append((ids, v))

aug_enc = []
for ids, y in train_enc:
    for _ in range(3):
        aug_enc.append((ids, y))
    if len(ids) >= 6:
        cut = random.randint(2, len(ids) - 2)
        aug_enc.append((ids[cut:], y))
    aug_enc.append(([OOV_ID if random.random() < 0.12 else x for x in ids], y))

all_train = aug_enc + synth_enc
print(f"Total train sequences: {len(all_train)}", flush=True)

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

    def quant(self, x, noise=0.0, hard=True):
        xc = x.clamp(-1.0, 1.0)
        if not hard: return xc
        s = (xc + 1.0) * self.half
        if noise > 0.0: s = s + (torch.rand_like(s) - 0.5) * noise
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
    return nn.Sequential(nn.Linear(d_in, d_h), nn.SiLU(), nn.Linear(d_h, d_out))

class TwoHeadVibeRnn(nn.Module):
    def __init__(self, n_words, w_levels=(4,4,2), h_levels=(4,4), emb_dim=24, hidden=96):
        super().__init__()
        self.n_words = n_words
        self.gw = [Grid(w_levels), Grid(w_levels)]   # 32 classes/head -> 1,024 joint word clusters
        self.gh = [Grid(h_levels), Grid(h_levels)]   # 16 states/head  -> 256 joint hidden states
        dw, dh = self.gw[0].d, self.gh[0].d
        self.word = nn.ModuleList([nn.Embedding(n_words + 2, dw) for _ in range(2)])
        for e in self.word: nn.init.normal_(e.weight, std=0.45)
        self.oov = nn.ParameterList([nn.Parameter(torch.zeros(dw)) for _ in range(2)])
        self.lift = nn.ModuleList([nn.Sequential(nn.Linear(dw, emb_dim), nn.SiLU()) for _ in range(2)])
        self.step_mlp = nn.ModuleList([mlp(emb_dim + dh, hidden, 2 * dh) for _ in range(2)])
        self.h0 = nn.ParameterList([nn.Parameter(torch.zeros(dh)) for _ in range(2)])
        # Joint 6-way vibe readout + dedicated per-spice-level calibrated heads!
        self.read_vibe = mlp(dh * 2, 96, 6)
        # 4 spice-level learned firing-intensity heads (mild, cheeky, spicy, unhinged) -> 4 emoji-heat classes each!
        # Heat 0=chill/work, 1=silly/playful, 2=hype/cheeky, 3=flirty/erotic
        self.spice_heads = nn.ModuleList([mlp(dh * 2, 48, 4) for _ in range(4)])
        self.aux_a = nn.Linear(dh, 4)
        self.aux_b = nn.Linear(dh, 3)
        self.word_aux = nn.Linear(emb_dim * 2, 6)
        self.noise = 0.0
        self.hard = True

    def word_vec(self, k, ids):
        e = self.gw[k].quant(torch.tanh(self.word[k](ids)), self.noise, self.hard)
        is_oov = (ids == self.n_words).unsqueeze(-1)
        return torch.where(is_oov, self.oov[k].expand_as(e), e)

    def step(self, k, h, e):
        out = self.step_mlp[k](torch.cat([self.lift[k](e), h], -1))
        z, n = out.chunk(2, -1)
        return self.gh[k].quant(h + torch.sigmoid(z) * (torch.tanh(n) - h), self.noise, self.hard)

    def forward(self, ids, lengths):
        B, T = ids.shape
        h = [self.gh[k].quant(self.h0[k], 0.0, self.hard).expand(B, -1) for k in range(2)]
        e_all = [self.word_vec(k, ids) for k in range(2)]
        h_seq = []
        for t in range(T):
            m = (t < lengths).unsqueeze(-1)
            for k in range(2):
                h_new = self.step(k, h[k], e_all[k][:, t])
                h[k] = torch.where(m, h_new, h[k])
            h_seq.append(torch.cat(h, -1))
        h_cat = torch.cat(h, -1)
        h_seq_t = torch.stack(h_seq, 1)
        sp_outs = [hd(h_cat) for hd in self.spice_heads]
        return self.read_vibe(h_cat), self.read_vibe(h_seq_t), self.aux_a(h[0]), self.aux_b(h[1]), sp_outs

    @torch.no_grad()
    def extract(self):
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
        return {
            "w_codes": [[w_codes[0][i], w_codes[1][i]] for i in range(self.n_words)],
            "chains": chains,
            "readout_vibe": vibe_tbl,
            "readout_probs": probs,
            "spice_readouts": spice_tbls,
        }

def make_batches(enc_list, bs=128, shuffle=True):
    idxs = list(range(len(enc_list)))
    if shuffle: random.shuffle(idxs)
    for i in range(0, len(idxs), bs):
        chunk = [enc_list[j] for j in idxs[i:i+bs]]
        max_t = max(len(x[0]) for x in chunk)
        ids = torch.full((len(chunk), max_t), PAD_ID, dtype=torch.long)
        lens = torch.zeros(len(chunk), dtype=torch.long)
        ys = torch.zeros(len(chunk), dtype=torch.long)
        for b, (seq, y) in enumerate(chunk):
            ids[b, :len(seq)] = torch.tensor(seq, dtype=torch.long)
            lens[b] = len(seq)
            ys[b] = y
        yield ids, lens, ys

# Ground-truth target mapping for each of the 4 spice-level heads from sentence vibe y in 0..5:
# Heat outputs: 0=calm/work, 1=silly/goofy, 2=hype/cheeky, 3=flirty/erotic
#   Level 0 (Mild):     0->0, 1->0, 2->1, 3->2, 4->2, 5->2  (never crosses into explicit erotic heat=3!)
#   Level 1 (Cheeky):   0->0, 1->0, 2->1, 3->2, 4->3, 5->3  (flirty & spicy trigger heat=3, neutral/work stay clean!)
#   Level 2 (Spicy):    0->1, 1->0, 2->1, 3->2, 4->3, 5->3  (even casual leans playful; flirty/spicy -> max heat=3)
#   Level 3 (Unhinged): 0->1, 1->1, 2->1, 3->2, 4->3, 5->3  (every sentence fires unhinged energy!)
SPICE_TARGETS = [
    torch.tensor([0, 0, 1, 2, 2, 2], dtype=torch.long),
    torch.tensor([0, 0, 1, 2, 3, 3], dtype=torch.long),
    torch.tensor([1, 0, 1, 2, 3, 3], dtype=torch.long),
    torch.tensor([1, 1, 1, 2, 3, 3], dtype=torch.long),
]

lex_w_ids, lex_w_ys = [], []
for w, (c1, c2, vn, de) in lex.items():
    if w in W2I:
        lex_w_ids.append(W2I[w])
        lex_w_ys.append(VIBE_MAP[vn])
lex_w_ids_t = torch.tensor(lex_w_ids, dtype=torch.long)
lex_w_ys_t  = torch.tensor(lex_w_ys, dtype=torch.long)

def eval_auto(auto, enc_list):
    wc = auto["w_codes"]
    chA, chB = auto["chains"][0], auto["chains"][1]
    rv = auto["readout_vibe"]
    c6 = c5 = csp = 0
    conf = [[0]*6 for _ in range(6)]
    for ids, y in enc_list:
        sA, sB = chA["init"], chB["init"]
        for wid in ids:
            cA, cB = wc[wid] if wid < len(wc) else (chA["n_classes"], chB["n_classes"])
            sA = chA["table"][sA][cA]
            sB = chB["table"][sB][cB]
        p = rv[sA][sB]
        conf[y][p] += 1
        if p == y: c6 += 1
        if min(p, 4) == min(y, 4): c5 += 1
        if (p >= 4) == (y >= 4): csp += 1
    n = len(enc_list)
    return c6/n, c5/n, csp/n, conf

model = TwoHeadVibeRnn(N_WORDS, w_levels=(4,4,2), h_levels=(4,4), emb_dim=24, hidden=96)
opt = torch.optim.AdamW(model.parameters(), lr=4.5e-3, weight_decay=2e-4)
EPOCHS = 32
sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, T_max=EPOCHS)

best_score = -1.0
best_auto = None
t0 = time.time()
for ep in range(1, EPOCHS + 1):
    model.train()
    model.hard = (ep > 5)
    model.noise = 0.0 if ep <= 5 else max(0.0, 0.28 * (1.0 - (ep - 5) / (EPOCHS - 7)))
    tot = 0.0; nb = 0
    for ids, lens, ys in make_batches(all_train, bs=128, shuffle=True):
        opt.zero_grad()
        logits, logits_seq, logA, logB, sp_outs = model(ids, lens)
        loss_main = F.cross_entropy(logits, ys, label_smoothing=0.04)
        B, T, _ = logits_seq.shape
        t_idx = torch.arange(T).unsqueeze(0).expand(B, T)
        mask_tail = (t_idx >= (lens.unsqueeze(1) * 0.65).long()) & (t_idx < lens.unsqueeze(1))
        loss_tail = F.cross_entropy(logits_seq[mask_tail], ys.unsqueeze(1).expand(B, T)[mask_tail]) if mask_tail.any() else 0.0
        mask_nonsp = (ys < 4)
        loss_a = F.cross_entropy(logA[mask_nonsp], ys[mask_nonsp]) if mask_nonsp.any() else 0.0
        yb = torch.where(ys < 4, torch.zeros_like(ys), ys - 3)
        loss_b = F.cross_entropy(logB, yb)
        loss_sp = sum(F.cross_entropy(sp_outs[k], SPICE_TARGETS[k][ys]) for k in range(4)) * 0.12
        lw0 = model.lift[0](model.word_vec(0, lex_w_ids_t))
        lw1 = model.lift[1](model.word_vec(1, lex_w_ids_t))
        loss_lex = F.cross_entropy(model.word_aux(torch.cat([lw0, lw1], -1)), lex_w_ys_t)
        loss = loss_main + 0.30 * loss_tail + 0.25 * loss_a + 0.35 * loss_b + loss_sp + 0.22 * loss_lex
        loss.backward()
        nn.utils.clip_grad_norm_(model.parameters(), 2.0)
        opt.step()
        tot += loss.item(); nb += 1
    sched.step()
    if ep in (5, 10, 15, 20, 24, 28, 30, 32):
        model.eval()
        auto = model.extract()
        v6, v5, vsp, _ = eval_auto(auto, val_enc)
        t6, t5, tsp, _ = eval_auto(auto, train_enc)
        uA = len({x[0] for x in auto["w_codes"]})
        uB = len({x[1] for x in auto["w_codes"]})
        uP = len({tuple(x) for x in auto["w_codes"]})
        sc = v6 + 0.6 * v5 + 0.5 * vsp
        print(f"ep {ep:2d} ({time.time()-t0:4.1f}s) | loss={tot/nb:.3f} | TR6={t6:.1%} TR5={t5:.1%} | VAL6={v6:.1%} VAL5={v5:.1%} VAL_SPICY={vsp:.1%} | C={uA},{uB} ({uP}p)", flush=True)
        if ep > 5 and sc > best_score:
            best_score = sc
            best_auto = auto

v6, v5, vsp, conf = eval_auto(best_auto, val_enc)
print(f"\nBEST 2-HEAD FSQ-RNN AUTOMATON (extracted exact tables): VAL6={v6:.1%}, VAL5={v5:.1%}, VAL_SPICY={vsp:.1%}", flush=True)
print("Confusion matrix (rows=true 0..5, cols=pred 0..5):")
for i, row in enumerate(conf):
    print(f"  {VNAME[i]:7s}: {row}")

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
print("\n--- Live 2-Head Automaton Probes ---")
wc = best_auto["w_codes"]
chA, chB = best_auto["chains"][0], best_auto["chains"][1]
rv = best_auto["readout_vibe"]
for txt in PROBES:
    ws = [w for w in tok(txt) if len(w) >= 2]
    sA, sB = chA["init"], chB["init"]
    tr = []
    for w in ws:
        wid = W2I.get(w, OOV_ID)
        cA, cB = wc[wid] if wid < N_WORDS else (chA["n_classes"], chB["n_classes"])
        sA = chA["table"][sA][cA]
        sB = chB["table"][sB][cB]
        tr.append(f"{w}:{VNAME[rv[sA][sB]][0]}")
    print(f"  [{VNAME[rv[sA][sB]]:7s} A={sA:2d} B={sB:2d}] {txt}")
    print(f"                     {' '.join(tr)}")

spec = {
    "vocab": vocab_set,
    "automaton": best_auto,
    "lexicon": lex,
    "metrics": {"val_6way": v6, "val_5way": v5, "val_spicy_binary": vsp, "n_train": len(train_enc), "n_val": len(val_enc), "n_vocab": N_WORDS},
}
with open(f"{OUT}/vibe_rnn_2head_spec.json", "w") as f:
    json.dump(spec, f)
print("Saved spec cleanly!", flush=True)