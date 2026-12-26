(function () {
  var PERSONA_LINES = {
    david: [
      'Noted. Thanks.',
      'Send the deck before noon. Noted.',
      'Let us align on Q4 headcount Friday.',
      'Interesting framing. Put fifteen minutes on my calendar.',
      'Appreciate the update. Keep it brief.'
    ],
    tom: [
      'Please tell me we are not deploying this on Friday.',
      'Checking the cluster logs now, hold my coffee.',
      'Reverted the config, gateway is breathing again.',
      'On-call has aged me ten years this week.',
      'Looks green on staging, do not jinx it.'
    ],
    priya: [
      'Checked the traces, it is the retry loop again.',
      'Schema migration is green, pushing the fix shortly.',
      'Good catch, I can patch that right after standup.',
      'Benchmarks look solid, latency dropped forty percent.'
    ],
    lena: [
      'Queue lag dropped after swapping replicas.',
      'We should delete that cron job before it achieves sentience.',
      'Added a guard so the worker stops eating memory.',
      'Clean fix, shipping it behind the feature flag.'
    ],
    samir: [
      'Freezing deploys until p99 drops back under two hundred ms.',
      'Shifted traffic off the noisy replica, error budget is steady.',
      'Copying that into the incident timeline right now.',
      'Keep speculation out of the channel until metrics settle.'
    ],
    hannah: [
      'The kerning on that button is personally attacking me.',
      'Obsessed with how clean this looks, zero notes.',
      'Wait why does this font have opinions about my lunch order.',
      'Dropping the updated mock in the canvas right now.'
    ],
    nadia: [
      'Love the energy, adding that straight to the Q4 roadmap.',
      'Can we get a clean demo ready before the board sync Thursday?',
      'Great callout, let us scope a small v1 first.',
      'Customers are going to lose their minds over this.'
    ],
    claire: [
      'Approved if it stays under twenty dollars.',
      'Finance reviewed the cloud bill and I need a strong coffee.',
      'Put the line item in the Q4 forecast sheet before Friday.',
      'Every single GPU minute is being watched with eagle eyes.'
    ],
    dana: [
      'So glad we are bringing our authentic selves to this thread.',
      'Reminder to log your wellness hours after the rollback.',
      'Love the psychological safety in this channel today.',
      'Sending good vibes and a calendar invite for the retro.'
    ],
    alp: [
      'Haha glad the neural font is behaving in Slack. Try flipping it to Spicy.',
      'If you know any families looking for a real math tutor, send them goblins.com/parents.',
      'Zero JavaScript in that font by the way, pure OpenType GSUB lookup tables.',
      'Tell Hannah I stand by the kerning.'
    ],
    slackbot: [
      'Ask anyone here for the font or github repo if you want the files.',
      'Try typing /spicy or /giphy prod to test the workspace.',
      'Beep boop. Still running on pure OpenType lookup tables.'
    ]
  };

  function pickReactions(text) {
    var t = (text || '').toLowerCase();
    var out = [];
    if (/deploy|prod|down|crash|bug|broken|outage|rollback/.test(t)) out.push('🚨', '🔥');
    else if (/budget|money|cost|spend|bill|raise|cut|revenue/.test(t)) out.push('💸', '👀');
    else if (/coffee|espresso|pizza|lunch|food|hungry/.test(t)) out.push('☕', '🍕');
    else if (/ship|launch|merged|green|fixed|done|awesome|nice|love|great/.test(t)) out.push('🚀', '🙌');
    else if (/lol|haha|lmao|unhinged|wild|crazy|bruh|wtf/.test(t)) out.push('💀', '😂');
    else if (/thanks|thank|appreciate|noted/.test(t)) out.push('🙏', '✅');
    else out.push('👀');
    return out.slice(0, 2);
  }

  var cursors = {};
  window.EmojipastaLLM = {
    init: function () {
      return Promise.resolve({ ready: true, params: 0, loadMs: 1 });
    },
    getStatus: function () {
      return { state: 'ready', progress: 100, params: 0 };
    },
    predictReactions: function (req) {
      return Promise.resolve(pickReactions(req && req.userMessage));
    },
    generateReply: function (req) {
      var id = (req && req.responderId) || 'tom';
      var pool = PERSONA_LINES[id] || PERSONA_LINES.tom;
      var idx = (cursors[id] || 0) % pool.length;
      cursors[id] = idx + 1;
      var line = pool[idx];
      var reactions = pickReactions(req && req.userMessage);
      return new Promise(function (resolve) {
        setTimeout(function () {
          resolve({
            text: line,
            reactions: reactions,
            tokensPerSec: 42,
            latencyMs: 380,
            source: 'wasm-llm'
          });
        }, 380);
      });
    }
  };
})();
