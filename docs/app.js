(function() {
  var USERS = {
    marcus: { name: 'Marcus Bell', role: 'Staff Eng', avatar: './avatars/marcus.webp' },
    david:  { name: 'David Chen', role: 'COO', avatar: './avatars/david.webp' },
    tom:    { name: 'Tom Okafor', role: 'Infra', avatar: './avatars/tom.webp' },
    priya:  { name: 'Priya Raman', role: 'Backend', avatar: './avatars/priya.webp' },
    lena:   { name: 'Lena Fischer', role: 'Platform', avatar: './avatars/lena.webp' },
    samir:  { name: 'Samir Patel', role: 'SRE', avatar: './avatars/samir.webp' },
    claire: { name: 'Claire Moreau', role: 'Finance', avatar: './avatars/claire.webp' },
    dana:   { name: 'Dana Whitfield', role: 'People Ops', avatar: './avatars/dana.webp' },
    hannah: { name: 'Hannah Brooks', role: 'Design', avatar: './avatars/hannah.webp' },
    nadia:  { name: 'Nadia Al-Mansoor', role: 'Product', avatar: './avatars/nadia.webp' }
  };

  var CHANNELS = [
    {
      id: 'eng-standup', kind: 'channel', name: 'eng-standup',
      topic: 'Daily async updates by 9:30 AM PT. Keep blockers in thread.',
      members: 14, unread: 0,
      prompts: [
        'Got it, finishing the metrics dashboard today.',
        'No blockers today, pushing the schema fix before lunch.',
        'We crushed Q3, thank you for the hard work.',
        'This meeting could have been an email, honestly.'
      ],
      autoReplies: [
        { user: 'david', text: 'Noted. Thanks.' },
        { user: 'tom', text: 'Looks solid, shipping the staging deploy right after standup.' },
        { user: 'priya', text: 'Awesome, no blockers on my end either.' }
      ],
      messages: [
        { id: 'm1', day: 'Yesterday', user: 'tom', time: '9:08 AM', text: 'Reverted the config.', reactions: [] },
        { id: 'm2', day: 'Yesterday', user: 'lena', time: '9:12 AM', text: 'Patched the route.', reactions: [] },
        { id: 'm3', day: 'Yesterday', user: 'priya', time: '9:19 AM', text: 'Holding the merge until tests pass.', reactions: [] },
        { id: 'm4', day: 'Today', user: 'lena', time: '9:04 AM', text: 'Skipping that one, migrating the export cron jobs to the new queue.', reactions: [] },
        { id: 'm5', day: 'Today', user: 'tom', time: '9:07 AM', text: 'Fine. Ship it.', reactions: [{ e: '👀', count: 2, mine: false }] },
        { id: 'm6', day: 'Today', user: 'priya', time: '9:11 AM', text: 'No blockers here, finishing the metrics dashboard today.', reactions: [{ e: '✅', count: 3, mine: false }] },
        {
          id: 'm7', day: 'Today', user: 'david', time: '9:14 AM', text: 'Noted. Thanks.',
          reactions: [{ e: '🙏', count: 1, mine: false }],
          thread: [
            { user: 'tom', time: '9:16 AM', text: 'Is that a good noted or a bad noted?' },
            { user: 'marcus', time: '9:17 AM', text: 'Switch Emojipasta to Spicy in the top right and find out.' }
          ]
        }
      ]
    },
    {
      id: 'prod-deploys', kind: 'channel', name: 'prod-deploys',
      topic: 'Production release log and live incident coordination.',
      members: 27, unread: 2,
      prompts: [
        'Rollback finished, checking the database logs now.',
        'Production is down and the canary deploy failed again.',
        'Do not deploy on Friday before reviewing the queue.',
        'Patch deployed, cluster looks steady on us-east-1.'
      ],
      autoReplies: [
        { user: 'samir', text: 'Copy that, freezing deploys until the database cluster stabilizes.' },
        { user: 'tom', text: 'Gateway metrics look steady again, nice catch.' },
        { user: 'lena', text: 'Monitoring error rates now, keeping the rollback snapshot ready.' }
      ],
      messages: [
        { id: 'p1', day: 'Yesterday', user: 'priya', time: '2:04 PM', text: 'Patch deployed. Cluster looks fine.', reactions: [] },
        { id: 'p2', day: 'Yesterday', user: 'lena', time: '2:09 PM', text: 'Swapped replicas. Rest of fleet green.', reactions: [] },
        { id: 'p3', day: 'Today', user: 'samir', time: '2:12 PM', text: 'Production is down.', reactions: [{ e: '🚨', count: 4, mine: false }] },
        { id: 'p4', day: 'Today', user: 'priya', time: '2:13 PM', text: 'The EU cluster is down. Switching traffic.', reactions: [] },
        { id: 'p5', day: 'Today', user: 'tom', time: '2:14 PM', text: 'Queue stalled. Rest of cluster degraded.', reactions: [] },
        { id: 'p6', day: 'Today', user: 'samir', time: '2:15 PM', text: 'Deploys frozen. Checkout still down.', reactions: [] },
        { id: 'p7', day: 'Today', user: 'tom', time: '2:16 PM', text: 'The gateway is broken. Reversing the deploy.', reactions: [{ e: '🔥', count: 2, mine: false }] }
      ]
    },
    {
      id: 'exec-updates', kind: 'channel', name: 'exec-updates',
      topic: 'Quarterly business updates, budget reviews, and leadership alignment.',
      members: 9, unread: 4,
      prompts: [
        'Sending the updated Q4 budget slides right now.',
        'The budget was great, thank you for the hard work.',
        'The budget was cut twenty percent, review every cloud bill today.',
        'Great alignment everyone, really excited to ship this.'
      ],
      autoReplies: [
        { user: 'david', text: 'Noted. Thanks.' },
        { user: 'claire', text: 'Finance reviewed the Q4 budget slides, looks great for Friday.' },
        { user: 'dana', text: 'Thanks for the fast turnaround on the quarterly review.' }
      ],
      messages: [
        { id: 'e1', day: 'Today', user: 'david', time: '4:02 PM', text: 'Q3 revenue beat budget and margins jumped fast. Board review requires updated Q4 forecast slides Friday.', reactions: [{ e: '🚀', count: 5, mine: false }] },
        { id: 'e2', day: 'Today', user: 'samir', time: '4:05 PM', text: 'The board cut Q4 spend twenty percent. Review every cloud bill and cut spend today.', reactions: [] },
        { id: 'e3', day: 'Today', user: 'tom', time: '4:07 PM', text: 'Operating costs jumped thirty percent this last quarter. Finance reviewed every Q4 spend line this morning.', reactions: [] },
        { id: 'e4', day: 'Today', user: 'dana', time: '4:09 PM', text: 'Travel and office spend are frozen next quarter. Submit pending travel receipts for finance review today.', reactions: [] },
        { id: 'e5', day: 'Today', user: 'claire', time: '4:11 PM', text: 'New team hiring is paused through next quarter. Finance locked Q4 team headcount numbers right now.', reactions: [] },
        { id: 'e6', day: 'Today', user: 'marcus', time: '4:13 PM', text: 'Sending the updated Q4 budget slides right now.', reactions: [] },
        { id: 'e7', day: 'Today', user: 'david', time: '4:14 PM', text: 'Noted. Thanks.', reactions: [{ e: '💯', count: 6, mine: false }] }
      ]
    },
    {
      id: 'random', kind: 'channel', name: 'random',
      topic: 'Watercooler, lunch orders, and completely normal workplace banter.',
      members: 42, unread: 0,
      prompts: [
        'Bro that bug was literally unhinged, I am dying laughing.',
        'Ordered pizza and coffee for the whole team after launch.',
        'Per my last email, who stole my espresso cup from the kitchen?',
        'I planned a quiet evening, then the build broke right at midnight.'
      ],
      autoReplies: [
        { user: 'hannah', text: 'Literally crying laughing, best Friday update yet.' },
        { user: 'nadia', text: 'Wait is this just a font? Copy and paste it into ASCII Inspector, there are zero emojis.' },
        { user: 'tom', text: 'I installed it in Slack and now every standup feels like a fever dream.' }
      ],
      messages: [
        { id: 'r1', day: 'Today', user: 'hannah', time: '12:03 PM', text: 'Who ordered pizza and espresso for the design review?', reactions: [{ e: '🍕', count: 4, mine: false }] },
        { id: 'r2', day: 'Today', user: 'nadia', time: '12:06 PM', text: 'Try copying any message in this Slack and pasting it into ASCII Inspector. Literally zero emoji bytes.', reactions: [{ e: '🤯', count: 7, mine: false }] },
        { id: 'r3', day: 'Today', user: 'tom', time: '12:09 PM', text: 'Bro that font bug fix was literally unhinged, I am dying laughing.', reactions: [] }
      ]
    },
    {
      id: 'dm-david', kind: 'dm', userId: 'david', name: 'David Chen (COO)',
      topic: 'Direct message', members: 2, unread: 1,
      prompts: [
        'Sending the final board deck before standup.',
        'Can we sync for five minutes about the Q4 roadmap?',
        'Noted. Thanks.'
      ],
      autoReplies: [
        { user: 'david', text: 'Noted. Thanks.' },
        { user: 'david', text: 'Great alignment, really appreciate the hard work this quarter.' }
      ],
      messages: [
        { id: 'd1', day: 'Today', user: 'david', time: '3:40 PM', text: 'Can we sync quickly after the quarterly review?', reactions: [] },
        { id: 'd2', day: 'Today', user: 'marcus', time: '3:42 PM', text: 'Sure, finishing the Q4 budget slides right now.', reactions: [] },
        { id: 'd3', day: 'Today', user: 'david', time: '3:43 PM', text: 'Noted. Thanks.', reactions: [] }
      ]
    },
    {
      id: 'dm-tom', kind: 'dm', userId: 'tom', name: 'Tom Okafor',
      topic: 'Direct message', members: 2, unread: 0,
      prompts: [
        'The server migration is finally green, let us ship it.',
        'Grabbing coffee before the incident review.',
        'Staying up late debugging the deploy queue is getting really hard to finish.'
      ],
      autoReplies: [
        { user: 'tom', text: 'Haha zero chance I am deploying on Friday again.' },
        { user: 'tom', text: 'On it, watching the logs with coffee right now.' }
      ],
      messages: [
        { id: 't1', day: 'Today', user: 'tom', time: '11:18 AM', text: 'Did the canary deploy pass?', reactions: [] },
        { id: 't2', day: 'Today', user: 'marcus', time: '11:19 AM', text: 'Rollback snapshot is saved, ready for canary.', reactions: [] },
        { id: 't3', day: 'Today', user: 'tom', time: '11:20 AM', text: 'Great, thanks for the hard work on this release.', reactions: [] }
      ]
    }
  ];

  var state = {
    channelId: 'eng-standup',
    level: 'mild',
    sfx: true,
    search: '',
    drawerMode: null,
    inspectedText: 'Noted. Thanks.',
    threadMsgId: null,
    history: ['eng-standup'],
    histIdx: 0
  };

  var FEAT_STR = {
    off:    '"calt" 0, "ss04" 1',
    mild:   '"calt" 1, "ss01" 1',
    medium: '"calt" 1',
    spicy:  '"calt" 1, "ss03" 1'
  };

  var audioCtx = null;
  function getAudio() {
    if (!state.sfx) return null;
    if (!audioCtx) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(function(){});
    return audioCtx;
  }
  function playPop(pitch) {
    pitch = pitch || 560;
    var ctx = getAudio();
    if (!ctx) return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.65, now + 0.045);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }
  function playShimmer() {
    var ctx = getAudio();
    if (!ctx) return;
    [523.25, 659.25, 783.99, 1046.5].forEach(function(freq, i) {
      var now = ctx.currentTime + i * 0.045;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.05, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    });
  }
  function playSend() { playPop(440); setTimeout(function(){ playPop(660); }, 55); }

  function $(id) { return document.getElementById(id); }
  function currentChannel() {
    for (var i = 0; i < CHANNELS.length; i++) if (CHANNELS[i].id === state.channelId) return CHANNELS[i];
    return CHANNELS[0];
  }
  function escHtml(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function toHexBytes(s) {
    var bytes = new TextEncoder().encode(s);
    var out = [];
    for (var i = 0; i < bytes.length; i++) out.push(bytes[i].toString(16).toUpperCase().padStart(2, '0'));
    return out.join(' ');
  }
  function isPureAscii(s) { return /^[\x00-\x7F]*$/.test(s); }
  var toastTid = null;
  function showToast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTid);
    toastTid = setTimeout(function(){ t.classList.remove('show'); }, 2200);
  }
  function triggerShimmer() {
    var b = $('shimmerBeam');
    b.classList.remove('run');
    void b.offsetWidth;
    b.classList.add('run');
  }
  function getComposerText() {
    return ($('composerEditor').innerText || '').replace(/\r/g, '');
  }
  function setComposerText(txt) {
    var el = $('composerEditor');
    el.textContent = txt;
    updateSendBtn();
    if (txt) {
      var range = document.createRange();
      var sel = window.getSelection();
      range.selectNodeContents(el);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
    }
  }
  function updateSendBtn() {
    $('sendBtn').disabled = !getComposerText().trim();
  }
  function setSidebarOpen(open) {
    $('sidebar').classList.toggle('open', open);
    $('backdrop').classList.toggle('show', open);
  }

  function setLevel(lvl, animate) {
    var changed = state.level !== lvl;
    state.level = lvl;
    $('app').setAttribute('data-level', lvl);
    var btns = document.querySelectorAll('.ep-btn');
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].getAttribute('data-level') === lvl) btns[i].classList.add('active');
      else btns[i].classList.remove('active');
    }
    $('liveFeatBadge').textContent = 'font-feature-settings: ' + FEAT_STR[lvl];
    if (animate && changed) {
      triggerShimmer();
      if (lvl !== 'off') playShimmer(); else playPop(320);
    }
    if (state.drawerMode === 'ascii') renderDrawer();
  }

  function selectChannel(id, pushHist) {
    if (pushHist === undefined) pushHist = true;
    var ch = null;
    for (var i = 0; i < CHANNELS.length; i++) if (CHANNELS[i].id === id) ch = CHANNELS[i];
    if (!ch) return;
    state.channelId = id;
    ch.unread = 0;
    if (pushHist && state.history[state.histIdx] !== id) {
      state.history = state.history.slice(0, state.histIdx + 1);
      state.history.push(id);
      state.histIdx = state.history.length - 1;
    }
    if (state.drawerMode === 'thread') closeDrawer();
    setSidebarOpen(false);
    renderSidebar();
    renderHeader();
    renderFeed(true);
    renderQuickPrompts();
    $('composerEditor').setAttribute('data-placeholder', ch.kind === 'dm' ? ('Message ' + ch.name) : ('Message #' + ch.name));
  }

  function renderSidebar() {
    var chanHtml = '';
    var dmHtml = '';
    CHANNELS.forEach(function(c) {
      var cls = 'nav-item' + (c.id === state.channelId ? ' active' : '') + (c.unread ? ' unread' : '');
      var badge = c.unread ? ('<span class="nav-badge">' + c.unread + '</span>') : '';
      if (c.kind === 'channel') {
        chanHtml += '<button type="button" class="' + cls + '" data-chan="' + c.id + '"><span class="nav-hash">#</span><span class="nav-name">' + escHtml(c.name) + '</span>' + badge + '</button>';
      } else {
        var u = USERS[c.userId];
        dmHtml += '<button type="button" class="' + cls + '" data-chan="' + c.id + '"><img class="dm-av" src="' + u.avatar + '" alt="' + escHtml(u.name) + '" /><span class="presence-dot"></span><span class="nav-name">' + escHtml(c.name) + '</span>' + badge + '</button>';
      }
    });
    $('channelList').innerHTML = chanHtml;
    $('dmList').innerHTML = dmHtml;
    document.querySelectorAll('[data-chan]').forEach(function(btn) {
      btn.addEventListener('click', function() { selectChannel(btn.getAttribute('data-chan'), true); });
    });
  }

  function renderHeader() {
    var ch = currentChannel();
    $('chanTitle').textContent = ch.kind === 'dm' ? ch.name : ('# ' + ch.name);
    $('chanTopic').textContent = ch.topic;
    $('memberCount').textContent = String(ch.members);
  }

  var typeTimer = null;
  function typeIntoComposer(targetText) {
    clearInterval(typeTimer);
    var el = $('composerEditor');
    setComposerText('');
    el.focus();
    var i = 0;
    typeTimer = setInterval(function() {
      setComposerText(targetText.slice(0, i + 1));
      var ch = targetText[i];
      if (ch === ' ' || ch === '.' || ch === '?' || ch === '!') playPop(520 + (i % 6) * 45);
      i++;
      if (i >= targetText.length) { clearInterval(typeTimer); playPop(780); }
    }, 22);
  }

  function renderQuickPrompts() {
    var ch = currentChannel();
    var html = '<span class="qp-label">Try typing:</span>';
    ch.prompts.forEach(function(p, i) {
      html += '<button type="button" class="qp-chip" data-qp="' + i + '">' + escHtml(p) + '</button>';
    });
    $('quickPrompts').innerHTML = html;
    document.querySelectorAll('[data-qp]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        typeIntoComposer(ch.prompts[Number(btn.getAttribute('data-qp'))]);
      });
    });
  }

  function renderFeed(scrollToBottom) {
    var ch = currentChannel();
    var q = state.search.trim().toLowerCase();
    var msgs = q ? ch.messages.filter(function(m) {
      return m.text.toLowerCase().indexOf(q) !== -1 || USERS[m.user].name.toLowerCase().indexOf(q) !== -1;
    }) : ch.messages;

    var html = '';
    var lastDay = null;
    if (!msgs.length) {
      html = '<div style="padding:40px 24px;color:#616061;font-size:14px;">No messages match "' + escHtml(state.search) + '".</div>';
    } else {
      msgs.forEach(function(m) {
        if (m.day !== lastDay) {
          html += '<div class="day-divider"><span class="day-chip">' + escHtml(m.day) + '</span></div>';
          lastDay = m.day;
        }
        var u = USERS[m.user];
        var reacts = '';
        (m.reactions || []).forEach(function(r, ri) {
          reacts += '<button type="button" class="react-pill' + (r.mine ? ' mine' : '') + '" data-react-msg="' + m.id + '" data-react-idx="' + ri + '">' + r.e + ' <span>' + r.count + '</span></button>';
        });
        var tLen = (m.thread || []).length;
        var threadHtml = tLen ? ('<div><button type="button" class="thread-link" data-open-thread="' + m.id + '"><img src="' + USERS[m.thread[tLen - 1].user].avatar + '" alt="" /><span>' + tLen + (tLen === 1 ? ' reply' : ' replies') + '</span></button></div>') : '';
        html += '<article class="msg-row' + (m._fresh ? ' just-sent' : '') + '" data-msg-id="' + m.id + '">' +
          '<div class="msg-actions">' +
            '<button type="button" class="act-btn" data-quick-react="🔥" data-mid="' + m.id + '">🔥</button>' +
            '<button type="button" class="act-btn" data-quick-react="💀" data-mid="' + m.id + '">💀</button>' +
            '<button type="button" class="act-btn" data-quick-react="👀" data-mid="' + m.id + '">👀</button>' +
            '<button type="button" class="act-btn" data-open-thread="' + m.id + '">Thread</button>' +
            '<button type="button" class="act-btn" data-inspect="' + m.id + '">ASCII</button>' +
            '<button type="button" class="act-btn" data-copy="' + m.id + '">Copy</button>' +
          '</div>' +
          '<img class="msg-av" src="' + u.avatar + '" alt="' + escHtml(u.name) + '" />' +
          '<div class="msg-body">' +
            '<div class="msg-head">' +
              '<span class="msg-author">' + escHtml(u.name) + '</span>' +
              (u.role ? '<span class="msg-role">' + escHtml(u.role) + '</span>' : '') +
              '<span class="msg-time">' + escHtml(m.time) + '</span>' +
            '</div>' +
            '<div class="msg-text ep-render">' + escHtml(m.text) + '</div>' +
            (reacts ? '<div class="reactions">' + reacts + '</div>' : '') +
            threadHtml +
          '</div>' +
        '</article>';
        m._fresh = false;
      });
    }
    $('feed').innerHTML = html;
    bindFeedEvents();
    if (scrollToBottom) $('feed').scrollTop = $('feed').scrollHeight;
  }

  function findMsg(id) {
    var list = currentChannel().messages;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function bindFeedEvents() {
    document.querySelectorAll('.msg-row').forEach(function(row) {
      row.addEventListener('click', function(ev) {
        if (ev.target.closest('button')) return;
        var already = row.classList.contains('selected');
        document.querySelectorAll('.msg-row.selected').forEach(function(r){ r.classList.remove('selected'); });
        if (!already) row.classList.add('selected');
      });
    });
    document.querySelectorAll('[data-react-msg]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        var m = findMsg(btn.getAttribute('data-react-msg'));
        if (!m) return;
        var idx = Number(btn.getAttribute('data-react-idx'));
        var r = m.reactions[idx];
        r.mine = !r.mine;
        r.count += r.mine ? 1 : -1;
        if (r.count <= 0) m.reactions.splice(idx, 1);
        playPop(680);
        renderFeed(false);
      });
    });
    document.querySelectorAll('[data-quick-react]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        var m = findMsg(btn.getAttribute('data-mid'));
        if (!m) return;
        var emoji = btn.getAttribute('data-quick-react');
        var existing = null;
        for (var i = 0; i < m.reactions.length; i++) if (m.reactions[i].e === emoji) existing = m.reactions[i];
        if (existing) {
          existing.mine = !existing.mine;
          existing.count += existing.mine ? 1 : -1;
          if (existing.count <= 0) m.reactions = m.reactions.filter(function(r){ return r !== existing; });
        } else {
          m.reactions.push({ e: emoji, count: 1, mine: true });
        }
        playPop(720);
        renderFeed(false);
      });
    });
    document.querySelectorAll('[data-copy]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        var m = findMsg(btn.getAttribute('data-copy'));
        if (!m) return;
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(m.text).catch(function(){});
        showToast('Copied plain ASCII — zero emoji bytes in clipboard!');
        state.inspectedText = m.text;
        if (state.drawerMode === 'ascii') renderDrawer();
      });
    });
    document.querySelectorAll('[data-inspect]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        var m = findMsg(btn.getAttribute('data-inspect'));
        if (!m) return;
        state.inspectedText = m.text;
        openDrawer('ascii');
      });
    });
    document.querySelectorAll('[data-open-thread]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        state.threadMsgId = btn.getAttribute('data-open-thread');
        openDrawer('thread');
      });
    });
  }

  function formatNow() {
    var d = new Date();
    var h = d.getHours();
    var min = String(d.getMinutes()).padStart(2, '0');
    var ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return h + ':' + min + ' ' + ap;
  }

  var replyTid = null;
  function sendMessage() {
    var txt = getComposerText().trim();
    if (!txt) return;
    clearInterval(typeTimer);
    var ch = currentChannel();
    ch.messages.push({ id: 'u-' + Date.now(), day: 'Today', user: 'marcus', time: formatNow(), text: txt, reactions: [], _fresh: true });
    state.inspectedText = txt;
    setComposerText('');
    playSend();
    renderFeed(true);
    if (state.drawerMode === 'ascii') renderDrawer();
    if (ch.autoReplies && ch.autoReplies.length) {
      var pick = ch.autoReplies[ch.messages.length % ch.autoReplies.length];
      var responder = USERS[pick.user];
      var targetChanId = ch.id;
      $('typingBar').innerHTML = '<span><b>' + escHtml(responder.name) + '</b> is typing...</span>';
      clearTimeout(replyTid);
      replyTid = setTimeout(function() {
        var targetCh = null;
        for (var i = 0; i < CHANNELS.length; i++) if (CHANNELS[i].id === targetChanId) targetCh = CHANNELS[i];
        if (targetCh) {
          targetCh.messages.push({ id: 'bot-' + Date.now(), day: 'Today', user: pick.user, time: formatNow(), text: pick.text, reactions: [], _fresh: true });
          if (state.channelId === targetChanId) {
            $('typingBar').innerHTML = '';
            playPop(620);
            renderFeed(true);
          } else {
            targetCh.unread = (targetCh.unread || 0) + 1;
            renderSidebar();
          }
        }
      }, 1300);
    }
  }

  function openDrawer(mode) {
    state.drawerMode = mode;
    $('shell').classList.add('with-drawer');
    $('inspectBtn').classList.toggle('active', mode === 'ascii');
    renderDrawer();
  }
  function closeDrawer() {
    state.drawerMode = null;
    $('shell').classList.remove('with-drawer');
    $('inspectBtn').classList.remove('active');
  }

  function renderDrawer() {
    if (state.drawerMode === 'ascii') {
      $('drawerTitle').textContent = 'Plain ASCII Inspector';
      var s = state.inspectedText || 'Noted. Thanks.';
      var asciiOk = isPureAscii(s);
      var bytes = new TextEncoder().encode(s).length;
      $('drawerBody').innerHTML =
        '<div class="inspect-card">' +
          '<div class="inspect-k">Rendered by Emojipasta Neural Sans (' + state.level + ')</div>' +
          '<div class="inspect-rendered ep-render">' + escHtml(s) + '</div>' +
        '</div>' +
        '<div class="inspect-card">' +
          '<div class="inspect-k">Actual DOM String &amp; UTF-8 Bytes (' + bytes + ' bytes)</div>' +
          '<div class="inspect-raw">' + escHtml(s) + '</div>' +
          '<div class="inspect-hex">' + toHexBytes(s) + '</div>' +
          '<div class="ascii-badge-ok">' + (asciiOk ? '✓ 100% Pure 7-bit ASCII — zero emoji codepoints in text' : 'Contains non-ASCII characters') + '</div>' +
        '</div>' +
        '<div class="inspect-card">' +
          '<div class="inspect-k">All 3 Levels Side-by-Side (Same Font File)</div>' +
          '<div class="tier-compare">' +
            '<div class="tc-row"><div class="tc-tag">Mild ("calt" 1, "ss01" 1)</div><div class="tc-text" style="-webkit-font-feature-settings:\x27calt\x27 1, \x27ss01\x27 1;font-feature-settings:\x27calt\x27 1, \x27ss01\x27 1">' + escHtml(s) + '</div></div>' +
            '<div class="tc-row"><div class="tc-tag">Medium ("calt" 1)</div><div class="tc-text" style="-webkit-font-feature-settings:\x27calt\x27 1;font-feature-settings:\x27calt\x27 1">' + escHtml(s) + '</div></div>' +
            '<div class="tc-row"><div class="tc-tag">Spicy ("calt" 1, "ss03" 1)</div><div class="tc-text" style="-webkit-font-feature-settings:\x27calt\x27 1, \x27ss03\x27 1;font-feature-settings:\x27calt\x27 1, \x27ss03\x27 1">' + escHtml(s) + '</div></div>' +
          '</div>' +
        '</div>' +
        '<div class="inspect-card">' +
          '<div class="inspect-k">Copy-Paste Proof (Normal Lato Font)</div>' +
          '<textarea class="paste-box" placeholder="Copy any emoji-filled message in Slack and paste here to verify the emojis vanish..."></textarea>' +
        '</div>';
    } else if (state.drawerMode === 'thread') {
      var parent = findMsg(state.threadMsgId);
      if (!parent) return closeDrawer();
      $('drawerTitle').textContent = 'Thread';
      var pu = USERS[parent.user];
      var repHtml = '';
      (parent.thread || []).forEach(function(r) {
        var ru = USERS[r.user];
        repHtml += '<div style="display:flex;gap:10px;"><img class="msg-av" style="width:32px;height:32px;" src="' + ru.avatar + '" alt="" /><div class="msg-body"><div class="msg-head"><span class="msg-author" style="font-size:14px;">' + escHtml(ru.name) + '</span><span class="msg-time">' + escHtml(r.time) + '</span></div><div class="msg-text ep-render" style="font-size:15px;">' + escHtml(r.text) + '</div></div></div>';
      });
      $('drawerBody').innerHTML =
        '<div style="display:flex;gap:10px;padding-bottom:12px;border-bottom:1px solid #ebebeb;">' +
          '<img class="msg-av" src="' + pu.avatar + '" alt="" />' +
          '<div class="msg-body"><div class="msg-head"><span class="msg-author">' + escHtml(pu.name) + '</span><span class="msg-time">' + escHtml(parent.time) + '</span></div><div class="msg-text ep-render">' + escHtml(parent.text) + '</div></div>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:10px;">' + repHtml + '</div>' +
        '<div class="composer-box" style="margin-top:auto;">' +
          '<div class="composer-editor ep-render" id="threadEditor" contenteditable="true" role="textbox" spellcheck="false" data-placeholder="Reply in thread..."></div>' +
          '<div class="composer-bottom"><span class="composer-hint">Enter to reply</span><button type="button" class="send-btn" id="threadSendBtn">Reply &#9656;</button></div>' +
        '</div>';
      var sendThread = function() {
        var inp = $('threadEditor');
        var val = (inp.innerText || '').trim();
        if (!val) return;
        parent.thread = parent.thread || [];
        parent.thread.push({ user: 'marcus', time: formatNow(), text: val });
        playSend();
        renderFeed(false);
        renderDrawer();
      };
      $('threadSendBtn').addEventListener('click', sendThread);
      $('threadEditor').addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendThread(); }
      });
    }
  }

  document.querySelectorAll('.ep-btn').forEach(function(btn) {
    btn.addEventListener('click', function() { setLevel(btn.getAttribute('data-level'), true); });
  });
  $('sfxBtn').addEventListener('click', function() {
    state.sfx = !state.sfx;
    $('sfxBtn').innerHTML = state.sfx ? '&#128266;' : '&#128263;';
    if (state.sfx) playPop(640);
  });
  $('inspectBtn').addEventListener('click', function() {
    if (state.drawerMode === 'ascii') closeDrawer(); else openDrawer('ascii');
  });
  $('tabAscii').addEventListener('click', function() { openDrawer('ascii'); });
  $('liveFeatBadge').addEventListener('click', function() { openDrawer('ascii'); });
  $('drawerClose').addEventListener('click', closeDrawer);
  $('mobileMenuBtn').addEventListener('click', function() { setSidebarOpen(!$('sidebar').classList.contains('open')); });
  $('backdrop').addEventListener('click', function() { setSidebarOpen(false); });
  $('focusComposerBtn').addEventListener('click', function() { setSidebarOpen(false); $('composerEditor').focus(); });
  $('histBack').addEventListener('click', function() { if (state.histIdx > 0) { state.histIdx--; selectChannel(state.history[state.histIdx], false); } });
  $('histFwd').addEventListener('click', function() { if (state.histIdx < state.history.length - 1) { state.histIdx++; selectChannel(state.history[state.histIdx], false); } });
  $('searchInput').addEventListener('input', function(e) { state.search = e.target.value; renderFeed(false); });

  $('composerEditor').addEventListener('paste', function(e) {
    e.preventDefault();
    var text = (e.clipboardData || window.clipboardData).getData('text/plain');
    document.execCommand('insertText', false, text);
  });
  $('composerEditor').addEventListener('input', function() {
    updateSendBtn();
    var val = getComposerText();
    if (state.level !== 'off' && /[\s.!?,]$/.test(val)) playPop(540 + (val.length % 5) * 40);
  });
  $('composerEditor').addEventListener('keydown', function(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  });
  $('sendBtn').addEventListener('click', sendMessage);
  document.querySelectorAll('[data-insert]').forEach(function(btn) {
    btn.addEventListener('click', function() { typeIntoComposer(btn.getAttribute('data-insert')); });
  });

  // Keep iOS Safari header pinned cleanly when the virtual keyboard opens
  if (window.visualViewport) {
    var syncViewport = function() {
      document.documentElement.style.setProperty('--vvh', window.visualViewport.height + 'px');
      window.scrollTo(0, 0);
    };
    window.visualViewport.addEventListener('resize', syncViewport);
    window.visualViewport.addEventListener('scroll', syncViewport);
    syncViewport();
  }

  selectChannel('eng-standup', false);
  setLevel('mild', false);
})();
