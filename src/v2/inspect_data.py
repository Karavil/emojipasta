import glob, json, collections
import os; d = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "data")
sents = []
for b in sorted(glob.glob(f"{d}/batch_*.json")):
    sents.extend(json.load(open(b)))
lex = {}
for lx in sorted(glob.glob(f"{d}/lex_*.json")):
    lex.update(json.load(open(lx)))
print("Total sentences:", len(sents))
cp = json.load(open(f"{d}/batch_flirty_contrast_pairs.json"))
print("Sample contrast pairs:")
for r in cp[:6]: print(" ", r)
er = json.load(open(f"{d}/batch_erotic_subtle_1.json"))
print("Sample subtle erotic:")
for r in er[:4]: print(" ", r)
des = [(k, v) for k, v in lex.items() if v[3] == 1]
print("Total double_entendre words in lexicon:", len(des))
for k, v in des[:25]: print(" ", k, v)
cc = collections.Counter(v[0] for v in lex.values())
print("Top innocent concepts in lexicon:", cc.most_common(15))
vc = collections.Counter(v[2] for v in lex.values())
print("Vibe nudges in lexicon:", vc)