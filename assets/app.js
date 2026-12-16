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
    author: "selsel.author"
  };

  var S = {
    mode: "wait",        // wait | live | locked | off
    messages: [],        // {id, author, text, at, pending}
    agents: {},          // id -> agent
    tasks: {},           // id -> {done, status}
    checks: load(LS.checks, {}),
    author: localStorage.getItem(LS.author) || "대표",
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
    off:    { cls: "conn-off",    text: "오프라인 · 로컬 저장" }
  };

  function setMode(m) {
    S.mode = m;
    var pill = $("#connPill"), txt = $("#connText");
    if (!pill || !txt) return;
    var info = MODE_TEXT[m] || MODE_TEXT.off;
    pill.className = "conn " + info.cls;
    txt.textContent = info.text;
    renderChatNote();
    renderModalStatus();
  }

  /* ── Firebase REST ─────────────────────────────────────── */
  function dbUrl(path) {
    var p = String(path || "").replace(/^\/+/, "");
    return DB_URL + "/" + (p ? p + ".json" : ".json");
  }

  function dbGet(path) {
    return fetch(dbUrl(path), { cache: "no-store" }).then(function (r) {
      if (r.status === 401 || r.status === 403) {
        var e1 = new Error("locked"); e1.code = "locked"; throw e1;
      }
      if (!r.ok) { var e2 = new Error("http " + r.status); e2.code = "http"; throw e2; }
      return r.json();
    });
  }

  function dbPut(path, body) {
    return fetch(dbUrl(path), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store"
    }).then(function (r) {
      if (r.status === 401 || r.status === 403) {
        var e1 = new Error("locked"); e1.code = "locked"; throw e1;
      }
      if (!r.ok) throw new Error("http " + r.status);
      return r.json();
    });
  }

  function dbPost(path, body) {
    return fetch(dbUrl(path), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store"
    }).then(function (r) {
      if (r.status === 401 || r.status === 403) {
        var e1 = new Error("locked"); e1.code = "locked"; throw e1;
      }
      if (!r.ok) throw new Error("http " + r.status);
      return r.json();
    });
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
        ' aria-controls="panel-' + t.id + '" aria-selected="' + (i === 1 ? "true" : "false") + '"' +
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
    var active = $("#tab-" + id);
    if (active && active.scrollIntoView) {
      try { active.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); } catch (e) {}
    }
  }

  /* ── 렌더: 평면도 ──────────────────────────────────────── */
  function agentDesk(agentId, work, on, prop) {
    var a = S.agents[agentId];
    if (!a) return "";
    return '<div class="desk">' +
      '<div class="avatar avatar-' + esc(a.tone) + '">' + esc(a.letter) + "</div>" +
      '<div class="desk-info"><span class="desk-name">' + esc(a.name) + "</span>" +
      '<span class="desk-work' + (on ? " on" : "") + '"><i class="wd"></i>' + esc(work) + "</span></div>" +
      '<span class="desk-prop" aria-hidden="true">' + (prop || "") + "</span></div>";
  }

  function ceoDesk(work, on, prop) {
    return '<div class="desk">' +
      '<div class="avatar avatar-ceo">슬</div>' +
      '<div class="desk-info"><span class="desk-name">차슬기</span>' +
      '<span class="desk-work' + (on ? " on" : "") + '"><i class="wd"></i>' + esc(work) + "</span></div>" +
      '<span class="desk-prop" aria-hidden="true">' + (prop || "") + "</span></div>";
  }

  function emptyDesk(name, work) {
    return '<div class="desk">' +
      '<div class="avatar avatar-empty">+</div>' +
      '<div class="desk-info"><span class="desk-name">' + esc(name) + "</span>" +
      '<span class="desk-work"><i class="wd"></i>' + esc(work) + "</span></div>" +
      '<span class="desk-prop" aria-hidden="true">🪑</span></div>';
  }

  function taskWork(id, fb) {
    var t = mergedTasks().filter(function (x) { return x.id === id; })[0];
    return t ? t.work : fb;
  }
  function pendingCount(team, owner) {
    return mergedTasks().filter(function (t) {
      return !t.done && t.owner === owner && (!team || t.team === team);
    }).length;
  }

  var ROOM_SHAPE = {
    ceo:   { cls: "", desk: function () {
      return ceoDesk("결정·확인 " + pendingCount(null, "대표") + "건 대기", false, "🖊️");
    }, props: "☕ 🪴 📋" },
    store: { cls: "", desk: function () {
      return agentDesk("oi", taskWork("store-christmas", "크리스마스 마감 준비"), true, "🛍️") +
             ceoDesk(taskWork("store-calendar", "포토달력 등록 대기"), false, "📦");
    }, props: "📦 ✂️ 🎀 🧾" },
    quiz:  { cls: "", desk: function () {
      return agentDesk("oi", taskWork("quiz-track", "발표일 확인 중"), true, "🎁") +
             emptyDesk("뮤즈", "연동 대기 중");
    }, props: "🎁 🎉 📮" },
    fin:   { cls: "", desk: function () {
      return ceoDesk(taskWork("fin-margin", "원가 입력 대기"), false, "🧾") +
             emptyDesk("뮤즈", "정산 표 대기");
    }, props: "🧮 📈 💳" }
  };

  function renderFloor() {
    var html = ROOMS.map(function (r) {
      var shape = ROOM_SHAPE[r.id] || ROOM_SHAPE.fin;
      var open = mergedTasks().filter(function (t) {
        if (t.done) return false;
        return r.id === "ceo" ? t.owner === "대표" : t.team === r.id;
      }).length;
      return '<button class="room ' + shape.cls + '" type="button" data-goto="' + r.tab + '"' +
        ' aria-label="' + esc(r.name) + ' 탭으로 이동">' +
        '<div class="room-top"><span class="room-emoji" aria-hidden="true">' + r.emoji + "</span>" +
        '<span class="room-name">' + esc(r.name) + "</span>" +
        '<span class="room-count">일 ' + open + "</span></div>" +
        '<div class="room-floor">' + shape.desk() +
        '<div class="room-props"><span class="props-label">책상 위</span>' +
        (shape.props || "").split(" ").map(function (p) {
          return '<span aria-hidden="true">' + p + "</span>";
        }).join("") + "</div></div></button>";
    }).join("");
    $("#floor").innerHTML = html;

    var now = new Date();
    $("#floorClock").textContent = timeLabel(now.getTime()) + " 기준";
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
    note.textContent = "지금은 DB가 잠겨 있어서 메모를 이 기기에만 저장해요. " +
      "🔗 AI 연동에서 DB 규칙을 열면 쌓인 메모가 자동으로 올라가요.";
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
      locked: ["lock", "🔒 DB가 잠겨 있어요(401 Permission denied). 아래 4번대로 규칙을 열면 바로 연결되고, 이 기기에 저장된 메모도 자동으로 올라가요."],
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
        if (err && err.code === "locked") {
          setMode("locked");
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
      dbGet("/messages").catch(function (e) { if (e.code === "locked") throw e; return undefined; }),
      dbGet("/agents").catch(function (e) { if (e.code === "locked") throw e; return undefined; }),
      dbGet("/tasks").catch(function (e) { if (e.code === "locked") throw e; return undefined; })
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
      if (err && err.code === "locked") {
        setMode("locked");
        renderStamp();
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

  function startSSE() {
    if (S.sse || typeof window.EventSource === "undefined") return;
    var es;
    try { es = new EventSource(dbUrl("")); } catch (e) { return; }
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
    Promise.all([dbGet("/meta").catch(function (e) { if (e.code === "locked") throw e; return undefined; }),
                 dbGet("/messages").catch(function (e) { if (e.code === "locked") throw e; return undefined; })])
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
    var card = $(".modal-card");
    if (card) card.scrollTop = 0;
    var btn = $(".modal-card .btn-primary");
    if (btn) { try { btn.focus({ preventScroll: true }); } catch (e) { btn.focus(); } }
  }
  function closeModal() {
    $("#modal").hidden = true;
    document.body.style.overflow = "";
    var link = $("#linkBtn");
    if (link) link.focus();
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

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !$("#modal").hidden) closeModal();
    });

    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) refresh();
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
    selectTab("chat");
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
