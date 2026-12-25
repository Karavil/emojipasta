import base64, glob, io, json, os, re, shutil
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables.sbixStrike import Strike
from fontTools.ttLib.tables.sbixGlyph import Glyph as SbixGlyph
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.subset import Subsetter, Options
from PIL import Image
import uharfbuzz as hb

WORK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
EMOJI_DIR = f"{WORK}/assets/emojis_q80"
OUT_DIR = f"{WORK}/fonts/v1"
os.makedirs(OUT_DIR, exist_ok=True)

SLOTS = {
    "hard":       (["muscle"],             ["rock", "sweat_drops"],               ["rock", "eggplant", "weary"],            ["hot", "rock", "eggplant", "weary"]),
    "wet":        (["ocean"],              ["sweat_drops", "ocean"],              ["sweat_drops", "peach", "hot"],          ["sweat_drops", "sweat_drops", "tongue", "hot"]),
    "hot":        (["fire"],               ["fire", "hot"],                       ["hot", "hot_pepper", "sweat_drops"],     ["hot", "fire", "biting_lip", "sweat_drops"]),
    "come":       (["wave"],               ["smirk", "sweat_drops"],              ["weary", "sweat_drops", "smirk"],        ["weary", "sweat_drops", "sweat_drops", "biting_lip"]),
    "finish":     (["flag_checkered"],     ["flag_checkered", "sweat_drops"],     ["flag_checkered", "weary", "sweat_drops"],["weary", "sweat_drops", "boom", "hot"]),
    "deep":       (["ocean"],              ["ocean", "smirk"],                    ["eggplant", "sweat_drops", "biting_lip"], ["woozy", "eggplant", "sweat_drops", "weary"]),
    "tight":      (["ok_hand"],            ["ok_hand", "smirk"],                  ["biting_lip", "sweat_drops", "hot"],     ["hot", "biting_lip", "weary", "sweat_drops"]),
    "big":        (["star_struck"],        ["eyes", "smirk"],                     ["eggplant", "eyes", "flushed"],          ["eggplant", "hot", "scream", "sweat_drops"]),
    "long":       (["hourglass"],          ["smirk", "eyes"],                     ["eggplant", "smirk", "biting_lip"],      ["eggplant", "weary", "sweat_drops"]),
    "thick":      (["cake"],               ["peach", "eyes"],                     ["peach", "drool", "hot"],                ["peach", "peach", "drool", "biting_lip"]),
    "juicy":      (["peach"],              ["peach", "sweat_drops"],              ["peach", "sweat_drops", "drool"],        ["peach", "tongue", "sweat_drops", "hot"]),
    "sweet":      (["candy"],              ["honey_pot", "heart_eyes"],           ["honey_pot", "kiss_heart", "drool"],     ["honey_pot", "tongue", "kiss_mark", "heart_eyes"]),
    "sticky":     (["honey_pot"],          ["honey_pot", "sweat_drops"],          ["sweat_drops", "honey_pot", "flushed"],  ["sweat_drops", "weary", "flushed", "smirk"]),
    "creamy":     (["milk"],               ["milk", "drool"],                     ["milk", "sweat_drops", "weary"],         ["milk", "sweat_drops", "tongue", "woozy"]),
    "raw":        (["fire"],               ["fire", "flushed"],                   ["devil_smile", "hot", "sweat_drops"],    ["devil_smile", "eggplant", "sweat_drops", "weary"]),
    "naughty":    (["wink"],               ["devil_smile", "smirk"],              ["devil_smile", "biting_lip", "peach"],   ["devil_imp", "biting_lip", "chains", "hot"]),
    "bad":        (["devil_smile"],        ["devil_smile", "smirk"],              ["devil_smile", "peach", "biting_lip"],   ["devil_imp", "fire", "chains", "smirk"]),
    "dirty":      (["soap"],               ["smirk", "sweat_drops"],              ["devil_smile", "sweat_drops", "tongue"], ["devil_smile", "biting_lip", "sweat_drops", "hot"]),
    "sexy":       (["sparkles"],           ["kiss_heart", "fire"],                ["biting_lip", "hot", "kiss_mark"],       ["hot", "biting_lip", "peach", "fire"]),
    "love":       (["heart_red"],          ["heart_eyes", "heart_red"],           ["heart_fire", "kiss_mark", "weary"],     ["heart_fire", "heart_eyes", "kiss_mark", "weary"]),
    "kiss":       (["kiss_heart"],         ["kiss_mark", "kiss_heart"],           ["lips", "kiss_mark", "biting_lip"],      ["lips", "tongue", "kiss_mark", "hot"]),
    "lips":       (["lips"],               ["lips", "kiss_mark"],                 ["lips", "biting_lip", "hot"],            ["lips", "biting_lip", "tongue", "sweat_drops"]),
    "lick":       (["yum"],                ["tongue", "smirk"],                   ["tongue", "sweat_drops", "drool"],       ["tongue", "peach", "sweat_drops", "woozy"]),
    "bite":       (["yum"],                ["biting_lip", "smirk"],               ["biting_lip", "devil_smile", "hot"],     ["biting_lip", "kiss_mark", "devil_smile", "weary"]),
    "touch":      (["sparkles"],           ["point_right", "flushed"],            ["biting_lip", "flushed", "sweat_drops"], ["hot", "biting_lip", "weary", "sweat_drops"]),
    "feel":       (["sparkles"],           ["relieved", "sparkles"],              ["woozy", "biting_lip"],                  ["weary", "woozy", "sweat_drops"]),
    "want":       (["pleading"],           ["pleading", "eyes"],                  ["biting_lip", "pleading", "drool"],      ["drool", "biting_lip", "weary", "sweat_drops"]),
    "need":       (["pleading"],           ["pleading", "sweat_drops"],           ["weary", "pleading", "biting_lip"],      ["weary", "sob", "biting_lip", "sweat_drops"]),
    "please":     (["pray"],               ["pleading", "pray"],                  ["pleading", "biting_lip", "sweat_drops"],["pleading", "weary", "pray", "sweat_drops"]),
    "daddy":      (["crown"],              ["flushed", "smirk"],                  ["weary", "sweat_drops", "biting_lip"],   ["weary", "pleading", "eggplant", "sweat_drops"]),
    "baby":       (["smiling_hearts"],     ["kiss_heart", "pleading"],            ["kiss_mark", "pleading", "biting_lip"],  ["kiss_mark", "heart_fire", "weary", "drool"]),
    "tonight":    (["moon"],               ["moon", "smirk"],                     ["moon", "bed", "devil_smile"],           ["moon", "bed", "hot", "sweat_drops"]),
    "night":      (["moon"],               ["moon", "sparkles"],                  ["moon", "smirk", "candle"],              ["moon", "bed", "biting_lip", "devil_smile"]),
    "bed":        (["bed"],                ["bed", "smirk"],                      ["bed", "hot", "sweat_drops"],            ["bed", "devil_smile", "sweat_drops", "weary"]),
    "sleep":      (["sleepy"],             ["sleepy", "zzz"],                     ["bed", "wink", "moon"],                  ["sleepy", "bed", "smirk", "zzz"]),
    "shower":     (["shower"],             ["shower", "sweat_drops"],             ["shower", "hot", "sweat_drops"],         ["shower", "sweat_drops", "peeking", "hot"]),
    "naked":      (["peeking"],            ["flushed", "peeking"],                ["peeking", "hot", "peach"],              ["peeking", "hot", "peach", "sweat_drops"]),
    "peach":      (["peach"],              ["peach", "smirk"],                    ["peach", "drool", "biting_lip"],         ["peach", "peach", "tongue", "hot"]),
    "cherry":     (["cherries"],           ["cherries", "wink"],                  ["cherries", "lips", "biting_lip"],       ["cherries", "tongue", "kiss_mark", "hot"]),
    "banana":     (["banana"],             ["banana", "smirk"],                   ["banana", "eggplant", "smirk"],          ["banana", "eggplant", "sweat_drops", "woozy"]),
    "cake":       (["cake"],               ["cake", "peach"],                     ["peach", "cake", "drool"],               ["peach", "drool", "tongue", "hot"]),
    "ride":       (["car"],                ["smirk", "fire"],                     ["cowboy", "sweat_drops", "hot"],         ["cowboy", "peach", "sweat_drops", "weary"]),
    "push":       (["muscle"],             ["muscle", "sweat_drops"],             ["sweat_drops", "weary", "hot"],          ["weary", "sweat_drops", "boom", "hot"]),
    "pull":       (["muscle"],             ["muscle", "eyes"],                    ["chains", "biting_lip"],                 ["chains", "biting_lip", "weary", "sweat_drops"]),
    "stroke":     (["sparkles"],           ["smirk", "sweat_drops"],              ["sweat_drops", "eggplant", "woozy"],     ["eggplant", "sweat_drops", "weary", "hot"]),
    "blow":       (["dash"],               ["mind_blown", "smirk"],               ["woozy", "sweat_drops", "lips"],         ["lips", "eggplant", "sweat_drops", "woozy"]),
    "suck":       (["lollipop"],           ["lollipop", "smirk"],                 ["lollipop", "lips", "sweat_drops"],      ["lips", "tongue", "sweat_drops", "woozy"]),
    "grind":      (["gear"],               ["fire", "sweat_drops"],               ["peach", "fire", "sweat_drops"],         ["peach", "sweat_drops", "hot", "weary"]),
    "bang":       (["boom"],               ["boom", "smirk"],                     ["boom", "bed", "devil_smile"],           ["boom", "bed", "sweat_drops", "fire"]),
    "smash":      (["boom"],               ["boom", "smirk"],                     ["peach", "boom", "devil_smile"],         ["peach", "eggplant", "boom", "sweat_drops"]),
    "pound":      (["hammer"],             ["hammer", "smirk"],                   ["hammer", "sweat_drops", "weary"],       ["hammer", "peach", "sweat_drops", "weary"]),
    "nut":        (["cookie"],             ["smirk", "sweat_drops"],              ["sweat_drops", "weary", "woozy"],        ["sweat_drops", "sweat_drops", "weary", "boom"]),
    "snack":      (["cookie"],             ["yum", "heart_eyes"],                 ["drool", "peach", "biting_lip"],         ["drool", "tongue", "peach", "hot"]),
    "taste":      (["yum"],                ["yum", "tongue"],                     ["tongue", "drool", "biting_lip"],        ["tongue", "sweat_drops", "drool", "weary"]),
    "thirsty":    (["sweat_drops"],        ["hot", "sweat_drops"],                ["drool", "hot", "sweat_drops"],          ["drool", "tongue", "hot", "sweat_drops"]),
    "sweat":      (["sweat_drops"],        ["hot", "sweat_drops"],                ["hot", "sweat_drops", "weary"],          ["hot", "sweat_drops", "sweat_drops", "weary"]),
    "moan":       (["weary"],              ["weary", "flushed"],                  ["weary", "woozy", "sweat_drops"],        ["weary", "biting_lip", "sweat_drops", "hot"]),
    "tease":      (["wink"],               ["wink", "smirk"],                     ["devil_smile", "biting_lip", "wink"],    ["devil_smile", "tongue_wink", "biting_lip", "hot"]),
    "flirt":      (["wink"],               ["kiss_heart", "smirk"],               ["biting_lip", "kiss_mark", "smirk"],     ["biting_lip", "kiss_mark", "heart_fire", "smirk"]),
    "crush":      (["heart_pulse"],        ["heart_eyes", "flushed"],             ["heart_fire", "biting_lip", "pleading"], ["heart_fire", "drool", "weary", "kiss_mark"]),
    "spank":      (["clap"],               ["peach", "devil_smile"],              ["peach", "fire", "devil_smile"],         ["peach", "boom", "devil_imp", "weary"]),
    "choke":      (["scream"],             ["flushed", "chains"],                 ["chains", "biting_lip", "weary"],        ["chains", "weary", "devil_smile", "sweat_drops"]),
    "tie":        (["ribbon"],             ["knot", "smirk"],                     ["chains", "knot", "devil_smile"],        ["chains", "knot", "biting_lip", "hot"]),
    "wild":       (["fire"],               ["zany", "fire"],                      ["devil_smile", "fire", "hot"],           ["devil_imp", "zany", "fire", "sweat_drops"]),
    "spicy":      (["hot_pepper"],         ["hot_pepper", "fire"],                ["hot_pepper", "hot", "biting_lip"],      ["hot_pepper", "fire", "biting_lip", "sweat_drops"]),
    "freaky":     (["zany"],               ["tongue_wink", "devil_smile"],        ["devil_smile", "tongue", "sweat_drops"], ["devil_imp", "tongue", "chains", "sweat_drops"]),
    "horny":      (["devil_smile"],        ["devil_smile", "hot"],                ["hot", "devil_smile", "sweat_drops"],    ["hot", "eggplant", "peach", "sweat_drops"]),
    "erotic":     (["rose"],               ["rose", "biting_lip"],                ["biting_lip", "candle", "heart_fire"],   ["biting_lip", "hot", "sweat_drops", "heart_fire"]),
    "tension":    (["zap"],                ["eyes", "biting_lip"],                ["biting_lip", "hot", "zap"],             ["biting_lip", "hot", "sweat_drops", "weary"]),
    "package":    (["gift"],               ["gift", "eyes"],                      ["gift", "eggplant", "smirk"],            ["gift", "eggplant", "eyes", "flushed"]),
    "wood":       (["wood"],               ["wood", "smirk"],                     ["wood", "eggplant", "flushed"],          ["wood", "eggplant", "hot", "smirk"]),
    "meat":       (["meat"],               ["meat", "drool"],                     ["meat", "eggplant", "drool"],            ["meat", "tongue", "sweat_drops", "hot"]),
    "cream":      (["milk"],               ["milk", "yum"],                       ["milk", "sweat_drops", "smirk"],         ["milk", "sweat_drops", "weary", "woozy"]),
    "oil":        (["lotion"],             ["lotion", "sparkles"],                ["lotion", "sweat_drops", "smirk"],       ["lotion", "sweat_drops", "hot", "devil_smile"]),
    "slip":       (["sweat_drops"],        ["woozy", "sweat_drops"],              ["sweat_drops", "smirk", "biting_lip"],   ["sweat_drops", "woozy", "biting_lip", "hot"]),
    "slide":      (["dash"],               ["smirk", "dash"],                     ["smirk", "sweat_drops", "point_right"],  ["smirk", "eggplant", "sweat_drops", "dash"]),
    "bend":       (["sparkles"],           ["smirk", "eyes"],                     ["peach", "smirk", "biting_lip"],         ["peach", "devil_smile", "sweat_drops", "hot"]),
    "arch":       (["sparkles"],           ["sparkles", "smirk"],                 ["peach", "biting_lip", "weary"],         ["peach", "weary", "hot", "sweat_drops"]),
    "knees":      (["pray"],               ["pleading", "pray"],                  ["pleading", "weary", "biting_lip"],      ["pleading", "weary", "sweat_drops", "devil_smile"]),
    "body":       (["sparkles"],           ["fire", "eyes"],                      ["hot", "biting_lip", "peach"],           ["hot", "drool", "peach", "sweat_drops"]),
    "skin":       (["sparkles"],           ["sparkles", "flushed"],               ["biting_lip", "hot", "kiss_mark"],       ["kiss_mark", "biting_lip", "sweat_drops", "hot"]),
    "neck":       (["sparkles"],           ["kiss_mark", "flushed"],              ["kiss_mark", "biting_lip", "hot"],       ["kiss_mark", "biting_lip", "weary", "sweat_drops"]),
    "whisper":    (["shushing"],           ["shushing", "smirk"],                 ["shushing", "lips", "biting_lip"],       ["shushing", "lips", "hot", "sweat_drops"]),
    "secret":     (["shushing"],           ["shushing", "eyes"],                  ["shushing", "devil_smile", "smirk"],     ["shushing", "peeking", "devil_smile", "fire"]),
    "obsessed":   (["star_struck"],        ["heart_eyes", "melting"],             ["drool", "heart_fire", "weary"],         ["drool", "heart_fire", "woozy", "sob"]),
    "addicted":   (["sparkles"],           ["woozy", "heart_eyes"],               ["woozy", "drool", "biting_lip"],         ["woozy", "weary", "drool", "sweat_drops"]),
    "melt":       (["melting"],            ["melting", "heart_eyes"],             ["melting", "hot", "sweat_drops"],        ["melting", "hot", "weary", "sweat_drops"]),
    "drip":       (["sweat_drops"],        ["sweat_drops", "sparkles"],           ["sweat_drops", "hot", "gem"],            ["sweat_drops", "sweat_drops", "hot", "drool"]),
    "climax":     (["boom"],               ["volcano", "boom"],                   ["volcano", "sweat_drops", "weary"],      ["volcano", "boom", "sweat_drops", "woozy"]),
    "explode":    (["boom"],               ["boom", "mind_blown"],                ["volcano", "boom", "sweat_drops"],       ["volcano", "boom", "sweat_drops", "weary"]),
    "silly":      (["zany"],               ["zany", "clown"],                     ["zany", "clown", "tongue_wink"],         ["zany", "clown", "upside_down", "sparkles"]),
    "goofy":      (["zany"],               ["clown", "zany"],                     ["clown", "zany", "joy"],                 ["clown", "zany", "rofl", "skull"]),
    "crazy":      (["mind_blown"],         ["mind_blown", "zany"],                ["mind_blown", "skull", "fire"],          ["mind_blown", "zany", "skull", "siren"]),
    "insane":     (["mind_blown"],         ["mind_blown", "skull"],               ["mind_blown", "siren", "fire"],          ["siren", "mind_blown", "skull", "100"]),
    "unhinged":   (["zany"],               ["zany", "skull"],                     ["clown", "devil_smile", "siren"],        ["siren", "clown", "devil_imp", "skull"]),
    "chaos":      (["boom"],               ["fire", "boom"],                      ["fire", "siren", "devil_smile"],         ["fire", "boom", "siren", "clown"]),
    "lol":        (["joy"],                ["joy", "skull"],                      ["rofl", "skull", "sob"],                 ["skull", "rofl", "sob", "joy"]),
    "lmao":       (["rofl"],               ["rofl", "skull"],                     ["skull", "rofl", "sob"],                 ["skull", "skull", "rofl", "sob"]),
    "haha":       (["joy"],                ["joy", "rofl"],                       ["rofl", "joy", "sob"],                   ["rofl", "skull", "sob"]),
    "funny":      (["joy"],                ["rofl", "clown"],                     ["rofl", "skull", "sob"],                 ["rofl", "clown", "skull", "sob"]),
    "dead":       (["skull"],              ["skull", "coffin"],                   ["skull", "coffin", "sob"],               ["skull", "skull", "headstone", "sob"]),
    "dying":      (["skull"],              ["skull", "sob"],                      ["skull", "sob", "rofl"],                 ["skull", "coffin", "sob", "rofl"]),
    "cry":        (["sob"],                ["sob", "holding_tears"],              ["sob", "sob", "weary"],                  ["sob", "sob", "skull", "pleading"]),
    "sad":        (["pleading"],           ["sob", "wilted_rose"],                ["sob", "heart_broken", "wilted_rose"],   ["sob", "heart_broken", "wilted_rose", "skull"]),
    "cooked":     (["fire"],               ["skull", "fire"],                     ["skull", "fire", "sob"],                 ["skull", "coffin", "fire", "sob"]),
    "clown":      (["clown"],              ["clown", "skull"],                    ["clown", "clown", "skull"],              ["clown", "clown", "siren", "skull"]),
    "cap":        (["clown"],              ["clown", "cross"],                    ["clown", "siren", "cross"],              ["clown", "siren", "skull", "cross"]),
    "real":       (["100"],                ["100", "pray"],                       ["100", "fire", "sob"],                   ["100", "100", "pray", "fire"]),
    "literally":  (["point_up"],           ["skull", "100"],                      ["sob", "100", "bangbang"],               ["sob", "skull", "100", "bangbang"]),
    "actually":   (["nerd"],               ["nerd", "point_up"],                  ["nerd", "point_up", "monocle"],          ["nerd", "point_up", "sparkles", "skull"]),
    "bro":        (["skull"],              ["skull", "sob"],                      ["skull", "sob", "pray"],                 ["skull", "sob", "pray", "fire"]),
    "bestie":     (["sparkles"],           ["nail_care", "sparkles"],             ["nail_care", "heart_sparkle", "sob"],    ["nail_care", "heart_sparkle", "kiss_mark", "sob"]),
    "queen":      (["crown"],              ["crown", "nail_care"],                ["crown", "nail_care", "heart_fire"],     ["crown", "nail_care", "sparkles", "100"]),
    "king":       (["crown"],              ["crown", "fire"],                     ["crown", "muscle", "fire"],              ["crown", "fire", "100", "salute"]),
    "slay":       (["sparkles"],           ["nail_care", "fire"],                 ["nail_care", "crown", "fire"],           ["nail_care", "crown", "sparkles", "100"]),
    "vibe":       (["sparkles"],           ["sparkles", "sunglasses"],            ["sparkles", "melting", "heart_eyes"],    ["sparkles", "sunglasses", "fire", "100"]),
    "fire":       (["fire"],               ["fire", "100"],                       ["fire", "fire", "heart_fire"],           ["fire", "fire", "boom", "100"]),
    "good":       (["thumbs_up"],          ["ok_hand", "sparkles"],               ["italian", "drool", "100"],              ["italian", "weary", "100", "fire"]),
    "great":      (["star"],               ["fire", "100"],                       ["star_struck", "fire", "100"],           ["star_struck", "fire", "clap", "100"]),
    "perfect":    (["100"],                ["italian", "sparkles"],               ["italian", "heart_eyes", "100"],         ["italian", "weary", "sparkles", "100"]),
    "amazing":    (["star_struck"],        ["star_struck", "sparkles"],           ["star_struck", "mind_blown", "fire"],    ["star_struck", "mind_blown", "sob", "sparkles"]),
    "weird":      (["eyes"],               ["eyes", "alien"],                     ["eyes", "woozy", "clown"],               ["eyes", "alien", "woozy", "skull"]),
    "sus":        (["eyes"],               ["eyes", "monocle"],                   ["eyes", "smirk", "siren"],               ["siren", "eyes", "smirk", "devil_smile"]),
    "omg":        (["scream"],             ["scream", "sob"],                     ["scream", "skull", "bangbang"],          ["scream", "mind_blown", "sob", "bangbang"]),
    "wtf":        (["scream"],             ["cursing", "skull"],                  ["scream", "skull", "interrobang"],       ["cursing", "scream", "skull", "siren"]),
    "damn":       (["fire"],               ["hot", "eyes"],                       ["hot", "biting_lip", "fire"],            ["hot", "weary", "fire", "sweat_drops"]),
    "hell":       (["fire"],               ["fire", "devil_smile"],               ["fire", "devil_imp", "skull"],           ["fire", "devil_imp", "boom", "skull"]),
    "fuck":       (["cursing"],            ["cursing", "fire"],                   ["cursing", "weary", "sweat_drops"],      ["cursing", "devil_imp", "boom", "sweat_drops"]),
    "shit":       (["poop"],               ["poop", "skull"],                     ["poop", "cursing", "skull"],             ["poop", "fire", "skull", "sob"]),
    "ass":        (["peach"],              ["peach", "skull"],                    ["peach", "smirk", "fire"],               ["peach", "peach", "drool", "fire"]),
    "dick":       (["eggplant"],           ["eggplant", "smirk"],                 ["eggplant", "sweat_drops", "hot"],       ["eggplant", "sweat_drops", "weary", "hot"]),
    "cock":       (["eggplant"],           ["eggplant", "fire"],                  ["eggplant", "sweat_drops", "devil_smile"],["eggplant", "hot", "sweat_drops", "weary"]),
    "pussy":      (["cat"],                ["cat", "peach"],                      ["peach", "sweat_drops", "hot"],          ["peach", "tongue", "sweat_drops", "hot"]),
    "boobs":      (["cherries"],           ["cherries", "eyes"],                  ["cherries", "drool", "heart_eyes"],      ["cherries", "drool", "hot", "biting_lip"]),
    "tits":       (["cherries"],           ["cherries", "smirk"],                 ["cherries", "drool", "hot"],             ["cherries", "heart_eyes", "drool", "hot"]),
    "cum":        (["sweat_drops"],        ["sweat_drops", "weary"],              ["sweat_drops", "weary", "woozy"],        ["sweat_drops", "sweat_drops", "weary", "boom"]),
    "work":       (["laptop"],             ["laptop", "sweat_drops"],             ["laptop", "weary", "sob"],               ["laptop", "skull", "weary", "fire"]),
    "meeting":    (["calendar"],           ["calendar", "yawn"],                  ["calendar", "skull", "sob"],             ["calendar", "coffin", "yawn", "skull"]),
    "email":      (["memo"],               ["memo", "eyes"],                      ["memo", "sob", "siren"],                 ["memo", "skull", "fire", "siren"]),
    "slack":      (["bell"],               ["bell", "eyes"],                      ["bell", "siren", "sweat_drops"],         ["bell", "siren", "skull", "sob"]),
    "call":       (["phone"],              ["phone", "eyes"],                     ["phone", "smirk", "hot"],                ["phone", "biting_lip", "siren", "sweat_drops"]),
    "boss":       (["crown"],              ["crown", "salute"],                   ["crown", "smirk", "chains"],             ["crown", "salute", "devil_smile", "sweat_drops"]),
    "money":      (["money_bag"],          ["money_bag", "money_wings"],          ["money_face", "money_bag", "fire"],      ["money_face", "money_bag", "money_wings", "100"]),
    "rich":       (["money_face"],         ["money_bag", "gem"],                  ["money_face", "crown", "gem"],           ["money_face", "money_bag", "crown", "sparkles"]),
    "broke":      (["money_wings"],        ["money_wings", "sob"],                ["money_wings", "skull", "sob"],          ["money_wings", "coffin", "clown", "sob"]),
    "code":       (["laptop"],             ["laptop", "nerd"],                    ["laptop", "brain", "fire"],              ["laptop", "skull", "coffee", "fire"]),
    "bug":        (["bug"],                ["bug", "scream"],                     ["bug", "cursing", "fire"],               ["bug", "siren", "skull", "fire"]),
    "ship":       (["rocket"],             ["rocket", "ship"],                    ["rocket", "fire", "100"],                ["rocket", "boom", "fire", "100"]),
    "launch":     (["rocket"],             ["rocket", "party_popper"],            ["rocket", "boom", "fire"],               ["rocket", "volcano", "party_popper", "100"]),
    "build":      (["hammer"],             ["hammer", "wrench"],                  ["hammer", "fire", "muscle"],             ["hammer", "rocket", "fire", "sweat_drops"]),
    "font":       (["writing"],            ["writing", "magic_wand"],             ["writing", "sparkles", "mind_blown"],    ["writing", "magic_wand", "brain", "fire"]),
    "ai":         (["robot"],              ["robot", "brain"],                    ["robot", "mind_blown", "sparkles"],      ["robot", "brain", "siren", "fire"]),
    "brain":      (["brain"],              ["brain", "sparkles"],                 ["brain", "mind_blown", "zap"],           ["brain", "mind_blown", "melting", "fire"]),
    "idea":       (["bulb"],               ["bulb", "sparkles"],                  ["bulb", "mind_blown", "fire"],           ["bulb", "brain", "zap", "100"]),
    "magic":      (["magic_wand"],         ["magic_wand", "sparkles"],            ["magic_wand", "crystal_ball", "sparkles"],["magic_wand", "sparkles", "mind_blown", "fire"]),
    "coffee":     (["coffee"],             ["coffee", "zap"],                     ["coffee", "sweat_drops", "zany"],        ["coffee", "zap", "eyes", "fire"]),
    "drink":      (["cocktail"],           ["wine", "cocktail"],                  ["wine", "woozy", "smirk"],               ["champagne", "woozy", "devil_smile", "fire"]),
    "party":      (["party_popper"],       ["party_face", "party_popper"],        ["party_face", "champagne", "fire"],      ["party_face", "party_popper", "zany", "fire"]),
    "food":       (["pizza"],              ["pizza", "drool"],                    ["pizza", "taco", "drool"],               ["drool", "yum", "pizza", "fire"]),
    "eat":        (["yum"],                ["yum", "drool"],                      ["tongue", "peach", "drool"],             ["tongue", "peach", "drool", "sweat_drops"]),
    "hungry":     (["drool"],              ["drool", "pizza"],                    ["drool", "biting_lip", "hot"],           ["drool", "tongue", "hot", "weary"]),
    "time":       (["clock"],              ["clock", "hourglass"],                ["clock", "siren", "sweat_drops"],        ["clock", "hourglass", "skull", "siren"]),
    "late":       (["clock"],              ["clock", "sweat_drops"],              ["moon", "smirk", "clock"],               ["moon", "clock", "devil_smile", "sweat_drops"]),
    "fast":       (["zap"],                ["zap", "dash"],                       ["zap", "dash", "fire"],                  ["zap", "rocket", "dash", "fire"]),
    "slow":       (["hourglass"],          ["hourglass", "yawn"],                 ["hourglass", "biting_lip", "smirk"],     ["hourglass", "weary", "biting_lip", "sweat_drops"]),
    "wait":       (["hourglass"],          ["hourglass", "eyes"],                 ["stop", "eyes", "flushed"],              ["stop", "siren", "eyes", "skull"]),
    "stop":       (["stop"],               ["stop", "scream"],                    ["stop", "siren", "sob"],                 ["stop", "siren", "skull", "bangbang"]),
    "go":         (["rocket"],             ["rocket", "fire"],                    ["rocket", "fire", "bangbang"],           ["rocket", "dash", "fire", "100"]),
    "win":        (["trophy"],             ["trophy", "crown"],                   ["trophy", "crown", "100"],               ["trophy", "crown", "fire", "party_popper"]),
    "lose":       (["skull"],              ["chart_down", "skull"],               ["chart_down", "clown", "sob"],           ["chart_down", "coffin", "clown", "sob"]),
    "music":      (["music"],              ["headphones", "music"],               ["headphones", "fire", "sparkles"],       ["music", "headphones", "fire", "100"]),
    "game":       (["game"],               ["game", "fire"],                      ["game", "trophy", "fire"],               ["game", "zany", "fire", "100"]),
    "cat":        (["cat"],                ["cat", "heart_cat"],                  ["cat", "devil_cat", "smirk"],            ["cat", "heart_cat", "peach", "sparkles"]),
    "dog":        (["dog"],                ["dog", "heart_eyes"],                 ["dog", "drool", "fire"],                 ["dog", "zany", "heart_eyes", "100"]),
    "goat":       (["goat"],               ["goat", "crown"],                     ["goat", "crown", "100"],                 ["goat", "crown", "fire", "100"]),
    "snake":      (["snake"],              ["snake", "eyes"],                     ["snake", "devil_smile", "flag_red"],     ["snake", "flag_red", "siren", "skull"]),
    "red_flag":   (["flag_red"],           ["flag_red", "eyes"],                  ["flag_red", "flag_red", "siren"],        ["flag_red", "flag_red", "siren", "clown"]),
    "happy":      (["smiling_hearts"],     ["party_face", "sparkles"],            ["heart_eyes", "sparkles", "joy"],        ["party_face", "heart_eyes", "sparkles", "100"]),
    "angry":      (["rage"],               ["steam", "rage"],                     ["rage", "cursing", "fire"],              ["rage", "cursing", "volcano", "siren"]),
    "tired":      (["yawn"],               ["yawn", "sleepy"],                    ["melting", "weary", "zzz"],              ["melting", "coffin", "weary", "sob"]),
    "stressed":   (["sweat_drops"],        ["scream", "sweat_drops"],             ["melting", "scream", "siren"],           ["scream", "fire", "siren", "skull"]),
    "help":       (["siren"],              ["siren", "pleading"],                 ["siren", "sob", "pray"],                 ["siren", "scream", "sob", "pray"]),
    "sorry":      (["pleading"],           ["pleading", "pray"],                  ["pleading", "sob", "pray"],              ["pleading", "sob", "holding_tears", "pray"]),
    "thanks":     (["pray"],               ["pray", "heart_hands"],               ["pray", "heart_hands", "sparkles"],      ["pray", "heart_hands", "sob", "heart_red"]),
    "yes":        (["check"],              ["check", "100"],                      ["weary", "check", "fire"],               ["bangbang", "100", "weary", "fire"]),
    "no":         (["cross"],              ["cross", "skull"],                    ["cross", "scream", "sob"],               ["cross", "siren", "skull", "sob"]),
    "maybe":      (["thinking"],           ["thinking", "eyes"],                  ["peeking", "smirk", "thinking"],         ["thinking", "eyes", "smirk", "interrobang"]),
    "really":     (["eyes"],               ["eyes", "question_red"],              ["eyes", "flushed", "interrobang"],       ["eyes", "scream", "interrobang", "skull"]),
    "very":       (["sparkles"],           ["fire"],                              ["hot", "bangbang"],                      ["hot", "100", "bangbang"]),
    "so":         (["sparkles"],           ["eyes"],                              ["weary"],                                ["weary", "sob"]),
    "text":       (["memo"],               ["phone", "memo"],                     ["phone", "eyes", "sparkles"],            ["phone", "memo", "sparkles", "fire"]),
    "emoji":      (["sparkles"],           ["zany", "sparkles"],                  ["zany", "heart_eyes", "fire"],           ["zany", "peach", "eggplant", "fire"]),
    "dream":      (["cloud"],              ["sparkles", "cloud"],                 ["moon", "sparkles", "woozy"],            ["moon", "heart_eyes", "woozy", "sparkles"]),
    "power":      (["zap"],                ["zap", "muscle"],                     ["zap", "fire", "crown"],                 ["zap", "volcano", "crown", "100"]),
    "cool":       (["sunglasses"],         ["sunglasses", "sparkles"],            ["sunglasses", "fire", "100"],            ["sunglasses", "fire", "sparkles", "100"]),
    "cute":       (["smiling_hearts"],     ["smiling_hearts", "pleading"],        ["heart_eyes", "kiss_heart", "pleading"], ["smiling_hearts", "heart_hands", "kiss_mark", "sob"]),
    "pretty":     (["sparkles"],           ["heart_eyes", "sparkles"],            ["heart_eyes", "rose", "kiss_heart"],     ["heart_eyes", "rose", "biting_lip", "sparkles"]),
    "handsome":   (["sunglasses"],         ["heart_eyes", "fire"],                ["drool", "biting_lip", "fire"],          ["drool", "hot", "biting_lip", "heart_fire"]),
    "gorgeous":   (["sparkles"],           ["star_struck", "heart_eyes"],         ["heart_fire", "drool", "sparkles"],      ["heart_fire", "biting_lip", "sob", "sparkles"]),
    "smart":      (["brain"],              ["brain", "nerd"],                     ["brain", "sparkles", "100"],             ["brain", "mind_blown", "nerd", "100"]),
    "stupid":     (["clown"],              ["clown", "skull"],                    ["clown", "poop", "skull"],               ["clown", "clown", "poop", "skull"]),
    "clean":      (["sparkles"],           ["sparkles", "soap"],                  ["sparkles", "ok_hand", "100"],           ["sparkles", "soap", "gem", "100"]),
    "mess":       (["boom"],               ["woozy", "boom"],                     ["sweat_drops", "woozy", "fire"],         ["boom", "fire", "sweat_drops", "clown"]),
    "smooth":     (["sparkles"],           ["sunglasses", "smirk"],               ["smirk", "lotion", "wink"],              ["smirk", "sunglasses", "lotion", "sweat_drops"]),
    "rough":      (["rock"],               ["fire", "smirk"],                     ["chains", "devil_smile", "hot"],         ["chains", "devil_imp", "sweat_drops", "weary"]),
    "gentle":     (["rose"],               ["heart_hands", "sparkles"],           ["pleading", "kiss_heart", "rose"],       ["pleading", "kiss_mark", "heart_sparkle", "melting"]),
    "soft":       (["cloud"],              ["cloud", "smiling_hearts"],           ["peach", "melting", "heart_two"],        ["peach", "cloud", "melting", "kiss_heart"]),
    "heavy":      (["rock"],               ["rock", "sweat_drops"],               ["hot", "weary", "sweat_drops"],          ["rock", "weary", "sweat_drops", "boom"]),
    "heart":      (["heart_red"],          ["heart_red", "heart_pulse"],          ["heart_fire", "heart_pulse", "weary"],   ["heart_fire", "heart_eyes", "sob", "heart_red"]),
    "eyes":       (["eyes"],               ["eyes", "sparkles"],                  ["eyes", "biting_lip"],                   ["eyes", "biting_lip", "hot", "sweat_drops"]),
    "hands":      (["clap"],               ["heart_hands", "eyes"],               ["biting_lip", "smirk", "hot"],           ["biting_lip", "chains", "hot", "sweat_drops"]),
    "mouth":      (["lips"],               ["lips", "tongue"],                    ["lips", "tongue", "sweat_drops"],        ["lips", "tongue", "drool", "sweat_drops"]),
    "tongue":     (["tongue"],             ["tongue", "wink"],                    ["tongue", "sweat_drops", "drool"],       ["tongue", "sweat_drops", "peach", "woozy"]),
    "milk":       (["milk"],               ["milk", "yum"],                       ["milk", "sweat_drops", "smirk"],         ["milk", "sweat_drops", "weary", "drool"]),
    "wine":       (["wine"],               ["wine", "sparkles"],                  ["wine", "candle", "smirk"],              ["wine", "kiss_mark", "candle", "woozy"]),
    "weekend":    (["party_popper"],       ["party_face", "sun"],                 ["champagne", "devil_smile", "party_face"],["champagne", "party_face", "bed", "fire"]),
    "monday":     (["coffee"],             ["coffee", "yawn"],                    ["coffin", "coffee", "sob"],              ["coffin", "skull", "coffee", "sob"]),
    "friday":     (["party_popper"],       ["party_face", "beer"],                ["champagne", "fire", "party_face"],      ["champagne", "party_popper", "zany", "fire"]),
    "home":       (["house"],              ["house", "heart_red"],                ["house", "bed", "smirk"],                ["house", "bed", "candle", "devil_smile"]),
    "check_in":   (["check"],              ["eyes", "check"],                     ["eyes", "smirk", "check"],               ["eyes", "siren", "check", "100"]),
    "update":     (["bell"],               ["megaphone", "sparkles"],             ["siren", "megaphone", "eyes"],           ["siren", "megaphone", "fire", "100"]),
    "deadline":   (["clock"],              ["clock", "siren"],                    ["siren", "skull", "sweat_drops"],        ["siren", "coffin", "fire", "skull"]),
    "urgent":     (["siren"],              ["siren", "excl_red"],                 ["siren", "fire", "bangbang"],            ["siren", "siren", "fire", "bangbang"]),
    "report":     (["memo"],               ["memo", "chart_up"],                  ["memo", "nerd", "eyes"],                 ["memo", "chart_up", "skull", "fire"]),
    "sync":       (["handshake"],          ["handshake", "sparkles"],             ["handshake", "eyes", "smirk"],           ["handshake", "zap", "sparkles", "100"]),
    "ping":       (["bell"],               ["bell", "point_right"],               ["bell", "eyes", "smirk"],                ["bell", "siren", "point_right", "eyes"]),
    "crush_it":   (["muscle"],             ["muscle", "fire"],                    ["muscle", "fire", "100"],                ["muscle", "boom", "fire", "100"]),
    "bang_punct": (["sparkles"],           ["fire"],                              ["bangbang", "fire"],                     ["bangbang", "fire", "100"]),
    "quest_punct":(["thinking"],           ["eyes"],                              ["interrobang", "eyes"],                  ["interrobang", "skull", "eyes"]),
    "end_neutral":([],                     ["sparkles"],                          ["eyes", "sparkles"],                     ["skull", "fire", "100"]),
    "end_silly":  (["joy"],                ["zany", "skull"],                     ["clown", "rofl", "skull"],               ["clown", "zany", "rofl", "skull"]),
    "end_flirt":  (["wink"],               ["smirk", "kiss_heart"],               ["biting_lip", "hot", "sweat_drops"],     ["biting_lip", "hot", "sweat_drops", "weary"]),
    "end_hype":   (["fire"],               ["fire", "100"],                       ["rocket", "fire", "100"],                ["rocket", "boom", "fire", "100"]),
    "beat_fill":  ([],                     [],                                    ["eyes"],                                 ["skull"]),
    "beat_fill2": ([],                     [],                                    ["sparkles"],                             ["sob"]),
    "beat_fill3": ([],                     [],                                    ["smirk"],                                ["fire"]),
}

