(function () {
  'use strict';

  const STORAGE_KEY = 'campus-sleep-prototype-v1';
  const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const DAY_CHIPS = [[1, '一'], [2, '二'], [3, '三'], [4, '四'], [5, '五'], [6, '六'], [0, '日']];
  const ROUTES = ['home', 'tree', 'diary', 'records', 'school', 'settings'];
  const TREE_MOODS = {
    hug: { label: '需要抱抱', icon: 'hug' },
    study: { label: '学业压力', icon: 'feather' },
    friend: { label: '人际关系', icon: 'leaf' },
    night: { label: '深夜心事', icon: 'moon' },
    home: { label: '想家了', icon: 'home' },
    joy: { label: '小确幸', icon: 'sparkles' }
  };
  const TREE_AVATAR_ICONS = ['moon', 'leaf', 'sparkles', 'sunrise', 'hug', 'tree'];
  const DIARY_MOODS = {
    calm: { label: '平静', icon: 'leaf' },
    happy: { label: '开心', icon: 'sunrise' },
    lucky: { label: '小确幸', icon: 'sparkles' },
    sad: { label: '难过', icon: 'moon' },
    tired: { label: '疲惫', icon: 'bed' },
    missing: { label: '想念', icon: 'hug' }
  };
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const icon = (name, cls = '') => `<svg class="icon ${cls}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
  const pad2 = n => String(n).padStart(2, '0');
  const escapeHTML = value => String(value ?? '').replace(/[&<>'"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[ch]));
  const clone = value => JSON.parse(JSON.stringify(value));

  function addDays(date, amount) {
    const d = new Date(date);
    d.setDate(d.getDate() + amount);
    return d;
  }
  function startOfDay(date = new Date()) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
  }
  function dateKey(date) {
    const d = new Date(date);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }
  function sameDay(a, b) { return dateKey(a) === dateKey(b); }
  function toLocalInput(date) {
    const d = new Date(date);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }
  function clock(date) {
    const d = new Date(date);
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }
  function formatMonthDay(date) { const d = new Date(date); return isEN() ? new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(d) : `${d.getMonth() + 1}月${d.getDate()}日`; }
  function formatFullDate(date) { const d = new Date(date); return isEN() ? new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric' }).format(d) : `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`; }
  function formatDateTimeCN(date) { const d = new Date(date); return isEN() ? `${formatMonthDay(d)} ${clock(d)}` : `${d.getMonth() + 1}月${d.getDate()}日 ${clock(d)}`; }
  function durationMinutes(start, end) { return Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000); }
  function durationParts(minutes) {
    const safe = Math.max(0, Math.round(minutes));
    return { h: Math.floor(safe / 60), m: safe % 60 };
  }
  function formatDurationCN(minutes) {
    const { h, m } = durationParts(minutes);
    if (isEN()) {
      if (h && m) return `${h}h ${m}m`;
      if (h) return `${h}h`;
      return `${m}m`;
    }
    if (h && m) return `${h}小时${m}分钟`;
    if (h) return `${h}小时`;
    return `${m}分钟`;
  }
  function durationDisplay(minutes) {
    const { h, m } = durationParts(minutes);
    if (isEN()) return `${h}<small>h</small> ${pad2(m)}<small>m</small>`;
    return `${h}<small>小时</small> ${pad2(m)}<small>分</small>`;
  }
  function parseClock(value) {
    const [h, m] = String(value || '').split(':').map(Number);
    return { h, m, minutes: h * 60 + m };
  }
  function bedOffset(date) {
    const d = new Date(date);
    const mins = d.getHours() * 60 + d.getMinutes();
    return mins >= 720 ? mins - 1440 : mins;
  }
  function offsetDisplay(offset) {
    let mins = Math.round(offset) % 1440;
    if (mins < 0) mins += 1440;
    return `${pad2(Math.floor(mins / 60))}:${pad2(mins % 60)}`;
  }
  function htmlToMinutes(time) { return parseClock(time).minutes; }

  // Personal sleep diary ----------------------------------------------------
  const SLEEP_PATTERN = [
    [23 * 60 + 46, 7 * 60 + 8], [23 * 60 + 18, 7 * 60 + 12], [23 * 60 + 35, 7 * 60 + 6],
    [8, 7 * 60 + 32], [23 * 60 + 25, 7 * 60 + 15], [23 * 60 + 52, 7 * 60 + 42], [23 * 60 + 12, 6 * 60 + 55],
    [22, 7 * 60 + 48], [23 * 60 + 28, 7 * 60 + 22], [23 * 60 + 20, 7 * 60 + 3], [18, 7 * 60 + 38],
    [23 * 60 + 10, 6 * 60 + 50], [23 * 60 + 24, 7 * 60 + 30], [23 * 60 + 52, 7 * 60 + 18],
    [23 * 60 + 12, 6 * 60 + 33], [23 * 60 + 58, 6 * 60 + 54], [23 * 60 + 20, 7 * 60 + 1],
    [23 * 60 + 51, 6 * 60 + 36], [23 * 60 + 24, 7 * 60 + 1], [5, 7 * 60 + 2], [23 * 60 + 42, 6 * 60 + 59]
  ];

  function seedRecords() {
    const now = new Date();
    let latestWakeDay = startOfDay(now);
    if (now.getHours() < 9) latestWakeDay = addDays(latestWakeDay, -1);
    return SLEEP_PATTERN.map((pair, index) => {
      const wakeDay = addDays(latestWakeDay, index - (SLEEP_PATTERN.length - 1));
      const [bedMins, wakeMins] = pair;
      const bedAt = new Date(wakeDay);
      if (bedMins >= 720) bedAt.setDate(bedAt.getDate() - 1);
      bedAt.setHours(Math.floor(bedMins / 60), bedMins % 60, 0, 0);
      const wakeAt = new Date(wakeDay);
      wakeAt.setHours(Math.floor(wakeMins / 60), wakeMins % 60, 0, 0);
      return { id: `seed-${pad2(index + 1)}`, sleepAt: bedAt.toISOString(), wakeAt: wakeAt.toISOString(), source: 'demo', createdAt: wakeAt.toISOString() };
    });
  }

  function seedTreeholePosts() {
    const now = Date.now();
    const at = minutesAgo => new Date(now - minutesAgo * 60000).toISOString();
    const reply = (id, alias, tone, minutesAgo, content) => ({ id, alias, tone, content, createdAt: at(minutesAgo), isMine: false });
    return [
      {
        id: 'tree-seed-01', mood: 'hug', alias: '淋过雨的信纸', tone: 2, createdAt: at(38), hugCount: 146, huggedByMe: false, isMine: false,
        content: '今天答辩被老师说了好多问题，走出教学楼的时候眼泪一下就掉下来了。不想跟认识的人讲，怕他们担心，也怕显得自己很脆弱。可以给我一个抱抱吗？',
        replies: [
          reply('tree-reply-0101', '躲在云后面的星', 0, 27, '先抱抱你。答辩结束已经说明你熬过了最难的那一关，老师指出问题，是在帮你把作品打磨得更好，不是在否定你这个人。今晚先别复盘了，去吃点热的东西，睡一觉再慢慢改。'),
          reply('tree-reply-0102', '借你半颗糖', 4, 18, '想哭就哭一会儿吧，眼泪只是在替你把委屈放出来。你不需要每时每刻都很坚强。'),
          reply('tree-reply-0103', '晚风收信人', 1, 9, '送给你一句我很喜欢的话：“暂时没做好”不等于“我不够好”。抱抱你。')
        ]
      },
      {
        id: 'tree-seed-02', mood: 'night', alias: '凌晨一点的鲸', tone: 0, createdAt: at(86), hugCount: 218, huggedByMe: false, isMine: false,
        content: '明明已经很困了，还是舍不得闭上眼睛。好像只要不睡，明天就还不会来，这一点点夜晚的时间就还属于我。有人也是这样吗？',
        replies: [
          reply('tree-reply-0201', '数羊数到第一百只', 1, 61, '我也是。明明眼睛已经睁不开，还是舍不得关掉手机，好像这样就能多偷一点只属于自己的时间。今晚我们一起试着早十分钟放下，好吗？'),
          reply('tree-reply-0202', '月亮值班中', 3, 44, '你不是不想睡，可能只是白天太忙，还没来得及照顾自己。把手机放远一点，听首慢歌，晚安。')
        ]
      },
      {
        id: 'tree-seed-03', mood: 'study', alias: '靠窗第三桌', tone: 5, createdAt: at(190), hugCount: 98, huggedByMe: false, isMine: false,
        content: '期末周好像把所有人都变成了陀螺。今天在图书馆坐到闭馆，出来才发现自己一整天都没怎么说话。其实我不是怕挂科，我只是有点累了。',
        replies: [
          reply('tree-reply-0301', '把书合上的人', 2, 154, '看到你说一整天没怎么说话，突然很心疼。闭馆音乐响起的时候，我也常常觉得很空。你不是陀螺，你是一个会累的人，允许自己今晚早点回去洗个热水澡吧。'),
          reply('tree-reply-0302', '刚背完一页的人', 4, 123, '累了就歇一下，书不会跑。你已经在往前走了。')
        ]
      },
      {
        id: 'tree-seed-04', mood: 'joy', alias: '被煎蛋治愈的人', tone: 3, createdAt: at(300), hugCount: 327, huggedByMe: false, isMine: false,
        content: '今天在食堂，阿姨多给了我一个煎蛋，还笑着说“小姑娘瘦了”。虽然只是一件小事，但我开心了一下午。原来被陌生人惦记一下，也会这么暖。',
        replies: [
          reply('tree-reply-0401', '今天也吃到糖', 4, 273, '被这条治愈到了！阿姨的煎蛋是隐藏款温柔。'),
          reply('tree-reply-0402', '路过的干饭人', 1, 241, '以后我也要去那个窗口！祝你每天都能遇到这样的小好事。')
        ]
      },
      {
        id: 'tree-seed-05', mood: 'home', alias: '想念番茄鸡蛋面', tone: 4, createdAt: at(540), hugCount: 274, huggedByMe: false, isMine: false,
        content: '刚刚给妈妈打电话，她问我钱够不够花，我说够。挂掉之后突然特别想吃她做的番茄鸡蛋面。原来长大以后，想家是会突然袭来的。',
        replies: [
          reply('tree-reply-0501', '同款想家的人', 0, 498, '妈妈做的番茄鸡蛋面，好像总是多一层别的地方做不出来的味道。想她就给她发条微信吧，不用说想家，就说“妈，我今天吃了番茄鸡蛋面”。'),
          reply('tree-reply-0502', '宿舍楼下的橘猫', 3, 470, '抱抱。下次回家，一定要吃两大碗。')
        ]
      },
      {
        id: 'tree-seed-06', mood: 'friend', alias: '操场第三圈', tone: 1, createdAt: at(1560), hugCount: 119, huggedByMe: false, isMine: false,
        content: '室友们今晚都去聚餐了，其实她们叫了我，但我突然很想一个人待着，就说不舒服。现在一个人在操场走了三圈，有点孤单，又有点享受。我是不是很奇怪啊？',
        replies: [
          reply('tree-reply-0601', '喜欢独处的小蘑菇', 2, 1492, '一点都不奇怪。你可以喜欢室友，也可以需要一个人的空间，这两件事不冲突。下次可以试着说“我今天想自己待一会儿”，真实的你需要被照顾。'),
          reply('tree-reply-0602', '操场上的第七圈', 5, 1450, '一个人走三圈不是孤单，是你愿意陪自己待一会儿。')
        ]
      }
    ];
  }

  function defaultState() {
    return {
      profile: { name: '林小满', college: '新闻与传播学院', grade: '大二' },
      goals: { bedtime: '23:30', sleepHours: 7 },
      reminder: { enabled: true, time: '22:50', days: [1, 2, 3, 4, 5, 6, 0], lastFiredDate: null, snoozeUntil: null },
      activeSession: null,
      records: seedRecords(),
      treehole: { posts: seedTreeholePosts(), pendingEcho: null },
      preferences: { language: 'auto' }
    };
  }

  function loadState() {
    const fallback = defaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const saved = JSON.parse(raw);
      const savedTreehole = saved.treehole && Array.isArray(saved.treehole.posts) ? saved.treehole : fallback.treehole;
      return {
        ...fallback,
        ...saved,
        profile: { ...fallback.profile, ...(saved.profile || {}) },
        goals: { ...fallback.goals, ...(saved.goals || {}) },
        reminder: { ...fallback.reminder, ...(saved.reminder || {}) },
        records: Array.isArray(saved.records) ? saved.records : fallback.records,
        treehole: { ...fallback.treehole, ...savedTreehole },
        preferences: { ...fallback.preferences, ...(saved.preferences || {}) }
      };
    } catch (error) {
      console.warn('无法读取本地数据，已使用演示数据。', error);
      return fallback;
    }
  }

  let state = loadState();
  let currentLanguage = resolveLanguage();
  let schoolFilter = 'all';
  let showAllRecords = false;
  let treeFilter = 'all';
  let diaryEntries = [];
  let diaryReady = false;
  let diaryStorageError = false;
  let diaryFilter = 'all';
  let diaryDraftImages = [];
  let diaryEditingId = null;
  let diaryDraftGeneration = 0;
  let diaryProcessingImages = 0;
  const PILOT_TOKEN_KEY = 'campus-sleep-pilot-token-v1';
  let pilot = { checking: true, available: false, configured: false, user: null, posts: [], loading: false, error: null };
  let deferredInstallPrompt = null;
  let lastFocusedElement = null;

  // Interface language -----------------------------------------------------
  function resolveLanguage(preference = state.preferences && state.preferences.language) {
    if (preference === 'zh' || preference === 'en') return preference;
    const browserLanguage = (navigator.languages && navigator.languages[0]) || navigator.language || 'zh-CN';
    return String(browserLanguage).toLowerCase().startsWith('zh') ? 'zh' : 'en';
  }
  function isEN() { return currentLanguage === 'en'; }
  function L(zh, en) { return isEN() ? en : zh; }
  function weekdayName(value, short = true) {
    const index = value instanceof Date ? value.getDay() : (typeof value === 'number' ? value : new Date(value).getDay());
    const zh = WEEKDAYS[index];
    if (!isEN()) return zh;
    return short ? ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][index] : ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][index];
  }
  const EN_TEXT = (window.CAMPUS_SLEEP_I18N && window.CAMPUS_SLEEP_I18N.en) || {};
  const NO_TRANSLATE_SELECTOR = '[data-no-i18n], .tree-card-text, .tree-echo-text, .thread-original-text, .reply-main p, .diary-card-excerpt, .diary-read-body, .diary-content-field textarea, .tree-author-name strong, .thread-reply .reply-head strong';
  function translatePhrase(text) {
    if (!isEN() || !text || !/[\u3400-\u9fff]/.test(text)) return text;
    if (Object.prototype.hasOwnProperty.call(EN_TEXT, text)) return EN_TEXT[text];
    let value = text;
    // Dates, durations and counts assembled at runtime.
    value = value.replace(/^(\d{4})年(\d{1,2})月(\d{1,2})日$/g, (_, y, m, d) => `${new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(Number(y), Number(m) - 1, Number(d)))}`);
    value = value.replace(/^(\d{1,2})月(\d{1,2})日$/g, (_, m, d) => `${new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(2024, Number(m) - 1, Number(d)))}`);
    value = value.replace(/^(\d{1,2})月(\d{1,2})日 (\d{2}:\d{2})$/g, (_, m, d, time) => `${new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(2024, Number(m) - 1, Number(d)))} ${time}`);
    value = value.replace(/^(\d+)小时(\d+)分钟$/g, '$1h $2m').replace(/^(\d+)小时$/g, '$1h').replace(/^(\d+)分钟$/g, '$1m');
    value = value.replace(/^(\d+)分钟前$/g, '$1 min ago').replace(/^(\d+)小时前$/g, '$1h ago');
    value = value.replace(/^昨天 (\d{2}:\d{2})$/g, 'Yesterday $1');
    value = value.replace(/^周([一二三四五六日])$/g, (_, day) => ({ '一':'Mon','二':'Tue','三':'Wed','四':'Thu','五':'Fri','六':'Sat','日':'Sun' }[day]));
    value = value.replace(/^还可以添加 (\d+) 张，已先为你处理前面的照片$/g, 'You can add $1 more. The first photos are being prepared.');
    value = value.replace(/^(\d+) 张图片无法读取，请尝试 JPG、PNG 或 WebP 格式的图片$/g, '$1 photos could not be read. Try JPG, PNG or WebP files.');
    value = value.replace(/^已把 (\d+) 张照片放进日记$/g, 'Added $1 photos to your diary.');
    value = value.replace(/^已保存，将在 (\d{2}:\d{2}) 提醒你$/g, "Saved. We'll remind you at $1.");
    value = value.replace(/^目标已更新为 (\d{2}:\d{2}) 入睡、睡满 ([\d.]+) 小时$/g, 'Goals updated: bedtime $1, $2 hours of sleep.');
    return value;
  }
  function localizeDOM(root = document) {
    if (!root || !isEN()) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        if (['SCRIPT','STYLE','NOSCRIPT'].includes(parent.tagName)) return NodeFilter.FILTER_REJECT;
        if (parent.closest(NO_TRANSLATE_SELECTOR)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const original = node.nodeValue;
      const match = original.match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (!match || !match[2] || !/[\u3400-\u9fff]/.test(match[2])) return;
      const translated = translatePhrase(match[2]);
      if (translated !== match[2]) node.nodeValue = match[1] + translated + match[3];
    });
    if (root.querySelectorAll) root.querySelectorAll('[placeholder],[title],[aria-label]').forEach(el => {
      ['placeholder','title','aria-label'].forEach(attr => {
        const original = el.getAttribute(attr);
        if (!original || !/[\u3400-\u9fff]/.test(original)) return;
        const translated = translatePhrase(original);
        if (translated !== original) el.setAttribute(attr, translated);
      });
    });
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch (error) { toast('浏览器没有允许保存数据，本次修改仅在当前页面有效', 'info'); }
  }

  // Invite-only shared Tree Hollow pilot. Sleep records and diaries never use this API.
  function isSharedTree() { return pilot.available && Boolean(pilot.user); }
  function readPilotToken() { try { return localStorage.getItem(PILOT_TOKEN_KEY) || ''; } catch (_) { return ''; } }
  function writePilotToken(token) { try { if (token) localStorage.setItem(PILOT_TOKEN_KEY, token); else localStorage.removeItem(PILOT_TOKEN_KEY); } catch (_) { /* session still works */ } }
  async function pilotApi(path, { method = 'GET', body, token = readPilotToken() } = {}) {
    const headers = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;
    let response;
    try { response = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store' }); }
    catch (_) { const error = new Error('network'); error.code = 'network'; throw error; }
    let data = {};
    try { data = await response.json(); } catch (_) { /* non-JSON proxy errors */ }
    if (!response.ok) { const error = new Error(data.error || `http_${response.status}`); error.status = response.status; error.code = data.error || 'request_failed'; throw error; }
    return data;
  }
  function pilotErrorText(error) {
    const code = error && error.code ? error.code : 'request_failed';
    const messages = {
      invalid_invite: L('邀请码不正确，请检查后重试。', 'That invite code is not correct. Check it and try again.'),
      pilot_not_configured: L('共享树洞尚未完成部署配置，请联系试点管理员。', 'The shared Tree Hollow has not been configured yet. Contact the pilot administrator.'),
      rate_limited: L('操作有点频繁，请稍等一会儿再试。', 'That was a little too fast. Please wait a moment and try again.'),
      unauthorized: L('这份登录凭证已经失效，请重新输入邀请码。', 'This session is no longer valid. Please enter the invite code again.'),
      cannot_hug_own: L('把抱抱留给路过的朋友吧。', 'Save the hugs for other people.'),
      cannot_reply_to_own: L('不用给自己的心事回信，把温柔留给朋友吧。', 'No need to reply to your own post. Save that kindness for a friend.'),
      cannot_report_own: L('不需要举报自己的内容。', 'You do not need to report your own content.'),
      invalid_content_length: L('内容长度不符合要求，请检查后再试。', 'The content length is not valid. Check it and try again.'),
      not_found: L('这条内容已经不在了，可能被作者或管理员移除。', 'This content is no longer available. It may have been removed by its author or a moderator.'),
      network: L('暂时连接不上共享树洞，请检查网络后再试。', 'Could not reach the shared Tree Hollow. Check your connection and try again.')
    };
    return messages[code] || L('操作没有成功，请稍后再试。', 'That did not work. Please try again in a moment.');
  }
  async function refreshPilotPosts({ renderNow = true } = {}) {
    if (!pilot.available || !pilot.user) return;
    pilot.loading = true;
    try {
      const data = await pilotApi('/api/tree/posts');
      pilot.posts = Array.isArray(data.posts) ? data.posts : [];
      pilot.error = null;
    } catch (error) {
      if (error.status === 401) clearPilotSession();
      else pilot.error = error;
    } finally { pilot.loading = false; }
    if (renderNow && currentRoute() === 'tree' && !$('[data-layer="modal"]')) render();
  }
  function clearPilotSession() { writePilotToken(''); pilot.user = null; pilot.posts = []; }
  async function initPilotTree() {
    try {
      const response = await fetch('/api/health', { cache: 'no-store' });
      if (!response.ok) throw new Error('not_available');
      const health = await response.json();
      if (!health || !health.sharedTree) throw new Error('not_available');
      pilot.available = true;
      pilot.configured = Boolean(health.inviteConfigured);
      const token = readPilotToken();
      if (token) {
        try { const me = await pilotApi('/api/tree/me', { token }); pilot.user = me.user; await refreshPilotPosts({ renderNow: false }); }
        catch (error) { if (error.status === 401) clearPilotSession(); else pilot.error = error; }
      }
    } catch (_) { pilot.available = false; }
    finally { pilot.checking = false; if (currentRoute() === 'tree') render(); }
  }

  // Private diary storage: IndexedDB keeps text and locally compressed photos off localStorage's small quota.
  const DiaryStore = (() => {
    const DB_NAME = 'campus-sleep-private-diary';
    const STORE_NAME = 'entries';
    let opening = null;
    function open() {
      if (!('indexedDB' in window)) return Promise.reject(new Error('IndexedDB unavailable'));
      if (opening) return opening;
      opening = new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 1);
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            store.createIndex('createdAt', 'createdAt', { unique: false });
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error('Diary database error'));
      });
      return opening;
    }
    async function all() {
      const db = await open();
      return new Promise((resolve, reject) => {
        const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).getAll();
        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error || new Error('Unable to read diary'));
      });
    }
    async function put(entry) {
      const db = await open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(entry);
        tx.oncomplete = () => resolve(entry);
        tx.onerror = () => reject(tx.error || new Error('Unable to save diary'));
        tx.onabort = () => reject(tx.error || new Error('Diary save aborted'));
      });
    }
    async function remove(id) {
      const db = await open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error || new Error('Unable to delete diary'));
      });
    }
    async function clear() {
      const db = await open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error || new Error('Unable to clear diary'));
      });
    }
    return { all, put, remove, clear, resetConnection() { opening = null; } };
  })();

  async function loadDiaryEntries() {
    try {
      const stored = await DiaryStore.all();
      diaryEntries = stored.filter(entry => entry && entry.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      diaryStorageError = false;
    } catch (error) {
      console.warn('私密日记存储暂不可用', error);
      diaryStorageError = true;
    } finally {
      diaryReady = true;
      if (currentRoute() === 'diary') render();
    }
  }
  function sortedRecords() {
    return [...state.records].sort((a, b) => new Date(b.wakeAt) - new Date(a.wakeAt));
  }
  function recentRecords(count = 7) { return sortedRecords().slice(0, count).reverse(); }
  function goalMinutes() { return Math.round(Number(state.goals.sleepHours) * 60); }
  function targetBedOffset() { return bedOffsetFromClock(state.goals.bedtime); }
  function bedOffsetFromClock(time) {
    const mins = htmlToMinutes(time);
    return mins >= 720 ? mins - 1440 : mins;
  }
  function isLate(bedDate) { return bedOffset(bedDate) > targetBedOffset(); }
  function recordMetrics(records) {
    if (!records.length) return { count: 0, avgDuration: 0, avgBedOffset: null, avgBedtime: '--:--', compliance: 0, lateRate: 0, passed: 0, late: 0 };
    const durations = records.map(r => durationMinutes(r.sleepAt, r.wakeAt));
    const offsets = records.map(r => bedOffset(r.sleepAt));
    const avgDuration = durations.reduce((a, b) => a + b, 0) / records.length;
    const avgOffset = offsets.reduce((a, b) => a + b, 0) / records.length;
    const passed = durations.filter(d => d >= goalMinutes()).length;
    const late = records.filter(r => isLate(r.sleepAt)).length;
    return { count: records.length, avgDuration, avgBedOffset: avgOffset, avgBedtime: offsetDisplay(avgOffset), compliance: passed / records.length * 100, lateRate: late / records.length * 100, passed, late };
  }

  // Anonymous campus dataset (simulated for the prototype) -----------------
  const GRADE_META = {
    all: { label: '全校', short: '全校同学' },
    freshman: { label: '大一', short: '大一同学' },
    sophomore: { label: '大二', short: '大二同学' },
    junior: { label: '大三', short: '大三同学' },
    senior: { label: '大四', short: '大四同学' }
  };
  const SCHOOL_GRADES = {
    freshman: { sample: 1876, avgDuration: 421.4, avgBedOffset: -21, compliance: 48.6, lateRate: 54.3, bins: [4.2, 13.8, 33.4, 27.8, 15.2, 5.6], trend: { duration: 3.6, bedtime: -3, compliance: 1.8, late: -2.1 } },
    sophomore: { sample: 1754, avgDuration: 398.2, avgBedOffset: 3, compliance: 33.7, lateRate: 71.2, bins: [9.4, 20.5, 36.4, 22.1, 9.3, 2.3], trend: { duration: -4.1, bedtime: 6, compliance: -2.4, late: 2.8 } },
    junior: { sample: 1670, avgDuration: 405.6, avgBedOffset: -5, compliance: 40.2, lateRate: 64.8, bins: [6.1, 17.2, 36.5, 25.7, 11.8, 2.7], trend: { duration: 2.3, bedtime: -2, compliance: 0.7, late: -1.1 } },
    senior: { sample: 1542, avgDuration: 401.9, avgBedOffset: 8, compliance: 38.4, lateRate: 69.1, bins: [8.2, 19.4, 34.0, 24.4, 11.0, 3.0], trend: { duration: 1.2, bedtime: 1, compliance: 0.4, late: -0.8 } }
  };
  (function buildCampusTotals() {
    const keys = Object.keys(SCHOOL_GRADES);
    const total = keys.reduce((sum, key) => sum + SCHOOL_GRADES[key].sample, 0);
    const weighted = field => keys.reduce((sum, key) => sum + SCHOOL_GRADES[key][field] * SCHOOL_GRADES[key].sample, 0) / total;
    SCHOOL_GRADES.all = {
      sample: total, avgDuration: weighted('avgDuration'), avgBedOffset: weighted('avgBedOffset'),
      compliance: weighted('compliance'), lateRate: weighted('lateRate'),
      bins: SCHOOL_GRADES.freshman.bins.map((_, i) => weightedBins(i)), trend: { duration: 3.8, bedtime: -2, compliance: 1.1, late: -1.4 }
    };
    function weightedBins(index) { return keys.reduce((sum, key) => sum + SCHOOL_GRADES[key].bins[index] * SCHOOL_GRADES[key].sample, 0) / total; }
  })();
  const DIST_LABELS = ['<6h', '6–6.5h', '6.5–7h', '7–7.5h', '7.5–8h', '≥8h'];
  const SCHOOL_COLLEGES = [
    { name: '计算机学院', rates: { all: 49.2, freshman: 58.3, sophomore: 44.6, junior: 43.5, senior: 45.2 } },
    { name: '外国语学院', rates: { all: 46.8, freshman: 54.1, sophomore: 42.0, junior: 42.3, senior: 44.5 } },
    { name: '文学院', rates: { all: 44.6, freshman: 51.8, sophomore: 39.5, junior: 41.1, senior: 41.3 } },
    { name: '理学院', rates: { all: 41.3, freshman: 48.9, sophomore: 35.4, junior: 39.2, senior: 37.0 } },
    { name: '经济管理学院', rates: { all: 39.7, freshman: 46.3, sophomore: 33.0, junior: 36.8, senior: 35.4 } },
    { name: '工学院', rates: { all: 37.4, freshman: 43.7, sophomore: 30.1, junior: 36.2, senior: 34.0 } }
  ];

  // Shared fragments --------------------------------------------------------
  const HERO_ART = `
    <div class="hero-art" aria-hidden="true">
      <span class="hero-orbit"></span><span class="hero-orbit two"></span>
      <span class="hero-moon"></span>
      <span class="hero-cloud one"></span><span class="hero-cloud two"></span>
      <i class="hero-star s1 twinkle"></i><i class="hero-star s2"></i><i class="hero-star s3 twinkle"></i><i class="hero-star s4"></i>
    </div>`;

  function brandMark() { return `<span class="brand-mark">${icon('moon', 'fill')}</span>`; }
  function greetingWord() {
    const h = new Date().getHours();
    if (h < 5) return L('夜深了', 'Still awake');
    if (h < 11) return L('早上好', 'Good morning');
    if (h < 14) return L('中午好', 'Good afternoon');
    if (h < 18) return L('下午好', 'Good afternoon');
    return L('晚上好', 'Good evening');
  }
  function reminderDaysText(days) {
    const unique = [...new Set(days)].sort();
    if (unique.length === 7) return L('每天', 'Every day');
    if (unique.length === 5 && unique.every(d => d >= 1 && d <= 5)) return L('工作日', 'Weekdays');
    if (unique.length === 2 && unique.includes(0) && unique.includes(6)) return L('周末', 'Weekends');
    if (!unique.length) return L('未选择日期', 'No days selected');
    const order = [1, 2, 3, 4, 5, 6, 0];
    const selected = order.filter(d => unique.includes(d));
    if (isEN()) return selected.map(d => ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d]).join(', ');
    return selected.map(d => DAY_CHIPS.find(item => item[0] === d)[1]).map(d => d === '日' ? '周日' : `周${d}`).join('、');
  }
  function nextReminderDate(reminder, from = new Date()) {
    if (!reminder.enabled || !reminder.days.length) return null;
    const { h, m } = parseClock(reminder.time);
    for (let offset = 0; offset <= 7; offset += 1) {
      const candidate = addDays(startOfDay(from), offset);
      candidate.setHours(h, m, 0, 0);
      if (reminder.days.includes(candidate.getDay()) && candidate.getTime() > from.getTime()) return candidate;
    }
    return null;
  }
  function reminderCountHTML() {
    const reminder = state.reminder;
    if (!reminder.enabled) return L('提醒已关闭', 'Reminder off');
    const now = new Date();
    let target = reminder.snoozeUntil && new Date(reminder.snoozeUntil) > now ? new Date(reminder.snoozeUntil) : nextReminderDate(reminder, now);
    if (!target) return L('等待开启', 'Not scheduled');
    const minutes = Math.max(0, Math.ceil((target.getTime() - now.getTime()) / 60000));
    if (minutes <= 1) return L('马上<small>提醒</small>', 'Now<small>reminder</small>');
    const days = Math.floor(minutes / 1440);
    const hours = Math.floor((minutes % 1440) / 60);
    const mins = minutes % 60;
    if (days) return isEN() ? `${days}<small>d</small> ${pad2(hours)}<small>h</small>` : `${days}<small>天</small> ${pad2(hours)}<small>小时</small>`;
    if (hours) return isEN() ? `${pad2(hours)}<small>h</small> ${pad2(mins)}<small>min</small>` : `${pad2(hours)}<small>小时</small> ${pad2(mins)}<small>分钟</small>`;
    return isEN() ? `${mins}<small>min until reminder</small>` : `${mins}<small>分钟后提醒</small>`;
  }

  // Shell ------------------------------------------------------------------
  function sidebarHTML(route) {
    const items = [
      ['home', 'home', '今晚'], ['tree', 'tree', '树洞'], ['diary', 'book', '日记'], ['records', 'bed', '睡眠记录'], ['school', 'chart', '全校睡眠'], ['settings', 'bell', '提醒设置']
    ];
    return `<aside class="sidebar" aria-label="主导航">
      <a class="brand" href="#/home" aria-label="校园睡首页">${brandMark()}<span><span class="brand-name">校园睡</span><span class="brand-tag">Campus Sleep</span></span></a>
      <div class="nav-label">你的夜晚</div>
      <nav class="nav-list">${items.map(([key, ic, label]) => `<a class="nav-item ${route === key ? 'active' : ''}" href="#/${key}" ${route === key ? 'aria-current="page"' : ''}>${icon(ic)}<span>${label}</span></a>`).join('')}</nav>
      <div class="sidebar-spacer"></div>
      <div class="sidebar-goal"><div class="sidebar-goal-label">${icon('moon', 'fill')} 今晚的小目标</div><strong>${escapeHTML(state.goals.bedtime)}</strong><small>${L(`入睡 · 睡满 ${state.goals.sleepHours} 小时`, `Sleep by · ${state.goals.sleepHours}h goal`)}</small></div>
      <div class="profile-mini"><span class="avatar">${escapeHTML(state.profile.name.slice(0, 1))}</span><span><strong>${escapeHTML(state.profile.name)}</strong><span>${escapeHTML(translatePhrase(state.profile.grade))} · ${escapeHTML(translatePhrase(state.profile.college))}</span></span><span class="sidebar-version">0.1</span></div>
    </aside>`;
  }
  function topbarHTML() {
    return `<header class="topbar">
      <a class="mobile-brand" href="#/home">${brandMark()}<span>校园睡</span></a>
      <div class="top-context"><strong>学生端</strong><span class="dot"></span><span>数据仅保存在此设备</span></div>
      <div class="top-actions">
        <button class="lang-btn" type="button" data-action="open-language-modal" aria-label="${L('切换语言', 'Change language')}" title="${L('切换语言', 'Change language')}">${icon('globe')}<span>${isEN() ? 'EN' : '中文'}</span></button>
        <button class="install-btn" type="button" data-action="install-app" title="安装到桌面">${icon('download')}<span>安装到桌面</span></button>
        <button class="icon-btn has-dot" type="button" data-action="preview-reminder" aria-label="预览睡前提醒" title="预览提醒">${icon('bell')}</button>
        <button class="avatar top-avatar" type="button" data-action="go-settings" aria-label="打开提醒设置" title="${escapeHTML(state.profile.name)}">${escapeHTML(state.profile.name.slice(0, 1))}</button>
      </div>
    </header>`;
  }

  // Home -------------------------------------------------------------------
  function weekChartHTML(records) {
    if (!records.length) return `<div class="records-empty"><div class="soft-icon">${icon('bed')}</div><h3>${L('还没有睡眠记录', 'No sleep entries yet')}</h3><p>${L('记录第一晚后，这里会出现你的睡眠节奏。', 'Log your first night and your sleep rhythm will appear here.')}</p></div>`;
    const goal = goalMinutes();
    const todayKey = dateKey(new Date());
    const bars = records.map(record => {
      const duration = durationMinutes(record.sleepAt, record.wakeAt);
      const under = duration < goal;
      const late = isLate(record.sleepAt);
      const height = Math.max(5, Math.min(100, duration / 540 * 100));
      return `<div class="chart-col" title="${formatMonthDay(record.wakeAt)}: ${formatDurationCN(duration)}">
        <div class="chart-bar ${under ? 'under' : ''} ${late ? 'late' : ''}" style="height:${height.toFixed(1)}%"><span class="bar-tip">${formatDurationCN(duration)}</span></div>
      </div>`;
    }).join('');
    const labels = records.map(record => `<span class="${sameDay(record.wakeAt, new Date()) || dateKey(record.wakeAt) === todayKey ? 'today' : ''}">${sameDay(record.wakeAt, new Date()) ? L('今天', 'Today') : weekdayName(record.wakeAt)}</span>`).join('');
    const passed = records.filter(r => durationMinutes(r.sleepAt, r.wakeAt) >= goal).length;
    const late = records.filter(r => isLate(r.sleepAt)).length;
    return `<div class="week-chart" role="img" aria-label="${L(`最近 ${records.length} 晚睡眠时长柱状图`, `Sleep duration bar chart for the last ${records.length} nights`)}">
      <div class="chart-y" aria-hidden="true"><span>9h</span><span>6h</span><span>3h</span><span>0h</span></div>
      <div class="chart-plot">
        <i class="chart-grid-line" style="bottom:66.667%"></i><i class="chart-grid-line" style="bottom:33.333%"></i><i class="chart-grid-line zero" style="bottom:0"></i>
        <div class="goal-line" style="bottom:${Math.min(100, goal / 540 * 100).toFixed(2)}%"><span>${L(`目标 ${state.goals.sleepHours}h`, `Goal ${state.goals.sleepHours}h`)}</span></div>
        <div class="chart-bars">${bars}</div>
      </div>
    </div><div class="chart-x" aria-hidden="true">${labels}</div>
    <div class="chart-note"><span><strong>${L(`${passed} / ${records.length} 晚`, `${passed} / ${records.length} nights`)}</strong> ${L('睡满目标时长', 'met the duration goal')}</span><span>${late ? L(`${late} 晚晚睡 · 圆点表示晚于 ${escapeHTML(state.goals.bedtime)}`, `${late} late ${late === 1 ? 'night' : 'nights'} · dot = after ${escapeHTML(state.goals.bedtime)}`) : L(`全部在 ${escapeHTML(state.goals.bedtime)} 前入睡`, `All bedtimes by ${escapeHTML(state.goals.bedtime)}`)}</span></div>`;
  }

  function lastNightHTML(record) {
    if (!record) {
      return `<section class="card last-card empty-last"><div class="soft-icon">${icon('bed')}</div><h3 class="card-title" style="margin-top:14px">${L('第一晚，从今晚开始', 'Start with tonight')}</h3><p>${L('还没有睡眠记录，补记或开始一次入睡打卡都可以。', 'No sleep entries yet. Log last night or start a bedtime check-in tonight.')}</p><button class="btn btn-ghost btn-sm" type="button" data-action="add-record">${icon('plus')} ${L('补记一晚', 'Add a night')}</button></section>`;
    }
    const duration = durationMinutes(record.sleepAt, record.wakeAt);
    const met = duration >= goalMinutes();
    const late = isLate(record.sleepAt);
    const gap = Math.abs(duration - goalMinutes());
    let note;
    const lateMinutes = Math.max(1, Math.round(bedOffset(record.sleepAt) - targetBedOffset()));
    if (isEN()) {
      if (met && !late) note = `You slept enough and stuck to your plan. <strong>This is a great night.</strong>`;
      else if (met && late) note = `You slept enough, but went to bed <strong>${lateMinutes} minutes</strong> past your target. Try putting your phone down a little earlier tonight.`;
      else if (!met && !late) note = `You went to bed on time; you were just <strong>${gap} minutes</strong> short of your duration goal. Give sleep a little more room tonight.`;
      else note = `This night was <strong>${gap} minutes</strong> short of your duration goal and bedtime ran a little late. That is okay — tonight is a fresh start.`;
    } else {
      if (met && !late) note = `睡够了，也按计划休息。<strong>这就是理想的一晚。</strong>`;
      else if (met && late) note = `睡眠时长够了，但入睡比目标晚了 <strong>${lateMinutes} 分钟</strong>。今晚试着早一点放下手机。`;
      else if (!met && !late) note = `你按时躺下了，只是睡眠还差 <strong>${gap} 分钟</strong>达到目标。今晚给睡眠多留一点时间。`;
      else note = `这一晚时长差 <strong>${gap} 分钟</strong>达标，入睡也晚了一些。没关系，今晚重新开始。`;
    }
    return `<section class="card last-card">
      <div class="last-top"><div class="soft-icon">${icon('bed')}</div><span class="pill pill-muted">${formatMonthDay(record.wakeAt)} · ${L('最近一次', 'Latest night')}</span></div>
      <div class="last-duration">${durationDisplay(duration)}</div>
      <div class="last-time">${icon('sunrise')} ${L(`${clock(record.sleepAt)} 入睡`, `Asleep ${clock(record.sleepAt)}`)} <span>—</span> ${L(`${clock(record.wakeAt)} 醒来`, `Awake ${clock(record.wakeAt)}`)}</div>
      <div class="last-tags"><span class="pill ${met ? 'pill-good' : 'pill-warm'}">${icon(met ? 'check' : 'clock')} ${met ? L('时长达标', 'Duration met') : (duration >= goalMinutes() - 30 ? L('差一点达标', 'Almost there') : L('时长未达标', 'Below duration goal'))}</span><span class="pill ${late ? 'pill-warm' : 'pill-cool'}">${icon(late ? 'clock' : 'check')} ${late ? L('晚于目标入睡', 'Late bedtime') : L('按时入睡', 'On time')}</span></div>
      <p class="last-note">${note}</p>
    </section>`;
  }

  function homeView() {
    const now = new Date();
    const recent = recentRecords(7);
    const latest = sortedRecords()[0];
    const active = state.activeSession;
    const reminder = state.reminder;
    const dayText = `${formatFullDate(now)} · ${weekdayName(now, !isEN())}`;
    let hero;
    if (active) {
      const started = new Date(active.startedAt);
      hero = `<section class="checkin-card is-sleeping">${HERO_ART}
        <div class="checkin-copy"><div class="sleep-timer"><i class="pulse-dot"></i><span data-elapsed>${L('正在计算入睡时长', 'Calculating sleep duration')}</span></div><h2>${L('这一晚，正在被好好记录。', 'This night is being safely recorded.')}</h2><p class="hero-sub">${L(`${clock(started)} 开始入睡。明早醒来后，点一下「我醒了」，我们会替你算好这一晚睡了多久。`, `Asleep since ${clock(started)}. When you wake up, tap “I'm awake” and we will calculate how long you slept.`)}</p></div>
        <div class="hero-bottom"><div class="hero-action-wrap"><button class="btn btn-warm hero-main-btn" type="button" data-action="wake">${icon('sunrise')} ${L('我醒了', "I'm awake")}</button></div><div class="hero-meta"><span>${icon('moon', 'fill')} ${L(`${escapeHTML(state.goals.bedtime)} 前入睡目标`, `Bedtime goal ${escapeHTML(state.goals.bedtime)}`)}</span><span>${icon('clock')} ${L(`睡满 ${state.goals.sleepHours} 小时`, `${state.goals.sleepHours}h sleep goal`)}</span></div></div>
      </section>`;
    } else {
      hero = `<section class="checkin-card">${HERO_ART}
        <div class="checkin-copy"><div class="hero-kicker">${icon('sparkles', 'fill')} ${L('TONIGHT · 今晚的睡眠约定', "TONIGHT · YOUR SLEEP PROMISE")}</div><h2>${L('把今天，<br>好好睡过去。', 'Let today go,<br>and sleep well.')}</h2><p class="hero-sub">${L('睡前点一下「准备入睡」，明早醒来再点「我醒了」。每一次记录，都在帮你看见自己的睡眠节奏。', 'Tap “Get ready for bed” at night, then “I\'m awake” in the morning. Every entry helps you understand your own sleep rhythm.')}</p></div>
        <div class="hero-bottom"><div class="hero-action-wrap"><button class="btn btn-warm hero-main-btn" type="button" data-action="start-sleep">${icon('moon', 'fill')} ${L('准备入睡', 'Get ready for bed')}</button></div><div class="hero-meta"><span>${icon('moon', 'fill')} ${L(`${escapeHTML(state.goals.bedtime)} 前入睡`, `Bed before ${escapeHTML(state.goals.bedtime)}`)}</span><span>${icon('clock')} ${L(`睡满 ${state.goals.sleepHours} 小时`, `${state.goals.sleepHours}h sleep goal`)}</span></div><div class="hero-time"><span>${L('现在', 'Now')}</span><strong data-live-clock>${clock(now)}</strong></div></div>
      </section>`;
    }
    const reminderCard = `<section class="reminder-card" aria-label="睡前提醒">
      <div class="reminder-head"><div class="reminder-label">${icon('bell')} 睡前提醒</div><div class="reminder-bell">${icon('bell')}</div></div>
      <div class="reminder-content"><div class="small-label">${reminder.enabled ? L('距离下次提醒还有', 'Next reminder in') : L('今晚的睡前提醒', "Tonight's bedtime reminder")}</div><div class="reminder-count" data-reminder-count>${reminderCountHTML()}</div><div class="reminder-time-row">${icon('clock')} ${reminder.enabled ? L(`${reminderDaysText(reminder.days)} ${escapeHTML(reminder.time)} 提醒`, `${reminderDaysText(reminder.days)} at ${escapeHTML(reminder.time)}`) : L('提醒已关闭，今晚也要早点休息', 'Reminders are off. Rest early tonight anyway.')}</div></div>
      <div class="reminder-foot"><span class="${reminder.enabled ? 'badge-on' : 'badge-off'}">${reminder.enabled ? '已开启' : '已关闭'}</span><button class="reminder-settings-link" type="button" data-action="go-settings" aria-label="调整睡前提醒">${icon('settings')}</button></div>
    </section>`;
    return `<div class="page home-page">
      <div class="page-heading"><div><div class="eyebrow">GOOD NIGHT, GOOD TOMORROW</div><h1>${isEN() ? `${greetingWord()}, ${escapeHTML(state.profile.name)}` : `${greetingWord()}，${escapeHTML(state.profile.name)}`}</h1><p>${L(`${dayText}。今晚也为自己，留一段安稳的睡眠。`, `${dayText}. Make a little room for restful sleep tonight.`)}</p></div><div class="heading-date"><strong>${pad2(now.getDate())}</strong><span>${isEN() ? new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(now) + ` · ${weekdayName(now)}` : `${now.getFullYear()}年${now.getMonth() + 1}月 · ${weekdayName(now)}`}</span></div></div>
      <div class="hero-grid">${hero}${reminderCard}</div>
      <div class="section-head"><div><h2>你的睡眠节奏</h2><p>最近 7 晚的时长与入睡情况</p></div><button class="text-link" type="button" data-route-link="records">查看全部记录 ${icon('arrow-right')}</button></div>
      <div class="home-lower"><section class="card week-card"><div class="card-top"><div><h3 class="card-title">近 7 晚睡眠时长</h3><p class="card-desc">柱子越高，睡眠越充足</p></div><div class="legend"><span><i></i>时长达标</span><span class="under"><i></i>未达目标</span></div></div>${weekChartHTML(recent)}</section>${lastNightHTML(latest)}</div>
    </div>`;
  }

  // Records ----------------------------------------------------------------
  function personalMetricCards(metrics) {
    return `<div class="metrics-grid records-summary">
      <div class="card mini-stat"><span class="metric-icon indigo">${icon('bed')}</span><div><span>平均睡眠时长</span><strong>${metrics.count ? durationDisplay(metrics.avgDuration) : '--'}</strong></div></div>
      <div class="card mini-stat"><span class="metric-icon apricot">${icon('moon', 'fill')}</span><div><span>平均入睡时间</span><strong>${metrics.avgBedtime}</strong></div></div>
      <div class="card mini-stat"><span class="metric-icon sage">${icon('check')}</span><div><span>睡眠达标率</span><strong>${metrics.compliance.toFixed(0)}<small>%</small></strong></div></div>
      <div class="card mini-stat"><span class="metric-icon gold">${icon('clock')}</span><div><span>晚睡比例</span><strong>${metrics.lateRate.toFixed(0)}<small>%</small></strong></div></div>
    </div>`;
  }
  function recordRowHTML(record) {
    const duration = durationMinutes(record.sleepAt, record.wakeAt);
    const met = duration >= goalMinutes();
    const late = isLate(record.sleepAt);
    return `<div class="record-row" data-record-id="${escapeHTML(record.id)}">
      <div class="record-date"><strong>${formatMonthDay(record.wakeAt)}</strong><span>${weekdayName(record.wakeAt)} · ${L('醒来日', 'Wake date')}</span></div>
      <div class="record-time bed">${icon('moon', 'fill')} ${clock(record.sleepAt)}</div>
      <div class="record-time wake">${icon('sunrise')} ${clock(record.wakeAt)}</div>
      <div class="record-duration">${durationParts(duration).h}<span style="font-size:10px;color:var(--muted);font-family:var(--font);margin:0 1px">h</span>${pad2(durationParts(duration).m)}<span style="font-size:10px;color:var(--muted);font-family:var(--font);margin-left:1px">m</span></div>
      <div class="record-status"><span class="pill ${met ? 'pill-good' : 'pill-warm'}">${met ? L('时长达标', 'Goal met') : L('未达时长', 'Below goal')}</span><span class="pill ${late ? 'pill-warm' : 'pill-cool'}">${late ? L('晚睡', 'Late') : L('按时', 'On time')}</span></div>
      <div class="record-actions"><button class="row-btn" type="button" data-action="edit-record" data-id="${escapeHTML(record.id)}" aria-label="${L(`编辑 ${formatMonthDay(record.wakeAt)} 的记录`, `Edit entry for ${formatMonthDay(record.wakeAt)}`)}" title="${L('编辑', 'Edit')}">${icon('edit')}</button><button class="row-btn danger" type="button" data-action="delete-record" data-id="${escapeHTML(record.id)}" aria-label="${L(`删除 ${formatMonthDay(record.wakeAt)} 的记录`, `Delete entry for ${formatMonthDay(record.wakeAt)}`)}" title="${L('删除', 'Delete')}">${icon('trash')}</button></div>
    </div>`;
  }
  function recordsView() {
    const all = sortedRecords();
    const last7 = recentRecords(7);
    const metrics = recordMetrics(last7);
    const shown = showAllRecords ? all : all.slice(0, 7);
    const history = all.length ? `${shown.map(recordRowHTML).join('')}${all.length > 7 ? `<div class="history-more"><button class="text-link" type="button" data-action="toggle-history">${showAllRecords ? L('收起记录', 'Collapse entries') : L(`查看全部 ${all.length} 晚`, `View all ${all.length} nights`)} ${icon(showAllRecords ? 'arrow-up' : 'arrow-down')}</button></div>` : ''}` : `<div class="records-empty"><div class="soft-icon">${icon('bed')}</div><h3>${L('还没有睡眠记录', 'No sleep entries yet')}</h3><p>${L('从补记昨晚开始，慢慢看见自己的睡眠变化。', 'Start by logging last night and notice how your sleep changes.')}</p><button class="btn btn-primary btn-sm" type="button" data-action="add-record">${icon('plus')} ${L('补记第一晚', 'Log your first night')}</button></div>`;
    return `<div class="page records-page">
      <div class="page-heading"><div><div class="eyebrow">SLEEP DIARY</div><h1>睡眠记录</h1><p>每一晚都算数。回看节奏，也看见自己一点点变好的样子。</p></div><button class="btn btn-primary" type="button" data-action="add-record">${icon('plus')} 补记一晚</button></div>
      ${personalMetricCards(metrics)}
      <section class="card records-trend"><div class="card-top"><div><h3 class="card-title">近 7 晚睡眠时长</h3><p class="card-desc">${L(`虚线是你的目标：每晚 ${state.goals.sleepHours} 小时`, `The dashed line is your goal: ${state.goals.sleepHours} hours a night`)}</p></div><div class="legend"><span><i></i>时长达标</span><span class="under"><i></i>未达目标</span></div></div>${weekChartHTML(last7)}</section>
      <section class="card history-card"><div class="history-head"><div><h3 class="card-title">全部记录 <span class="history-count">${all.length}</span></h3><p class="card-desc">时长按醒来时间减入睡时间计算</p></div><button class="text-link" type="button" data-action="add-record">${icon('plus')} 手动补记</button></div>${history}</section>
    </div>`;
  }

  // Campus -----------------------------------------------------------------
  function trendHTML(delta, type) {
    const good = (type === 'bedtime' || type === 'late') ? delta <= 0 : delta >= 0;
    const abs = Math.abs(delta).toFixed(type === 'duration' || type === 'bedtime' ? 0 : 1);
    const arrow = delta >= 0 ? 'up' : 'down';
    let label;
    if (isEN()) {
      if (type === 'duration') label = `${delta >= 0 ? '+' : '−'}${abs} min vs last week`;
      else if (type === 'bedtime') label = `${delta <= 0 ? 'Earlier' : 'Later'} ${abs} min`;
      else label = `${delta >= 0 ? '+' : '−'}${abs}% vs last week`;
    } else {
      if (type === 'duration') label = `较上周 ${delta >= 0 ? '+' : '−'}${abs} 分钟`;
      else if (type === 'bedtime') label = `${delta <= 0 ? '早' : '晚'} ${abs} 分钟`;
      else label = `较上周 ${delta >= 0 ? '+' : '−'}${abs}%`;
    }
    return `<span class="metric-trend ${good ? 'good' : 'bad'}" title="${L('与上周相比', 'Compared with last week')}">${icon('arrow-' + arrow)}${label}</span>`;
  }
  function insightsFor(data, filterKey) {
    const avgText = formatDurationCN(data.avgDuration);
    const gap = Math.round(420 - data.avgDuration);
    let title;
    if (isEN()) {
      if (data.compliance < 38) title = 'Seven hours of sleep is not easy for everyone.';
      else if (data.compliance < 46) title = 'A little more sleep would go a long way.';
      else title = 'Earlier nights are starting to take root.';
    } else {
      if (data.compliance < 38) title = '睡满 7 小时，对大家来说并不容易。';
      else if (data.compliance < 46) title = '离好好睡觉，还差一小步。';
      else title = '早睡的习惯，正在慢慢长出来。';
    }
    const item1 = isEN() ? (gap > 0 ? `Students slept <strong>${avgText}</strong> a night on average, <strong>${gap} minutes</strong> short of seven hours.` : `Students slept <strong>${avgText}</strong> a night on average, just over the seven-hour mark.`) : (gap > 0 ? `平均每晚睡了 <strong>${avgText}</strong>，距离 7 小时还差 <strong>${gap} 分钟</strong>。` : `平均每晚睡了 <strong>${avgText}</strong>，已经越过 7 小时这条线。`);
    const item2 = isEN() ? `Average bedtime was <strong>${offsetDisplay(data.avgBedOffset)}</strong>, and <strong>${data.lateRate.toFixed(1)}%</strong> fell asleep after 23:30.` : `平均入睡时间为 <strong>${offsetDisplay(data.avgBedOffset)}</strong>，<strong>${data.lateRate.toFixed(1)}%</strong> 的同学晚于 23:30 入睡。`;
    let item3;
    if (filterKey === 'all') {
      const entries = Object.keys(GRADE_META).filter(k => k !== 'all').map(k => ({ key: k, ...SCHOOL_GRADES[k] }));
      const bestDuration = [...entries].sort((a, b) => b.avgDuration - a.avgDuration)[0];
      const worstDuration = [...entries].sort((a, b) => a.avgDuration - b.avgDuration)[0];
      const bestLabel = translatePhrase(GRADE_META[bestDuration.key].label);
      const worstLabel = translatePhrase(GRADE_META[worstDuration.key].label);
      item3 = isEN() ? `Across year groups, <strong>${bestLabel} students slept the longest</strong> (${formatDurationCN(bestDuration.avgDuration)}), while ${worstLabel} students slept the least (${formatDurationCN(worstDuration.avgDuration)}).` : `各年级里，<strong>${bestLabel}平均睡得最久</strong>（${formatDurationCN(bestDuration.avgDuration)}），${worstLabel}最短（${formatDurationCN(worstDuration.avgDuration)}）。`;
    } else {
      const label = translatePhrase(GRADE_META[filterKey].label);
      item3 = isEN() ? `Among ${label} students, <strong>${data.compliance.toFixed(1)}%</strong> got seven hours of sleep — about <strong>${Math.round(data.compliance / 10)} in 10</strong> met the duration goal.` : `在${label}同学中，<strong>${data.compliance.toFixed(1)}%</strong> 睡满 7 小时；每 10 人中约有 <strong>${Math.round(data.compliance / 10)} 人</strong>达到时长目标。`;
    }
    return { title, items: [item1, item2, item3] };
  }
  function schoolView() {
    const data = SCHOOL_GRADES[schoolFilter];
    const meta = GRADE_META[schoolFilter];
    const groupName = isEN() ? { all: 'students across campus', freshman: 'first-year students', sophomore: 'second-year students', junior: 'third-year students', senior: 'final-year students' }[schoolFilter] : meta.short;
    const groupShort = isEN() ? { all: 'All years', freshman: 'Year 1', sophomore: 'Year 2', junior: 'Year 3', senior: 'Year 4' }[schoolFilter] : meta.label;
    const duration = durationParts(Math.round(data.avgDuration));
    const maxBin = Math.max(...data.bins);
    const colorClasses = ['warm', 'warm', 'gold', 'sage', 'sage', 'sage'];
    const distribution = data.bins.map((value, index) => `<div class="dist-col"><div class="dist-plot"><div class="dist-bar ${colorClasses[index]}" style="height:${Math.max(4, value / maxBin * 82).toFixed(1)}%"><span class="dist-pct">${value.toFixed(1)}%</span></div></div><span class="dist-label">${DIST_LABELS[index]}</span></div>`).join('');
    const insights = insightsFor(data, schoolFilter);
    const rankings = SCHOOL_COLLEGES.map(college => ({ name: college.name, value: college.rates[schoolFilter] })).sort((a, b) => b.value - a.value);
    const underSixHalf = data.bins[0] + data.bins[1];
    return `<div class="page school-page">
      <div class="page-heading"><div><div class="eyebrow">CAMPUS PULSE</div><h1>全校睡眠概览</h1><p>把一个人的晚安，变成一群人的睡眠画像。这里只展示匿名汇总。</p></div><div class="heading-date"><strong>07:00</strong><span>今日汇总 · 演示数据</span></div></div>
      <section class="school-hero"><div class="school-hero-copy"><span>${icon('shield')} ${L('匿名汇总 · 近 7 天 · 模拟数据集', 'Anonymous totals · Last 7 days · Simulated dataset')}</span><strong>${isEN() ? `${groupName[0].toUpperCase() + groupName.slice(1)} slept ${formatDurationCN(data.avgDuration)} a night on average` : `${groupName}平均每晚睡了 ${formatDurationCN(data.avgDuration)}`}</strong><small>${L(`基于 ${data.sample.toLocaleString('zh-CN')} 条匿名睡眠记录，仅用于体验原型。`, `Based on ${data.sample.toLocaleString('en-US')} anonymous sleep records. Simulated for this prototype.`)}</small></div><div class="filter-group" role="group" aria-label="${L('按年级筛选', 'Filter by year')}">${Object.keys(GRADE_META).map(key => `<button class="filter-btn ${schoolFilter === key ? 'active' : ''}" type="button" data-action="filter-grade" data-grade="${key}" aria-pressed="${schoolFilter === key}">${translatePhrase(GRADE_META[key].label)}</button>`).join('')}</div></section>
      <div class="metrics-grid">
        <article class="metric-card"><div class="metric-top"><span class="metric-icon indigo">${icon('bed')}</span>${trendHTML(data.trend.duration, 'duration')}</div><div class="metric-label">${L('平均睡眠时长', 'Average sleep duration')}</div><div class="metric-value"><span>${duration.h}</span><small>${L('小时', ' hrs')}</small> ${duration.m}<small>${L('分', ' min')}</small></div><div class="metric-foot">${L('每晚实际睡眠时间 · <b>目标 7 小时</b>', 'Actual time asleep per night · <b>Goal: 7 hours</b>')}</div></article>
        <article class="metric-card"><div class="metric-top"><span class="metric-icon apricot">${icon('moon', 'fill')}</span>${trendHTML(data.trend.bedtime, 'bedtime')}</div><div class="metric-label">${L('平均入睡时间', 'Average bedtime')}</div><div class="metric-value">${offsetDisplay(data.avgBedOffset)}</div><div class="metric-foot">${L('按每位同学的入睡时刻取平均 · <b>目标 23:30</b>', 'Average time students fall asleep · <b>Target: 23:30</b>')}</div></article>
        <article class="metric-card"><div class="metric-top"><span class="metric-icon sage">${icon('check')}</span>${trendHTML(data.trend.compliance, 'rate')}</div><div class="metric-label">${L('睡眠达标率', 'Sleep goal rate')}</div><div class="metric-value">${data.compliance.toFixed(1)}<small>%</small></div><div class="metric-foot">${L('睡满 <b>7 小时</b> 的同学占比', 'Share of students getting <b>7 hours</b> of sleep')}</div></article>
        <article class="metric-card"><div class="metric-top"><span class="metric-icon gold">${icon('clock')}</span>${trendHTML(data.trend.late, 'late')}</div><div class="metric-label">${L('晚睡比例', 'Late bedtime rate')}</div><div class="metric-value">${data.lateRate.toFixed(1)}<small>%</small></div><div class="metric-foot">${L('晚于 <b>23:30</b> 入睡的同学占比', 'Share of students asleep after <b>23:30</b>')}</div></article>
      </div>
      <div class="school-grid">
        <section class="card distribution-card"><div class="card-top"><div><h3 class="card-title">${L('睡眠时长分布', 'Sleep duration distribution')}</h3><p class="card-desc">${L(`${groupName}的夜晚，大多落在哪一段？`, `Where do ${groupName}' nights usually fall?`)}</p></div><span class="sample-chip">${icon('shield')} ${L(`${data.sample.toLocaleString('zh-CN')} 条匿名记录`, `${data.sample.toLocaleString('en-US')} anonymous records`)}</span></div><div class="dist-wrap"><div class="dist-chart" role="img" aria-label="${L(`${meta.label}睡眠时长分布`, `Sleep duration distribution for ${groupShort}`)}">${distribution}</div></div><div class="dist-foot"><span>${L(`<strong>${data.compliance.toFixed(1)}%</strong> 的同学睡满 7 小时`, `<strong>${data.compliance.toFixed(1)}%</strong> of students get 7 hours of sleep`)}</span><span>${L(`<strong>${underSixHalf.toFixed(1)}%</strong> 的同学睡了不到 6.5 小时`, `<strong>${underSixHalf.toFixed(1)}%</strong> sleep less than 6.5 hours`)}</span></div></section>
        <aside class="insight-card"><div class="insight-head">${icon('sparkles')} ${L('数据里的晚安启示', 'What the data says about rest')}</div><h3>${insights.title}</h3><div class="insights">${insights.items.map((item, i) => `<div class="insight-item"><span class="insight-num">0${i + 1}</span><p>${item}</p></div>`).join('')}</div></aside>
      </div>
      <div class="school-grid">
        <section class="card ranking-card"><div class="card-top"><div><h3 class="card-title">${L('各学院睡眠达标率', 'Sleep goal rate by college')}</h3><p class="card-desc">${L(`${schoolFilter === 'all' ? '全校各学院对比' : `${meta.label}同学中的学院对比`} · 按达标率从高到低`, `How ${groupShort === 'All years' ? 'colleges compare across campus' : `${groupShort} students compare by college`} · Highest goal rate first`)}</p></div><span class="sample-chip">${L('睡满 7 小时', '7+ hours of sleep')}</span></div><div class="ranking-list">${rankings.map((item, i) => `<div class="rank-row"><span class="rank-no">${i + 1}</span><span class="rank-name">${escapeHTML(translatePhrase(item.name))}</span><div class="rank-track"><div class="rank-fill" style="--w:${Math.min(100, item.value)}%"></div></div><span class="rank-val">${item.value.toFixed(1)}%</span></div>`).join('')}</div><p class="rank-note">${L('达标率 = 睡眠时长达到 7 小时的同学占比。排名仅用于展示学院汇总差异，不对个人进行评价。', 'Goal rate = share of students getting at least 7 hours of sleep. The ranking only shows differences between college totals and is not a judgment of individuals.')}</p></section>
        <section class="card privacy-card"><div class="privacy-icon">${icon('shield')}</div><div><h3>${L('只看见群体，不打扰个体', 'See the group. Protect the individual.')}</h3><p>${L('全校页面只展示去标识化的汇总结果，不出现姓名、学号或可定位到个人的作息明细；样本少于 10 人的分组不会生成统计，避免通过小样本反推个人。', 'Campus view shows de-identified totals only. No names, student IDs or identifiable sleep schedules appear. Groups with fewer than 10 responses are not reported, so individuals cannot be inferred from small samples.')}</p></div><div class="privacy-tags"><span>${L('匿名汇总', 'Anonymous totals')}</span><span>${L('不展示个人', 'No individual data')}</span><span>${L('小样本隐藏', 'Small groups hidden')}</span></div></section>
      </div>
    </div>`;
  }

  // Tree hollow -------------------------------------------------------------
  function treeRelativeTime(value) {
    const then = new Date(value);
    const diff = Math.max(0, Date.now() - then.getTime());
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return L('刚刚', 'Just now');
    if (minutes < 60) return isEN() ? `${minutes} min ago` : `${minutes}分钟前`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return isEN() ? `${hours}h ago` : `${hours}小时前`;
    if (hours < 48) return L(`昨天 ${clock(then)}`, `Yesterday ${clock(then)}`);
    return formatMonthDay(then);
  }
  function treeMultiline(text) { return escapeHTML(text).replace(/\n/g, '<br>'); }
  function treeAvatarHTML(tone) {
    const safeTone = ((Number(tone) || 0) % 6 + 6) % 6;
    return `<span class="tree-avatar tone-${safeTone}">${icon(TREE_AVATAR_ICONS[safeTone])}</span>`;
  }
  function treePostsSorted() {
    const source = isSharedTree() ? pilot.posts : state.treehole.posts;
    return [...source].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
  function treeFindPost(postId) {
    return (isSharedTree() ? pilot.posts : state.treehole.posts).find(post => post.id === postId) || null;
  }
  function filteredTreePosts() {
    const all = treePostsSorted();
    if (treeFilter === 'mine') return all.filter(post => post.isMine);
    if (TREE_MOODS[treeFilter]) return all.filter(post => post.mood === treeFilter);
    return all;
  }
  function treeRepliesSorted(post) {
    return [...(post.replies || [])].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  }
  function treeHugButtonHTML(post, extraClass = '') {
    const label = post.isMine ? L('收到的抱抱', 'Hugs received') : (post.huggedByMe ? L('已抱抱', 'Hug sent') : L('抱个抱抱', 'Send a hug'));
    const aria = L(`${label}，当前 ${post.hugCount} 个`, `${label}, ${post.hugCount} so far`);
    return `<button class="tree-action hug-btn ${post.huggedByMe ? 'active' : ''} ${post.isMine ? 'own' : ''} ${extraClass}" type="button" data-action="tree-hug" data-id="${escapeHTML(post.id)}" aria-pressed="${post.huggedByMe ? 'true' : 'false'}" aria-label="${aria}"><span class="hug-icon">${icon('hug')}<i class="hug-burst">+1</i></span><span class="hug-label">${label}</span><span class="hug-count" data-hug-count>${post.hugCount}</span></button>`;
  }
  function treePreviewHTML(post) {
    const replies = treeRepliesSorted(post);
    if (!replies.length) return '';
    const latest = replies[replies.length - 1];
    return `<button class="tree-echo-preview" type="button" data-action="tree-thread" data-id="${escapeHTML(post.id)}" aria-label="${L(`查看 ${escapeHTML(post.alias)} 的树洞和 ${replies.length} 封回信`, `Open ${escapeHTML(post.alias)}'s post and ${replies.length} replies`)}"><span class="tree-echo-head"><span>${icon('mail')} ${L(`${latest.isMine ? '你' : escapeHTML(latest.alias)} 的回信`, `Reply from ${latest.isMine ? 'you' : escapeHTML(latest.alias)}`)}</span><span>${L(`共 ${replies.length} 封`, `${replies.length} ${replies.length === 1 ? 'reply' : 'replies'}`)}</span></span><span class="tree-echo-text">${treeMultiline(latest.content)}</span></button>`;
  }
  function treeCardHTML(post) {
    const mood = TREE_MOODS[post.mood] || TREE_MOODS.hug;
    const replies = treeRepliesSorted(post);
    return `<article class="tree-card mood-${escapeHTML(post.mood)}" data-tree-card="${escapeHTML(post.id)}">
      <header class="tree-card-head"><div class="tree-author">${treeAvatarHTML(post.tone)}<div><div class="tree-author-name"><strong>${escapeHTML(post.alias)}</strong>${post.isMine ? `<span class="tree-mine-badge" data-no-i18n>${L('我的投递', 'My post')}</span>` : ''}</div><span class="tree-author-meta">${treeRelativeTime(post.createdAt)} · ${L('匿名投递', 'Anonymous')}</span></div></div><div class="tree-card-badges"><span class="tree-mood mood-${escapeHTML(post.mood)}">${icon(mood.icon)}${translatePhrase(mood.label)}</span>${post.isMine ? `<button class="row-btn tree-delete" type="button" data-action="tree-delete-post" data-id="${escapeHTML(post.id)}" aria-label="${L('删除我的这条投递', 'Delete my post')}" title="${L('删除我的投递', 'Delete my post')}">${icon('trash')}</button>` : ''}</div></header>
      <p class="tree-card-text">${treeMultiline(post.content)}</p>
      ${treePreviewHTML(post)}
      <footer class="tree-card-actions">${treeHugButtonHTML(post)}<button class="tree-action tree-reply-btn" type="button" data-action="tree-thread" data-id="${escapeHTML(post.id)}" data-focus-reply="true">${icon('feather')}<span>${L('匿名回信', 'Reply anonymously')}</span><span class="action-count">${replies.length}</span></button></footer>
    </article>`;
  }
  function treeHeroArtHTML() {
    return `<div class="tree-hero-art" aria-hidden="true"><svg viewBox="0 0 340 240" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="tree-trunk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c1a88a"/><stop offset="1" stop-color="#7f7067"/></linearGradient><radialGradient id="tree-glow"><stop offset="0" stop-color="#ffd89b" stop-opacity=".42"/><stop offset="1" stop-color="#ffd89b" stop-opacity="0"/></radialGradient><radialGradient id="tree-hollow"><stop offset="0" stop-color="#0b2226"/><stop offset="1" stop-color="#142e30"/></radialGradient><linearGradient id="tree-moon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0c9"/><stop offset="1" stop-color="#f4ae76"/></linearGradient></defs><circle cx="193" cy="161" r="122" fill="url(#tree-glow)"/><g fill="#ffe9b5"><circle cx="64" cy="63" r="3" opacity=".72"/><circle cx="285" cy="48" r="4" opacity=".68"/><circle cx="308" cy="127" r="2.5" opacity=".55"/><circle cx="86" cy="150" r="2" opacity=".45"/><circle cx="252" cy="29" r="2" opacity=".7"/></g><g fill="none" stroke="url(#tree-trunk)" stroke-linecap="round"><path d="M188 244C192 212 185 185 192 151S191 102 171 72" stroke-width="32"/><path d="M191 151C164 137 131 118 105 84" stroke-width="14"/><path d="M188 130C216 112 237 89 259 56" stroke-width="13"/><path d="M180 110C164 91 149 81 134 69" stroke-width="8"/><path d="M214 108C235 109 257 103 278 105" stroke-width="8"/><path d="M151 126C140 137 123 144 111 145" stroke-width="7"/></g><g><circle cx="117" cy="69" r="34" fill="#4f8e7e"/><circle cx="89" cy="89" r="31" fill="#65a38d"/><circle cx="144" cy="87" r="32" fill="#73ab93"/><circle cx="111" cy="104" r="25" fill="#3f8075"/><circle cx="238" cy="54" r="31" fill="#5b9b86"/><circle cx="265" cy="64" r="32" fill="#72ad94"/><circle cx="286" cy="91" r="29" fill="#4b8a7c"/><circle cx="252" cy="92" r="31" fill="#8abb9f"/><circle cx="176" cy="64" r="29" fill="#5d9c87"/><circle cx="160" cy="52" r="22" fill="#84b89f"/><circle cx="269" cy="47" r="19" fill="#9bc9ac"/><circle cx="113" cy="144" r="23" fill="#65a18b"/><circle cx="90" cy="157" r="18" fill="#86b79e"/><circle cx="294" cy="108" r="20" fill="#5e9a87"/></g><g fill="#c5dfb6" opacity=".72"><ellipse cx="132" cy="52" rx="11" ry="5" transform="rotate(32 132 52)"/><ellipse cx="226" cy="41" rx="12" ry="5" transform="rotate(-28 226 41)"/><ellipse cx="280" cy="72" rx="10" ry="4" transform="rotate(36 280 72)"/><ellipse cx="93" cy="128" rx="10" ry="4" transform="rotate(-35 93 128)"/></g><ellipse cx="192" cy="172" rx="27" ry="40" fill="url(#tree-hollow)"/><ellipse cx="192" cy="172" rx="28" ry="41" fill="none" stroke="#f3c887" stroke-opacity=".35" stroke-width="2"/><path d="M201 164a13 13 0 1 1-11-19 12 12 0 0 0 11 19Z" fill="url(#tree-moon)"/><circle cx="211" cy="160" r="2" fill="#ffe8b0"/><circle cx="189" cy="154" r="1.3" fill="#ffe8b0" opacity=".8"/><path d="M188 244c-2-12-6-21-17-29m29 29c2-10 8-17 18-23" fill="none" stroke="#7f7067" stroke-linecap="round" stroke-width="11"/></svg></div>`;
  }
  function pilotGateView() {
    return `<div class="page tree-page pilot-gate-page">
      <div class="page-heading"><div><div class="eyebrow">${L('TREE HOLLOW · 邀请制共享树洞', 'TREE HOLLOW · INVITE-ONLY SHARED PILOT')}</div><h1>${L('树洞', 'Tree Hollow')}</h1><p>${L('这是为小范围试点准备的共享树洞。只有拿到邀请码的朋友，才能进入并看见彼此的心事。', 'This is the shared Tree Hollow for our small pilot. Only friends with an invite code can enter and see one another\'s thoughts.')}</p></div></div>
      <section class="pilot-gate">${treeHeroArtHTML()}<div class="pilot-gate-copy"><span class="pilot-badge">${icon('shield')} ${L('邀请制试点 · 匿名加入', 'INVITE-ONLY PILOT · JOIN ANONYMOUSLY')}</span><h2>${L('这棵树的回声，<br>只留给受邀的朋友。', 'This tree\'s echoes are<br>for invited friends only.')}</h2><p>${L('输入朋友转交给你的邀请码，系统会为你生成一个匿名化名和仅保存在这台设备上的进入凭证。不需要填写姓名、学院或手机号。', 'Enter the invite code shared with you. We will create an anonymous alias and a pass stored only on this device. No name, college or phone number is needed.')}</p><button class="btn btn-warm pilot-join-btn" type="button" data-action="pilot-open-join" ${pilot.configured ? '' : 'disabled'}>${icon('key')} ${pilot.configured ? L('输入邀请码，加入树洞', 'Enter invite code to join') : L('试点邀请码尚未配置', 'Pilot invite code is not configured')}</button><div class="pilot-gate-points"><span>${icon('lock')} ${L('匿名化名', 'Anonymous alias')}</span><span>${icon('tree')} ${L('仅受邀朋友可见', 'Invited friends only')}</span><span>${icon('shield')} ${L('可举报与删除', 'Report and delete controls')}</span></div></div></section>
      <div class="pilot-explainer"><div><span>01</span><strong>${L('只有树洞被共享', 'Only Tree Hollow is shared')}</strong><p>${L('你的睡眠记录、提醒目标和私密日记仍然只保存在自己的设备里，不会上传到这个试点服务。', 'Your sleep entries, goals and private diary still stay only on your device and are never uploaded to this pilot service.')}</p></div><div><span>02</span><strong>${L('朋友之间真实互动', 'Real replies between friends')}</strong><p>${L('受邀朋友发布的文字、匿名回信和抱抱会同步到试点服务器，大家重新打开页面就能看到。', 'Posts, anonymous letters and hugs from invited friends sync to the pilot server so everyone can see them when the page refreshes.')}</p></div><div><span>03</span><strong>${L('保留一点边界感', 'A few healthy boundaries')}</strong><p>${L('请勿写下真实姓名、联系方式或能定位到个人的信息。遇到让你不舒服的内容，可以使用举报功能。', 'Do not include real names, contact details or identifying information. If something feels unsafe, use the report button.')}</p></div></div>
    </div>`;
  }
  function treeholeView() {
    if (pilot.checking) return `<div class="page tree-page"><div class="pilot-loading-screen"><span class="diary-spinner"></span><strong>${L('正在确认共享树洞的连接…', 'Checking the shared Tree Hollow connection…')}</strong></div></div>`;
    if (pilot.available && !pilot.user) return pilotGateView();
    const all = treePostsSorted();
    const filtered = filteredTreePosts();
    const totalHugs = all.reduce((sum, post) => sum + Number(post.hugCount || 0), 0);
    const mineCount = all.filter(post => post.isMine).length;
    const filters = [{ key: 'all', label: L('全部心事', 'All thoughts') }, { key: 'mine', label: L('我的投递', 'My posts'), count: mineCount }, ...Object.entries(TREE_MOODS).map(([key, value]) => ({ key, label: translatePhrase(value.label) }))];
    const filterLabels = treeFilter === 'all' ? L('全部心事', 'All thoughts') : treeFilter === 'mine' ? L('我的投递', 'My posts') : translatePhrase(TREE_MOODS[treeFilter].label);
    const cards = filtered.length ? filtered.map(treeCardHTML).join('') : `<div class="card tree-empty"><span class="tree-empty-art">${icon('leaf')}</span><h3>${treeFilter === 'mine' ? L('这里还没有你的投递', 'You have not posted here yet') : L('这一格暂时很安静', 'This corner is quiet for now')}</h3><p>${treeFilter === 'mine' ? L('把一句想说却没说出口的话放进来，树洞会替你收好。', 'Leave a thought you have not said out loud. The hollow will keep it safe.') : L('换一个心情看看，或者写下此刻的第一条心事。', 'Try another mood, or write the first thought on your mind.')}</p><button class="btn btn-primary btn-sm" type="button" data-action="tree-compose">${icon('feather')} ${L('写进树洞', 'Write to the hollow')}</button></div>`;
    const pilotBar = isSharedTree() ? `<div class="pilot-status-bar"><div class="pilot-identity"><span class="pilot-live-dot"></span><span>${icon('shield')} ${L('邀请制共享试点', 'Invite-only shared pilot')}</span><strong>${L(`你的匿名身份：${escapeHTML(pilot.user.alias)}`, `Your anonymous identity: ${escapeHTML(pilot.user.alias)}`)}</strong></div><div class="pilot-status-actions"><button class="pilot-mini-btn" type="button" data-action="pilot-refresh" title="${L('刷新朋友们的回应', 'Refresh replies from friends')}">${icon('refresh')} ${L('刷新', 'Refresh')}</button><button class="pilot-mini-btn subtle" type="button" data-action="pilot-leave">${L('退出此设备', 'Leave on this device')}</button></div></div>` : '';
    return `<div class="page tree-page">
      <div class="page-heading"><div><div class="eyebrow">TREE HOLLOW · 把心事轻轻放下</div><h1>树洞</h1><p>不用署名，也不用假装坚强。把想说的话留在这里，会有人认真听。</p></div><button class="btn btn-primary" type="button" data-action="tree-compose">${icon('feather')} 写进树洞</button></div>
      ${pilotBar}
      <section class="tree-hero"><div class="tree-hero-copy"><div class="tree-hero-kicker">${icon('sparkles', 'fill')} ${isSharedTree() ? L('INVITE-ONLY · 今晚的共享树洞', "INVITE-ONLY · TONIGHT'S SHARED HOLLOW") : L('A QUIET PLACE · 今晚的树洞', "A QUIET PLACE · TONIGHT'S TREE HOLLOW")}</div><h2>${L('有些话，<br>不必署名。', 'Some words<br>need no name.')}</h2><p>${isSharedTree() ? L('这是只属于受邀朋友的共享树洞。开心、委屈、想念，或者只是有点累，都可以在这里轻轻放下，朋友们会认真听见。', 'This shared Tree Hollow belongs to invited friends only. Joy, hurt, missing someone, or simply feeling tired — set it down here, and your friends will listen.') : L('开心、委屈、想念，或者只是有点累，都可以在这里轻轻放下。素不相识的人，也愿意借你一点温柔。', 'Joy, hurt, missing someone, or simply feeling tired — you can set it down here. Strangers are willing to lend you a little kindness.')}</p><div class="tree-hero-foot"><button class="btn btn-warm" type="button" data-action="tree-compose">${icon('feather')} ${L('写下此刻的心情', 'Write what is on your mind')}</button><div class="tree-hero-meta"><span>${icon('leaf')} ${isSharedTree() ? L(`${all.length} 个心事在朋友之间传递`, `${all.length} thoughts shared among friends`) : L(`${all.length} 个心事被收好`, `${all.length} thoughts held safely`)}</span><span>${icon('hug')} <b data-tree-hug-total>${totalHugs.toLocaleString(isEN() ? 'en-US' : 'zh-CN')}</b> ${L('个抱抱已送出', 'hugs sent')}</span></div></div></div>${treeHeroArtHTML()}</section>
      <div class="tree-toolbar"><div class="tree-filters" role="group" aria-label="${L('筛树洞心事', 'Filter Tree Hollow posts')}">${filters.map(item => `<button class="tree-filter ${treeFilter === item.key ? 'active' : ''}" type="button" data-action="tree-filter" data-filter="${item.key}" aria-pressed="${treeFilter === item.key}">${item.label}${item.key === 'mine' && item.count ? `<span class="filter-count">${item.count}</span>` : ''}</button>`).join('')}</div><span class="tree-result">${filterLabels} · ${filtered.length} ${L('条', filtered.length === 1 ? 'post' : 'posts')}</span></div>
      <div class="tree-grid">${cards}</div>
      <div class="tree-kindness"><span class="tree-kindness-icon">${icon('shield')}</span><div><strong>${L('树洞公约', 'Tree Hollow promises')}</strong><p>${L('这里的每一封回信，都可能被正在难过的人反复读到。请温柔一点：不评判、不追问、不给建议，也不要在内容里写下真实姓名或联系方式。', 'Someone may read your reply many times when they are hurting. Please be gentle: do not judge, interrogate or lecture, and never include real names or contact details.')}</p></div><div class="tree-kindness-tags"><span>${L('全程匿名', 'Anonymous')}</span><span>${L('温柔回应', 'Kind replies')}</span><span>${L('保护隐私', 'Privacy first')}</span></div></div>
    </div>`;
  }

  // Private diary -----------------------------------------------------------
  let diaryLightboxIndex = 0;
  let diaryReaderImages = [];
  function diarySorted() { return [...diaryEntries].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); }
  function diaryFiltered() {
    const all = diarySorted();
    return diaryFilter !== 'all' && DIARY_MOODS[diaryFilter] ? all.filter(entry => entry.mood === diaryFilter) : all;
  }
  function diaryTitle(entry) {
    if (entry.title && entry.title.trim()) return entry.title.trim();
    const date = new Date(entry.createdAt);
    return isEN() ? `${formatMonthDay(date)} · Untitled page` : `${date.getMonth() + 1}月${date.getDate()}日的这一页`;
  }
  function diaryLongDate(value) { const date = new Date(value); return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 · ${WEEKDAYS[date.getDay()]}`; }
  function diaryWasEdited(entry) { return entry.updatedAt && new Date(entry.updatedAt).getTime() - new Date(entry.createdAt).getTime() > 1500; }
  function diaryArtHTML() {
    return `<div class="diary-hero-art" aria-hidden="true"><svg viewBox="0 0 360 250" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="diary-halo"><stop offset="0" stop-color="#f3b786" stop-opacity=".32"/><stop offset="1" stop-color="#f3b786" stop-opacity="0"/></radialGradient><linearGradient id="diary-cover" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bd7181"/><stop offset=".55" stop-color="#8e4b63"/><stop offset="1" stop-color="#633149"/></linearGradient><linearGradient id="diary-paper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#f3e6d2"/></linearGradient><linearGradient id="diary-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe2a7"/><stop offset="1" stop-color="#e9a55e"/></linearGradient></defs><circle cx="242" cy="128" r="142" fill="url(#diary-halo)"/><g fill="#ffe7c4"><circle cx="86" cy="60" r="2.6" opacity=".62"/><circle cx="300" cy="42" r="3.2" opacity=".58"/><circle cx="321" cy="173" r="2" opacity=".58"/><circle cx="63" cy="168" r="2" opacity=".4"/></g><g transform="rotate(7 234 126)"><rect x="148" y="42" width="181" height="184" rx="17" fill="#1d101b" opacity=".24"/><rect x="157" y="29" width="174" height="184" rx="16" fill="url(#diary-paper)"/><rect x="143" y="34" width="177" height="184" rx="17" fill="url(#diary-cover)"/><path d="M165 35v183" stroke="#4f263d" stroke-width="15" opacity=".48"/><path d="M173 35v183" stroke="#f0b7a7" stroke-width="1" opacity=".26"/><rect x="193" y="69" width="99" height="65" rx="7" fill="#fff9ee" opacity=".93"/><path d="M205 86h62M205 97h75M205 108h50" stroke="#d5b9a7" stroke-width="3" stroke-linecap="round"/><path d="M285 34h18v82l-9-10-9 10Z" fill="#f0a77b"/><circle cx="285" cy="190" r="19" fill="url(#diary-gold)"/><rect x="276.5" y="186" width="17" height="13" rx="3" fill="#5a2d42"/><path d="M280 186v-4a5 5 0 0 1 10 0v4" fill="none" stroke="#5a2d42" stroke-width="3" stroke-linecap="round"/><circle cx="285" cy="192" r="2" fill="#ffdda0"/></g><path d="M86 202c25-13 46-16 68-11" fill="none" stroke="#f5b685" stroke-width="3" stroke-linecap="round" opacity=".48"/><path d="M95 213c18-7 34-8 50-5" fill="none" stroke="#f5b685" stroke-width="2" stroke-linecap="round" opacity=".28"/></svg></div>`;
  }
  function diaryPhotosCardHTML(images) {
    if (!images.length) return '';
    const shown = images.slice(0, 3);
    const extra = images.length - shown.length;
    return `<div class="diary-card-photos count-${shown.length}">${shown.map((src, index) => `<span class="diary-card-photo"><img src="${escapeHTML(src)}" alt="${L(`日记配图 ${index + 1}`, `Diary photo ${index + 1}`)}" loading="lazy">${index === 2 && extra > 0 ? `<i>+${extra}</i>` : ''}</span>`).join('')}</div>`;
  }
  function diaryCardHTML(entry) {
    const mood = DIARY_MOODS[entry.mood] || DIARY_MOODS.calm;
    const date = new Date(entry.createdAt);
    const images = Array.isArray(entry.images) ? entry.images : [];
    return `<article class="diary-card dm-${escapeHTML(entry.mood || 'calm')}" data-diary-id="${escapeHTML(entry.id)}">
      <div class="diary-card-date"><strong>${pad2(date.getDate())}</strong><span>${isEN() ? new Intl.DateTimeFormat('en-US', { month: 'short' }).format(date) : `${date.getMonth() + 1}月`}</span><small>${weekdayName(date)}</small></div>
      <div class="diary-card-main"><div class="diary-card-top"><span class="diary-mood">${icon(mood.icon)}${translatePhrase(mood.label)}</span><time>${clock(date)}${diaryWasEdited(entry) ? L(' · 已编辑', ' · Edited') : ''}</time></div><h3 data-no-i18n>${escapeHTML(diaryTitle(entry))}</h3><p class="diary-card-excerpt">${escapeHTML(entry.content)}</p>${diaryPhotosCardHTML(images)}<div class="diary-card-foot"><span class="diary-private-mark">${icon('lock')} ${L(`仅自己可见${images.length ? ` · ${images.length} 张照片` : ''}`, `Only you can see this${images.length ? ` · ${images.length} ${images.length === 1 ? 'photo' : 'photos'}` : ''}`)}</span><button class="text-link diary-open-btn" type="button" data-action="diary-open" data-id="${escapeHTML(entry.id)}">${L('翻开这一页', 'Open this page')} ${icon('arrow-right')}</button></div></div>
    </article>`;
  }
  function diaryView() {
    const all = diarySorted();
    const filtered = diaryFiltered();
    const photoCount = all.reduce((sum, entry) => sum + (Array.isArray(entry.images) ? entry.images.length : 0), 0);
    const filterKeys = ['all', ...Object.keys(DIARY_MOODS)];
    const filters = filterKeys.map(key => {
      const label = key === 'all' ? L('全部', 'All') : translatePhrase(DIARY_MOODS[key].label);
      const count = key === 'all' ? all.length : all.filter(entry => entry.mood === key).length;
      return `<button class="diary-filter ${diaryFilter === key ? 'active' : ''}" type="button" data-action="diary-filter" data-filter="${key}" aria-pressed="${diaryFilter === key}">${label}${key !== 'all' && count ? `<i>${count}</i>` : ''}</button>`;
    }).join('');
    let content;
    if (!diaryReady) {
      content = `<div class="diary-loading" aria-label="正在打开私密日记本"><span></span><span></span><span></span></div>`;
    } else if (diaryStorageError) {
      content = `<div class="card diary-empty"><span class="diary-empty-art">${icon('lock')}</span><h3>日记本暂时打不开</h3><p>当前浏览器没有允许使用本地私密存储。请关闭无痕模式，或换用 Edge / Chrome 后再试。</p></div>`;
    } else if (!all.length) {
      content = `<div class="card diary-empty"><span class="diary-empty-art">${icon('book')}</span><span class="diary-empty-kicker">A PAGE FOR YOURSELF</span><h3>这里还是一本空白的日记</h3><p>不用写得漂亮，也不用给谁一个交代。记下今天的天气、一句话，或者一张只属于你的照片。</p><button class="btn btn-diary btn-sm" type="button" data-action="diary-compose">${icon('feather')} 写下第一篇日记</button><small>${icon('lock')} 内容与照片只保存在当前浏览器</small></div>`;
    } else if (!filtered.length) {
      content = `<div class="card diary-empty diary-empty-small"><span class="diary-empty-art">${icon('leaf')}</span><h3>这个心情下还没有日记</h3><p>换个心情看看，或者记下此刻新的感受。</p><button class="btn btn-diary btn-sm" type="button" data-action="diary-compose">${icon('feather')} 写一篇日记</button></div>`;
    } else {
      content = `<div class="diary-list">${filtered.map(diaryCardHTML).join('')}</div>`;
    }
    return `<div class="page diary-page">
      <div class="page-heading"><div><div class="eyebrow">PRIVATE JOURNAL · 只写给自己</div><h1>私密日记</h1><p>有些心情只属于自己。这里的内容不会出现在树洞、全校统计或任何人的页面里。</p></div><button class="btn btn-diary" type="button" data-action="diary-compose">${icon('feather')} 写一篇日记</button></div>
      <section class="diary-hero"><div class="diary-hero-copy"><div class="diary-hero-kicker">${icon('lock')} ${L('PRIVATE & LOCAL · 只保存在此设备', 'PRIVATE & LOCAL · STORED ON THIS DEVICE')}</div><h2>${L('把今天，<br>只留给自己。', 'Keep today,<br>just for yourself.')}</h2><p>${L('开心的、难过的、没说出口的，都可以原原本本地写下来。再放几张喜欢的照片，把这一刻好好收进只属于你的日记本。', 'Happy, sad or unspoken feelings can be written down exactly as they are. Add a few favorite photos and tuck this moment into your own private journal.')}</p><div class="diary-hero-foot"><button class="btn btn-diary-warm" type="button" data-action="diary-compose">${icon('feather')} ${L('写下此刻', 'Write now')}</button><div class="diary-hero-meta"><span>${icon('book')} <b>${all.length}</b> ${L('篇被珍藏', all.length === 1 ? 'entry kept' : 'entries kept')}</span><span>${icon('image')} <b>${photoCount}</b> ${L('张照片', photoCount === 1 ? 'photo' : 'photos')}</span></div></div></div>${diaryArtHTML()}</section>
      <div class="diary-privacy-strip"><span class="diary-privacy-icon">${icon('lock')}</span><div><strong>只属于你的私密空间</strong><p>日记正文和配图只保存在当前浏览器，不会进入树洞、全校统计或睡眠记录，也没有任何公开发布入口。</p></div><div class="diary-privacy-tags"><span>本地保存</span><span>图片不上传</span><span>不参与任何公开内容</span></div>${all.length ? `<button class="diary-clear-btn" type="button" data-action="diary-clear-all">${icon('trash')} 清空日记</button>` : ''}</div>
      ${all.length ? `<div class="diary-toolbar"><div class="diary-toolbar-title"><h2>${L('我的日记本', 'My journal')}</h2><span>${filtered.length} / ${all.length} ${L('篇', all.length === 1 ? 'entry' : 'entries')}</span></div><div class="diary-filters" role="group" aria-label="${L('按心情筛选日记', 'Filter diary by mood')}">${filters}</div></div>` : ''}
      ${content}
    </div>`;
  }

  // Settings ---------------------------------------------------------------
  function notificationState() {
    if (!('Notification' in window)) return { key: 'unsupported', label: L('浏览器不支持系统通知', 'System notifications are unsupported'), button: L('查看说明', 'Learn more') };
    if (Notification.permission === 'granted') return { key: 'granted', label: L('系统通知已开启', 'System notifications are on'), button: L('发送测试通知', 'Send test notification') };
    if (Notification.permission === 'denied') return { key: 'denied', label: L('通知已被浏览器阻止', 'Notifications are blocked'), button: L('如何开启', 'How to enable') };
    return { key: 'default', label: L('尚未开启系统通知', 'System notifications are off'), button: L('开启浏览器通知', 'Enable browser notifications') };
  }
  function settingsView() {
    const reminder = state.reminder;
    const ns = notificationState();
    const durationOptions = [6, 6.5, 7, 7.5, 8, 8.5, 9].map(hours => `<option value="${hours}" ${Number(state.goals.sleepHours) === hours ? 'selected' : ''}>${L(`${hours} 小时`, `${hours} hours`)}</option>`).join('');
    const gradeOptions = ['大一', '大二', '大三', '大四', '研究生'].map(grade => `<option value="${grade}" ${state.profile.grade === grade ? 'selected' : ''}>${translatePhrase(grade)}</option>`).join('');
    return `<div class="page settings-page">
      <div class="page-heading"><div><div class="eyebrow">NIGHT ROUTINE</div><h1>把夜晚，调成喜欢的样子。</h1><p>设一个做得到的目标，留一段属于自己的睡前缓冲。</p></div></div>
      <div class="settings-grid">
        <div class="settings-stack">
          <section class="card settings-reminder">
            <div class="card-top"><div><h3 class="card-title">睡前提醒</h3><p class="card-desc">${reminder.enabled ? L(`${reminderDaysText(reminder.days)} ${escapeHTML(reminder.time)}，轻轻提醒你准备入睡。`, `${reminderDaysText(reminder.days)} at ${escapeHTML(reminder.time)} — a gentle nudge to wind down.`) : L('提醒当前已关闭，开启后会在设定时间提醒你。', 'Reminders are off. Turn them on to get a nudge at your chosen time.')}</p></div><button class="switch" type="button" role="switch" aria-checked="${reminder.enabled}" aria-label="${L('开启或关闭睡前提醒', 'Turn bedtime reminders on or off')}" data-action="toggle-reminder"></button></div>
            <form class="reminder-form" id="reminder-form" novalidate>
              <div class="field"><label for="reminder-time">每天提醒时间</label><input id="reminder-time" name="reminderTime" type="time" value="${escapeHTML(reminder.time)}" required></div>
              <div style="margin-top:16px"><div class="field"><label style="margin-bottom:0">重复日期</label></div><div class="days-row" role="group" aria-label="${L('重复日期', 'Repeat on')}">${DAY_CHIPS.map(([day, label]) => `<button class="day-btn ${reminder.days.includes(day) ? 'active' : ''}" type="button" data-action="toggle-day" data-day="${day}" aria-pressed="${reminder.days.includes(day)}">${isEN() ? ['S','M','T','W','T','F','S'][day] : label}</button>`).join('')}</div></div>
              <div class="reminder-actions"><button class="btn btn-dark" type="submit">${icon('check')} 保存提醒</button><button class="btn btn-soft" type="button" data-action="preview-reminder">${icon('volume')} 预览提醒</button><span class="permission-state ${ns.key === 'granted' ? 'granted' : ''}"><i></i>${ns.label}</span></div>
            </form>
          </section>
          <section class="card profile-card"><div class="profile-head"><span class="avatar">${escapeHTML(state.profile.name.slice(0, 1))}</span><div><strong>${L('我的资料', 'My profile')}</strong><span>${L('只用于在这个原型里称呼你，不会上传。', 'Used only to greet you in this prototype. It is never uploaded.')}</span></div></div><form id="profile-form"><div class="field"><label for="profile-name">昵称</label><input id="profile-name" name="name" type="text" maxlength="12" value="${escapeHTML(state.profile.name)}" required autocomplete="nickname"></div><div class="field"><label for="profile-college">学院</label><input id="profile-college" name="college" type="text" maxlength="24" value="${escapeHTML(state.profile.college)}" required></div><div class="field"><label for="profile-grade">年级</label><select id="profile-grade" name="grade">${gradeOptions}</select></div><div class="modal-actions"><button class="btn btn-ghost" type="submit">${icon('check')} 保存资料</button></div></form></section>
        </div>
        <div class="settings-stack">
          <section class="card goals-card"><div class="card-top"><div><h3 class="card-title">我的作息目标</h3><p class="card-desc">目标会用于计算你的个人达标率与晚睡比例。</p></div><div class="soft-icon">${icon('moon', 'fill')}</div></div><form id="goal-form"><div class="form-two"><div class="field"><label for="goal-bedtime">目标入睡时间</label><input id="goal-bedtime" name="bedtime" type="time" value="${escapeHTML(state.goals.bedtime)}" required></div><div class="field"><label for="goal-duration">每晚睡眠目标</label><select id="goal-duration" name="sleepHours">${durationOptions}</select></div></div><div class="goal-explain">${icon('info')}<span>${L(`<strong>达标率</strong>：睡满 ${state.goals.sleepHours} 小时的夜晚占比。<br><strong>晚睡比例</strong>：入睡时间晚于 ${escapeHTML(state.goals.bedtime)} 的夜晚占比。`, `<strong>Goal rate</strong>: share of nights with at least ${state.goals.sleepHours} hours of sleep.<br><strong>Late-bedtime rate</strong>: share of nights asleep after ${escapeHTML(state.goals.bedtime)}.`)}</span></div><div class="modal-actions" style="margin-top:0"><button class="btn btn-primary btn-block" type="submit">保存作息目标</button></div></form></section>
          <section class="card language-card"><div class="card-top"><div><h3 class="card-title">语言与地区</h3><p class="card-desc">选择你读起来最舒服的语言，随时可以更改。</p></div><div class="soft-icon">${icon('globe')}</div></div><div class="language-current"><span>${icon('globe')} ${L('当前显示', 'Currently showing')}${L('：', ': ')}${currentLanguage === 'zh' ? '简体中文' : 'English'}</span><small>${(state.preferences.language || 'auto') === 'auto' ? L('跟随系统自动选择', 'Chosen automatically from your device') : L('已手动设置', 'Set manually')}</small></div><div class="language-card-options" role="radiogroup" aria-label="${L('界面语言', 'Interface language')}">${[['auto', 'refresh', L('跟随系统', 'System')], ['zh', 'book', '中文'], ['en', 'globe', 'English']].map(([value, ic, label]) => `<button class="language-chip ${(state.preferences.language || 'auto') === value ? 'active' : ''}" type="button" role="radio" aria-checked="${(state.preferences.language || 'auto') === value}" data-action="set-language" data-lang="${value}">${icon(ic)}<span>${label}</span></button>`).join('')}</div></section>
          <section class="card prototype-card"><h3>${icon('info')} 关于这个可体验原型</h3><p>个人打卡、树洞与私密日记保存在当前浏览器中，刷新不会丢失；日记正文和照片存入独立的本地私密存储，不会出现在任何公开页面。全校页面使用固定模拟数据。作为网页应用，定时提醒需要在应用打开时检查；安装到桌面并允许通知后，也可以从系统通知收到提醒。</p><div class="prototype-actions"><button class="btn btn-outline btn-sm" type="button" data-action="request-notification">${icon('bell')} ${ns.button}</button><button class="btn btn-outline btn-sm" type="button" data-action="reset-data">${icon('refresh')} 重置演示数据</button></div></section>
        </div>
      </div>
    </div>`;
  }

  // Render -----------------------------------------------------------------
  function currentRoute() {
    const raw = location.hash.replace(/^#\/?/, '').split('?')[0];
    return ROUTES.includes(raw) ? raw : 'home';
  }
  function render() {
    const route = currentRoute();
    const views = { home: homeView, tree: treeholeView, diary: diaryView, records: recordsView, school: schoolView, settings: settingsView };
    $('#app').innerHTML = `<div class="app-shell">${sidebarHTML(route)}<main class="main">${topbarHTML()}${views[route]()}</main></div>`;
    document.documentElement.lang = isEN() ? 'en' : 'zh-CN';
    document.title = L('校园睡 · 好好睡，明天见', 'Campus Sleep · Rest well, tomorrow will be kind');
    localizeDOM($('#app'));
    updateLiveClocks();
  }
  function navigate(route) {
    if (currentRoute() === route) { render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    else location.hash = `#/${route}`;
  }

  // Modal infrastructure ----------------------------------------------------
  function openPortal(html, focusSelector) {
    if (!lastFocusedElement) lastFocusedElement = document.activeElement;
    $('#portal').innerHTML = html;
    localizeDOM($('#portal'));
    document.body.classList.add('no-scroll');
    if (focusSelector) setTimeout(() => { const target = $(focusSelector, $('#portal')); if (target) target.focus({ preventScroll: true }); }, 60);
  }
  function closeModal() {
    $('#portal').innerHTML = '';
    document.body.classList.remove('no-scroll');
    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
      try { lastFocusedElement.focus({ preventScroll: true }); } catch (_) { /* noop */ }
    }
    lastFocusedElement = null;
  }
  function modalCloseButton() { return `<button class="modal-close" type="button" data-action="close-modal" aria-label="关闭">${icon('close')}</button>`; }
  function setFormError(form, message) {
    const box = $('.form-error', form);
    if (box) { box.textContent = translatePhrase(message); box.classList.toggle('show', Boolean(message)); }
  }
  function openStartModal() {
    if (state.activeSession) { toast('这一晚正在记录中，醒来后记得打卡', 'info'); return; }
    const now = new Date();
    openPortal(`<div class="modal-layer" data-layer="modal"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="start-title">${modalCloseButton()}<div class="modal-icon night">${icon('moon', 'fill')}</div><h2 id="start-title">准备入睡了吗？</h2><p class="modal-intro">确认开始入睡的时间。接下来可以放下手机，明早醒来后回到这里点「我醒了」。</p><form id="start-form" class="modal-form" novalidate><div class="field"><label for="start-time">开始入睡时间</label><input id="start-time" name="startAt" type="datetime-local" value="${toLocalInput(now)}" max="${toLocalInput(now)}" required></div><p class="form-error" role="alert"></p><div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">再等等</button><button class="btn btn-primary" type="submit">${icon('moon', 'fill')} 开始记录</button></div></form><div class="modal-tip">${icon('info')}<span>默认使用当前时间。如果需要测试完整流程，可以把入睡时间改到几小时前。</span></div></section></div>`, '#start-time');
  }
  function openWakeModal() {
    const active = state.activeSession;
    if (!active) { toast('还没有正在进行的睡眠打卡', 'info'); return; }
    const started = new Date(active.startedAt);
    const now = new Date();
    openPortal(`<div class="modal-layer" data-layer="modal"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="wake-title">${modalCloseButton()}<div class="modal-icon morning">${icon('sunrise')}</div><h2 id="wake-title">早安，这一晚结束了。</h2><p class="modal-intro">${L(`你在 ${formatDateTimeCN(started)} 开始入睡。确认醒来时间后，校园睡会替你算出这一晚的睡眠时长。`, `You went to sleep at ${formatDateTimeCN(started)}. Confirm your wake time and Campus Sleep will calculate how long you slept.`)}</p><form id="wake-form" class="modal-form" data-start="${started.toISOString()}" novalidate><div class="field"><label for="wake-time">醒来时间</label><input id="wake-time" name="wakeAt" type="datetime-local" value="${toLocalInput(now)}" max="${toLocalInput(now)}" required></div><div class="duration-preview" data-duration-preview><span>这一晚的睡眠时长</span><strong>计算中…</strong></div><p class="form-error" role="alert"></p><div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">还没有</button><button class="btn btn-warm" type="submit">${icon('check')} 确认醒来</button></div></form></section></div>`, '#wake-time');
    updateFixedStartPreview($('#wake-form'));
  }
  function updateFixedStartPreview(form) {
    if (!form) return;
    const started = new Date(form.dataset.start);
    const input = $('#wake-time', form);
    const wake = input ? new Date(input.value) : new Date(NaN);
    const preview = $('[data-duration-preview]', form);
    if (!preview || !input) return;
    const mins = durationMinutes(started, wake);
    const valid = Number.isFinite(mins) && mins >= 60 && mins <= 960 && wake.getTime() <= Date.now() + 60000;
    preview.classList.toggle('invalid', !valid);
    $('strong', preview).textContent = valid ? formatDurationCN(mins) : (Number.isFinite(mins) ? '时间需要调整' : '请选择时间');
  }
  function defaultManualTimes() {
    const now = new Date();
    let wakeDay = startOfDay(now);
    if (now.getHours() < 9) wakeDay = addDays(wakeDay, -1);
    const bedClock = parseClock(state.goals.bedtime);
    const bed = new Date(wakeDay);
    if (bedClock.h >= 12) bed.setDate(bed.getDate() - 1);
    bed.setHours(bedClock.h, bedClock.m, 0, 0);
    let wake = new Date(bed.getTime() + goalMinutes() * 60000);
    if (wake.getTime() > now.getTime()) { bed.setDate(bed.getDate() - 1); wake = new Date(bed.getTime() + goalMinutes() * 60000); }
    return { bed, wake };
  }
  function openRecordModal(editId = null) {
    const editing = editId ? state.records.find(r => r.id === editId) : null;
    if (editId && !editing) { toast('没有找到这条记录', 'info'); return; }
    const defaults = defaultManualTimes();
    const bed = editing ? new Date(editing.sleepAt) : defaults.bed;
    const wake = editing ? new Date(editing.wakeAt) : defaults.wake;
    const now = new Date();
    openPortal(`<div class="modal-layer" data-layer="modal"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="record-title">${modalCloseButton()}<div class="modal-icon night">${icon(editing ? 'edit' : 'bed')}</div><h2 id="record-title">${editing ? '修改这一晚' : '补记一晚好觉'}</h2><p class="modal-intro">${editing ? '调整入睡或醒来时间，保存后统计会立即更新。' : '没来得及实时打卡？把昨晚的入睡和醒来时间补上就好。'}</p><form id="record-form" class="modal-form" data-edit-id="${editing ? escapeHTML(editing.id) : ''}" novalidate><div class="field"><label for="record-bed">入睡时间</label><input id="record-bed" name="sleepAt" type="datetime-local" value="${toLocalInput(bed)}" max="${toLocalInput(now)}" required></div><div class="field"><label for="record-wake">醒来时间</label><input id="record-wake" name="wakeAt" type="datetime-local" value="${toLocalInput(wake)}" max="${toLocalInput(now)}" required></div><div class="duration-preview" data-duration-preview><span>这一晚的睡眠时长</span><strong>计算中…</strong></div><p class="form-error" role="alert"></p><div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">取消</button><button class="btn btn-primary" type="submit">${icon('check')} ${editing ? '保存修改' : '记下这一晚'}</button></div></form><div class="modal-tip">${icon('shield')}<span>记录只保存在你的浏览器里，不会出现在全校匿名汇总中。</span></div></section></div>`, '#record-bed');
    updateRecordPreview($('#record-form'));
  }
  function updateRecordPreview(form) {
    if (!form) return;
    const bedInput = $('#record-bed', form);
    const wakeInput = $('#record-wake', form);
    const preview = $('[data-duration-preview]', form);
    if (!bedInput || !wakeInput || !preview) return;
    const bed = new Date(bedInput.value);
    const wake = new Date(wakeInput.value);
    const mins = durationMinutes(bed, wake);
    const valid = Number.isFinite(mins) && mins >= 60 && mins <= 960 && wake.getTime() <= Date.now() + 60000;
    preview.classList.toggle('invalid', !valid);
    $('strong', preview).textContent = valid ? formatDurationCN(mins) : (Number.isFinite(mins) && wake > bed ? '需在 1–16 小时之间' : '醒来时间需晚于入睡');
  }
  function openDeleteConfirm(id) {
    const record = state.records.find(r => r.id === id);
    if (!record) return;
    openPortal(`<div class="modal-layer" data-layer="modal"><section class="modal confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-title">${modalCloseButton()}<div class="modal-icon night" style="color:var(--danger);background:#fbe9e6;box-shadow:none">${icon('trash')}</div><h2 id="delete-title">删除这一晚的记录？</h2><p>${L(`${formatMonthDay(record.wakeAt)}的睡眠记录删除后将无法恢复，你的个人统计也会重新计算。`, `The sleep entry for ${formatMonthDay(record.wakeAt)} will be permanently deleted and your personal stats will be recalculated.`)}</p><div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">先留着</button><button class="btn btn-danger" type="button" data-action="confirm-delete" data-id="${escapeHTML(id)}">确认删除</button></div></section></div>`, '.modal-actions .btn-ghost');
  }
  function openResetConfirm() {
    openPortal(`<div class="modal-layer" data-layer="modal"><section class="modal confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="reset-title">${modalCloseButton()}<div class="modal-icon night" style="color:var(--danger);background:#fbe9e6;box-shadow:none">${icon('refresh')}</div><h2 id="reset-title">重置为演示数据？</h2><p>${L('你新增或修改的睡眠记录、树洞心事、回信、提醒和目标都会恢复为初始演示状态；私密日记不会被删除。这个操作无法撤销。', 'Sleep entries you added or changed, Tree Hollow posts and replies, reminders and goals will return to the original demo state. Your private diary will not be deleted. This cannot be undone.')}</p><div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">取消</button><button class="btn btn-danger" type="button" data-action="confirm-reset">确认重置</button></div></section></div>`, '.modal-actions .btn-ghost');
  }
  function openHelpModal(kind = 'install') {
    const isNotify = kind === 'notify';
    const title = isNotify ? L('让提醒出现在系统通知里', 'Get reminders as system notifications') : L('把校园睡装到桌面', 'Install Campus Sleep');
    const steps = isNotify ? [
      ['01', L('点击浏览器地址栏左侧的站点信息图标（锁形或调节图标）。', 'Select the site controls icon (a lock or sliders) beside the address bar.')],
      ['02', L('找到「通知」权限，把它改为「允许」。', 'Find the Notifications permission and change it to Allow.')],
      ['03', L('回到这里再次点击「开启浏览器通知」，或刷新页面后重试。', 'Come back and select “Enable browser notifications” again, or refresh the page and retry.')]
    ] : [
      ['01', L('使用 Edge 或 Chrome 打开本应用，并确保地址是 localhost 或 HTTPS。', 'Open this app in Edge or Chrome at a localhost or HTTPS address.')],
      ['02', L('在地址栏右侧或浏览器菜单中，选择「应用」→「安装此站点为应用」或「安装校园睡」。', 'Use the icon beside the address bar or the browser menu and choose Apps → Install this site as an app (or Install Campus Sleep).')],
      ['03', L('安装后可以从桌面或开始菜单独立打开；首次打开后允许通知，就能收到睡前提醒。', 'Once installed, open it from your desktop or Start menu. Allow notifications on first launch to receive bedtime reminders.')]
    ];
    openPortal(`<div class="modal-layer" data-layer="modal"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="help-title">${modalCloseButton()}<div class="modal-icon night">${icon(isNotify ? 'bell' : 'download')}</div><h2 id="help-title">${title}</h2><p class="modal-intro">${isNotify ? '如果系统通知被浏览器阻止，可以按下面的方法重新开启。' : '校园睡是一个可安装的网页应用（PWA），不需要应用商店。'}</p><div class="help-list">${steps.map(([num, text]) => `<div class="help-step"><b>${num}</b><span>${text}</span></div>`).join('')}</div><div class="modal-actions"><button class="btn btn-primary btn-block" type="button" data-action="close-modal">知道了</button></div></section></div>`, '.modal-actions .btn');
  }

  function openResultModal(record) {
    const duration = durationMinutes(record.sleepAt, record.wakeAt);
    const goal = goalMinutes();
    const gap = Math.abs(duration - goal);
    const met = duration >= goal;
    const late = isLate(record.sleepAt);
    let title = met ? (late ? L('睡够啦，明天再早一点。', 'Enough sleep — try an earlier night tomorrow.') : L('睡满目标，真不错。', 'You met your sleep goal.')) : (gap <= 30 ? L('差一点点，也很棒。', 'So close, and still worth celebrating.') : L('新的一天，从这份记录开始。', 'A new day starts with this entry.'));
    let sentence = isEN() ? `Asleep at ${clock(record.sleepAt)}, awake at ${clock(record.wakeAt)}.` : `${clock(record.sleepAt)} 入睡，${clock(record.wakeAt)} 醒来。`;
    if (met) sentence += isEN() ? ` You slept ${formatDurationCN(duration)} and met your ${state.goals.sleepHours}-hour goal.` : ` 这一晚睡了 ${formatDurationCN(duration)}，达到了你的 ${state.goals.sleepHours} 小时目标。`;
    else sentence += isEN() ? ` You were ${gap} minutes short of your ${state.goals.sleepHours}-hour goal. Give sleep a little more room tonight.` : ` 距离 ${state.goals.sleepHours} 小时目标还差 ${gap} 分钟，今晚给睡眠多留一点时间。`;
    const stars = Array.from({ length: 18 }, (_, i) => `<i class="confetti" style="left:${8 + (i * 37) % 84}%;top:${i % 3 * 7}px;animation-delay:${(i % 6) * .07}s;background:${['#f29a70', '#6676cf', '#f5c36a'][i % 3]}"></i>`).join('');
    openPortal(`<div class="modal-layer" data-layer="modal"><section class="modal result-modal" role="dialog" aria-modal="true" aria-labelledby="result-title"><div class="result-stars" aria-hidden="true">${stars}</div>${modalCloseButton()}<div class="result-art">${icon('sunrise')}</div><div class="eyebrow">这一晚的记录已完成</div><h2 id="result-title">${title}</h2><div class="result-duration">${durationDisplay(duration)}</div><p>${sentence}</p><div class="modal-actions"><button class="btn btn-primary" type="button" data-action="result-records">${icon('chart')} 看看睡眠记录</button><button class="btn btn-ghost" type="button" data-action="close-modal">回到今晚</button></div></section></div>`, '.result-modal [data-action="close-modal"]');
  }

  function reminderMessage() {
    const reminderMins = htmlToMinutes(state.reminder.time);
    const targetMins = htmlToMinutes(state.goals.bedtime);
    let diff = targetMins - reminderMins;
    if (diff < 0) diff += 1440;
    if (diff <= 15) return L(`你的入睡目标是 ${state.goals.bedtime}，现在该收尾啦。把屏幕调暗一点，放下今天没做完的事吧。`, `Your bedtime goal is ${state.goals.bedtime}. Time to start winding down. Dim the screen and set down what can wait until tomorrow.`);
    return L(`距离你的 ${state.goals.bedtime} 入睡目标还有 ${diff} 分钟。把屏幕调暗一点，放下今天没做完的事吧。`, `You have ${diff} minutes until your ${state.goals.bedtime} bedtime goal. Dim the screen and set down what can wait until tomorrow.`);
  }
  function openReminderModal(isPreview = false) {
    openPortal(`<div class="modal-layer" data-layer="modal"><section class="modal reminder-modal" role="dialog" aria-modal="true" aria-labelledby="reminder-title">${modalCloseButton()}<div class="reminder-modal-art"><div class="reminder-moon">${icon('moon', 'fill')}</div></div><div class="reminder-modal-body"><div class="reminder-modal-label">${isPreview ? L('提醒预览', 'Reminder preview') : L(`睡前提醒 · ${escapeHTML(state.reminder.time)}`, `Bedtime reminder · ${escapeHTML(state.reminder.time)}`)}</div><h2 id="reminder-title">${L('该准备睡觉啦。', 'Time to wind down.')}</h2><p>${reminderMessage()}</p><div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="snooze-reminder">${L('10 分钟后再提醒', 'Remind me in 10 minutes')}</button><button class="btn btn-primary" type="button" data-action="close-modal">${icon('moon', 'fill')} ${L('好，这就去睡', 'Okay, heading to bed')}</button></div></div></section></div>`, '.reminder-modal [data-action="close-modal"]');
  }

  function openLanguageModal() {
    const pref = state.preferences.language || 'auto';
    const browserLang = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    const detected = String(browserLang).toLowerCase().startsWith('zh') ? 'zh' : 'en';
    const options = [
      { value: 'auto', title: L('跟随系统', 'Follow system'), desc: L(`自动检测设备语言，当前会显示${detected === 'zh' ? '中文' : '英文'}界面。`, `Detect your device language. Currently this shows ${detected === 'zh' ? 'Chinese' : 'English'}.`), icon: 'refresh', sample: detected === 'zh' ? '中文' : 'EN' },
      { value: 'zh', title: '简体中文', desc: L('始终使用简体中文界面。', 'Always use the Simplified Chinese interface.'), icon: 'book', sample: '中文' },
      { value: 'en', title: 'English', desc: L('始终使用英文界面。', 'Always use the English interface.'), icon: 'globe', sample: 'EN' }
    ];
    openPortal(`<div class="modal-layer" data-layer="modal"><section class="modal language-modal" role="dialog" aria-modal="true" aria-labelledby="language-title">${modalCloseButton()}<div class="modal-icon night">${icon('globe')}</div><h2 id="language-title">${L('选择界面语言', 'Choose interface language')}</h2><p class="modal-intro">${L('界面会立即切换，你的选择只保存在当前设备。', 'The interface changes instantly. Your choice is saved on this device.')}</p><div class="language-options" role="radiogroup" aria-label="${L('界面语言', 'Interface language')}">${options.map(option => `<button class="language-option ${pref === option.value ? 'active' : ''}" type="button" role="radio" aria-checked="${pref === option.value}" data-action="set-language" data-lang="${option.value}"><span class="language-option-icon">${icon(option.icon)}</span><span class="language-option-copy"><strong>${option.title}</strong><small>${option.desc}</small></span><span class="language-option-sample">${option.sample}</span>${pref === option.value ? `<span class="language-check">${icon('check')}</span>` : ''}</button>`).join('')}</div><p class="language-note">${icon('shield')} ${L('语言偏好只影响界面文字。你写下的树洞内容和私密日记会保持原文，不会被自动翻译或上传。', 'Language only changes interface text. Your Tree Hollow posts and private diary entries stay in their original language and are never auto-translated or uploaded.')}</p></section></div>`, '.language-modal [data-action="close-modal"]');
  }
  function setLanguagePreference(preference) {
    if (!['auto', 'zh', 'en'].includes(preference)) return;
    state.preferences.language = preference;
    currentLanguage = resolveLanguage(preference);
    saveState(); closeModal(); render();
    if (preference === 'en') toast('Language set to English', 'globe');
    else if (preference === 'zh') toast('界面语言已切换为简体中文', 'globe');
    else toast(L(`已跟随设备语言：${currentLanguage === 'zh' ? '简体中文' : 'English'}`, `Following your device language: ${currentLanguage === 'zh' ? '简体中文' : 'English'}`), 'globe');
  }

  // Tree hollow conversations -----------------------------------------------
  const TREE_ALIAS_POOL = ['匿名的晚风', '路过的云朵', '借宿的月光', '安静的银杏叶', '不具名的潮汐', '晚归的纸飞机'];
  const TREE_ALIAS_POOL_EN = ['The anonymous evening breeze', 'A passing cloud', 'Moonlight stopping by', 'A quiet ginkgo leaf', 'The unnamed tide', 'A paper plane heading home'];
  const TREE_ECHO_DATA = {
    hug: { alias: '替你撑伞的陌生人', aliasEn: 'A stranger holding an umbrella for you', tone: 1, content: '路过你的树洞，想轻轻抱抱你。不知道事情有没有变好一点，但你已经撑到了现在，这本身就很了不起。今晚记得好好吃饭，早点休息。', contentEn: 'I stopped by your Tree Hollow to send a gentle hug. I do not know if things are any better yet, but you have made it this far, and that matters. Eat something warm tonight and rest early.' },
    study: { alias: '刚合上书的同路人', aliasEn: 'A fellow student who just closed a book', tone: 0, content: '看到你的心事了。先别急着责怪自己，累的时候停下来歇一会儿，也是在为下一段路积攒力气。愿意把心事说出来，已经很勇敢了。', contentEn: 'I heard what you shared. Do not rush to blame yourself. Resting when you are tired is how you gather strength for the road ahead. Sharing this already took courage.' },
    friend: { alias: '也在学着做自己的刺猬', aliasEn: 'Someone learning to be comfortable alone', tone: 4, content: '想告诉你，你的感受很重要。不必勉强自己合群，也不用因为需要独处而觉得抱歉。懂你的人，会愿意按你的节奏靠近你。', contentEn: 'Your feelings matter. You do not have to force yourself to fit in or apologize for needing time alone. People who understand you will move at your pace.' },
    night: { alias: '恰好醒着的守夜人', aliasEn: 'A fellow night owl', tone: 3, content: '今晚的夜色里，多了一个也还没睡的人。把今天轻轻放下吧，没做完的事明天还在。晚安，愿你很快有一个好梦。', contentEn: 'There is one more person awake in the night with you. Set today down gently; unfinished things will still be there tomorrow. Good night — I hope sleep finds you soon.' },
    home: { alias: '拾到月光的邮差', aliasEn: 'A moonlight postman', tone: 2, content: '隔着屏幕抱抱想家的你。想家的时候，就去做一件和家有关的小事吧，给家里发条消息，或者吃一点熟悉的味道。', contentEn: 'Sending a hug across the screen. When you miss home, try one small thing connected to it: send a message, or eat something that tastes familiar.' },
    joy: { alias: '来沾一点甜味的云', aliasEn: 'A cloud here for a little sweetness', tone: 5, content: '谢谢你把这份小开心分享出来，我也跟着笑了一下。愿你以后的日子里，这样柔软的小好事常常发生。', contentEn: 'Thank you for sharing this little joy. It made me smile too. I hope gentle, happy things keep finding you.' }
  };
  function treeId(prefix) { return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`; }
  function pickFrom(list) { return list[Math.floor(Math.random() * list.length)]; }
  function openTreeComposeModal() {
    const moods = Object.entries(TREE_MOODS).map(([key, mood]) => `<button class="tree-mood-option mood-${key} ${key === 'hug' ? 'active' : ''}" type="button" data-action="pick-tree-mood" data-mood="${key}" aria-pressed="${key === 'hug'}">${icon(mood.icon)}<span>${translatePhrase(mood.label)}</span></button>`).join('');
    openPortal(`<div class="modal-layer" data-layer="modal"><section class="modal tree-compose-modal" role="dialog" aria-modal="true" aria-labelledby="tree-compose-title">${modalCloseButton()}<div class="compose-mark">${icon('leaf')}</div><h2 id="tree-compose-title">把心事写进树洞</h2><p class="modal-intro">不用署名。你的昵称、学院、年级和睡眠目标，都不会出现在这条心事里。</p><form id="tree-compose-form" novalidate><div class="field"><label>此刻的心情</label><div class="tree-mood-picker" role="group" aria-label="选择此刻的心情">${moods}</div></div><div class="field tree-text-field"><label for="tree-compose-text">想说的话</label><textarea id="tree-compose-text" name="content" maxlength="500" placeholder="慢慢写，树洞在听……" required></textarea><div class="tree-text-counter"><span>${icon('shield')} 不显示任何个人资料</span><span><b data-tree-counter>0</b> / 500</span></div></div><p class="form-error" role="alert"></p><div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">先留在心里</button><button class="btn btn-primary" type="submit">${icon('feather')} ${isSharedTree() ? L('发给受邀的朋友', 'Share with invited friends') : L('投进树洞', 'Leave in the hollow')}</button></div></form><div class="modal-tip">${icon(isSharedTree() ? 'shield' : 'sparkles')}<span>${isSharedTree() ? L('发出后会同步到共享试点树洞，受邀的朋友可以看到并回应。', 'Your post syncs to the shared pilot Tree Hollow, where invited friends can read and respond.') : L('发出后，模拟社区里的同学会给你一个抱抱和一封匿名回信。', 'After posting, members of the simulated community will send a hug and an anonymous reply.')}</span></div></section></div>`, '#tree-compose-text');
  }
  function treeReplyHTML(post, reply) {
    return `<div class="thread-reply ${reply.isMine ? 'mine' : ''}" data-reply-id="${escapeHTML(reply.id)}">${treeAvatarHTML(reply.tone)}<div class="reply-main"><div class="reply-head"><strong>${escapeHTML(reply.alias)}</strong>${reply.isMine ? `<span class="tree-mine-badge">${L('我的回信', 'My reply')}</span>` : ''}<time>${treeRelativeTime(reply.createdAt)}</time>${reply.isMine ? `<button class="row-btn reply-delete" type="button" data-action="tree-delete-reply" data-post-id="${escapeHTML(post.id)}" data-reply-id="${escapeHTML(reply.id)}" aria-label="${L('删除我的这封回信', 'Delete my reply')}" title="${L('删除回信', 'Delete reply')}">${icon('trash')}</button>` : (isSharedTree() ? `<button class="row-btn reply-report" type="button" data-action="tree-report" data-post-id="${escapeHTML(post.id)}" data-reply-id="${escapeHTML(reply.id)}" data-target="reply" aria-label="${L('举报这封回信', 'Report this reply')}" title="${L('举报', 'Report')}">${icon('flag')}</button>` : '')}</div><p>${treeMultiline(reply.content)}</p></div></div>`;
  }
  function openThreadModal(postId, focusReply = false) {
    const post = treeFindPost(postId);
    if (!post) { toast(L('这条心事已经不在了', 'This post is no longer available'), 'info'); return; }
    const mood = TREE_MOODS[post.mood] || TREE_MOODS.hug;
    const replies = treeRepliesSorted(post);
    const replyList = replies.length ? replies.map(reply => treeReplyHTML(post, reply)).join('') : `<div class="thread-empty"><span>${icon('mail')}</span><div><strong>还没有回信</strong><p>也许你的这一封，会成为照进树洞的第一束微光。</p></div></div>`;
    const echoComing = state.treehole.pendingEcho && state.treehole.pendingEcho.postId === post.id;
    const composer = post.isMine ? `<div class="thread-waiting">${icon('clock')}<div><strong>${L('心事已经被树洞收好了', 'Your thought is safe in the hollow')}</strong><span>${echoComing ? L('路过的人可以给它抱抱或写回信。片刻之后，这里会收到一阵小小的回声。', 'Others can send a hug or reply. A small echo will arrive here in a moment.') : L('路过的人可以给它抱抱或写回信。每一份收到的温柔，都会被树洞好好留在这里。', 'Others can send a hug or reply. Every bit of kindness received will stay here.')}</span></div></div>` : `<form class="thread-compose" id="tree-reply-form" data-post-id="${escapeHTML(post.id)}" novalidate><div class="thread-compose-top">${treeAvatarHTML(4)}<div class="reply-main"><label for="tree-reply-text">${L('给 TA 写一封匿名回信', 'Write an anonymous reply')}</label><textarea id="tree-reply-text" name="content" maxlength="300" placeholder="${L('不用急着给答案，一句认真听见的话就很好……', 'No need to solve it. A few sincere words are enough…')}" required></textarea></div></div><div class="thread-compose-foot"><span>${icon('shield')} ${L('以匿名身份寄出，不会显示你的昵称', 'Sent anonymously; your nickname stays hidden')}</span><span><b data-tree-counter>0</b> / 300</span></div><p class="form-error" role="alert"></p><div class="thread-send-row"><span class="thread-compose-gentle">${icon('leaf')} ${L('不评判，只陪伴', 'Listen without judging')}</span><button class="btn btn-primary btn-sm" type="submit">${icon('mail')} ${L('匿名寄出', 'Send anonymously')}</button></div></form>`;
    openPortal(`<div class="modal-layer" data-layer="modal"><section class="modal thread-modal mood-${escapeHTML(post.mood)}" role="dialog" aria-modal="true" aria-labelledby="thread-title">${modalCloseButton()}<div class="thread-head"><div class="thread-head-top"><div class="tree-author">${treeAvatarHTML(post.tone)}<div><div class="tree-author-name"><strong>${escapeHTML(post.alias)}</strong>${post.isMine ? `<span class="tree-mine-badge">${L('我的投递', 'My post')}</span>` : ''}</div><span class="tree-author-meta">${treeRelativeTime(post.createdAt)} · ${L('匿名投递', 'Anonymous')}</span></div></div><span class="tree-mood mood-${escapeHTML(post.mood)}">${icon(mood.icon)}${translatePhrase(mood.label)}</span></div><p class="thread-original-text" id="thread-title">${treeMultiline(post.content)}</p><div class="thread-original-actions">${treeHugButtonHTML(post)}<span class="thread-anon-note">${icon('shield')} ${L('不显示昵称、学院与头像', 'No nickname, college or avatar shown')}</span>${isSharedTree() && !post.isMine ? `<button class="thread-report-link" type="button" data-action="tree-report" data-post-id="${escapeHTML(post.id)}" data-target="post">${icon('flag')} ${L('举报', 'Report')}</button>` : ''}</div></div><div class="thread-replies-section"><div class="thread-section-title"><span>${icon('mail')} ${L('匿名的回信', 'Anonymous replies')}</span><b>${replies.length}</b></div><div class="thread-replies">${replyList}</div></div>${composer}</section></div>`, focusReply && !post.isMine ? '#tree-reply-text' : '.thread-modal [data-action="close-modal"]');
  }
  function openTreeDeleteConfirm(kind, postId, replyId = '') {
    const post = treeFindPost(postId);
    if (!post) return;
    const isPost = kind === 'post';
    openPortal(`<div class="modal-layer" data-layer="modal"><section class="modal confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="tree-delete-title">${modalCloseButton()}<div class="modal-icon night" style="color:var(--danger);background:#fbe9e6;box-shadow:none">${icon('trash')}</div><h2 id="tree-delete-title">${isPost ? '收回这条心事？' : '删除这封回信？'}</h2><p>${isPost ? '删除后，这条心事以及它收到的抱抱和回信都会从当前浏览器中移除，无法恢复。' : '删除后，这封匿名回信将从这一晚的树洞里消失，无法恢复。'}</p><div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">先留着</button><button class="btn btn-danger" type="button" data-action="confirm-tree-delete" data-kind="${isPost ? 'post' : 'reply'}" data-post-id="${escapeHTML(postId)}" data-reply-id="${escapeHTML(replyId)}">确认删除</button></div></section></div>`, '.modal-actions .btn-ghost');
  }
  function openPilotJoinModal() {
    if (!pilot.configured) { toast(L('共享树洞尚未配置完成，请联系试点管理员。', 'The shared Tree Hollow is not configured yet. Contact the pilot administrator.'), 'info'); return; }
    openPortal(`<div class="modal-layer" data-layer="modal"><section class="modal pilot-join-modal" role="dialog" aria-modal="true" aria-labelledby="pilot-join-title">${modalCloseButton()}<div class="modal-icon night">${icon('key')}</div><h2 id="pilot-join-title">${L('加入共享树洞试点', 'Join the shared Tree Hollow pilot')}</h2><p class="modal-intro">${L('输入朋友发给你的邀请码。加入后会生成一个不与真实身份关联的匿名化名，进入凭证只保存在这台设备上。', 'Enter the invite code you received. We will create an anonymous alias unrelated to your real identity, and store this device\'s entry pass only here.')}</p><form id="pilot-join-form" class="modal-form" novalidate><div class="field"><label for="pilot-invite-code">${L('试点邀请码', 'Pilot invite code')}</label><input id="pilot-invite-code" name="inviteCode" type="text" maxlength="200" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${L('粘贴朋友发给你的邀请码', 'Paste the invite code shared with you')}" required></div><p class="form-error" role="alert"></p><div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">${L('取消', 'Cancel')}</button><button class="btn btn-primary" type="submit">${icon('key')} ${L('匿名加入', 'Join anonymously')}</button></div></form><div class="pilot-join-note">${icon('shield')}<span>${L('只会共享你主动发布的树洞内容。睡眠记录、提醒和私密日记仍然留在本机。', 'Only Tree Hollow content you choose to post is shared. Sleep entries, reminders and private diaries stay on this device.')}</span></div></section></div>`, '#pilot-invite-code');
  }
  function openTreeReportModal(postId, targetType = 'post', replyId = '') {
    if (!isSharedTree()) return;
    const reasons = [
      ['harassment', L('骚扰、攻击或让人不舒服', 'Harassment, attacks or upsetting behavior')], ['spam', L('广告或垃圾信息', 'Spam or advertising')],
      ['self_harm', L('担心有人伤害自己', 'Concern that someone may hurt themselves')], ['privacy', L('泄露隐私或联系方式', 'Exposes private information or contact details')], ['other', L('其他问题', 'Something else')]
    ];
    openPortal(`<div class="modal-layer" data-layer="modal"><section class="modal report-modal" role="dialog" aria-modal="true" aria-labelledby="report-title">${modalCloseButton()}<div class="modal-icon night" style="color:#9d5b46;background:#ffeadf;box-shadow:none">${icon('flag')}</div><h2 id="report-title">${L('举报这条内容', 'Report this content')}</h2><p class="modal-intro">${L('举报只发送给试点管理员，不会通知对方，也不会自动公开你的身份。', 'Reports go only to the pilot moderator. The author is not notified, and your identity is not made public.')}</p><form id="tree-report-form" data-post-id="${escapeHTML(postId)}" data-target="${targetType === 'reply' ? 'reply' : 'post'}" data-reply-id="${escapeHTML(replyId)}" class="modal-form" novalidate><div class="field"><label>${L('发生了什么？', 'What happened?')}</label><div class="report-reasons" role="radiogroup" aria-label="${L('举报原因', 'Report reason')}">${reasons.map(([key, label], index) => `<button class="report-reason ${index === 0 ? 'active' : ''}" type="button" role="radio" aria-checked="${index === 0}" data-action="pick-report-reason" data-reason="${key}">${label}</button>`).join('')}</div></div><div class="field"><label for="report-note">${L('补充说明（可选）', 'Anything to add? (optional)')}</label><textarea id="report-note" name="note" class="report-note" maxlength="200" placeholder="${L('写下管理员需要知道的情况……', 'Tell the moderator what they should know…')}"></textarea></div><p class="form-error" role="alert"></p><div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">${L('取消', 'Cancel')}</button><button class="btn btn-danger" type="submit">${icon('flag')} ${L('提交举报', 'Send report')}</button></div></form></section></div>`, '.report-modal [data-action="close-modal"]');
  }
  async function joinPilotTree(form) {
    setFormError(form, '');
    const inviteCode = form.elements.inviteCode.value.trim();
    if (!inviteCode) { setFormError(form, L('请输入邀请码。', 'Enter the invite code.')); return; }
    const submit = $('button[type="submit"]', form); if (submit) { submit.disabled = true; submit.style.opacity = '.7'; }
    try {
      const data = await pilotApi('/api/tree/join', { method: 'POST', body: { inviteCode, locale: currentLanguage }, token: '' });
      writePilotToken(data.token); pilot.user = data.user; pilot.configured = true; closeModal();
      await refreshPilotPosts({ renderNow: false }); render();
      toast(L(`已匿名加入，你的身份是「${pilot.user.alias}」`, `You joined anonymously as “${pilot.user.alias}”`), 'shield');
    } catch (error) {
      if (submit) { submit.disabled = false; submit.style.opacity = ''; }
      setFormError(form, pilotErrorText(error));
    }
  }
  async function submitPilotPost(form) {
    setFormError(form, '');
    const content = form.elements.content.value.trim();
    if (content.length < 2) { setFormError(form, L('再多写一点点吧，至少写下两个字的心里话。', 'Write a little more — at least two characters.')); return; }
    if (content.length > 500) { setFormError(form, L('这条心事超过了 500 个字，可以分成两次慢慢说。', 'This post is over 500 characters. Try sharing it in two parts.')); return; }
    const selectedMood = $('.tree-mood-option.active', form); const mood = selectedMood && TREE_MOODS[selectedMood.dataset.mood] ? selectedMood.dataset.mood : 'hug';
    const submit = $('button[type="submit"]', form); if (submit) { submit.disabled = true; submit.style.opacity = '.7'; }
    try {
      await pilotApi('/api/tree/posts', { method: 'POST', body: { mood, content } });
      closeModal(); await refreshPilotPosts({ renderNow: false }); treeFilter = 'all'; render();
      toast(L('心事已同步到共享树洞，等朋友来回应', 'Your post is live. Friends can now respond.'), 'leaf');
    } catch (error) { if (submit) { submit.disabled = false; submit.style.opacity = ''; } setFormError(form, pilotErrorText(error)); if (error.status === 401) { closeModal(); render(); } }
  }
  async function submitPilotReply(form, post) {
    setFormError(form, '');
    const content = form.elements.content.value.trim();
    if (content.length < 2) { setFormError(form, L('再写一点点吧，让 TA 知道有人认真听见了。', 'Write a little more so they know someone truly listened.')); return; }
    if (content.length > 300) { setFormError(form, L('匿名回信最多 300 个字，可以把想说的话再轻轻收一收。', 'Anonymous replies can be up to 300 characters. Try tightening your message a little.')); return; }
    const submit = $('button[type="submit"]', form); if (submit) { submit.disabled = true; submit.style.opacity = '.7'; }
    try {
      await pilotApi(`/api/tree/posts/${encodeURIComponent(post.id)}/replies`, { method: 'POST', body: { content } });
      closeModal(); await refreshPilotPosts({ renderNow: false }); render(); openThreadModal(post.id, false);
      toast(L('匿名回信已经送达，朋友重新打开即可看到', 'Your anonymous reply was sent. Your friend will see it when they refresh.'), 'mail');
    } catch (error) { if (submit) { submit.disabled = false; submit.style.opacity = ''; } setFormError(form, pilotErrorText(error)); if (error.status === 401) { closeModal(); render(); } }
  }
  async function submitPilotReport(form) {
    setFormError(form, '');
    const active = $('.report-reason.active', form); if (!active) { setFormError(form, L('请选择举报原因。', 'Choose a reason for the report.')); return; }
    const submit = $('button[type="submit"]', form); if (submit) { submit.disabled = true; submit.style.opacity = '.7'; }
    try {
      await pilotApi(`/api/tree/posts/${encodeURIComponent(form.dataset.postId)}/report`, { method: 'POST', body: { targetType: form.dataset.target, replyId: form.dataset.replyId, reason: active.dataset.reason, note: form.elements.note.value.trim() } });
      closeModal(); render(); toast(L('举报已提交给试点管理员，谢谢你的守护', 'Report sent to the pilot moderator. Thank you for looking out for others.'), 'shield');
    } catch (error) { if (submit) { submit.disabled = false; submit.style.opacity = ''; } setFormError(form, pilotErrorText(error)); }
  }
  async function hugPilotPost(post) {
    try {
      const data = await pilotApi(`/api/tree/posts/${encodeURIComponent(post.id)}/hugs`, { method: 'POST' });
      post.huggedByMe = true; post.hugCount = Number(data.hugCount);
      $$('.hug-btn').filter(btn => btn.dataset.id === post.id).forEach(btn => {
        btn.classList.add('active', 'hug-pop'); btn.setAttribute('aria-pressed', 'true'); btn.setAttribute('aria-label', L(`已抱抱，当前 ${post.hugCount} 个`, `Hug sent, ${post.hugCount} so far`));
        const label = $('.hug-label', btn); if (label) label.textContent = L('已抱抱', 'Hug sent');
        const count = $('[data-hug-count]', btn); if (count) count.textContent = post.hugCount;
        setTimeout(() => btn.classList.remove('hug-pop'), 520);
      });
      const total = pilot.posts.reduce((sum, item) => sum + Number(item.hugCount || 0), 0);
      $$('[data-tree-hug-total]').forEach(node => { node.textContent = total.toLocaleString(isEN() ? 'en-US' : 'zh-CN'); });
      toast(L('你的抱抱已经送到啦', 'Your hug has been sent.'), 'hug');
    } catch (error) {
      if (error.status === 401) { closeModal(); clearPilotSession(); render(); }
      toast(pilotErrorText(error), 'info');
    }
  }
  async function deletePilotTreeItem(kind, postId, replyId = '') {
    try {
      const path = kind === 'post' ? `/api/tree/posts/${encodeURIComponent(postId)}` : `/api/tree/replies/${encodeURIComponent(replyId)}`;
      await pilotApi(path, { method: 'DELETE' });
      closeModal(); await refreshPilotPosts({ renderNow: false }); render();
      toast(kind === 'post' ? L('心事已从共享树洞收回', 'Your post has been removed from the shared Tree Hollow.') : L('这封回信已删除', 'This reply has been deleted.'), 'trash');
    } catch (error) {
      closeModal(); if (error.status === 401) clearPilotSession(); toast(pilotErrorText(error), 'info'); render();
    }
  }
  async function refreshPilotFromButton() {
    if (!isSharedTree()) return;
    await refreshPilotPosts({ renderNow: false }); render();
    if (!pilot.user) return;
    toast(pilot.error ? pilotErrorText(pilot.error) : L('已刷新朋友们的回应', 'Refreshed replies from friends.'), pilot.error ? 'info' : 'refresh');
  }
  function processTreeEcho() {
    if (isSharedTree()) return;
    const pending = state.treehole.pendingEcho;
    if (!pending || Date.now() < pending.dueAt) return;
    const post = state.treehole.posts.find(item => item.id === pending.postId);
    if (!post || !post.isMine) { state.treehole.pendingEcho = null; saveState(); return; }
    if (pending.stage === 0) {
      post.hugCount = Number(post.hugCount || 0) + 1;
      pending.stage = 1;
      pending.dueAt = Date.now() + 4200;
      saveState();
      toast(L('有人看到了你的心事，给了一个抱抱', 'Someone saw your post and sent a hug'), 'hug');
    } else {
      const echo = TREE_ECHO_DATA[post.mood] || TREE_ECHO_DATA.hug;
      post.hugCount = Number(post.hugCount || 0) + 2;
      post.replies = post.replies || [];
      post.replies.push({ id: treeId('tree-reply'), alias: isEN() ? echo.aliasEn : echo.alias, tone: echo.tone, content: isEN() ? echo.contentEn : echo.content, createdAt: new Date().toISOString(), isMine: false });
      state.treehole.pendingEcho = null;
      saveState();
      toast(L('一封匿名回信，悄悄抵达了你的树洞', 'An anonymous reply has arrived in your Tree Hollow'), 'mail');
    }
    if (currentRoute() === 'tree' && !$('[data-layer="modal"]')) render();
  }

  // Private diary editor, reader and safe local photo handling ----------------
  function diaryDraftPhotosHTML() {
    const photos = diaryDraftImages.map((src, index) => `<div class="diary-draft-photo"><img src="${escapeHTML(src)}" alt="待保存的日记配图 ${index + 1}"><button type="button" data-action="diary-remove-draft" data-index="${index}" aria-label="移除第 ${index + 1} 张照片" title="移除照片">${icon('close')}</button></div>`).join('');
    const processing = diaryProcessingImages > 0 ? `<div class="diary-draft-photo diary-photo-processing"><span class="diary-spinner"></span><small>正在整理 ${diaryProcessingImages} 张照片…</small></div>` : '';
    const remaining = 6 - diaryDraftImages.length - diaryProcessingImages;
    const addTile = remaining > 0 ? `<label class="diary-upload-tile" for="diary-image-input">${icon('image')}<strong>${L('从相册选择', 'Choose from library')}</strong><small>${L(`还可添加 ${remaining} 张`, `${remaining} more`)}</small></label>` : '';
    return photos + processing + addTile;
  }
  function renderDiaryDraftPhotos() {
    const area = $('[data-diary-photos]');
    if (!area) return;
    area.innerHTML = diaryDraftPhotosHTML();
    localizeDOM(area);
    area.classList.toggle('has-photos', diaryDraftImages.length > 0 || diaryProcessingImages > 0);
    const counter = $('[data-diary-photo-count]');
    if (counter) counter.textContent = diaryDraftImages.length;
  }
  function openDiaryComposer(editId = null) {
    const editing = editId ? diaryEntries.find(entry => entry.id === editId) : null;
    if (editId && !editing) { toast('没有找到这篇日记', 'info'); return; }
    diaryDraftGeneration += 1;
    diaryEditingId = editing ? editing.id : null;
    diaryDraftImages = editing && Array.isArray(editing.images) ? [...editing.images] : [];
    diaryProcessingImages = 0;
    const selectedMood = editing && DIARY_MOODS[editing.mood] ? editing.mood : 'calm';
    const moods = Object.entries(DIARY_MOODS).map(([key, mood]) => `<button class="diary-mood-option dm-${key} ${key === selectedMood ? 'active' : ''}" type="button" data-action="pick-diary-mood" data-mood="${key}" aria-pressed="${key === selectedMood}">${icon(mood.icon)}<span>${mood.label}</span></button>`).join('');
    openPortal(`<div class="modal-layer" data-layer="modal"><section class="modal diary-compose-modal" role="dialog" aria-modal="true" aria-labelledby="diary-compose-title">${modalCloseButton()}<div class="diary-compose-head"><span class="diary-compose-mark">${icon(editing ? 'edit' : 'book')}</span><div><div class="diary-compose-overline">${editing ? 'EDIT A PRIVATE PAGE' : 'A NEW PRIVATE PAGE'}</div><h2 id="diary-compose-title">${editing ? '重新翻开这一页' : '写给今天的自己'}</h2><p>${editing ? '修改后的内容仍只保存在当前设备。' : '不必完美，也不用迎合谁。这里只需要对你自己诚实。'}</p></div></div><form id="diary-form" data-edit-id="${editing ? escapeHTML(editing.id) : ''}" novalidate><div class="field diary-title-field"><label for="diary-title">标题 <span>可选</span></label><input id="diary-title" name="title" type="text" maxlength="50" value="${editing ? escapeHTML(editing.title || '') : ''}" placeholder="给今天起个名字，或者留白……" autocomplete="off"></div><div class="field diary-mood-field"><label>此刻的心情</label><div class="diary-mood-picker" role="group" aria-label="选择日记心情">${moods}</div></div><div class="field diary-content-field"><label for="diary-content">今天想记下什么</label><textarea id="diary-content" name="content" maxlength="5000" placeholder="今天发生了什么？此刻的你，又是什么感觉……" required>${editing ? escapeHTML(editing.content) : ''}</textarea><div class="diary-content-counter"><span>${icon('lock')} 只保存在当前浏览器</span><span><b data-diary-counter>${editing ? editing.content.length : 0}</b> / 5000</span></div></div><div class="diary-photo-field"><div class="diary-photo-head"><label for="diary-image-input">配上照片 <span>可选 · 最多 6 张</span></label><span><b data-diary-photo-count>${diaryDraftImages.length}</b> / 6</span></div><div class="diary-photo-area" data-diary-photos>${diaryDraftPhotosHTML()}</div><input class="sr-only" id="diary-image-input" type="file" accept="image/*" multiple><p class="diary-photo-note">${icon('shield')} 点击后由浏览器唤起系统相册或文件选择器；只读取你主动选中的照片，并在本机压缩保存，不会上传。</p></div><p class="form-error" role="alert"></p><div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">先合上日记</button><button class="btn btn-diary" type="submit">${icon('lock')} ${editing ? '保存这次修改' : '锁进日记本'}</button></div></form></section></div>`, '#diary-title');
  }
  function compressDiaryImage(file) {
    return new Promise((resolve, reject) => {
      if (!file || (file.type && !file.type.startsWith('image/'))) { reject(new Error('not-image')); return; }
      if (file.size > 25 * 1024 * 1024) { reject(new Error('too-large')); return; }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('read-failed'));
      reader.onload = () => {
        const image = new Image();
        image.onerror = () => reject(new Error('decode-failed'));
        image.onload = () => {
          try {
            const width = image.naturalWidth || image.width;
            const height = image.naturalHeight || image.height;
            if (!width || !height) { reject(new Error('empty-image')); return; }
            const scale = Math.min(1, 1600 / Math.max(width, height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(width * scale));
            canvas.height = Math.max(1, Math.round(height * scale));
            const context = canvas.getContext('2d');
            if (!context) { reject(new Error('canvas-unavailable')); return; }
            context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height);
            context.imageSmoothingEnabled = true; context.imageSmoothingQuality = 'high';
            context.drawImage(image, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', 0.82));
          } catch (error) { reject(error); }
        };
        image.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  }
  async function handleDiaryImageFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const contextGeneration = diaryDraftGeneration;
    const capacity = 6 - diaryDraftImages.length - diaryProcessingImages;
    if (capacity <= 0) { toast('每篇日记最多保存 6 张照片', 'image'); return; }
    if (files.length > capacity) toast(`还可以添加 ${capacity} 张，已先为你处理前面的照片`, 'info');
    const selected = files.slice(0, capacity);
    diaryProcessingImages += selected.length;
    renderDiaryDraftPhotos();
    const results = await Promise.allSettled(selected.map(file => compressDiaryImage(file)));
    if (contextGeneration !== diaryDraftGeneration) return;
    let failed = 0;
    results.forEach(result => { if (result.status === 'fulfilled') diaryDraftImages.push(result.value); else failed += 1; });
    diaryProcessingImages = Math.max(0, diaryProcessingImages - selected.length);
    renderDiaryDraftPhotos();
    if (failed) toast(`${failed} 张图片无法读取，请尝试 JPG、PNG 或 WebP 格式的图片`, 'info');
    else if (diaryDraftImages.length) toast(`已把 ${Math.min(selected.length, diaryDraftImages.length)} 张照片放进日记`, 'image');
  }
  async function saveDiaryEntry(form) {
    setFormError(form, '');
    if (diaryProcessingImages > 0) { setFormError(form, '照片还在整理中，稍等片刻再保存。'); return; }
    const content = form.elements.content.value.trim();
    const title = form.elements.title.value.trim();
    const activeMood = $('.diary-mood-option.active', form);
    const mood = activeMood && DIARY_MOODS[activeMood.dataset.mood] ? activeMood.dataset.mood : 'calm';
    if (!content) { setFormError(form, '至少写下一句话，再把它锁进日记本吧。'); const field = $('#diary-content'); if (field) field.focus(); return; }
    if (content.length > 5000) { setFormError(form, '这篇日记超过了 5000 个字，可以分成两页来写。'); return; }
    if (title.length > 50) { setFormError(form, '标题请控制在 50 个字以内。'); return; }
    if (diaryDraftImages.length > 6) { setFormError(form, '每篇日记最多保存 6 张照片。'); return; }
    const now = new Date().toISOString();
    const editingId = diaryEditingId;
    const original = editingId ? diaryEntries.find(entry => entry.id === editingId) : null;
    if (editingId && !original) { setFormError(form, '没有找到原来的日记，可能已经被删除。'); return; }
    const entry = original ? { ...original, title, content, mood, images: [...diaryDraftImages], updatedAt: now } : { id: diaryId(), title, content, mood, images: [...diaryDraftImages], createdAt: now, updatedAt: now };
    const submit = $('button[type="submit"]', form);
    if (submit) { submit.disabled = true; submit.style.opacity = '.72'; }
    try {
      await DiaryStore.put(entry);
      const index = diaryEntries.findIndex(item => item.id === entry.id);
      if (index >= 0) diaryEntries[index] = entry; else diaryEntries.push(entry);
      diaryEntries.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      diaryStorageError = false;
      closeModal(); render();
      toast(editingId ? '这一页已经重新锁好' : '这一页已锁进你的私密日记本', 'lock');
    } catch (error) {
      console.error('保存私密日记失败', error);
      setFormError(form, '保存没有成功，可能是浏览器存储空间不足。请删除一些大照片后再试。');
      if (submit) { submit.disabled = false; submit.style.opacity = ''; }
    }
  }
  function diaryId() { return `diary-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`; }
  function diaryReadPhotosHTML(images) {
    if (!images.length) return '';
    return `<div class="diary-read-photos count-${Math.min(images.length, 6)}">${images.map((src, index) => `<button class="diary-read-photo" type="button" data-action="diary-view-photo" data-index="${index}" aria-label="放大查看第 ${index + 1} 张照片"><img src="${escapeHTML(src)}" alt="日记配图 ${index + 1}"></button>`).join('')}</div>`;
  }
  function openDiaryReader(id) {
    const entry = diaryEntries.find(item => item.id === id);
    if (!entry) { toast('这篇日记已经不在了', 'info'); return; }
    const mood = DIARY_MOODS[entry.mood] || DIARY_MOODS.calm;
    const date = new Date(entry.createdAt);
    const images = Array.isArray(entry.images) ? entry.images : [];
    diaryReaderImages = images;
    diaryLightboxIndex = 0;
    const edited = diaryWasEdited(entry) ? `<span>${icon('edit')} ${L(`编辑于 ${formatMonthDay(entry.updatedAt)} ${clock(entry.updatedAt)}`, `Edited ${formatMonthDay(entry.updatedAt)} at ${clock(entry.updatedAt)}`)}</span>` : '';
    const lightbox = images.length ? `<div class="diary-lightbox" data-diary-lightbox hidden><button class="diary-lightbox-close" type="button" data-action="diary-lightbox-close" aria-label="关闭大图">${icon('close')}</button>${images.length > 1 ? `<button class="diary-lightbox-nav prev" type="button" data-action="diary-lightbox-prev" aria-label="上一张">${icon('chevron')}</button><button class="diary-lightbox-nav next" type="button" data-action="diary-lightbox-next" aria-label="下一张">${icon('chevron')}</button>` : ''}<figure><img src="${escapeHTML(images[0])}" alt="放大的日记配图"><figcaption><span data-lightbox-count>1 / ${images.length}</span><small>仅自己可见</small></figcaption></figure></div>` : '';
    openPortal(`<div class="modal-layer" data-layer="modal"><section class="modal diary-read-modal dm-${escapeHTML(entry.mood || 'calm')}" role="dialog" aria-modal="true" aria-labelledby="diary-read-title">${modalCloseButton()}<div class="diary-read-top"><div class="diary-read-date"><span>${isEN() ? new Intl.DateTimeFormat('en-US', { month: 'short' }).format(date) : `${date.getMonth() + 1}月`}</span><strong>${pad2(date.getDate())}</strong><small>${date.getFullYear()} · ${weekdayName(date)}</small></div><div class="diary-read-info"><div class="diary-read-tags"><span class="diary-mood">${icon(mood.icon)}${translatePhrase(mood.label)}</span><span class="diary-read-private">${icon('lock')} ${L('仅自己可见', 'Private to you')}</span></div><p>${L(`${clock(date)} 写下`, `Written at ${clock(date)}`)}${edited}</p></div></div><h2 id="diary-read-title" data-no-i18n>${escapeHTML(diaryTitle(entry))}</h2><div class="diary-read-rule"><span></span>${icon('leaf')}<span></span></div><div class="diary-read-body">${treeMultiline(entry.content)}</div>${diaryReadPhotosHTML(images)}<div class="diary-read-footer"><span class="diary-read-footnote">${icon('shield')} ${L('这篇日记与配图只保存在当前设备，不会被公开。', 'This entry and its photos are stored only on this device and will never be made public.')}</span><div class="diary-read-actions"><button class="btn btn-ghost btn-sm diary-read-delete" type="button" data-action="diary-delete" data-id="${escapeHTML(entry.id)}">${icon('trash')} ${L('删除', 'Delete')}</button><button class="btn btn-diary btn-sm" type="button" data-action="diary-edit" data-id="${escapeHTML(entry.id)}">${icon('edit')} ${L('编辑日记', 'Edit entry')}</button></div></div></section></div>${lightbox}`, '.diary-read-modal [data-action="close-modal"]');
  }
  function updateDiaryLightbox() {
    const box = $('[data-diary-lightbox]');
    if (!box || !diaryReaderImages.length) return;
    diaryLightboxIndex = (diaryLightboxIndex + diaryReaderImages.length) % diaryReaderImages.length;
    $('figure img', box).src = diaryReaderImages[diaryLightboxIndex];
    const count = $('[data-lightbox-count]', box); if (count) count.textContent = `${diaryLightboxIndex + 1} / ${diaryReaderImages.length}`;
  }
  function openDiaryLightbox(index) {
    const box = $('[data-diary-lightbox]');
    if (!box) return;
    diaryLightboxIndex = Number(index) || 0;
    box.hidden = false;
    updateDiaryLightbox();
    const close = $('.diary-lightbox-close', box); if (close) close.focus({ preventScroll: true });
  }
  function closeDiaryLightbox() {
    const box = $('[data-diary-lightbox]');
    if (!box || box.hidden) return false;
    box.hidden = true;
    return true;
  }
  function openDiaryDeleteConfirm(id) {
    const entry = diaryEntries.find(item => item.id === id);
    if (!entry) return;
    const photoCount = Array.isArray(entry.images) ? entry.images.length : 0;
    openPortal(`<div class="modal-layer" data-layer="modal"><section class="modal confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="diary-delete-title">${modalCloseButton()}<div class="modal-icon night" style="color:var(--danger);background:#fbe9e6;box-shadow:none">${icon('trash')}</div><h2 id="diary-delete-title">撕掉这一页日记？</h2><p>${L(`“${escapeHTML(diaryTitle(entry))}”的正文${photoCount ? `和 ${photoCount} 张照片` : ''}将从当前浏览器永久删除，无法恢复。`, `“${escapeHTML(diaryTitle(entry))}”${photoCount ? ` and its ${photoCount} ${photoCount === 1 ? 'photo' : 'photos'}` : ''} will be permanently deleted from this browser and cannot be restored.`)}</p><div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">先留着</button><button class="btn btn-danger" type="button" data-action="confirm-diary-delete" data-id="${escapeHTML(id)}">确认删除</button></div></section></div>`, '.modal-actions .btn-ghost');
  }
  function openDiaryClearConfirm() {
    const photos = diaryEntries.reduce((sum, entry) => sum + (Array.isArray(entry.images) ? entry.images.length : 0), 0);
    openPortal(`<div class="modal-layer" data-layer="modal"><section class="modal confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="diary-clear-title">${modalCloseButton()}<div class="modal-icon night" style="color:var(--danger);background:#fbe9e6;box-shadow:none">${icon('trash')}</div><h2 id="diary-clear-title">清空整本私密日记？</h2><p>${L(`当前浏览器里的 ${diaryEntries.length} 篇日记${photos ? `和 ${photos} 张照片` : ''}都会被永久删除，无法恢复。树洞、睡眠记录和其他设置不会受影响。`, `All ${diaryEntries.length} ${diaryEntries.length === 1 ? 'entry' : 'entries'}${photos ? ` and ${photos} ${photos === 1 ? 'photo' : 'photos'}` : ''} in this browser will be permanently deleted and cannot be restored. Tree Hollow, sleep logs and other settings are unaffected.`)}</p><div class="modal-actions"><button class="btn btn-ghost" type="button" data-action="close-modal">取消</button><button class="btn btn-danger" type="button" data-action="confirm-diary-clear">确认全部清空</button></div></section></div>`, '.modal-actions .btn-ghost');
  }
  async function deleteDiaryEntry(id) {
    try {
      await DiaryStore.remove(id); diaryEntries = diaryEntries.filter(entry => entry.id !== id); closeModal(); render(); toast('这一页已经永久删除', 'trash');
    } catch (error) { console.error('删除日记失败', error); toast('删除没有成功，请稍后再试', 'info'); }
  }
  async function clearAllDiaryEntries() {
    try {
      await DiaryStore.clear(); diaryEntries = []; diaryFilter = 'all'; closeModal(); render(); toast('私密日记本已经清空', 'trash');
    } catch (error) { console.error('清空日记失败', error); toast('清空没有成功，请稍后再试', 'info'); }
  }

  // Toasts & notifications --------------------------------------------------

  // Toasts & notifications --------------------------------------------------
  function toast(message, iconName = 'check') {
    const root = $('#toast-root');
    root.innerHTML = '';
    const node = document.createElement('div');
    node.className = 'toast';
    node.innerHTML = `${icon(iconName)}<span>${escapeHTML(translatePhrase(message))}</span>`;
    root.appendChild(node);
    setTimeout(() => { node.classList.add('out'); setTimeout(() => node.remove(), 260); }, 2700);
  }
  async function sendSystemNotification(title, body) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return false;
    const options = { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'campus-sleep-reminder', renotify: true, data: { url: './#/home' } };
    try {
      if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
        const registration = await navigator.serviceWorker.ready;
        await registration.showNotification(title, options);
      } else {
        new Notification(title, options);
      }
      return true;
    } catch (error) {
      console.warn('系统通知发送失败', error);
      return false;
    }
  }
  async function handleNotificationAction() {
    if (!('Notification' in window)) { openHelpModal('notify'); return; }
    if (Notification.permission === 'granted') {
      const ok = await sendSystemNotification(L('校园睡 · 测试通知', 'Campus Sleep · Test notification'), L('通知已开启。到了设定的睡前时间，我们会这样提醒你。', 'Notifications are on. This is how we will remind you at bedtime.'));
      toast(ok ? '测试通知已发送' : '通知发送失败，请检查系统权限', ok ? 'bell' : 'info');
      return;
    }
    if (Notification.permission === 'denied') { openHelpModal('notify'); return; }
    try {
      const permission = await Notification.requestPermission();
      render();
      if (permission === 'granted') { toast('浏览器通知已开启', 'bell'); await sendSystemNotification(L('校园睡 · 通知已开启', 'Campus Sleep · Notifications on'), L('到了设定的睡前时间，我们会这样提醒你。', 'This is how we will remind you when it is time to wind down.')); }
      else toast('还没有获得通知权限，可以稍后在浏览器设置里开启', 'info');
    } catch (_) { openHelpModal('notify'); }
  }
  async function fireReminder() {
    const today = dateKey(new Date());
    state.reminder.lastFiredDate = today;
    state.reminder.snoozeUntil = null;
    saveState();
    await sendSystemNotification(L('校园睡 · 该准备睡觉啦', 'Campus Sleep · Time to wind down'), reminderMessage());
    if (!document.querySelector('[data-layer="modal"]')) openReminderModal(false);
  }
  function checkReminder() {
    const reminder = state.reminder;
    if (!reminder.enabled) return;
    const now = new Date();
    if (reminder.snoozeUntil && now.getTime() >= new Date(reminder.snoozeUntil).getTime()) { fireReminder(); return; }
    if (!reminder.days.includes(now.getDay())) return;
    if (clock(now) === reminder.time && reminder.lastFiredDate !== dateKey(now)) fireReminder();
  }
  function updateLiveClocks() {
    const now = new Date();
    $$('[data-live-clock]').forEach(node => { node.textContent = clock(now); });
    const elapsed = $('[data-elapsed]');
    if (elapsed && state.activeSession) {
      const total = Math.max(0, Math.floor((now.getTime() - new Date(state.activeSession.startedAt).getTime()) / 1000));
      elapsed.textContent = L(`已记录 ${pad2(Math.floor(total / 3600))} 小时 ${pad2(Math.floor((total % 3600) / 60))} 分 ${pad2(total % 60)} 秒`, `Recorded ${pad2(Math.floor(total / 3600))}h ${pad2(Math.floor((total % 3600) / 60))}m ${pad2(total % 60)}s`);
    }
    const count = $('[data-reminder-count]');
    if (count) count.innerHTML = reminderCountHTML();
  }

  // Actions ----------------------------------------------------------------
  function handleSubmit(event) {
    const form = event.target;
    if (!['start-form', 'wake-form', 'record-form', 'reminder-form', 'goal-form', 'profile-form', 'tree-compose-form', 'tree-reply-form', 'diary-form', 'pilot-join-form', 'tree-report-form'].includes(form.id)) return;
    event.preventDefault();
    setFormError(form, '');
    if (form.id === 'start-form') {
      const start = new Date(form.elements.startAt.value);
      if (!Number.isFinite(start.getTime())) { setFormError(form, '请选择开始入睡的时间。'); return; }
      if (start.getTime() > Date.now() + 60000) { setFormError(form, '开始时间不能晚于现在。'); return; }
      if (Date.now() - start.getTime() > 24 * 3600 * 1000) { setFormError(form, '开始时间距离现在太久，请通过「补记一晚」录入历史睡眠。'); return; }
      state.activeSession = { startedAt: start.toISOString() };
      saveState(); closeModal(); render(); toast('已开始记录，今晚好梦', 'moon'); return;
    }
    if (form.id === 'wake-form') {
      const started = new Date(form.dataset.start);
      const wake = new Date(form.elements.wakeAt.value);
      const mins = durationMinutes(started, wake);
      if (!Number.isFinite(wake.getTime())) { setFormError(form, '请选择醒来时间。'); return; }
      if (wake.getTime() > Date.now() + 60000) { setFormError(form, '醒来时间不能晚于现在。'); return; }
      if (mins < 60) { setFormError(form, '这一晚还不到 1 小时，请检查入睡和醒来时间。'); return; }
      if (mins > 960) { setFormError(form, '单次睡眠记录不能超过 16 小时，请检查时间。'); return; }
      const record = upsertRecord(started, wake, 'timer');
      state.activeSession = null;
      saveState(); closeModal(); render(); openResultModal(record); return;
    }
    if (form.id === 'record-form') {
      const bed = new Date(form.elements.sleepAt.value);
      const wake = new Date(form.elements.wakeAt.value);
      const mins = durationMinutes(bed, wake);
      if (!Number.isFinite(bed.getTime()) || !Number.isFinite(wake.getTime())) { setFormError(form, '请完整填写入睡和醒来时间。'); return; }
      if (wake.getTime() <= bed.getTime()) { setFormError(form, '醒来时间必须晚于入睡时间。'); return; }
      if (wake.getTime() > Date.now() + 60000) { setFormError(form, '醒来时间不能晚于现在。'); return; }
      if (mins < 60 || mins > 960) { setFormError(form, '睡眠时长需在 1–16 小时之间，请检查时间。'); return; }
      const editId = form.dataset.editId || null;
      const merged = mergeRecordFromModal(bed, wake, editId);
      saveState(); closeModal(); render();
      toast(merged.status === 'updated' ? '这一晚的记录已更新' : '这一晚已经记下', 'check');
      return;
    }
    if (form.id === 'reminder-form') {
      const value = form.elements.reminderTime.value;
      if (!/^\d{2}:\d{2}$/.test(value)) { toast('请选择一个有效的提醒时间', 'info'); return; }
      state.reminder.time = value; state.reminder.snoozeUntil = null;
      saveState(); render(); toast(state.reminder.enabled ? `已保存，将在 ${value} 提醒你` : '时间已保存，开启提醒后生效', 'bell'); return;
    }
    if (form.id === 'goal-form') {
      const bedtime = form.elements.bedtime.value;
      const hours = Number(form.elements.sleepHours.value);
      if (!/^\d{2}:\d{2}$/.test(bedtime) || !(hours >= 6 && hours <= 9)) { toast('请填写有效的作息目标', 'info'); return; }
      state.goals.bedtime = bedtime; state.goals.sleepHours = hours;
      saveState(); render(); toast(`目标已更新为 ${bedtime} 入睡、睡满 ${hours} 小时`, 'check'); return;
    }
    if (form.id === 'pilot-join-form') { joinPilotTree(form); return; }
    if (form.id === 'tree-report-form') { submitPilotReport(form); return; }
    if (form.id === 'tree-compose-form') {
      if (isSharedTree()) { submitPilotPost(form); return; }
      const content = form.elements.content.value.trim();
      if (content.length < 2) { setFormError(form, '再多写一点点吧，至少写下两个字的心里话。'); return; }
      if (content.length > 500) { setFormError(form, '这条心事超过了 500 个字，可以分成两次慢慢说。'); return; }
      const selectedMood = $('.tree-mood-option.active', form);
      const mood = selectedMood && TREE_MOODS[selectedMood.dataset.mood] ? selectedMood.dataset.mood : 'hug';
      const alias = pickFrom(isEN() ? TREE_ALIAS_POOL_EN : TREE_ALIAS_POOL);
      const post = { id: treeId('tree'), mood, alias, tone: Math.floor(Math.random() * 6), content, createdAt: new Date().toISOString(), hugCount: 0, huggedByMe: false, isMine: true, replies: [] };
      state.treehole.posts.unshift(post);
      state.treehole.pendingEcho = { postId: post.id, stage: 0, dueAt: Date.now() + 3000 };
      treeFilter = 'all';
      saveState(); closeModal(); render(); toast('心事已投进树洞，正在等一阵回声', 'leaf'); return;
    }
    if (form.id === 'tree-reply-form') {
      const post = treeFindPost(form.dataset.postId);
      const content = form.elements.content.value.trim();
      if (!post || post.isMine) { closeModal(); toast('这条心事当前不能回信', 'info'); return; }
      if (isSharedTree()) { submitPilotReply(form, post); return; }
      if (content.length < 2) { setFormError(form, '再写一点点吧，让 TA 知道有人认真听见了。'); return; }
      if (content.length > 300) { setFormError(form, '匿名回信最多 300 个字，可以把想说的话再轻轻收一收。'); return; }
      const aliasPool = isEN() ? TREE_ALIAS_POOL_EN : TREE_ALIAS_POOL;
      let alias = pickFrom(aliasPool);
      if (alias === post.alias) alias = aliasPool[(aliasPool.indexOf(alias) + 1) % aliasPool.length];
      post.replies = post.replies || [];
      post.replies.push({ id: treeId('tree-reply'), alias, tone: 4, content, createdAt: new Date().toISOString(), isMine: true });
      saveState(); closeModal(); render(); openThreadModal(post.id, false); toast('匿名回信已轻轻寄出', 'mail'); return;
    }
    if (form.id === 'diary-form') { saveDiaryEntry(form); return; }
    if (form.id === 'profile-form') {
      const name = form.elements.name.value.trim();
      const college = form.elements.college.value.trim();
      if (!name || !college) { toast('昵称和学院都不能为空', 'info'); return; }
      state.profile = { name: name.slice(0, 12), college: college.slice(0, 24), grade: form.elements.grade.value };
      saveState(); render(); toast('个人资料已保存', 'check');
    }
  }
  function recordId() { return `r-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`; }
  function upsertRecord(bed, wake, source) {
    const day = dateKey(wake);
    const existing = state.records.find(r => dateKey(r.wakeAt) === day);
    if (existing) {
      existing.sleepAt = bed.toISOString(); existing.wakeAt = wake.toISOString(); existing.source = source; existing.updatedAt = new Date().toISOString();
      return existing;
    }
    const record = { id: recordId(), sleepAt: bed.toISOString(), wakeAt: wake.toISOString(), source, createdAt: new Date().toISOString() };
    state.records.push(record); return record;
  }
  function mergeRecordFromModal(bed, wake, editId) {
    const targetDay = dateKey(wake);
    const editing = editId ? state.records.find(r => r.id === editId) : null;
    const conflict = state.records.find(r => r.id !== editId && dateKey(r.wakeAt) === targetDay);
    if (conflict) {
      conflict.sleepAt = bed.toISOString(); conflict.wakeAt = wake.toISOString(); conflict.source = 'manual'; conflict.updatedAt = new Date().toISOString();
      if (editing) state.records = state.records.filter(r => r.id !== editId);
      return { status: 'updated', record: conflict };
    }
    if (editing) {
      editing.sleepAt = bed.toISOString(); editing.wakeAt = wake.toISOString(); editing.source = 'manual'; editing.updatedAt = new Date().toISOString();
      return { status: 'updated', record: editing };
    }
    const record = { id: recordId(), sleepAt: bed.toISOString(), wakeAt: wake.toISOString(), source: 'manual', createdAt: new Date().toISOString() };
    state.records.push(record); return { status: 'created', record };
  }

  function handleClick(event) {
    if (event.target.classList && event.target.classList.contains('modal-layer')) { closeModal(); return; }
    const routeLink = event.target.closest('[data-route-link]');
    if (routeLink) { navigate(routeLink.dataset.routeLink); return; }
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    if (action === 'start-sleep') openStartModal();
    else if (action === 'wake') openWakeModal();
    else if (action === 'close-modal') closeModal();
    else if (action === 'open-language-modal') openLanguageModal();
    else if (action === 'set-language') setLanguagePreference(target.dataset.lang);
    else if (action === 'add-record') openRecordModal();
    else if (action === 'edit-record') openRecordModal(target.dataset.id);
    else if (action === 'delete-record') openDeleteConfirm(target.dataset.id);
    else if (action === 'confirm-delete') { state.records = state.records.filter(r => r.id !== target.dataset.id); saveState(); closeModal(); render(); toast('这一晚的记录已删除', 'trash'); }
    else if (action === 'toggle-history') { showAllRecords = !showAllRecords; render(); }
    else if (action === 'filter-grade') { const grade = target.dataset.grade; if (GRADE_META[grade]) { schoolFilter = grade; render(); } }
    else if (action === 'go-settings') navigate('settings');
    else if (action === 'toggle-reminder') { state.reminder.enabled = !state.reminder.enabled; state.reminder.snoozeUntil = null; saveState(); render(); toast(state.reminder.enabled ? '睡前提醒已开启' : '睡前提醒已关闭', 'bell'); }
    else if (action === 'toggle-day') {
      const day = Number(target.dataset.day);
      if (state.reminder.days.includes(day)) {
        if (state.reminder.days.length === 1) { toast('至少保留一天，或者直接关闭提醒', 'info'); return; }
        state.reminder.days = state.reminder.days.filter(d => d !== day);
      } else state.reminder.days.push(day);
      saveState(); render();
    }
    else if (action === 'preview-reminder') openReminderModal(true);
    else if (action === 'snooze-reminder') { state.reminder.snoozeUntil = new Date(Date.now() + 10 * 60000).toISOString(); saveState(); closeModal(); updateLiveClocks(); toast('好的，10 分钟后再叫你', 'clock'); }
    else if (action === 'pilot-open-join') openPilotJoinModal();
    else if (action === 'pilot-refresh') refreshPilotFromButton();
    else if (action === 'pilot-leave') { clearPilotSession(); treeFilter = 'all'; render(); toast(L('已退出这台设备的共享树洞，本机睡眠记录和私密日记未受影响。', 'You left the shared Tree Hollow on this device. Your local sleep entries and private diary are untouched.'), 'shield'); }
    else if (action === 'pick-report-reason') {
      const group = target.closest('.report-reasons'); if (!group) return;
      $$('.report-reason', group).forEach(btn => { const active = btn === target; btn.classList.toggle('active', active); btn.setAttribute('aria-checked', active ? 'true' : 'false'); });
    }
    else if (action === 'tree-compose') openTreeComposeModal();
    else if (action === 'pick-tree-mood') {
      const picker = target.closest('.tree-mood-picker');
      if (!picker) return;
      $$('.tree-mood-option', picker).forEach(btn => { const active = btn === target; btn.classList.toggle('active', active); btn.setAttribute('aria-pressed', active ? 'true' : 'false'); });
    }
    else if (action === 'tree-filter') { const filter = target.dataset.filter; if (filter === 'all' || filter === 'mine' || TREE_MOODS[filter]) { treeFilter = filter; render(); } }
    else if (action === 'tree-thread') { openThreadModal(target.dataset.id, target.dataset.focusReply === 'true'); }
    else if (action === 'tree-hug') {
      const post = treeFindPost(target.dataset.id);
      if (!post) return;
      if (post.isMine) { toast('这是你投进树洞的心事，把抱抱留给路过的同学吧', 'hug'); return; }
      if (post.huggedByMe) { toast('你已经给过这个树洞抱抱啦', 'hug'); return; }
      if (isSharedTree()) { hugPilotPost(post); return; }
      post.huggedByMe = true; post.hugCount = Number(post.hugCount || 0) + 1; saveState();
      $$('.hug-btn').filter(btn => btn.dataset.id === post.id).forEach(btn => {
        btn.classList.add('active', 'hug-pop'); btn.setAttribute('aria-pressed', 'true'); btn.setAttribute('aria-label', L(`已抱抱，当前 ${post.hugCount} 个`, `Hug sent, ${post.hugCount} so far`));
        const label = $('.hug-label', btn); if (label) label.textContent = L('已抱抱', 'Hug sent');
        const count = $('[data-hug-count]', btn); if (count) count.textContent = post.hugCount;
        setTimeout(() => btn.classList.remove('hug-pop'), 520);
      });
      const total = state.treehole.posts.reduce((sum, item) => sum + Number(item.hugCount || 0), 0);
      $$('[data-tree-hug-total]').forEach(node => { node.textContent = total.toLocaleString(isEN() ? 'en-US' : 'zh-CN'); });
      toast('你的抱抱已经送到啦', 'hug');
    }
    else if (action === 'tree-report') openTreeReportModal(target.dataset.postId, target.dataset.target || 'post', target.dataset.replyId || '');
    else if (action === 'tree-delete-post') openTreeDeleteConfirm('post', target.dataset.id);
    else if (action === 'tree-delete-reply') openTreeDeleteConfirm('reply', target.dataset.postId, target.dataset.replyId);
    else if (action === 'confirm-tree-delete') {
      const kind = target.dataset.kind;
      if (isSharedTree()) { deletePilotTreeItem(kind, target.dataset.postId, target.dataset.replyId); return; }
      if (kind === 'post') {
        state.treehole.posts = state.treehole.posts.filter(post => post.id !== target.dataset.postId);
        if (state.treehole.pendingEcho && state.treehole.pendingEcho.postId === target.dataset.postId) state.treehole.pendingEcho = null;
      } else {
        const post = state.treehole.posts.find(item => item.id === target.dataset.postId);
        if (post) post.replies = (post.replies || []).filter(reply => reply.id !== target.dataset.replyId || !reply.isMine);
      }
      saveState(); closeModal(); render(); toast(kind === 'post' ? '心事已从树洞收回' : '这封回信已删除', 'trash');
    }
    else if (action === 'diary-compose') openDiaryComposer();
    else if (action === 'pick-diary-mood') {
      const picker = target.closest('.diary-mood-picker');
      if (!picker) return;
      $$('.diary-mood-option', picker).forEach(btn => { const active = btn === target; btn.classList.toggle('active', active); btn.setAttribute('aria-pressed', active ? 'true' : 'false'); });
    }
    else if (action === 'diary-filter') { const filter = target.dataset.filter; if (filter === 'all' || DIARY_MOODS[filter]) { diaryFilter = filter; render(); } }
    else if (action === 'diary-open') openDiaryReader(target.dataset.id);
    else if (action === 'diary-edit') openDiaryComposer(target.dataset.id);
    else if (action === 'diary-delete') openDiaryDeleteConfirm(target.dataset.id);
    else if (action === 'diary-clear-all') openDiaryClearConfirm();
    else if (action === 'confirm-diary-delete') deleteDiaryEntry(target.dataset.id);
    else if (action === 'confirm-diary-clear') clearAllDiaryEntries();
    else if (action === 'diary-remove-draft') { const index = Number(target.dataset.index); if (Number.isInteger(index) && index >= 0 && index < diaryDraftImages.length) { diaryDraftImages.splice(index, 1); renderDiaryDraftPhotos(); } }
    else if (action === 'diary-view-photo') openDiaryLightbox(Number(target.dataset.index));
    else if (action === 'diary-lightbox-close') closeDiaryLightbox();
    else if (action === 'diary-lightbox-prev') { diaryLightboxIndex -= 1; updateDiaryLightbox(); }
    else if (action === 'diary-lightbox-next') { diaryLightboxIndex += 1; updateDiaryLightbox(); }
    else if (action === 'request-notification') handleNotificationAction();
    else if (action === 'reset-data') openResetConfirm();
    else if (action === 'confirm-reset') { const route = currentRoute(); const language = state.preferences.language; state = defaultState(); state.preferences.language = language; currentLanguage = resolveLanguage(language); schoolFilter = 'all'; showAllRecords = false; treeFilter = 'all'; diaryFilter = 'all'; saveState(); closeModal(); if (route === 'settings') render(); else navigate('settings'); toast('已恢复为初始演示数据', 'refresh'); }
    else if (action === 'install-app') installApp();
    else if (action === 'result-records') { closeModal(); navigate('records'); }
  }

  async function installApp() {
    if (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone) { toast('校园睡已经作为应用运行', 'check'); return; }
    if (!deferredInstallPrompt) { openHelpModal('install'); return; }
    deferredInstallPrompt.prompt();
    try {
      const result = await deferredInstallPrompt.userChoice;
      if (result.outcome === 'accepted') toast('校园睡已安装到桌面', 'download');
      else toast('已取消安装，随时可以再试', 'info');
    } catch (_) { openHelpModal('install'); }
    deferredInstallPrompt = null;
  }

  // Boot -------------------------------------------------------------------
  window.addEventListener('hashchange', () => { closeModal(); render(); window.scrollTo({ top: 0, behavior: 'auto' }); });
  document.addEventListener('click', handleClick);
  document.addEventListener('submit', handleSubmit);
  document.addEventListener('input', event => {
    if (event.target.closest('#record-form')) updateRecordPreview($('#record-form'));
    if (event.target.closest('#wake-form')) updateFixedStartPreview($('#wake-form'));
    if (event.target.id === 'tree-compose-text' || event.target.id === 'tree-reply-text') {
      const scope = event.target.closest('.tree-compose-modal, .thread-compose');
      const counter = scope && $('[data-tree-counter]', scope);
      if (counter) counter.textContent = event.target.value.length;
    }
    if (event.target.id === 'diary-content') {
      const counter = $('.diary-compose-modal [data-diary-counter]');
      if (counter) counter.textContent = event.target.value.length;
    }
  });
  document.addEventListener('change', event => {
    if (event.target.id === 'diary-image-input') { handleDiaryImageFiles(event.target.files); event.target.value = ''; }
  });
  document.addEventListener('keydown', event => {
    const lightbox = $('[data-diary-lightbox]');
    if (lightbox && !lightbox.hidden) {
      if (event.key === 'Escape') { event.preventDefault(); closeDiaryLightbox(); }
      else if (event.key === 'ArrowLeft' && diaryReaderImages.length > 1) { diaryLightboxIndex -= 1; updateDiaryLightbox(); }
      else if (event.key === 'ArrowRight' && diaryReaderImages.length > 1) { diaryLightboxIndex += 1; updateDiaryLightbox(); }
      return;
    }
    if (event.key === 'Escape' && $('[data-layer="modal"]')) closeModal();
  });
  window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); deferredInstallPrompt = event; });
  window.addEventListener('appinstalled', () => { deferredInstallPrompt = null; toast('校园睡已安装到桌面', 'download'); });
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(error => console.warn('Service worker 注册失败', error)));
  }
  if (!location.hash || !ROUTES.includes(location.hash.replace(/^#\/?/, '').split('?')[0])) {
    try { history.replaceState(null, '', '#/home'); } catch (_) { location.hash = '#/home'; }
  }
  render();
  loadDiaryEntries();
  initPilotTree();
  setInterval(updateLiveClocks, 1000);
  setInterval(processTreeEcho, 1000);
  setInterval(checkReminder, 15000);
})();
