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

    /* 창문에서 들어오는 빛 */
    g.save();
    g.fillStyle = "rgba(255,246,214,.42)";
    g.beginPath();
    g.moveTo(28, 156); g.lineTo(122, 156); g.lineTo(152, 232); g.lineTo(56, 232);
    g.closePath(); g.fill();
    g.fillStyle = "rgba(255,252,235,.30)";
    g.beginPath();
    g.moveTo(60, 156); g.lineTo(96, 156); g.lineTo(118, 232); g.lineTo(80, 232);
    g.closePath(); g.fill();
    g.restore();

    /* 러그 + 방석 */
    drawRug(g, 196, 224, 88, 27);
    ell(g, 150, 226, 11, 4, "#fff2c9");
    ell(g, 232, 224, 11, 4, "#e7dcff");
    ell(g, 192, 228, 12, 4, "#ffe9f3");
    px(g, 142, 224, 16, 1, "#f0dfa8");
    px(g, 224, 222, 16, 1, "#cfc0f0");
    px(g, 184, 226, 16, 1, "#f7c8dd");

    return c;
  }

  /* ---------- 가구 ---------- */
  function shadowBox(g, x, y, w) {
    ell(g, x + w / 2, y, w / 2, 3, "rgba(150,110,80,.16)");
  }

  function drawCeoDesk(g, t) {
    shadowBox(g, 234, 216, 146);
    /* 다리 */
    px(g, 240, 200, 8, 16, P.woodMid);
    px(g, 240, 211, 8, 5, P.woodDeep);
    px(g, 368, 200, 8, 16, P.woodMid);
    px(g, 368, 211, 8, 5, P.woodDeep);
    /* 서랍장(앞면) */
    px(g, 246, 186, 124, 22, "#f9efff");
    px(g, 246, 186, 124, 2, "#fffbff");
    px(g, 246, 204, 124, 4, "#e6d3f6");
    px(g, 258, 190, 44, 12, "#f1e3ff");
    px(g, 258, 190, 44, 1, "#fff8ff");
    px(g, 260, 195, 6, 2, "#b9a4d8");
    px(g, 310, 190, 44, 12, "#f1e3ff");
    px(g, 310, 190, 44, 1, "#fff8ff");
    px(g, 328, 195, 6, 2, "#b9a4d8");
    /* 상판 */
    px(g, 234, 176, 146, 8, P.cream);
    px(g, 234, 176, 146, 2, "#fffdf9");
    px(g, 234, 182, 146, 3, "#e7d3b9");
    px(g, 234, 184, 146, 1, "#d8bd9c");

    /* 모니터 */
    px(g, 300, 136, 58, 40, "#5a4a7a");
    px(g, 302, 138, 54, 36, "#463a63");
    px(g, 304, 140, 50, 30, "#d7f1ff");
    px(g, 304, 140, 50, 9, "#c3e8ff");
    px(g, 307, 143, 14, 2, "#8fc4e6");
    px(g, 307, 147, 9, 2, "#a9d4ec");
    px(g, 327, 151, 6, 5, "#ff8fbe");
    px(g, 329, 149, 2, 2, "#ff8fbe");
    px(g, 328, 156, 4, 2, "#ff8fbe");
    px(g, 333, 146, 14, 2, "#eaf7ff");
    px(g, 333, 150, 11, 2, "#eaf7ff");
    px(g, 326, 176, 6, 3, "#4a3d68");
    px(g, 318, 178, 22, 2, "#4a3d68");

    /* 키보드 · 마우스 */
    px(g, 264, 180, 34, 5, "#f4eefb");
    for (var k = 0; k < 8; k++) px(g, 266 + k * 4, 181, 2, 2, "#d8cfe8");
    px(g, 304, 181, 5, 4, "#f4eefb");

    /* 명패 */
    px(g, 242, 166, 22, 9, P.white);
    px(g, 244, 168, 14, 2, "#ff9ecb");
    px(g, 242, 174, 22, 1, "#e5d8f0");

    /* 머그컵 + 김 */
    px(g, 352, 164, 11, 9, P.white);
    px(g, 352, 164, 11, 2, "#ffe9f3");
    px(g, 363, 166, 3, 5, P.white);
    px(g, 354, 173, 7, 1, "#e7dcf4");
    var steam = Math.floor(t / 420) % 3;
    px(g, 356, 160 - steam, 1, 2, "rgba(255,255,255,.9)");
    px(g, 359, 157 - ((steam + 1) % 3), 1, 2, "rgba(255,255,255,.65)");
  }

  function drawCeoChair(g) {
    px(g, 300, 192, 30, 14, "#c3b1e4");
    px(g, 300, 192, 30, 3, "#e0d3f4");
    px(g, 298, 204, 34, 6, "#b6a2dc");
    px(g, 304, 210, 4, 6, "#a48fc9");
    px(g, 326, 210, 4, 6, "#a48fc9");
  }

  function drawStoreTable(g) {
    shadowBox(g, 108, 202, 110);
    /* 다리 */
    px(g, 114, 180, 7, 20, P.woodMid);
    px(g, 114, 195, 7, 5, P.woodDeep);
    px(g, 206, 180, 7, 20, P.woodMid);
    px(g, 206, 195, 7, 5, P.woodDeep);
    /* 가운데 칸 */
    px(g, 121, 174, 82, 6, "#f2ddc2");
    px(g, 121, 174, 82, 1, "#fbeeda");
    /* 상판(나무) */
    px(g, 108, 164, 110, 8, "#eccfaa");
    px(g, 108, 164, 110, 2, "#f8e3c6");
    px(g, 108, 170, 110, 3, "#d9b189");
    px(g, 108, 172, 110, 1, "#c9a37c");

    /* 택배 상자 더미 */
    px(g, 112, 136, 30, 28, "#e8c9a4");
    px(g, 112, 136, 30, 3, "#f4dcbf");
    px(g, 126, 136, 5, 28, "#ffd977");
    px(g, 116, 144, 10, 7, P.white);
    px(g, 118, 146, 5, 1, "#c9b49a");
    px(g, 118, 148, 4, 1, "#d8c6ad");
    px(g, 117, 119, 22, 17, "#f0d6b4");
    px(g, 117, 119, 22, 2, "#fae6cd");
    px(g, 125, 119, 4, 17, "#ffe08a");
    px(g, 144, 148, 16, 16, "#f5ddc0");
    px(g, 144, 148, 16, 2, "#fbe9d3");
    px(g, 150, 148, 3, 16, "#ffe9a8");

    /* 포토엽서 · 봉투 뭉치 */
    px(g, 164, 160, 44, 4, "#ffd6e8");
    px(g, 166, 158, 42, 2, "#fffdf7");
    px(g, 168, 156, 38, 2, "#ffeef7");
    px(g, 170, 154, 34, 2, P.white);
    px(g, 174, 157, 2, 2, "#ff9ecb");
    px(g, 178, 157, 2, 2, "#ff9ecb");
    px(g, 174, 159, 6, 1, "#ff9ecb");

    /* 테이프 · 가위 */
    ell(g, 156, 160, 5, 3, "#ffe9a8");
    ell(g, 156, 160, 2, 1, "#f6e0c4");
    px(g, 146, 155, 9, 2, "#c9bcd8");
    px(g, 148, 153, 4, 2, "#ff9ecb");

    /* 명함꽂이 */
    px(g, 208, 154, 8, 10, "#e7dcff");
    px(g, 209, 155, 6, 3, "#c9f0e2");
  }

  function drawStoreChair(g) {
    px(g, 130, 152, 24, 12, "#ffd6e8");
    px(g, 130, 152, 24, 2, "#ffe9f3");
    px(g, 130, 164, 24, 4, "#f5bcd7");
    px(g, 132, 168, 3, 8, "#e8b7cf");
    px(g, 149, 168, 3, 8, "#e8b7cf");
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
    /* 앞면 컵 그림 */
    px(g, 46, 196, 12, 9, "#fffdf7");
    px(g, 48, 194, 8, 2, "#fffdf7");
    px(g, 58, 199, 3, 4, "#fffdf7");
    px(g, 49, 200, 6, 2, "#c99a6a");
    px(g, 49, 206, 9, 1, "#dcc7f2");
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

    /* 케이크 진열 */
    px(g, 62, 172, 14, 10, "#fff2fa");
    px(g, 62, 172, 14, 1, "#ffd6e8");
    px(g, 64, 175, 4, 4, "#ffd0e0");
    px(g, 69, 175, 4, 4, "#ffe9a8");
    px(g, 64, 181, 10, 1, "#e7dcf4");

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

  /* ---------- 고등어태비 고양이 2마리 ---------- */
  var CATC = {
    base: "#b4bac3", light: "#c9ced5", shade: "#8f959f",
    stripe: "#4d525b", stripe2: "#383d45", belly: "#eceef1",
    pink: "#f2a6ba", eye: "#f2c65c", z: "rgba(150,133,230,.92)"
  };

  /* 몸통 곡선을 따라 흘러내리는 고등어 줄무늬 */
  function catStripe(g, cx, cy, rx, ry, sx, len, c) {
    var dx = (sx - cx) / rx, t = 1 - dx * dx;
    if (t <= 0) return;
    px(g, sx, Math.round(cy - ry * Math.sqrt(t)) + 1, 1, len, c);
  }

  /* 1) 러그 위에서 식빵 굽으며 자는 고양이 */
  function drawCatSleep(g, t) {
    var ax = 168, ay = 246;
    var s = Math.floor(t / 900) % 2;
    ell(g, ax, ay + 1, 13, 2, "rgba(74,61,104,.14)");
    /* 몸통 */
    ell(g, ax, ay - 5, 13, 5, CATC.base);
    ell(g, ax - 1, ay - 7, 10, 3, CATC.light);
    var bars = [[-9, 3, CATC.stripe], [-6, 4, CATC.stripe2], [-2, 4, CATC.stripe], [2, 3, CATC.stripe2]];
    for (var i = 0; i < bars.length; i++) {
      catStripe(g, ax, ay - 5, 13, 5, ax + bars[i][0], bars[i][1], bars[i][2]);
    }
    /* 머리 */
    ell(g, ax + 11, ay - 8, 6, 5, CATC.base);
    ell(g, ax + 11, ay - 10, 4, 2, CATC.light);
    /* 귀 */
    px(g, ax + 7, ay - 13, 2, 3, CATC.base);
    px(g, ax + 7, ay - 12, 1, 1, CATC.pink);
    px(g, ax + 14, ay - 13, 2, 3, CATC.base);
    px(g, ax + 14, ay - 12, 1, 1, CATC.pink);
    /* 머리 줄무늬 */
    catStripe(g, ax + 11, ay - 8, 6, 5, ax + 9, 2, CATC.stripe);
    catStripe(g, ax + 11, ay - 8, 6, 5, ax + 13, 2, CATC.stripe2);
    /* 감은 눈 */
    px(g, ax + 8, ay - 8, 2, 1, CATC.stripe2);
    px(g, ax + 13, ay - 8, 2, 1, CATC.stripe2);
    /* 코 · 입 */
    px(g, ax + 10, ay - 6, 4, 2, CATC.belly);
    px(g, ax + 11, ay - 6, 2, 1, CATC.pink);
    px(g, ax + 12, ay - 5, 1, 1, CATC.stripe);
    /* 꼬리 (몸 왼쪽을 감아 바닥 앞쪽으로) */
    px(g, ax - 14, ay - 4, 2, 3, CATC.base);
    px(g, ax - 14, ay - 2, 2, 1, CATC.stripe);
    px(g, ax - 13, ay - 4, 1, 1, CATC.light);
    px(g, ax - 12, ay, 3, 1, CATC.base);
    px(g, ax - 9, ay, 3, 1, CATC.stripe);
    px(g, ax - 6 + s, ay, 4, 1, CATC.base);
    px(g, ax - 3 + s, ay - 1, 2, 1, CATC.base);
    /* Zzz */
    var z = Math.floor(t / 700) % 3, zb = ay - 25 - z;
    px(g, ax + 4, zb, 3, 1, CATC.z);
    px(g, ax + 5, zb + 1, 1, 1, CATC.z);
    px(g, ax + 4, zb + 2, 3, 1, CATC.z);
    if (z >= 1) {
      px(g, ax + 8, zb + 3, 2, 1, CATC.z);
      px(g, ax + 8, zb + 4, 1, 1, CATC.z);
      px(g, ax + 8, zb + 5, 2, 1, CATC.z);
    }
  }

  /* 2) 카페 코너 옆에 앉아 있는 고양이 (귀 쫑긋 · 꼬리 살랑) */
  function drawCatSit(g, t) {
    var ax = 108, ay = 238;
    var s = Math.floor(t / 900) % 2;
    var blink = (t % 4200) > 3900;
    var ear = (t % 5600) > 5450 ? 1 : 0;
    ell(g, ax, ay + 1, 6, 2, "rgba(74,61,104,.16)");
    /* 꼬리 */
    px(g, ax + 4, ay - 7, 2, 5, CATC.base);
    px(g, ax + 6, ay - 8, 2, 4, CATC.base);
    px(g, ax + 6 + s, ay - 10, 2, 3, CATC.base);
    px(g, ax + 7, ay - 6, 1, 1, CATC.stripe);
    px(g, ax + 6, ay - 9, 2, 1, CATC.stripe);
    px(g, ax + 6 + s, ay - 10, 1, 1, CATC.stripe2);
    /* 엉덩이 · 몸통 */
    ell(g, ax, ay - 4, 6, 4, CATC.base);
    ell(g, ax, ay - 8, 4, 4, CATC.base);
    catStripe(g, ax, ay - 4, 6, 4, ax - 4, 2, CATC.stripe);
    catStripe(g, ax, ay - 4, 6, 4, ax + 3, 2, CATC.stripe2);
    px(g, ax + 5, ay - 6, 1, 3, CATC.shade);
    /* 가슴 */
    ell(g, ax, ay - 8, 3, 3, CATC.belly);
    /* 앞다리 · 발 */
    px(g, ax - 4, ay - 5, 2, 5, CATC.base);
    px(g, ax + 2, ay - 5, 2, 5, CATC.base);
    px(g, ax - 4, ay - 1, 2, 1, CATC.belly);
    px(g, ax + 2, ay - 1, 2, 1, CATC.belly);
    /* 머리 */
    ell(g, ax, ay - 14, 5, 4, CATC.base);
    ell(g, ax - 1, ay - 16, 4, 2, CATC.light);
    /* 귀 */
    px(g, ax - 6, ay - 19 + ear, 2, 2, CATC.base);
    px(g, ax - 6, ay - 18 + ear, 1, 1, CATC.pink);
    px(g, ax - 5, ay - 17, 2, 1, CATC.base);
    px(g, ax + 4, ay - 19, 2, 2, CATC.base);
    px(g, ax + 5, ay - 18, 1, 1, CATC.pink);
    px(g, ax + 3, ay - 17, 2, 1, CATC.base);
    /* 눈 (가끔 깜빡) */
    if (blink) {
      px(g, ax - 4, ay - 14, 2, 1, CATC.stripe2);
      px(g, ax + 2, ay - 14, 2, 1, CATC.stripe2);
    } else {
      px(g, ax - 4, ay - 15, 2, 2, CATC.eye);
      px(g, ax + 2, ay - 15, 2, 2, CATC.eye);
      px(g, ax - 3, ay - 14, 1, 1, CATC.stripe2);
      px(g, ax + 2, ay - 14, 1, 1, CATC.stripe2);
    }
    /* 코 · 입 */
    px(g, ax - 1, ay - 12, 2, 1, CATC.pink);
    px(g, ax - 2, ay - 11, 4, 1, CATC.belly);
    px(g, ax, ay - 11, 1, 1, CATC.shade);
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
      x: 262, y: 214, dir: 1, state: "work", timer: 6, phase: -1, current: "desk",
      defaultLine: "오늘도 하나씩 해보자!",
      stations: [
        { id: "desk", x: 262, y: 214, dir: 1, kind: "work", w: 5, i: 1 },
        { id: "board", x: 172, y: 206, dir: 1, kind: "work", w: 2, i: 2 },
        { id: "lounge", x: 150, y: 228, dir: 1, kind: "rest", w: 1, i: 3 }
      ]
    },
    {
      key: "oi", look: "oi", name: "오이", role: "피클 비서", tab: "store", msgAuthor: "오이",
      x: 190, y: 182, dir: 1, state: "work", timer: 8, phase: -1, current: "store",
      defaultLine: "커피 한 잔 내리고 올게요",
      stations: [
        { id: "store", x: 190, y: 182, dir: 1, kind: "work", w: 5, i: 1 },
        { id: "cafe", x: 62, y: 206, dir: 1, kind: "work", w: 2, i: 3 },
        { id: "board", x: 216, y: 206, dir: -1, kind: "work", w: 1, i: 2 },
        { id: "lounge", x: 232, y: 226, dir: 1, kind: "rest", w: 1, i: 3 }
      ]
    },
    {
      key: "muse", look: "muse", name: "뮤즈", role: "AI 뮤즈", tab: "chat", msgAuthor: "뮤즈",
      x: 192, y: 230, dir: -1, state: "rest", timer: 9, phase: -1, current: "lounge",
      defaultLine: "같이 일해서 기뻐요",
      stations: [
        { id: "board", x: 196, y: 208, dir: 1, kind: "work", w: 3, i: 2 },
        { id: "store", x: 148, y: 184, dir: 1, kind: "work", w: 2, i: 2 },
        { id: "lounge", x: 192, y: 230, dir: -1, kind: "rest", w: 1, i: 5 }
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
      var sp = 24 * dt;
      if (dist <= sp || dist < 0.6) {
        p.x = p.tx; p.y = p.ty; p.dir = p.tdir;
        p.state = p.targetKind === "rest" ? "rest" : "work";
        p.timer = 11 + Math.random() * 9;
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
      var headY = p.y - (p.state === "rest" ? 52 : 70);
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
      { y: 186, fn: function () { drawCeoChair(ctx); } },
      { y: 190, fn: function () { drawStoreTable(ctx); } },
      { y: 210, fn: function () { drawCeoDesk(ctx, t); } },
      { y: 214, fn: function () { drawCafe(ctx, t); } },
      { y: 232, fn: function () { drawFloorPlant(ctx, 16, 232); } },
      { y: 238, fn: function () { drawCatSit(ctx, t); } },
      { y: 238, fn: function () { drawFloorPlant(ctx, 360, 238); } },
      { y: 246, fn: function () { drawCatSleep(ctx, t); } }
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
