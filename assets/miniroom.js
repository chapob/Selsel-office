/* ============================================================
   슬슬 스튜디오 · 싸이월드 미니룸 픽셀 오피스
   384 × 256 픽셀 아트 캔버스 + DOM 말풍선/이름표
   · 대표 책상 · 슬슬토어 작업대 · 이벤트 게시판 · 카페 코너 · 라운지
   · 차슬기 / 오이 / 뮤즈 : 2프레임 걷기 + 좌우 반전, 일하는 곳/쉬는 곳 이동
   ============================================================ */
(function (global) {
  "use strict";

  var W = 384, H = 256;

  /* ---------- 팔레트 ---------- */
  var P = {
    ink: "#4a3d68",
    wall: "#fdeef6", wallLine: "#fae6f1", wallShade: "#f7e2ef", wallTop: "#f7e6f2",
    ceiling: "#dccbf7", ceilingEdge: "#c2abea",
    floor: "#f8e0c9", floor2: "#f3d6bb", floorSeam: "#e3bf9d",
    wood: "#e9c9a6", woodMid: "#d8b189", woodDeep: "#b98f68",
    cream: "#fffaf1", white: "#fffdf7",
    pink: "#ff9ecb", pinkSoft: "#ffd6e8", pinkDeep: "#f471a8",
    purple: "#a98bf0", purpleSoft: "#e7dcff", purpleDeep: "#7a5bd6",
    mint: "#8fe3c4", mintDeep: "#4cc4a0",
    butter: "#ffd977", sky: "#bfe8ff", skySoft: "#e2f4ff", skyTop: "#a6dcff",
    outline: "#6a5a94"
  };

  /* ---------- 픽셀 도구 ---------- */
  function px(g, x, y, w, h, c) {
    if (w <= 0 || h <= 0) return;
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function ell(g, cx, cy, rx, ry, c) {
    g.fillStyle = c;
    rx = Math.max(1, rx); ry = Math.max(1, ry);
    for (var dy = -ry; dy <= ry; dy++) {
      var t = 1 - (dy * dy) / (ry * ry);
      if (t <= 0) continue;
      var half = Math.round(rx * Math.sqrt(t));
      g.fillRect(Math.round(cx - half), Math.round(cy + dy), Math.max(1, half * 2), 1);
    }
  }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function short(s, n) {
    s = String(s == null ? "" : s).replace(/\s+/g, " ").trim();
    n = n || 28;
    return s.length > n ? s.slice(0, n - 1) + "…" : s;
  }

  /* ---------- 벽 · 바닥 (정적 배경) ---------- */
  function cloud(g, x, y) {
    ell(g, x, y, 7, 3, "#ffffff");
    ell(g, x + 5, y - 2, 5, 3, "#ffffff");
    ell(g, x - 5, y + 1, 4, 2, "#f6fcff");
  }
  function sticky(g, x, y, w, h, c) {
    px(g, x, y, w, h, c);
    px(g, x, y + h - 1, w, 1, "rgba(106,90,148,.16)");
    px(g, x + w - 1, y, 1, h, "rgba(106,90,148,.12)");
    px(g, x + 2, y + 2, 2, 2, "#6a5a94");
    px(g, x + 4, y + h - 5, w - 8, 1, "rgba(106,90,148,.32)");
    px(g, x + 4, y + h - 8, w - 12, 1, "rgba(106,90,148,.24)");
  }

  function drawWindow(g, x, y) {
    /* 커튼 봉 */
    px(g, x - 8, y - 12, 120, 3, "#c9a7ff");
    px(g, x - 8, y - 12, 3, 3, "#a98bf0");
    px(g, x + 109, y - 12, 3, 3, "#a98bf0");
    /* 창틀 */
    px(g, x - 4, y - 4, 112, 84, "#c9b4e8");
    px(g, x - 2, y - 2, 108, 80, P.white);
    /* 하늘 */
    px(g, x + 2, y + 2, 100, 72, P.sky);
    px(g, x + 2, y + 2, 100, 4, P.skyTop);
    px(g, x + 2, y + 42, 100, 32, P.skySoft);
    cloud(g, x + 22, y + 20);
    cloud(g, x + 62, y + 32);
    px(g, x + 76, y + 12, 3, 3, "#ffe28a");
    px(g, x + 78, y + 10, 3, 1, "#ffe28a");
    px(g, x + 78, y + 16, 3, 1, "#ffe28a");
    /* 창살 */
    px(g, x + 50, y + 2, 3, 72, P.white);
    px(g, x + 2, y + 36, 100, 3, P.white);
    /* 커튼 */
    px(g, x - 10, y - 9, 11, 80, "#ffc9e2");
    px(g, x - 8, y - 9, 3, 80, "#ffb3d4");
    px(g, x - 4, y - 9, 2, 80, "#ffd9e9");
    px(g, x + 101, y - 9, 11, 80, "#ffc9e2");
    px(g, x + 103, y - 9, 2, 80, "#ffd9e9");
    px(g, x + 107, y - 9, 3, 80, "#ffb3d4");
    /* 창턱 */
    px(g, x - 6, y + 80, 116, 5, P.white);
    px(g, x - 6, y + 80, 116, 1, "#f3ecfb");
    px(g, x - 6, y + 83, 116, 3, "#e6d3f0");
    /* 창턱 화분 */
    px(g, x + 4, y + 72, 10, 8, "#c98b6b");
    px(g, x + 3, y + 72, 12, 2, "#e0a882");
    px(g, x + 7, y + 64, 2, 8, "#6fbf8f");
    px(g, x + 3, y + 66, 4, 2, "#8fd6a8");
    px(g, x + 10, y + 64, 5, 2, "#8fd6a8");
    px(g, x + 13, y + 68, 2, 2, "#ffd0e6");
    px(g, x + 13, y + 70, 2, 2, "#ffe9a8");
  }

  function drawBoard(g, x, y) {
    px(g, x, y, 106, 68, "#c79a6a");
    px(g, x, y, 106, 2, "#d8ae80");
    px(g, x + 2, y + 2, 102, 64, "#f6e0c4");
    px(g, x + 2, y + 2, 102, 2, "#efd2ad");
    px(g, x + 2, y + 64, 102, 2, "#e2c49c");
    /* 메모들 */
    sticky(g, x + 8, y + 10, 26, 20, "#ffd0e3");
    sticky(g, x + 38, y + 14, 28, 17, "#c9f0e2");
    sticky(g, x + 72, y + 8, 24, 22, "#ffe9a8");
    sticky(g, x + 16, y + 36, 32, 22, "#fffdf7");
    sticky(g, x + 54, y + 42, 28, 18, "#e7dcff");
    /* 하트 스티커 */
    px(g, x + 64, y + 18, 2, 2, "#f471a8");
    px(g, x + 66, y + 18, 2, 2, "#f471a8");
    px(g, x + 64, y + 20, 4, 2, "#f471a8");
    px(g, x + 65, y + 22, 2, 1, "#f471a8");
    /* 색종이 */
    px(g, x + 88, y + 52, 3, 2, "#8fe3c4");
    px(g, x + 92, y + 48, 2, 3, "#ff9ecb");
    px(g, x + 6, y + 58, 2, 2, "#ffd977");
    /* 제목 띠 */
    px(g, x + 24, y - 7, 56, 9, "#ffd977");
    px(g, x + 24, y + 1, 56, 1, "#e8bd52");
    px(g, x + 24, y - 7, 56, 1, "#ffe9a8");
  }

  function drawShelf(g, x, y) {
    px(g, x, y + 18, 92, 4, "#e0b98f");
    px(g, x, y + 22, 92, 2, "#c79a6a");
    px(g, x + 4, y + 6, 4, 12, "#ff9ecb");
    px(g, x + 9, y + 4, 4, 14, "#a98bf0");
    px(g, x + 14, y + 8, 4, 10, "#8fe3c4");
    px(g, x + 19, y + 3, 4, 15, "#ffd977");
    px(g, x + 25, y + 7, 3, 11, "#bfe8ff");
    px(g, x + 33, y + 10, 8, 8, "#c98b6b");
    px(g, x + 34, y + 6, 6, 5, "#8fd6a8");
    px(g, x + 46, y + 4, 18, 14, P.white);
    px(g, x + 48, y + 6, 14, 10, "#ffd6e8");
    px(g, x + 53, y + 9, 3, 2, "#f471a8");
    px(g, x + 54, y + 11, 1, 2, "#f471a8");
    /* 아래 선반 */
    px(g, x, y + 44, 92, 4, "#e0b98f");
    px(g, x, y + 48, 92, 2, "#c79a6a");
    px(g, x + 6, y + 30, 8, 14, "#ffe0b0");
    px(g, x + 7, y + 28, 6, 3, "#f0c47e");
    px(g, x + 20, y + 32, 9, 12, "#ffd0e0");
    px(g, x + 34, y + 34, 12, 10, P.white);
    px(g, x + 36, y + 36, 8, 6, "#dcefff");
    px(g, x + 54, y + 30, 10, 14, "#c9f0e2");
    px(g, x + 68, y + 36, 6, 8, "#a98bf0");
    px(g, x + 76, y + 33, 5, 11, "#ffd977");
  }

  function drawClock(g, cx, cy) {
    ell(g, cx, cy, 11, 11, "#e0cdf5");
    ell(g, cx, cy, 10, 10, P.white);
    ell(g, cx, cy, 8, 8, "#f8f2ff");
    px(g, cx, cy - 7, 1, 2, "#b3a4cd");
    px(g, cx, cy + 6, 1, 1, "#b3a4cd");
    px(g, cx - 7, cy, 2, 1, "#b3a4cd");
    px(g, cx + 6, cy, 1, 1, "#b3a4cd");
    px(g, cx, cy - 5, 1, 6, P.ink);
    px(g, cx, cy, 5, 1, P.ink);
    px(g, cx - 2, cy - 2, 1, 1, "#f471a8");
  }

  function drawRug(g, cx, cy, rx, ry) {
    ell(g, cx, cy, rx, ry, "#ffe3f1");
    ell(g, cx, cy, rx - 5, ry - 4, "#ffd2e8");
    ell(g, cx, cy, rx - 14, ry - 9, "#ffe9f3");
    px(g, cx - rx + 2, cy, 2, 1, "#ffc0dd");
    px(g, cx + rx - 3, cy, 2, 1, "#ffc0dd");
    for (var i = -3; i <= 3; i++) px(g, cx + i * 18, cy + ry - 1, 1, 2, "#ffc0dd");
  }

  function buildBackground() {
    var c = document.createElement("canvas");
    c.width = W; c.height = H;
    var g = c.getContext("2d");
    g.imageSmoothingEnabled = false;

    /* 벽지 */
    px(g, 0, 0, W, 152, P.wall);
    for (var x = 0; x < W; x += 24) px(g, x, 8, 3, 144, P.wallLine);
    for (var x2 = 12; x2 < W; x2 += 24) px(g, x2, 8, 1, 144, P.wallShade);
    px(g, 0, 0, W, 1, "#efd8e9");

    /* 천장 몰딩 */
    px(g, 0, 0, W, 8, P.ceiling);
    px(g, 0, 8, W, 2, P.ceilingEdge);

    /* 전구 줄 */
    px(g, 0, 18, W, 1, "#e7dcf4");
    for (var lx = 16; lx < W; lx += 28) {
      px(g, lx, 18, 1, 3, "#d3c4ec");
      px(g, lx - 1, 21, 3, 3, "#ffe28a");
      px(g, lx, 22, 1, 1, "#fff8d6");
    }

    drawWindow(g, 26, 24);
    drawBoard(g, 152, 26);
    drawShelf(g, 264, 32);
    drawClock(g, 344, 118);

    /* 걸레받이 */
    px(g, 0, 146, W, 4, "#f0e0ee");
    px(g, 0, 146, W, 1, "#e5d1e4");
    px(g, 0, 150, W, 3, "#e9d7ec");

    /* 바닥 */
    px(g, 0, 153, W, H - 153, P.floor);
    px(g, 0, 153, W, 14, "#fbe6d2");
    for (var row = 0; row < 7; row++) {
      var y = 153 + row * 15;
      if (row % 2 === 1) px(g, 0, y, W, 15, P.floor2);
    }
    for (var row2 = 0; row2 < 8; row2++) {
      var yy = 153 + row2 * 15;
      px(g, 0, yy, W, 1, P.floorSeam);
      var off = (row2 % 2) * 26;
      for (var sx = off; sx < W; sx += 52) px(g, sx, yy, 1, 15, P.floorSeam);
    }

    /* 러그 + 방석 */
    drawRug(g, 196, 224, 88, 27);
    ell(g, 160, 222, 11, 4, "#fff2c9");
    ell(g, 214, 220, 11, 4, "#e7dcff");
    ell(g, 196, 226, 12, 4, "#ffe9f3");
    px(g, 152, 220, 16, 1, "#f0dfa8");
    px(g, 206, 218, 16, 1, "#cfc0f0");
    px(g, 188, 224, 16, 1, "#f7c8dd");

    return c;
  }

  /* ---------- 가구 ---------- */
  function shadowBox(g, x, y, w) {
    ell(g, x + w / 2, y, w / 2, 3, "rgba(150,110,80,.16)");
  }

  function drawCeoDesk(g, t) {
    shadowBox(g, 226, 208, 150);
    /* 다리 */
    px(g, 232, 190, 8, 18, P.woodMid);
    px(g, 232, 203, 8, 5, P.woodDeep);
    px(g, 366, 190, 8, 18, P.woodMid);
    px(g, 366, 203, 8, 5, P.woodDeep);
    /* 서랍장(앞면) */
    px(g, 238, 176, 130, 24, "#f6e8ff");
    px(g, 238, 176, 130, 2, "#fdf6ff");
    px(g, 238, 196, 130, 4, "#e6d3f6");
    px(g, 252, 181, 46, 14, "#efdfff");
    px(g, 252, 181, 46, 1, "#fff8ff");
    px(g, 254, 187, 6, 2, "#b9a4d8");
    px(g, 306, 181, 46, 14, "#efdfff");
    px(g, 306, 181, 46, 1, "#fff8ff");
    px(g, 324, 187, 6, 2, "#b9a4d8");
    /* 상판 */
    px(g, 226, 168, 150, 8, P.cream);
    px(g, 226, 168, 150, 2, "#fffdf9");
    px(g, 226, 174, 150, 3, "#e7d3b9");
    px(g, 226, 176, 150, 1, "#d8bd9c");

    /* 모니터 */
    px(g, 296, 130, 58, 38, "#5a4a7a");
    px(g, 298, 132, 54, 34, "#463a63");
    px(g, 300, 134, 50, 30, "#d7f1ff");
    px(g, 300, 134, 50, 9, "#c3e8ff");
    px(g, 303, 137, 14, 2, "#8fc4e6");
    px(g, 303, 141, 9, 2, "#a9d4ec");
    px(g, 323, 145, 6, 5, "#ff8fbe");
    px(g, 325, 143, 2, 2, "#ff8fbe");
    px(g, 324, 150, 4, 2, "#ff8fbe");
    px(g, 329, 140, 14, 2, "#eaf7ff");
    px(g, 329, 144, 11, 2, "#eaf7ff");
    px(g, 322, 168, 6, 3, "#4a3d68");
    px(g, 314, 170, 22, 2, "#4a3d68");

    /* 키보드 · 마우스 */
    px(g, 262, 172, 34, 5, "#f4eefb");
    for (var k = 0; k < 8; k++) px(g, 264 + k * 4, 173, 2, 2, "#d8cfe8");
    px(g, 302, 173, 5, 4, "#f4eefb");

    /* 명패 */
    px(g, 236, 160, 22, 8, P.white);
    px(g, 238, 162, 14, 2, "#ff9ecb");
    px(g, 236, 167, 22, 1, "#e5d8f0");
    px(g, 236, 160, 22, 1, "#f7effc");

    /* 머그컵 + 김 */
    px(g, 352, 156, 11, 9, P.white);
    px(g, 352, 156, 11, 2, "#ffe9f3");
    px(g, 363, 158, 3, 5, P.white);
    px(g, 354, 165, 7, 1, "#e7dcf4");
    var steam = Math.floor(t / 420) % 3;
    px(g, 356, 152 - steam, 1, 2, "rgba(255,255,255,.9)");
    px(g, 359, 149 - ((steam + 1) % 3), 1, 2, "rgba(255,255,255,.65)");
  }

  function drawCeoChair(g) {
    px(g, 300, 182, 30, 16, "#c3b1e4");
    px(g, 300, 182, 30, 3, "#d6c8f0");
    px(g, 298, 196, 34, 6, "#b6a2dc");
    px(g, 304, 202, 4, 8, "#a48fc9");
    px(g, 326, 202, 4, 8, "#a48fc9");
  }

  function drawStoreTable(g) {
    shadowBox(g, 112, 204, 110);
    /* 다리 */
    px(g, 118, 182, 7, 20, P.woodMid);
    px(g, 118, 197, 7, 5, P.woodDeep);
    px(g, 210, 182, 7, 20, P.woodMid);
    px(g, 210, 197, 7, 5, P.woodDeep);
    /* 앞면(수납) */
    px(g, 124, 176, 88, 8, "#ffeef7");
    px(g, 124, 176, 88, 1, "#fff8fc");
    px(g, 124, 182, 88, 2, "#f0d8e8");
    /* 상판 */
    px(g, 112, 166, 110, 8, P.cream);
    px(g, 112, 166, 110, 2, "#fffdf9");
    px(g, 112, 172, 110, 3, "#e7d3b9");

    /* 택배 상자 더미 */
    px(g, 116, 138, 30, 28, "#e8c9a4");
    px(g, 116, 138, 30, 3, "#f4dcbf");
    px(g, 130, 138, 5, 28, "#ffd977");
    px(g, 120, 146, 10, 7, P.white);
    px(g, 122, 148, 5, 1, "#c9b49a");
    px(g, 122, 150, 4, 1, "#d8c6ad");
    px(g, 121, 121, 22, 17, "#f0d6b4");
    px(g, 121, 121, 22, 2, "#fae6cd");
    px(g, 129, 121, 4, 17, "#ffe08a");
    px(g, 148, 150, 16, 16, "#f5ddc0");
    px(g, 148, 150, 16, 2, "#fbe9d3");
    px(g, 154, 150, 3, 16, "#ffe9a8");

    /* 포토엽서 · 봉투 뭉치 (납작하게) */
    px(g, 168, 162, 44, 4, "#ffd6e8");
    px(g, 170, 160, 42, 2, "#fffdf7");
    px(g, 172, 158, 38, 2, "#ffeef7");
    px(g, 174, 156, 34, 2, P.white);
    px(g, 178, 159, 2, 2, "#ff9ecb");
    px(g, 182, 159, 2, 2, "#ff9ecb");
    px(g, 178, 161, 6, 1, "#ff9ecb");
    px(g, 174, 163, 30, 1, "#e7dcf4");

    /* 테이프 · 가위 */
    ell(g, 160, 162, 5, 3, "#ffe9a8");
    ell(g, 160, 162, 2, 1, "#f6e0c4");
    px(g, 150, 157, 9, 2, "#c9bcd8");
    px(g, 152, 155, 4, 2, "#ff9ecb");

    /* 명함 · 작은 스탠드 */
    px(g, 208, 156, 10, 10, P.white);
    px(g, 209, 157, 8, 3, "#c9f0e2");
    px(g, 209, 161, 6, 1, "#d9cfe8");
  }

  function drawSideboard(g) {
    /* 벽 쪽 낮은 수납장 */
    shadowBox(g, 152, 154, 96);
    px(g, 158, 150, 6, 6, "#c9a882");
    px(g, 236, 150, 6, 6, "#c9a882");
    px(g, 156, 134, 88, 16, "#f1e4f7");
    px(g, 156, 134, 88, 2, "#fbf4fc");
    px(g, 156, 146, 88, 4, "#e2cee9");
    px(g, 168, 138, 30, 6, "#e7dcff");
    px(g, 232, 138, 30, 6, "#e7dcff");
    px(g, 152, 128, 96, 7, "#fffaf2");
    px(g, 152, 128, 96, 2, "#fffdf9");
    px(g, 152, 133, 96, 2, "#d9c2ef");
    /* 우편 트레이 */
    px(g, 160, 114, 24, 14, "#e7dcff");
    px(g, 160, 114, 24, 2, "#f7f1ff");
    px(g, 162, 119, 20, 1, "#c9bce4");
    px(g, 162, 122, 16, 1, "#d8cdea");
    /* 화분 */
    px(g, 196, 116, 10, 12, "#c98b6b");
    px(g, 195, 116, 12, 2, "#e0a882");
    px(g, 200, 108, 2, 10, "#6fbf8f");
    px(g, 196, 110, 4, 2, "#8fd6a8");
    px(g, 203, 108, 5, 2, "#8fd6a8");
    /* 액자 */
    px(g, 214, 112, 16, 16, P.white);
    px(g, 216, 114, 12, 10, "#ffe9f3");
    px(g, 219, 117, 3, 2, "#f471a8");
    px(g, 220, 119, 1, 2, "#f471a8");
    px(g, 216, 126, 12, 2, "#f7c8dd");
  }

  function drawStoreChair(g) {
    px(g, 136, 156, 26, 14, "#ffd6e8");
    px(g, 136, 156, 26, 2, "#ffe9f3");
    px(g, 136, 170, 26, 4, "#f5bcd7");
    px(g, 138, 174, 3, 8, "#e8b7cf");
    px(g, 157, 174, 3, 8, "#e8b7cf");
  }

  function drawCafe(g, t) {
    shadowBox(g, 10, 224, 92);
    /* 카운터 몸통 */
    px(g, 12, 188, 90, 30, "#e9d6f8");
    px(g, 12, 188, 90, 3, "#f6ecff");
    px(g, 18, 196, 78, 1, "#dcc7f2");
    px(g, 18, 206, 78, 1, "#dcc7f2");
    px(g, 18, 214, 78, 3, "#d3bce8");
    px(g, 12, 214, 90, 3, "#cbb3e4");
    px(g, 18, 218, 8, 8, "#c0a6dc");
    px(g, 88, 218, 8, 8, "#c0a6dc");
    /* 상판 */
    px(g, 8, 182, 98, 6, "#fffaf2");
    px(g, 8, 182, 98, 2, "#fffdf9");
    px(g, 8, 187, 98, 3, "#d9c2ef");

    /* 커피머신 */
    px(g, 18, 156, 30, 26, "#6a5a94");
    px(g, 18, 156, 30, 2, "#7d6ba8");
    px(g, 20, 158, 26, 8, "#cdefff");
    px(g, 23, 160, 4, 4, "#8fd6f2");
    px(g, 31, 160, 4, 4, "#8fd6f2");
    px(g, 39, 160, 4, 4, "#8fd6f2");
    px(g, 24, 169, 18, 2, "#7a6aa4");
    px(g, 28, 173, 10, 3, "#4a3d68");
    px(g, 32, 176, 2, 3, "#ff9ecb");
    px(g, 30, 179, 9, 3, P.white);
    px(g, 32, 180, 5, 1, "#8a6a4c");
    px(g, 18, 179, 30, 3, "#5a4a7a");
    var s = Math.floor(t / 330) % 4;
    px(g, 36, 151 - s, 1, 2, "rgba(255,255,255,.9)");
    px(g, 39, 148 - ((s + 2) % 4), 1, 2, "rgba(255,255,255,.6)");

    /* 유리병 */
    px(g, 52, 166, 10, 16, "#ffe0b0");
    px(g, 54, 164, 6, 3, "#f0c47e");
    px(g, 54, 171, 6, 7, "#ffd08a");
    px(g, 66, 169, 10, 13, "#ffd0e0");
    px(g, 68, 167, 6, 3, "#f5a8c8");
    px(g, 68, 173, 6, 5, "#ffb9d4");

    /* 메뉴판 */
    px(g, 80, 150, 18, 32, P.white);
    px(g, 80, 150, 18, 3, "#ff9ecb");
    px(g, 80, 150, 18, 1, "#ffc0dd");
    px(g, 83, 156, 12, 1, "#c9bcd8");
    px(g, 83, 159, 9, 1, "#d9cfe8");
    px(g, 83, 162, 11, 1, "#d9cfe8");
    px(g, 83, 166, 6, 1, "#ffb3d4");
    px(g, 83, 169, 9, 1, "#e5dcf2");
    px(g, 78, 178, 22, 4, "#c9b0e4");
  }

  function drawCat(g, t) {
    var sway = Math.floor(t / 900) % 2;
    ell(g, 138, 238, 14, 6, "#f7c9a3");
    ell(g, 138, 237, 12, 4, "#ffd9b8");
    ell(g, 151, 234, 6, 5, "#f7c9a3");
    px(g, 148, 230, 2, 3, "#f7c9a3");
    px(g, 153, 230, 2, 3, "#f7c9a3");
    px(g, 149, 231, 1, 1, "#f0a882");
    px(g, 153, 231, 1, 1, "#f0a882");
    px(g, 149, 235, 2, 1, "#8a6a4c");
    px(g, 154, 235, 2, 1, "#8a6a4c");
    px(g, 151, 237, 1, 1, "#f58fb0");
    px(g, 128, 234, 3, 1, "#f0a882");
    px(g, 126, 232 + sway, 3, 1, "#f7c9a3");
    px(g, 126, 234 - sway, 3, 1, "#f7c9a3");
    px(g, 136, 233, 5, 1, "#eeb488");
    px(g, 143, 236, 4, 1, "#eeb488");
    var z = Math.floor(t / 700) % 3;
    px(g, 158, 226 - z, 3, 1, "rgba(122,91,214,.5)");
    px(g, 159, 227 - z, 1, 1, "rgba(122,91,214,.4)");
    px(g, 158, 228 - z, 3, 1, "rgba(122,91,214,.4)");
  }

  function drawFloorPlant(g, x, y) {
    px(g, x, y - 12, 14, 12, "#c98b6b");
    px(g, x - 2, y - 13, 18, 3, "#e0a882");
    px(g, x + 4, y - 26, 2, 14, "#6fbf8f");
    px(g, x - 2, y - 24, 6, 2, "#8fd6a8");
    px(g, x + 8, y - 28, 6, 2, "#8fd6a8");
    px(g, x + 1, y - 30, 4, 2, "#a6e6bd");
    px(g, x + 10, y - 22, 4, 2, "#7fd0a2");
    px(g, x + 12, y - 32, 2, 2, "#ffd0e6");
  }

  /* ---------- 캐릭터 (2배 픽셀) ---------- */
  var LOOKS = {
    ceo: {
      hair: "#7d4f3a", hair2: "#a26d4f", skin: "#ffe1c9",
      shirt: "#ffb3d4", shirt2: "#ff8fbe", pants: "#8a76c9", shoe: "#5e4c86",
      style: "bob", pin: "#ffe066"
    },
    oi: {
      hair: "#7fcff0", hair2: "#a9e3fb", skin: "#ffe6d1",
      shirt: "#d6f2ff", shirt2: "#a9e3fb", pants: "#6f8fd6", shoe: "#4f6bb0",
      style: "bob", apron: "#f2fbff", badge: "#3fc7a4", ahoge: true
    },
    muse: {
      hair: "#c9a7ff", hair2: "#e2ccff", skin: "#ffe3d2",
      shirt: "#ffd0e6", shirt2: "#ffaecc", pants: "#a98bf0", shoe: "#7a5bd6",
      style: "long", ribbon: "#ff8fbe"
    }
  };

  function drawPerson(g, look, x, y, phase, dir, sit) {
    var L = LOOKS[look] || LOOKS.oi;
    var walking = phase >= 0;
    var f = walking ? phase % 4 : 0;
    var bob = (walking && (f === 1 || f === 3)) ? -1 : 0;
    var legL = walking ? (f === 0 ? 2 : (f === 2 ? -1 : 0)) : 0;
    var legR = walking ? (f === 2 ? 2 : (f === 0 ? -1 : 0)) : 0;
    var armSwing = walking ? (f === 0 ? 1 : (f === 2 ? -1 : 0)) : 0;

    g.save();
    g.translate(Math.round(x), Math.round(y));
    g.scale(2, 2);
    if (dir < 0) g.scale(-1, 1);

    ell(g, 0, 0, 7, 1, "rgba(74,61,104,.16)");

    var top, bottom;
    if (sit) {
      top = -16; bottom = -5;
      px(g, -5, -5, 4, 5, L.pants);
      px(g, 2, -5, 3, 5, L.pants);
      px(g, -5, -2, 4, 2, L.shoe);
      px(g, 2, -2, 3, 2, L.shoe);
    } else {
      top = -18 + bob; bottom = -8;
      px(g, -4, -8, 3, 8 - legL, L.pants);
      px(g, 1, -8, 3, 8 - legR, L.pants);
      px(g, -4, -2 - legL, 3, 2, L.shoe);
      px(g, 1, -2 - legR, 3, 2, L.shoe);
    }

    /* 몸통 */
    px(g, -5, top, 10, bottom - top, L.shirt);
    px(g, -5, top, 10, 2, L.shirt2);
    px(g, -5, top, 1, bottom - top, L.shirt2);
    px(g, 4, top, 1, bottom - top, L.shirt2);
    px(g, -5, bottom - 1, 10, 1, "rgba(74,61,104,.16)");

    /* 팔 */
    px(g, -7, top + 2 + armSwing, 2, 6, L.shirt);
    px(g, 5, top + 2 - armSwing, 2, 6, L.shirt);
    px(g, -7, top + 7 + armSwing, 2, 2, L.skin);
    px(g, 5, top + 7 - armSwing, 2, 2, L.skin);

    /* 앞치마 (오이) */
    if (L.apron) {
      px(g, -4, top + 3, 8, bottom - top - 3, L.apron);
      px(g, -4, top + 3, 8, 1, "#dff3ff");
      px(g, -4, top + 2, 1, 3, L.apron);
      px(g, 3, top + 2, 1, 3, L.apron);
      px(g, 1, top + 5, 2, 2, L.badge);
    }

    /* 머리 */
    var hy = top - 9;
    px(g, -4, hy + 1, 8, 8, L.skin);
    px(g, -5, hy, 10, 4, L.hair);
    px(g, -5, hy + 3, 2, 6, L.hair);
    px(g, 3, hy + 3, 2, 6, L.hair);
    px(g, -5, hy, 10, 1, L.hair2);
    px(g, -4, hy + 3, 8, 1, L.hair2);
    if (L.style === "long") {
      px(g, -6, hy + 3, 2, 12, L.hair);
      px(g, 4, hy + 3, 2, 12, L.hair);
      px(g, -6, hy + 3, 1, 10, L.hair2);
    }
    if (L.ahoge) {
      px(g, 0, hy - 2, 1, 2, L.hair);
      px(g, 1, hy - 3, 2, 1, L.hair2);
    }
    if (L.ribbon) {
      px(g, 3, hy - 1, 4, 2, L.ribbon);
      px(g, 4, hy + 1, 2, 1, L.ribbon);
    }
    if (L.pin) px(g, -4, hy + 1, 2, 1, L.pin);

    /* 얼굴 */
    px(g, -3, hy + 4, 1, 2, P.ink);
    px(g, 2, hy + 4, 1, 2, P.ink);
    px(g, -4, hy + 6, 1, 1, "#ffb9d4");
    px(g, 3, hy + 6, 1, 1, "#ffb9d4");
    px(g, -1, hy + 7, 2, 1, "#d98c8c");

    g.restore();
  }

  /* ---------- 사람 정의 (좌표는 캔버스 픽셀) ---------- */
  var PEOPLE = [
    {
      key: "ceo", look: "ceo", name: "차슬기", role: "대표", tab: "ceo", msgAuthor: "대표",
      x: 262, y: 198, dir: 1, state: "work", timer: 6, phase: -1, current: "desk",
      defaultLine: "오늘도 하나씩 해보자!",
      stations: [
        { id: "desk", x: 262, y: 198, dir: 1, kind: "work", w: 5, i: 1 },
        { id: "board", x: 196, y: 208, dir: 1, kind: "work", w: 2, i: 2 },
        { id: "lounge", x: 196, y: 226, dir: 1, kind: "rest", w: 1, i: 3 }
      ]
    },
    {
      key: "oi", look: "oi", name: "오이", role: "피클 비서", tab: "store", msgAuthor: "오이",
      x: 190, y: 184, dir: 1, state: "work", timer: 8, phase: -1, current: "store",
      defaultLine: "커피 한 잔 내리고 올게요",
      stations: [
        { id: "store", x: 190, y: 184, dir: 1, kind: "work", w: 5, i: 1 },
        { id: "cafe", x: 62, y: 206, dir: 1, kind: "work", w: 2, i: 3 },
        { id: "board", x: 216, y: 208, dir: -1, kind: "work", w: 1, i: 2 },
        { id: "lounge", x: 160, y: 224, dir: 1, kind: "rest", w: 1, i: 3 }
      ]
    },
    {
      key: "muse", look: "muse", name: "뮤즈", role: "AI 뮤즈", tab: "chat", msgAuthor: "뮤즈",
      x: 214, y: 222, dir: -1, state: "rest", timer: 9, phase: -1, current: "lounge",
      defaultLine: "같이 일해서 기뻐요",
      stations: [
        { id: "board", x: 232, y: 210, dir: 1, kind: "work", w: 3, i: 2 },
        { id: "cafe", x: 84, y: 208, dir: 1, kind: "work", w: 2, i: 2 },
        { id: "lounge", x: 214, y: 222, dir: -1, kind: "rest", w: 1, i: 5 }
      ]
    }
  ];

  /* ---------- 상태 ---------- */
  var stage = null, canvas = null, ctx = null, bubbleLayer = null, hotspotLayer = null, legendEl = null;
  var bg = null, rafId = 0, lastT = 0;
  var inited = false;
  var openKey = "oi";
  var hooks = { onOpenTab: null, onToast: null };

  var HOTSPOTS = [
    { label: "대표 책상", tab: "ceo" },
    { label: "슬슬토어 작업대", tab: "store" },
    { label: "이벤트 게시판", tab: "quiz" },
    { label: "카페 코너", tab: "chat" }
  ];

  function byKey(k) {
    for (var i = 0; i < PEOPLE.length; i++) if (PEOPLE[i].key === k) return PEOPLE[i];
    return null;
  }

  function buildBubbles() {
    PEOPLE.forEach(function (p) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "bubble bubble-" + p.key + " is-mini";
      b.setAttribute("data-person", p.key);
      b.setAttribute("aria-label", p.name + " 말풍선 · 탭 열기");
      b.innerHTML =
        '<span class="bb-top"><i class="bb-dot"></i><b class="bb-name">' + p.name + "</b>" +
        '<span class="bb-status">대기 중</span></span>' +
        '<span class="bb-text"></span>';
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        if (hooks.onOpenTab) hooks.onOpenTab(p.tab);
        if (hooks.onToast) hooks.onToast(p.name + " 탭을 열었어요");
      });
      bubbleLayer.appendChild(b);
      p.el = b;
      p.bbStatus = b.querySelector(".bb-status");
      p.bbText = b.querySelector(".bb-text");
      p.bbDot = b.querySelector(".bb-dot");
    });
  }

  function buildHotspots() {
    HOTSPOTS.forEach(function (h) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "hotspot";
      b.setAttribute("data-tab", h.tab);
      b.textContent = h.label;
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        if (hooks.onOpenTab) hooks.onOpenTab(h.tab);
      });
      hotspotLayer.appendChild(b);
    });
  }

  function buildLegend() {
    legendEl.innerHTML = PEOPLE.map(function (p) {
      return '<button type="button" class="lg lg-' + p.key + '" data-person="' + p.key + '">' +
        '<i class="lg-dot"></i><b>' + p.name + "</b>" +
        '<span class="lg-role">' + p.role + "</span>" +
        '<span class="lg-status">대기 중</span></button>';
    }).join("");
    legendEl.addEventListener("click", function (e) {
      var b = e.target.closest("[data-person]");
      if (!b) return;
      var p = byKey(b.getAttribute("data-person"));
      if (!p) return;
      focusPerson(p);
    });
  }

  /* ---------- 걷기 / 행동 ---------- */
  function pickStation(p) {
    var pool = [];
    p.stations.forEach(function (s) {
      var w = p.working ? s.w : s.i;
      if (s.id === p.current) w = Math.max(0, w - 2);
      for (var i = 0; i < w; i++) pool.push(s);
    });
    var s = pool[Math.floor(Math.random() * pool.length)] || p.stations[0];
    p.current = s.id;
    p.tx = s.x; p.ty = s.y; p.tdir = s.dir;
    p.targetKind = s.kind;
    p.state = "walk";
    p.walked = 0;
  }

  function stepPerson(p, dt) {
    if (p.state === "walk") {
      var dx = p.tx - p.x, dy = p.ty - p.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      var sp = 30 * dt;
      if (dist <= sp || dist < 0.6) {
        p.x = p.tx; p.y = p.ty; p.dir = p.tdir;
        p.state = p.targetKind === "rest" ? "rest" : "work";
        p.timer = 7 + Math.random() * 10;
        p.phase = -1;
      } else {
        p.x += dx / dist * sp;
        p.y += dy / dist * sp;
        if (Math.abs(dx) > 0.4) p.dir = dx > 0 ? 1 : -1;
        p.walked += sp;
        p.phase = Math.floor(p.walked / 4) % 4;
      }
    } else {
      p.timer -= dt;
      p.phase = -1;
      if (p.timer <= 0) pickStation(p);
    }
  }

  function placeBubbles() {
    PEOPLE.forEach(function (p) {
      if (!p.el) return;
      var headY = p.y - (p.state === "rest" ? 34 : 62);
      p.el.style.left = (clamp(p.x, 44, W - 44) / W * 100).toFixed(2) + "%";
      p.el.style.top = (headY / H * 100).toFixed(2) + "%";
      p.el.classList.toggle("is-walking", p.state === "walk");
    });
  }

  function focusPerson(p) {
    openKey = p.key;
    if (p.lines && p.lines.length) {
      p.variant = ((p.variant || 0) + 1) % p.lines.length;
      if (p.bbText) p.bbText.textContent = p.lines[p.variant];
    }
    applyOpen();
    if (p.el) {
      p.el.classList.remove("pop");
      void p.el.offsetWidth;
      p.el.classList.add("pop");
    }
  }

  function applyOpen() {
    PEOPLE.forEach(function (p) {
      if (!p.el) return;
      var open = p.key === openKey;
      p.el.classList.toggle("is-open", open);
      p.el.classList.toggle("is-mini", !open);
      if (open && p.lines) p.bbText.textContent = p.lines[p.variant || 0];
    });
  }

  function drawFrame(t) {
    ctx.drawImage(bg, 0, 0);

    /* sortY: 발 높이보다 뒤(작은 y)에 있는 사람은 가구에 가려짐 */
    var items = [
      { y: 150, fn: function () { drawStoreChair(ctx); } },
      { y: 178, fn: function () { drawCeoChair(ctx); } },
      { y: 156, fn: function () { drawSideboard(ctx); } },
      { y: 190, fn: function () { drawStoreTable(ctx); } },
      { y: 200, fn: function () { drawCeoDesk(ctx, t); } },
      { y: 214, fn: function () { drawCafe(ctx, t); } },
      { y: 232, fn: function () { drawFloorPlant(ctx, 10, 232); } },
      { y: 238, fn: function () { drawFloorPlant(ctx, 360, 238); } },
      { y: 242, fn: function () { drawCat(ctx, t); } }
    ];

    PEOPLE.forEach(function (p) {
      items.push({
        y: p.y,
        fn: function () {
          drawPerson(ctx, p.look, p.x, p.y, p.phase, p.dir, p.state === "rest");
        }
      });
    });

    items.sort(function (a, b) { return a.y - b.y; });
    items.forEach(function (it) { it.fn(); });
  }

  function loop(now) {
    rafId = requestAnimationFrame(loop);
    if (!lastT) lastT = now;
    var dt = (now - lastT) / 1000;
    lastT = now;
    if (dt > 0.12) dt = 0.12;

    PEOPLE.forEach(function (p) { stepPerson(p, dt); });
    placeBubbles();
    drawFrame(now);
  }

  /* ---------- 공개 API ---------- */
  function init(opts) {
    if (inited) return true;
    stage = document.getElementById("miniroomStage");
    canvas = document.getElementById("roomCanvas");
    bubbleLayer = document.getElementById("roomBubbles");
    hotspotLayer = document.getElementById("roomHotspots");
    legendEl = document.getElementById("roomLegend");
    if (!stage || !canvas || !bubbleLayer || !hotspotLayer || !legendEl) return false;
    hooks.onOpenTab = opts && opts.onOpenTab;
    hooks.onToast = opts && opts.onToast;
    ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    bg = buildBackground();
    buildBubbles();
    buildHotspots();
    buildLegend();
    PEOPLE.forEach(function (p) { p.variant = 0; });
    placeBubbles();
    drawFrame(0);
    inited = true;

    canvas.addEventListener("click", function (e) {
      var rect = canvas.getBoundingClientRect();
      var x = (e.clientX - rect.left) / rect.width * W;
      var y = (e.clientY - rect.top) / rect.height * H;
      var hit = null, best = 1e9;
      PEOPLE.forEach(function (p) {
        var dx = Math.abs(p.x - x);
        var dy = p.y - 30 - y;
        if (dx < 15 && dy < 34 && dx + Math.abs(dy) < best) { best = dx + Math.abs(dy); hit = p; }
      });
      if (hit) focusPerson(hit);
    });
    canvas.addEventListener("pointermove", function (e) {
      var rect = canvas.getBoundingClientRect();
      var x = (e.clientX - rect.left) / rect.width * W;
      var y = (e.clientY - rect.top) / rect.height * H;
      var on = PEOPLE.some(function (p) {
        return Math.abs(p.x - x) < 15 && Math.abs(p.y - 30 - y) < 34;
      });
      canvas.style.cursor = on ? "pointer" : "default";
    });
    return true;
  }

  function start() {
    if (!inited || rafId) return;
    lastT = 0;
    rafId = requestAnimationFrame(loop);
  }
  function stop() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  }

  function sync(state) {
    if (!inited || !state) return;
    var agents = state.agents || {};
    var msgs = state.messages || [];
    var tasks = state.tasks || [];
    var sig = [];

    PEOPLE.forEach(function (p) {
      var a = p.key === "ceo" ? null : agents[p.key];
      var status = p.key === "ceo" ? "근무 중" : ((a && a.status) || "대기 중");
      var note = (a && a.note) || "";
      p.working = status.indexOf("일") >= 0 || status.indexOf("근무") >= 0;
      p.status = status;

      var last = null;
      for (var i = msgs.length - 1; i >= 0; i--) {
        if (msgs[i] && msgs[i].author === p.msgAuthor && msgs[i].text) { last = msgs[i]; break; }
      }
      var owner = p.key === "ceo" ? "대표" : p.name;
      var mine = tasks.filter(function (t) { return !t.done && t.owner === owner; });

      var lines = [];
      lines.push(short(note || (last && last.text) || p.defaultLine, 46));
      if (last && note) lines.push(short(last.text, 64));
      if (mine.length) lines.push("할 일 " + mine.length + "건 · " + short(mine[0].title, 26));
      lines.push(p.defaultLine);
      p.lines = lines;
      if (p.variant == null || p.variant >= lines.length) p.variant = 0;

      if (p.bbStatus) p.bbStatus.textContent = status;
      if (p.bbText) p.bbText.textContent = lines[p.variant];
      if (p.bbDot) p.bbDot.className = "bb-dot " + (p.working ? "on" : "off");
      if (p.el) p.el.setAttribute("data-status", p.working ? "on" : "off");
      sig.push(p.name + ":" + status + ":" + lines[0]);
    });

    /* 가장 최근에 말한 사람의 말풍선을 펼침 */
    var newest = null;
    for (var m = msgs.length - 1; m >= 0; m--) {
      if (msgs[m] && msgs[m].text) { newest = msgs[m]; break; }
    }
    if (newest && newest.id !== sync.lastId) {
      sync.lastId = newest.id;
      var who = PEOPLE.filter(function (p) { return p.msgAuthor === newest.author; })[0];
      if (who) openKey = who.key;
    }
    applyOpen();

    var legendHtml = PEOPLE.map(function (p) {
      return '<button type="button" class="lg lg-' + p.key + '" data-person="' + p.key + '">' +
        '<i class="lg-dot ' + (p.working ? "on" : "off") + '"></i><b>' + p.name + "</b>" +
        '<span class="lg-role">' + p.role + "</span>" +
        '<span class="lg-status">' + p.status + "</span></button>";
    }).join("");
    if (legendEl && legendEl.getAttribute("data-sig") !== legendHtml) {
      legendEl.innerHTML = legendHtml;
      legendEl.setAttribute("data-sig", legendHtml);
    }
    stage.setAttribute("data-sig", sig.join("|"));
  }

  global.MiniRoom = { init: init, start: start, stop: stop, sync: sync };
})(window);