AVAIL = {os.path.splitext(os.path.basename(p))[0] for p in glob.glob(f"{EMOJI_DIR}/*.png")}
for k, tiers in SLOTS.items():
    for lst in tiers:
        for x in lst:
            assert x in AVAIL, f"Missing emoji {x} in slot {k}"

WORDS = {
    "hard": ("hard", "F"), "harder": ("hard", "F"), "hardest": ("hard", "F"), "stiff": ("hard", "F"),
    "wet": ("wet", "F"), "wetter": ("wet", "F"), "soaked": ("wet", "F"), "soaking": ("wet", "F"), "moist": ("wet", "F"), "damp": ("wet", "F"),
    "hot": ("hot", "F"), "hotter": ("hot", "F"), "hottest": ("hot", "F"), "steamy": ("hot", "F"), "heat": ("hot", "F"), "heated": ("hot", "F"),
    "come": ("come", "F"), "coming": ("come", "F"), "came": ("come", "F"),
    "finish": ("finish", "F"), "finishing": ("finish", "F"), "finished": ("finish", "F"),
    "deep": ("deep", "F"), "deeper": ("deep", "F"), "deepest": ("deep", "F"), "deeply": ("deep", "F"),
    "tight": ("tight", "F"), "tighter": ("tight", "F"), "tightly": ("tight", "F"),
    "big": ("big", "F"), "bigger": ("big", "F"), "biggest": ("big", "F"), "huge": ("big", "F"), "massive": ("big", "F"), "giant": ("big", "F"),
    "long": ("long", "F"), "longer": ("long", "F"), "thick": ("thick", "F"), "thicc": ("thick", "F"), "curvy": ("thick", "F"),
    "juicy": ("juicy", "F"), "sweet": ("sweet", "F"), "sticky": ("sticky", "F"), "creamy": ("creamy", "F"), "cream": ("cream", "F"),
    "raw": ("raw", "F"), "naughty": ("naughty", "F"), "bad": ("bad", "F"), "baddie": ("bad", "F"), "dirty": ("dirty", "F"), "filthy": ("dirty", "F"),
    "sexy": ("sexy", "F"), "sensual": ("sexy", "F"), "seductive": ("sexy", "F"), "sultry": ("sexy", "F"), "erotic": ("erotic", "F"),
    "love": ("love", "F"), "loved": ("love", "F"), "loving": ("love", "F"), "lover": ("love", "F"), "adore": ("love", "F"),
    "kiss": ("kiss", "F"), "kissing": ("kiss", "F"), "kissed": ("kiss", "F"), "makeout": ("kiss", "F"),
    "lips": ("lips", "F"), "lip": ("lips", "F"), "lick": ("lick", "F"), "licking": ("lick", "F"), "bite": ("bite", "F"), "biting": ("bite", "F"),
    "touch": ("touch", "F"), "touching": ("touch", "F"), "touched": ("touch", "F"), "stroke": ("stroke", "F"), "stroking": ("stroke", "F"),
    "feel": ("feel", "F"), "feeling": ("feel", "F"), "felt": ("feel", "F"),
    "want": ("want", "F"), "wanted": ("want", "F"), "wanting": ("want", "F"), "crave": ("want", "F"), "craving": ("want", "F"),
    "need": ("need", "F"), "needed": ("need", "F"), "needing": ("need", "F"), "beg": ("please", "F"), "begging": ("please", "F"),
    "please": ("please", "F"), "pls": ("please", "F"), "plz": ("please", "F"),
    "daddy": ("daddy", "F"), "mommy": ("daddy", "F"), "baby": ("baby", "F"), "babe": ("baby", "F"), "honey": ("sweet", "F"),
    "tonight": ("tonight", "F"), "night": ("night", "F"), "midnight": ("night", "F"),
    "bed": ("bed", "F"), "bedroom": ("bed", "F"), "sheets": ("bed", "F"), "pillow": ("bed", "F"),
    "sleep": ("sleep", None), "shower": ("shower", "F"), "bath": ("shower", "F"), "naked": ("naked", "F"), "nude": ("naked", "F"),
    "peach": ("peach", "F"), "peachy": ("peach", "F"), "cherry": ("cherry", "F"), "cherries": ("cherry", "F"), "banana": ("banana", "F"), "cake": ("cake", "F"),
    "ride": ("ride", "F"), "riding": ("ride", "F"), "push": ("push", "F"), "pushing": ("push", "F"), "pull": ("pull", "F"), "pulling": ("pull", "F"),
    "blow": ("blow", "F"), "blowing": ("blow", "F"), "suck": ("suck", "F"), "sucking": ("suck", "F"), "grind": ("grind", "F"), "grinding": ("grind", "F"),
    "bang": ("bang", "F"), "smash": ("smash", "F"), "smashing": ("smash", "F"), "pound": ("pound", "F"), "nut": ("nut", "F"),
    "snack": ("snack", "F"), "taste": ("taste", "F"), "tasting": ("taste", "F"), "delicious": ("taste", "F"), "yummy": ("taste", "F"),
    "thirsty": ("thirsty", "F"), "thirst": ("thirsty", "F"), "sweat": ("sweat", "F"), "sweaty": ("sweat", "F"), "sweating": ("sweat", "F"),
    "moan": ("moan", "F"), "moaning": ("moan", "F"), "groan": ("moan", "F"), "pant": ("moan", "F"),
    "tease": ("tease", "F"), "teasing": ("tease", "F"), "flirt": ("flirt", "F"), "flirting": ("flirt", "F"), "flirty": ("flirt", "F"),
    "crush": ("crush", "F"), "spank": ("spank", "F"), "choke": ("choke", "F"), "tie": ("tie", "F"), "tied": ("tie", "F"), "bound": ("tie", "F"),
    "wild": ("wild", "F"), "spicy": ("spicy", "F"), "spice": ("spicy", "F"), "freaky": ("freaky", "F"), "freak": ("freaky", "F"), "kinky": ("freaky", "F"),
    "horny": ("horny", "F"), "tension": ("tension", "F"), "package": ("package", "F"), "wood": ("wood", "F"), "meat": ("meat", "F"),
    "oil": ("oil", "F"), "oiled": ("oil", "F"), "lube": ("oil", "F"), "slip": ("slip", "F"), "slippery": ("slip", "F"), "slide": ("slide", "F"), "sliding": ("slide", "F"),
    "bend": ("bend", "F"), "bent": ("bend", "F"), "arch": ("arch", "F"), "knees": ("knees", "F"),
    "body": ("body", "F"), "skin": ("skin", "F"), "neck": ("neck", "F"), "whisper": ("whisper", "F"), "secret": ("secret", "F"),
    "obsessed": ("obsessed", "F"), "addicted": ("addicted", "F"), "melt": ("melt", "F"), "melting": ("melt", "F"), "drip": ("drip", "F"), "dripping": ("drip", "F"),
    "climax": ("climax", "F"), "explode": ("explode", "F"), "exploding": ("explode", "F"),
    "rough": ("rough", "F"), "gentle": ("gentle", "F"), "soft": ("soft", "F"), "heavy": ("heavy", "F"), "smooth": ("smooth", "F"),
    "mouth": ("mouth", "F"), "tongue": ("tongue", "F"), "hands": ("hands", "F"), "hand": ("hands", "F"), "heart": ("heart", "F"), "eyes": ("eyes", "F"),
    "cute": ("cute", "F"), "pretty": ("pretty", "F"), "handsome": ("handsome", "F"), "gorgeous": ("gorgeous", "F"),
    "ass": ("ass", "F"), "booty": ("ass", "F"), "butt": ("ass", "F"), "dick": ("dick", "F"), "cock": ("cock", "F"), "pussy": ("pussy", "F"),
    "boobs": ("boobs", "F"), "tits": ("tits", "F"), "cum": ("cum", "F"),
    "silly": ("silly", "S"), "goofy": ("goofy", "S"), "crazy": ("crazy", "S"), "insane": ("insane", "S"), "unhinged": ("unhinged", "S"),
    "chaos": ("chaos", "S"), "chaotic": ("chaos", "S"), "lol": ("lol", "S"), "lmao": ("lmao", "S"), "lmfao": ("lmao", "S"), "haha": ("haha", "S"), "hahaha": ("haha", "S"),
    "funny": ("funny", "S"), "hilarious": ("funny", "S"), "joke": ("funny", "S"), "dead": ("dead", "S"), "dying": ("dying", "S"),
    "cry": ("cry", "S"), "crying": ("cry", "S"), "cried": ("cry", "S"), "sad": ("sad", "S"), "cooked": ("cooked", "S"),
    "clown": ("clown", "S"), "cap": ("cap", "S"), "weird": ("weird", "S"), "sus": ("sus", "S"), "suspicious": ("sus", "S"),
    "omg": ("omg", "S"), "wtf": ("wtf", "S"), "damn": ("damn", "F"), "hell": ("hell", "S"), "fuck": ("fuck", "F"), "fucking": ("fuck", "F"), "shit": ("shit", "S"),
    "bro": ("bro", "S"), "dude": ("bro", "S"), "bestie": ("bestie", "S"), "literally": ("literally", "S"), "actually": ("actually", "S"),
    "stupid": ("stupid", "S"), "dumb": ("stupid", "S"), "mess": ("mess", "S"), "messy": ("mess", "S"), "emoji": ("emoji", "S"), "emojipasta": ("emoji", "S"),
    "fire": ("fire", "H"), "lit": ("fire", "H"), "real": ("real", "H"), "true": ("real", "H"), "facts": ("real", "H"),
    "queen": ("queen", "H"), "king": ("king", "H"), "slay": ("slay", "H"), "slaying": ("slay", "H"), "vibe": ("vibe", "H"), "vibes": ("vibe", "H"),
    "good": ("good", "H"), "great": ("great", "H"), "perfect": ("perfect", "H"), "amazing": ("amazing", "H"), "awesome": ("amazing", "H"),
    "cool": ("cool", "H"), "clean": ("clean", "H"), "smart": ("smart", "H"), "genius": ("smart", "H"),
    "win": ("win", "H"), "winning": ("win", "H"), "won": ("win", "H"), "goat": ("goat", "H"), "magic": ("magic", "H"),
    "power": ("power", "H"), "powerful": ("power", "H"), "fast": ("fast", "H"), "faster": ("fast", "H"),
    "ship": ("ship", "H"), "shipped": ("ship", "H"), "shipping": ("ship", "H"), "launch": ("launch", "H"), "launched": ("launch", "H"),
    "build": ("build", "H"), "building": ("build", "H"), "built": ("build", "H"), "party": ("party", "H"), "happy": ("happy", "H"),
    "work": ("work", None), "working": ("work", None), "meeting": ("meeting", None), "meetings": ("meeting", None),
    "email": ("email", None), "emails": ("email", None), "slack": ("slack", None), "call": ("call", None), "boss": ("boss", None),
    "money": ("money", "H"), "cash": ("money", "H"), "paid": ("money", "H"), "pay": ("money", None), "rich": ("rich", "H"), "broke": ("broke", "S"),
    "code": ("code", None), "coding": ("code", None), "bug": ("bug", "S"), "bugs": ("bug", "S"),
    "font": ("font", "H"), "fonts": ("font", "H"), "ai": ("ai", "H"), "llm": ("ai", "H"), "model": ("ai", "H"),
    "brain": ("brain", None), "idea": ("idea", "H"), "ideas": ("idea", "H"),
    "coffee": ("coffee", None), "drink": ("drink", "F"), "drinks": ("drink", "F"), "wine": ("wine", "F"), "beer": ("drink", None),
    "food": ("food", None), "eat": ("eat", "F"), "eating": ("eat", "F"), "ate": ("eat", "H"), "hungry": ("hungry", "F"),
    "time": ("time", None), "late": ("late", "F"), "slow": ("slow", "F"), "slowly": ("slow", "F"),
    "wait": ("wait", None), "stop": ("stop", "S"), "go": ("go", "H"), "going": ("go", None), "lose": ("lose", "S"), "lost": ("lose", "S"),
    "music": ("music", None), "song": ("music", None), "game": ("game", "H"), "cat": ("cat", "S"), "dog": ("dog", "S"), "snake": ("snake", "S"),
    "angry": ("angry", "S"), "mad": ("angry", "S"), "tired": ("tired", None), "exhausted": ("tired", None), "stressed": ("stressed", "S"),
    "help": ("help", "S"), "sorry": ("sorry", None), "thanks": ("thanks", "H"), "thank": ("thanks", "H"),
    "yes": ("yes", "H"), "yeah": ("yes", "H"), "no": ("no", "S"), "nope": ("no", "S"), "maybe": ("maybe", None), "really": ("really", None),
    "text": ("text", None), "dream": ("dream", "F"), "dreams": ("dream", "F"), "weekend": ("weekend", "H"), "monday": ("monday", "S"), "friday": ("friday", "H"),
    "home": ("home", None), "update": ("update", None), "deadline": ("deadline", "S"), "urgent": ("urgent", "S"), "report": ("report", None),
    "sync": ("sync", None), "ping": ("ping", None), "very": ("very", None), "so": ("so", None),
    "like": ("beat_fill", None), "just": ("beat_fill2", None), "always": ("beat_fill3", None),
    "never": ("beat_fill", None), "every": ("beat_fill2", None), "about": ("beat_fill3", None),
    "around": ("beat_fill", None), "right": ("beat_fill3", None), "thing": ("beat_fill2", None),
    "stuff": ("beat_fill", None), "someone": ("beat_fill3", None), "people": ("beat_fill2", None),
    "still": ("beat_fill", None), "today": ("beat_fill2", None), "again": ("beat_fill3", None),
}

