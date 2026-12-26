/*
 * Northstar Systems workspace runtime.
 * Wires SLACK_ICONS, SLACK_WORLD, SLACK_EASTER_EGGS and EmojipastaLLM into the shell.html skeleton.
 * Vanilla JS, zero dependencies, Safari 15+.
 */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   * Helpers
   * ------------------------------------------------------------------ */

  const LEVELS = ['mild', 'medium', 'spicy', 'off'];
  const LLM_BOOT_TIMEOUT_MS = 45000;
  const LLM_IDLE_TIMEOUT_MS = 20000;
  const COMPACT_WINDOW_MINUTES = 5;
  const SECOND_COWORKER_CHANCE = 0.35;
  const QUICK_REACTIONS = ['\u2705', '\uD83D\uDC40', '\uD83D\uDE4C'];
  const DEFAULT_REACTIONS = ['\uD83D\uDC4D', '\uD83D\uDC40', '\uD83D\uDE4F', '\uD83D\uDCAF', '\uD83D\uDD25', '\uD83D\uDE02'];

  const $ = (id) => document.getElementById(id);
  const icon = (name) => (window.SLACK_ICONS || {})[name] || '';
  const eggs = () => window.SLACK_EASTER_EGGS || {};
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const between = (min, max) => min + Math.random() * (max - min);
  const pickOne = (list) => list[Math.floor(Math.random() * list.length)];
  const isAppleDevice = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent || '');
  const modKey = isAppleDevice ? '\u2318' : 'Ctrl+';

  let idCounter = 0;
  const createId = (prefix) => prefix + '-' + Date.now().toString(36) + '-' + (++idCounter);

  function esc(value) {
    return String(value === undefined || value === null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeRegExp(value) {
    return String(value).replace(/[.*+?^$()|[\]{}\\]/g, '\\$&');
  }

  function attempt(label, fn) {
    try {
      return fn();
    } catch (error) {
      console.error('[slack] ' + label + ' failed', error);
      return null;
    }
  }

  function resolveWithin(promise, ms, fallback) {
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve(fallback), ms);
      promise.then(
        (value) => { clearTimeout(timer); resolve(value); },
        () => { clearTimeout(timer); resolve(fallback); }
      );
    });
  }

  function formatClock(date) {
    const hours = date.getHours();
    return (hours % 12 || 12) + ':' + String(date.getMinutes()).padStart(2, '0') + (hours >= 12 ? ' PM' : ' AM');
  }

  function parseClockMinutes(time) {
    const match = /(\d{1,2}):(\d{2})\s*(AM|PM)?/i.exec(time || '');
    if (!match) return null;
    const hours = (Number(match[1]) % 12) + (/pm/i.test(match[3] || '') ? 12 : 0);
    return hours * 60 + Number(match[2]);
  }

  function pluralize(count, noun) {
    if (count === 1) return '1 ' + noun;
    return count + ' ' + (/[^aeiou]y$/.test(noun) ? noun.slice(0, -1) + 'ies' : noun + 's');
  }

  function playSfx(kind) {
    const sfx = eggs().sfx;
    if (sfx && typeof sfx.play === 'function') attempt('sfx', () => sfx.play(kind));
  }

  function isSfxOn() {
    const sfx = eggs().sfx;
    return !!(sfx && typeof sfx.isEnabled === 'function' && attempt('sfx', () => sfx.isEnabled()));
  }

  /* ------------------------------------------------------------------ *
   * World and state
   * ------------------------------------------------------------------ */

  let world = null;
  let state = null;
  let epoch = 0;

  function normalizeMessage(message) {
    message.id = message.id || createId('m');
    message.day = message.day || 'Today';
    message.reactions = message.reactions || [];
    message.files = message.files || [message.fileCard, message.extraFileCard].filter(Boolean);
    if (message.thread) {
      message.thread.forEach((reply) => {
        reply.day = reply.day || message.day;
        normalizeMessage(reply);
      });
    }
    return message;
  }

  function normalizeTabs(channel) {
    const tabs = (channel.tabs || []).slice();
    const has = (kind) => tabs.some((tab) => getTabKind(tab) === kind);
    if (!has('messages')) {
      const messagesTab = { id: 'messages', label: 'Messages', icon: 'messages' };
      if (channel.kind === 'app') tabs.push(messagesTab);
      else tabs.unshift(messagesTab);
    }
    if (channel.kind !== 'app') {
      if (!has('pin')) tabs.push({ id: 'pins', label: 'Pins', icon: 'pin' });
      if (!has('files')) tabs.push({ id: 'files', label: 'Files & links', icon: 'files' });
    }
    return tabs;
  }

  function getTabKind(tab) {
    if (tab.isNote) return 'note';
    if (tab.id === 'messages' || tab.icon === 'messages') return 'messages';
    if (tab.id === 'pins' || tab.icon === 'pin') return 'pin';
    if (tab.id === 'files' || tab.icon === 'files') return 'files';
    return 'canvas';
  }

  function buildWorld() {
    const next = JSON.parse(JSON.stringify(window.SLACK_WORLD || {}));
    next.workspace = Object.assign(
      { name: 'Northstar Systems', domain: 'northstar.slack.com', currentUserId: 'marcus' },
      next.workspace
    );
    next.users = next.users || {};
    ['channels', 'activity', 'drafts', 'todos'].forEach((key) => { next[key] = next[key] || []; });
    next.channels.forEach((channel) => {
      channel.unread = channel.unread || 0;
      channel.messages = (channel.messages || []).map(normalizeMessage);
      channel.tabs = normalizeTabs(channel);
    });
    return next;
  }

  function buildState() {
    const first = world.channels.find((channel) => channel.id === 'eng-standup')
      || world.channels.find((channel) => !channel.isHidden);
    const route = { view: 'channel', channelId: first ? first.id : null, tabId: 'messages' };
    return {
      level: 'mild',
      route: route,
      history: [route],
      historyIndex: 0,
      thread: null,
      newMarker: null,
      typing: {},
      collapsed: {},
      huddle: null,
      isSearchOpen: false,
      searchQuery: '',
      activityFilter: 'all',
      directoryQuery: '',
      lastResponder: {},
      recentEmoji: []
    };
  }

  const getMyId = () => world.workspace.currentUserId;
  const getChannel = (id) => world.channels.find((channel) => channel.id === id) || null;
  const getCurrentChannel = () => (state.route.view === 'channel' ? getChannel(state.route.channelId) : null);

  function getUser(id) {
    return world.users[id] || { id: id, name: id || 'Unknown', avatar: '', presence: 'away', role: '', title: '' };
  }

  const getFirstName = (user) => String(user.displayName || user.name).split(' ')[0];

  function getPartnerId(channel) {
    if (channel.userId) return channel.userId;
    const fromId = channel.id.replace(/^(app|dm)-/, '');
    if (world.users[fromId]) return fromId;
    const other = channel.messages.find((message) => message.user !== getMyId());
    return other ? other.user : 'slackbot';
  }

  const isDirect = (channel) => channel.kind === 'dm' || channel.kind === 'app';

  function getChannelLabel(channel) {
    return isDirect(channel) ? (channel.name || getUser(getPartnerId(channel)).name) : '#' + channel.name;
  }

  function findMessage(id) {
    for (const channel of world.channels) {
      for (const message of channel.messages) {
        if (message.id === id) return { channel: channel, message: message, parent: null };
        const reply = (message.thread || []).find((item) => item.id === id);
        if (reply) return { channel: channel, message: reply, parent: message };
      }
    }
    return null;
  }

  function listMessages() {
    const found = [];
    world.channels.forEach((channel) => {
      if (channel.isHidden) return;
      channel.messages.forEach((message) => {
        found.push({ channel: channel, message: message, parent: null });
        (message.thread || []).forEach((reply) => found.push({ channel: channel, message: reply, parent: message }));
      });
    });
    return found;
  }

  function listFiles(channelId) {
    const found = [];
    listMessages().forEach((entry) => {
      if (channelId && entry.channel.id !== channelId) return;
      entry.message.files.forEach((file) => found.push(Object.assign({ file: file }, entry)));
    });
    return found.reverse();
  }

  /* ------------------------------------------------------------------ *
   * Message text formatting
   * ------------------------------------------------------------------ */

  function getMentionNames() {
    const names = {};
    Object.keys(world.users).forEach((id) => {
      const user = world.users[id];
      [id, user.name, user.displayName, getFirstName(user)].forEach((name) => {
        if (name && !names[name.toLowerCase()]) names[name.toLowerCase()] = id;
      });
    });
    return names;
  }

  let mentionCache = null;
  function getMentionMatcher() {
    if (mentionCache && mentionCache.world === world) return mentionCache;
    const names = getMentionNames();
    const ordered = Object.keys(names).sort((a, b) => b.length - a.length).map(escapeRegExp);
    mentionCache = {
      world: world,
      names: names,
      pattern: new RegExp('(^|[^\\w@])@(' + ordered.concat(['here', 'channel', 'everyone']).join('|') + ')(?![\\w-])', 'gi')
    };
    return mentionCache;
  }

  function findMentionedIds(text) {
    const matcher = getMentionMatcher();
    const ids = [];
    String(text).replace(matcher.pattern, (match, lead, name) => {
      const id = matcher.names[name.toLowerCase()];
      if (id && ids.indexOf(id) === -1) ids.push(id);
      return match;
    });
    return ids;
  }

  function getCommandPattern() {
    const names = (eggs().SLASH_COMMANDS || []).map((item) => escapeRegExp(String(item.cmd).replace(/^\//, '')));
    return new RegExp('(^|[\\s(])(\\/(?:' + (names.join('|') || 'help') + '))(?![\\w/-])', 'g');
  }

  /** One-line text for rows: no controls inside, and names and commands stay out of the emoji font. */
  function formatPreview(text) {
    const plain = (match, lead, name) => lead + '\u0001' + match.slice(lead.length) + '\u0002';
    return esc(String(text || '').replace(/[\u0001\u0002]/g, '')
      .replace(getMentionMatcher().pattern, plain)
      .replace(/(^|[\s(])(#[a-z0-9][\w-]*)/gi, plain)
      .replace(getCommandPattern(), plain))
      .replace(/\u0001/g, '<span class="ac-plain">')
      .replace(/\u0002/g, '</span>');
  }

  function renderLink(url, label) {
    return '<a class="msg-link" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(label) + '</a>';
  }

  function formatProse(source) {
    const held = [];
    const hold = (html) => '\u0000' + (held.push(html) - 1) + '\u0000';
    const matcher = getMentionMatcher();
    let text = source
      .replace(/\u0000/g, '')
      .replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, (match, label, url) => hold(renderLink(url, label)))
      .replace(/https?:\/\/[^\s<>"]*[^\s<>".,;:!?)\]']/g, (url) => hold(renderLink(url, url)))
      .replace(matcher.pattern, (match, lead, name) => {
        const id = matcher.names[name.toLowerCase()];
        if (!id) return lead + hold('<span class="mention mention-group">@' + esc(name.toLowerCase()) + '</span>');
        return lead + hold('<button type="button" class="mention' + '"' + (id === getMyId() ? ' data-self="true"' : '')
          + ' data-action="profile" data-user-id="' + esc(id) + '">@' + esc(getUser(id).displayName || getUser(id).name) + '</button>');
      })
      .replace(/(^|[\s(])#([a-z0-9][\w-]*)/gi, (match, lead, name) => {
        const channel = world.channels.find((item) => !item.isHidden && !isDirect(item) && item.name === name.toLowerCase());
        if (!channel) return match;
        return lead + hold('<button type="button" class="mention mention-channel" data-action="open-channel" data-channel-id="'
          + esc(channel.id) + '">#' + esc(channel.name) + '</button>');
      })
      .replace(getCommandPattern(), (match, lead, command) => lead + hold('<span class="ac-plain">' + esc(command) + '</span>'));
    text = esc(text);
    [['\\*', 'strong'], ['__', 'u'], ['_', 'em'], ['~', 's']].forEach((rule) => {
      const mark = rule[0];
      const inner = mark === '__' ? '(?:(?!__)[^\\n])*' : '[^' + mark + '\\n]*';
      const pattern = new RegExp('(^|[\\s(\\[;>])' + mark + '(?=\\S)(' + inner + '[^\\s' + (mark === '__' ? '_' : mark) + '])' + mark
        + '(?=$|[\\s)\\].,!?:;&<\\u0000])', 'g');
      text = text.replace(pattern, '$1<' + rule[1] + '>$2</' + rule[1] + '>');
    });
    return text.replace(/\u0000(\d+)\u0000/g, (match, index) => held[Number(index)]);
  }

  function formatInline(source) {
    return source.split(/\x60([^\x60\n]+)\x60/)
      .map((part, index) => (index % 2 ? '<code>' + esc(part) + '</code>' : formatProse(part)))
      .join('');
  }

  const LINE_BLOCKS = [
    { pattern: /^>\s(.*)$/, open: '<blockquote class="msg-quote">', close: '</blockquote>', line: (html, first) => (first ? '' : '<br>') + html },
    { pattern: /^[-\u2022]\s+(.*)$/, open: '<ul class="msg-list">', close: '</ul>', line: (html) => '<li>' + html + '</li>' },
    { pattern: /^\d+\.\s+(.*)$/, open: '<ol class="msg-list">', close: '</ol>', line: (html) => '<li>' + html + '</li>' }
  ];

  function formatLines(source) {
    let html = '';
    let open = null;
    let needsBreak = false;
    source.split('\n').forEach((line) => {
      const block = LINE_BLOCKS.find((item) => item.pattern.test(line)) || null;
      if (block !== open) {
        if (open) html += open.close;
        if (block) html += block.open;
      }
      if (block) {
        html += block.line(formatInline(block.pattern.exec(line)[1]), block !== open);
        needsBreak = false;
      } else {
        html += (needsBreak ? '<br>' : '') + formatInline(line);
        needsBreak = true;
      }
      open = block;
    });
    return html + (open ? open.close : '');
  }

  function formatText(text) {
    return String(text || '').split(/\x60\x60\x60\n?([\s\S]*?)\n?\x60\x60\x60\n?/)
      .map((part, index) => {
        if (index % 2) return '<pre class="msg-code">' + esc(part) + '</pre>';
        return part ? formatLines(part.replace(/\n$/, '')) : '';
      })
      .join('');
  }

  /* ------------------------------------------------------------------ *
   * Coworker replies: responder choice, typing, reactions, posting
   * ------------------------------------------------------------------ */

  const TOPICS = {
    david: /\b(roadmap|board|align|alignment|strategy|priorit\w*|quarter|exec\w*|leadership|okrs?|forecast|noted)\b/i,
    tom: /\b(infra\w*|deploy\w*|server|cluster|gateway|queue|kubernetes|k8s|cron|prod|production|ship\w*|build)\b/i,
    priya: /\b(api|backend|database|db|schema|query|migration|merge|pr|review|tests?|bug)\b/i,
    lena: /\b(platform|pipeline|ci|cache|replica\w*|config|route|terraform|tooling)\b/i,
    samir: /\b(incident|outage|down|alert\w*|pager\w*|on-?call|sev\w*|p0|rollback|latency|monitor\w*|errors?)\b/i,
    claire: /\b(budget|spend|cost\w*|finance|invoice\w*|expense\w*|revenue|margin\w*|bill|money|receipt\w*)\b/i,
    dana: /\b(hr|people|policy|vacation|pto|holiday|hiring|onboard\w*|benefits|party|lunch|birthday)\b/i,
    hannah: /\b(design\w*|font\w*|typograph\w*|color\w*|figma|brand|logo|pixel\w*|ux|ui|mockup\w*)\b/i,
    nadia: /\b(product|launch\w*|feature\w*|customer\w*|user|users|spec|feedback|scope|metrics?)\b/i
  };

  const FALLBACK_REPLIES = {
    david: ['Noted. Thanks.', 'Good context. Keep me posted.', 'Let\'s circle back on this.'],
    tom: ['I\'ll get back to you after this deploy.', 'Buried in server logs at the moment. Give me a few.', 'Heard. Ping me again if it\'s blocking prod.'],
    priya: ['Running the database test suite, give me five minutes.', 'Checked the traces, it is the retry worker again.', 'Schema migration is green, shipping the fix after standup.'],
    lena: ['Reviewing config diffs right now, give me five minutes.', 'Queue lag dropped after swapping replicas.', 'Added a guard so the worker stops leaking memory.'],
    samir: ['Watching the dashboards. I\'ll follow up shortly.', 'Copy that. Nothing is on fire yet.', 'On call at the moment, so give me a minute.'],
    claire: ['Checking the cloud invoice right now, give me five minutes.', 'Approved if the budget line stays under twenty dollars.', 'Log that line item in the Q4 spreadsheet before noon.'],
    dana: ['Checking the calendar right now, give me five minutes.', 'Reminder to log your PTO hours before the building locks.', 'Appreciate the update, adding this to the handbook notes.'],
    hannah: ['Adjusting the grid in Figma right now, five minutes.', 'Exporting the updated type scale right now.', 'Dropped the updated mock in the design canvas.'],
    nadia: ['Checking the Q1 roadmap right now, five minutes.', 'Adding that scope item to the Q1 planning board.', 'Logged the customer metric in the sprint tracker.'],
    elena: ['Logged as evidence item 15 for the audit.', 'Reviewing the SOC 2 scope list, five minutes.', 'Adding the font file to the vendor questionnaire.'],
    alp: ['Glad the neural font is behaving in Slack. Try flipping it to Spicy.', 'Zero JavaScript in that font, pure OpenType GSUB lookup tables.', 'If anyone on the team has students at home, send them goblins.com/parents.'],
    any: ['Got it, five minutes.', 'Checking on that right now.', 'Logged and tracking.']
  };

  const llm = {
    ready: Promise.resolve(false),
    queue: Promise.resolve(),
    boots: 0,
    isDown: false,

    boot() {
      const api = window.EmojipastaLLM;
      this.boots += 1;
      this.isDown = false;
      if (!api || typeof api.init !== 'function') {
        this.isDown = true;
        this.ready = Promise.resolve(false);
        return;
      }
      this.ready = Promise.resolve()
        .then(() => api.init())
        .then((result) => !result || result.ready !== false)
        .catch((error) => {
          console.warn('[slack] coworker model failed to load', error);
          return false;
        })
        .then((ok) => {
          this.isDown = !ok;
          return ok;
        });
    },

    async generate(request) {
      if (this.isDown && this.boots < 3) this.boot();
      if (!(await resolveWithin(this.ready, LLM_BOOT_TIMEOUT_MS, false))) return null;
      const job = this.queue.then(() => this.run(request));
      this.queue = job.catch(() => null);
      return job;
    },

    run(request) {
      return new Promise((resolve) => {
        let timer = 0;
        const settle = (value) => { clearTimeout(timer); resolve(value); };
        const keepAlive = () => {
          clearTimeout(timer);
          timer = setTimeout(() => settle(null), LLM_IDLE_TIMEOUT_MS);
        };
        keepAlive();
        Promise.resolve()
          .then(() => window.EmojipastaLLM.generateReply(Object.assign({ onToken: keepAlive }, request)))
          .then(settle, (error) => {
            console.warn('[slack] coworker model failed to reply', error);
            settle(null);
          });
      });
    }
  };

  function cleanReplyText(text) {
    return String(text || '')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/\u2026/g, '...')
      .replace(/[^\x20-\x7E\n]/g, '')
      .replace(/[ \t]{2,}/g, ' ')
      .trim();
  }

  function getThreadTexts(target) {
    const channel = getChannel(target.channelId);
    if (!channel) return [];
    if (!target.parentId) return channel.messages;
    const parent = channel.messages.find((message) => message.id === target.parentId);
    return parent ? [parent].concat(parent.thread || []) : [];
  }

  function getPeople(channel) {
    const ids = [];
    channel.messages.forEach((message) => {
      [message].concat(message.thread || []).forEach((item) => {
        if (item.user !== getMyId() && world.users[item.user] && !world.users[item.user].isBot && ids.indexOf(item.user) === -1) ids.push(item.user);
      });
    });
    return ids;
  }

  function findAddressedIds(text) {
    const ids = findMentionedIds(text);
    Object.keys(world.users).forEach((id) => {
      if (ids.indexOf(id) !== -1) return;
      const name = escapeRegExp(getFirstName(world.users[id]));
      const pattern = new RegExp('\\b(hey|hi|hello|thanks|thank you|yo|ok|okay),?\\s+' + name + '\\b|^' + name + '\\s*([,:?!]|$)|,\\s*' + name + '\\s*[?!.]*$', 'i');
      if (pattern.test(text.trim())) ids.push(id);
    });
    return ids.filter((id) => id !== getMyId());
  }

  function pickResponders(target, text) {
    const channel = getChannel(target.channelId);
    if (isDirect(channel)) return [getPartnerId(channel)];
    const addressed = findAddressedIds(text);
    if (addressed.length) return addressed.slice(0, 2);

    const members = getPeople(channel);
    const people = members.length ? members : Object.keys(world.users).filter((id) => id !== getMyId() && !world.users[id].isBot && !world.users[id].orgBadge);
    const recentMsgs = getThreadTexts(target);
    const prevNonMe = [...recentMsgs].reverse().find((m) => m.user !== getMyId() && world.users[m.user] && !world.users[m.user].isBot);
    const prevAuthorId = prevNonMe ? prevNonMe.user : null;
    const inThread = target.parentId ? recentMsgs.map((message) => message.user) : [];
    const key = target.parentId || target.channelId;
    const ranked = people.map((id) => {
      let score = Math.random() * 1.5;
      if (TOPICS[id] && TOPICS[id].test(text)) score += 3.5;
      if (id === prevAuthorId) score += 3.0;
      if (inThread.indexOf(id) !== -1) score += 4;
      if (inThread[0] === id) score += 1;
      if (state.lastResponder[key] === id && people.length > 1 && !inThread.length && id !== prevAuthorId) score -= 2.0;
      return { id: id, score: score };
    }).sort((a, b) => b.score - a.score);
    if (!ranked.length) return ['slackbot'];
    const isBusy = people.length >= 3 || channel.members >= 10;
    const picked = [ranked[0].id];
    if (isBusy && ranked[1] && Math.random() < SECOND_COWORKER_CHANCE) picked.push(ranked[1].id);
    return picked;
  }

  const getTypingKey = (target) => target.channelId + '|' + (target.parentId || '');

  function startTyping(target, userId) {
    const typing = state.typing;
    const key = getTypingKey(target);
    typing[key] = (typing[key] || []).concat(userId);
    renderTyping();
    let isStopped = false;
    return () => {
      if (isStopped) return;
      isStopped = true;
      const index = typing[key].indexOf(userId);
      if (index !== -1) typing[key].splice(index, 1);
      renderTyping();
    };
  }

  async function generateReply(target, responderId, text) {
    const channel = getChannel(target.channelId);
    const recent = getThreadTexts(target).slice(-9);
    const request = {
      channelId: channel.id,
      channelName: channel.name,
      responderId: responderId,
      responderName: getUser(responderId).name,
      userMessage: text,
      recentHistory: recent.slice(0, -1).map((message) => ({ user: (getUser(message.user) && getUser(message.user).displayName) || message.user, text: message.text || '' })),
      vibeLevel: state.level
    };
    const isEcho = (reply) => recent.some((message) => message.user === responderId && message.text === reply);
    let reactions = [];
    for (let tries = 0; tries < 2; tries += 1) {
      const result = await llm.generate(request);
      if (!result) break;
      reactions = result.reactions && result.reactions.length ? result.reactions : reactions;
      const reply = cleanReplyText(result.text);
      if (reply && (tries === 1 || !isEcho(reply))) return { text: reply, reactions: reactions, source: result.source || 'wasm-llm' };
    }
    const pool = FALLBACK_REPLIES[responderId] || FALLBACK_REPLIES.any;
    const fresh = pool.filter((reply) => !isEcho(reply));
    return {
      text: pickOne(fresh.length ? fresh : pool),
      reactions: reactions.length ? reactions : [pickOne(DEFAULT_REACTIONS)],
      source: 'fallback'
    };
  }

  function addCoworkerReaction(messageId, emoji, userId) {
    const found = findMessage(messageId);
    if (!found || !emoji) return;
    const message = found.message;
    let reaction = message.reactions.find((item) => item.e === emoji);
    if (!reaction) {
      reaction = { e: emoji, count: 0, mine: false, users: [] };
      message.reactions.push(reaction);
    }
    reaction.users = reaction.users || [];
    if (reaction.users.indexOf(userId) !== -1) return;
    reaction.users.push(userId);
    reaction.count += 1;
    refreshMessage(messageId, emoji);
    playSfx('react');
    if (message.user === getMyId()) {
      addActivity({ kind: 'reaction', actorId: userId, channelId: found.channel.id, messageId: messageId, preview: message.text, emoji: emoji });
    }
  }

  async function popReactions(target, messageId, emojis, responderId) {
    const at = epoch;
    const channel = getChannel(target.channelId);
    const others = isDirect(channel) ? [] : getPeople(channel).filter((id) => id !== responderId);
    const unique = emojis.filter((emoji, index) => emoji && emojis.indexOf(emoji) === index).slice(0, 3);
    for (let index = 0; index < unique.length; index += 1) {
      await wait(index ? between(320, 780) : between(180, 420));
      if (at !== epoch) return;
      addCoworkerReaction(messageId, unique[index], responderId);
      if (others.length && Math.random() < 0.4) {
        await wait(between(220, 560));
        if (at !== epoch) return;
        addCoworkerReaction(messageId, unique[index], pickOne(others));
      }
    }
  }

  async function replyAs(responderId, target, text, messageId) {
    const at = epoch;
    await wait(between(350, 850));
    if (at !== epoch) return [];
    const startedAt = Date.now();
    const stopTyping = startTyping(target, responderId);
    try {
      const reply = await generateReply(target, responderId, text);
      if (at !== epoch) return [];
      if (messageId) await popReactions(target, messageId, reply.reactions, responderId);
      const typingTime = Math.min(2800, 900 + reply.text.length * 16);
      await wait(Math.max(120, typingTime - (Date.now() - startedAt)));
      if (at !== epoch) return [];
      stopTyping();
      postMessage(target, { user: responderId, text: reply.text, source: reply.source });
      state.lastResponder[target.parentId || target.channelId] = responderId;
      return reply.reactions;
    } finally {
      stopTyping();
    }
  }

  async function runCoworkers(target, text, messageId, responders) {
    const at = epoch;
    const wereAddressed = findAddressedIds(text).length > 1;
    const reactions = await replyAs(responders[0], target, text, messageId);
    if (!responders[1] || at !== epoch) return;
    if (wereAddressed || Math.random() < 0.5 || !messageId) {
      await wait(between(500, 1600));
      if (at === epoch) await replyAs(responders[1], target, text, null);
    } else {
      await wait(between(500, 1800));
      if (at === epoch) addCoworkerReaction(messageId, pickOne(reactions.concat(DEFAULT_REACTIONS)), responders[1]);
    }
  }

  function getDirectChannel(userId) {
    return world.channels.find((channel) => isDirect(channel) && getPartnerId(channel) === userId) || null;
  }

  async function postScripted(target, script) {
    const at = epoch;
    const isMine = script.user === getMyId();
    const delay = Math.max(0, script.delayMs || 0);
    const typingTime = isMine || script.user === 'slackbot' ? 0 : Math.min(delay, 1600);
    if (delay > typingTime) await wait(delay - typingTime);
    if (at !== epoch) return;
    if (typingTime > 250) {
      const stopTyping = startTyping(target, script.user);
      await wait(typingTime);
      stopTyping();
      if (at !== epoch) return;
    }
    postMessage(target, script);
  }

  function runResourceReply(target, resource, messageId) {
    const reactions = resource.reactions || [];
    if (messageId && reactions.length) popReactions(target, messageId, reactions, resource.user);
    postScripted(target, {
      delayMs: between(1300, 2100),
      user: resource.user,
      text: resource.text,
      isPlainFont: resource.isPlainFont,
      files: [resource.fileCard, resource.extraFileCard].filter(Boolean),
      unfurl: resource.unfurl
    });
  }

  /** Applies an easter-egg result. Returns true when a coworker still has to answer. */
  function applyEggResult(result, target, messageId, isCommand) {
    if (result.resetWorkspace) {
      resetWorkspace(result.toast);
      return false;
    }
    if (result.clearChannel) clearChannel(target.channelId);
    if (result.setVibe) setLevel(result.setVibe);
    if (result.setStatus) setStatus(result.setStatus.emoji, result.setStatus.text);
    if (result.toast) showToast(result.toast);
    if (result.playSfx) playSfx(result.playSfx);
    if (result.unlockChannelId) unlockChannel(result.unlockChannelId);
    if (result.startHuddle) startHuddle(target.channelId);
    if (result.stopHuddle) stopHuddle();
    if (result.partyMode) startParty();

    const channel = getChannel(target.channelId);
    const replies = result.botReplies || [];
    let isAnswered = false;
    replies.forEach((script) => {
      const user = getUser(script.user);
      const isOutsider = !isCommand && isDirect(channel) && script.user !== getMyId() && !user.isBot && script.user !== getPartnerId(channel);
      const ownDirect = isOutsider ? getDirectChannel(script.user) : null;
      if (isOutsider && !ownDirect) return;
      if (!isOutsider) isAnswered = true;
      postScripted(isOutsider ? { channelId: ownDirect.id } : target, script);
    });

    const reactions = result.addUserReactions || [];
    if (messageId && reactions.length) {
      const reactor = replies.length ? replies[0].user : pickResponders(target, '')[0];
      popReactions(target, messageId, reactions, reactor);
    }
    return !!result.alsoRunLlm || !result.handled || (replies.length > 0 && !isAnswered);
  }

  /** Sends one user message (main composer or thread composer) and runs everything it triggers. */
  function submitMessage(target, rawText, extras) {
    const text = String(rawText || '').replace(/\r/g, '').trim();
    const channel = getChannel(target.channelId);
    if (!channel || (!text && !extras)) return null;

    const responders = pickResponders(target, text);
    const isCommand = /^\/[a-z][\w-]*(\s|$)/i.test(text);
    const result = typeof eggs().handleInput === 'function' && text
      ? attempt('handleInput', () => eggs().handleInput({
        text: text,
        channelId: channel.id,
        channelName: channel.name,
        responderId: responders[0],
        threadParentId: target.parentId || undefined,
        vibeLevel: state.level
      }))
      : null;

    if (isCommand && !result) {
      showToast(COPY.unknownCommand(text.split(/\s/)[0]));
      return null;
    }

    const message = result && result.suppressUserMessage
      ? null
      : postMessage(target, Object.assign({ user: getMyId(), text: text }, extras));
    if (!result || !result.playSfx) playSfx('send');

    const at = epoch;
    const needsCoworker = result ? applyEggResult(result, target, message && message.id, isCommand) : true;
    if (!needsCoworker || at !== epoch || isCommand && !(result && result.alsoRunLlm)) return message;

    const resource = !(result && result.handled) && typeof eggs().matchResourceRequest === 'function'
      ? attempt('matchResourceRequest', () => eggs().matchResourceRequest(text, channel.id, responders[0]))
      : null;
    if (resource) runResourceReply(target, resource, message && message.id);
    else runCoworkers(target, text || 'Sharing the file ' + extras.files[0].name, message && message.id, responders).catch((error) => console.error('[slack] reply failed', error));
    return message;
  }

  function addActivity(item) {
    const isWatching = isViewing({ channelId: item.channelId, parentId: item.parentId });
    world.activity.unshift(Object.assign({ id: createId('act'), time: formatClock(new Date()), unread: !isWatching }, item));
    renderRail();
    if (state.route.view === 'activity') renderMain();
  }

  function isViewing(target) {
    if (target.parentId) {
      return !!state.thread && state.thread.channelId === target.channelId && state.thread.messageId === target.parentId;
    }
    return state.route.view === 'channel' && state.route.channelId === target.channelId && state.route.tabId === 'messages';
  }

  function postMessage(target, fields) {
    const channel = getChannel(target.channelId);
    if (!channel) return null;
    const message = normalizeMessage(Object.assign({ time: formatClock(new Date()) }, fields, { id: createId('m'), day: 'Today' }));
    delete message.delayMs;
    const isMine = message.user === getMyId();

    if (target.parentId) {
      const parent = channel.messages.find((item) => item.id === target.parentId);
      if (!parent) return null;
      parent.thread = (parent.thread || []).concat(message);
      refreshMessage(parent.id);
      if (isViewing(target)) appendThreadReply(message);
      if (!isMine) {
        addActivity({ kind: 'thread', actorId: message.user, channelId: channel.id, messageId: message.id, parentId: parent.id, preview: message.text });
      }
    } else {
      channel.messages.push(message);
      if (isViewing(target)) {
        appendMessage(channel, message);
      } else if (!isMine) {
        channel.unread += 1;
        if (isDirect(channel)) {
          addActivity({ kind: 'dm', actorId: message.user, channelId: channel.id, messageId: message.id, preview: message.text });
        } else if (findMentionedIds(message.text).indexOf(getMyId()) !== -1) {
          addActivity({ kind: 'mention', actorId: message.user, channelId: channel.id, messageId: message.id, preview: message.text });
        }
      }
      renderSidebar();
      renderRail();
    }
    if (!isMine) playSfx('message');
    return message;
  }

  /* ------------------------------------------------------------------ *
   * Markup pieces (classes and attributes from slack-ui/DOM-CONTRACT.md)
   * ------------------------------------------------------------------ */

  const FILE_KINDS = {
    zip: { icon: 'zipFile', label: 'Zip' },
    font: { icon: 'fontFile', label: 'Font' },
    pdf: { icon: 'pdfFile', label: 'PDF' },
    fig: { icon: 'figFile', label: 'Figma' },
    file: { icon: 'files', label: 'File' }
  };

  const ico = (name, className) => '<i' + (className ? ' class="' + className + '"' : '') + ' data-icon="' + name + '"></i>';

  function hydrate(root) {
    root.querySelectorAll('i[data-icon]:empty').forEach((element) => {
      element.innerHTML = icon(element.dataset.icon);
    });
  }

  function setHtml(element, html) {
    if (!element) return;
    element.innerHTML = html;
    hydrate(element);
  }

  function renderPhoto(user) {
    if (/^bot:/.test(user.avatar || '')) {
      const key = user.avatar.slice(4);
      const name = 'bot' + key.charAt(0).toUpperCase() + key.slice(1);
      return ico(icon(name) ? name : 'botSlackbot');
    }
    if (!user.avatar) return renderInitials(user.name);
    return '<img src="' + esc(user.avatar) + '" alt="" draggable="false" data-initials="' + esc(user.name) + '">';
  }

  function renderInitials(name) {
    const hue = String(name).split('').reduce((sum, char) => sum + char.charCodeAt(0), 0) * 47 % 360;
    return '<span class="ac-initials" style="background:hsl(' + hue + ',42%,42%)">' + esc(String(name).charAt(0).toUpperCase()) + '</span>';
  }

  const renderPresence = (user) => '<span class="presence" data-presence="' + esc(user.isBot ? 'bot' : user.presence || 'away') + '"></span>';

  function renderAvatar(user, size, withPresence) {
    return '<span class="avatar avatar-' + size + '">' + renderPhoto(user) + (withPresence ? renderPresence(user) : '') + '</span>';
  }

  function renderChannelGlyph(channel, size) {
    if (isDirect(channel)) return renderAvatar(getUser(getPartnerId(channel)), size || 20, true);
    return ico(channel.isPrivate || channel.kind === 'private' ? 'lock' : 'hash');
  }

  const renderFacepile = (ids) => '<span class="facepile">' + ids.map((id) => renderPhoto(getUser(id))).join('') + '</span>';

  const isPlaceholderHref = (href) => !href || href.charAt(0) === '#';

  function renderFileIcon(file) {
    const kind = FILE_KINDS[file.iconKind] ? file.iconKind : 'file';
    return '<span class="file-icon" data-kind="' + kind + '">' + ico(FILE_KINDS[kind].icon) + '</span>';
  }

  function renderFileCard(file, ownerId) {
    const kind = FILE_KINDS[file.iconKind] || FILE_KINDS.file;
    const isLocked = isPlaceholderHref(file.href);
    const target = isLocked
      ? 'href="#" data-action="locked-file" data-owner-id="' + esc(ownerId) + '"'
      : 'href="' + esc(file.href) + '" ' + (file.download ? 'download="' + esc(file.name) + '"' : 'target="_blank" rel="noopener"');
    return '<div class="file-block">'
      + '<button class="file-kind" type="button" data-action="toggle-file" aria-expanded="true">' + esc(kind.label) + ico('caretFilled') + '</button>'
      + '<a class="file-card" ' + target + '>' + renderFileIcon(file)
      + '<span class="file-text"><strong>' + esc(file.name) + '</strong><span>'
      + esc([file.kindLabel, file.size].filter(Boolean).join(' \u00B7 ')) + '</span></span>'
      + '<span class="file-actions">' + ico(isLocked ? 'lock' : 'download') + '</span></a></div>';
  }

  function renderUnfurlTitle(unfurl) {
    if (!isPlaceholderHref(unfurl.url)) {
      return '<a class="unfurl-title" href="' + esc(unfurl.url) + '" target="_blank" rel="noopener noreferrer">' + esc(unfurl.title) + '</a>';
    }
    const app = getChannel('app-' + String(unfurl.site).toLowerCase());
    return app ? '<a class="unfurl-title" href="#" data-action="open-channel" data-channel-id="' + esc(app.id) + '">' + esc(unfurl.title) + '</a>'
      : '<strong class="unfurl-title">' + esc(unfurl.title) + '</strong>';
  }

  function renderUnfurl(unfurl) {
    return '<div class="unfurl" style="--accent:' + esc(unfurl.accentColor || '#DDDDDD') + '">'
      + '<div class="unfurl-site">' + esc(unfurl.site) + '</div>'
      + renderUnfurlTitle(unfurl)
      + '<div class="unfurl-text">' + esc(unfurl.description) + '</div>'
      + (unfurl.meta ? '<div class="unfurl-meta">' + esc(unfurl.meta) + '</div>' : '') + '</div>';
  }

  function renderGiphy(card) {
    return '<div class="giphy"><div class="giphy-title">' + esc(card.query) + '</div><div class="giphy-art">' + (card.svgHtml || '')
      + '</div><div class="giphy-foot">' + esc(card.caption) + '</div></div>';
  }

  function describeReaction(reaction) {
    const names = (reaction.users || []).map((id) => getUser(id).name);
    if (reaction.mine) names.push('you');
    const unnamed = reaction.count - names.length;
    if (unnamed > 0) names.push(pluralize(unnamed, names.length ? 'other' : 'person').replace('persons', 'people'));
    const last = names.pop();
    return (names.length ? names.join(', ') + ' and ' : '') + last + ' reacted with :' + getEmojiName(reaction.e) + ':';
  }

  function renderReactions(message, popEmoji) {
    if (!message.reactions.length) return '';
    return '<div class="reactions">' + message.reactions.map((reaction) => {
      const label = describeReaction(reaction);
      return '<button class="reaction" type="button" data-action="toggle-reaction" data-emoji="' + esc(reaction.e) + '" aria-pressed="'
        + !!reaction.mine + '" title="' + esc(label) + '" aria-label="' + esc(label) + '"' + (reaction.e === popEmoji ? ' data-pop="true"' : '')
        + '><span class="emoji">' + esc(reaction.e) + '</span><span class="reaction-count">' + reaction.count + '</span></button>';
    }).join('') + '<button class="reaction reaction-add" type="button" data-action="emoji" aria-label="Add reaction">' + ico('emojiAdd') + '</button></div>';
  }

  function renderThreadBar(message) {
    const replies = message.thread || [];
    if (!replies.length) return '';
    const last = replies[replies.length - 1];
    const people = replies.map((reply) => reply.user).filter((id, index, ids) => ids.indexOf(id) === index).slice(0, 4);
    return '<button class="thread-bar" type="button" data-action="thread">' + renderFacepile(people)
      + '<span class="thread-count">' + pluralize(replies.length, 'reply') + '</span>'
      + '<span class="thread-last">Last reply ' + esc(last.day === 'Today' ? 'today at ' + last.time : last.day.replace('Yesterday', 'yesterday') + ' at ' + last.time) + '</span>'
      + '<span class="thread-view">View thread</span>' + ico('chevronRight') + '</button>';
  }

  function renderToolbar(message, isReply) {
    const button = (action, label, name, extra) => '<button type="button" data-action="' + action + '" aria-label="' + label + '" title="' + label + '"'
      + (extra || '') + '>' + ico(name) + '</button>';
    return '<div class="msg-toolbar" role="toolbar" aria-label="Message actions">'
      + QUICK_REACTIONS.map((emoji) => '<button type="button" data-action="react" data-emoji="' + emoji + '" aria-label="React with '
        + getEmojiName(emoji) + '"><span class="emoji">' + emoji + '</span></button>').join('')
      + button('emoji', 'Find another reaction', 'emojiAdd')
      + (isReply ? '' : button('thread', 'Reply in thread', 'reply'))
      + button('forward', 'Forward message', 'forward')
      + button('save', message.saved ? 'Remove from saved' : 'Save for later', message.saved ? 'bookmarkFilled' : 'bookmark', ' aria-pressed="' + !!message.saved + '"')
      + button('more', 'More actions', 'moreVert') + '</div>';
  }

  /** options: { isGrouped, isReply, isNew, popEmoji } */
  function renderMessage(message, options) {
    const user = getUser(message.user);
    const labels = (message.saved ? '<div class="msg-label">' + ico('bookmarkFilled') + 'Saved for later</div>' : '')
      + (message.pinned ? '<div class="msg-label">' + ico('pin') + 'Pinned</div>' : '');
    const isGrouped = options.isGrouped && !labels;
    const fontClass = message.isPlainFont ? '' : ' ep-render';
    const profile = ' type="button" data-action="profile" data-user-id="' + esc(message.user) + '"';
    const attributes = [
      ['data-msg-id', message.id],
      ['data-grouped', isGrouped],
      ['data-pinned', message.pinned],
      ['data-saved', message.saved],
      ['data-new', options.isNew],
      ['data-is-reply', options.isReply],
      ['data-source', message.source]
    ].filter((pair) => pair[1]).map((pair) => ' ' + pair[0] + '="' + esc(pair[1]) + '"').join('');
    return '<article class="msg"' + attributes + '><div class="msg-gutter">'
      + (isGrouped
        ? '<time class="gutter-time">' + esc(String(message.time).replace(/\s*[AP]M/i, '')) + '</time>'
        : '<button class="avatar avatar-36"' + profile + ' aria-label="' + esc(user.name) + '">' + renderPhoto(user) + '</button>')
      + '</div><div class="msg-body">' + labels
      + (isGrouped ? '' : '<div class="msg-meta"><button class="msg-sender"' + profile + '>' + esc(user.name) + '</button>'
        + (user.isBot ? '<span class="tag-app">APP</span>' : '')
        + (user.orgBadge ? '<span class="ac-org">' + esc(user.orgBadge) + '</span>' : '')
        + (user.statusEmoji ? '<span class="msg-status" title="' + esc(user.statusText) + '">' + esc(user.statusEmoji) + '</span>' : '')
        + '<time class="msg-time">' + esc(message.time) + '</time></div>')
      + (message.quote ? '<blockquote class="msg-quote' + fontClass + '">' + formatText(message.quote) + '</blockquote>' : '')
      + (message.text ? '<div class="msg-text' + fontClass + '">' + formatText(message.text) + '</div>' : '')
      + message.files.map((file) => renderFileCard(file, message.user)).join('')
      + (message.unfurl ? renderUnfurl(message.unfurl) : '')
      + (message.giphyCard ? renderGiphy(message.giphyCard) : '')
      + renderReactions(message, options.popEmoji)
      + (options.isReply ? '' : renderThreadBar(message))
      + '</div>' + renderToolbar(message, options.isReply) + '</article>';
  }

  function isGroupedWith(previous, message) {
    if (!previous || previous.user !== message.user || previous.day !== message.day) return false;
    if (previous.thread && previous.thread.length) return false;
    const before = parseClockMinutes(previous.time);
    const after = parseClockMinutes(message.time);
    return before !== null && after !== null && after - before >= 0 && after - before <= COMPACT_WINDOW_MINUTES;
  }

  const renderDayDivider = (day) => '<div class="day-divider"><button type="button" data-action="day-menu">' + esc(day) + ico('chevronDown') + '</button></div>';

  /* ------------------------------------------------------------------ *
   * Message list
   * ------------------------------------------------------------------ */

  let isPinnedToBottom = true;

  function isMessageMatch(message, query) {
    const needle = query.toLowerCase();
    return [message].concat(message.thread || []).some((item) => (item.text || '').toLowerCase().indexOf(needle) !== -1
      || getUser(item.user).name.toLowerCase().indexOf(needle) !== -1
      || item.files.some((file) => file.name.toLowerCase().indexOf(needle) !== -1));
  }

  function markMatches(root, query) {
    const needle = query.toLowerCase();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) {
      if (walker.currentNode.parentNode.closest('.msg-text, .msg-sender, .file-text')) nodes.push(walker.currentNode);
    }
    nodes.forEach((node) => {
      let rest = node;
      let index = rest.data.toLowerCase().indexOf(needle);
      while (index !== -1) {
        const hit = rest.splitText(index);
        rest = hit.splitText(needle.length);
        const mark = document.createElement('mark');
        hit.parentNode.replaceChild(mark, hit);
        mark.appendChild(hit);
        index = rest.data.toLowerCase().indexOf(needle);
      }
    });
  }

  function renderIntro(channel) {
    const partner = isDirect(channel) ? getUser(getPartnerId(channel)) : null;
    return '<div class="chan-intro">' + (partner ? renderAvatar(partner, 72) : '')
      + '<h2>' + (partner ? '' : '# ') + esc(channel.name) + '</h2><p>' + esc(partner ? COPY.directIntro(partner) : channel.topic) + '</p></div>';
  }

  function renderMessageList(channel) {
    const list = $('message-list');
    const query = state.isSearchOpen ? state.searchQuery.trim() : '';
    const messages = query ? channel.messages.filter((message) => isMessageMatch(message, query)) : channel.messages;
    let html = query ? '' : renderIntro(channel);
    let previous = null;
    messages.forEach((message) => {
      if (!previous || previous.day !== message.day) html += (previous ? '</div>' : '') + '<div class="ac-day">' + renderDayDivider(message.day);
      const isFirstNew = !query && state.newMarker === message.id;
      if (isFirstNew) html += '<div class="new-divider"><span>New</span></div>';
      html += renderMessage(message, { isGrouped: !query && !isFirstNew && isGroupedWith(previous, message) });
      previous = message;
    });
    if (previous) html += '</div>';
    if (query && !messages.length) html = renderEmpty('search', COPY.noSearchTitle, COPY.noSearchBody);
    setHtml(list, html);
    if (query) markMatches(list, query);
    const count = $('chan-inline-search-count');
    if (count) count.textContent = query ? pluralize(messages.length, 'result') : '';
    updateJumpPill();
  }

  function appendMessage(channel, message) {
    if (state.isSearchOpen && state.searchQuery.trim()) {
      renderMessageList(channel);
      return;
    }
    const list = $('message-list');
    const previous = channel.messages[channel.messages.length - 2];
    const shouldFollow = isPinnedToBottom || message.user === getMyId();
    const holder = document.createElement('div');
    const html = renderMessage(message, { isGrouped: isGroupedWith(previous, message), isNew: true });
    const isSameDay = previous && previous.day === message.day;
    setHtml(holder, isSameDay ? html : '<div class="ac-day">' + renderDayDivider(message.day) + html + '</div>');
    (isSameDay ? list.querySelector('.ac-day:last-of-type') : list).appendChild(holder.firstChild);
    if (shouldFollow) scrollToLatest();
    else updateJumpPill(true);
  }

  function refreshMessage(id, popEmoji) {
    const found = findMessage(id);
    document.querySelectorAll('.msg[data-msg-id="' + id + '"]').forEach((node) => {
      if (!found) {
        node.remove();
        return;
      }
      const focused = node.contains(document.activeElement) ? document.activeElement : null;
      const selector = focused && focused.dataset.action
        ? '[data-action="' + focused.dataset.action + '"]' + (focused.dataset.emoji ? '[data-emoji="' + focused.dataset.emoji + '"]' : '')
        : null;
      const holder = document.createElement('div');
      setHtml(holder, renderMessage(found.message, {
        isGrouped: node.dataset.grouped === 'true',
        isReply: node.dataset.isReply === 'true',
        popEmoji: popEmoji
      }));
      const next = holder.firstChild;
      ['active', 'toolbar'].forEach((key) => { if (node.dataset[key]) next.dataset[key] = node.dataset[key]; });
      node.replaceWith(next);
      const refocus = selector && next.querySelector(selector);
      if (refocus) refocus.focus({ preventScroll: true });
    });
    if (isPinnedToBottom) scrollToLatest();
  }

  function scrollToLatest() {
    const list = $('message-list');
    list.scrollTop = list.scrollHeight;
    isPinnedToBottom = true;
    updateJumpPill();
  }

  function updateJumpPill(hasNew) {
    const pill = $('ac-jump');
    if (!pill) return;
    if (hasNew) pill.dataset.hasNew = 'true';
    const isShown = !isPinnedToBottom && pill.dataset.hasNew === 'true' && $('main-pane').dataset.view === 'messages';
    if (isPinnedToBottom) pill.dataset.hasNew = 'false';
    pill.hidden = !isShown;
  }

  function highlightMessage(root, id) {
    const node = root.querySelector('.msg[data-msg-id="' + id + '"]');
    if (!node) return;
    if (root === $('message-list')) isPinnedToBottom = false;
    node.scrollIntoView({ block: 'center' });
    node.dataset.highlight = 'true';
    setTimeout(() => { delete node.dataset.highlight; }, 2400);
  }

  function renderTyping() {
    const fill = (element, target) => {
      if (!element) return;
      const ids = ((target && state.typing[getTypingKey(target)]) || []).filter((id, index, all) => all.indexOf(id) === index);
      const names = ids.map((id) => '<strong>' + esc(getUser(id).name) + '</strong>');
      const text = names.length > 2 ? 'Several people are typing' : names.join(' and ') + (names.length === 2 ? ' are typing' : ' is typing');
      element.innerHTML = names.length ? '<span class="typing-dots"><b></b><b></b><b></b></span><span>' + text + '...</span>' : '';
    };
    fill($('typing-bar'), state.route.view === 'channel' ? { channelId: state.route.channelId } : null);
    fill($('thread-typing-bar'), state.thread ? { channelId: state.thread.channelId, parentId: state.thread.messageId } : null);
  }

  /* ------------------------------------------------------------------ *
   * Thread drawer
   * ------------------------------------------------------------------ */

  function openThread(messageId, highlightId) {
    const found = findMessage(messageId);
    if (!found) return;
    const parent = found.parent || found.message;
    state.thread = { channelId: found.channel.id, messageId: parent.id };
    world.activity.forEach((item) => { if (item.parentId === parent.id) item.unread = false; });
    $('thread-pane').hidden = false;
    renderThread();
    renderRail();
    renderNavBadges();
    renderTyping();
    const scroller = $('thread-messages');
    if (highlightId) highlightMessage(scroller, highlightId);
    else scroller.scrollTop = scroller.scrollHeight;
    if (!isTouch()) $('thread-input').focus();
  }

  function closeThread() {
    state.thread = null;
    $('thread-pane').hidden = true;
  }

  function renderThread() {
    if (!state.thread) return;
    const found = findMessage(state.thread.messageId);
    if (!found) {
      closeThread();
      return;
    }
    const label = getChannelLabel(found.channel);
    $('thread-channel-name').textContent = label;
    $('thread-also-send-name').textContent = label;
    $('thread-also-send').checked = false;
    const replies = found.message.thread || [];
    let previous = null;
    setHtml($('thread-messages'), renderMessage(found.message, { isReply: true })
      + renderReplyDivider(replies.length)
      + replies.map((reply) => {
        const html = renderMessage(reply, { isReply: true, isGrouped: isGroupedWith(previous, reply) });
        previous = reply;
        return html;
      }).join(''));
  }

  const renderReplyDivider = (count) => '<div class="reply-divider"' + (count ? '' : ' hidden') + '><span>' + pluralize(count, 'reply') + '</span></div>';

  function appendThreadReply(message) {
    const scroller = $('thread-messages');
    const replies = findMessage(state.thread.messageId).message.thread;
    const isNearEnd = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 120;
    const divider = scroller.querySelector('.reply-divider');
    divider.hidden = false;
    divider.firstElementChild.textContent = pluralize(replies.length, 'reply');
    const holder = document.createElement('div');
    setHtml(holder, renderMessage(message, { isReply: true, isNew: true, isGrouped: isGroupedWith(replies[replies.length - 2], message) }));
    scroller.appendChild(holder.firstChild);
    if (isNearEnd || message.user === getMyId()) scroller.scrollTop = scroller.scrollHeight;
  }

  /* ------------------------------------------------------------------ *
   * Rail, sidebar, header, tabs
   * ------------------------------------------------------------------ */

  const SECTIONS = [
    { id: 'favorites', label: 'Favorites', icon: 'star' },
    { id: 'channels', label: 'Channels', icon: 'hashBox', add: 'Add channels' },
    { id: 'alerts', label: 'Alerts', icon: 'sectionLines' },
    { id: 'dms', label: 'Direct messages', icon: 'dms', add: 'Find coworkers' },
    { id: 'external', label: 'External connections', icon: 'external' },
    { id: 'apps', label: 'Apps', icon: 'apps' }
  ];
  const RAIL_PAGES = ['today', 'dms', 'activity', 'files', 'todos'];

  function setBadge(element, count) {
    if (!element) return;
    element.hidden = !count;
    element.textContent = count > 99 ? '99+' : String(count);
  }

  function renderRail() {
    const current = RAIL_PAGES.indexOf(state.route.view) !== -1 ? state.route.view : 'home';
    document.querySelectorAll('#rail-nav [data-rail]').forEach((button) => {
      if (button.dataset.rail === current) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    const badge = (name) => document.querySelector('[data-rail-badge="' + name + '"]');
    setBadge(badge('dms'), world.channels.reduce((sum, channel) => sum + (channel.kind === 'dm' && !channel.muted ? channel.unread : 0), 0));
    setBadge(badge('activity'), world.activity.filter((item) => item.unread).length);
    setBadge(badge('todos'), world.todos.filter((todo) => !todo.done).length);
    $('rail-sfx-toggle').setAttribute('aria-pressed', String(isSfxOn()));
    const me = getUser(getMyId());
    setHtml($('rail-user-avatar'), renderPhoto(me) + renderPresence(me));
  }

  function renderNavBadges() {
    const threads = world.activity.filter((item) => item.kind === 'thread' && item.unread).length;
    const threadBadge = document.querySelector('[data-nav-badge="threads"]');
    const draftBadge = document.querySelector('[data-nav-badge="drafts"]');
    if (threadBadge) {
      setBadge(threadBadge, threads);
      threadBadge.closest('.nav-row').dataset.unread = String(threads > 0);
    }
    if (draftBadge) {
      setBadge(draftBadge, world.drafts.length);
      draftBadge.parentElement.hidden = !world.drafts.length;
    }
    document.querySelectorAll('#sidebar-nav-list [data-nav]').forEach((row) => {
      if (row.dataset.nav === state.route.view) row.setAttribute('aria-current', 'page');
      else row.removeAttribute('aria-current');
    });
  }

  function renderChannelRow(channel) {
    const user = isDirect(channel) ? getUser(getPartnerId(channel)) : null;
    const isCurrent = state.route.view === 'channel' && state.route.channelId === channel.id;
    const hasDraft = !isCurrent && world.drafts.some((draft) => draft.channelId === channel.id);
    const isLive = state.huddle && state.huddle.channelId === channel.id;
    return '<button class="chan-row" type="button" data-action="open-channel" data-channel-id="' + esc(channel.id) + '"'
      + (channel.unread ? ' data-unread="true"' : '') + (channel.muted ? ' data-muted="true"' : '') + (hasDraft ? ' data-draft="true"' : '')
      + (isCurrent ? ' aria-current="page"' : '') + '>'
      + '<span class="chan-glyph' + (user ? ' avatar-20' : '') + '">' + (user ? renderPhoto(user) + renderPresence(user) : renderChannelGlyph(channel)) + '</span>'
      + '<span class="chan-name">' + esc(channel.name || user.name) + '</span>'
      + (channel.orgBadge ? '<span class="chan-org">' + esc(channel.orgBadge) + '</span>' : '')
      + (user && user.statusEmoji ? '<span class="msg-status" title="' + esc(user.statusText) + '">' + esc(user.statusEmoji) + '</span>' : '')
      + (isLive ? ico('huddles', 'chan-draft') : hasDraft && !channel.unread ? ico('edit', 'chan-draft') : '')
      + (channel.unread && !channel.muted ? '<span class="badge">' + esc(channel.unreadLabel || channel.unread) + '</span>' : '')
      + '</button>';
  }

  function renderSidebar() {
    const html = SECTIONS.map((section) => {
      const channels = world.channels.filter((channel) => !channel.isHidden && (channel.section || 'channels') === section.id);
      if (!channels.length) return '';
      const isCollapsed = !!state.collapsed[section.id];
      return '<section class="side-section" data-section="' + section.id + '" data-collapsed="' + isCollapsed + '">'
        + '<button class="section-head" type="button" data-action="toggle-section" aria-expanded="' + !isCollapsed + '">'
        + '<span class="section-glyph">' + ico(section.icon) + ico('chevronDown') + '</span><span class="section-name">' + section.label + '</span></button>'
        + '<div class="section-body">' + channels.map(renderChannelRow).join('')
        + (section.add ? '<button class="chan-row chan-add" type="button" data-action="open-page" data-page="directories"><span class="chan-glyph">'
          + ico('plus') + '</span><span class="chan-name">' + section.add + '</span></button>' : '')
        + '</div></section>';
    }).join('');
    setHtml($('sidebar-sections'), html);
    renderNavBadges();
  }

  function renderHeader() {
    const channel = getCurrentChannel();
    if (!channel) return;
    const isDm = isDirect(channel);
    const user = isDm ? getUser(getPartnerId(channel)) : null;
    setHtml($('chan-header-title'), (isDm ? renderAvatar(user, 24, true) : renderChannelGlyph(channel))
      + '<span>' + esc(channel.name || user.name) + '</span>' + (channel.isVip || (user && user.isVip) ? '<span class="tag-vip">VIP</span>' : ''));
    $('chan-header-topic').textContent = isDm ? user.statusText || user.title || user.role || '' : channel.topic || '';
    const meta = $('chan-header-meta');
    meta.hidden = isDm;
    if (!isDm) setHtml(meta, renderFacepile(getPeople(channel).slice(0, 3)) + '<span>' + esc(channel.members || getPeople(channel).length + 1) + '</span>');
    $('chan-star-btn').setAttribute('aria-pressed', String(channel.section === 'favorites'));
    $('chan-huddle-btn').setAttribute('aria-pressed', String(!!state.huddle && state.huddle.channelId === channel.id));
  }

  function renderTabs() {
    const channel = getCurrentChannel();
    if (!channel) return;
    setHtml($('chan-tabs'), channel.tabs.map((tab) => {
      const kind = getTabKind(tab);
      const glyph = icon(tab.icon) ? tab.icon : kind === 'note' ? 'canvas' : kind;
      return '<button class="chan-tab" type="button" role="tab" data-action="open-tab" data-tab="' + esc(tab.id) + '" aria-selected="'
        + (tab.id === state.route.tabId) + '">' + ico(glyph) + '<span>' + esc(tab.label) + '</span></button>';
    }).join('') + '<button class="chan-tab-add" type="button" data-action="add-note" aria-label="Add a note" title="Add a note">' + ico('plus') + '</button>');
    const selected = $('chan-tabs').querySelector('[aria-selected="true"]');
    if (selected && selected.scrollIntoView) selected.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  /* ------------------------------------------------------------------ *
   * Channel tabs and pages
   * ------------------------------------------------------------------ */

  const renderEmpty = (name, title, body) => '<div class="empty-state">' + ico(name) + '<h2>' + esc(title) + '</h2><p>' + esc(body) + '</p></div>';

  /** row: { lead, title, preview, isPlain, time, isUnread, attributes, aside } where lead, attributes and aside are markup */
  function renderRow(row) {
    const main = '<button class="view-row" type="button"' + (row.isUnread ? ' data-unread="true"' : '') + ' ' + row.attributes + '>' + (row.lead || '')
      + '<span class="view-main"><span class="view-title">' + esc(row.title) + '</span>'
      + (row.preview ? '<span class="view-preview' + (row.isPlain ? '' : ' ep-render') + '">' + (row.isPlain ? esc(row.preview) : formatPreview(row.preview)) + '</span>' : '') + '</span>'
      + (row.time ? '<time class="view-time">' + esc(row.time) + '</time>' : '') + '</button>';
    return row.aside ? '<div class="ac-row">' + main + row.aside + '</div>' : main;
  }

  const renderRowList = (rows) => '<div class="view-list">' + rows.map(renderRow).join('') + '</div>';
  const renderHeading = (text) => '<h2 class="ac-heading">' + esc(text) + '</h2>';
  const renderChannelLead = (channel) => (isDirect(channel) ? renderAvatar(getUser(getPartnerId(channel)), 36, true)
    : '<span class="avatar avatar-36 ac-channel-lead">' + renderChannelGlyph(channel) + '</span>');
  const jumpTo = (messageId) => 'data-action="jump" data-target-id="' + esc(messageId) + '"';
  const iconButton = (action, name, label, extra) => '<button class="head-btn" type="button" data-action="' + action + '" aria-label="' + esc(label)
    + '" title="' + esc(label) + '" ' + (extra || '') + '>' + ico(name) + '</button>';

  function renderFileRows(entries) {
    return renderRowList(entries.map((entry) => {
      const isLocked = isPlaceholderHref(entry.file.href);
      return {
        lead: renderFileIcon(entry.file),
        title: entry.file.name,
        preview: [entry.file.kindLabel, entry.file.size, 'Shared by ' + getUser(entry.message.user).name + ' in ' + getChannelLabel(entry.channel)].filter(Boolean).join(' \u00B7 '),
        isPlain: true,
        time: entry.message.time,
        attributes: jumpTo(entry.message.id),
        aside: isLocked ? iconButton('locked-file', 'lock', 'Open file', 'data-owner-id="' + esc(entry.message.user) + '"')
          : '<a class="head-btn" href="' + esc(entry.file.href) + '"' + (entry.file.download ? ' download="' + esc(entry.file.name) + '"' : ' target="_blank" rel="noopener"')
            + ' aria-label="Download ' + esc(entry.file.name) + '">' + ico('download') + '</a>'
      };
    }));
  }

  function renderTab(channel, tab) {
    const kind = getTabKind(tab);
    if (kind === 'canvas') return '<div class="canvas-doc">' + (tab.contentHtml || '') + '</div>';
    if (kind === 'note') {
      return '<div class="canvas-doc ac-note"><h1 contenteditable="true" data-note="title" data-placeholder="Untitled" spellcheck="false">' + esc(tab.label === COPY.untitled ? '' : tab.label)
        + '</h1><div class="ep-render" contenteditable="true" data-note="body" data-placeholder="' + esc(COPY.notePlaceholder) + '" spellcheck="false">'
        + esc(tab.body || '').replace(/\n/g, '<br>') + '</div></div>';
    }
    if (kind === 'pin') {
      const pins = listMessages().filter((entry) => entry.channel === channel && entry.message.pinned);
      if (!pins.length) return renderEmpty('pin', COPY.noPinsTitle, COPY.noPinsBody);
      return '<div class="ac-cards">' + pins.map((entry) => '<div class="ac-card">' + renderMessage(entry.message, { isReply: !!entry.parent })
        + '<button class="ac-card-link" type="button" ' + jumpTo(entry.message.id) + '>View in conversation</button></div>').join('') + '</div>';
    }
    const files = listFiles(channel.id);
    const links = listMessages().filter((entry) => entry.channel === channel && entry.message.unfurl);
    if (!files.length && !links.length) return renderEmpty('files', COPY.noFilesTitle, COPY.noFilesBody);
    return (files.length ? renderHeading('Files') + renderFileRows(files) : '')
      + (links.length ? renderHeading('Links') + renderRowList(links.map((entry) => ({
        lead: '<span class="avatar avatar-36 ac-channel-lead">' + ico('link') + '</span>',
        title: entry.message.unfurl.title,
        preview: entry.message.unfurl.url,
        isPlain: true,
        time: entry.message.time,
        attributes: jumpTo(entry.message.id)
      }))) : '');
  }

  const ACTIVITY_LABELS = {
    mention: (actor, place) => actor + ' mentioned you in ' + place,
    reaction: (actor, place, item) => actor + ' reacted ' + (item.emoji || '') + ' in ' + place,
    thread: (actor, place) => actor + ' replied to a thread in ' + place,
    dm: (actor) => actor + ' sent you a message'
  };

  function renderActivityRows(items) {
    return renderRowList(items.map((item) => {
      const channel = getChannel(item.channelId);
      const place = channel && channel.kind === 'dm' ? 'your direct message' : channel ? getChannelLabel(channel) : 'Slack';
      return {
        lead: renderAvatar(getUser(item.actorId), 36),
        title: (ACTIVITY_LABELS[item.kind] || ACTIVITY_LABELS.mention)(getUser(item.actorId).name, place, item),
        preview: item.preview,
        time: item.time,
        isUnread: item.unread,
        attributes: 'data-action="open-activity" data-activity-id="' + esc(item.id) + '"'
      };
    }));
  }

  function renderPageTabs(options, selected) {
    return '<div class="view-tabs" role="tablist">' + options.map((option) => '<button type="button" role="tab" data-action="page-tab" data-value="' + option[0]
      + '" aria-selected="' + (option[0] === selected) + '">' + option[1] + '</button>').join('') + '</div>';
  }

  const PAGES = {
    today: {
      title: 'Today',
      render() {
        const unread = world.channels.filter((channel) => channel.unread && !channel.isHidden);
        const todos = world.todos.filter((todo) => !todo.done).slice(0, 3);
        const mentions = world.activity.filter((item) => item.kind === 'mention' && item.unread).slice(0, 3);
        const date = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
        return '<p class="ac-lede">' + esc(date) + '</p>'
          + (unread.length ? '<div class="ac-heading-row">' + renderHeading('Unread') + '<button class="btn" type="button" data-action="read-all">Mark all as read</button></div>'
            + unread.map((channel) => renderRowList([{
              lead: renderChannelLead(channel),
              title: getChannelLabel(channel) + ' \u00B7 ' + channel.unread + ' new',
              preview: summarizeUnread(channel),
              isUnread: true,
              time: channel.messages.length ? channel.messages[channel.messages.length - 1].time : '',
              attributes: 'data-action="open-channel" data-channel-id="' + esc(channel.id) + '"'
            }])).join('') : renderEmpty('check', COPY.caughtUpTitle, COPY.caughtUpBody))
          + (mentions.length ? renderHeading('Mentions') + renderActivityRows(mentions) : '')
          + (todos.length ? renderHeading('To-dos') + renderTodoRows(todos) : '');
      }
    },
    dms: {
      title: 'Direct messages',
      render() {
        const channels = world.channels.filter((channel) => isDirect(channel) && !channel.isHidden);
        return renderRowList(channels.map((channel) => {
          const last = channel.messages[channel.messages.length - 1];
          return {
            lead: renderAvatar(getUser(getPartnerId(channel)), 36, true),
            title: getChannelLabel(channel),
            preview: last ? (last.user === getMyId() ? 'You: ' : '') + (last.text || (last.files[0] || {}).name || '') : '',
            time: last && last.time,
            isUnread: channel.unread > 0,
            attributes: 'data-action="open-channel" data-channel-id="' + esc(channel.id) + '"'
          };
        }));
      }
    },
    activity: {
      title: 'Activity',
      render() {
        const filter = state.activityFilter;
        const items = world.activity.filter((item) => filter === 'all' || item.kind === filter);
        return renderPageTabs([['all', 'All'], ['mention', 'Mentions'], ['thread', 'Threads'], ['reaction', 'Reactions'], ['dm', 'DMs']], filter)
          + (items.length ? renderActivityRows(items) : renderEmpty('activity', COPY.noActivityTitle, COPY.noActivityBody));
      },
      onTab(value) { state.activityFilter = value; }
    },
    files: {
      title: 'Files',
      render() {
        const files = listFiles();
        return files.length ? renderFileRows(files) : renderEmpty('files', COPY.noFilesTitle, COPY.noFilesBody);
      }
    },
    todos: {
      title: 'To-dos',
      render() {
        const open = world.todos.filter((todo) => !todo.done);
        const done = world.todos.filter((todo) => todo.done);
        return '<form class="ac-field" data-form="todo">' + ico('plus') + '<input type="text" name="todo" placeholder="' + esc(COPY.todoPlaceholder) + '" aria-label="Add a to-do" autocomplete="off" enterkeyhint="done"></form>'
          + (open.length ? renderTodoRows(open) : renderEmpty('todos', COPY.noTodosTitle, COPY.noTodosBody))
          + (done.length ? renderHeading('Done') + renderTodoRows(done) : '');
      }
    },
    threads: {
      title: 'Threads',
      render() {
        const entries = listMessages().filter((entry) => !entry.parent && entry.message.thread && entry.message.thread.length);
        const involvesMe = (entry) => [entry.message].concat(entry.message.thread).some((message) => message.user === getMyId());
        entries.sort((a, b) => Number(involvesMe(b)) - Number(involvesMe(a)));
        if (!entries.length) return renderEmpty('threads', COPY.noThreadsTitle, COPY.noThreadsBody);
        return '<div class="ac-cards">' + entries.map((entry) => '<div class="ac-card"><button class="ac-card-head" type="button" ' + jumpTo(entry.message.id) + '>'
          + esc(getChannelLabel(entry.channel)) + '</button>' + renderMessage(entry.message, {})
          + entry.message.thread.slice(-2).map((reply) => renderMessage(reply, { isReply: true })).join('') + '</div>').join('') + '</div>';
      }
    },
    huddles: {
      title: 'Huddles',
      render() {
        const channels = world.channels.filter((channel) => !channel.isHidden && channel.kind !== 'app');
        return (state.huddle ? '<p class="ac-lede">' + esc('You are in a huddle in ' + getChannelLabel(getChannel(state.huddle.channelId)) + '.') + '</p>' : '')
          + renderHeading('Start a huddle') + renderRowList(channels.map((channel) => ({
            lead: renderChannelLead(channel),
            title: getChannelLabel(channel),
            preview: isDirect(channel) ? getUser(getPartnerId(channel)).title : pluralize(channel.members || 0, 'member'),
            isPlain: true,
            attributes: 'data-action="start-huddle" data-channel-id="' + esc(channel.id) + '"'
          })));
      }
    },
    recap: {
      title: 'Recap',
      render() {
        const weigh = (message) => message.reactions.reduce((sum, reaction) => sum + reaction.count, 0) + (message.thread || []).length * 2;
        const highlights = world.channels.filter((channel) => !channel.isHidden && !isDirect(channel) && channel.messages.length).map((channel) => ({
          channel: channel,
          message: channel.messages.slice().sort((a, b) => weigh(b) - weigh(a))[0]
        }));
        return '<p class="ac-lede">' + esc(COPY.recapLede) + '</p><div class="ac-cards">' + highlights.map((item) => '<div class="ac-card"><button class="ac-card-head" type="button" '
          + jumpTo(item.message.id) + '>' + esc(getChannelLabel(item.channel)) + '</button>' + renderMessage(item.message, {}) + '</div>').join('') + '</div>';
      }
    },
    drafts: {
      title: 'Drafts & sent',
      render() {
        const tab = state.draftsTab || 'drafts';
        const tabs = renderPageTabs([['drafts', 'Drafts'], ['sent', 'Sent']], tab);
        if (tab === 'sent') {
          const sent = listMessages().filter((entry) => entry.message.user === getMyId()).reverse();
          return tabs + renderRowList(sent.map((entry) => ({
            lead: renderChannelLead(entry.channel),
            title: getChannelLabel(entry.channel),
            preview: entry.message.text || (entry.message.files[0] || {}).name,
            time: entry.message.time,
            attributes: jumpTo(entry.message.id)
          })));
        }
        if (!world.drafts.length) return tabs + renderEmpty('drafts', COPY.noDraftsTitle, COPY.noDraftsBody);
        return tabs + renderRowList(world.drafts.filter((draft) => getChannel(draft.channelId)).map((draft) => ({
          lead: renderChannelLead(getChannel(draft.channelId)),
          title: getChannelLabel(getChannel(draft.channelId)),
          preview: draft.text,
          time: draft.updatedAt,
          attributes: 'data-action="open-draft" data-draft-id="' + esc(draft.id) + '"',
          aside: iconButton('delete-draft', 'trash', 'Delete draft', 'data-draft-id="' + esc(draft.id) + '"')
        })));
      },
      onTab(value) { state.draftsTab = value; }
    },
    saved: {
      title: 'Saved',
      render() {
        const saved = listMessages().filter((entry) => entry.message.saved);
        if (!saved.length) return renderEmpty('saved', COPY.noSavedTitle, COPY.noSavedBody);
        return renderRowList(saved.map((entry) => ({
          lead: renderAvatar(getUser(entry.message.user), 36),
          title: getUser(entry.message.user).name + ' in ' + getChannelLabel(entry.channel),
          preview: entry.message.text || (entry.message.files[0] || {}).name,
          time: entry.message.time,
          attributes: jumpTo(entry.message.id),
          aside: iconButton('unsave', 'check', 'Mark as done', 'data-target-id="' + esc(entry.message.id) + '"')
        })));
      }
    },
    directories: {
      title: 'Directories',
      render() {
        const tab = state.directoryTab || 'people';
        return renderPageTabs([['people', 'People'], ['channels', 'Channels']], tab)
          + '<div class="ac-field">' + ico('search') + '<input id="ac-directory-search" type="text" placeholder="Search ' + tab + '" aria-label="Search ' + tab
          + '" value="' + esc(state.directoryQuery) + '" autocomplete="off" spellcheck="false"></div><div id="ac-directory-results">' + renderDirectory() + '</div>';
      },
      onTab(value) { state.directoryTab = value; state.directoryQuery = ''; }
    },
    shortcuts: {
      title: 'Keyboard shortcuts',
      render() {
        return '<div class="view-list">' + SHORTCUTS.map((item) => '<div class="view-row ac-static"><span class="view-main"><span class="view-title">' + esc(item[1])
          + '</span></span><kbd class="ac-kbd">' + esc(item[0]) + '</kbd></div>').join('') + '</div>';
      }
    }
  };

  const SHORTCUTS = [
    [modKey + 'K', 'Jump to a conversation'],
    [modKey + 'F', 'Search in this conversation'],
    [modKey + '[', 'Go back'],
    [modKey + ']', 'Go forward'],
    ['Alt+\u2191 / Alt+\u2193', 'Previous or next conversation'],
    [modKey + 'B / I / U', 'Bold, italic, underline'],
    [modKey + 'Shift+X', 'Strikethrough'],
    [modKey + 'Shift+C', 'Code'],
    ['Shift+Enter', 'New line'],
    ['/', 'Run a command'],
    ['@', 'Mention a coworker'],
    ['Esc', 'Close what is open']
  ];

  function summarizeUnread(channel) {
    return channel.messages.slice(-Math.min(2, channel.unread)).map((message) => getFirstName(getUser(message.user)) + ': '
      + (message.text || (message.files[0] || {}).name || '')).join('  ');
  }

  function renderTodoRows(todos) {
    return '<div class="view-list">' + todos.map((todo) => {
      const channel = getChannel(todo.channelId);
      return '<div class="ac-row"><label class="view-row"><input type="checkbox" data-todo-id="' + esc(todo.id) + '"' + (todo.done ? ' checked' : '') + '>'
        + '<span class="view-main"><span class="view-title' + (todo.done ? ' ac-done' : '') + '">' + esc(todo.text) + '</span><span class="view-preview">'
        + esc([todo.due, channel && getChannelLabel(channel)].filter(Boolean).join(' \u00B7 ')) + '</span></span></label>'
        + iconButton('delete-todo', 'trash', 'Delete to-do', 'data-todo-id="' + esc(todo.id) + '"') + '</div>';
    }).join('') + '</div>';
  }

  function renderDirectory() {
    const query = state.directoryQuery.trim().toLowerCase();
    const matches = (values) => !query || values.some((value) => String(value || '').toLowerCase().indexOf(query) !== -1);
    if ((state.directoryTab || 'people') === 'channels') {
      const channels = world.channels.filter((channel) => !channel.isHidden && !isDirect(channel) && matches([channel.name, channel.topic]));
      return channels.length ? renderRowList(channels.map((channel) => ({
        lead: renderChannelLead(channel),
        title: '#' + channel.name,
        preview: pluralize(channel.members || 0, 'member') + ' \u00B7 ' + (channel.topic || ''),
        isPlain: true,
        attributes: 'data-action="open-channel" data-channel-id="' + esc(channel.id) + '"'
      }))) : renderEmpty('search', COPY.noSearchTitle, COPY.noSearchBody);
    }
    const people = Object.keys(world.users).map(getUser).filter((user) => !user.isBot && matches([user.name, user.title, user.role]));
    return people.length ? renderRowList(people.map((user) => ({
      lead: renderAvatar(user, 36, true),
      title: user.name,
      preview: user.title || user.role,
      isPlain: true,
      attributes: 'data-action="profile" data-user-id="' + esc(user.id) + '"'
    }))) : renderEmpty('search', COPY.noSearchTitle, COPY.noSearchBody);
  }

  function renderMain() {
    const main = $('main-pane');
    const pane = $('view-pane');
    const channel = getCurrentChannel();
    const tab = channel && (channel.tabs.find((item) => item.id === state.route.tabId) || channel.tabs[0]);
    if (tab) state.route.tabId = tab.id;
    const isMessages = !!tab && getTabKind(tab) === 'messages';
    main.dataset.view = isMessages ? 'messages' : tab ? 'tab' : 'page';
    if (channel) {
      renderHeader();
      renderTabs();
    }
    if (isMessages) {
      renderMessageList(channel);
      $('composer-input').placeholder = 'Message ' + getChannelLabel(channel);
      setHtml(pane, '');
    } else if (tab) {
      setHtml(pane, renderTab(channel, tab));
      if (channel.id === 'app-emojipasta') addLevelButtons(pane);
      syncLevelButtons();
    } else {
      const page = PAGES[state.route.view];
      setHtml(pane, '<div class="view-head"><button class="head-btn mobile-only" type="button" data-action="open-drawer" data-open-drawer aria-label="Open sidebar">'
        + ico('menu') + '</button><h1>' + esc(page.title) + '</h1></div>' + page.render());
    }
    updateJumpPill();
    renderTyping();
    document.title = (tab ? getChannelLabel(channel) : PAGES[state.route.view].title) + ' - ' + world.workspace.name + ' - Slack';
  }

  /** Makes the Emojipasta App Home live: real level buttons, and commands that run on click. */
  function addLevelButtons(pane) {
    const heading = pane.querySelector('.canvas-doc h2');
    if (heading) {
      heading.insertAdjacentHTML('afterend', '<div class="ac-levels" role="group" aria-label="Emoji level">' + ['off', 'mild', 'medium', 'spicy'].map((level) => '<button class="btn" type="button" data-vibe="'
        + level + '">' + level.charAt(0).toUpperCase() + level.slice(1) + '</button>').join('') + '</div>');
    }
    pane.querySelectorAll('.canvas-doc code').forEach((code) => {
      if (!/^\/[a-z]+$/.test(code.textContent)) return;
      code.dataset.action = 'run-command';
      code.dataset.command = code.textContent;
    });
  }

  function renderAll() {
    renderRail();
    renderSidebar();
    renderMain();
    renderThread();
    renderHuddle();
    syncLevelButtons();
    syncHistoryButtons();
  }

  /* ------------------------------------------------------------------ *
   * Navigation
   * ------------------------------------------------------------------ */

  const mobileQuery = window.matchMedia('(max-width: 820px)');
  const isTouch = () => window.matchMedia('(hover: none)').matches || mobileQuery.matches;

  function setDrawer(isOpen) {
    $('slack-app').dataset.mobileDrawer = isOpen ? 'open' : 'closed';
    if (isOpen && document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  const isDrawerOpen = () => mobileQuery.matches && $('slack-app').dataset.mobileDrawer === 'open';

  function navigate(route, options) {
    const settings = Object.assign({ push: true, keepDrawer: false }, options);
    const isSamePlace = route.view === state.route.view && route.channelId === state.route.channelId;
    if (!isSamePlace) {
      keepDraft();
      state.isSearchOpen = false;
      state.searchQuery = '';
      $('chan-inline-search').hidden = true;
      if (state.thread && route.channelId !== state.thread.channelId) closeThread();
    }
    if (isSamePlace) {
      if (route.tabId) state.route.tabId = route.tabId;
    } else if (settings.push) {
      state.history = state.history.slice(0, state.historyIndex + 1).concat(route).slice(-60);
      state.historyIndex = state.history.length - 1;
      state.route = route;
    } else {
      state.route = route;
    }
    closePopovers();
    closeSwitcher();
    const channel = getCurrentChannel();
    if (channel) {
      state.lastChannelId = channel.id;
      if (channel.unread) {
        state.newMarker = (channel.messages[Math.max(0, channel.messages.length - channel.unread)] || {}).id || null;
        markRead(channel);
      } else if (!isSamePlace) {
        state.newMarker = null;
      }
    }
    renderRail();
    renderSidebar();
    renderMain();
    syncHistoryButtons();
    if (!isSamePlace) {
      if (channel) restoreDraft();
      if (!channel) $('view-pane').scrollTop = 0;
    }
    if ($('main-pane').dataset.view === 'messages') {
      scrollToLatest();
      if (!isTouch()) $('composer-input').focus({ preventScroll: true });
    }
    if (!settings.keepDrawer) setDrawer(false);
  }

  function markRead(channel) {
    channel.unread = 0;
    delete channel.unreadLabel;
    world.activity.forEach((item) => { if (item.kind === 'dm' && item.channelId === channel.id) item.unread = false; });
  }

  function openChannel(channelId, options) {
    const channel = getChannel(channelId);
    if (!channel) return;
    const settings = options || {};
    navigate({ view: 'channel', channelId: channelId, tabId: settings.tabId || channel.tabs[0].id }, settings);
  }

  function openPage(view, options) {
    if (PAGES[view]) navigate({ view: view, channelId: null, tabId: null }, options);
  }

  function stepHistory(offset) {
    const route = state.history[state.historyIndex + offset];
    if (!route) return;
    state.historyIndex += offset;
    navigate(route, { push: false });
  }

  function syncHistoryButtons() {
    $('btn-back').disabled = state.historyIndex <= 0;
    $('btn-fwd').disabled = state.historyIndex >= state.history.length - 1;
  }

  function jumpToMessage(id) {
    const found = findMessage(id);
    if (!found) return;
    openChannel(found.channel.id, { tabId: 'messages' });
    highlightMessage($('message-list'), found.parent ? found.parent.id : id);
    if (found.parent) openThread(found.parent.id, id);
  }

  function stepChannel(offset) {
    const rows = Array.from(document.querySelectorAll('#sidebar-sections .chan-row[data-channel-id]'));
    if (!rows.length) return;
    const index = rows.findIndex((row) => row.getAttribute('aria-current') === 'page');
    openChannel(rows[(index + offset + rows.length) % rows.length].dataset.channelId);
  }

  function unlockChannel(id) {
    const channel = getChannel(id);
    if (!channel || !channel.isHidden) return false;
    channel.isHidden = false;
    channel.unread = Math.max(1, channel.unread);
    state.collapsed[channel.section] = false;
    renderSidebar();
    return true;
  }

  function toggleSearch(isOpen) {
    if (state.route.view !== 'channel') return;
    if (isOpen && state.route.tabId !== 'messages') navigate(Object.assign({}, state.route, { tabId: 'messages' }));
    state.isSearchOpen = isOpen;
    $('chan-inline-search').hidden = !isOpen;
    const input = $('chan-inline-search-input');
    if (isOpen) {
      input.focus();
      input.select();
      return;
    }
    input.value = '';
    state.searchQuery = '';
    renderMessageList(getCurrentChannel());
    scrollToLatest();
  }

  /* ------------------------------------------------------------------ *
   * Drafts
   * ------------------------------------------------------------------ */

  function keepDraft() {
    const channelId = state.route.channelId;
    if (!channelId) return;
    const text = $('composer-input').value.trim();
    const existing = world.drafts.find((draft) => draft.id === state.draftId);
    if (!text) {
      if (existing) world.drafts = world.drafts.filter((draft) => draft !== existing);
    } else if (existing) {
      if (existing.text !== text) Object.assign(existing, { text: text, updatedAt: formatClock(new Date()) });
    } else {
      world.drafts.unshift({ id: createId('draft'), channelId: channelId, text: text, updatedAt: formatClock(new Date()) });
    }
    state.draftId = null;
  }

  function restoreDraft(draftId) {
    const draft = world.drafts.find((item) => (draftId ? item.id === draftId : item.channelId === state.route.channelId));
    state.draftId = draft ? draft.id : null;
    setComposerText($('composer-input'), draft ? draft.text : '');
  }

  function dropDraft(id) {
    world.drafts = world.drafts.filter((draft) => draft.id !== id);
    if (state.draftId === id) state.draftId = null;
    renderSidebar();
  }

  /* ------------------------------------------------------------------ *
   * Emoji level, status, sound, toasts
   * ------------------------------------------------------------------ */

  function setLevel(level) {
    if (LEVELS.indexOf(level) === -1) return;
    const list = $('message-list');
    state.level = level;
    $('slack-app').dataset.level = level;
    syncLevelButtons();
    if (isPinnedToBottom && list) scrollToLatest();
  }

  function syncLevelButtons() {
    document.querySelectorAll('[data-vibe]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.vibe === state.level));
    });
  }

  function setStatus(emoji, text) {
    const me = getUser(getMyId());
    me.statusEmoji = emoji || '';
    me.statusText = text || '';
    renderRail();
    renderSidebar();
    document.querySelectorAll('.msg').forEach((node) => {
      const found = findMessage(node.dataset.msgId);
      if (found && found.message.user === me.id) refreshMessage(node.dataset.msgId);
    });
  }

  function toggleSfx() {
    const sfx = eggs().sfx;
    if (!sfx || typeof sfx.setEnabled !== 'function') return;
    const isOn = !isSfxOn();
    attempt('sfx', () => sfx.setEnabled(isOn));
    renderRail();
    if (isOn) playSfx('pop');
  }

  function showToast(text) {
    const stack = $('toast-container');
    while (stack.children.length > 2) stack.firstElementChild.remove();
    const toast = document.createElement('div');
    toast.className = 'toast';
    setHtml(toast, ico('check') + '<span>' + esc(text) + '</span>');
    stack.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (error) {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.cssText = 'position:fixed;opacity:0;font-size:16px';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    showToast(COPY.copied);
  }

  function clearChannel(channelId) {
    const channel = getChannel(channelId);
    channel.messages = [];
    state.newMarker = null;
    if (state.thread && state.thread.channelId === channelId) closeThread();
    if (isViewing({ channelId: channelId })) renderMessageList(channel);
    renderHeader();
  }

  function resetWorkspace(toast) {
    epoch += 1;
    stopHuddle(true);
    closePopovers();
    closeSwitcher();
    setDrawer(false);
    world = buildWorld();
    state = buildState();
    $('thread-pane').hidden = true;
    $('chan-inline-search').hidden = true;
    $('chan-inline-search-input').value = '';
    setComposerText($('composer-input'), '');
    setComposerText($('thread-input'), '');
    setLevel(state.level);
    renderAll();
    scrollToLatest();
    showToast(toast || COPY.reset);
  }

  /* ------------------------------------------------------------------ *
   * Popovers: placement, menu, emoji picker, profile
   * ------------------------------------------------------------------ */

  const POPOVERS = ['context-menu', 'emoji-picker-popover', 'profile-popover'];
  let popoverAnchor = null;
  let menuItems = [];
  let onEmojiPick = null;

  function showPopover(id, anchor) {
    closePopovers();
    const element = $(id);
    element.hidden = false;
    popoverAnchor = anchor;
    const message = anchor && anchor.closest && anchor.closest('.msg');
    if (message) message.dataset.active = 'true';
    if (mobileQuery.matches) return;
    const box = anchor && anchor.isConnected ? anchor.getBoundingClientRect() : { left: innerWidth / 2, right: innerWidth / 2, top: innerHeight / 2, bottom: innerHeight / 2 };
    const width = element.offsetWidth;
    const height = element.offsetHeight;
    const gap = 6;
    let left = box.left;
    let top = box.bottom + gap;
    if (id === 'profile-popover' || (anchor && anchor.closest && anchor.closest('#rail'))) {
      left = box.right + gap;
      top = box.top;
    }
    if (left + width > innerWidth - 8) left = Math.max(8, box.right - width);
    if (top + height > innerHeight - 8) top = box.top - height - gap;
    element.style.left = Math.max(8, Math.min(left, innerWidth - width - 8)) + 'px';
    element.style.top = Math.max(8, Math.min(top, innerHeight - height - 8)) + 'px';
  }

  function closePopovers() {
    let wasOpen = false;
    POPOVERS.forEach((id) => {
      const element = $(id);
      if (!element || element.hidden) return;
      element.hidden = true;
      wasOpen = true;
    });
    document.querySelectorAll('.msg[data-active]').forEach((node) => { delete node.dataset.active; });
    popoverAnchor = null;
    onEmojiPick = null;
    return wasOpen;
  }

  /** items: { label, icon, lead, kbd, tone, run } or null for a rule */
  function openMenu(anchor, items) {
    menuItems = items;
    setHtml($('context-menu'), items.map((item, index) => (item
      ? '<button class="menu-item" type="button" role="menuitem" data-action="menu-item" data-index="' + index + '"' + (item.tone ? ' data-tone="' + item.tone + '"' : '') + '>'
        + (item.lead || (item.icon ? ico(item.icon) : '')) + '<span>' + esc(item.label) + '</span>' + (item.kbd ? '<kbd>' + esc(item.kbd) + '</kbd>' : '') + '</button>'
      : '<hr>')).join(''));
    showPopover('context-menu', anchor);
    const first = $('context-menu').querySelector('.menu-item');
    if (first) first.focus({ preventScroll: true });
  }

  function moveMenuFocus(offset) {
    const items = Array.from($('context-menu').querySelectorAll('.menu-item'));
    const index = items.indexOf(document.activeElement);
    items[(index + offset + items.length) % items.length].focus();
  }

  const EMOJI_GROUPS = [
    ['people', 'Smileys & people', '\uD83D\uDE00 grinning,\uD83D\uDE02 joy laugh lol,\uD83E\uDD23 rofl laugh,\uD83D\uDE05 sweat_smile,\uD83D\uDE0A blush,\uD83D\uDE09 wink,\uD83D\uDE0D heart_eyes love,\uD83E\uDD70 smiling_hearts love,\uD83D\uDE0E sunglasses cool,\uD83E\uDD29 star_struck,\uD83E\uDD14 thinking,\uD83E\uDEE1 salute sir,\uD83E\uDEE0 melting,\uD83D\uDE10 neutral_face,\uD83D\uDE44 eye_roll,\uD83D\uDE2C grimacing,\uD83D\uDE34 sleeping tired,\uD83E\uDD71 yawn,\uD83D\uDE22 cry sad,\uD83D\uDE2D sob cry,\uD83D\uDE24 triumph,\uD83D\uDE21 rage angry,\uD83E\uDD2F exploding_head mind_blown,\uD83D\uDE31 scream,\uD83E\uDD75 hot_face,\uD83E\uDD76 cold_face,\uD83E\uDD21 clown,\uD83D\uDC80 skull dead,\uD83D\uDC7B ghost,\uD83E\uDD16 robot bot,\uD83D\uDCA9 poop'],
    ['hands', 'Hands & hearts', '\uD83D\uDC4D thumbsup +1 yes,\uD83D\uDC4E thumbsdown -1 no,\uD83D\uDC4F clap,\uD83D\uDE4C raised_hands hooray,\uD83D\uDE4F pray thanks please,\uD83E\uDD1D handshake deal,\uD83D\uDCAA muscle strong,\uD83D\uDC4B wave hi,\uD83D\uDC40 eyes looking,\uD83E\uDEF6 heart_hands,\uD83E\uDD1E fingers_crossed,\uD83D\uDC4C ok_hand,\u270C\uFE0F victory,\uD83E\uDEE1 salute,\uD83E\uDD37 shrug,\uD83E\uDD26 facepalm,\u2764\uFE0F heart love,\uD83E\uDDE1 orange_heart,\uD83D\uDC9A green_heart,\uD83D\uDC99 blue_heart,\uD83D\uDC9C purple_heart,\uD83D\uDDA4 black_heart,\uD83D\uDC94 broken_heart'],
    ['work', 'Work', '\u2705 white_check_mark done yes,\u274C x no,\u26A0\uFE0F warning,\uD83D\uDEA8 rotating_light alert incident,\uD83D\uDD25 fire lit,\uD83D\uDE80 rocket ship,\uD83D\uDCAF 100,\uD83D\uDCC8 chart_up,\uD83D\uDCC9 chart_down,\uD83D\uDCB0 moneybag budget,\uD83D\uDCB8 money_with_wings spend,\uD83E\uDDFE receipt,\uD83D\uDCC5 calendar,\uD83D\uDCCC pushpin,\uD83D\uDCDD memo,\uD83D\uDCBB laptop,\uD83D\uDC1B bug,\uD83D\uDEE0\uFE0F tools fix,\uD83E\uDDEF fire_extinguisher,\uD83D\uDCDF pager,\uD83D\uDD12 lock,\uD83D\uDD0D mag search,\uD83D\uDCA1 bulb idea,\u23F0 alarm_clock,\u2728 sparkles,\uD83C\uDFAF dart target'],
    ['fun', 'Food & fun', '\u2615 coffee espresso,\uD83E\uDED8 beans,\uD83C\uDF55 pizza,\uD83C\uDF2E taco,\uD83C\uDF69 doughnut,\uD83C\uDF70 cake,\uD83C\uDF7B beers cheers,\uD83C\uDF7F popcorn drama,\uD83C\uDF46 eggplant,\uD83C\uDF51 peach,\uD83C\uDF36\uFE0F hot_pepper spicy,\uD83C\uDF89 tada party,\uD83E\uDD73 partying_face party,\uD83C\uDF8A confetti_ball,\uD83E\uDD9C parrot,\uD83D\uDC36 dog,\uD83D\uDC31 cat,\uD83E\uDD84 unicorn,\uD83D\uDC10 goat,\uD83E\uDDCA ice frozen,\uD83C\uDF08 rainbow,\u2B50 star,\uD83C\uDFC6 trophy win,\uD83C\uDFB2 dice,\uD83C\uDFA4 microphone,\uD83D\uDDFF moyai']
  ].map((group) => ({
    id: group[0],
    label: group[1],
    emoji: group[2].split(',').map((entry) => {
      const words = entry.split(' ');
      return { e: words[0], name: words[1], words: words.slice(1).join(' ') };
    })
  }));

  const EMOJI_NAMES = {};
  EMOJI_GROUPS.forEach((group) => group.emoji.forEach((item) => { EMOJI_NAMES[item.e] = EMOJI_NAMES[item.e] || item.name; }));
  const getEmojiName = (emoji) => EMOJI_NAMES[emoji] || EMOJI_NAMES[emoji + '\uFE0F'] || EMOJI_NAMES[emoji.replace('\uFE0F', '')] || 'emoji';

  function renderEmojiGrid(query) {
    const needle = (query || '').trim().toLowerCase().replace(/:/g, '');
    const section = (id, label, items) => (items.length ? '<div class="emoji-head" data-category="' + id + '">' + esc(label) + '</div><div class="emoji-cells">'
      + items.map((item) => '<button type="button" data-action="pick-emoji" data-emoji="' + esc(item.e) + '" title="' + esc(item.name) + '" aria-label="' + esc(item.name) + '">' + item.e + '</button>').join('') + '</div>' : '');
    const all = [].concat.apply([], EMOJI_GROUPS.map((group) => group.emoji));
    const html = needle
      ? section('search', 'Search results', all.filter((item, index) => item.words.indexOf(needle) !== -1 && all.findIndex((other) => other.e === item.e) === index))
      : section('recent', 'Frequently used', state.recentEmoji.concat(DEFAULT_REACTIONS).filter((emoji, index, list) => list.indexOf(emoji) === index).slice(0, 9)
        .map((emoji) => ({ e: emoji, name: getEmojiName(emoji) }))) + EMOJI_GROUPS.map((group) => section(group.id, group.label, group.emoji)).join('');
    $('emoji-grid').innerHTML = html || renderEmpty('search', COPY.noEmojiTitle, COPY.noSearchBody);
    hydrate($('emoji-grid'));
  }

  function openEmojiPicker(anchor, onPick) {
    $('emoji-search').value = '';
    setHtml($('emoji-tabs'), EMOJI_GROUPS.map((group, index) => '<button type="button" role="tab" data-action="emoji-tab" data-category="' + group.id + '" aria-selected="'
      + (index === 0) + '" aria-label="' + esc(group.label) + '">' + group.emoji[0].e + '</button>').join(''));
    renderEmojiGrid('');
    $('emoji-grid').scrollTop = 0;
    previewEmoji(DEFAULT_REACTIONS[0]);
    showPopover('emoji-picker-popover', anchor);
    onEmojiPick = onPick;
    if (!isTouch()) $('emoji-search').focus({ preventScroll: true });
  }

  function previewEmoji(emoji) {
    const preview = $('emoji-preview');
    if (!preview) return;
    preview.querySelector('.emoji-preview-glyph').textContent = emoji;
    preview.querySelector('.emoji-preview-name').textContent = ':' + getEmojiName(emoji) + ':';
  }

  function pickEmoji(emoji) {
    const handler = onEmojiPick;
    state.recentEmoji = [emoji].concat(state.recentEmoji.filter((item) => item !== emoji)).slice(0, 9);
    closePopovers();
    if (handler) handler(emoji);
  }

  function toggleMyReaction(messageId, emoji, onlyAdd) {
    const found = findMessage(messageId);
    if (!found) return;
    const reactions = found.message.reactions;
    const existing = reactions.find((reaction) => reaction.e === emoji);
    if (!existing) {
      reactions.push({ e: emoji, count: 1, mine: true });
    } else if (existing.mine) {
      if (onlyAdd) return;
      existing.mine = false;
      existing.count -= 1;
      if (existing.count <= 0) reactions.splice(reactions.indexOf(existing), 1);
    } else {
      existing.mine = true;
      existing.count += 1;
    }
    const isOn = reactions.some((reaction) => reaction.e === emoji && reaction.mine);
    refreshMessage(messageId, isOn ? emoji : null);
    playSfx('react');
  }

  function getLocalTime(user) {
    if (!user.tz) return '';
    try {
      return new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: user.tz }) + ' local time';
    } catch (error) {
      return user.tz;
    }
  }

  function openProfile(userId, anchor) {
    if (!world.users[userId]) return;
    const user = getUser(userId);
    const isMe = userId === getMyId();
    const localTime = user.isBot ? '' : getLocalTime(user);
    const button = (action, label) => '<button class="btn" type="button" data-action="' + action + '" data-user-id="' + esc(userId) + '">' + label + '</button>';
    setHtml($('profile-popover'), '<div class="profile-photo">' + renderPhoto(user) + '</div><div class="profile-body">'
      + '<div class="profile-name">' + esc(user.name) + ' ' + renderPresence(user) + (user.isVip ? ' <span class="tag-vip">VIP</span>' : '') + (user.isBot ? ' <span class="tag-app">APP</span>' : '') + '</div>'
      + '<div class="profile-title">' + esc(user.title || user.role) + '</div>'
      + (user.statusEmoji || user.statusText ? '<div class="profile-status"><span class="emoji">' + esc(user.statusEmoji) + '</span>' + esc(user.statusText) + '</div>' : '')
      + (localTime ? '<div class="profile-line">' + ico('clock') + esc(localTime) + '</div>' : '')
      + (user.bio ? '<p class="profile-bio">' + esc(user.bio) + '</p>' : '')
      + '<div class="profile-actions">' + (isMe ? button('edit-status', 'Set a status') + button('toggle-away', user.presence === 'away' ? 'Set as active' : 'Set as away')
        : button('message-user', 'Message') + (user.isBot ? '' : button('huddle-user', 'Huddle'))) + '</div></div>');
    showPopover('profile-popover', anchor);
  }

  /** Opens the direct message with a person, and creates it when the workspace has none. */
  function openDirectMessage(userId) {
    let channel = getDirectChannel(userId);
    if (!channel) {
      const user = getUser(userId);
      channel = { id: 'dm-' + userId, kind: 'dm', section: user.orgBadge ? 'external' : 'dms', name: user.name, userId: userId, orgBadge: user.orgBadge, topic: '', members: 2, unread: 0, messages: [] };
      channel.tabs = normalizeTabs(channel);
      world.channels.push(channel);
    }
    openChannel(channel.id, { tabId: 'messages' });
    return channel;
  }

  /* ------------------------------------------------------------------ *
   * Quick switcher
   * ------------------------------------------------------------------ */

  let switcherRows = [];
  let switcherIndex = 0;
  let isComposing = false;

  function openSwitcher(options) {
    closePopovers();
    isComposing = !!(options && options.isComposing);
    const input = $('quick-switcher-input');
    input.value = '';
    input.placeholder = isComposing ? 'To: a channel or a coworker' : 'Search ' + world.workspace.name;
    $('quick-switcher-modal').hidden = false;
    renderSwitcher();
    input.focus();
  }

  function closeSwitcher() {
    const modal = $('quick-switcher-modal');
    if (!modal || modal.hidden) return false;
    modal.hidden = true;
    forwardId = null;
    return true;
  }

  function findSwitcherRows(query) {
    const needle = query.trim().toLowerCase().replace(/^[#@]/, '');
    const starts = (value) => String(value || '').toLowerCase().split(/[\s-]+/).some((word) => word.indexOf(needle) === 0) || String(value || '').toLowerCase().indexOf(needle) === 0;
    const includes = (value) => String(value || '').toLowerCase().indexOf(needle) !== -1;
    const toRow = (channel, group) => ({
      group: group,
      glyph: renderChannelGlyph(channel),
      name: channel.name,
      meta: channel.orgBadge || (isDirect(channel) ? getUser(getPartnerId(channel)).title : channel.topic),
      run: () => openChannel(channel.id)
    });
    const visible = world.channels.filter((channel) => !channel.isHidden);
    if (!needle) {
      const recent = state.history.slice(0, state.historyIndex + 1).reverse().map((route) => route.channelId)
        .filter((id, index, ids) => id && id !== state.route.channelId && ids.indexOf(id) === index).map(getChannel).filter(Boolean).slice(0, 4);
      const unread = visible.filter((channel) => channel.unread && recent.indexOf(channel) === -1);
      const rest = visible.filter((channel) => !channel.unread && recent.indexOf(channel) === -1);
      return recent.map((channel) => toRow(channel, 'Recent')).concat(unread.map((channel) => toRow(channel, 'Unread')), rest.map((channel) => toRow(channel, 'Conversations'))).slice(0, 14);
    }
    const rank = (channel) => (starts(channel.name) ? 0 : 1);
    const rows = visible.filter((channel) => includes(channel.name)).sort((a, b) => rank(a) - rank(b)).slice(0, 7).map((channel) => toRow(channel, 'Conversations'));
    world.channels.filter((channel) => channel.isHidden && needle.length > 3 && includes(channel.name)).forEach((channel) => rows.push({
      group: 'Private channels',
      glyph: ico('lock'),
      name: channel.name,
      meta: COPY.secretHint,
      run: () => {
        unlockChannel(channel.id);
        playSfx('unlock');
        showToast(COPY.unlocked(channel.name));
        openChannel(channel.id);
      }
    }));
    Object.keys(world.users).map(getUser).filter((user) => includes(user.name) || starts(user.title)).slice(0, 5).forEach((user) => {
      if (rows.some((row) => row.name === user.name)) return;
      rows.push({ group: 'People', glyph: renderAvatar(user, 20, true), name: user.name, meta: user.title, run: () => openDirectMessage(user.id) });
    });
    if (isComposing) return rows;
    listFiles().filter((entry) => includes(entry.file.name)).slice(0, 3).forEach((entry) => rows.push({
      group: 'Files', glyph: ico('files'), name: entry.file.name, meta: getChannelLabel(entry.channel), run: () => jumpToMessage(entry.message.id)
    }));
    if (needle.length > 1) {
      listMessages().filter((entry) => includes(entry.message.text)).reverse().slice(0, 8).forEach((entry) => rows.push({
        group: 'Messages', glyph: renderAvatar(getUser(entry.message.user), 20), name: entry.message.text, isMessage: true,
        meta: getFirstName(getUser(entry.message.user)) + ' in ' + getChannelLabel(entry.channel), run: () => jumpToMessage(entry.message.id)
      }));
    }
    return rows;
  }

  function renderSwitcher() {
    switcherRows = findSwitcherRows($('quick-switcher-input').value);
    switcherIndex = 0;
    let group = null;
    setHtml($('quick-switcher-results'), switcherRows.map((row, index) => {
      const head = row.group === group ? '' : '<div class="switcher-head">' + esc(row.group) + '</div>';
      group = row.group;
      return head + '<button class="switcher-row" type="button" role="option" data-action="switcher-row" data-index="' + index + '" aria-selected="' + (index === 0) + '">'
        + '<span class="switcher-glyph">' + row.glyph + '</span><span class="switcher-name' + (row.isMessage ? ' ep-render' : '') + '">' + (row.isMessage ? formatPreview(row.name) : esc(row.name)) + '</span>'
        + '<span class="switcher-meta">' + esc(row.meta) + '</span></button>';
    }).join('') || renderEmpty('search', COPY.noSearchTitle, COPY.noSearchBody));
  }

  function selectSwitcherRow(index) {
    if (!switcherRows.length) return;
    switcherIndex = (index + switcherRows.length) % switcherRows.length;
    $('quick-switcher-results').querySelectorAll('.switcher-row').forEach((row, position) => {
      row.setAttribute('aria-selected', String(position === switcherIndex));
      if (position === switcherIndex) row.scrollIntoView({ block: 'nearest' });
    });
  }

  function runSwitcherRow(index) {
    const row = switcherRows[index];
    if (!row) return;
    const pendingForward = forwardId;
    closeSwitcher();
    row.run();
    if (pendingForward) finishForward(pendingForward);
  }

  /* ------------------------------------------------------------------ *
   * Composers and their suggestion popup
   * ------------------------------------------------------------------ */

  const canGrowInCss = !!(window.CSS && CSS.supports && CSS.supports('field-sizing', 'content'));
  let suggestions = [];
  let suggestionIndex = 0;
  let suggestionInput = null;

  const isThreadInput = (input) => input === $('thread-input');

  function getTarget(input) {
    if (isThreadInput(input)) return state.thread ? { channelId: state.thread.channelId, parentId: state.thread.messageId } : null;
    return state.route.channelId ? { channelId: state.route.channelId } : null;
  }

  function syncComposer(input) {
    const split = input.closest('.composer').querySelector('.send-split');
    if (split) split.dataset.ready = String(!!input.value.trim());
    if (canGrowInCss) return;
    input.style.height = 'auto';
    input.style.height = input.scrollHeight + 'px';
  }

  function setComposerText(input, text) {
    input.value = text;
    input.setSelectionRange(text.length, text.length);
    syncComposer(input);
    closeSuggestions();
  }

  /** Replaces a range so that the browser's own undo still works. */
  function replaceRange(input, start, end, text) {
    input.focus({ preventScroll: true });
    input.setSelectionRange(start, end);
    const isDone = document.execCommand && document.execCommand(text ? 'insertText' : 'delete', false, text);
    if (!isDone || input.value.slice(start, start + text.length) !== text) {
      if (!isDone) input.setRangeText(text, start, end, 'end');
    }
    syncComposer(input);
  }

  const insertText = (input, text) => replaceRange(input, input.selectionStart, input.selectionEnd, text);

  const WRAPPERS = { bold: ['*', '*'], italic: ['_', '_'], underline: ['__', '__'], strike: ['~', '~'], code: ['\x60', '\x60'], codeBlock: ['\x60\x60\x60\n', '\n\x60\x60\x60'] };
  const LINE_PREFIXES = { quote: () => '> ', listBullet: () => '- ', listNumber: (index) => (index + 1) + '. ' };

  function applyFormat(input, format) {
    const value = input.value;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const selected = value.slice(start, end);
    if (LINE_PREFIXES[format]) {
      const from = value.lastIndexOf('\n', start - 1) + 1;
      const next = value.indexOf('\n', end);
      const to = next === -1 ? value.length : next;
      const lines = value.slice(from, to).split('\n');
      const isOn = lines.every((line, index) => line.indexOf(LINE_PREFIXES[format](index)) === 0);
      const text = lines.map((line, index) => (isOn ? line.slice(LINE_PREFIXES[format](index).length) : LINE_PREFIXES[format](index) + line)).join('\n');
      replaceRange(input, from, to, text);
      input.setSelectionRange(from + text.length, from + text.length);
      return;
    }
    if (format === 'link') {
      const isUrl = /^https?:\/\/\S+$/.test(selected);
      const label = isUrl || !selected ? 'text' : selected;
      const url = isUrl ? selected : 'https://';
      replaceRange(input, start, end, '[' + label + '](' + url + ')');
      if (isUrl || !selected) input.setSelectionRange(start + 1, start + 1 + label.length);
      else input.setSelectionRange(start + label.length + 3, start + label.length + 3 + url.length);
      return;
    }
    const pair = WRAPPERS[format];
    if (!pair) return;
    const open = pair[0];
    const close = pair[1];
    const isWrapped = value.slice(start - open.length, start) === open && value.slice(end, end + close.length) === close && value.charAt(start - open.length - 1) !== open.charAt(0);
    if (isWrapped) {
      replaceRange(input, start - open.length, end + close.length, selected);
      input.setSelectionRange(start - open.length, end - open.length);
      return;
    }
    const lead = /^\s*/.exec(selected)[0];
    const trail = selected.trim() ? /\s*$/.exec(selected)[0] : '';
    const core = selected.slice(lead.length, selected.length - trail.length);
    replaceRange(input, start, end, lead + open + core + close + trail);
    const caret = start + lead.length + open.length;
    input.setSelectionRange(caret, caret + core.length);
  }

  function send(input) {
    const target = getTarget(input);
    const text = input.value;
    if (!target || !text.trim()) return;
    const alsoSend = isThreadInput(input) && $('thread-also-send').checked;
    setComposerText(input, '');
    if (!isThreadInput(input) && state.draftId) dropDraft(state.draftId);
    if (state.newMarker && !target.parentId) {
      state.newMarker = null;
      const divider = $('message-list').querySelector('.new-divider');
      if (divider) divider.remove();
    }
    submitMessage(target, text);
    if (alsoSend && !/^\//.test(text)) postMessage({ channelId: target.channelId }, { user: getMyId(), text: text.trim() });
    if (isThreadInput(input)) $('thread-also-send').checked = false;
  }

  function closeSuggestions() {
    suggestions = [];
    suggestionInput = null;
    const popup = $('slash-popup');
    if (!popup || popup.hidden) return false;
    popup.hidden = true;
    return true;
  }

  function findSuggestions(input) {
    const before = input.value.slice(0, input.selectionStart);
    const slash = /^\/([\w-]*)$/.exec(before);
    if (slash) {
      const needle = slash[1].toLowerCase();
      return {
        head: 'Commands',
        items: (eggs().SLASH_COMMANDS || []).map((item) => Object.assign({}, item, { cmd: '/' + String(item.cmd).replace(/^\//, '') }))
          .filter((item) => item.cmd.slice(1).toLowerCase().indexOf(needle) === 0)
          .map((item) => ({
            html: '<span class="suggest-icon">' + ico('slash') + '</span><strong>' + esc(item.cmd) + '</strong><span class="suggest-args">' + esc(item.args) + '</span><span class="suggest-desc">' + esc(item.desc) + '</span>',
            start: 0,
            text: item.cmd,
            isReady: !item.args
          }))
      };
    }
    const mention = /(^|\s)([@#])([\w.-]*)$/.exec(before);
    if (!mention) return { items: [] };
    const needle = mention[3].toLowerCase();
    const start = before.length - needle.length - 1;
    if (mention[2] === '#') {
      return {
        head: 'Channels',
        items: world.channels.filter((channel) => !channel.isHidden && !isDirect(channel) && channel.name.indexOf(needle) !== -1).slice(0, 8).map((channel) => ({
          html: '<span class="suggest-icon">' + ico('hash') + '</span><strong>' + esc(channel.name) + '</strong><span class="suggest-desc">' + esc(channel.topic) + '</span>',
          start: start,
          text: '#' + channel.name
        }))
      };
    }
    const channel = getChannel((getTarget(input) || {}).channelId);
    const here = channel ? getPeople(channel) : [];
    return {
      head: 'People',
      items: Object.keys(world.users).filter((id) => id !== getMyId()).map(getUser)
        .filter((user) => user.name.toLowerCase().split(/[\s-]+/).concat(user.name.toLowerCase(), user.id).some((word) => word.indexOf(needle) === 0))
        .sort((a, b) => Number(here.indexOf(b.id) !== -1) - Number(here.indexOf(a.id) !== -1)).slice(0, 8)
        .map((user) => ({
          html: renderAvatar(user, 20) + '<strong>' + esc(user.name) + '</strong><span class="suggest-desc">' + esc(user.title || user.role) + '</span>',
          start: start,
          text: '@' + (user.displayName || user.name)
        }))
    };
  }

  function updateSuggestions(input) {
    const found = findSuggestions(input);
    if (!found.items.length) {
      closeSuggestions();
      return;
    }
    const popup = $('slash-popup');
    const box = input.closest('.composer');
    if (popup.parentElement !== box) box.insertBefore(popup, box.firstChild);
    suggestions = found.items;
    suggestionInput = input;
    suggestionIndex = 0;
    setHtml(popup, '<div class="suggest-head">' + found.head + '</div>' + suggestions.map((item, index) => '<button class="suggest-row" type="button" role="option" tabindex="-1" data-action="suggestion" data-index="'
      + index + '" aria-selected="' + (index === 0) + '">' + item.html + '</button>').join(''));
    popup.hidden = false;
    popup.scrollTop = 0;
  }

  function selectSuggestion(index) {
    suggestionIndex = (index + suggestions.length) % suggestions.length;
    $('slash-popup').querySelectorAll('.suggest-row').forEach((row, position) => {
      row.setAttribute('aria-selected', String(position === suggestionIndex));
      if (position === suggestionIndex) row.scrollIntoView({ block: 'nearest' });
    });
  }

  function acceptSuggestion(index, canSend) {
    const item = suggestions[index];
    const input = suggestionInput;
    if (!item || !input) return;
    if (item.isReady && canSend) {
      setComposerText(input, item.text);
      send(input);
      return;
    }
    replaceRange(input, item.start, input.selectionStart, item.text + ' ');
    closeSuggestions();
  }

  function onComposerKeydown(event) {
    const input = event.currentTarget;
    if (event.isComposing || event.keyCode === 229) return;
    if (suggestions.length && suggestionInput === input) {
      const isExact = suggestions[suggestionIndex].text === input.value.trim();
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        selectSuggestion(suggestionIndex + (event.key === 'ArrowDown' ? 1 : -1));
        return;
      }
      if (event.key === 'Tab' || (event.key === 'Enter' && !event.shiftKey && !isExact)) {
        event.preventDefault();
        acceptSuggestion(suggestionIndex, event.key === 'Enter');
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeSuggestions();
        return;
      }
    }
    if (event.key === 'Enter' && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      send(input);
      return;
    }
    if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
    const key = event.key.toLowerCase();
    const format = event.shiftKey ? { x: 'strike', c: 'code' }[key] : { b: 'bold', i: 'italic', u: 'underline' }[key];
    if (format) {
      event.preventDefault();
      applyFormat(input, format);
    }
  }

  function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return Math.round(bytes / 1024) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  }

  function attachFiles(input, fileList) {
    const target = getTarget(input);
    const files = Array.from(fileList || []).slice(0, 5);
    if (!target || !files.length) return;
    const text = input.value;
    setComposerText(input, '');
    submitMessage(target, text, {
      files: files.map((file) => {
        const extension = (/\.(\w+)$/.exec(file.name) || [])[1] || '';
        const kind = /^(woff2?|ttf|otf)$/i.test(extension) ? 'font' : { zip: 'zip', pdf: 'pdf', fig: 'fig' }[extension.toLowerCase()] || 'file';
        return { name: file.name, kindLabel: extension.toUpperCase() || 'File', size: formatFileSize(file.size), href: URL.createObjectURL(file), download: true, iconKind: kind };
      })
    });
  }

  function chooseFiles(input) {
    const picker = document.createElement('input');
    picker.type = 'file';
    picker.multiple = true;
    picker.style.display = 'none';
    picker.addEventListener('change', () => {
      attachFiles(input, picker.files);
      picker.remove();
    });
    document.body.appendChild(picker);
    picker.click();
  }

  /* ------------------------------------------------------------------ *
   * Huddles
   * ------------------------------------------------------------------ */

  let huddleClock = 0;

  function startHuddle(channelId) {
    const channel = getChannel(channelId);
    if (!channel) return;
    if (state.huddle) {
      if (state.huddle.channelId === channelId) return;
      stopHuddle();
    }
    const huddle = { channelId: channelId, startedAt: Date.now(), people: [getMyId()], speaker: null, isMuted: false, isVideoOn: false };
    state.huddle = huddle;
    $('huddle-dock').dataset.collapsed = 'false';
    playSfx('huddle_join');
    renderHuddle();
    renderSidebar();
    renderHeader();
    clearInterval(huddleClock);
    huddleClock = setInterval(tickHuddle, 1000);
    const guests = isDirect(channel) ? [getPartnerId(channel)] : getPeople(channel).sort(() => Math.random() - 0.5).slice(0, 3);
    guests.forEach((id, index) => setTimeout(() => {
      if (state.huddle !== huddle) return;
      huddle.people.push(id);
      playSfx('huddle_join');
      renderHuddle();
    }, 1600 + index * between(1500, 2600)));
  }

  function stopHuddle(isSilent) {
    if (!state.huddle) return;
    state.huddle = null;
    clearInterval(huddleClock);
    if (!isSilent) playSfx('huddle_leave');
    renderHuddle();
    renderSidebar();
    renderHeader();
    if (state.route.view === 'huddles') renderMain();
  }

  function tickHuddle() {
    const huddle = state.huddle;
    if (!huddle) return;
    const seconds = Math.floor((Date.now() - huddle.startedAt) / 1000);
    $('huddle-timer').textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    if (seconds % 2) return;
    const speakers = huddle.people.filter((id) => id !== getMyId() || !huddle.isMuted);
    huddle.speaker = Math.random() < 0.75 && speakers.length ? pickOne(speakers) : null;
    $('huddle-people').querySelectorAll('.avatar').forEach((node) => { node.dataset.speaking = String(node.dataset.userId === huddle.speaker); });
  }

  function renderHuddle() {
    const huddle = state.huddle;
    $('huddle-dock').hidden = !huddle;
    if (!huddle) return;
    $('huddle-title').textContent = getChannelLabel(getChannel(huddle.channelId));
    $('huddle-mic-btn').setAttribute('aria-pressed', String(huddle.isMuted));
    $('huddle-video-btn').setAttribute('aria-pressed', String(huddle.isVideoOn));
    setHtml($('huddle-people'), huddle.people.map((id) => '<span class="avatar avatar-36" data-user-id="' + esc(id) + '" title="' + esc(getUser(id).name) + '" data-speaking="' + (huddle.speaker === id) + '">'
      + renderPhoto(getUser(id)) + '</span>').join(''));
    tickHuddle();
  }

  function floatHuddleEmoji(emoji) {
    const box = $('huddle-people').getBoundingClientRect();
    const node = document.createElement('span');
    node.className = 'ac-float';
    node.textContent = emoji;
    node.style.left = box.left + between(10, Math.max(20, box.width - 40)) + 'px';
    node.style.top = box.top + 'px';
    document.body.appendChild(node);
    setTimeout(() => node.remove(), 1700);
  }

  /* ------------------------------------------------------------------ *
   * Party mode
   * ------------------------------------------------------------------ */

  let partyFrame = 0;

  function startParty() {
    const canvas = $('party-canvas');
    if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    cancelAnimationFrame(partyFrame);
    const scale = Math.min(2, window.devicePixelRatio || 1);
    const width = innerWidth;
    const height = innerHeight;
    canvas.hidden = false;
    canvas.width = width * scale;
    canvas.height = height * scale;
    const context = canvas.getContext('2d');
    const colors = ['#36C5F0', '#2EB67D', '#ECB22E', '#E01E5A', '#9B5DE5', '#FF8A3D'];
    const pieces = Array.from({ length: width < 820 ? 90 : 170 }, (item, index) => ({
      x: index % 2 ? 0 : width,
      y: height * between(0.45, 0.8),
      vx: (index % 2 ? 1 : -1) * between(0.15, 0.95) * width / 1000,
      vy: -between(0.55, 1.35) * height / 1000,
      size: between(6, 12),
      angle: between(0, 6.3),
      spin: between(-0.012, 0.012),
      color: pickOne(colors),
      isRound: Math.random() < 0.3
    }));
    const startedAt = performance.now();
    let last = startedAt;
    const draw = (now) => {
      const step = Math.min(40, now - last);
      last = now;
      const age = now - startedAt;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, width, height);
      context.globalAlpha = Math.max(0, Math.min(1, (4200 - age) / 900));
      pieces.forEach((piece) => {
        piece.vy += 0.0011 * step;
        piece.vx *= Math.pow(0.9992, step);
        piece.x += piece.vx * step;
        piece.y += piece.vy * step * 0.8;
        piece.angle += piece.spin * step;
        context.save();
        context.translate(piece.x, piece.y);
        context.rotate(piece.angle);
        context.fillStyle = piece.color;
        if (piece.isRound) {
          context.beginPath();
          context.arc(0, 0, piece.size / 2, 0, 6.3);
          context.fill();
        } else {
          context.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
        }
        context.restore();
      });
      if (age < 4200) {
        partyFrame = requestAnimationFrame(draw);
      } else {
        canvas.hidden = true;
      }
    };
    partyFrame = requestAnimationFrame(draw);
  }

  /* ------------------------------------------------------------------ *
   * Copy and controller-owned styles
   * ------------------------------------------------------------------ */

  const COPY = {
    copied: 'Copied as plain text',
    reset: 'Workspace reset',
    untitled: 'Untitled',
    notePlaceholder: 'Start writing',
    todoPlaceholder: 'Add a to-do',
    recapLede: 'Messages with the most activity.',
    secretHint: 'Private channel. Press Enter to join.',
    noClips: 'Your workspace owner turned off clips.',
    lockedFile: (name) => 'You need access to open this file. Ask ' + name + '.',
    unknownCommand: (command) => command + ' isn\'t a command. Type / to see all commands.',
    unlocked: (name) => 'You joined #' + name,
    directIntro: (user) => 'This conversation is just between you and ' + user.name + '.',
    scheduled: 'Your message will be sent in 10 seconds',
    draftSaved: 'Saved to drafts',
    todoAdded: 'Added to your to-dos',
    saved: 'Saved for later',
    unsaved: 'Removed from saved',
    pinned: 'Pinned to this conversation',
    unpinned: 'Unpinned',
    noPinsTitle: 'No pins yet',
    noPinsBody: 'Open the menu on a message and choose Pin to keep it here.',
    noFilesTitle: 'No files yet',
    noFilesBody: 'Files and links shared here will show up in this list.',
    noSearchTitle: 'No results',
    noSearchBody: 'Try a different search term.',
    noEmojiTitle: 'No emoji found',
    caughtUpTitle: 'You\'re all caught up',
    caughtUpBody: 'New messages will show up here.',
    noActivityTitle: 'Nothing here yet',
    noActivityBody: 'Mentions, replies, and reactions will show up here.',
    noTodosTitle: 'Nothing left to do',
    noTodosBody: 'Add a to-do above, or create one from a message.',
    noThreadsTitle: 'No threads yet',
    noThreadsBody: 'Reply to a message to start one.',
    noDraftsTitle: 'No drafts',
    noDraftsBody: 'Messages you start but don\'t send are kept here.',
    noSavedTitle: 'Nothing saved',
    noSavedBody: 'Save a message to come back to it later.'
  };

  const STYLES = [
    '#main-body{position:relative}',
    '#slack-app .ac-jump{position:absolute;z-index:4;left:50%;bottom:10px;transform:translateX(-50%);display:flex;align-items:center;gap:6px;height:32px;padding:0 14px;border-radius:16px;background:#1264A3;color:#fff;font-size:13px;font-weight:700;box-shadow:0 2px 8px rgba(0,0,0,.22)}',
    '#slack-app .ac-jump[hidden]{display:none}',
    '.ac-initials{display:grid;place-items:center;width:100%;height:100%;border-radius:inherit;color:#fff;font-weight:700}',
    '.avatar .ac-initials,.avatar-20 .ac-initials{border-radius:6px}',
    '.ac-org{color:#616061;font-size:12px}',
    '.ac-channel-lead{display:grid;place-items:center;border-radius:6px;background:#F1F1F1;color:#454447}',
    '#slack-app .ac-channel-lead>i{width:18px;height:18px}',
    '.ac-row{position:relative;display:flex;align-items:stretch}',
    '.ac-row>.view-row{flex:1;min-width:0}',
    '#slack-app .ac-row>.head-btn{align-self:center;position:absolute;right:16px;background:#fff}',
    '#slack-app .ac-row>.view-row{padding-right:64px}',
    '.ac-done{color:#616061;text-decoration:line-through}',
    '.ac-lede{margin:0;padding:4px 20px 8px;color:#616061}',
    '.ac-heading{margin:0;padding:20px 20px 6px;font-size:15px;font-weight:900}',
    '.ac-heading-row{display:flex;align-items:flex-end;justify-content:space-between;padding-right:20px}',
    '#slack-app .ac-heading-row .btn{flex:none;height:32px;padding:0 12px;font-size:13px}',
    '#slack-app .view-row.ac-static{align-items:center;cursor:default}',
    '.ac-kbd{padding:2px 8px;border:1px solid #DDD;border-radius:5px;background:#F8F8F8;color:#454447;font:12px/18px Lato,sans-serif;white-space:nowrap}',
    '.ac-field{display:flex;align-items:center;gap:10px;margin:12px 20px;padding:0 12px;height:40px;border:1px solid #C7C7C7;border-radius:8px;color:#616061}',
    '.ac-field:focus-within{border-color:#1D9BD1;box-shadow:0 0 0 3px rgba(29,155,209,.22)}',
    '#slack-app .ac-field input{flex:1;min-width:0;height:100%;padding:0;border:0;background:none;color:#1D1C1D;font-size:16px}',
    '.ac-cards{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;padding:16px 20px 32px}',
    '.ac-card{border:1px solid #E2E2E2;border-radius:10px;padding:10px 0;min-width:0}',
    '#slack-app :is(.ac-card-head,.ac-card-link){display:block;padding:4px 20px;font-size:13px;font-weight:700;color:#1D1C1D}',
    '#slack-app .ac-card-link{color:#1264A3}',
    '#slack-app :is(.ac-card-head,.ac-card-link):hover{text-decoration:underline}',
    '.ac-note [contenteditable]{outline:none;-webkit-user-select:text;user-select:text}',
    '.ac-note [data-note=body]{min-height:50vh;white-space:pre-wrap}',
    '.ac-note [contenteditable]:empty::before{content:attr(data-placeholder);color:#8D8C90}',
    '.ep-render :is(.ac-plain,code){font-family:Lato,sans-serif;-webkit-font-feature-settings:normal;font-feature-settings:normal}',
    '.ep-render code{font-family:Monaco,Menlo,Consolas,monospace}',
    '#slack-app .ac-levels [data-vibe]{display:block}',
    '.ac-levels{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}',
    '#slack-app .ac-levels .btn{flex:none;min-width:84px;padding:0 14px}',
    '#slack-app .ac-levels .btn[aria-pressed=true]{border-color:#007A5A;background:#007A5A;color:#fff}',
    '.canvas-doc code[data-action]{cursor:pointer;color:#1264A3}',
    '#slack-app .switcher-name.ep-render{flex:0 1 auto;min-width:0;overflow:hidden;font-weight:400;text-overflow:ellipsis}',
    '#slack-app .switcher-name.ep-render+.switcher-meta{flex:none}',
    '.ac-float{position:fixed;z-index:85;font-size:28px;pointer-events:none;animation:ac-float 1.6s ease-out forwards}',
    '@keyframes ac-float{to{transform:translateY(-130px) scale(1.25);opacity:0}}',
    '@media (max-width:820px){#slack-app .ac-row>.head-btn{right:8px}.ac-cards{padding:12px}.ac-kbd{display:none}#slack-app .ac-jump{height:40px;border-radius:20px}}'
  ].join('\n');

  /* ------------------------------------------------------------------ *
   * Actions
   * ------------------------------------------------------------------ */

  const getMessageId = (element) => {
    const node = element.closest('.msg');
    return node ? node.dataset.msgId : null;
  };

  /** Re-renders the open tab or page, and leaves a message list alone. */
  function refreshView() {
    const pane = $('view-pane');
    if ($('main-pane').dataset.view === 'messages') return;
    const top = pane.scrollTop;
    renderMain();
    pane.scrollTop = top;
  }

  function toggleSaved(id) {
    const found = findMessage(id);
    if (!found) return;
    found.message.saved = !found.message.saved;
    refreshMessage(id);
    refreshView();
    showToast(found.message.saved ? COPY.saved : COPY.unsaved);
  }

  function togglePinned(id) {
    const found = findMessage(id);
    if (!found) return;
    found.message.pinned = !found.message.pinned;
    refreshMessage(id);
    refreshView();
    showToast(found.message.pinned ? COPY.pinned : COPY.unpinned);
  }

  function addTodo(text, channelId) {
    if (!text.trim()) return;
    world.todos.unshift({ id: createId('todo'), text: text.trim(), channelId: channelId || null, due: 'Today', done: false });
    renderRail();
    refreshView();
  }

  function deleteMessage(id) {
    const found = findMessage(id);
    if (!found) return;
    if (found.parent) {
      found.parent.thread = found.parent.thread.filter((message) => message !== found.message);
      refreshMessage(found.parent.id);
    } else {
      found.channel.messages = found.channel.messages.filter((message) => message !== found.message);
      if (state.thread && state.thread.messageId === id) closeThread();
    }
    world.activity = world.activity.filter((item) => item.messageId !== id && item.parentId !== id);
    renderRail();
    renderThread();
    if (isViewing({ channelId: found.channel.id })) renderMessageList(found.channel);
    else refreshView();
  }

  function markUnreadFrom(id) {
    const found = findMessage(id);
    if (!found || found.parent) return;
    found.channel.unread = found.channel.messages.length - found.channel.messages.indexOf(found.message);
    state.newMarker = id;
    renderSidebar();
    renderRail();
    if (isViewing({ channelId: found.channel.id })) {
      const top = $('message-list').scrollTop;
      renderMessageList(found.channel);
      $('message-list').scrollTop = top;
    }
  }

  function openMessageMenu(anchor, id) {
    const found = findMessage(id);
    if (!found) return;
    const message = found.message;
    openMenu(anchor, [
      { label: 'Copy text', icon: 'link', run: () => copyText(message.text) },
      found.parent ? undefined : { label: 'Reply in thread', icon: 'reply', run: () => openThread(id) },
      found.parent ? undefined : { label: 'Mark unread', icon: 'eye', run: () => markUnreadFrom(id) },
      { label: message.pinned ? 'Unpin' : 'Pin', icon: 'pin', run: () => togglePinned(id) },
      { label: message.saved ? 'Remove from saved' : 'Save for later', icon: 'bookmark', run: () => toggleSaved(id) },
      message.text ? { label: 'Add to to-dos', icon: 'todos', run: () => { addTodo(message.text, found.channel.id); showToast(COPY.todoAdded); } } : undefined,
      message.user === getMyId() ? null : undefined,
      message.user === getMyId() ? { label: 'Delete message', icon: 'trash', tone: 'danger', run: () => deleteMessage(id) } : undefined
    ].filter((item) => item !== undefined));
  }

  function openWorkspaceMenu(anchor) {
    const levelLabels = { off: 'Off', mild: 'Mild', medium: 'Medium', spicy: 'Spicy' };
    openMenu(anchor, [
      { label: 'Set a status', icon: 'smile', run: startStatus },
      { label: isSfxOn() ? 'Turn off sounds' : 'Turn on sounds', icon: isSfxOn() ? 'soundOff' : 'soundOn', run: toggleSfx },
      { label: 'Keyboard shortcuts', icon: 'help', run: () => openPage('shortcuts') },
      null
    ].concat(['off', 'mild', 'medium', 'spicy'].map((level) => ({
      label: 'Emojipasta: ' + levelLabels[level],
      icon: state.level === level ? 'check' : 'sparkles',
      run: () => { setLevel(level); playSfx('pop'); }
    })), [null, { label: 'Reset workspace', icon: 'trash', tone: 'danger', run: () => resetWorkspace() }]));
  }

  function openChannelMenu(anchor) {
    const channel = getCurrentChannel();
    if (!channel) return;
    const levelLabels = { off: 'Off', mild: 'Mild', medium: 'Medium', spicy: 'Spicy' };
    openMenu(anchor, [
      { label: channel.section === 'favorites' ? 'Remove from favorites' : 'Add to favorites', icon: 'star', run: () => toggleFavorite(channel) },
      { label: channel.muted ? 'Unmute' : 'Mute', icon: 'bellOff', run: () => { channel.muted = !channel.muted; renderSidebar(); renderRail(); } },
      { label: 'Search in conversation', icon: 'search', kbd: modKey + 'F', run: () => toggleSearch(true) },
      { label: 'Add a note', icon: 'canvas', run: addNote }
    ].concat(
      isDirect(channel) ? [{ label: 'View profile', icon: 'members', run: () => openProfile(getPartnerId(channel), $('chan-header-title')) }]
        : [{ label: 'View members', icon: 'members', run: () => openMembers($('chan-header-meta')) }],
      [null],
      ['off', 'mild', 'medium', 'spicy'].map((level) => ({
        label: 'Emojipasta: ' + levelLabels[level],
        icon: state.level === level ? 'check' : 'sparkles',
        run: () => { setLevel(level); playSfx('pop'); }
      }))
    ));
  }

  function openMembers(anchor) {
    const channel = getCurrentChannel();
    openMenu(anchor, [getMyId()].concat(getPeople(channel)).map((id) => ({
      label: getUser(id).name,
      lead: renderAvatar(getUser(id), 20),
      run: () => openProfile(id, $('chan-header-meta'))
    })));
  }

  function toggleFavorite(channel) {
    if (channel.section === 'favorites') {
      channel.section = channel.homeSection || (channel.kind === 'app' ? 'apps' : channel.orgBadge ? 'external' : channel.kind === 'dm' ? 'dms' : 'channels');
    } else {
      channel.homeSection = channel.section;
      channel.section = 'favorites';
    }
    renderSidebar();
    renderHeader();
  }

  function addNote() {
    const channel = getCurrentChannel();
    if (!channel) return;
    const note = { id: createId('note'), label: COPY.untitled, icon: 'canvas', isNote: true, body: '' };
    const lastCanvas = channel.tabs.reduce((last, tab, index) => (['messages', 'canvas', 'note'].indexOf(getTabKind(tab)) !== -1 ? index : last), -1);
    channel.tabs.splice(lastCanvas + 1, 0, note);
    openChannel(channel.id, { tabId: note.id });
    $('view-pane').querySelector('[data-note="title"]').focus();
  }

  function startStatus() {
    if (!getCurrentChannel()) openChannel(state.lastChannelId || world.channels[0].id, { tabId: 'messages' });
    else navigate(Object.assign({}, state.route, { tabId: 'messages' }));
    setComposerText($('composer-input'), '/status ');
    $('composer-input').focus();
  }

  function openAttachMenu(anchor, input) {
    openMenu(anchor, [
      { label: 'Upload a file', icon: 'paperclip', run: () => chooseFiles(input) },
      { label: 'Add a note', icon: 'canvas', run: addNote },
      { label: 'Run a command', icon: 'slash', run: () => startSuggestion(input, '/') }
    ]);
  }

  function startSuggestion(input, mark) {
    if (mark === '/') {
      setComposerText(input, '/');
      input.focus();
    } else {
      const before = input.value.slice(0, input.selectionStart);
      insertText(input, (before && !/\s$/.test(before) ? ' ' : '') + mark);
    }
    updateSuggestions(input);
  }

  function openSendMenu(anchor) {
    const input = $('composer-input');
    const target = getTarget(input);
    const text = input.value.trim();
    if (!text) return;
    openMenu(anchor, [
      { label: 'Send in 10 seconds', icon: 'clock', run: () => {
        const at = epoch;
        setComposerText(input, '');
        showToast(COPY.scheduled);
        setTimeout(() => { if (at === epoch) submitMessage(target, text); }, 10000);
      } },
      { label: 'Save as draft', icon: 'drafts', run: () => {
        keepDraft();
        setComposerText(input, '');
        renderSidebar();
        showToast(COPY.draftSaved);
      } }
    ]);
  }

  let forwardId = null;

  function forwardMessage(id) {
    openSwitcher({ isComposing: true });
    forwardId = id;
  }

  function finishForward(id) {
    const found = findMessage(id);
    const channelId = state.route.channelId;
    if (!found || !channelId) return;
    openChannel(channelId, { tabId: 'messages' });
    postMessage({ channelId: channelId }, {
      user: getMyId(),
      text: '',
      quote: found.message.text || getUser(found.message.user).name,
      files: found.message.files.slice(),
      unfurl: found.message.unfurl
    });
    playSfx('send');
  }

  function openActivity(id) {
    const item = world.activity.find((entry) => entry.id === id);
    if (!item) return;
    item.unread = false;
    const found = item.messageId && findMessage(item.messageId);
    if (found && item.kind === 'thread' && !found.parent) {
      const reply = (found.message.thread || []).slice().reverse().find((message) => message.user === item.actorId);
      openChannel(found.channel.id, { tabId: 'messages' });
      highlightMessage($('message-list'), found.message.id);
      openThread(found.message.id, reply && reply.id);
    } else if (found) {
      jumpToMessage(item.messageId);
    } else {
      openChannel(item.channelId, { tabId: 'messages' });
    }
  }

  function openHome() {
    const channelId = state.lastChannelId || (world.channels[0] || {}).id;
    if (state.route.view !== 'channel') openChannel(channelId, { tabId: 'messages', keepDrawer: true });
  }

  const ACTIONS = {
    'open-channel': (el) => openChannel(el.dataset.channelId),
    'open-page': (el) => openPage(el.dataset.page),
    'open-tab': (el) => {
      navigate(Object.assign({}, state.route, { tabId: el.dataset.tab }));
      $('view-pane').scrollTop = 0;
    },
    'add-note': addNote,
    'open-drawer': () => setDrawer(true),
    'toggle-section': (el) => {
      const section = el.closest('.side-section');
      const isCollapsed = section.dataset.collapsed !== 'true';
      state.collapsed[section.dataset.section] = isCollapsed;
      section.dataset.collapsed = String(isCollapsed);
      el.setAttribute('aria-expanded', String(!isCollapsed));
    },
    'jump': (el) => jumpToMessage(el.dataset.targetId),
    'profile': (el) => openProfile(el.dataset.userId, el),
    'react': (el) => toggleMyReaction(getMessageId(el), el.dataset.emoji, true),
    'toggle-reaction': (el) => toggleMyReaction(getMessageId(el), el.dataset.emoji),
    'emoji': (el) => {
      const id = getMessageId(el);
      openEmojiPicker(el, (emoji) => toggleMyReaction(id, emoji, true));
    },
    'thread': (el) => openThread(getMessageId(el)),
    'forward': (el) => forwardMessage(getMessageId(el)),
    'save': (el) => toggleSaved(getMessageId(el)),
    'unsave': (el) => toggleSaved(el.dataset.targetId),
    'more': (el) => openMessageMenu(el, getMessageId(el)),
    'toggle-file': (el) => {
      const card = el.parentElement.querySelector('.file-card');
      card.hidden = !card.hidden;
      el.setAttribute('aria-expanded', String(!card.hidden));
    },
    'locked-file': (el) => showToast(COPY.lockedFile(getUser(el.dataset.ownerId).name)),
    'day-menu': (el) => openMenu(el, [
      { label: 'Jump to the beginning', icon: 'arrowLeft', run: () => { isPinnedToBottom = false; $('message-list').scrollTop = 0; } },
      { label: 'Jump to the latest message', icon: 'arrowRight', run: scrollToLatest }
    ]),
    'read-all': () => {
      world.channels.forEach(markRead);
      renderSidebar();
      renderRail();
      refreshView();
    },
    'page-tab': (el) => {
      PAGES[state.route.view].onTab(el.dataset.value);
      renderMain();
    },
    'open-activity': (el) => openActivity(el.dataset.activityId),
    'open-draft': (el) => {
      const draft = world.drafts.find((item) => item.id === el.dataset.draftId);
      openChannel(draft.channelId, { tabId: 'messages' });
      restoreDraft(draft.id);
      $('composer-input').focus();
    },
    'delete-draft': (el) => { dropDraft(el.dataset.draftId); refreshView(); },
    'delete-todo': (el) => {
      world.todos = world.todos.filter((todo) => todo.id !== el.dataset.todoId);
      renderRail();
      refreshView();
    },
    'start-huddle': (el) => { openChannel(el.dataset.channelId, { tabId: 'messages' }); startHuddle(el.dataset.channelId); },
    'message-user': (el) => { openDirectMessage(el.dataset.userId); $('composer-input').focus(); },
    'huddle-user': (el) => startHuddle(openDirectMessage(el.dataset.userId).id),
    'edit-status': startStatus,
    'toggle-away': () => {
      const me = getUser(getMyId());
      me.presence = me.presence === 'away' ? 'active' : 'away';
      closePopovers();
      renderRail();
    },
    'menu-item': (el) => {
      const item = menuItems[Number(el.dataset.index)];
      closePopovers();
      if (item) item.run();
    },
    'emoji-tab': (el) => {
      $('emoji-search').value = '';
      renderEmojiGrid('');
      const grid = $('emoji-grid');
      const head = grid.querySelector('.emoji-head[data-category="' + el.dataset.category + '"]');
      if (head) grid.scrollTop += head.getBoundingClientRect().top - grid.getBoundingClientRect().top;
      $('emoji-tabs').querySelectorAll('button').forEach((tab) => tab.setAttribute('aria-selected', String(tab === el)));
    },
    'pick-emoji': (el) => pickEmoji(el.dataset.emoji),
    'switcher-row': (el) => runSwitcherRow(Number(el.dataset.index)),
    'suggestion': (el) => acceptSuggestion(Number(el.dataset.index), true),
    'run-command': (el) => submitMessage({ channelId: state.route.channelId }, el.dataset.command)
  };

  const CLICKS = {
    'btn-back': () => stepHistory(-1),
    'btn-fwd': () => stepHistory(1),
    'btn-history': (el) => openMenu(el, state.history.slice(0, -1).reverse().filter((route, index, all) => all.findIndex((other) => other.view === route.view && other.channelId === route.channelId) === index)
      .slice(0, 8).concat(state.history.length > 1 ? [] : [state.route]).map((route) => {
        const channel = route.channelId && getChannel(route.channelId);
        return { label: channel ? getChannelLabel(channel) : PAGES[route.view].title, icon: channel ? 'messages' : 'clock', run: () => navigate(Object.assign({}, route)) };
      })),
    'top-search-trigger': () => openSwitcher(),
    'btn-help': () => openPage('shortcuts'),
    'rail-workspace': openHome,
    'rail-create': (el) => openMenu(el, [
      { label: 'New message', icon: 'compose', run: () => openSwitcher({ isComposing: true }) },
      { label: 'Start a huddle', icon: 'huddles', run: () => openPage('huddles') },
      { label: 'New to-do', icon: 'todos', run: () => { openPage('todos'); $('view-pane').querySelector('[name="todo"]').focus(); } }
    ]),
    'rail-sfx-toggle': toggleSfx,
    'rail-user-avatar': (el) => openProfile(getMyId(), el),
    'ws-header-btn': openWorkspaceMenu,
    'btn-settings': openWorkspaceMenu,
    'btn-compose': () => openSwitcher({ isComposing: true }),
    'sidebar-find-btn': () => openSwitcher(),
    'mobile-menu-btn': () => setDrawer(!isDrawerOpen()),
    'chan-star-btn': () => toggleFavorite(getCurrentChannel()),
    'chan-header-title': (el) => (isDirect(getCurrentChannel()) ? openProfile(getPartnerId(getCurrentChannel()), el) : openChannelMenu(el)),
    'chan-header-meta': openMembers,
    'chan-huddle-btn': () => {
      const isHere = state.huddle && state.huddle.channelId === state.route.channelId;
      if (isHere) stopHuddle();
      else startHuddle(state.route.channelId);
    },
    'chan-huddle-menu-btn': (el) => openMenu(el, [state.huddle
      ? { label: 'Leave huddle', icon: 'huddles', run: () => stopHuddle() }
      : { label: 'Start a huddle', icon: 'huddles', run: () => startHuddle(state.route.channelId) },
    { label: 'See all huddles', icon: 'directories', run: () => openPage('huddles') }]),
    'chan-search-btn': () => toggleSearch(!state.isSearchOpen),
    'chan-more-btn': openChannelMenu,
    'chan-inline-search-close': () => toggleSearch(false),
    'ac-jump': scrollToLatest,
    'composer-send-btn': () => send($('composer-input')),
    'composer-send-menu-btn': openSendMenu,
    'composer-plus-btn': (el) => openAttachMenu(el, $('composer-input')),
    'composer-format-toggle': (el) => {
      const box = $('composer-box');
      const isShown = box.dataset.format !== 'shown';
      box.dataset.format = isShown ? 'shown' : 'hidden';
      el.setAttribute('aria-pressed', String(isShown));
    },
    'composer-emoji-btn': (el) => openEmojiPicker(el, (emoji) => insertText($('composer-input'), emoji)),
    'composer-mention-btn': () => startSuggestion($('composer-input'), '@'),
    'composer-slash-btn': () => startSuggestion($('composer-input'), '/'),
    'composer-video-btn': () => showToast(COPY.noClips),
    'composer-mic-btn': () => showToast(COPY.noClips),
    'thread-close-btn': closeThread,
    'thread-send-btn': () => send($('thread-input')),
    'thread-plus-btn': (el) => openAttachMenu(el, $('thread-input')),
    'thread-emoji-btn': (el) => openEmojiPicker(el, (emoji) => insertText($('thread-input'), emoji)),
    'thread-mention-btn': () => startSuggestion($('thread-input'), '@'),
    'quick-switcher-close': closeSwitcher,
    'huddle-title-btn': () => { if (state.huddle) openChannel(state.huddle.channelId, { tabId: 'messages' }); },
    'huddle-collapse-btn': () => { $('huddle-dock').dataset.collapsed = String($('huddle-dock').dataset.collapsed !== 'true'); },
    'huddle-mic-btn': () => { state.huddle.isMuted = !state.huddle.isMuted; playSfx('pop'); renderHuddle(); },
    'huddle-video-btn': () => { state.huddle.isVideoOn = !state.huddle.isVideoOn; renderHuddle(); },
    'huddle-react-btn': (el) => openEmojiPicker(el, (emoji) => { floatHuddleEmoji(emoji); playSfx('react'); }),
    'huddle-leave-btn': () => stopHuddle()
  };

  const RAIL_CLICKS = {
    home: openHome,
    more: openWorkspaceMenu
  };

  function onClick(event) {
    const openPopover = POPOVERS.map($).find((element) => element && !element.hidden);
    if (openPopover && !openPopover.contains(event.target)) {
      const anchor = popoverAnchor;
      closePopovers();
      const isAnchor = anchor && anchor.contains(event.target);
      if (isAnchor || mobileQuery.matches) {
        event.preventDefault();
        return;
      }
    }
    if (!event.target.closest('#slash-popup, .composer')) closeSuggestions();
    if (event.target.id === 'quick-switcher-modal') {
      closeSwitcher();
      return;
    }
    if (event.target.id === 'sidebar-backdrop') {
      setDrawer(false);
      return;
    }

    const control = event.target.closest('button, a, [data-action]');
    if (!control) {
      const message = event.target.closest('.msg');
      if (message && isTouch() && !event.target.closest('input, textarea') && String(window.getSelection()) === '') {
        const isOpen = message.dataset.toolbar === 'open';
        document.querySelectorAll('.msg[data-toolbar]').forEach((node) => { delete node.dataset.toolbar; });
        if (!isOpen) message.dataset.toolbar = 'open';
      }
      return;
    }
    const data = control.dataset;
    if (control.tagName === 'A' && (control.getAttribute('href') || '#').charAt(0) === '#') event.preventDefault();

    if (CLICKS[control.id]) CLICKS[control.id](control);
    else if (ACTIONS[data.action]) ACTIONS[data.action](control);
    else if (data.vibe) {
      if (data.vibe !== state.level) {
        setLevel(data.vibe);
        playSfx('pop');
      }
    } else if (data.rail) {
      if (RAIL_CLICKS[data.rail]) RAIL_CLICKS[data.rail](control);
      else openPage(data.rail);
    } else if (data.nav) openPage(data.nav);
    else if (data.formatAction) applyFormat(control.closest('.composer').querySelector('textarea'), data.formatAction);
  }

  function onKeydown(event) {
    const isMod = event.metaKey || event.ctrlKey;
    const key = event.key.toLowerCase();
    if (event.key === 'Escape') {
      if (closePopovers() || closeSuggestions() || closeSwitcher()) event.preventDefault();
      else if (isDrawerOpen()) setDrawer(false);
      else if (state.isSearchOpen) toggleSearch(false);
      else if (state.thread) closeThread();
      return;
    }
    if (!$('context-menu').hidden && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      moveMenuFocus(event.key === 'ArrowDown' ? 1 : -1);
      return;
    }
    if (isMod && !event.shiftKey && !event.altKey) {
      if (key === 'k') {
        event.preventDefault();
        if (!closeSwitcher()) openSwitcher();
      } else if (key === 'f' && state.route.view === 'channel') {
        event.preventDefault();
        toggleSearch(true);
      } else if (event.key === '[' || event.key === ']') {
        event.preventDefault();
        stepHistory(event.key === '[' ? -1 : 1);
      }
    } else if (event.altKey && !isMod && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault();
      stepChannel(event.key === 'ArrowUp' ? -1 : 1);
    }
  }

  function onInput(event) {
    const element = event.target;
    if (element.id === 'chan-inline-search-input') {
      state.searchQuery = element.value;
      renderMessageList(getCurrentChannel());
    } else if (element.id === 'quick-switcher-input') {
      renderSwitcher();
    } else if (element.id === 'emoji-search') {
      renderEmojiGrid(element.value);
    } else if (element.id === 'ac-directory-search') {
      state.directoryQuery = element.value;
      setHtml($('ac-directory-results'), renderDirectory());
    } else if (element.dataset.note) {
      const tab = getCurrentChannel().tabs.find((item) => item.id === state.route.tabId);
      const text = element.innerText.replace(/\n$/, '');
      if (!text.trim() && element.innerHTML) element.innerHTML = '';
      if (element.dataset.note === 'title') {
        tab.label = text.replace(/\s+/g, ' ').trim() || COPY.untitled;
        renderTabs();
      } else {
        tab.body = text;
      }
    }
  }

  function onChange(event) {
    const element = event.target;
    if (element.dataset.todoId) {
      const todo = world.todos.find((item) => item.id === element.dataset.todoId);
      if (!todo) return;
      todo.done = element.checked;
      playSfx('pop');
      renderRail();
      setTimeout(refreshView, 260);
    } else if (element.type === 'checkbox' && element.closest('.canvas-doc')) {
      element.toggleAttribute('checked', element.checked);
      const channel = getCurrentChannel();
      const tab = channel && channel.tabs.find((item) => item.id === state.route.tabId);
      if (tab) tab.contentHtml = element.closest('.canvas-doc').innerHTML;
    }
  }

  function onSubmit(event) {
    event.preventDefault();
    if (event.target.dataset.form !== 'todo') return;
    const text = event.target.elements.todo.value;
    addTodo(text);
    const next = $('view-pane').querySelector('[name="todo"]');
    if (next) next.focus();
  }

  function onSwitcherKeydown(event) {
    if (event.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      selectSwitcherRow(switcherIndex + (event.key === 'ArrowDown' ? 1 : -1));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      runSwitcherRow(switcherIndex);
    }
  }

  function bindComposer(input) {
    const box = input.closest('.composer');
    input.addEventListener('input', () => {
      syncComposer(input);
      updateSuggestions(input);
    });
    input.addEventListener('keydown', onComposerKeydown);
    input.addEventListener('click', () => updateSuggestions(input));
    input.addEventListener('paste', (event) => {
      const files = event.clipboardData && event.clipboardData.files;
      if (!files || !files.length || event.clipboardData.getData('text/plain')) return;
      event.preventDefault();
      attachFiles(input, files);
    });
    box.addEventListener('mousedown', (event) => {
      if (event.target !== input && event.target.closest('button')) event.preventDefault();
    });
    ['dragover', 'dragleave', 'drop'].forEach((type) => box.addEventListener(type, (event) => {
      event.preventDefault();
      box.dataset.dragging = String(type === 'dragover');
      if (type === 'drop') attachFiles(input, event.dataTransfer.files);
    }));
  }

  function bindViewport() {
    const viewport = window.visualViewport;
    const root = document.documentElement;
    const sync = () => {
      if (!viewport) return;
      const isPinned = viewport.scale <= 1.01;
      root.style.setProperty('--vvh', isPinned ? viewport.height + 'px' : '100dvh');
      root.style.setProperty('--vvt', isPinned ? Math.max(0, viewport.offsetTop) + 'px' : '0px');
      root.dataset.kb = isPinned && window.innerHeight - viewport.height > 120 ? 'open' : 'closed';
    };
    if (viewport) {
      viewport.addEventListener('resize', sync);
      viewport.addEventListener('scroll', sync);
      sync();
    }
    const list = $('message-list');
    let listSize = '';
    const readSize = () => list.clientWidth + 'x' + list.clientHeight;
    list.addEventListener('scroll', () => {
      if (readSize() !== listSize) return;
      isPinnedToBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
      updateJumpPill();
    }, { passive: true });
    if (window.ResizeObserver) {
      new ResizeObserver(() => {
        listSize = readSize();
        if (isPinnedToBottom && list.clientHeight) scrollToLatest();
      }).observe(list);
    }
    listSize = readSize();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { if (isPinnedToBottom) scrollToLatest(); });
    }
  }

  function bindDrawerSwipe() {
    let start = null;
    $('nav-shell').addEventListener('touchstart', (event) => {
      start = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
    }, { passive: true });
    $('nav-shell').addEventListener('touchend', (event) => {
      if (!start) return;
      const dx = event.changedTouches[0].clientX - start.x;
      const dy = event.changedTouches[0].clientY - start.y;
      if (dx < -56 && Math.abs(dy) < Math.abs(dx) * 0.7) setDrawer(false);
      start = null;
    }, { passive: true });
  }

  function bindEvents() {
    const app = $('slack-app');
    app.addEventListener('click', onClick);
    app.addEventListener('input', onInput);
    app.addEventListener('change', onChange);
    app.addEventListener('submit', onSubmit);
    document.addEventListener('keydown', onKeydown);
    app.addEventListener('error', (event) => {
      const image = event.target;
      if (image.tagName === 'IMG' && image.dataset.initials) image.outerHTML = renderInitials(image.dataset.initials);
    }, true);
    $('quick-switcher-input').addEventListener('keydown', onSwitcherKeydown);
    $('quick-switcher-results').addEventListener('mousemove', (event) => {
      const row = event.target.closest('.switcher-row');
      if (row && Number(row.dataset.index) !== switcherIndex) selectSwitcherRow(Number(row.dataset.index));
    });
    $('emoji-grid').addEventListener('mouseover', (event) => {
      if (event.target.dataset.emoji) previewEmoji(event.target.dataset.emoji);
    });
    $('emoji-search').addEventListener('keydown', (event) => {
      const first = $('emoji-grid').querySelector('[data-emoji]');
      if (event.key === 'Enter' && first) {
        event.preventDefault();
        pickEmoji(first.dataset.emoji);
      }
    });
    window.addEventListener('resize', () => { if (!mobileQuery.matches) closePopovers(); });
    [$('composer-input'), $('thread-input')].forEach(bindComposer);
    bindViewport();
    bindDrawerSwipe();
  }

  /* ------------------------------------------------------------------ *
   * Boot
   * ------------------------------------------------------------------ */

  function boot() {
    if (!$('slack-app') || !window.SLACK_WORLD) {
      console.error('[slack] shell.html markup or SLACK_WORLD is missing');
      return;
    }
    const style = document.createElement('style');
    style.id = 'app-controller-styles';
    style.textContent = STYLES;
    document.head.appendChild(style);
    const pill = document.createElement('button');
    pill.id = 'ac-jump';
    pill.type = 'button';
    pill.className = 'ac-jump';
    pill.hidden = true;
    pill.textContent = 'New messages';
    $('main-body').appendChild(pill);

    world = buildWorld();
    state = buildState();
    if (mobileQuery.matches) {
      $('composer-box').dataset.format = 'hidden';
      $('composer-format-toggle').setAttribute('aria-pressed', 'false');
    }
    hydrate($('slack-app'));
    bindEvents();
    setLevel(state.level);
    state.lastChannelId = state.route.channelId;
    renderAll();
    scrollToLatest();
    if (!isTouch()) $('composer-input').focus({ preventScroll: true });

    if (typeof eggs().initGlobalListeners === 'function') {
      attempt('initGlobalListeners', () => eggs().initGlobalListeners({
        onUnlockChannel: (id) => setTimeout(() => {
          unlockChannel(id);
          openChannel(id);
        }, 0),
        onToast: showToast,
        onVibeChange: setLevel,
        onPartyMode: () => {
          const input = document.activeElement;
          if (input && input.closest('.composer') && /b$/i.test(input.value)) setComposerText(input, input.value.slice(0, -1));
          startParty();
        }
      }));
    }
    llm.boot();
  }

  window.NorthstarSlack = {
    openChannel: openChannel,
    openPage: openPage,
    openThread: openThread,
    send: (text, target) => submitMessage(target || { channelId: state.route.channelId }, text),
    setLevel: setLevel,
    reset: resetWorkspace,
    getState: () => state,
    getWorld: () => world,
    getModelStatus: () => (window.EmojipastaLLM && window.EmojipastaLLM.getStatus ? window.EmojipastaLLM.getStatus() : { state: 'error' })
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
