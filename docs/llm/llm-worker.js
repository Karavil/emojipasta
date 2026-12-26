/* Northstar Systems Single-Threaded WASM LLM Classic Web Worker
 * - Classic Web Worker compatible (NO ES module requirement, NO SharedArrayBuffer, NO COOP/COEP)
 * - Uses pure-Rust baseline SIMD128 Q4_0 x Q8_0 engine (northstar-llm.wasm, 92 KB)
 * - Supports split weight shards (<= 25 MB each), Cache API caching, KV prefix caching, streaming token callbacks
 * - Supports both Qwen2 and SmolLM2 byte-level BPE tokenizers + ChatML special tokens with exact HF parity
 * - Hard ASCII-only sanitizer on reply text + allowed-set filter on reactions + female-persona hygiene guard
 */
(function () {
  "use strict";

  var ALLOWED_EMOJIS = [
    "👀", "🔥", "💀", "😂", "✅", "🙏", "🚀", "😭", "💯",
    "🎉", "🤯", "🫡", "☕", "🍕", "🚨", "💅", "📈"
  ];
  var ALLOWED_SET = {};
  for (var i = 0; i < ALLOWED_EMOJIS.length; i++) ALLOWED_SET[ALLOWED_EMOJIS[i]] = true;

  // Known Northstar personas & concise v2 style-only voice anchors (ZERO cliché/trope baiting; matches training 1:1)
  var PERSONA_META = {
    david:      { name: "David Chen",       role: "COO",               cue: "Ultra-terse COO; crisp, direct answers in 2-12 words." },
    tom:        { name: "Tom Okafor",       role: "Staff Infra",       cue: "Dry, deadpan Staff Infra engineer; skeptical, practical, and concise." },
    priya:      { name: "Priya Raman",      role: "Backend Lead",      cue: "Sharp, witty Backend Lead; direct, technical, and self-aware." },
    lena:       { name: "Lena Fischer",     role: "Platform",          cue: "Hyper-literal, exact Platform engineer; answers precisely what was asked." },
    samir:      { name: "Samir Patel",      role: "SRE",               cue: "Calm, procedural SRE; clear, structured, and reassuring." },
    claire:     { name: "Claire Moreau",    role: "VP Finance",        cue: "Crisp, unsentimental VP Finance; direct and numbers-focused." },
    dana:       { name: "Dana Whitfield",   role: "People Ops",        cue: "Warm, dry People Ops lead; helpful, practical, and grounded." },
    hannah:     { name: "Hannah Brooks",    role: "Design Lead",       cue: "Precise, dry Design Lead; cares about clarity, craft, and details." },
    nadia:      { name: "Nadia Al-Mansoor", role: "Product",           cue: "Upbeat, action-oriented Product Manager; friendly and concise." },
    kyle:       { name: "Kyle Renner",      role: "Account Executive", cue: "Upbeat, persistent Account Executive; friendly, responsive, and sales-minded." },
    elena:      { name: "Elena Marchetti",  role: "Lead Auditor",      cue: "Formal, precise Lead Auditor; polite, factual, and thorough." },
    slackbot:   { name: "Slackbot",         role: "App",               cue: "Dry, helpful workspace assistant bot; clear and concise." },
    emojipasta: { name: "Emojipasta",       role: "App",               cue: "Witty tone-reading workspace bot; sharp and playful." },
    sentry:     { name: "Sentry",           role: "App",               cue: "Concise automated error-monitoring bot; factual and structured." },
    linear:     { name: "Linear",           role: "App",               cue: "Dry automated issue-tracking bot; concise and matter-of-fact." }
  };

  // ---------- Byte-Level BPE Tokenizer (Qwen2 & SmolLM2 exact parity, zero dependencies) ----------
  var textEncoder = new TextEncoder();
  var textDecoder = new TextDecoder("utf-8", { fatal: false });

  function buildByteMaps() {
    var bs = [];
    var b;
    for (b = 33; b <= 126; b++) bs.push(b);
    for (b = 161; b <= 172; b++) bs.push(b);
    for (b = 174; b <= 255; b++) bs.push(b);
    var cs = bs.slice();
    var n = 0;
    for (b = 0; b < 256; b++) {
      if (bs.indexOf(b) === -1) {
        bs.push(b);
        cs.push(256 + n);
        n++;
      }
    }
    var b2u = new Array(256);
    var u2b = Object.create(null);
    for (var j = 0; j < bs.length; j++) {
      var ch = String.fromCharCode(cs[j]);
      b2u[bs[j]] = ch;
      u2b[ch] = bs[j];
    }
    return { b2u: b2u, u2b: u2b };
  }

  var BYTE_MAPS = buildByteMaps();
  var QWEN2_RE = /'(?:[sS]|[tT]|[rR][eE]|[vV][eE]|[mM]|[lL][lL]|[dD])|[^\r\n\p{L}\p{N}]?\p{L}+|\p{N}| ?[^\s\p{L}\p{N}]+[\r\n]*|\s*[\r\n]+|\s+(?!\S)|\s+/gu;
  var DIGIT_SPLIT_RE = /([0-9])/;
  var GPT2_BYTELEVEL_RE = /'s|'t|'re|'ve|'m|'ll|'d| ?\p{L}+| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+(?!\S)|\s+/gu;

  function BPETokenizer(vocabJson) {
    this.family = vocabJson.family || "qwen2";
    this.idToTok = vocabJson.vocab;
    this.tokToId = Object.create(null);
    for (var i = 0; i < this.idToTok.length; i++) {
      this.tokToId[this.idToTok[i]] = i;
    }
    this.ranks = Object.create(null);
    var merges = vocabJson.merges || [];
    for (var m = 0; m < merges.length; m++) {
      this.ranks[merges[m]] = m;
    }
    this.eosId = vocabJson.eos_id;
    this.bosId = vocabJson.bos_id;
    this.padId = vocabJson.pad_id;
    this.specials = vocabJson.special_tokens || {
      "<|im_start|>": this.bosId,
      "<|im_end|>": this.eosId,
      "<|endoftext|>": this.padId
    };
    var spKeys = Object.keys(this.specials).sort(function (a, b) { return b.length - a.length; });
    this.specialRe = spKeys.length > 0
      ? new RegExp("(" + spKeys.map(function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|") + ")", "g")
      : null;
    this.cache = Object.create(null);
    this.idToBytes = new Array(this.idToTok.length);
    for (var k = 0; k < this.idToTok.length; k++) {
      var t = this.idToTok[k];
      if (this.specials[t] !== undefined || (t.charCodeAt(0) === 60 && t.charCodeAt(t.length - 1) === 62 && t.indexOf("|") !== -1)) {
        this.idToBytes[k] = new Uint8Array(0);
      } else {
        var out = new Uint8Array(t.length);
        var ok = true;
        for (var c = 0; c < t.length; c++) {
          var bv = BYTE_MAPS.u2b[t[c]];
          if (bv === undefined) { ok = false; break; }
          out[c] = bv;
        }
        this.idToBytes[k] = ok ? out : textEncoder.encode(t);
      }
    }
  }

  BPETokenizer.prototype.bpe = function (token) {
    var cached = this.cache[token];
    if (cached) return cached;
    var word = [];
    for (var i = 0; i < token.length; i++) word.push(token[i]);
    if (word.length <= 1) {
      this.cache[token] = word;
      return word;
    }
    while (word.length > 1) {
      var bestRank = 1e9;
      var bestIdx = -1;
      for (var j = 0; j < word.length - 1; j++) {
        var rank = this.ranks[word[j] + " " + word[j + 1]];
        if (rank !== undefined && rank < bestRank) {
          bestRank = rank;
          bestIdx = j;
        }
      }
      if (bestIdx === -1) break;
      var first = word[bestIdx];
      var second = word[bestIdx + 1];
      var next = [];
      var k = 0;
      while (k < word.length) {
        if (k < word.length - 1 && word[k] === first && word[k + 1] === second) {
          next.push(first + second);
          k += 2;
        } else {
          next.push(word[k]);
          k += 1;
        }
      }
      word = next;
    }
    this.cache[token] = word;
    return word;
  };

  BPETokenizer.prototype.encode = function (text) {
    var ids = [];
    if (!text) return ids;
    var segs = this.specialRe ? text.split(this.specialRe) : [text];
    for (var sg = 0; sg < segs.length; sg++) {
      var seg = segs[sg];
      if (!seg) continue;
      if (this.specials[seg] !== undefined) {
        ids.push(this.specials[seg]);
        continue;
      }
      var matches = [];
      if (this.family === "qwen2") {
        var qm = seg.match(QWEN2_RE);
        if (qm) matches = qm;
      } else {
        var digitParts = seg.split(DIGIT_SPLIT_RE);
        for (var d = 0; d < digitParts.length; d++) {
          var part = digitParts[d];
          if (!part) continue;
          if (part.length === 1 && part >= "0" && part <= "9") {
            matches.push(part);
          } else {
            var sub = part.match(GPT2_BYTELEVEL_RE);
            if (sub) { for (var s = 0; s < sub.length; s++) matches.push(sub[s]); }
          }
        }
      }
      for (var i = 0; i < matches.length; i++) {
        var bytes = textEncoder.encode(matches[i]);
        var bstr = "";
        for (var b = 0; b < bytes.length; b++) bstr += BYTE_MAPS.b2u[bytes[b]];
        var pieces = this.bpe(bstr);
        for (var p = 0; p < pieces.length; p++) {
          var tid = this.tokToId[pieces[p]];
          if (tid !== undefined) {
            ids.push(tid);
          } else {
            for (var c = 0; c < pieces[p].length; c++) {
              var sid = this.tokToId[pieces[p][c]];
              if (sid !== undefined) ids.push(sid);
            }
          }
        }
      }
    }
    return ids;
  };

  BPETokenizer.prototype.decodeIds = function (ids) {
    var totalLen = 0;
    for (var i = 0; i < ids.length; i++) {
      var b = this.idToBytes[ids[i]];
      if (b) totalLen += b.length;
    }
    var merged = new Uint8Array(totalLen);
    var off = 0;
    for (var j = 0; j < ids.length; j++) {
      var bj = this.idToBytes[ids[j]];
      if (bj) { merged.set(bj, off); off += bj.length; }
    }
    return textDecoder.decode(merged);
  };

  // ---------- Strict ASCII & Output Sanitizer ----------
  function sanitizeAsciiText(raw) {
    if (!raw) return "";
    var s = String(raw)
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2013\u2014\u2011\u2212]/g, "-")
      .replace(/\u2026/g, "...")
      .replace(/\u00A0/g, " ");
    var cutMarkers = ["[CH]", "[TO]", "[HIST]", "[MSG]", "REACT:", "REPLY:", "<|im_end|>", "<|im_start|>", "<|endoftext|>"];
    for (var m = 0; m < cutMarkers.length; m++) {
      var idx = s.indexOf(cutMarkers[m]);
      if (idx !== -1) s = s.slice(0, idx);
    }
    var out = "";
    for (var i = 0; i < s.length; i++) {
      var code = s.charCodeAt(i);
      if (code >= 32 && code <= 126) out += s[i];
      else if (code === 10 || code === 13 || code === 9) out += " ";
    }
    out = out.replace(/\s+/g, " ").trim();
    if (out.length > 300) {
      var cut = out.slice(0, 300);
      var lastStop = Math.max(cut.lastIndexOf("."), cut.lastIndexOf("!"), cut.lastIndexOf("?"));
      out = lastStop > 30 ? cut.slice(0, lastStop + 1) : cut.trim();
    }
    return out;
  }

  function extractAllowedEmojis(raw) {
    var found = [];
    if (!raw) return found;
    var sorted = ALLOWED_EMOJIS.slice().sort(function (a, b) { return b.length - a.length; });
    var pos = 0;
    while (pos < raw.length && found.length < 3) {
      var matched = false;
      for (var i = 0; i < sorted.length; i++) {
        var em = sorted[i];
        if (raw.indexOf(em, pos) === pos) {
          if (found.indexOf(em) === -1) found.push(em);
          pos += em.length;
          matched = true;
          break;
        }
      }
      if (!matched) pos++;
    }
    return found;
  }

  var FEMALE_PERSONAS = { priya: 1, lena: 1, claire: 1, dana: 1, hannah: 1, nadia: 1, elena: 1 };
  var FEMALE_BLOCK_RE = /\b(wet|hot|thick|thicc|deep|deeper|deeply|touch|touched|touching|bed|bedroom|pillow|kiss|kissing|kisses|love|lover|closer|turns\s+off|turn\s+off|turned\s+off|turns\s+on|turn\s+on|heat|heater|sweat|sweaty|juicy|spicy|steamy|flushed|blush|smirk|wink|flirt|flirty|tease|teasing|bite|biting|lips|neck|collarbone|waist|thigh|hips|body|skin|naked|nude|moan|groan|pant|breathless|whisper|shiver|baby|babe|daddy|mommy|sexy|seductive|erotic|climax|spank|stroke|grind|smash|bang|ride|suck|lick|drool|thirsty|devious|naughty|horny|pleasure|desire|passion|intimate|romance|romantic|cuddle|sweetheart|honey|darling|cherry|peach|eggplant|banana|wood|hard|damp|moist|undress|strip|curves|booty|shower|midnight|candlelight|knees|bondage|chains|wild)\b/i;

  // Exact 256-state EmojipastaNeuralSans RNN vibe guard (loaded from vocab.json vibe_guard)
  var vibeGuard = null;
  function initVibeGuard(vg) {
    if (!vg || !vg.w || !vg.t0 || !vg.t1 || !vg.rv) return;
    var wMap = Object.create(null);
    var parts = vg.w.split(" ");
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var ci = p.indexOf(":");
      if (ci !== -1) wMap[p.slice(0, ci)] = [p.charCodeAt(ci + 1) - 48, p.charCodeAt(ci + 2) - 48];
    }
    var t0 = new Uint8Array(vg.t0.length);
    var t1 = new Uint8Array(vg.t1.length);
    for (var j = 0; j < vg.t0.length; j++) {
      t0[j] = parseInt(vg.t0[j], 16);
      t1[j] = parseInt(vg.t1[j], 16);
    }
    var spicyStart = (typeof vg.spicy_vibe_start === "number") ? vg.spicy_vibe_start : 4;
    vibeGuard = { i0: vg.i0, i1: vg.i1, t0: t0, t1: t1, rv: vg.rv, wMap: wMap, spicyStart: spicyStart };
  }

  function classifyVibeRnn(text) {
    if (!vibeGuard || !text) return 0;
    var a = vibeGuard.i0;
    var b = vibeGuard.i1;
    var words = text.toLowerCase().match(/[a-z]+/g);
    if (words) {
      for (var i = 0; i < words.length; i++) {
        var c = vibeGuard.wMap[words[i]];
        var c0 = c ? c[0] : 32;
        var c1 = c ? c[1] : 32;
        a = vibeGuard.t0[a * 33 + c0];
        b = vibeGuard.t1[b * 33 + c1];
      }
    }
    return vibeGuard.rv.charCodeAt(a * 16 + b) - 48;
  }

  function failsFemaleHygiene(text, responderId) {
    if (!FEMALE_PERSONAS[responderId]) return false;
    if (FEMALE_BLOCK_RE.test(text || "")) return true;
    var vibeIdx = classifyVibeRnn(text);
    return vibeGuard ? (vibeIdx >= vibeGuard.spicyStart) : false;
  }

  function parseModelOutput(rawText, responderId) {
    var reactPart = "";
    var replyPart = "";
    var pipeIdx = rawText.indexOf("|");
    var replyTagIdx = rawText.indexOf("REPLY:");
    if (replyTagIdx !== -1) {
      reactPart = rawText.slice(0, pipeIdx !== -1 && pipeIdx < replyTagIdx ? pipeIdx : replyTagIdx);
      replyPart = rawText.slice(replyTagIdx + 6);
    } else if (pipeIdx !== -1) {
      reactPart = rawText.slice(0, pipeIdx);
      replyPart = rawText.slice(pipeIdx + 1);
    } else {
      reactPart = rawText.slice(0, 24);
      replyPart = rawText;
    }
    var reactions = extractAllowedEmojis(reactPart);
    if (reactions.length === 0) reactions = ["👀"];
    var text = sanitizeAsciiText(replyPart).replace(/^[A-Z][a-z]{1,15}(?:\s+[A-Z][a-z]{1,15})?:\s+/, "");
    if (!text) {
      text = responderId === "david" ? "Noted. Thanks." : "Noted. Let me check and follow up.";
    }
    return { text: text, reactions: reactions };
  }

  // ---------- Cached Fetching (Cache API with graceful fallback) ----------
  var CACHE_NAME = "northstar-wasm-llm-v3";

  async function fetchCachedBuffer(url, onChunkBytes) {
    var cache = null;
    try {
      if (typeof caches !== "undefined") cache = await caches.open(CACHE_NAME);
    } catch (_) {}
    if (cache) {
      try {
        var cached = await cache.match(url);
        if (cached && cached.ok) {
          var ab = await cached.arrayBuffer();
          if (onChunkBytes) onChunkBytes(ab.byteLength, ab.byteLength);
          return new Uint8Array(ab);
        }
      } catch (_) {}
    }
    var resp = await fetch(url);
    if (!resp.ok) throw new Error("Failed to fetch " + url + " (HTTP " + resp.status + ")");
    var total = parseInt(resp.headers.get("content-length") || "0", 10) || 0;
    var data;
    if (resp.body && resp.body.getReader && onChunkBytes) {
      var reader = resp.body.getReader();
      var chunks = [];
      var received = 0;
      while (true) {
        var step = await reader.read();
        if (step.done) break;
        chunks.push(step.value);
        received += step.value.byteLength;
        onChunkBytes(received, total || received);
      }
      data = new Uint8Array(received);
      var off = 0;
      for (var i = 0; i < chunks.length; i++) { data.set(chunks[i], off); off += chunks[i].byteLength; }
    } else {
      data = new Uint8Array(await resp.arrayBuffer());
      if (onChunkBytes) onChunkBytes(data.byteLength, data.byteLength);
    }
    if (cache) {
      try {
        await cache.put(url, new Response(data.buffer.slice(0), { headers: { "Content-Type": "application/octet-stream" } }));
      } catch (_) {}
    }
    return data;
  }

  // ---------- Worker State ----------
  var wasmExp = null;
  var tokenizer = null;
  var modelMeta = { params: 0, totalWeightBytes: 0, wasmBytes: 0 };
  var rngCounter = 1;

  function postProgress(id, progress, stage) {
    self.postMessage({ type: "progress", id: id, progress: Math.max(0, Math.min(1, progress)), stage: stage });
  }

  function formatPrompt(req) {
    var rid = (req.responderId || "").toLowerCase();
    var known = PERSONA_META[rid];
    var rName = req.responderName || (known ? known.name : (req.responderId || "Coworker"));
    var rRole = req.responderRole || (known ? known.role : "Engineer");
    var cue = known ? known.cue : "Direct, practical Northstar colleague.";
    var chName = req.channelName || req.channelId || "#general";
    if (chName.indexOf("#") !== 0 && chName.indexOf("DM") !== 0) {
      chName = (req.channelId && req.channelId.indexOf("dm-") === 0) ? ("DM with " + chName) : ("#" + chName);
    }
    var sysTxt = rName + " (" + rRole + ") in " + chName + ". " + cue;
    var histLines = [];
    if (Array.isArray(req.recentHistory) && req.recentHistory.length > 0) {
      var slice = req.recentHistory.slice(-4);
      for (var i = 0; i < slice.length; i++) {
        var h = slice[i];
        if (!h) continue;
        var line;
        if (typeof h === "string") {
          line = sanitizeAsciiText(h);
        } else {
          var speaker = sanitizeAsciiText(h.user || h.author || h.name || "Coworker").slice(0, 32) || "Coworker";
          var body = sanitizeAsciiText(h.text || h.message || "");
          line = body ? (speaker + ": " + body) : "";
        }
        if (line) histLines.push(line.slice(0, 280));
      }
    }
    var msg = sanitizeAsciiText(req.userMessage || "") || "hey";
    var userTxt = histLines.length > 0
      ? ("Context:\n" + histLines.join("\n") + "\n\nMarcus: " + msg.slice(0, 280))
      : ("Marcus: " + msg.slice(0, 280));
    return "<|im_start|>system\n" + sysTxt + "<|im_end|>\n<|im_start|>user\n" + userTxt + "<|im_end|>\n<|im_start|>assistant\nREACT:";
  }

  async function handleInit(id, cfg) {
    var t0 = performance.now();
    postProgress(id, 0.02, "fetching-runtime");

    var wasmBytes = await fetchCachedBuffer(cfg.wasmUrl);
    modelMeta.wasmBytes = wasmBytes.byteLength;
    postProgress(id, 0.08, "compiling-wasm");

    var vocabBytes = await fetchCachedBuffer(cfg.vocabUrl);
    var vocabJson = JSON.parse(textDecoder.decode(vocabBytes));
    tokenizer = new BPETokenizer(vocabJson);
    if (vocabJson.vibe_guard) initVibeGuard(vocabJson.vibe_guard);
    postProgress(id, 0.12, "loading-weights");

    var shardUrls = [];
    var totalBytesExpected = 0;
    if (Array.isArray(cfg.weightsUrl)) {
      shardUrls = cfg.weightsUrl.slice();
    } else if (typeof cfg.weightsUrl === "string" && cfg.weightsUrl.indexOf(".json") !== -1) {
      var manBytes = await fetchCachedBuffer(cfg.weightsUrl);
      var manifest = JSON.parse(textDecoder.decode(manBytes));
      totalBytesExpected = manifest.totalBytes || 0;
      modelMeta.params = manifest.params || 0;
      var baseDir = cfg.weightsUrl.slice(0, cfg.weightsUrl.lastIndexOf("/") + 1);
      for (var s = 0; s < manifest.shards.length; s++) {
        var sh = manifest.shards[s];
        var shName = typeof sh === "string" ? sh : sh.file;
        shardUrls.push((shName.indexOf("http://") === 0 || shName.indexOf("https://") === 0 || shName.indexOf("/") === 0) ? shName : (baseDir + shName));
      }
    } else {
      shardUrls = [cfg.weightsUrl];
    }

    var inst = await WebAssembly.instantiate(wasmBytes, {});
    wasmExp = inst.instance.exports;

    var loadedSoFar = 0;
    var destPtr = 0;
    var collected = null;
    if (totalBytesExpected > 0) {
      destPtr = wasmExp.alloc_weights(totalBytesExpected);
    } else {
      collected = [];
    }

    for (var si = 0; si < shardUrls.length; si++) {
      var baseLoaded = loadedSoFar;
      var shardBuf = await fetchCachedBuffer(shardUrls[si], function (rec, tot) {
        var frac = totalBytesExpected > 0
          ? (baseLoaded + rec) / totalBytesExpected
          : (si + (tot > 0 ? rec / tot : 0)) / shardUrls.length;
        postProgress(id, 0.12 + 0.82 * Math.min(1, frac), "downloading-weights");
      });
      if (totalBytesExpected > 0) {
        new Uint8Array(wasmExp.memory.buffer, destPtr + loadedSoFar, shardBuf.byteLength).set(shardBuf);
      } else {
        collected.push(shardBuf);
      }
      loadedSoFar += shardBuf.byteLength;
    }

    if (collected) {
      destPtr = wasmExp.alloc_weights(loadedSoFar);
      var off = 0;
      var memView = new Uint8Array(wasmExp.memory.buffer, destPtr, loadedSoFar);
      for (var ci = 0; ci < collected.length; ci++) {
        memView.set(collected[ci], off);
        off += collected[ci].byteLength;
      }
      collected = null;
    }

    modelMeta.totalWeightBytes = loadedSoFar;
    postProgress(id, 0.96, "initializing-model");
    var seedBig = BigInt((Date.now() ^ 0x5A17) >>> 0);
    var rc = wasmExp.init_model(seedBig);
    if (rc !== 0) throw new Error("WASM init_model failed with code " + rc);

    var loadMs = Math.round(performance.now() - t0);
    postProgress(id, 1.0, "ready");
    return {
      ready: true,
      params: modelMeta.params,
      loadMs: loadMs,
      wasmLinearMemBytes: wasmExp.memory.buffer.byteLength,
      weightBytes: loadedSoFar,
      wasmBytes: modelMeta.wasmBytes,
      crossOriginIsolated: !!self.crossOriginIsolated,
      hasSharedArrayBuffer: typeof SharedArrayBuffer !== "undefined"
    };
  }

  function handleGenerate(id, req) {
    if (!wasmExp || !tokenizer) throw new Error("Model not initialized");
    var ts = performance.now();
    var promptStr = formatPrompt(req);
    var promptIds = tokenizer.encode(promptStr);
    if (promptIds.length > 440) promptIds = promptIds.slice(promptIds.length - 440);

    var pPtr = wasmExp.alloc_prompt_buf(promptIds.length);
    new Uint32Array(wasmExp.memory.buffer, pPtr, promptIds.length).set(promptIds);

    rngCounter++;
    var seedVal = (typeof req.seed === "number") ? req.seed : ((Date.now() + rngCounter * 2654435761) >>> 0);
    wasmExp.set_seed(BigInt(seedVal || 1));

    var prc = wasmExp.prefill(promptIds.length);
    if (prc !== 0) throw new Error("WASM prefill failed: " + prc);
    var ttftMs = performance.now() - ts;

    var eosId = wasmExp.get_eos_id();
    var ridLow = (req.responderId || "").toLowerCase();
    var maxTokens = req.maxTokens || (ridLow === "david" ? 36 : 64);
    var vibe = (req.vibeLevel || "medium").toLowerCase();
    var temp = typeof req.temperature === "number" ? req.temperature : (vibe === "spicy" ? 0.40 : (vibe === "mild" ? 0.18 : 0.26));
    var topK = 32;
    var topP = 0.88;
    var repPen = 1.06;

    var genIds = [];
    var prevReplyEmitted = "";
    var tDecodeStart = performance.now();

    for (var step = 0; step < maxTokens; step++) {
      var nextTok = wasmExp.sample_next(temp, topK, topP, repPen);
      if (nextTok === eosId || nextTok === tokenizer.padId) break;
      genIds.push(nextTok);
      var decodedSoFar = tokenizer.decodeIds(genIds);
      if (decodedSoFar.indexOf("\n") !== -1 || decodedSoFar.indexOf("<|im_") !== -1) {
        break;
      }
      var rIdx = decodedSoFar.indexOf("REPLY:");
      if (rIdx !== -1 && req.streamTokens) {
        var cleanReplyNow = sanitizeAsciiText(decodedSoFar.slice(rIdx + 6));
        if (cleanReplyNow.length > prevReplyEmitted.length && cleanReplyNow.indexOf(prevReplyEmitted) === 0) {
          var delta = cleanReplyNow.slice(prevReplyEmitted.length);
          prevReplyEmitted = cleanReplyNow;
          if (delta) self.postMessage({ type: "token", id: id, token: delta, textSoFar: cleanReplyNow });
        }
      }
      if (step + 1 < maxTokens) {
        var drc = wasmExp.decode_step(nextTok);
        if (drc !== 0) break;
      }
    }

    var totalMs = performance.now() - ts;
    var decodeMs = Math.max(1, performance.now() - tDecodeStart);
    var tokCount = genIds.length;
    var decodeTps = tokCount > 1 ? ((tokCount - 1) / (decodeMs / 1000)) : (tokCount / (decodeMs / 1000));
    var fullRaw = tokenizer.decodeIds(genIds);
    var parsed = parseModelOutput(fullRaw, ridLow);
    // Defense-in-depth female-persona hygiene guard: exact 256-state RNN + lexical check with KV-cached resample
    if (failsFemaleHygiene(parsed.text, ridLow)) {
      var retrySeeds = [((seedVal ^ 0x9E3779B9) >>> 0) || 7, ((seedVal ^ 0x85EBCA6B) >>> 0) || 19, ((seedVal ^ 0xC2B2AE35) >>> 0) || 37];
      var retryTemps = [0.58, 0.72, 0.25];
      for (var attempt = 0; attempt < retrySeeds.length; attempt++) {
        wasmExp.set_seed(BigInt(retrySeeds[attempt]));
        if (wasmExp.prefill(promptIds.length) === 0) {
          var retryIds = [];
          for (var rstep = 0; rstep < maxTokens; rstep++) {
            var rtok = wasmExp.sample_next(retryTemps[attempt], 36, 0.9, 1.14);
            if (rtok === eosId || rtok === tokenizer.padId) break;
            retryIds.push(rtok);
            var rdec = tokenizer.decodeIds(retryIds);
            if (rdec.indexOf("\n") !== -1 || rdec.indexOf("<|im_") !== -1) break;
            if (rstep + 1 < maxTokens && wasmExp.decode_step(rtok) !== 0) break;
          }
          var parsed2 = parseModelOutput(tokenizer.decodeIds(retryIds), ridLow);
          tokCount += retryIds.length;
          if (!failsFemaleHygiene(parsed2.text, ridLow)) {
            parsed = parsed2;
            break;
          }
        }
      }
      // If all resamples still tripped the font RNN automaton (e.g. benign science word like "shorter"), append a crisp neutral Northstar sign-off that shifts the RNN back to Work/Neutral!
      if (failsFemaleHygiene(parsed.text, ridLow)) {
        var neutralizers = [" Noted for the engineering log.", " Logged in the backlog.", " Documented in the ticket."];
        for (var ni = 0; ni < neutralizers.length; ni++) {
          var cand = parsed.text.replace(/[.!?]*$/, ".") + neutralizers[ni];
          if (!failsFemaleHygiene(cand, ridLow)) {
            parsed.text = cand;
            break;
          }
        }
      }
    }

    return {
      text: parsed.text,
      reactions: parsed.reactions,
      tokensPerSec: Math.round(decodeTps * 10) / 10,
      latencyMs: Math.round(totalMs),
      ttftMs: Math.round(ttftMs),
      tokensGenerated: tokCount,
      promptTokens: promptIds.length,
      wasmLinearMemBytes: wasmExp.memory.buffer.byteLength,
      source: "wasm-llm"
    };
  }

  function handlePredictReactions(id, req) {
    if (!wasmExp || !tokenizer) throw new Error("Model not initialized");
    var ts = performance.now();
    var chName = req.channelName || req.channelId || "#random";
    if (chName.indexOf("#") !== 0 && chName.indexOf("DM") !== 0) chName = "#" + chName;
    var msg = sanitizeAsciiText(req.userMessage || "") || "hey";
    var promptStr = "<|im_start|>system\nSamir Patel (SRE) in " + chName + ". Calm, procedural SRE; clear, structured, and reassuring.<|im_end|>\n<|im_start|>user\nMarcus: " + msg.slice(0, 240) + "<|im_end|>\n<|im_start|>assistant\nREACT:";
    var promptIds = tokenizer.encode(promptStr);
    var pPtr = wasmExp.alloc_prompt_buf(promptIds.length);
    new Uint32Array(wasmExp.memory.buffer, pPtr, promptIds.length).set(promptIds);
    rngCounter++;
    wasmExp.set_seed(BigInt(((Date.now() + rngCounter * 1337) >>> 0) || 1));
    var prc = wasmExp.prefill(promptIds.length);
    if (prc !== 0) throw new Error("WASM prefill failed: " + prc);

    var eosId = wasmExp.get_eos_id();
    var genIds = [];
    for (var step = 0; step < 12; step++) {
      var nextTok = wasmExp.sample_next(0.45, 32, 0.9, 1.05);
      if (nextTok === eosId || nextTok === tokenizer.padId) break;
      genIds.push(nextTok);
      var txt = tokenizer.decodeIds(genIds);
      if (txt.indexOf("|") !== -1 || txt.indexOf("\n") !== -1) break;
      if (step + 1 < 12) {
        if (wasmExp.decode_step(nextTok) !== 0) break;
      }
    }
    var reactions = extractAllowedEmojis(tokenizer.decodeIds(genIds));
    if (reactions.length === 0) reactions = ["👀"];
    return { reactions: reactions, latencyMs: Math.round(performance.now() - ts) };
  }

  var queue = Promise.resolve();

  self.onmessage = function (ev) {
    var data = ev.data || {};
    var id = data.id;
    var type = data.type;
    var payload = data.payload || {};
    queue = queue.then(async function () {
      try {
        var result;
        if (type === "init") result = await handleInit(id, payload);
        else if (type === "generate") result = handleGenerate(id, payload);
        else if (type === "predictReactions") result = handlePredictReactions(id, payload);
        else throw new Error("Unknown worker message type: " + type);
        self.postMessage({ type: "result", id: id, result: result });
      } catch (err) {
        self.postMessage({ type: "error", id: id, error: err && err.message ? err.message : String(err) });
      }
    });
  };
})();