PHRASES = [
    ("red flag", "red_flag", "S"),
    ("come over", "tonight", "F"),
    ("so good", "moan", "F"),
    ("so hard", "hard", "F"),
    ("good boy", "daddy", "F"),
    ("good girl", "daddy", "F"),
    ("crush it", "crush_it", "H"),
    ("check in", "check_in", None),
    ("late night", "tonight", "F"),
    ("no cap", "real", "H"),
]

USED_EMOJIS = sorted({e for tiers in SLOTS.values() for lst in tiers for e in lst})
print(f"Slots: {len(SLOTS)}, Words: {len(WORDS)}, Phrases: {len(PHRASES)}, Unique Apple emojis: {len(USED_EMOJIS)}")

def build_emojipasta_font(base_ttf_path, out_name, family_name, scale_factor=1.10, y_offset_ratio=-0.16):
    font = TTFont(base_ttf_path)
    keep_unicodes = list(range(0x0020, 0x007F)) + [0x00A0, 0x00A9, 0x00AE, 0x00B0, 0x00B7, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x2192]
    opts = Options()
    opts.layout_features = ["kern"]
    opts.hinting = False
    opts.name_IDs = ["*"]
    opts.glyph_names = True
    subsetter = Subsetter(options=opts)
    subsetter.populate(unicodes=keep_unicodes)
    subsetter.subset(font)

    cmap = font.getBestCmap()
    ch_to_glyph = {chr(cp): cmap[cp] for cp in range(0x20, 0x7F) if cp in cmap}
    for c in "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ .!?,;:'\"-":
        assert c in ch_to_glyph, f"Missing char {c!r} in {base_ttf_path}"

    upem = font["head"].unitsPerEm
    glyph_order = list(font.getGlyphOrder())
    mark_glyphs = ["m.N", "m.S", "m.F", "m.H", "e.N", "e.S", "e.F", "e.H"]
    slot_glyphs = [f"sl.{s}" for s in sorted(SLOTS.keys())]
    emoji_glyphs = [f"em.{e}" for e in USED_EMOJIS]
    new_zero = mark_glyphs + slot_glyphs
    for gn in new_zero + ["em.sp", "em.gap"] + emoji_glyphs:
        if gn not in glyph_order:
            glyph_order.append(gn)
    font.setGlyphOrder(glyph_order)

    empty_glyph = TTGlyphPen(None).glyph()
    for gn in new_zero:
        font["glyf"][gn] = empty_glyph
        font["hmtx"][gn] = (0, 0)
    font["glyf"]["em.sp"] = empty_glyph
    font["hmtx"]["em.sp"] = (int(upem * 0.20), 0)
    font["glyf"]["em.gap"] = empty_glyph
    font["hmtx"]["em.gap"] = (int(upem * 0.05), 0)

    import array as _arr
    from fontTools.ttLib.tables._g_l_y_f import Glyph as _GlyfGlyph, GlyphCoordinates as _GlyphCoords
    from fontTools.ttLib.tables import ttProgram as _ttProgram

    def _make_sbix_bbox_glyph(xmin, ymin, xmax, ymax):
        g = _GlyfGlyph()
        g.numberOfContours = 2
        g.coordinates = _GlyphCoords([(xmin, ymin), (xmax, ymax)])
        g.flags = _arr.array("B", [1, 1])
        g.endPtsOfContours = [0, 1]
        g.program = _ttProgram.Program()
        g.program.fromBytecode(b"")
        g.recalcBounds(None)
        return g

    em_adv = int(upem * scale_factor)
    em_lsb = int(upem * 0.04)
    em_ymin = int(upem * y_offset_ratio)
    em_ymax = em_ymin + upem
    for gn in emoji_glyphs:
        font["glyf"][gn] = _make_sbix_bbox_glyph(em_lsb, em_ymin, em_lsb + upem, em_ymax)
        font["hmtx"][gn] = (em_adv, em_lsb)

    sbix = newTable("sbix")
    sbix.version = 1
    sbix.flags = 1
    strike = Strike()
    strike.ppem = 80
    strike.resolution = 72
    y_off = 0
    x_off = 0
    emoji_png_map = {}
    for e in USED_EMOJIS:
        with open(f"{EMOJI_DIR}/{e}.png", "rb") as f:
            emoji_png_map[f"em.{e}"] = f.read()
    for gn in glyph_order:
        sg = SbixGlyph()
        sg.glyphName = gn
        if gn in emoji_png_map:
            sg.graphicType = "png "
            sg.originOffsetX = x_off
            sg.originOffsetY = y_off
            sg.imageData = emoji_png_map[gn]
        else:
            sg.graphicType = None
            sg.originOffsetX = 0
            sg.originOffsetY = 0
            sg.imageData = b""
        strike.glyphs[gn] = sg
    sbix.strikes[80] = strike
    font["sbix"] = sbix

    fea = ["languagesystem DFLT dflt;", "languagesystem latn dflt;"]
    base_glyphs = [g for g in glyph_order if g not in mark_glyphs and g != ".notdef"]
    fea.append("@BASE_ALL = [" + " ".join(base_glyphs) + "];")
    fea.append("@MARK_ALL = [" + " ".join(mark_glyphs) + "];")
    fea.append("table GDEF { GlyphClassDef @BASE_ALL, , @MARK_ALL, ; } GDEF;")

    all_letters = []
    for c in "abcdefghijklmnopqrstuvwxyz":
        gl = ch_to_glyph[c]
        gu = ch_to_glyph[c.upper()]
        fea.append(f"@c_{c} = [{gl} {gu}];")
        all_letters.extend([gl, gu])
    fea.append("@LET = [" + " ".join(all_letters) + "];")
    sp_g = ch_to_glyph[" "]
    per_g = ch_to_glyph["."]
    exc_g = ch_to_glyph["!"]
    qst_g = ch_to_glyph["?"]
    com_g = ch_to_glyph[","]

    emit_lookups = {}
    def get_emit_lookup(last_ch, slot_name, mood_tag):
        key = (last_ch, slot_name, mood_tag)
        if key not in emit_lookups:
            lname = f"EMIT_{last_ch}_{slot_name}_{mood_tag or 'X'}"
            emit_lookups[key] = lname
            gl = ch_to_glyph[last_ch]
            gu = ch_to_glyph[last_ch.upper()]
            tail = f"sl.{slot_name}" + (f" m.{mood_tag}" if mood_tag else "")
            fea.append(f"lookup {lname} {{")
            fea.append(f"  sub {gl} by {gl} {tail};")
            fea.append(f"  sub {gu} by {gu} {tail};")
            fea.append(f"}} {lname};")
        return emit_lookups[key]

    fea.append(f"lookup EMIT_PERIOD {{ sub {per_g} by {per_g} e.N; }} EMIT_PERIOD;")
    fea.append(f"lookup EMIT_EXCLAM {{ sub {exc_g} by {exc_g} sl.bang_punct e.N; }} EMIT_EXCLAM;")
    fea.append(f"lookup EMIT_QUEST  {{ sub {qst_g} by {qst_g} sl.quest_punct e.N; }} EMIT_QUEST;")
    fea.append(f"lookup EMIT_COMMA  {{ sub {com_g} by {com_g} sl.beat_fill; }} EMIT_COMMA;")

    phrase_items = sorted(PHRASES, key=lambda x: -len(x[0]))
    word_items = sorted(WORDS.items(), key=lambda x: (-len(x[0]), x[0]))
    for phrase, slot, mood in phrase_items:
        get_emit_lookup(phrase[-1], slot, mood)
    for word, (slot, mood) in word_items:
        get_emit_lookup(word[-1], slot, mood)

    fea.append("lookup MATCH_TEXT {")
    for phrase, slot, mood in phrase_items:
        parts = [sp_g if ch == " " else f"@c_{ch}" for ch in phrase]
        lname = emit_lookups[(phrase[-1], slot, mood)]
        prefix = " ".join(parts[:-1])
        fea.append(f"  ignore sub @LET {prefix} {parts[-1]}';")
        fea.append(f"  ignore sub {prefix} {parts[-1]}' @LET;")
        fea.append(f"  sub {prefix} {parts[-1]}' lookup {lname};")
    for word, (slot, mood) in word_items:
        if not word.isalpha():
            continue
        parts = [f"@c_{ch}" for ch in word]
        lname = emit_lookups[(word[-1], slot, mood)]
        if len(parts) == 1:
            fea.append(f"  ignore sub @LET {parts[0]}';")
            fea.append(f"  ignore sub {parts[0]}' @LET;")
            fea.append(f"  sub {parts[0]}' lookup {lname};")
        else:
            prefix = " ".join(parts[:-1])
            fea.append(f"  ignore sub @LET {prefix} {parts[-1]}';")
            fea.append(f"  ignore sub {prefix} {parts[-1]}' @LET;")
            fea.append(f"  sub {prefix} {parts[-1]}' lookup {lname};")
    fea.append(f"  ignore sub {per_g}' {per_g};")
    fea.append(f"  sub {per_g}' lookup EMIT_PERIOD;")
    fea.append(f"  ignore sub {exc_g}' {exc_g};")
    fea.append(f"  sub {exc_g}' lookup EMIT_EXCLAM;")
    fea.append(f"  ignore sub {qst_g}' {qst_g};")
    fea.append(f"  sub {qst_g}' lookup EMIT_QUEST;")
    fea.append(f"  sub {com_g}' lookup EMIT_COMMA;")
    fea.append("} MATCH_TEXT;")

    fea.append("lookup PROPAGATE_MOOD {")
    fea.append("  lookupflag IgnoreBaseGlyphs;")
    fea.append("  sub m.F e.N' by e.F;")
    fea.append("  sub m.S e.N' by e.S;")
    fea.append("  sub m.H e.N' by e.H;")
    fea.append("} PROPAGATE_MOOD;")

    def fmt_expansion(emoji_list):
        if not emoji_list:
            return "m.N"
        seq = ["em.sp"]
        for i, e in enumerate(emoji_list):
            if i > 0:
                seq.append("em.gap")
            seq.append(f"em.{e}")
        return " ".join(seq)

    fea.append("lookup EXPAND_OFF {")
    for s in sorted(SLOTS.keys()):
        fea.append(f"  sub sl.{s} by m.N;")
    for em in ["e.N", "e.S", "e.F", "e.H"]:
        fea.append(f"  sub {em} by m.N;")
    fea.append("} EXPAND_OFF;")

    end_map = {"e.N": "end_neutral", "e.S": "end_silly", "e.F": "end_flirt", "e.H": "end_hype"}
    for lname, tier_idx in [("EXPAND_MILD", 0), ("EXPAND_SPICY", 2), ("EXPAND_UNHINGED", 3), ("EXPAND_MEDIUM", 1)]:
        fea.append(f"lookup {lname} {{")
        for s in sorted(SLOTS.keys()):
            exp = fmt_expansion(SLOTS[s][tier_idx])
            fea.append(f"  sub sl.{s} by {exp};")
        for em, eslot in end_map.items():
            exp = fmt_expansion(SLOTS[eslot][tier_idx])
            fea.append(f"  sub {em} by {exp};")
        fea.append(f"}} {lname};")

    fea.append("feature calt { lookup MATCH_TEXT; lookup PROPAGATE_MOOD; lookup EXPAND_MEDIUM; } calt;")
    fea.append("feature ss01 { featureNames { name \"Spice 1: Mild & Silly\"; }; lookup MATCH_TEXT; lookup PROPAGATE_MOOD; lookup EXPAND_MILD; } ss01;")
    fea.append("feature ss02 { featureNames { name \"Spice 2: Flirty & Cheeky\"; }; lookup MATCH_TEXT; lookup PROPAGATE_MOOD; lookup EXPAND_SPICY; } ss02;")
    fea.append("feature ss03 { featureNames { name \"Spice 3: Full Unhinged Emojipasta\"; }; lookup MATCH_TEXT; lookup PROPAGATE_MOOD; lookup EXPAND_UNHINGED; } ss03;")
    fea.append("feature ss04 { featureNames { name \"Emojipasta Off\"; }; lookup EXPAND_OFF; } ss04;")

    fea_str = "\n".join(fea)
    with open(f"{OUT_DIR}/{out_name}.fea", "w") as f:
        f.write(fea_str)

    addOpenTypeFeaturesFromString(font, fea_str)

    name_tbl = font["name"]
    ps_name = re.sub(r"[^A-Za-z0-9-]", "", family_name.replace(" ", ""))
    for rec in name_tbl.names:
        if rec.nameID in (1, 16):
            rec.string = family_name.encode(rec.getEncoding())
        elif rec.nameID == 4:
            rec.string = f"{family_name} Regular".encode(rec.getEncoding())
        elif rec.nameID == 6:
            rec.string = f"{ps_name}-Regular".encode(rec.getEncoding())
        elif rec.nameID == 3:
            rec.string = f"1.000;EMOJI;{ps_name}-Regular".encode(rec.getEncoding())

    ttf_path = f"{OUT_DIR}/{out_name}.ttf"
    woff2_path = f"{OUT_DIR}/{out_name}.woff2"
    font.flavor = None
    font.save(ttf_path)
    font.flavor = "woff2"
    font.save(woff2_path)

    blob = hb.Blob.from_file_path(ttf_path)
    face = hb.Face(blob)
    hb_font = hb.Font(face)
    test_str = "this is going to be so hard to finish tonight."
    mode_results = {}
    for label, feats in [("mild (ss01)", {"calt": True, "ss01": True}), ("medium (default)", {"calt": True}), ("spicy (ss02)", {"calt": True, "ss02": True}), ("unhinged (ss03)", {"calt": True, "ss03": True}), ("off (ss04)", {"calt": True, "ss04": True})]:
        buf = hb.Buffer()
        buf.add_str(test_str)
        buf.guess_segment_properties()
        hb.shape(hb_font, buf, feats)
        glyphs = [hb_font.glyph_to_string(i.codepoint) for i in buf.glyph_infos]
        emojis_out = [g for g in glyphs if g.startswith("em.") and g not in ("em.sp", "em.gap")]
        mode_results[label] = emojis_out
    print(f"Built {out_name}: TTF={os.path.getsize(ttf_path)/1024:.0f} KB, WOFF2={os.path.getsize(woff2_path)/1024:.0f} KB")
    for k, v in mode_results.items():
        print(f"  {k:18s}: {v}")

TARGETS = [
    (f"{WORK}/assets/base_fonts/Inter-Clean.ttf",             "EmojipastaSans-Inter",       "Emojipasta Sans",      1.12, -0.18),
    (f"{WORK}/assets/base_fonts/Geist-Clean.ttf",             "EmojipastaGeist",            "Emojipasta Geist",     1.12, -0.18),
    (f"{WORK}/assets/base_fonts/InstrumentSerif-Regular.ttf", "EmojipastaSerif-Instrument", "Emojipasta Serif",     1.04, -0.16),
    (f"{WORK}/assets/base_fonts/GeistMono-Clean.ttf",         "EmojipastaMono-Geist",       "Emojipasta Mono",      1.10, -0.18),
    (f"{WORK}/assets/base_fonts/ComicNeue-Bold.ttf",          "EmojipastaComic",            "Emojipasta Comic",     1.12, -0.16),
]
for args in TARGETS:
    build_emojipasta_font(*args)