/* ============================================================
   슬슬 스튜디오 — 내용 데이터 + 초기값(시드)
   값은 2026-12-16 차슬기님 작업 기록에서 가져온 실제 내용.
   ============================================================ */

/* Firebase 웹 앱 설정 (Firebase 콘솔 → 프로젝트 설정 → 내 앱). 비밀번호가 아니라 공개 설정값이에요. */
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCRI7VGv0tv0u8T_PDFW5ATrbIz7tC3zSA",
  authDomain: "selsel-office.firebaseapp.com",
  databaseURL: "https://selsel-office-default-rtdb.firebaseio.com",
  projectId: "selsel-office",
  storageBucket: "selsel-office.firebasestorage.app",
  messagingSenderId: "401267761486",
  appId: "1:401267761486:web:c2fe4bfdfcc144c5ccbe1f"
};

const DB_URL = FIREBASE_CONFIG.databaseURL;
const SITE_URL = "https://chapob.github.io/Selsel-office/";

/* 팀(방) 정의 — 평면도와 탭이 함께 씀 */
const ROOMS = [
  { id: "ceo",   tab: "ceo",   name: "대표실",        emoji: "🪑", desc: "차슬기님 결정·확인" },
  { id: "fin",   tab: "fin",   name: "재무·정산팀",   emoji: "🧾", desc: "가격·원가·정산" },
  { id: "store", tab: "store", name: "슬슬토어팀",    emoji: "🛍️", desc: "스마트스토어·신상품" },
  { id: "quiz",  tab: "quiz",  name: "이벤트·퀴즈팀", emoji: "🎁", desc: "응모·발표일 추적" }
];

/* 팀원 */
const AGENTS = [
  {
    id: "oi", name: "오이", kind: "피클", letter: "ㅇ", tone: "oi",
    status: "일하는 중", note: "슬슬토어 · 퀴즈 응모 · 서류 정리"
  },
  {
    id: "muse", name: "뮤즈", kind: "Muse", letter: "M", tone: "muse",
    status: "대기 중", note: "Firebase 연동 대기"
  }
];

