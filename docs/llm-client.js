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
      'Running the database test suite, give me five minutes.',
      'Checked the traces, it is the retry worker again.',
      'Schema migration is green, shipping the fix after standup.',
      'Benchmarks look solid, latency dropped forty percent.'
    ],
    lena: [
      'Reviewing config diffs right now, give me five minutes.',
      'Queue lag dropped after swapping replicas.',
      'Added a guard so the worker stops leaking memory.',
      'We should retire that cron job before Q1.'
    ],
    samir: [
      'Freezing deploys until p99 drops back under two hundred ms.',
      'Shifted traffic off the noisy replica, error budget is steady.',
      'Copying that into the incident timeline right now.',
      'Keep speculation out of the channel until metrics settle.'
    ],
    hannah: [
      'Adjusting the grid in Figma right now, five minutes.',
      'Exporting the updated type scale right now.',
      'Dropped the updated mock in the design canvas.',
      'Zero notes on the layout, shipping the tokens now.'
    ],
    nadia: [
      'Checking the Q1 roadmap right now, five minutes.',
      'Adding that scope item to the Q1 planning board.',
      'Can we verify the demo flow before Thursday?',
      'Logged the customer metric in the sprint tracker.'
    ],
    claire: [
      'Checking the cloud invoice right now, give me five minutes.',
      'Approved if the budget line stays under twenty dollars.',
      'Finance audited the cloud bill and froze vendor renewals.',
      'Log that line item in the Q4 spreadsheet before noon.'
    ],
    dana: [
      'Checking the calendar right now, give me five minutes.',
      'Reminder to log your PTO hours before the building locks.',
      'Scheduled a five minute sync for the team retro.',
      'Appreciate the update, adding this to the handbook notes.'
    ],
    elena: [
      'Logged as evidence item 15 for the audit.',
      'Reviewing the SOC 2 scope list, five minutes.',
      'Adding the font file to the vendor questionnaire.'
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
