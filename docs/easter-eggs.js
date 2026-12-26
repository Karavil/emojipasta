(function (root) {
  'use strict';

  var COPY = {
    resource: {
      david: {
        font: [
          'Here are the font files. Use woff2 for web and ttf to install.',
          'Both font files are right here. I have no further comment.'
        ],
        repo: [
          'The GitHub link is here. It has the font files, compiler, training code, and weights.',
          'I posted the GitHub repo for you. Review it on your own time.'
        ],
        how: [
          'Engineering gave me the short version. A small network sits inside the font with no JavaScript. Copy the text and you only get plain ASCII. Files and repo are attached.'
        ]
      },
      tom: {
        font: [
          'Dropped both font files here. Use the 405 KB woff2 for web and the 684 KB ttf to install.',
          'The font files are attached. Please do not install them on any of my servers.'
        ],
        repo: [
          'GitHub repo is right here with the font files, training code, compiler, and weights.',
          'Here is the GitHub link. Nobody here admits to writing it, which is convenient.'
        ],
        how: [
          'Someone jammed a 256-state network into the font with no JavaScript. At least copied text stays plain ASCII, so my logs survive. I dropped the files and repo below.'
        ]
      },
      hannah: {
        font: [
          'Sending both font files now: woff2 for web, ttf to install. I never approved it.',
          'Font files are ready below. Built on Inter, ruined by 86 emoji glyphs.'
        ],
        repo: [
          'The GitHub repo is below. Font files, training code, compiler, weights, everything.',
          'I posted the GitHub repo here. See what someone put into Inter.'
        ],
        how: [
          'Someone modified Inter and hid 86 emoji glyphs in the GSUB rules. Copy the text and it remains plain ASCII. My job is fine. Files and GitHub repo are right here.'
        ]
      },
      priya: {
        font: [
          'Both font files are attached: the 405 KB woff2 is for web, and the 684 KB ttf is to install.',
          'I put the font files right here. Nobody knows where they came from, which is on brand.'
        ],
        repo: [
          'Posting the GitHub repo here. It includes the font files, compiler, training code, and weights.',
          'The GitHub repo is attached. The compiler is cleaner than half the services we maintain.'
        ],
        how: [
          'It reads 4,200 words with 302 GSUB rules, and the text shaper runs it with no JavaScript. Nobody created a ticket for it. Both the files and GitHub repo are below.'
        ]
      },
      claire: {
        font: [
          'Both font files are here at zero cost. Use woff2 for web and ttf to install.',
          'Here are the font files. Confirm there is no recurring license attached to them.'
        ],
        repo: [
          'The GitHub repo is here. It contains the font files, training code, compiler, and weights.',
          'GitHub repo is attached. Never log time spent reading it to a client code.'
        ],
        how: [
          'For audit records, the font runs with no JavaScript and keeps copied text as plain ASCII. There is no vendor to pay, which saves budget. The files and GitHub repo are attached.'
        ]
      },
      dana: {
        font: [
          'The font files are ready here: woff2 for web and ttf to install on office devices.',
          'Both font files are posted here. Please keep in mind that Slack is a common space.'
        ],
        repo: [
          'Here is the GitHub repo with the font files, compiler, training code, and weights.',
          'I posted the GitHub repo here for review. Please keep additional questions brief.'
        ],
        how: [
          'It is built on Inter and runs with no JavaScript, and copied text remains plain ASCII. HR regards it as a neutral tool. The files and GitHub repo are ready here.'
        ]
      },
      nadia: {
        font: [
          'Grab the font files right here: woff2 for web, ttf to install. Probably skip the top setting during customer demos.',
          'Both font files are right here. Check them before presenting to a customer.'
        ],
        repo: [
          'The GitHub repo is posted here with the compiler, training code, weights, and font files.',
          'Dropped the GitHub repo here. Flag whatever in the weights is risky for demos.'
        ],
        how: [
          'It reads 4,200 words and draws 86 emoji glyphs in the browser, while copied text remains plain ASCII. That detail saved a customer email. The files and GitHub repo are right here.'
        ]
      },
      samir: {
        font: [
          'Font files are posted here. Use woff2 for web and ttf to install. No server changes needed.',
          'Sharing both font files now. Please use /off during an active P0.'
        ],
        repo: [
          'The GitHub link is ready below. It has the font files, compiler, training code, and weights.',
          'Here is the GitHub repo. It cannot page me, which makes it my favorite tool at Northstar.'
        ],
        how: [
          'It is a 256-state network inside the font with no JavaScript. Copy an incident log and it stays plain ASCII, so I do not have to declare anything. Files and repo link are posted here.'
        ]
      },
      lena: {
        font: [
          'Both font files are ready here: 405 KB woff2 for web and 684 KB ttf to install.',
          'I dropped the font files here. Whoever built them knew what they were doing.'
        ],
        repo: [
          'GitHub repo is right here. Font files, compiler, training code, and weights are all included.',
          'The GitHub repo is here. The compiler is worth reading. I am late for a meeting.'
        ],
        how: [
          'Its author compiled a 256-state network into 302 GSUB rules, letting the text shaper run it with no JavaScript. Allegedly. The files and GitHub repo are below.'
        ]
      },
      alp: {
        font: [
          'Here are both font files: 405 KB woff2 for the web and 684 KB ttf if you want to install it locally.',
          'Grab the woff2 and ttf right here. Zero JavaScript, pure OpenType lookup tables.'
        ],
        repo: [
          'Here is the GitHub repo with the training code, OpenType compiler, weights, and both font files.',
          'Dropped the GitHub link below. Full PyTorch RNN training code and GSUB compiler are inside.'
        ],
        how: [
          'It is a 256-state discrete RNN compiled straight into 302 OpenType GSUB lookups, so your browser text shaper runs the neural net with zero JavaScript. Files and repo are right here.'
        ]
      },
      slackbot: {
        font: [
          'Both font files are waiting here: 405 KB woff2 for web and 684 KB ttf to install. I had them ready.',
          'The font files are right here. I have been waiting for someone to ask.'
        ],
        repo: [
          'The GitHub link is waiting here. It has the font files, training code, compiler, and weights.',
          'I pulled up the GitHub repo for you right here. Do not ask where I keep my copies.'
        ],
        how: [
          'It watches 4,200 words, draws 86 emoji glyphs inside the font, and leaves copied text as plain ASCII. I know more about it than I should. I put the files and repo right here.'
        ]
      },
      emojipasta: {
        font: [
          'My font files are right here: 405 KB woff2 for web and 684 KB ttf to install.',
          'Here are both font files. Install me anywhere you would like to feel understood.'
        ],
        repo: [
          'My GitHub repo is right here. Font files, compiler, training code, and weights included.',
          'Here is the GitHub link. You can read all 302 of my GSUB lookups if you do not trust me.'
        ],
        how: [
          'I am a 256-state network inside the font with no JavaScript. Copy what you wrote and I disappear back into plain ASCII. My files and repo are waiting below.'
        ]
      }
    },
    slashFont: 'Here is the 405 KB woff2 for web. Use /mild, /medium, /spicy, or /off whenever you are ready.',
    slashFontTtf: 'The 684 KB ttf is right here too. Open it to install the font locally.',
    slashGithub: 'GitHub link is below with the font files, training code, compiler, and weights. I kept a copy.',
    deploy: {
      sentry: [
        'Critical: ConnectionPoolExhausted on checkout-gateway. 412 events in 60 seconds.',
        'Critical: NullReceiptException on billing-ledger. 894 events in 60 seconds.',
        'Critical: CacheStampedeTimeout on session-router. 619 events in 60 seconds.'
      ],
      samir: [
        'Declaring a P0 on checkout-gateway. I am Incident Commander. Pausing writes. Keep speculation out of the channel.',
        'Declaring a P0 on billing-ledger. I am Incident Commander. Shifting to standby. Nobody touch anything until I say so.',
        'Declaring a P0 on session-router. I am Incident Commander. Rolling back the deploy. Hydrate while we wait.'
      ],
      tom: [
        'Found it. A test script hit prod checkout-gateway with an infinite retry loop and emptied the pool.',
        'Root cause on billing-ledger: someone removed the default receipt field because they thought nobody used it.',
        'Found it. Someone set session-router TTL to one second instead of one hour. Code review was thorough.'
      ]
    },
    friday: {
      tom: [
        'If you deploy on a Friday, Marcus, you are taking the pager and I am turning my phone off.',
        'We do not ship on Fridays, Marcus. That is not a policy. It is a memory.'
      ],
      samir: [
        'Seconding Tom. No Friday deploys. I have plans that do not involve an incident channel.',
        'Park any Friday deploy, Marcus. I am not declaring a P0 from a grocery store again.'
      ]
    },
    prod: {
      tom: [
        'Did that pass staging, Marcus, or are we treating prod as a learning environment again?',
        'Give me two minutes to finish my coffee before you push to prod.'
      ],
      samir: [
        'Link the change ticket before pushing to prod, Marcus. I like to know who to name in the postmortem.',
        'Canary first, Marcus, then prod. Keep the rollback open.'
      ]
    },
    offline: [
      'Ignore the new channel in your sidebar, Marcus. It was not meant for you.',
      'Close the channel that just appeared in your sidebar. Forget you saw it.'
    ],
    coffeeTheft: {
      clues: [
        {
          user: 'tom',
          text: 'My labeled espresso beans keep vanishing on the 4th floor before 7 AM, and whoever takes them folds the bag neatly.'
        },
        {
          user: 'samir',
          text: 'The 4th-floor badge log shows a swipe at 6:38 AM marked \'restricted\'. Only two badges in the building say that.'
        },
        {
          user: 'lena',
          text: 'I spotted someone by the espresso machine at 6:40 AM in an expensive blazer. I kept quiet.'
        },
        {
          user: 'priya',
          text: 'No accusations, Marcus, but your mug is constantly by the upstairs machine and nobody has seen a receipt for beans.'
        },
        {
          user: 'claire',
          text: 'HR notes that the breakroom runs on the honor system. I would drop the bean search and focus on actual priorities.'
        }
      ]
    },
    parrot: [
      'Please stop summoning that parrot. I spent six weeks on our color palette and it is undoing everything.',
      'Every time that parrot shows up in Slack, I lose a little more faith in visual hierarchy.'
    ],
    eggplant: [
      'Put 15 minutes on your calendar. Nothing to prepare.',
      'Noted. I added a small note to your file.',
      'Review the employee handbook. Stay focused.'
    ],
    notedReply: 'That is my line.',
    party: 'Party mode is on. Every message now looks thrilled, regardless of how anyone actually feels.',
    who: 'Currently online at Northstar: {people}. At least two of them are pretending to be busy.',
    helpIntro: 'Here are the commands I will admit to knowing:',
    giphyUsage: 'Give me something to search for, like /giphy coffee. I cannot guess what you mean yet.',
    statusUsage: 'Add a status after the command, like /status :coffee: Fixing prod. People will still message you anyway.',
    unknownCommand: 'I do not know {cmd}, or I am not allowed to run it. Try /help for the approved list.',
    descriptions: {
      '/mild': 'Set font to add a few subtle emojis',
      '/medium': 'Set font to add a balanced amount of emojis',
      '/spicy': 'Set font to add the maximum amount of emojis',
      '/off': 'Turn off all font-generated emojis',
      '/font': 'Download the woff2 and ttf font files',
      '/github': 'Get the GitHub repo link and model weights',
      '/shrug': 'Append a shrug to your message',
      '/tableflip': 'Flip a table in the current channel',
      '/unflip': 'Set the flipped table back upright',
      '/deploy': 'Stage a fake production incident',
      '/giphy': 'Post an animated GIF for any search',
      '/huddle': 'Start a huddle here, or /huddle leave to end it',
      '/status': 'Set or update your workspace status',
      '/party': 'Start party mode across the workspace',
      '/who': 'List everyone active in this workspace',
      '/clear': 'Clear the messages in this channel from view',
      '/reset': 'Put the whole workspace back to how it started',
      '/help': 'Show all available slash commands'
    },
    toasts: {
      mild: 'Font intensity set to Mild',
      medium: 'Font intensity set to Medium',
      spicy: 'Font intensity set to Spicy',
      off: 'Font emojis turned off',
      huddleStart: 'Huddle started in this channel',
      huddleStop: 'Huddle ended',
      status: 'Status updated to {status}',
      statusCleared: 'Workspace status cleared',
      party: 'Party mode activated',
      unlock: 'Unlocked hidden channel #secret-exec-lounge',
      lounge: 'Hidden channel #secret-exec-lounge is already open',
      clear: 'Channel messages cleared from view',
      reset: 'Workspace reset to its starting state',
      konami: 'Konami code activated: party mode and Spicy are on',
      deploy: 'Deploy kicked off, alerts are firing'
    }
  };

  var REPO_URL = 'https://github.com/Karavil/emojipasta';
  var LOUNGE_ID = 'secret-exec-lounge';
  var ME = 'marcus';

  var WOFF2_CARD = {
    name: 'EmojipastaNeuralSans.woff2',
    kindLabel: 'WOFF2 Font',
    size: '405 KB',
    href: './EmojipastaNeuralSans.woff2',
    download: true,
    iconKind: 'font'
  };
  var TTF_CARD = {
    name: 'EmojipastaNeuralSans.ttf',
    kindLabel: 'TrueType Font',
    size: '684 KB',
    href: './EmojipastaNeuralSans.ttf',
    download: true,
    iconKind: 'font'
  };
  var GITHUB_UNFURL = {
    site: 'GitHub',
    title: 'Karavil/emojipasta',
    description: 'A discrete-state recurrent neural network compiled into a 405 KB OpenType font that injects contextual emojis with zero JavaScript.',
    url: REPO_URL,
    accentColor: '#24292f',
    meta: 'github.com/Karavil/emojipasta'
  };

  function copyOf(obj) {
    return Object.assign({}, obj);
  }

  var turns = {};
  function pickNext(key, options) {
    var turn = turns[key] || 0;
    turns[key] = turn + 1;
    return options[turn % options.length];
  }

  function normalizeText(text) {
    return String(text == null ? '' : text)
      .toLowerCase()
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201c\u201d]/g, '"')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function escapeXml(text) {
    return String(text).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function getWorld() {
    return root.SLACK_WORLD || null;
  }

  function resolveUser(id) {
    var world = getWorld();
    return world && world.users && !world.users[id] ? 'slackbot' : id;
  }

  function isDirectMessage(channelId) {
    var world = getWorld();
    var channel = world && (world.channels || []).filter(function (c) { return c.id === channelId; })[0];
    return channel ? channel.kind === 'dm' || channel.kind === 'app' : /^(?:dm|app)-/.test(channelId || '');
  }

  function buildReply(delayMs, user, text, extras) {
    return Object.assign({ delayMs: delayMs, user: resolveUser(user), text: text }, extras);
  }

  /* ---------- Font and GitHub discovery ---------- */

  var REFUSAL = /\b(?:don't|dont|do not|stop|no need to) (?:\w+ )?(?:send|share|post|need|want|link|install|download|give)/;

  var TAKE = '(?:download|dowload|install|grab|get|find|send|share|give|gimme|want|need|have|has|got|drop|link|try|pass|post|upload|use|buy)';
  var FONT = '(?:fonts?|web ?fonts?|typefaces?|emojipasta|woff ?2?|ttf|otf)';
  var REQUEST = new RegExp([
    '\\b(?:can|could|may|might|would|will) (?:i|we|you|u|someone|somebody|anyone|anybody)\\b',
    "\\b(?:i|we)(?:'d| would)? (?:really |also |just )*(?:want|need|like)\\b",
    '\\b(?:where|how|pls|plz|please|gimme|lemme|looking for|hook me up|point me|curious|wondering)\\b',
    '\\b(?:anyone|anybody|someone|somebody|who|you|u)\\b(?: \\w+)? (?:have|has|got)\\b',
    '^(?:\\w+,? )?(?:got|any|is there|are there|send|share|give|grab|get|download|install|link|drop|pass|show me)\\b'
  ].join('|'));
  var QUESTION = /\?$|^(?:(?:hey|hi|yo) \w+,? )?(?:(?:hey|hi|so|ok|okay|wait|and|but|yo|um|lol|also|@?\w+,) )*(?:who|how|why|what|what's|whats|where|which|is|are|does|do|explain|tell me)\b/;

  var FONT_FILE = /\b(?:woff ?2?|ttf|otf|font ?files?)\b/;
  var TAKE_FONT = new RegExp('\\b' + TAKE + ' (?:[\\w.]+ ){0,3}(?:(?:copy|link|download|file|files) (?:of|to|for) (?:the |this |that )?)?\\.?' + FONT + '\\b');
  var TAKE_IT = new RegExp('\\b' + FONT + '\\b.*\\b' + TAKE + ' (?:it|one|that|this|me)\\b');
  var FIND_FONT = new RegExp("\\b(?:what|what's|whats|which)(?: is| are)?(?: the| this| that| your)? " + FONT + '\\b|\\bwhere\\b.*\\b' + FONT + '\\b');
  var RESTYLING = /\bfonts?[- ](?:size|colou?r|stack|awesome|loading|picker)\b|\b(?:bigger|smaller|larger|bolder|different|legible|readable)\b|\bwhich font (?:should|do|did|would)\b/;
  var TAKE_THIS = /\b(?:download|install)\b(?: (?:link|button|page)\b| (?:this|it|that|these|those|the emojis?|emojis?)(?=$|[?.!,]| (?:on|to|for|from|in|at|myself|locally|please|pls|plz|somewhere|anywhere|too|as well)\b))|^where (?:do|can) (?:i|we) (?:download|install|(?:get|download|install|find) (?:this|it))\?*$|\bget (?:this|it) (?:on|onto|in|for) my\b|\b(?:is|are) (?:this|it|that|these) (?:downloadable|installable|available to (?:download|install))\b/;

  var REPO = /\b(?:git ?hub|repos?|repository|repositories|source ?code|open[- ]?sourced?|codebase|view source|training code)\b|\bthe source\b(?! of)|\bwho (?:made|built|designed|created|wrote) (?:this|the|that) font\b|\bcode (?:public|available)\b|\bfork (?:this|it)\b|\bthe code (?:for|behind) (?:this|the font|that|it|emojipasta)\b/;
  var REPO_WORK = /\b(?:down|broken|broke|failing|failed|outage|merge[ds]?|merging|push(?:ed|ing)?|rebas\w+|pull requests?|prs?|branch\w*|ci|actions|issues?|tickets?|review\w*|migrat\w+|permissions?|billing|access)\b/;
  var WEIGHTS = /\bweights(?:\.bin)?\b/;
  var OTHER_WEIGHTS = /\b(?:lift\w*|gym|rack|ranking|bold|regular|light|heavy)\b/;

  var BARE_FILLER = /\b(?:hey|hi|the|a|an|that|this|to|for|link|pls|plz|please|files?|download|install|url|version|thanks|ty)\b/g;
  var BARE_NOUNS = /\b(?:fonts?|web ?fonts?|typefaces?|emojipasta|woff ?2?|ttf|otf|git ?hub|repos?|repository|source ?code|source|weights)\b/g;

  var HOW_IT_WORKS = [
    /\bhow (?:does|do|is|are|did|was|were|can|come|the heck|on earth)\b.*\b(?:font|emojis?|emojipasta|typeface)\b.*\b(?:work\w*|made|built|happen\w*|doing|do|appear\w*|show\w*|add\w*|get\w*|there|possible|draw\w*|render\w*|know\w*)\b/,
    /\bhow (?:does|do|is|are|did)\b.*\b(?:work\w*|do|doing|make|making|type|typing|add|adding|get|getting)\b.*\b(?:font|emojis|emojipasta)\b/,
    /\bwhy (?:is|are|does|do|am|did)\b.*\b(?:emojis|emojipasta)\b/,
    /\bwhere (?:are|do|did) (?:all )?(?:the|these|those|all the) emojis\b.*\b(?:come|coming|from)\b/,
    /\bis (?:this|it|that) (?:really |actually |just |all |literally )*(?:a |the )?font\b/,
    /\b(?:explain|tell me about) (?:the |this |that |how )*(?:font|emojipasta|emojis)\b/,
    /\bwhat(?:'s| is|s) (?:an? )?emojipasta\b/,
    /\b(?:neural (?:net|network)|rnn|gsub|opentype)\b.*\bfont\b|\bfont\b.*\b(?:neural (?:net|network)|rnn|gsub|opentype)\b/
  ];

  function classifySentence(sentence) {
    var isQuestion = QUESTION.test(sentence);
    var isRequest = REQUEST.test(sentence);
    var isBare = /[a-z]/.test(sentence) && !/[a-z0-9]/.test(sentence.replace(BARE_NOUNS, '').replace(BARE_FILLER, '')) && sentence.search(BARE_NOUNS) >= 0;
    if (isQuestion && HOW_IT_WORKS.some(function (pattern) { return pattern.test(sentence); })) return 'how';

    var wantsFont = !RESTYLING.test(sentence) && (
      (isRequest && (FONT_FILE.test(sentence) || TAKE_FONT.test(sentence) || TAKE_IT.test(sentence))) ||
      (isQuestion && FIND_FONT.test(sentence)));
    if (wantsFont || ((isRequest || isQuestion) && TAKE_THIS.test(sentence))) return 'font';

    if (((isRequest || isQuestion || isBare) && REPO.test(sentence) && !REPO_WORK.test(sentence)) ||
      ((isRequest || isQuestion || isBare) && WEIGHTS.test(sentence) && !OTHER_WEIGHTS.test(sentence))) return 'repo';
    return isBare ? 'font' : null;
  }

  function classifyResourceRequest(rawText) {
    var text = normalizeText(rawText);
    if (!text || REFUSAL.test(text)) return null;
    var kinds = (text.match(/(?:[^.!?]|\.(?=\w))+[.!?]*/g) || []).map(function (sentence) {
      return classifySentence(sentence.trim().replace(/[.!]+$/, '').replace(/\?+[?!.]*$/, '?'));
    });
    return ['how', 'font', 'repo'].filter(function (kind) { return kinds.indexOf(kind) >= 0; })[0] || null;
  }

  function matchResourceRequest(text, channelId, responderId) {
    var kind = classifyResourceRequest(text);
    if (!kind) return null;
    var speaker = String(responderId || '').replace(/^bot:/, '');
    if (!Object.prototype.hasOwnProperty.call(COPY.resource, speaker)) speaker = 'slackbot';
    var reply = {
      user: speaker,
      text: pickNext('resource:' + speaker + ':' + kind, COPY.resource[speaker][kind]),
      unfurl: copyOf(GITHUB_UNFURL),
      reactions: ['\ud83d\udc40']
    };
    if (kind !== 'repo') {
      reply.fileCard = copyOf(WOFF2_CARD);
      reply.extraFileCard = copyOf(TTF_CARD);
    }
    return reply;
  }

  /* ---------- /giphy cards ---------- */

  var DISPLAY_FONT = "Impact, 'HelveticaNeue-CondensedBlack', 'Avenir Next Condensed', 'Arial Black', sans-serif";

  function prefersReducedMotion() {
    return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function hashText(text) {
    var hash = 2166136261;
    for (var i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
    return hash >>> 0;
  }

  function rect(x, y, w, h, fill, extra) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '"' + (extra || '') + '/>';
  }

  function at(x, y, body, scale) {
    return '<g transform="translate(' + x + ' ' + y + ')' + (scale ? ' scale(' + scale + ')' : '') + '">' + body + '</g>';
  }

  function animate(attribute, values, seconds) {
    if (prefersReducedMotion()) return '';
    return '<animate attributeName="' + attribute + '" values="' + values.join(';') + '" dur="' + seconds + 's" calcMode="discrete" repeatCount="indefinite"/>';
  }

  function animateMove(type, values, seconds) {
    if (prefersReducedMotion()) return '';
    return '<animateTransform attributeName="transform" type="' + type + '" values="' + values.join(';') + '" dur="' + seconds + 's" calcMode="discrete" repeatCount="indefinite"/>';
  }

  function moving(body, type, values, seconds) {
    return '<g>' + animateMove(type, values, seconds) + body + '</g>';
  }

  function playFrames(frames, seconds) {
    if (prefersReducedMotion()) return frames[0];
    return frames.map(function (frame, i) {
      var values = frames.map(function (_, j) { return i === j ? 1 : 0; });
      return '<g opacity="' + values[0] + '">' + animate('opacity', values, seconds) + frame + '</g>';
    }).join('');
  }

  function stepValues(from, to, steps, axis) {
    var values = [];
    for (var i = 0; i < steps; i++) {
      var v = Math.round((from + (to - from) * i / steps) * 100) / 100;
      values.push(axis === 'x' ? v + ' 0' : '0 ' + v);
    }
    return values;
  }

  function mirror(rows) {
    return rows.map(function (row) { return row.split('').reverse().join(''); });
  }

  function drawSprite(rows, palette, bodies) {
    var paths = {};
    rows.forEach(function (row, y) {
      for (var x = 0; x < row.length;) {
        var key = row[x];
        var start = x;
        while (x < row.length && row[x] === key) x++;
        if (key !== '.') paths[key] = (paths[key] || '') + 'M' + start + ' ' + y + 'h' + (x - start) + 'v1h-' + (x - start) + 'z';
      }
    });
    return Object.keys(paths).map(function (key) {
      return '<path fill="' + palette[key] + '" d="' + paths[key] + '">' + ((bodies && bodies[key]) || '') + '</path>';
    }).join('');
  }

  var FLAME = [
    '.....r......',
    '....rr......',
    '....rrr..r..',
    '..r.rorr.rr.',
    '..rrroorrrr.',
    '.rrrooorror.',
    '.rroooyooorr',
    'rrrooyyyoorr',
    'rrooyyyyyoor',
    'rrooyywyyoor',
    '.rooywwwyor.',
    '..rooywyor..'
  ];
  var FLAME_COLORS = { r: '#e8322b', o: '#ff8a1f', y: '#ffd23f', w: '#fff6d0' };

  var ROCKET = [
    '......r......',
    '.....rrr.....',
    '....rrrrr....',
    '....wwwww....',
    '...wwwwwgg...',
    '...wwbbbgg...',
    '...wbccbbg...',
    '...wbcbbbg...',
    '...wwbbbgg...',
    '...wwwwwgg...',
    '...wwwwwgg...',
    '..rwwwwwggr..',
    '.rrwwwwwggrr.',
    'rrrwwwwwggrrr',
    'rrrwwwwwggrrr',
    'rr..kkkkk..rr',
    'r...kkkkk...r'
  ];

  var PARROT = [
    '........BBBBBBB.........',
    '......BBBBBBBBBBB.......',
    '.....BBBBBBBBBBBBB......',
    '....BBBBBBBBBBBBBBB.....',
    '....BBKKBBBBKKBBBBB.....',
    '....BBKWBBBBKWBBBBBB....',
    '....BBKKBBBBKKBBBBBB....',
    '....BBBBGGGGBBBBBBBB....',
    '....BBBGGGGGGBBBBBBB....',
    '....BBBGLGGGGBBBBBBB....',
    '....BBBGLGGGGBBBBBBBB...',
    '.....BBBGGGGBBBBBBBBB...',
    '.....BBBBGGBBBBBBBBBB...',
    '.....BBBBGBBBBBBBBBBBB..',
    '.....BBBBBBBBBBBBBSSSB..',
    '....BBBBBBBBBBBBBSSSSSB.',
    '....BBBBBBBBBBBBSSSSSSB.',
    '....BBBBBBBBBBBBSSSSSSBB',
    '...BBBBBBBBBBBBBSSSSSSBB',
    '...BBBBBBBBBBBBBSSSSSBBB'
  ];

  var FACE = [
    '....hhhhhhhh....',
    '..hhhhhhhhhhhh..',
    '..hhhhhhhhhhhh..',
    '.hhhhsssssshhhh.',
    '.hhsssssssssshh.',
    '.hsssssssssssSh.',
    '.hskkkksskkkkSh.',
    's.skwwkkkkwwkS.S',
    'ssskwkkskkwkkSSS',
    '.sskkkksskkkkSS.',
    '..sssssSSssssS..',
    '..sssssSSssssS..',
    '..ssssssssssSS..',
    '...ssskkkksSS...',
    '....sssssSSS....',
    '......sSSS......'
  ];

  var MUG = [
    'wwwwwwwwwwwwwwwww......',
    'wccccccccccccccgw......',
    'wccccccccccccccgwwwww..',
    'wwwwwwwwwwwwwwggwwwwww.',
    'wwwwwwwwwwwwwwggw...www',
    'wwwwwwwwwwwwwwggw....ww',
    'wwwkkwwwwkkwwwggw....ww',
    'wwwkkwwwwkkwwwggw....ww',
    'wwwwwwwwwwwwwwggw....ww',
    'wwppwkwwkwppwwggw...www',
    'wwwwwwkkwwwwwwggwwwwww.',
    'wwwwwwwwwwwwwwggwwwww..',
    'wwwwwwwwwwwwwwggw......',
    '.wwwwwwwwwwwwwgg.......',
    '..wwwwwwwwwwwgg........'
  ];

  var STEAM = ['..w..', '.w...', 'w....', '.w...', '..w..', '...w.', '..w..', '.w...'];

  var BILL = [
    'ddddddddddddddd',
    'dggggggwggggggd',
    'dgdgggwwwgggdgd',
    'dgggggwggggd.gd'.replace('d.g', 'ggg'),
    'dggggggwwgggggd',
    'dgggggggwwggggd',
    'dgdgggwwwgggdgd',
    'dggggggwggggggd',
    'ddddddddddddddd'
  ];
  var BILL_COLORS = { d: '#1c6b43', g: '#5fc98b', w: '#eafff2' };

  function scatter(seed, count, draw) {
    var out = '';
    var value = seed;
    for (var i = 0; i < count; i++) {
      value = Math.imul(value ^ (value >>> 13), 1274126177) >>> 0;
      out += draw(value % 160, (value >>> 9) % 100, i);
    }
    return out;
  }

  function drawFireScene() {
    var flames = playFrames([drawSprite(FLAME, FLAME_COLORS), drawSprite(mirror(FLAME), FLAME_COLORS)], 0.32);
    var racks = [16, 62, 108].map(function (x, rack) {
      var units = '';
      for (var i = 0; i < 6; i++) {
        units += rect(x + 3, 35 + i * 9, 30, 6, '#39404f') + rect(x + 5, 37 + i * 9, 12, 2, '#1d212b') +
          '<rect x="' + (x + 27) + '" y="' + (37 + i * 9) + '" width="3" height="2" fill="#ff4d4d">' +
          animate('fill', (i + rack) % 2 ? ['#ff4d4d', '#5a1414'] : ['#5a1414', '#ff4d4d'], 0.5) + '</rect>';
      }
      return rect(x, 31, 36, 60, '#262b37') + units;
    }).join('');
    return rect(0, 0, 160, 100, '#2a0f1c') +
      '<rect width="160" height="100" fill="#ff5a1f" opacity=".18">' + animate('opacity', ['.18', '.3', '.12', '.26'], 0.64) + '</rect>' +
      rect(0, 88, 160, 12, '#14080e') + racks +
      at(18, 8, flames, 2.4) + at(66, 13, flames, 2) + at(107, 5, flames, 2.6) +
      at(42, 60, flames, 2.4) + at(90, 63, flames, 2.2) + at(-8, 62, flames, 2.4) + at(140, 58, flames, 2.6);
  }

  function drawCoffeeScene() {
    var stripes = '';
    for (var i = -2; i < 12; i++) stripes += '<path d="M' + i * 20 + ' 100l30-100h10l-30 100z" fill="#f6b84c"/>';
    var steam = playFrames([drawSprite(STEAM, { w: '#fffaf0' }), drawSprite(mirror(STEAM), { w: '#fffaf0' })], 0.7);
    var mug = drawSprite(MUG, { w: '#fffdf7', g: '#e3d6c3', c: '#5b3218', k: '#2b1a10', p: '#ff9d9d' });
    return rect(0, 0, 160, 100, '#f3a93a') + moving(stripes, 'translate', stepValues(0, 20, 5, 'x'), 0.8) +
      rect(0, 78, 160, 22, '#7a4322') + rect(0, 78, 160, 2, '#935430') + rect(52, 78, 58, 3, '#5d3118') +
      at(61, 5, steam, 2) + at(75, 2, steam, 2) + at(89, 5, steam, 2) +
      moving(at(54, 34, mug, 3), 'translate', ['0 0', '0 -2', '0 -3', '0 -2', '0 0', '0 0'], 0.7);
  }

  function drawRocketScene() {
    var stars = scatter(90210, 34, function (x, y, i) {
      var size = i % 5 === 0 ? 2 : 1;
      var color = i % 3 ? '#ffffff' : '#9db7ff';
      return rect(x, y, size, size, color) + rect(x, y - 100, size, size, color);
    });
    var streaks = scatter(777, 7, function (x, y) {
      return rect(x, y, 1, 12, '#6d7cff') + rect(x, y - 100, 1, 12, '#6d7cff');
    });
    var exhaust = playFrames([
      at(0, 0, drawSprite(FLAME.slice().reverse(), FLAME_COLORS)),
      at(0, 0, drawSprite(mirror(FLAME).reverse(), FLAME_COLORS))
    ], 0.24);
    var rocket = drawSprite(ROCKET, { r: '#ef3e4a', w: '#ffffff', g: '#c9d1e4', b: '#2f3a6b', c: '#7fe0ff', k: '#565f7d' });
    return rect(0, 0, 160, 100, '#120f3a') + '<circle cx="138" cy="20" r="11" fill="#ffd98a"/><circle cx="134" cy="17" r="2.5" fill="#e8b85c"/><circle cx="142" cy="24" r="1.8" fill="#e8b85c"/>' +
      moving(stars, 'translate', stepValues(0, 100, 20, 'y'), 2) +
      moving(streaks, 'translate', stepValues(0, 100, 10, 'y'), 0.6) +
      moving(at(60, 6, rocket, 3) + at(66, 53, exhaust, 2.2), 'translate', ['0 0', '1 -1', '0 -2', '-1 -1'], 0.4);
  }

  function drawMoneyScene() {
    var bill = drawSprite(BILL, BILL_COLORS);
    var rain = [[4, 6, 1], [38, 52, 1.2], [70, 20, 0.9], [104, 66, 1.1], [132, 12, 1.3], [14, 78, 0.9]].map(function (b, i) {
      var tilt = i % 2 ? 14 : -16;
      return [b[1], b[1] - 100].map(function (y) {
        return '<g transform="translate(' + b[0] + ' ' + y + ') rotate(' + tilt + ') scale(' + b[2] + ')">' + bill + '</g>';
      }).join('');
    }).join('');
    var printer = rect(48, 44, 64, 30, '#e9ecf5') + rect(48, 66, 64, 8, '#c3c9da') + rect(56, 38, 48, 7, '#aab1c6') +
      rect(54, 50, 6, 3, '#36d17c') + rect(62, 50, 6, 3, '#ffcf3f') + rect(56, 58, 48, 4, '#2b3047');
    var output = playFrames([0, 5, 10, 15].map(function (drop) {
      return '<svg x="60" y="60" width="40" height="40" viewBox="0 0 40 40">' + at(2, drop - 13, bill, 2.4) + '</svg>';
    }), 0.48);
    return rect(0, 0, 160, 100, '#0e4d3a') +
      '<g opacity=".75">' + moving(rain, 'translate', stepValues(0, 100, 16, 'y'), 1.8) + '</g>' +
      moving(printer + output, 'translate', ['0 0', '1 0', '0 1', '-1 0'], 0.24);
  }

  var RAINBOW = ['#ff6b6b', '#ffb24d', '#ffe75c', '#7dee75', '#5fe3e0', '#6da8ff', '#b18cff', '#ff85dc'];
  var RAINBOW_SHADE = ['#d94848', '#db8e2a', '#dcc132', '#55c94f', '#3bbcb9', '#4884dd', '#8f67df', '#dc60b8'];

  function drawParrotScene() {
    var parrot = drawSprite(PARROT, { B: RAINBOW[0], S: RAINBOW_SHADE[0], K: '#1d1c1d', W: '#ffffff', G: '#5d5f6b', L: '#9a9dab' }, {
      B: animate('fill', RAINBOW, 0.8),
      S: animate('fill', RAINBOW_SHADE, 0.8)
    });
    var tiles = '';
    for (var y = 0; y < 5; y++) {
      for (var x = 0; x < 8; x++) {
        var colors = RAINBOW.map(function (_, i) { return RAINBOW[(i + x * 3 + y * 5) % 8]; });
        tiles += '<rect x="' + x * 20 + '" y="' + y * 20 + '" width="20" height="20" fill="' + colors[0] + '">' + animate('fill', colors, 1.6) + '</rect>';
      }
    }
    return rect(0, 0, 160, 100, '#241436') + '<g opacity=".32">' + tiles + '</g>' +
      moving(at(32, 14, parrot, 4.3), 'translate', ['0 0', '-6 3', '-11 8', '-7 11', '0 12', '7 10', '10 6', '6 2'], 0.8);
  }

  function drawNodScene() {
    var head = drawSprite(FACE, { h: '#23202b', s: '#e9b48a', S: '#cf9468', k: '#231c20', w: '#ffffff' });
    var suit = rect(34, 74, 60, 26, '#26365e') + rect(38, 70, 52, 6, '#26365e') +
      '<path d="M54 68h20l-10 22z" fill="#ffffff"/><path d="M61 74h6l2 20-5 6-5-6z" fill="#c8323c"/>';
    var lines = [0, 1, 2, 3].map(function (n) {
      var out = '';
      for (var i = 0; i < n; i++) out += rect(109, 48 + i * 8, i === 1 ? 20 : 28, 2, '#4a6bd6');
      return out + at(109 + (n % 2) * 14, 40 + n * 8, rect(0, 0, 3, 9, '#ffb200') + rect(0, 9, 3, 2, '#2b1a10'));
    });
    return rect(0, 0, 160, 100, '#b9d4c9') + rect(0, 0, 160, 5, '#a3c2b5') +
      rect(8, 14, 22, 30, '#ffffff') + rect(18, 14, 2, 30, '#a3c2b5') + rect(8, 28, 22, 2, '#a3c2b5') +
      suit +
      moving(at(38, 14, head, 3.4), 'translate', ['0 0', '0 0', '0 4', '0 7', '0 4', '0 0', '0 4', '0 7', '0 4', '0 0'], 1.4) +
      rect(103, 36, 40, 50, '#fffbe8') + rect(103, 36, 40, 5, '#e0564f') + playFrames(lines, 1.4);
  }

  var GIPHY_THEMES = [
    { test: /\b(?:fire|prod(?:uction)?|burn\w*|outage|incident|broken|down|this is fine|on call|pager)\b/, draw: drawFireScene },
    { test: /\b(?:coffee|espresso|latte|caffeine|mug|tired|monday|morning)\b/, draw: drawCoffeeScene },
    { test: /\b(?:ship|shipp?(?:ed|ing|it)|rocket|launch\w*|moon|space|deploy\w*)\b/, draw: drawRocketScene },
    { test: /\b(?:budget|money|cash|revenue|invoice|rich|paid|payday|bonus|profit|expenses?)\b/, draw: drawMoneyScene },
    { test: /\b(?:party|parrot|partyparrot|dance|dancing|celebrat\w*|birthday)\b/, draw: drawParrotScene },
    { test: /\b(?:noted|nod|nods|nodding|yes|agree\w*|approve\w*|ok|okay)\b/, draw: drawNodScene }
  ];

  var KINETIC_PALETTES = [
    { bg: '#ff4f79', alt: '#ffd23f', ink: '#ffffff', deep: '#7a0f3a' },
    { bg: '#3a2cff', alt: '#23e6c4', ink: '#ffffff', deep: '#130a66' },
    { bg: '#ffcc1d', alt: '#ff5c39', ink: '#1d1c1d', deep: '#ffffff' },
    { bg: '#00a878', alt: '#f9f871', ink: '#ffffff', deep: '#00432f' },
    { bg: '#1b1b3a', alt: '#ff6ad5', ink: '#8cf6ff', deep: '#000000' },
    { bg: '#e8590c', alt: '#ffe14d', ink: '#ffffff', deep: '#7a2b00' }
  ];

  function wrapWords(text, maxChars, maxLines) {
    var lines = [];
    text.split(' ').forEach(function (word) {
      var last = lines.length - 1;
      if (last >= 0 && (lines[last] + ' ' + word).length <= maxChars) lines[last] += ' ' + word;
      else lines.push(word);
    });
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      lines[maxLines - 1] += '...';
    }
    return lines.map(function (line) {
      var chars = Array.from(line);
      return chars.length > maxChars + 3 ? chars.slice(0, maxChars).join('') + '...' : line;
    });
  }

  function drawLine(text, x, y, size, maxWidth, attributes) {
    var natural = Array.from(text).length * size * 0.52;
    var fit = Math.min(maxWidth, natural);
    var fontSize = Math.round(Math.min(size, size * maxWidth / natural * 1.35) * 10) / 10;
    return '<text x="' + x + '" y="' + y + '" font-size="' + fontSize + '" text-anchor="middle" textLength="' + Math.round(fit * 10) / 10 +
      '" lengthAdjust="spacingAndGlyphs" ' + attributes + '>' + escapeXml(text) + '</text>';
  }

  function drawMemeCaption(text) {
    var lines = wrapWords(text, 18, 2);
    var size = lines.length > 1 ? 14 : 18;
    return lines.map(function (line, i) {
      return drawLine(line, 80, 95 - (lines.length - 1 - i) * 15, size, 150, 'fill="#ffffff" stroke="#000000" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke"');
    }).join('');
  }

  function drawWave(text, c) {
    var dots = '';
    for (var y = 0; y < 6; y++) for (var x = 0; x < 9; x++) dots += '<circle cx="' + (x * 20 + (y % 2) * 10) + '" cy="' + y * 20 + '" r="' + (2 + y * 0.9) + '"/>';
    var bounce = [0, -4, -8, -10, -8, -4, 0, 2];
    var lines = wrapWords(text, 11, 3);
    var size = lines.length === 1 ? 40 : lines.length === 2 ? 32 : 24;
    var top = 50 - (lines.length * size) / 2 + size * 0.86;
    var n = 0;
    return rect(0, 0, 160, 100, c.bg) + '<g fill="' + c.alt + '" opacity=".45">' + moving(dots, 'translate', stepValues(0, -20, 5, 'x'), 0.7) + '</g>' +
      lines.map(function (line, row) {
        var chars = Array.from(line);
        var advance = Math.min(size * 0.58, 148 / chars.length);
        var fontSize = Math.round(Math.min(size, advance * 1.6) * 10) / 10;
        return chars.map(function (char, i) {
          var phase = n++ % 8;
          var values = bounce.map(function (_, k) { return '0 ' + bounce[(k + phase) % 8]; });
          var xAt = Math.round((80 + (i - (chars.length - 1) / 2) * advance) * 10) / 10;
          var yAt = Math.round((top + row * size) * 10) / 10;
          return char === ' ' ? '' : moving('<text x="' + xAt + '" y="' + yAt + '" font-size="' + fontSize + '" text-anchor="middle" fill="' + c.ink + '" stroke="' + c.deep + '" stroke-width="3" stroke-linejoin="round" paint-order="stroke">' + escapeXml(char) + '</text>', 'translate', values, 0.8);
        }).join('');
      }).join('');
  }

  function drawEcho(text, c) {
    var short = wrapWords(text, 16, 1)[0];
    var rows = '';
    for (var i = 0; i < 5; i++) {
      var style = i === 2 ? 'fill="' + c.ink + '"' : 'fill="none" stroke="' + c.alt + '" stroke-width="1"';
      var shifts = i % 2 ? ['-7 0', '-3 0', '3 0', '7 0', '3 0', '-3 0'] : ['7 0', '3 0', '-3 0', '-7 0', '-3 0', '3 0'];
      rows += moving(drawLine(short, 80, 19 + i * 20, 23, 138, style), 'translate', i === 2 ? ['0 0'] : shifts, 0.9);
    }
    return rect(0, 0, 160, 100, c.bg) + '<rect y="41" width="160" height="21" fill="' + c.deep + '">' + animate('fill', [c.deep, c.deep, c.deep, c.bg], 0.9) + '</rect>' + rows;
  }

  function drawBurst(text, c) {
    var rays = '';
    for (var i = 0; i < 12; i++) rays += '<path d="M0 0L130-17V17z" transform="rotate(' + i * 30 + ')" fill="' + c.alt + '"/>';
    var lines = wrapWords(text, 12, 3);
    var size = lines.length === 1 ? 36 : 25;
    var words = lines.map(function (line, i) {
      return drawLine(line, 0, (i - (lines.length - 1) / 2) * size * 1.02 + size * 0.36, size, 140, 'fill="' + c.ink + '" stroke="' + c.deep + '" stroke-width="4" stroke-linejoin="round" paint-order="stroke"');
    }).join('');
    return rect(0, 0, 160, 100, c.bg) + at(80, 50, '<g opacity=".6">' + moving(rays, 'rotate', [0, 5, 10, 15, 20, 25], 0.6) + '</g>' +
      moving(words, 'scale', ['.92', '1', '1.06', '1.02', '.97', '.94'], 0.6));
  }

  function drawFlash(text, c) {
    var words = text.split(' ').slice(0, 6);
    var fills = [[c.bg, c.ink], [c.deep, c.alt], [c.ink, c.bg]];
    return playFrames(words.map(function (word, i) {
      var colors = fills[i % fills.length];
      return rect(0, 0, 160, 100, colors[0]) + drawLine(wrapWords(word, 14, 1)[0], 80, 68, 54, 146, 'fill="' + colors[1] + '"');
    }), words.length * 0.42);
  }

  function drawKineticType(text) {
    var hash = hashText(text.toLowerCase());
    var layouts = text.indexOf(' ') > 0 ? [drawWave, drawFlash, drawBurst] : [drawWave, drawEcho, drawBurst];
    return layouts[hash % 3](text, KINETIC_PALETTES[(hash >>> 4) % KINETIC_PALETTES.length]);
  }

  function buildGiphyCard(query) {
    var shown = query.toUpperCase();
    var normalized = normalizeText(query);
    var theme = GIPHY_THEMES.filter(function (t) { return t.test.test(normalized); })[0];
    var art = theme ? '<g shape-rendering="crispEdges">' + theme.draw() + '</g>' + drawMemeCaption(shown) : drawKineticType(shown);
    return {
      query: query,
      caption: query,
      svgHtml: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100" width="360" height="225" role="img" aria-label="' + escapeXml(query) +
        '" style="display:block;max-width:100%;height:auto;border-radius:8px;overflow:hidden;font-family:' + DISPLAY_FONT.replace(/'/g, '&#39;') +
        ';font-weight:900;font-synthesis:none;font-feature-settings:normal;user-select:none;-webkit-user-select:none">' + art + '</svg>'
    };
  }

  /* ---------- Slash commands ---------- */

  var STATUS_EMOJI = {
    coffee: '\u2615', fire: '\ud83d\udd25', rocket: '\ud83d\ude80', palm_tree: '\ud83c\udf34', house: '\ud83c\udfe0',
    house_with_garden: '\ud83c\udfe1', calendar: '\ud83d\udcc5', spiral_calendar_pad: '\ud83d\uddd3\ufe0f', bus: '\ud83d\ude8c',
    face_with_thermometer: '\ud83e\udd12', headphones: '\ud83c\udfa7', tada: '\ud83c\udf89', eyes: '\ud83d\udc40', pizza: '\ud83c\udf55',
    taco: '\ud83c\udf2e', eggplant: '\ud83c\udf46', peach: '\ud83c\udf51', skull: '\ud83d\udc80', ghost: '\ud83d\udc7b', brain: '\ud83e\udde0',
    bug: '\ud83d\udc1b', computer: '\ud83d\udcbb', zzz: '\ud83d\udca4', sleeping: '\ud83d\ude34', sob: '\ud83d\ude2d', joy: '\ud83d\ude02',
    heart: '\u2764\ufe0f', heart_eyes: '\ud83d\ude0d', sunglasses: '\ud83d\ude0e', thinking_face: '\ud83e\udd14', rotating_light: '\ud83d\udea8',
    pager: '\ud83d\udcdf', no_entry: '\u26d4', white_check_mark: '\u2705', moneybag: '\ud83d\udcb0', hammer_and_wrench: '\ud83d\udee0\ufe0f',
    airplane: '\u2708\ufe0f', beach_with_umbrella: '\ud83c\udfd6\ufe0f', baby: '\ud83d\udc76', dog: '\ud83d\udc36', cat: '\ud83d\udc31',
    parrot: '\ud83e\udd9c', sparkles: '\u2728', star: '\u2b50', wave: '\ud83d\udc4b', muscle: '\ud83d\udcaa', speech_balloon: '\ud83d\udcac'
  };
  var LEADING_EMOJI = /^(?:\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:\ufe0f|\p{Emoji_Modifier})?(?:\u200d\p{Extended_Pictographic}(?:\ufe0f|\p{Emoji_Modifier})?)*)/u;

  function parseStatus(args) {
    var shortcode = /^:([a-z0-9_+-]+):\s*/i.exec(args);
    if (shortcode) {
      return { emoji: STATUS_EMOJI[shortcode[1].toLowerCase()] || STATUS_EMOJI.speech_balloon, text: args.slice(shortcode[0].length).trim() };
    }
    var literal = LEADING_EMOJI.exec(args);
    return literal
      ? { emoji: literal[0], text: args.slice(literal[0].length).trim() }
      : { emoji: STATUS_EMOJI.speech_balloon, text: args };
  }

  function sayAs(user, text, extras) {
    return { suppressUserMessage: true, botReplies: [buildReply(user === ME ? 0 : 350, user, text, extras)] };
  }

  function appendArt(art) {
    return function (args) {
      return Object.assign(sayAs(ME, args ? args + ' ' + art : art, { isPlainFont: !args }), { playSfx: 'send' });
    };
  }

  function switchVibe(level) {
    return function () {
      return { suppressUserMessage: true, setVibe: level, toast: COPY.toasts[level], playSfx: 'pop' };
    };
  }

  function listPeople() {
    var world = getWorld();
    if (!world || !world.users) return 'Marcus, David, Tom, Hannah, Priya, Claire, Dana, Nadia, Samir, Lena';
    return Object.keys(world.users).map(function (id) { return world.users[id]; })
      .filter(function (user) { return user.presence === 'active' && !user.isBot; })
      .map(function (user) { return user.name; })
      .join(', ');
  }

  function runDeploy() {
    var incident = pickNext('deploy', COPY.deploy.sentry.map(function (_, i) { return i; }));
    return {
      suppressUserMessage: true,
      toast: COPY.toasts.deploy,
      playSfx: 'alert',
      botReplies: [
        buildReply(500, 'sentry', COPY.deploy.sentry[incident], { reactions: [{ e: '\ud83d\udea8', count: 3, mine: false }] }),
        buildReply(2200, 'samir', COPY.deploy.samir[incident], { reactions: [{ e: '\ud83d\udc40', count: 5, mine: false }] }),
        buildReply(4600, 'tom', COPY.deploy.tom[incident], { reactions: [{ e: '\ud83d\udc80', count: 7, mine: false }] })
      ]
    };
  }

  var COMMANDS = [
    { cmd: '/mild', args: '', run: switchVibe('mild') },
    { cmd: '/medium', args: '', run: switchVibe('medium') },
    { cmd: '/spicy', args: '', run: switchVibe('spicy') },
    { cmd: '/off', args: '', run: switchVibe('off') },
    {
      cmd: '/font', args: '', run: function () {
        return {
          suppressUserMessage: true,
          botReplies: [
            buildReply(250, 'slackbot', COPY.slashFont, { fileCard: copyOf(WOFF2_CARD) }),
            buildReply(700, 'slackbot', COPY.slashFontTtf, { fileCard: copyOf(TTF_CARD), unfurl: copyOf(GITHUB_UNFURL) })
          ]
        };
      }
    },
    {
      cmd: '/github', args: '', run: function () {
        return {
          suppressUserMessage: true,
          botReplies: [
            buildReply(250, 'slackbot', COPY.slashGithub, { unfurl: copyOf(GITHUB_UNFURL), fileCard: copyOf(WOFF2_CARD) })
          ]
        };
      }
    },
    { cmd: '/shrug', args: '[message]', run: appendArt('\u00af\\_(\u30c4)_/\u00af') },
    { cmd: '/tableflip', args: '[message]', run: appendArt('(\u256f\u00b0\u25a1\u00b0)\u256f\ufe35 \u253b\u2501\u253b') },
    { cmd: '/unflip', args: '[message]', run: appendArt('\u252c\u2500\u252c \u30ce( \u309c-\u309c\u30ce)') },
    { cmd: '/deploy', args: '', run: runDeploy },
    {
      cmd: '/giphy', args: '[search]', run: function (args) {
        if (!args) return sayAs('slackbot', COPY.giphyUsage);
        return Object.assign(sayAs(ME, '', { giphyCard: buildGiphyCard(args.replace(/\s+/g, ' ').slice(0, 80)) }), { playSfx: 'send' });
      }
    },
    {
      cmd: '/huddle', args: '[leave]', run: function (args) {
        return /^(?:leave|stop|end|off|quit|exit)\b/i.test(args)
          ? { suppressUserMessage: true, stopHuddle: true, toast: COPY.toasts.huddleStop, playSfx: 'huddle_leave' }
          : { suppressUserMessage: true, startHuddle: true, toast: COPY.toasts.huddleStart, playSfx: 'huddle_join' };
      }
    },
    {
      cmd: '/status', args: '[emoji] [text]', run: function (args) {
        if (!args) return sayAs('slackbot', COPY.statusUsage);
        if (/^clear$/i.test(args)) {
          return { suppressUserMessage: true, setStatus: { emoji: '', text: '' }, toast: COPY.toasts.statusCleared, playSfx: 'pop' };
        }
        var status = parseStatus(args);
        var label = (status.emoji + ' ' + status.text).trim();
        return { suppressUserMessage: true, setStatus: status, toast: COPY.toasts.status.replace('{status}', function () { return label; }), playSfx: 'pop' };
      }
    },
    {
      cmd: '/party', args: '', run: function () {
        return Object.assign(sayAs('emojipasta', COPY.party), { partyMode: true, setVibe: 'spicy', toast: COPY.toasts.party, playSfx: 'huddle_join' });
      }
    },
    {
      cmd: '/who', args: '', run: function () {
        return sayAs('slackbot', COPY.who.replace('{people}', listPeople));
      }
    },
    {
      cmd: '/clear', args: '', run: function () {
        return { suppressUserMessage: true, clearChannel: true, toast: COPY.toasts.clear, playSfx: 'pop' };
      }
    },
    {
      cmd: '/reset', args: '', run: function () {
        turns = {};
        loungeUnlocked = false;
        return { suppressUserMessage: true, resetWorkspace: true, toast: COPY.toasts.reset, playSfx: 'pop' };
      }
    },
    {
      cmd: '/help', args: '', run: function () {
        var lines = SLASH_COMMANDS.map(function (c) { return c.cmd + (c.args ? ' ' + c.args : '') + ' - ' + c.desc; });
        return sayAs('slackbot', COPY.helpIntro + '\n' + lines.join('\n'), { isPlainFont: true });
      }
    }
  ];

  var SLASH_COMMANDS = COMMANDS.map(function (c) {
    return { cmd: c.cmd, args: c.args, desc: COPY.descriptions[c.cmd] };
  });

  function runSlashCommand(text) {
    var parsed = /^(\/[a-z][a-z0-9_-]*)(?:\s+([\s\S]*))?$/i.exec(text);
    if (!parsed) return null;
    var name = parsed[1].toLowerCase();
    var command = COMMANDS.filter(function (c) { return c.cmd === name; })[0];
    if (!command) return sayAs('slackbot', COPY.unknownCommand.replace('{cmd}', function () { return name; }));
    return command.run((parsed[2] || '').trim());
  }

  /* ---------- Things people say out loud ---------- */

  var loungeUnlocked = false;

  function argueAgainst(key) {
    return function () {
      return {
        addUserReactions: ['\ud83d\udea8', '\ud83d\ude2c'],
        botReplies: [
          buildReply(1100, 'tom', pickNext(key + ':tom', COPY[key].tom)),
          buildReply(3000, 'samir', pickNext(key + ':samir', COPY[key].samir))
        ]
      };
    };
  }

  var NEGATED = /\b(?:don't|dont|do not|never|not|no|won't|can't|cannot|avoid|freeze|frozen)\b/;

  var CONVERSATION_EGGS = [
    {
      matches: function (t) { return /\bnoted\b[\s.,!;:-]*(?:thanks|thank you|thx|ty)\b/.test(t); },
      run: function () {
        return { addUserReactions: ['\ud83e\udd28'], botReplies: [buildReply(1200, 'david', COPY.notedReply)] };
      }
    },
    {
      matches: function (t) {
        return !NEGATED.test(t) && /\bfriday\b/.test(t) && /\b(?:deploy\w*|ship|shipping|push|pushing|releas\w+|merg\w+|launch\w*|prod)\b/.test(t);
      },
      run: argueAgainst('friday')
    },
    {
      matches: function (t) {
        return !NEGATED.test(t) && /\b(?:push|pushing|ship|shipping|deploy|deploying|merge|merging|yolo)(?: \w+){0,3} (?:to|into) prod(?:uction)?\b/.test(t);
      },
      run: argueAgainst('prod')
    },
    {
      interruptsDirectMessages: true,
      matches: function (t) { return /\beggplants?\b|\ud83c\udf46/.test(t); },
      run: function () {
        return { addUserReactions: ['\ud83d\udc40'], botReplies: [buildReply(1600, 'david', pickNext('eggplant', COPY.eggplant))] };
      }
    },
    {
      matches: function (t) { return /\bparty ?parrot\b/.test(t); },
      run: function () {
        return {
          partyMode: true,
          playSfx: 'huddle_join',
          addUserReactions: ['\ud83e\udd9c', '\ud83c\udf89'],
          botReplies: [buildReply(1200, 'hannah', pickNext('parrot', COPY.parrot))]
        };
      }
    },
    {
      matches: function (t) {
        return /\bespresso\b|\b(?:coffee|mug) (?:thief|theft|heist)\b|\bwho (?:stole|took|drank|has|nicked|moved|finished) (?:my|the|our|all the) (?:\w+ )?(?:coffee|mug|cup|latte|beans)\b/.test(t);
      },
      run: function () {
        var clue = pickNext('coffeeTheft', COPY.coffeeTheft.clues);
        return { addUserReactions: ['\ud83d\udd75\ufe0f', '\u2615'], botReplies: [buildReply(1400, clue.user, clue.text)] };
      }
    },
    {
      matches: function (t) {
        return !loungeUnlocked && /\b(?:take|taking|took) (?:this|it|that) offline\b|\bcircl(?:e|ing) back\b|\bsynerg(?:y|ies|ize|istic)\b|\bsecret\b/.test(t);
      },
      run: function () {
        loungeUnlocked = true;
        return {
          unlockChannelId: LOUNGE_ID,
          toast: COPY.toasts.unlock,
          playSfx: 'unlock',
          addUserReactions: ['\ud83e\udd2b'],
          botReplies: [buildReply(1500, 'david', pickNext('offline', COPY.offline))]
        };
      }
    }
  ];

  function runConversationEgg(ctx) {
    var text = normalizeText(ctx.text);
    var egg = CONVERSATION_EGGS.filter(function (e) { return e.matches(text); })[0];
    if (!egg) return null;
    var result = egg.run();
    if (isDirectMessage(ctx.channelId)) {
      result.botReplies = result.botReplies.filter(function (r) { return egg.interruptsDirectMessages || r.user === ctx.responderId; });
      result.alsoRunLlm = result.botReplies.length === 0;
    }
    return result;
  }

  function handleInput(ctx) {
    var text = String((ctx && ctx.text) || '').trim();
    var result = text[0] === '/' ? runSlashCommand(text)
      : !text || classifyResourceRequest(text) ? null
        : runConversationEgg(Object.assign({}, ctx, { text: text }));
    return result && Object.assign({ handled: true }, result);
  }

  /* ---------- Sound ---------- */

  var SFX_KEY = 'northstar-sfx';
  var AudioCtor = root.AudioContext || root.webkitAudioContext;
  var audio = null;
  var master = null;
  var noiseBuffer = null;
  var hadGesture = false;
  var lastPlayedAt = {};
  var sfxEnabled = (function () {
    try { return root.localStorage.getItem(SFX_KEY) !== 'off'; } catch (e) { return true; }
  })();

  function openAudio() {
    if (audio || !AudioCtor) return audio;
    audio = new AudioCtor();
    master = audio.createGain();
    master.gain.value = 0.5;
    master.connect(audio.destination);
    noiseBuffer = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.4), audio.sampleRate);
    var samples = noiseBuffer.getChannelData(0);
    for (var i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    return audio;
  }

  function resumeAudio() {
    var resumed = audio.resume();
    return resumed && resumed.then ? resumed : Promise.resolve();
  }

  function unlockAudio() {
    hadGesture = true;
    if (!sfxEnabled || (audio && audio.state === 'running')) return;
    try {
      if (openAudio()) resumeAudio().catch(function () {});
    } catch (e) {
      audio = null;
    }
  }

  function shapeGain(at0, attack, decay, peak) {
    var gain = audio.createGain();
    gain.gain.setValueAtTime(0.0001, at0);
    gain.gain.exponentialRampToValueAtTime(peak, at0 + attack);
    gain.gain.exponentialRampToValueAtTime(peak * 0.02, at0 + attack + decay);
    gain.gain.linearRampToValueAtTime(0, at0 + attack + decay + 0.012);
    gain.connect(master);
    return gain;
  }

  function playTone(start, o) {
    var osc = audio.createOscillator();
    var end = start + (o.attack || 0.004) + o.decay;
    osc.type = o.wave || 'sine';
    osc.frequency.setValueAtTime(o.from, start);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, start + (o.glide || o.decay));
    osc.connect(shapeGain(start, o.attack || 0.004, o.decay, o.gain));
    osc.start(start);
    osc.stop(end + 0.02);
  }

  function playNoise(start, o) {
    var source = audio.createBufferSource();
    var filter = audio.createBiquadFilter();
    source.buffer = noiseBuffer;
    filter.type = 'bandpass';
    filter.Q.value = o.q || 1;
    filter.frequency.setValueAtTime(o.from, start);
    if (o.to) filter.frequency.exponentialRampToValueAtTime(o.to, start + o.attack + o.decay);
    source.connect(filter);
    filter.connect(shapeGain(start, o.attack, o.decay, o.gain));
    source.start(start);
    source.stop(start + o.attack + o.decay + 0.02);
  }

  function playKnock(start, pitch, gain) {
    playTone(start, { from: pitch * 1.5, to: pitch, glide: 0.03, decay: 0.11, attack: 0.002, gain: gain });
    playTone(start, { from: pitch * 2.76, decay: 0.045, attack: 0.002, gain: gain * 0.35 });
    playNoise(start, { from: 2100, q: 1.4, attack: 0.001, decay: 0.018, gain: gain * 0.5 });
  }

  function playBell(start, pitch, decay, gain) {
    playTone(start, { wave: 'triangle', from: pitch, attack: 0.012, decay: decay, gain: gain });
    playTone(start, { from: pitch * 2, attack: 0.008, decay: decay * 0.6, gain: gain * 0.32 });
    playTone(start, { from: pitch * 3.01, attack: 0.004, decay: decay * 0.25, gain: gain * 0.1 });
  }

  var VOICES = {
    message: function (t) {
      playNoise(t, { from: 900, to: 3200, q: 0.9, attack: 0.03, decay: 0.07, gain: 0.12 });
      playKnock(t + 0.085, 392, 0.4);
      playKnock(t + 0.185, 523, 0.46);
    },
    send: function (t) {
      playTone(t, { from: 520, to: 780, glide: 0.04, decay: 0.07, gain: 0.34 });
      playNoise(t, { from: 3400, q: 1.2, attack: 0.002, decay: 0.022, gain: 0.2 });
    },
    react: function (t) {
      playTone(t, { from: 420, to: 1150, glide: 0.06, decay: 0.085, gain: 0.42 });
      playTone(t + 0.07, { from: 880, to: 1560, glide: 0.035, decay: 0.06, gain: 0.24 });
    },
    huddle_join: function (t) {
      playBell(t, 523.25, 0.4, 0.26);
      playBell(t + 0.12, 659.25, 0.42, 0.26);
      playBell(t + 0.24, 987.77, 0.75, 0.28);
    },
    huddle_leave: function (t) {
      playBell(t, 659.25, 0.32, 0.22);
      playBell(t + 0.15, 440, 0.6, 0.22);
    },
    pop: function (t) {
      playTone(t, { from: 900, to: 340, glide: 0.028, decay: 0.05, attack: 0.002, gain: 0.42 });
      playNoise(t, { from: 2600, q: 1.8, attack: 0.001, decay: 0.012, gain: 0.14 });
    },
    unlock: function (t) {
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach(function (pitch, i) {
        playBell(t + i * 0.075, pitch, i === 4 ? 0.9 : 0.32, 0.2);
      });
      playNoise(t + 0.3, { from: 5200, to: 9000, q: 0.8, attack: 0.08, decay: 0.3, gain: 0.03 });
    },
    alert: function (t) {
      [0, 0.17, 0.5, 0.67].forEach(function (offset, i) {
        var pitch = i % 2 ? 1174.66 : 880;
        playTone(t + offset, { wave: 'triangle', from: pitch, attack: 0.006, decay: 0.15, gain: 0.34 });
        playTone(t + offset, { wave: 'square', from: pitch, attack: 0.006, decay: 0.09, gain: 0.05 });
      });
    }
  };

  function playSfx(kind) {
    try {
      if (!sfxEnabled || !hadGesture || !Object.prototype.hasOwnProperty.call(VOICES, kind) || !openAudio()) return;
      var askedAt = Date.now();
      if (askedAt - (lastPlayedAt[kind] || 0) < 90) return;
      lastPlayedAt[kind] = askedAt;
      if (audio.state === 'running') {
        VOICES[kind](audio.currentTime + 0.005);
        return;
      }
      resumeAudio().then(function () {
        if (Date.now() - askedAt < 500) VOICES[kind](audio.currentTime + 0.005);
      }).catch(function () {});
    } catch (e) {}
  }

  function setSfxEnabled(value) {
    sfxEnabled = !!value;
    try { root.localStorage.setItem(SFX_KEY, sfxEnabled ? 'on' : 'off'); } catch (e) {}
    if (!sfxEnabled && audio && audio.state === 'running') audio.suspend().catch(function () {});
    if (sfxEnabled && hadGesture) unlockAudio();
  }

  if (root.document) {
    ['pointerdown', 'touchend', 'click', 'keydown'].forEach(function (type) {
      root.document.addEventListener(type, unlockAudio, { capture: true, passive: true });
    });
  }

  /* ---------- Page-wide shortcuts ---------- */

  var KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  var LOGO_SELECTOR = '#ws-header-btn, #rail-workspace';
  var listenersReady = false;

  function initGlobalListeners(hooks) {
    if (listenersReady || !root.document) return;
    listenersReady = true;
    var keys = [];
    var logoClicks = [];

    function openLounge() {
      hooks.onToast(loungeUnlocked ? COPY.toasts.lounge : COPY.toasts.unlock);
      loungeUnlocked = true;
      hooks.onUnlockChannel(LOUNGE_ID);
      playSfx('unlock');
    }

    root.document.addEventListener('keydown', function (event) {
      var key = String(event.key || '').toLowerCase();
      if (key === 'e' && event.shiftKey && (event.metaKey || event.ctrlKey) && !event.altKey) {
        event.preventDefault();
        if (!event.repeat) openLounge();
        return;
      }
      keys = keys.concat(key).slice(-KONAMI.length);
      if (keys.join() !== KONAMI.join()) return;
      keys = [];
      event.preventDefault();
      hooks.onVibeChange('spicy');
      hooks.onPartyMode();
      hooks.onToast(COPY.toasts.konami);
      playSfx('unlock');
    }, true);

    root.document.addEventListener('click', function (event) {
      if (!event.target || !event.target.closest || !event.target.closest(LOGO_SELECTOR)) {
        logoClicks = [];
        return;
      }
      logoClicks = logoClicks.concat(Date.now()).slice(-3);
      if (logoClicks.length === 3 && logoClicks[2] - logoClicks[0] < 900) {
        logoClicks = [];
        openLounge();
      }
    }, true);
  }

  root.SLACK_EASTER_EGGS = {
    SLASH_COMMANDS: SLASH_COMMANDS,
    handleInput: handleInput,
    matchResourceRequest: matchResourceRequest,
    sfx: {
      play: playSfx,
      setEnabled: setSfxEnabled,
      isEnabled: function () { return sfxEnabled; }
    },
    initGlobalListeners: initGlobalListeners
  };
})(typeof window !== 'undefined' ? window : globalThis);