/* 오늘 한 일 / 남은 일 — 요약 카드 숫자가 여기서 계산됨 */
const TASKS = [
  /* 슬슬토어팀 */
  { id: "store-christmas", team: "store", owner: "오이", status: "진행 중",
    title: "크리스마스 주문 마감 준비 (12/21)", assigned: "2026-12-16", due: "12/21 마감",
    desc: "마감 D-5 · 스토어 정상 노출 확인 · 미답변 Q&A 없음",
    work: "크리스마스 마감 준비" },
  { id: "store-calendar", team: "store", owner: "대표", status: "대표 확인 대기",
    title: "2027 엽서형 포토달력 상품 등록", assigned: "2026-12-14",
    desc: "표지 1장 + 1~12월 12장(총 13장) 9,900원 · 썸네일 1장 + 상세 4장 + 복사용 문구까지 완성. 스마트스토어에 올리기만 하면 됨",
    work: "포토달력 등록 대기" },
  { id: "store-mini", team: "store", owner: "대표", status: "대표 확인 대기",
    title: "미니스티커·편지지 세트 원가·판매가 확정", assigned: "2026-12-15",
    desc: "추천가 10,900원(정가 14,900원) · 미니 사진 스티커 12컷 + 미니 네컷 1줄 + 유선 편지지 2매 + 봉투 1매. 실물 사이즈(mm)와 세트 원가만 정해지면 상세 이미지까지 바로 제작",
    work: "미니스티커 원가 대기" },
  { id: "store-review", team: "store", owner: "오이", status: "진행 중",
    title: "♥포토리뷰 이벤트 운영", assigned: "2026-12-13",
    desc: "주문 시 '♥포토리뷰 작성이벤트♥'를 고르면 포토카드 뒷면 인쇄를 무료로 넣어 제작·발송",
    work: "리뷰 이벤트 운영" },
  { id: "store-bundle", team: "store", owner: "대표", status: "대표 확인 대기",
    title: "묶음배송 불가(개별계산) 반영 확인", assigned: "2026-12-13",
    desc: "엽서(8,900원)+키링(9,900원)을 같이 담으면 18,800원으로 무료배송이 걸려 적자가 나서 개별계산으로 두기로 함. 판매자센터에 실제 반영됐는지 확인 필요",
    work: "배송 설정 확인" },

  /* 이벤트·퀴즈팀 */
  { id: "quiz-entry", team: "quiz", owner: "오이", status: "진행 중",
    title: "퀴즈 9곳 응모 완료", assigned: "2026-12-16",
    desc: "국민연금·서초구·한국전력·하나자산운용 4곳 포함 9곳 응모 끝. 발표일마다 직접 확인해서 알려드림",
    work: "응모 결과 추적" },
  { id: "quiz-rail", team: "quiz", owner: "대표", status: "대표 확인 대기",
    title: "국가철도공단 퀴즈 보안문자 입력", assigned: "2026-12-14", due: "12/31 마감",
    desc: "네이버페이 2만 원 10명 · 12/31 마감 · 정답 확인 완료. 보안문자 입력 창이 10분 만에 닫혀서 대표님 차례",
    work: "보안문자 대기" },
  { id: "quiz-track", team: "quiz", owner: "오이", status: "진행 중",
    title: "발표일 자동 확인 (12/21 → 1/14)", assigned: "2026-12-16",
    desc: "대구시·서초구 12/21, 방송통계포털 12/23, 한국전력 1/7, 하나자산운용 1/8, 성인지통계 1/14",
    work: "발표일 확인 중" },

  /* 재무·정산팀 */
  { id: "fin-margin", team: "fin", owner: "대표", status: "대표 확인 대기",
    title: "마진 계산기로 원가 입력하고 판매가 확정", assigned: "2026-12-16",
    desc: "포토엽서·포토달력·미니스티커·키링 네 가지 원가를 넣으면 묶음배송에서 적자 나는지까지 계산됨",
    work: "원가 입력 대기" },
  { id: "fin-gmail", team: "fin", owner: "대표", status: "대표 확인 대기",
    title: "Gmail 15GB 정리 (구글 포토·드라이브)", assigned: "2026-12-16", due: "2027-01-12",
    desc: "메일함은 0.5GB뿐이고 실제 범인은 포토·드라이브 14.5GB. 2027-01-12부터 새 메일 발송·수신이 막힘",
    work: "용량 정리 대기" },
  { id: "fin-withdraw", team: "fin", owner: "대표", status: "대표 확인 대기",
    title: "안 쓰는 사이트 탈퇴할 곳 고르기", assigned: "2026-12-16",
    desc: "Wish·넥슨·피망·PAYCO·캐시슬라이드·SHEIN 탈퇴 경로 정리 완료. 인크루트는 휴면 3년 자동 파기로 이미 탈퇴됐을 가능성",
    work: "탈퇴 대상 선택" }
];

/* 대표실 체크리스트 — 대표가 직접 결정할 것만 (TASKS의 대표 담당) */
const CEO_FOOTNOTE = "참고: 유료 구독은 YouTube Premium 하나만 결제 이력이 있어요(2025.02~). " +
  "유튜브 앱 → 프로필 → 유료 멤버십에서 지금도 결제 중인지 한 번만 봐 주세요. " +
  "Adobe·미리캔버스·OTT·쇼핑몰은 영수증 0건이에요.";

/* 슬슬토어팀 */
const STORE = {
  deadline: "2026-12-21",
  deadlineLabel: "크리스마스 주문 마감",
  stats: [
    { label: "포토엽서 세트", value: "8,900", unit: "원", note: "정가 12,900원 · 31% 할인" },
    { label: "2세트 무료배송", value: "17,800", unit: "원", note: "8,900×2 · 개별계산" },
    { label: "아크릴 키링", value: "9,900", unit: "원", note: "리뷰 3건 · 5.0" }
  ],
  links: [
    { label: "슬슬토어", href: "https://smartstore.naver.com/selsel1116" },
    { label: "포토엽서 세트 상품", href: "https://smartstore.naver.com/selsel1116/products/13932870142" },
    { label: "인스타그램 @sel._.sel1116", href: "https://www.instagram.com/sel._.sel1116/" }
  ],
  plans: [
    { name: "2027 엽서형 포토달력", status: "시안 완성 · 등록 대기",
      price: "9,900원 / 2세트 19,800원 무료배송",
      note: "표지 1장 + 12개월 12장 = 13장 · 기념일·생일 칸 표시로 차별화 · 이미지 5종 메일 발송 완료" },
    { name: "미니스티커·편지지 세트", status: "기획안 완성 · 원가 대기",
      price: "추천 10,900원 / 업셀 +5,000원",
      note: "미니 사진 스티커 12컷 + 미니 네컷 1줄 + 유선 편지지 2매 + 봉투 · 리뷰 이벤트 시 미니 네컷 1줄 무료" },
    { name: "반려동물 포토 키링·마그넷", status: "2순위 후보 · 기획 전",
      price: "9,900원 / 4,900원",
      note: "1페이지 상위 리뷰가 1~5개뿐인 빈틈 · 누끼+이름 각인으로 공장형 저가와 구분" }
  ],
  memo: "크리스마스 엽서는 1매짜리로 충분하다고 정했고, 12/21까지 주문을 받아요. " +
    "신상품 두 개는 원가와 실물 사이즈만 정해지면 상세 이미지까지 바로 나갑니다."
};

