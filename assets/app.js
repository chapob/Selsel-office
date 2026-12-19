/* ============================================================
   슬슬 스튜디오 — 앱 로직
   · Firebase Realtime Database REST + SSE + 폴링
   · DB가 잠겨 있거나 비어 있어도 화면은 기본 데이터로 정상 표시
   ============================================================ */
(function () {
  "use strict";

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var LS = {
    pending: "selsel.msg.pending",
    checks: "selsel.tasks",
    author: "selsel.author",
    auth: "selsel.auth"
  };

  var S = {
    mode: "wait",        // wait | live | locked | auth | off
    messages: [],        // {id, author, text, at, pending}
    agents: {},          // id -> agent
    tasks: {},           // id -> {done, status}
    checks: load(LS.checks, {}),
    author: localStorage.getItem(LS.author) || "대표",
    auth: loadAuth(),    // {idToken, refreshToken, email, expiresAt} | null
    loginAutoShown: false,
    loginBusy: false,
    sse: null,
    sseTimer: null,
    syncTimer: null,
    inflight: false,
    lastSync: 0
  };

  /* ── 작은 도구들 ───────────────────────────────────────── */
  function load(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function save(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function pad(n) { return n < 10 ? "0" + n : String(n); }

  function dayKey(ts) {
    var d = new Date(ts);
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  function todayKey() { return dayKey(Date.now()); }

  function timeLabel(ts) {
    var d = new Date(ts);
    var h = d.getHours(), m = d.getMinutes();
    var ap = h < 12 ? "오전" : "오후";
    var hh = h % 12; if (hh === 0) hh = 12;
    return ap + " " + hh + ":" + pad(m);
  }
  function dateLabel(ts) {
    var d = new Date(ts);
    var w = ["일", "월", "화", "수", "목", "금", "토"][d.getDay()];
    var head = dayKey(ts) === todayKey() ? "오늘 · " : "";
    return head + (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + w + "요일";
  }
  function startOfDay(d) {
    var x = new Date(d.getTime()); x.setHours(0, 0, 0, 0); return x;
  }
  function dday(dateStr) {
    var target = startOfDay(new Date(dateStr + "T00:00:00"));
    var now = startOfDay(new Date());
    var diff = Math.round((target - now) / 86400000);
    if (diff === 0) return "D-DAY";
    if (diff > 0) return "D-" + diff;
    return "마감";
  }

  /* ── 상태 표시 ─────────────────────────────────────────── */
  var MODE_TEXT = {
    wait:   { cls: "conn-wait",   text: "연동 확인 중" },
    live:   { cls: "conn-live",   text: "실시간 연동 중" },
    locked: { cls: "conn-locked", text: "DB 잠김 · 로컬 저장" },
    auth:   { cls: "conn-locked", text: "로그인 필요 · 로컬 저장" },
    off:    { cls: "conn-off",    text: "오프라인 · 로컬 저장" }
  };

  function setMode(m) {
    S.mode = m;
    var pill = $("#connPill"), txt = $("#connText");
    if (pill && txt) {
      var info = MODE_TEXT[m] || MODE_TEXT.off;
      pill.className = "conn " + info.cls;
      txt.textContent = info.text;
    }
    renderChatNote();
    renderModalStatus();
    renderStamp();
  }

  /* ── Firebase Auth (REST · 이메일/비밀번호) ──────────────── */
  var IDENTITY_URL = "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=";
  var TOKEN_URL = "https://securetoken.googleapis.com/v1/token?key=";

  function authKey() { return encodeURIComponent(FIREBASE_CONFIG.apiKey); }
  function makeErr(code, msg) { var e = new Error(msg || code); e.code = code; return e; }

  /* localStorage: {idToken, refreshToken, email, expiresAt} */
  function loadAuth() {
    var a = load(LS.auth, null);
    if (!a || typeof a !== "object" || !a.idToken || !a.refreshToken) return null;
    return {
      idToken: String(a.idToken),
      refreshToken: String(a.refreshToken),
      email: String(a.email || ""),
      expiresAt: Number(a.expiresAt) || 0
    };
  }

  function saveAuth(a) {
    S.auth = a || null;
    if (a) save(LS.auth, a);
    else { try { localStorage.removeItem(LS.auth); } catch (e) {} }
    renderAuthUi();
  }

  var refreshing = null;
  function refreshSession() {
    if (refreshing) return refreshing;
    var a = S.auth;
    if (!a || !a.refreshToken) return Promise.reject(makeErr("no-refresh"));
    refreshing = fetch(TOKEN_URL + authKey(), {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(a.refreshToken),
      cache: "no-store"
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok || !j.id_token) {
          var e = makeErr("refresh-failed", (j.error && (j.error.message || j.error)) || ("http " + r.status));
          e.status = r.status;
          throw e;
        }
        var next = {
          idToken: j.id_token,
          refreshToken: j.refresh_token || a.refreshToken,
          email: j.email || a.email || "",
          expiresAt: Date.now() + (Number(j.expires_in) || 3600) * 1000
        };
        saveAuth(next);
        return next;
      });
    });
    refreshing = refreshing.then(
      function (v) { refreshing = null; return v; },
      function (e) { refreshing = null; throw e; }
    );
    return refreshing;
  }

  /* 토큰이 없으면 거부, 만료 직전이면 갱신해서 돌려준다 */
  function ensureToken() {
    var a = S.auth;
    if (!a) return Promise.reject(makeErr("no-session"));
    if (a.expiresAt && Date.now() < a.expiresAt - 60000) return Promise.resolve(a);
    return refreshSession();
  }

  function signIn(email, password) {
    return fetch(IDENTITY_URL + authKey(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email, password: password, returnSecureToken: true }),
      cache: "no-store"
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok || !j.idToken) {
          var e = makeErr("signin", (j.error && j.error.message) || ("http " + r.status));
          e.apiCode = (j.error && j.error.message) || ("http " + r.status);
          throw e;
        }
        var a = {
          idToken: j.idToken,
          refreshToken: j.refreshToken,
          email: j.email || email,
          expiresAt: Date.now() + (Number(j.expiresIn) || 3600) * 1000
        };
        saveAuth(a);
        return a;
      });
    });
  }

  function signInErrorText(err) {
    var code = String((err && (err.apiCode || err.code)) || "");
    if (!code) return "인터넷에 연결할 수 없어요. 연결을 확인하고 다시 해 보세요.";
    if (/INVALID_LOGIN_CREDENTIALS|EMAIL_NOT_FOUND|INVALID_PASSWORD|INVALID_EMAIL|MISSING_PASSWORD|WRONG_PASSWORD/i.test(code)) {
      return "이메일이나 비밀번호가 맞지 않아요. 다시 확인해 주세요.";
    }
    if (/USER_DISABLED/i.test(code)) return "이 계정은 사용 중지됐어요. Firebase 콘솔에서 확인해 주세요.";
    if (/TOO_MANY_ATTEMPTS_TRY_LATER/i.test(code)) return "시도가 너무 많아요. 잠시 뒤에 다시 해 보세요.";
    if (/OPERATION_NOT_ALLOWED|PASSWORD_LOGIN_DISABLED/i.test(code)) {
      return "Firebase 콘솔에서 이메일/비밀번호 로그인이 꺼져 있어요.";
    }
    if (/network|failed to fetch/i.test(code)) return "인터넷에 연결할 수 없어요. 연결을 확인하고 다시 해 보세요.";
    return "로그인하지 못했어요. 잠시 뒤에 다시 해 보세요.";
  }

  /* ── Firebase REST (모든 요청에 idToken을 ?auth= 로 붙인다) ── */
  function dbUrl(path, token) {
    var p = String(path || "").replace(/^\/+/, "").replace(/\/+$/, "");
    var url = DB_URL + "/" + (p ? p + ".json" : ".json");
    if (token) url += "?auth=" + encodeURIComponent(token);
    return url;
  }

  /* 401/403 → 토큰 갱신 1회 → 재시도 → 그래도 실패하면 로그인 화면 안내 */
  function dbRequest(method, path, body, retried) {
    var opts = { method: method, cache: "no-store", headers: {} };
    if (body !== undefined) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    }
    var tokenPromise;
    if (S.auth) {
      tokenPromise = ensureToken().catch(function () {
        handleAuthLost("세션이 만료됐어요. 다시 로그인해 주세요.");
        throw makeErr("auth", "session expired");
      });
    } else {
      /* 로그인 전에는 토큰 없이 한 번 시도해 본다(규칙이 아직 열려 있으면 그대로 동작) */
      tokenPromise = Promise.resolve(null);
    }
    return tokenPromise.then(function (auth) {
      var token = auth && auth.idToken;
      return fetch(dbUrl(path, token), opts).then(function (r) {
        if (r.status === 401 || r.status === 403) {
          if (S.auth && !retried) {
            /* 토큰이 만료·무효할 수 있으니 한 번만 갱신해서 다시 시도 */
            return refreshSession().then(function () {
              return dbRequest(method, path, body, true);
            }, function () {
              handleAuthLost("세션이 만료됐어요. 다시 로그인해 주세요.");
              throw makeErr("auth", "refresh failed");
            });
          }
          if (S.auth) {
            /* 새 토큰으로도 거부됨: 계정 권한이나 DB 규칙 문제 */
            needLogin("이 계정으로는 DB에 접근할 수 없어요. 로그아웃 후 다른 계정으로 다시 로그인하거나 DB 규칙을 확인해 주세요.");
          } else {
            needLogin("로그인이 필요해요. 이메일과 비밀번호로 로그인하면 이어서 볼 수 있어요.");
          }
          throw makeErr("locked", "permission denied");
        }
        if (!r.ok) throw makeErr("http", "http " + r.status);
        return r.json();
      });
    });
  }

  function dbGet(path) { return dbRequest("GET", path); }
  function dbPut(path, body) { return dbRequest("PUT", path, body); }
  function dbPost(path, body) { return dbRequest("POST", path, body); }
  function dbPatch(path, body) { return dbRequest("PATCH", path, body); }
  function dbDelete(path) { return dbRequest("DELETE", path, undefined); }

  /* ── 로그인 화면 안내 ───────────────────────────────────── */
  function needLogin(msg, force) {
    setMode(S.auth ? "locked" : "auth");
    var modal = $("#loginModal");
    if (force || (modal && modal.hidden && !S.loginAutoShown)) {
      S.loginAutoShown = true;
      openLogin(msg || "");
    }
  }

  function handleAuthLost(msg) {
    saveAuth(null);
    stopSSE();
    S.loginAutoShown = true;
    setMode("auth");
    var modal = $("#loginModal");
    if (modal && modal.hidden) openLogin(msg || "로그인이 필요해요. 이메일과 비밀번호로 로그인해 주세요.");
  }

  /* ── DB → 화면 ─────────────────────────────────────────── */
  function normalizeMessages(obj) {
    if (!obj || typeof obj !== "object") return [];
    var out = [];
    Object.keys(obj).forEach(function (k) {
      var v = obj[k];
      if (!v || typeof v !== "object" || !v.text) return;
      out.push({
        id: v.id || k,
        author: v.author || "메모",
        text: String(v.text),
        at: Number(v.at) || 0,
        pending: false
      });
    });
    return out.sort(function (a, b) { return a.at - b.at; });
  }

  function applyAgents(obj) {
    var map = {};
    AGENTS.forEach(function (a) { map[a.id] = a; });
    if (obj && typeof obj === "object") {
      Object.keys(obj).forEach(function (k) {
        var v = obj[k];
        if (!v || typeof v !== "object") return;
        var base = map[k] || { id: k, name: k, kind: "", letter: (k[0] || "?").toUpperCase(), tone: "any" };
        map[k] = {
          id: k,
          name: v.name || base.name,
          kind: v.kind || base.kind || "",
          letter: v.letter || base.letter,
          tone: base.tone || "any",
          status: v.status || base.status || "대기 중",
          note: v.note || base.note || ""
        };
      });
    }
    S.agents = map;
  }

  function applyTasks(obj) {
    var map = {};
    if (obj && typeof obj === "object") {
      Object.keys(obj).forEach(function (k) {
        var v = obj[k];
        if (!v || typeof v !== "object") return;
        map[k] = {
          done: v.done === true, status: v.status || null,
          team: v.team || null, owner: v.owner || null, title: v.title || null,
          desc: v.desc || null, assigned: v.assigned || null
        };
      });
    }
    S.tasks = map;
  }

  function mergedTasks() {
    var extra = [];
    var known = {};
    var list = TASKS.map(function (t) {
      known[t.id] = true;
      var o = S.tasks[t.id] || {};
      var done = o.done === true || S.checks[t.id] === true;
      return {
        id: t.id, team: t.team, owner: t.owner, title: t.title, desc: t.desc,
        assigned: t.assigned, work: t.work, due: t.due || null,
        status: done ? "완료" : (o.status || t.status),
        done: done,
        local: true
      };
    });
    /* 화면이 모르는 일(뮤즈가 추가한 일 등)도 같이 보여 줌 */
    Object.keys(S.tasks).forEach(function (k) {
      if (known[k]) return;
      var o = S.tasks[k];
      if (!o || !o.title) return;
      extra.push({
        id: k, team: o.team || "fin", owner: o.owner || "뮤즈",
        title: o.title, desc: o.desc || "", assigned: o.assigned || "",
        work: o.title, status: o.done ? "완료" : (o.status || "진행 중"),
        done: o.done === true, local: false
      });
    });
    return list.concat(extra);
  }

  function teamTasks(team) {
    return mergedTasks().filter(function (t) { return t.team === team; });
  }

  /* ── 렌더: 요약 ────────────────────────────────────────── */
  function renderStats() {
    var all = mergedTasks();
    var working = all.filter(function (t) { return !t.done && t.status === "진행 중"; }).length;
    var mine = all.filter(function (t) { return !t.done && t.owner === "대표"; }).length;

    var today = todayKey();
    var dayTasks = all.filter(function (t) { return t.assigned === today; });
    var label = "오늘 맡긴 일";
    if (!dayTasks.length) {
      var latest = all.map(function (t) { return t.assigned; }).filter(Boolean).sort().pop();
      if (latest) {
        dayTasks = all.filter(function (t) { return t.assigned === latest; });
        var d = new Date(latest + "T00:00:00");
        label = "최근 맡긴 일 · " + (d.getMonth() + 1) + "/" + d.getDate();
      }
    }

    $("#statWorking").textContent = working + "/" + all.length;
    $("#statToday").textContent = String(dayTasks.length);
    $("#statTodayLabel").textContent = label;
    $("#statMine").textContent = String(mine);
    $("#statMemo").textContent = String(S.messages.length);

    var chips = [];
    chips.push('<span class="chip chip-ceo"><i class="cdot"></i><b>대표 차슬기</b> · 근무 중</span>');
    Object.keys(S.agents).forEach(function (k) {
      var a = S.agents[k];
      var tone = a.tone === "muse" ? "chip-muse" : "chip-oi";
      chips.push('<span class="chip ' + tone + '"><i class="cdot"></i><b>' + esc(a.name) +
        "</b> (" + esc(a.kind) + ") · " + esc(a.status) + "</span>");
    });
    $("#agentChips").innerHTML = chips.join("");
  }

  /* ── 렌더: 탭 ──────────────────────────────────────────── */
  var TABS = [
    { id: "floor", label: "전체 평면도" },
    { id: "chat", label: "사내 채팅방" },
    { id: "ceo", label: "대표실" },
    { id: "store", label: "슬슬토어팀" },
    { id: "quiz", label: "이벤트·퀴즈팀" },
    { id: "fin", label: "재무·정산팀" }
  ];

  function renderTabs() {
    $("#tabs").innerHTML = TABS.map(function (t, i) {
      return '<button class="tab" role="tab" id="tab-' + t.id + '" data-tab="' + t.id + '"' +
        ' aria-controls="panel-' + t.id + '" aria-selected="' + (i === 0 ? "true" : "false") + '"' +
        ">" + esc(t.label) + "</button>";
    }).join("");
  }

  function selectTab(id) {
    TABS.forEach(function (t) {
      var btn = $("#tab-" + t.id), panel = $("#panel-" + t.id);
      var on = t.id === id;
      if (btn) btn.setAttribute("aria-selected", on ? "true" : "false");
      if (panel) panel.hidden = !on;
    });
    /* 미니룸은 평면도 탭이 보일 때만 움직임 */
    if (window.MiniRoom) {
      if (id === "floor") MiniRoom.start(); else MiniRoom.stop();
    }
    var active = $("#tab-" + id);
    if (active && active.scrollIntoView) {
      try { active.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); } catch (e) {}
    }
  }

  /* ── 렌더: 평면도(픽셀 미니룸) ───────────────────────────── */
  function renderFloor() {
    var now = new Date();
    $("#floorClock").textContent = timeLabel(now.getTime()) + " 기준";

    /* 싸이월드처럼 TODAY / TOTAL 방문(메모) 수 */
    var visits = $("#roomVisits");
    if (visits) {
      var today = todayKey();
      var todayCount = S.messages.filter(function (m) { return dayKey(m.at) === today; }).length;
      visits.textContent = "TODAY " + todayCount + " · TOTAL " + S.messages.length;
    }

    if (window.MiniRoom) {
      MiniRoom.sync({
        agents: S.agents,
        messages: S.messages,
        tasks: mergedTasks(),
        mode: S.mode
      });
    }
  }

  /* ── 렌더: 채팅 ────────────────────────────────────────── */
  var AUTHOR_LABEL = { "대표": "대표(나)", "오이": "오이", "뮤즈": "뮤즈" };
  var AUTHOR_TONE = { "대표": "ceo", "오이": "oi", "뮤즈": "muse" };

  function toneOf(author) {
    return AUTHOR_TONE[author] || "any";
  }
  function letterOf(author) {
    if (author === "오이") return "ㅇ";
    if (author === "뮤즈") return "M";
    if (author === "대표") return "슬";
    return (String(author).trim()[0] || "?").toUpperCase();
  }

  var lastCount = -1;

  function renderChat() {
    var box = $("#chatStream");
    var nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 90;
    var list = S.messages.slice().sort(function (a, b) { return a.at - b.at; });
    if (!list.length) {
      box.innerHTML = '<p class="chat-empty">아직 메모가 없어요. 아래에서 첫 보고를 남겨 보세요.</p>';
      lastCount = 0;
      return;
    }
    var out = [], lastDay = "";
    list.forEach(function (m) {
      var dk = dayKey(m.at);
      if (dk !== lastDay) {
        lastDay = dk;
        out.push('<div class="day-sep">' + esc(dateLabel(m.at)) + "</div>");
      }
      var tone = toneOf(m.author);
      out.push('<div class="msg msg-tone-' + tone + '">' +
        '<div class="avatar avatar-' + tone + '">' + esc(letterOf(m.author)) + "</div>" +
        '<div class="msg-body"><div class="msg-meta">' +
        '<span class="msg-author">' + esc(AUTHOR_LABEL[m.author] || m.author) + "</span>" +
        '<span class="msg-time">' + esc(timeLabel(m.at)) + "</span>" +
        (m.pending ? '<span class="msg-pending">· ' + (m.queued ? "기기에 저장됨" : "올리는 중") + "</span>" : "") +
        "</div>" +
        '<div class="msg-text">' + esc(m.text) + "</div></div></div>");
    });
    box.innerHTML = out.join("");
    if (list.length !== lastCount || nearBottom || lastCount === -1) {
      box.scrollTop = box.scrollHeight;
    }
    lastCount = list.length;
  }

  function renderChatNote() {
    var note = $("#chatNote");
    if (!note) return;
    if (S.mode === "live") {
      note.hidden = true;
      note.textContent = "";
      return;
    }
    note.hidden = false;
    if (S.mode === "auth") {
      note.textContent = "로그인이 필요해요. 위 🔑 로그인 버튼을 눌러 로그인하면 메모가 DB에 저장돼요. " +
        "지금 남기는 메모는 이 기기에만 저장됐다가 로그인하면 자동으로 올라가요.";
      return;
    }
    note.textContent = S.auth
      ? "로그인은 됐는데 DB에 접근할 수 없어요. 잠시 뒤 다시 시도하거나 로그아웃 후 다시 로그인해 주세요. " +
        "지금 남기는 메모는 이 기기에만 저장돼요."
      : "지금은 DB가 잠겨 있어서 메모를 이 기기에만 저장해요. " +
        "🔑 로그인으로 로그인하면 쌓인 메모가 자동으로 올라가요.";
  }

  function renderComposer() {
    var authors = [
      { v: "대표", t: "대표(나)" },
      { v: "오이", t: "오이" },
      { v: "뮤즈", t: "뮤즈" }
    ];
    $("#authorChips").innerHTML = authors.map(function (a) {
      return '<button class="pick" type="button" data-author="' + esc(a.v) + '"' +
        ' aria-pressed="' + (S.author === a.v ? "true" : "false") + '">' + esc(a.t) + "</button>";
    }).join("");

    var quick = ["오늘 할 일 완료!", "인수인계 확인", "수고했어요 🌸"];
    $("#quickChips").innerHTML = quick.map(function (q) {
      return '<button class="pick" type="button" data-quick="' + esc(q) + '">' + esc(q) + "</button>";
    }).join("");
  }

  /* ── 렌더: 대표실 ──────────────────────────────────────── */
  function renderCeo() {
    var items = mergedTasks().filter(function (t) { return t.owner === "대표"; });
    $("#ceoCount").textContent = items.filter(function (t) { return !t.done; }).length + "건 대기";
    $("#ceoList").innerHTML = items.map(function (t) {
      var tags = [];
      if (t.due) tags.push('<span class="tag tag-hot">' + esc(t.due) + "</span>");
      if (t.assigned) {
        var d = new Date(t.assigned + "T00:00:00");
        tags.push('<span class="tag tag-mute">' + (d.getMonth() + 1) + "/" + d.getDate() + " 맡김</span>");
      }
      tags.push('<span class="tag">' + esc(t.status) + "</span>");
      return '<label class="check' + (t.done ? " done" : "") + '">' +
        '<input class="check-box" type="checkbox" data-task="' + esc(t.id) + '"' +
        (t.done ? " checked" : "") + ">" +
        '<span class="check-main"><span class="check-title">' + esc(t.title) + "</span>" +
        '<span class="check-desc">' + esc(t.desc) + "</span>" +
        '<span class="check-tags">' + tags.join("") + "</span></span></label>";
    }).join("");
    $("#ceoFoot").textContent = CEO_FOOTNOTE;
  }

  /* ── 렌더: 슬슬토어팀 ──────────────────────────────────── */
  function renderStore() {
    var left = dday(STORE.deadline);
    var pill = $("#xmasPill");
    pill.textContent = STORE.deadlineLabel + " · " + left;
    pill.className = "pill " + (left === "마감" ? "pill-soft" : "pill-warn");

    var stats = STORE.stats.map(function (s) {
      return '<div class="mini"><b>' + esc(s.label) + "</b>" +
        '<span class="num">' + esc(s.value) + "<small>원</small></span>" +
        "<span>" + esc(s.note) + "</span></div>";
    }).join("");

    var plans = STORE.plans.map(function (p) {
      return '<div class="mini"><b>' + esc(p.name) + "</b>" +
        "<span>" + esc(p.status) + "</span>" +
        '<span class="kv" style="border:0;padding:6px 0 0"><span class="k">가격</span><span class="v">' + esc(p.price) + "</span></span>" +
        "<span>" + esc(p.note) + "</span></div>";
    }).join("");

    var links = STORE.links.map(function (l) {
      return '<a class="alink" href="' + esc(l.href) + '" target="_blank" rel="noopener">' + esc(l.label) + "</a>";
    }).join("");

    var todo = teamTasks("store");
    var todoHtml = todo.map(function (t) {
      return '<div class="kv"><span class="k">' + esc(t.title) + "</span>" +
        '<span class="v' + (t.done ? "" : t.owner === "대표" ? " hot" : "") + '">' +
        esc(t.owner) + " · " + esc(t.status) + "</span></div>";
    }).join("");

    $("#storeBody").innerHTML =
      '<div class="sect"><div class="sect-head"><h3>주력 상품</h3></div>' +
      '<div class="grid-auto">' + stats + "</div></div>" +
      '<div class="sect"><div class="sect-head"><h3>신상품 기획안</h3><span class="tiny">준비된 순서대로</span></div>' +
      '<div class="grid-auto">' + plans + "</div>" +
      '<p class="footnote">' + esc(STORE.memo) + "</p></div>" +
      '<div class="sect"><div class="sect-head"><h3>바로 열기</h3></div><div class="linkrow">' + links + "</div></div>" +
      '<div class="sect"><div class="sect-head"><h3>이 팀이 하는 일</h3></div>' + todoHtml + "</div>";
  }

  /* ── 렌더: 이벤트·퀴즈팀 ──────────────────────────────── */
  function renderQuiz() {
    var done = EVENTS.filter(function (e) { return e.state !== "wait"; }).length;
    var wait = EVENTS.length - done;
    $("#quizPill").textContent = "응모 완료 " + done + "곳" + (wait ? " · 대기 " + wait : "");
    $("#quizPill").className = "pill " + (wait ? "pill-warn" : "pill-ok");

    var rows = EVENTS.map(function (e) {
      var isWait = e.state === "wait";
      return '<div class="ev' + (isWait ? " ev-wait" : "") + '">' +
        '<div class="ev-main"><div class="ev-name">' + esc(e.org) + "</div>" +
        '<div class="ev-prize">' + esc(e.prize) + "</div></div>" +
        '<div class="ev-side"><span class="ev-date">' + esc(e.announce) + "</span>" +
        '<span class="ev-label">' + esc(e.label) + "</span></div></div>";
    }).join("");

    var todo = teamTasks("quiz");
    var todoHtml = todo.map(function (t) {
      return '<div class="kv"><span class="k">' + esc(t.title) + "</span>" +
        '<span class="v' + (t.done ? "" : t.owner === "대표" ? " hot" : "") + '">' +
        esc(t.owner) + " · " + esc(t.status) + "</span></div>";
    }).join("");

    $("#quizBody").innerHTML =
      '<div class="sect"><div class="sect-head"><h3>응모 현황</h3>' +
      '<span class="tiny">발표일이 되면 오이가 직접 확인해요</span></div>' +
      '<div class="events">' + rows + "</div></div>" +
      '<div class="sect"><div class="sect-head"><h3>이 팀이 하는 일</h3></div>' + todoHtml + "</div>" +
      '<p class="footnote">부천시는 사이트 만족도 5문항이 필수라 이번엔 빼고 4곳만 응모했어요. ' +
      "다음에 새로 열리는 퀴즈는 찾는 대로 바로 알려드릴게요.</p>";
  }

  /* ── 렌더: 재무·정산팀 ────────────────────────────────── */
  function renderFin() {
    var cards = FINANCE.products.map(function (p) {
      var rows = p.rows.map(function (r) {
        return '<div class="kv"><span class="k">' + esc(r[0]) + '</span><span class="v">' + esc(r[1]) + "</span></div>";
      }).join("");
      return '<div class="mini"><b>' + esc(p.name) + "</b>" +
        '<span class="num">' + esc(p.price.replace("원", "")) + "<small>원</small></span>" + rows + "</div>";
    }).join("");

    var addons = FINANCE.addons.map(function (a) {
      return '<span class="tag">' + esc(a) + "</span>";
    }).join("");

    var todo = teamTasks("fin");
    var todoHtml = todo.map(function (t) {
      return '<div class="kv"><span class="k">' + esc(t.title) + "</span>" +
        '<span class="v' + (t.done ? "" : t.owner === "대표" ? " hot" : "") + '">' +
        esc(t.owner) + " · " + esc(t.status) + "</span></div>";
    }).join("");

    var mine = mergedTasks().filter(function (t) { return !t.done && t.owner === "대표" && t.team === "fin"; }).length;
    $("#finPill").textContent = mine ? "대표 확인 " + mine + "건" : "정산 준비 완료";

    $("#finBody").innerHTML =
      '<div class="sect"><div class="sect-head"><h3>가격표</h3>' +
      '<span class="tiny">2026-12-16 기준</span></div><div class="grid-auto">' + cards + "</div></div>" +
      '<div class="sect"><div class="sect-head"><h3>추가옵션 9종</h3></div><div class="chips" style="margin-top:0">' + addons + "</div></div>" +
      '<div class="sect"><div class="sect-head"><h3>이 팀이 하는 일</h3></div>' + todoHtml + "</div>" +
      '<p class="footnote">' + esc(FINANCE.memo) + "</p>";
  }

  /* ── 렌더: 전체 ───────────────────────────────────────── */
  function signature() {
    return [
      S.messages.length,
      S.messages.length ? S.messages[S.messages.length - 1].id : "",
      Object.keys(S.tasks).sort().map(function (k) { return k + ":" + (S.tasks[k].done ? 1 : 0) + ":" + (S.tasks[k].status || ""); }).join(","),
      Object.keys(S.agents).sort().map(function (k) { return k + ":" + S.agents[k].status; }).join(",")
    ].join("|");
  }
  var lastSig = "";

  function renderAll() {
    renderStats();
    renderFloor();
    renderChat();
    renderChatNote();
    renderStore();
    renderQuiz();
    renderFin();
    renderCeo();
    renderComposer();
    renderModalStatus();
    renderStamp();
    lastSig = signature();
  }

  function renderStamp() {
    var el = $("#syncStamp");
    if (!el) return;
    if (S.mode === "live" && S.lastSync) {
      el.textContent = "마지막 동기화 " + timeLabel(S.lastSync);
    } else if (S.mode === "locked") {
      el.textContent = "DB 잠김 · 이 기기에 저장 중";
    } else if (S.mode === "auth") {
      el.textContent = "로그인 필요 · 이 기기에 저장 중";
    } else if (S.mode === "off") {
      el.textContent = "오프라인 · 이 기기에 저장 중";
    } else {
      el.textContent = "연동 확인 중";
    }
  }

  function renderModalStatus() {
    var el = $("#modalStatus");
    if (!el) return;
    var info = {
      wait: ["", "지금 연결을 확인하고 있어요. 잠시만 기다려 주세요."],
      live: ["ok", "✅ 지금 실시간으로 연결돼 있어요. 이 방에 남긴 메모가 뮤즈에게도 바로 보여요."],
      locked: ["lock", "🔒 DB가 잠겨 있어요(401 Permission denied). 위 🔑 로그인으로 로그인하거나, 로그인해도 안 되면 Firebase 콘솔 → Realtime Database → 규칙이 auth != null인지 확인해 주세요."],
      auth: ["lock", "🔑 로그인이 필요해요. 위 🔑 로그인을 눌러 이메일/비밀번호로 로그인하면 DB와 다시 연결돼요."],
      off: ["", "📴 지금은 Firebase에 닿지 않아요. 화면은 이 기기에 저장된 내용으로 돌아가요."]
    }[S.mode] || ["", ""];
    el.className = "modal-status" + (info[0] ? " " + info[0] : "");
    el.textContent = info[1];
  }

  /* ── 메시지 보내기 ───────────────────────────────────── */
  var pendingStore = load(LS.pending, []);

  function queuePending(msg) {
    pendingStore.push(msg);
    save(LS.pending, pendingStore);
    S.messages.forEach(function (m) {
      if (m.id === msg.id) { m.queued = true; m.pending = true; }
    });
  }
  function dropPending(id) {
    pendingStore = pendingStore.filter(function (m) { return m.id !== id; });
    save(LS.pending, pendingStore);
  }

  function pushLocal(msg) {
    S.messages = S.messages.filter(function (m) { return m.id !== msg.id; }).concat([msg]);
  }

  function sendMessage(text) {
    var body = {
      author: S.author,
      text: text,
      at: Date.now()
    };
    var id = "msg-" + body.at.toString(36) + "-" + Math.random().toString(36).slice(2, 7);
    var local = { id: id, author: body.author, text: body.text, at: body.at, pending: true, queued: false };
    pushLocal(local);
    renderChat();
    renderStats();

    if (S.mode !== "live") {
      queuePending({ id: id, author: body.author, text: body.text, at: body.at });
      toast("이 기기에 저장했어요 · 연동되면 자동으로 올라가요");
      return;
    }
    dbPut("/messages/" + id, { author: body.author, text: body.text, at: body.at })
      .then(function () {
        local.pending = false;
        local.queued = false;
        renderChat();
      })
      .catch(function (err) {
        if (err && (err.code === "locked" || err.code === "auth")) {
          setMode(S.auth && err.code === "locked" ? "locked" : "auth");
          queuePending({ id: id, author: body.author, text: body.text, at: body.at });
          toast("DB가 잠겨 있어 기기에 저장했어요");
        } else {
          queuePending({ id: id, author: body.author, text: body.text, at: body.at });
          toast("전송이 막혀 기기에 저장했어요");
        }
      });
  }

  function flushPending() {
    if (S.mode !== "live" || !pendingStore.length) return;
    var list = pendingStore.slice();
    list.forEach(function (m) {
      dbPut("/messages/" + m.id, { author: m.author, text: m.text, at: m.at })
        .then(function () {
          dropPending(m.id);
          S.messages.forEach(function (x) { if (x.id === m.id) { x.pending = false; x.queued = false; } });
          renderChat();
        })
        .catch(function () {});
    });
  }

  /* ── 동기화 ──────────────────────────────────────────── */
  function refresh() {
    if (S.inflight) return Promise.resolve();
    S.inflight = true;
    return Promise.all([
      dbGet("/messages").catch(function (e) { if (e.code === "locked" || e.code === "auth") throw e; return undefined; }),
      dbGet("/agents").catch(function (e) { if (e.code === "locked" || e.code === "auth") throw e; return undefined; }),
      dbGet("/tasks").catch(function (e) { if (e.code === "locked" || e.code === "auth") throw e; return undefined; })
    ]).then(function (res) {
      S.inflight = false;
      var msgs = res[0], agentsObj = res[1], tasksObj = res[2];
      applyAgents(agentsObj);
      applyTasks(tasksObj);

      var remote = normalizeMessages(msgs);
      var pendingOnly = S.messages.filter(function (m) { return m.pending; });
      var merged = remote.slice();
      pendingOnly.forEach(function (p) {
        var exists = merged.some(function (m) { return m.id === p.id; });
        if (!exists) merged.push(p);
      });
      S.messages = merged.sort(function (a, b) { return a.at - b.at; });

      S.lastSync = Date.now();
      setMode("live");
      if (signature() !== lastSig) renderAll(); else renderStamp();
      flushPending();
      startSSE();
      scheduleSync(8000);
    }).catch(function (err) {
      S.inflight = false;
      if (err && (err.code === "locked" || err.code === "auth")) {
        setMode(S.auth && err.code === "locked" ? "locked" : "auth");
        scheduleSync(15000);
      } else {
        setMode("off");
        renderStamp();
        scheduleSync(20000);
      }
    });
  }

  function scheduleSync(ms) {
    if (S.syncTimer) clearTimeout(S.syncTimer);
    S.syncTimer = setTimeout(function () {
      if (document.hidden) { scheduleSync(ms); return; }
      refresh();
    }, ms);
  }

  function stopSSE() {
    if (S.sse) { try { S.sse.close(); } catch (e) {} S.sse = null; }
    if (S.sseTimer) { clearTimeout(S.sseTimer); S.sseTimer = null; }
  }

  function startSSE() {
    if (S.sse || typeof window.EventSource === "undefined") return;
    var token = S.auth && S.auth.idToken;
    var es;
    try { es = new EventSource(dbUrl("", token)); } catch (e) { return; }
    S.sse = es;
    var gotData = false;
    var onData = function () {
      gotData = true;
      if (S.sseTimer) { clearTimeout(S.sseTimer); S.sseTimer = null; }
      if (S.mode === "live") refresh();
    };
    es.addEventListener("put", onData);
    es.addEventListener("patch", onData);
    es.addEventListener("keep-alive", function () {});
    es.onerror = function () {
      try { es.close(); } catch (e) {}
      if (S.sse === es) S.sse = null;
    };
    /* 12초 안에 아무 신호도 없으면 폴링에 맡기고 닫음 */
    S.sseTimer = setTimeout(function () {
      if (!gotData && S.sse === es) {
        try { es.close(); } catch (e) {}
        S.sse = null;
      }
    }, 12000);
  }

  /* ── 첫 연결 + 시드 ──────────────────────────────────── */
  function bootstrap() {
    setMode("wait");
    refresh();
    /* 처음 한 번은 '비어 있으면 채워 넣기'까지 확인 */
    Promise.all([dbGet("/meta").catch(function (e) { if (e.code === "locked" || e.code === "auth") throw e; return undefined; }),
                 dbGet("/messages").catch(function (e) { if (e.code === "locked" || e.code === "auth") throw e; return undefined; })])
      .then(function (res) {
        var meta = res[0], msgs = res[1];
        if (!meta && !msgs) return seed();
      })
      .catch(function () { /* 잠김/오프라인은 위 refresh가 처리 */ })
      .then(function () { refresh(); });
  }

  function seed() {
    var messages = {};
    SEED_MESSAGES.forEach(function (m) { messages[m.id] = { author: m.author, text: m.text, at: m.at }; });

    var agents = {};
    AGENTS.forEach(function (a) {
      agents[a.id] = { name: a.name, kind: a.kind, letter: a.letter, status: a.status, note: a.note };
    });

    var tasks = {};
    TASKS.forEach(function (t) {
      tasks[t.id] = {
        team: t.team, owner: t.owner, status: t.status, title: t.title,
        assigned: t.assigned, desc: t.desc, due: t.due || null, done: false
      };
    });

    return dbPut("", {
      meta: { seededAt: Date.now(), version: 1 },
      agents: agents,
      messages: messages,
      tasks: tasks,
      /* 팀 현황은 AI가 읽기만 하는 참고 자료 */
      store: {
        deadline: STORE.deadline,
        deadlineLabel: STORE.deadlineLabel,
        stats: STORE.stats,
        links: STORE.links,
        plans: STORE.plans,
        memo: STORE.memo
      },
      events: EVENTS,
      finance: FINANCE
    }).then(function () {
      toast("빈 DB에 기본 데이터를 채워 넣었어요");
    }).catch(function () {});
  }

  /* ── 체크박스 ────────────────────────────────────────── */
  function toggleTask(id, checked) {
    S.checks[id] = checked;
    save(LS.checks, S.checks);
    if (!S.tasks[id]) S.tasks[id] = {};
    S.tasks[id].done = checked;
    if (S.mode === "live") {
      dbPut("/tasks/" + id + "/done", checked).catch(function () {});
    }
    renderAll();
  }

  /* ── 토스트 ──────────────────────────────────────────── */
  var toastTimer = null;
  function toast(msg) {
    var el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 3200);
  }

  /* ── 모달 ────────────────────────────────────────────── */
  function openModal() {
    $("#modal").hidden = false;
    document.body.style.overflow = "hidden";
    renderModalStatus();
    var card = $("#modal .modal-card");
    if (card) card.scrollTop = 0;
    var btn = $("#modal .btn-primary");
    if (btn) { try { btn.focus({ preventScroll: true }); } catch (e) { btn.focus(); } }
  }
  function closeModal() {
    $("#modal").hidden = true;
    document.body.style.overflow = "";
    var link = $("#linkBtn");
    if (link) link.focus();
  }

  /* ── 로그인 화면 ─────────────────────────────────────── */
  function renderAuthUi() {
    var signed = !!S.auth;
    var btnIcon = $("#authBtnIcon"), btnText = $("#authBtnText");
    if (btnIcon) btnIcon.textContent = signed ? "👤" : "🔑";
    if (btnText) btnText.textContent = signed ? "내 계정" : "로그인";
    var badge = $("#userBadge"), emailEl = $("#userEmail");
    if (badge) badge.hidden = !signed;
    if (emailEl) emailEl.textContent = signed ? (S.auth.email || "로그인됨") : "";
    var authBtn = $("#authBtn");
    if (authBtn) authBtn.setAttribute("aria-label", signed ? "내 계정 · 로그아웃" : "로그인");
  }

  function renderLoginView() {
    var form = $("#loginForm"), acct = $("#loginAccount");
    if (!form || !acct) return;
    var signed = !!S.auth;
    form.hidden = signed;
    acct.hidden = !signed;
    var emailEl = $("#loginAccountEmail");
    if (emailEl) emailEl.textContent = signed ? (S.auth.email || "(이메일 없음)") : "";
    var title = $("#loginTitle");
    if (title) title.textContent = signed ? "👤 내 계정" : "🔑 로그인";
  }

  function setLoginStatus(cls, text) {
    var el = $("#loginStatus");
    if (!el) return;
    if (!text) { el.hidden = true; el.className = "modal-status"; el.textContent = ""; return; }
    el.hidden = false;
    el.className = "modal-status" + (cls ? " " + cls : "");
    el.textContent = text;
  }

  function showLoginError(msg) {
    var el = $("#loginError");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
  }
  function hideLoginError() {
    var el = $("#loginError");
    if (!el) return;
    el.textContent = "";
    el.hidden = true;
  }

  function openLogin(msg) {
    var m = $("#loginModal");
    if (!m) return;
    m.hidden = false;
    document.body.style.overflow = "hidden";
    renderLoginView();
    renderAuthUi();
    hideLoginError();
    setLoginStatus(msg ? "lock" : "", msg || "");
    var card = $("#loginModal .modal-card");
    if (card) card.scrollTop = 0;
    var focusEl = S.auth ? $("#logoutBtn") : $("#loginEmail");
    if (focusEl) { try { focusEl.focus({ preventScroll: true }); } catch (e) { focusEl.focus(); } }
  }

  function closeLogin() {
    var m = $("#loginModal");
    if (!m || m.hidden) return;
    m.hidden = true;
    document.body.style.overflow = "";
    var authBtn = $("#authBtn");
    if (authBtn) authBtn.focus();
  }

  function submitLogin(ev) {
    if (ev) ev.preventDefault();
    if (S.loginBusy) return;
    var emailEl = $("#loginEmail"), pwEl = $("#loginPassword"), btn = $("#loginSubmit");
    if (!emailEl || !pwEl || !btn) return;
    var email = (emailEl.value || "").trim();
    var pw = pwEl.value || "";
    hideLoginError();
    if (!email) { showLoginError("이메일을 입력해 주세요."); emailEl.focus(); return; }
    if (!pw) { showLoginError("비밀번호를 입력해 주세요."); pwEl.focus(); return; }

    S.loginBusy = true;
    btn.disabled = true;
    btn.textContent = "로그인 중…";

    signIn(email, pw).then(function (a) {
      S.loginBusy = false;
      btn.disabled = false;
      btn.textContent = "로그인";
      pwEl.value = "";
      S.loginAutoShown = false;
      hideLoginError();
      setLoginStatus("ok", "✅ " + (a.email || email) + " 계정으로 로그인했어요.");
      toast("로그인했어요 · " + (a.email || email));
      renderAuthUi();
      renderLoginView();
      bootstrap();
    }).catch(function (err) {
      S.loginBusy = false;
      btn.disabled = false;
      btn.textContent = "로그인";
      showLoginError(signInErrorText(err));
    });
  }

  function logout() {
    saveAuth(null);
    stopSSE();
    S.loginAutoShown = false;
    hideLoginError();
    setLoginStatus("", "");
    renderLoginView();
    toast("로그아웃했어요");
    /* 세션 없이 다시 연결 시도: 규칙이 열려 있으면 그대로 보이고, 잠겨 있으면 로그인 안내 */
    setMode("wait");
    bootstrap();
  }

  function copyText(text, label) {
    var done = function () { toast((label || "복사") + "했어요"); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text, done); });
    } else {
      fallbackCopy(text, done);
    }
  }
  function fallbackCopy(text, done) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); done(); } catch (e) { toast("복사가 안 됐어요. 길게 눌러 복사해 주세요"); }
    document.body.removeChild(ta);
  }

  /* ── 이벤트 연결 ─────────────────────────────────────── */
  function bind() {
    $("#tabs").addEventListener("click", function (e) {
      var b = e.target.closest("[data-tab]");
      if (b) selectTab(b.getAttribute("data-tab"));
    });

    $("#floor").addEventListener("click", function (e) {
      var b = e.target.closest("[data-goto]");
      if (b) selectTab(b.getAttribute("data-goto"));
    });
    window.addEventListener("pagehide", function () { if (window.MiniRoom) MiniRoom.stop(); });

    $("#authorChips").addEventListener("click", function (e) {
      var b = e.target.closest("[data-author]");
      if (!b) return;
      S.author = b.getAttribute("data-author");
      localStorage.setItem(LS.author, S.author);
      renderComposer();
    });

    $("#quickChips").addEventListener("click", function (e) {
      var b = e.target.closest("[data-quick]");
      if (!b) return;
      var input = $("#msgInput");
      input.value = b.getAttribute("data-quick");
      input.focus();
      autoGrow(input);
    });

    var input = $("#msgInput");
    input.addEventListener("input", function () { autoGrow(input); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        $("#composer").dispatchEvent(new Event("submit", { cancelable: true }));
      }
    });

    $("#composer").addEventListener("submit", function (e) {
      e.preventDefault();
      var text = input.value.trim();
      if (!text) { input.focus(); return; }
      sendMessage(text);
      input.value = "";
      autoGrow(input);
      input.focus();
    });

    $("#ceoList").addEventListener("change", function (e) {
      var box = e.target.closest("[data-task]");
      if (box) toggleTask(box.getAttribute("data-task"), box.checked);
    });

    $("#linkBtn").addEventListener("click", openModal);
    $("#modal").addEventListener("click", function (e) {
      if (e.target.closest("[data-close]")) closeModal();
      var copyBtn = e.target.closest("[data-copy]");
      if (copyBtn) {
        var sel = copyBtn.getAttribute("data-copy");
        var node = $(sel);
        if (node) copyText(node.textContent, "복사");
      }
    });

    /* 로그인 */
    $("#authBtn").addEventListener("click", function () { openLogin(""); });
    $("#loginModal").addEventListener("click", function (e) {
      if (e.target.closest("[data-login-close]")) closeLogin();
    });
    $("#loginForm").addEventListener("submit", submitLogin);
    $("#logoutBtn").addEventListener("click", logout);

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (!$("#loginModal").hidden) closeLogin();
      if (!$("#modal").hidden) closeModal();
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        if (window.MiniRoom) MiniRoom.stop();
      } else {
        refresh();
        var fp = $("#panel-floor");
        if (window.MiniRoom && fp && !fp.hidden) MiniRoom.start();
      }
    });

    window.addEventListener("online", function () { refresh(); });
  }

  function autoGrow(el) {
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 140) + "px";
  }

  /* ── 시작 ────────────────────────────────────────────── */
  function init() {
    $("#pastePrompt").textContent = PASTE_PROMPT;
    $("#dbUrl").textContent = DB_URL;
    $("#schema").textContent = SCHEMA_TEXT;
    $("#rules").textContent = RULES_TEXT;

    renderTabs();
    applyAgents(null);
    applyTasks(null);
    /* 시드는 화면용으로 미리 깔아 둔다(DB가 비어 있으면 이 내용이 그대로 올라감) */
    S.messages = SEED_MESSAGES.map(function (m) {
      return { id: m.id, author: m.author, text: m.text, at: m.at, pending: false };
    });
    pendingStore.forEach(function (m) {
      if (!S.messages.some(function (x) { return x.id === m.id; })) {
        S.messages.push({ id: m.id, author: m.author, text: m.text, at: m.at, pending: true, queued: true });
      }
    });

    bind();
    if (window.MiniRoom) MiniRoom.init({ onOpenTab: selectTab, onToast: toast });
    selectTab("floor");
    renderAuthUi();
    renderLoginView();
    renderAll();
    bootstrap();

    setInterval(function () {
      if (!document.hidden) $("#floorClock").textContent = timeLabel(Date.now()) + " 기준";
    }, 60000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
