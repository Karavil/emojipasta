/* Northstar Systems In-Browser Single-Threaded WASM LLM Client
 * Drop-in plain <script src="./llm-client.js"></script> exposing window.EmojipastaLLM
 * Works on static GitHub Pages with ZERO bundler, ZERO COOP/COEP headers, ZERO SharedArrayBuffer.
 */
(function (global) {
  "use strict";

  var scriptEl = typeof document !== "undefined" ? document.currentScript : null;
  var scriptSrc = (scriptEl && scriptEl.src) ? scriptEl.src : (typeof location !== "undefined" ? location.href : "./");
  var BASE_DIR = scriptSrc.slice(0, scriptSrc.lastIndexOf("/") + 1);

  function resolveUrl(u, fallbackFile) {
    if (!u) return new URL(fallbackFile, BASE_DIR).href;
    if (Array.isArray(u)) return u.map(function (x) { return new URL(x, BASE_DIR).href; });
    return new URL(u, typeof location !== "undefined" ? location.href : BASE_DIR).href;
  }

  var status = {
    state: "idle",
    progress: 0,
    params: null,
    error: null
  };

  var worker = null;
  var initPromise = null;
  var reqCounter = 0;
  var pending = Object.create(null);

  function ensureWorker(workerUrl) {
    if (worker) return worker;
    var wUrl = resolveUrl(workerUrl, "llm-worker.js");
    // Explicitly a classic Web Worker (no { type: "module" }) for maximum browser compatibility
    worker = new Worker(wUrl);
    worker.onmessage = function (ev) {
      var msg = ev.data || {};
      var entry = pending[msg.id];
      if (!entry) return;
      if (msg.type === "progress") {
        status.progress = msg.progress;
        if (typeof entry.onProgress === "function") {
          try { entry.onProgress(msg.progress, msg.stage); } catch (_) {}
        }
      } else if (msg.type === "token") {
        if (typeof entry.onToken === "function") {
          try { entry.onToken(msg.token, msg.textSoFar); } catch (_) {}
        }
      } else if (msg.type === "result") {
        delete pending[msg.id];
        entry.resolve(msg.result);
      } else if (msg.type === "error") {
        delete pending[msg.id];
        entry.reject(new Error(msg.error || "Worker error"));
      }
    };
    worker.onerror = function (err) {
      var e = new Error("LLM worker crashed: " + (err && err.message ? err.message : "unknown error"));
      status.state = "error";
      status.error = e.message;
      var keys = Object.keys(pending);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        pending[k].reject(e);
        delete pending[k];
      }
    };
    return worker;
  }

  function callWorker(type, payload, callbacks) {
    return new Promise(function (resolve, reject) {
      var id = ++reqCounter;
      pending[id] = {
        resolve: resolve,
        reject: reject,
        onProgress: callbacks && callbacks.onProgress,
        onToken: callbacks && callbacks.onToken
      };
      worker.postMessage({ type: type, id: id, payload: payload });
    });
  }

  var EmojipastaLLM = {
    init: function (opts) {
      opts = opts || {};
      if (status.state === "ready" && initPromise && !opts.force) {
        return initPromise;
      }
      if (status.state === "loading" && initPromise && !opts.force) {
        return initPromise;
      }
      status.state = "loading";
      status.progress = 0;
      status.error = null;
      ensureWorker(opts.workerUrl);
      var cfg = {
        wasmUrl: resolveUrl(opts.wasmUrl, "northstar-llm.wasm"),
        weightsUrl: resolveUrl(opts.weightsUrl, "weights-manifest.json"),
        vocabUrl: resolveUrl(opts.vocabUrl, "vocab.json")
      };
      initPromise = callWorker("init", cfg, { onProgress: opts.onProgress })
        .then(function (res) {
          status.state = "ready";
          status.progress = 1;
          status.params = res.params;
          status.error = null;
          return {
            ready: true,
            params: res.params,
            loadMs: res.loadMs,
            wasmLinearMemBytes: res.wasmLinearMemBytes,
            weightBytes: res.weightBytes,
            wasmBytes: res.wasmBytes,
            crossOriginIsolated: res.crossOriginIsolated,
            hasSharedArrayBuffer: res.hasSharedArrayBuffer
          };
        })
        .catch(function (err) {
          status.state = "error";
          status.error = err && err.message ? err.message : String(err);
          initPromise = null;
          throw err;
        });
      return initPromise;
    },

    getStatus: function () {
      return {
        state: status.state,
        progress: status.progress,
        params: status.params,
        error: status.error
      };
    },

    generateReply: function (opts) {
      opts = opts || {};
      if (status.state !== "ready") {
        return Promise.reject(new Error("EmojipastaLLM is not ready (state=" + status.state + "). Call init() first."));
      }
      var payload = {
        channelId: opts.channelId || "",
        channelName: opts.channelName || "",
        responderId: opts.responderId || "",
        responderName: opts.responderName || "",
        responderRole: opts.responderRole || "",
        userMessage: opts.userMessage || "",
        recentHistory: Array.isArray(opts.recentHistory) ? opts.recentHistory : [],
        vibeLevel: opts.vibeLevel || "medium",
        temperature: opts.temperature,
        maxTokens: opts.maxTokens,
        seed: opts.seed,
        streamTokens: typeof opts.onToken === "function"
      };
      return callWorker("generate", payload, { onToken: opts.onToken });
    },

    predictReactions: function (opts) {
      opts = opts || {};
      if (status.state !== "ready") {
        return Promise.reject(new Error("EmojipastaLLM is not ready (state=" + status.state + "). Call init() first."));
      }
      var payload = {
        channelId: opts.channelId || "",
        channelName: opts.channelName || "",
        userMessage: opts.userMessage || "",
        vibeLevel: opts.vibeLevel || "medium"
      };
      return callWorker("predictReactions", payload).then(function (res) {
        return res.reactions;
      });
    }
  };

  global.EmojipastaLLM = EmojipastaLLM;
})(typeof window !== "undefined" ? window : self);