/* 이벤트·퀴즈팀 — 응모 완료 + 대기 */
const EVENTS = [
  { org: "대구시 금주의 퀴즈 383회", prize: "모바일 상품권 5천원 · 10명", announce: "12/21", label: "당첨 발표", state: "done" },
  { org: "서초구 통계 OX 퀴즈", prize: "커피 기프티콘", announce: "12/21", label: "개별 문자", state: "done" },
  { org: "방송통계포털 OX 퀴즈", prize: "상품권 3만원·치킨·커피 · 204명", announce: "12/23", label: "공지 발표", state: "done" },
  { org: "한국전력 퀴즈 2차", prize: "투썸 아메리카노 · 100명", announce: "1/7", label: "개별 문자", state: "done" },
  { org: "하나자산운용 1Q ETF 초성", prize: "이디야 딸기주스 · 100명", announce: "1/8", label: "공지 발표", state: "done" },
  { org: "성인지통계 12월 퀴즈", prize: "상품권 · 30명", announce: "1/14", label: "당첨 발표", state: "done" },
  { org: "국민연금공단 '온에어'", prize: "다이소 5,000원 · 60명", announce: "12월 중", label: "개별 문자", state: "done" },
  { org: "보훈복지의료공단 초성퀴즈", prize: "카페 금액권 1만원", announce: "12월 중", label: "개별 문자", state: "done" },
  { org: "대전 대덕구청 십자말풀이", prize: "모바일 기프티콘", announce: "12월 중", label: "개별 문자", state: "done" },
  { org: "국가철도공단 OX 퀴즈", prize: "네이버페이 2만원 · 10명", announce: "12/31 마감", label: "보안문자 대기", state: "wait" }
];

/* 재무·정산팀 */
const FINANCE = {
  products: [
    { name: "포토엽서 세트", price: "8,900원", rows: [
      ["정가", "12,900원 (31% 할인)"], ["배송비", "3,000원"], ["무료배송", "17,800원 이상 (2세트)"], ["묶음배송", "불가 · 개별계산"]
    ]},
    { name: "2027 포토달력", price: "9,900원", rows: [
      ["구성", "표지 1 + 12개월 12장"], ["할인 전", "12,900원 제안"], ["무료배송", "2세트 19,800원"], ["상태", "시안 완성 · 등록 대기"]
    ]},
    { name: "미니스티커 세트", price: "10,900원", rows: [
      ["정가", "14,900원 (27% 할인)"], ["업셀", "+5,000원 더블 세트"], ["무료배송", "2세트 21,800원"], ["상태", "원가 입력 대기"]
    ]}
  ],
  addons: [
    "엽서세트 x2 +8,900원", "포토카드 1매 추가 +1,000원", "포토카드 시안변경 +2,000원",
    "포토카드 뒷면인쇄 +500원", "편지지 앞면 1장 추가 +2,000원", "단면유선 편지지 +1,000원",
    "자석스티커 +300원", "트레이싱지봉투 +1,000원", "♥포토리뷰 이벤트♥ 0원 (뒷면 무료 인쇄)"
  ],
  memo: "원가가 아직 비어 있어서 실제 마진은 아직 못 냈어요. 세트 원가만 정해지면 " +
    "2세트 무료배송에서 적자 나는 가격대를 바로 계산해 드려요. " +
    "지금은 '묶음배송 불가(개별계산)'로 막아 두었지만 판매자센터 반영 여부는 확인 전이에요."
};

/* 협업 메모 시드 — DB가 비어 있을 때 한 번만 채워 넣음 */
const SEED_MESSAGES = [
  { id: "seed-1", author: "오이", text: "좋은 아침이에요! 오늘(12/16) 확인해 둔 것부터 보고드려요.\n· 슬슬토어 크리스마스 주문 마감 12/21 → D-5\n· 스토어 정상 노출 · 미답변 Q&A 없음\n· 퀴즈 9곳 응모 완료 · 발표일 추적 중", at: 1797379200000 },
  { id: "seed-2", author: "오이", text: "지메일 15GB가 꽉 찼어요. 메일함은 0.5GB뿐이고 진짜 원인은 구글 포토·드라이브 14.5GB예요.\n2027-01-12부터 새 메일 발송·수신이 전부 막히니 one.google.com/storage 에서 큰 동영상부터 지워 주세요.", at: 1797381000000 },
  { id: "seed-3", author: "오이", text: "퀴즈 4곳 응모 끝냈어요!\n· 국민연금공단 온에어 → 12월 중 문자\n· 서초구 통계 OX → 12/21 문자\n· 한국전력 2차 → 1/7 문자\n· 하나자산운용 1Q ETF → 1/8 공지\n발표일마다 제가 직접 확인해서 알려드릴게요.", at: 1797382800000 },
  { id: "seed-4", author: "뮤즈", text: "안녕하세요 대표님, 뮤즈예요. 지금은 연동 대기 중이에요.\n상단 🔗 AI 연동 버튼에서 연동 주소를 복사해 제게 주시면, 저도 이 방에 작업 보고를 올리고 오이 보고를 같이 읽을게요.", at: 1797384600000 },
  { id: "seed-5", author: "오이", text: "슬슬토어 마진 계산기 미니앱 완성했어요. 포토엽서·포토달력·미니스티커·키링 원가만 넣으면 묶음배송에서 적자 나는지까지 바로 보여드려요.", at: 1797386400000 }
];

/* 연동 안내에 쓰는 문구 */
const PASTE_PROMPT = `너는 '슬슬 스튜디오'에서 일하는 AI 뮤즈야. 아래 Firebase Realtime Database에 작업 보고를 올리고, 같은 방의 오이(피클) 보고를 읽어서 같이 일해.

[화면] ${SITE_URL}
[DB] ${DB_URL}

1) 새 보고 올리기 (POST → 키 자동 생성)
POST ${DB_URL}/messages.json
Content-Type: application/json
{"author":"뮤즈","text":"보고할 내용","at":<13자리 밀리초 타임스탬프>}

2) 보고 읽기
GET ${DB_URL}/messages.json

3) 내 상태 바꾸기 (대기 중 ↔ 일하는 중)
PUT ${DB_URL}/agents/muse.json
{"name":"뮤즈","kind":"Muse","letter":"M","status":"일하는 중","note":"지금 하는 일 한 줄"}

4) 일 목록에 추가
PUT ${DB_URL}/tasks/<영문id>.json
{"team":"store|quiz|fin","title":"할 일","owner":"뮤즈","status":"진행 중","assigned":"YYYY-MM-DD"}

[인증] 이 DB는 로그인한 계정만 읽고 쓸 수 있게 잠글 예정이다(auth != null).
그때부터는 Firebase 로그인으로 받은 idToken을 모든 요청 주소 끝에 ?auth=<idToken>으로 붙여야 한다.
예: GET ${DB_URL}/messages.json?auth=<idToken>
비밀번호와 토큰은 이 글에 적지 말고, 각자 로그인한 세션에서만 쓴다.
401 Permission denied가 돌아오면 토큰이 없거나 만료된 것이다.`;

const SCHEMA_TEXT = `{
  "agents": {
    "oi":   { "name":"오이", "kind":"피클", "letter":"ㅇ", "status":"일하는 중", "note":"슬슬토어 · 퀴즈 응모" },
    "muse": { "name":"뮤즈", "kind":"Muse", "letter":"M", "status":"대기 중",   "note":"연동 대기" }
  },
  "messages": {
    "<키>": { "author":"오이 | 뮤즈 | 대표", "text":"내용", "at":1797379200000 }
  },
  "tasks": {
    "<id>": { "team":"store | quiz | fin", "owner":"오이 | 뮤즈 | 대표",
              "status":"진행 중 | 대표 확인 대기 | 완료",
              "title":"할 일", "assigned":"2026-12-16", "due":"12/31 마감", "done":false }
  },
  "meta":   { "seededAt": 1797379200000, "version": 1 },
  "store":  { "deadline":"2026-12-21", "stats":[], "plans":[], "links":[], "memo":"" },
  "events": [ { "org":"대구시 금주의 퀴즈", "announce":"12/21", "state":"done" } ],
  "finance":{ "products":[], "addons":[], "memo":"" }
}`;

const RULES_TEXT = `{
  "rules": {
    ".read": "auth != null",
    ".write": "auth != null"
  }
}`;
