// ==========================================
// 0. 스플래시 스크린 & Web Worker 백그라운드 타이머
// ==========================================
window.addEventListener("DOMContentLoaded", () => {
  const splash = document.getElementById("splash-screen");
  if (!splash) return;
  setTimeout(() => {
    splash.classList.add("fade-out");
    setTimeout(() => {
      splash.style.display = "none";
    }, 900);
  }, 1000);
});

let bgWorker = null;
function startBgWorker(onTick) {
  stopBgWorker();
  const blob = new Blob(
    [
      `
    let id = setInterval(() => postMessage('tick'), 250);
    self.onmessage = (e) => { if (e.data === 'stop') clearInterval(id); };
  `,
    ],
    { type: "application/javascript" },
  );
  bgWorker = new Worker(URL.createObjectURL(blob));
  bgWorker.onmessage = onTick;
}

function stopBgWorker() {
  if (bgWorker) {
    bgWorker.postMessage("stop");
    bgWorker.terminate();
    bgWorker = null;
  }
}

// ==========================================
// 1. 멤버 설정 & 기본 데이터 (함수 로직과 완전 분리)
// ==========================================
const MEMBERS = [
  {
    id: 0,
    name: "효정",
    short: "효",
    city: "대한민국",
    timeZone: "Asia/Seoul",
    color: "#FF4D4D",
    bg: "#FFE4E4",
    cal: "#FF4D4D",
    routine: "stretch",
    char: "assets/characters/hyojung.png",
    ghostChar: "assets/characters/hyojung-ghost.png",
  },
  {
    id: 1,
    name: "승주",
    short: "승",
    city: "대한민국",
    timeZone: "Asia/Seoul",
    color: "#5DDA27",
    bg: "#E6F9DC",
    cal: "#00A826",
    routine: "shortcut",
    char: "assets/characters/seungju.png",
    ghostChar: "assets/characters/seungju-ghost.png",
  },
  {
    id: 2,
    name: "원영",
    short: "원",
    city: "헝가리",
    timeZone: "Europe/Budapest",
    color: "#3238B6",
    bg: "#E4E6FF",
    cal: "#3238B6",
    routine: "vocab",
    char: "assets/characters/wonyoung.png",
    ghostChar: "assets/characters/wonyoung-ghost.png",
  },
];

const SHAPES = {
  star: [
    { x: 140, y: 20 },
    { x: 175, y: 135 },
    { x: 65, y: 65 },
    { x: 215, y: 65 },
    { x: 105, y: 135 },
    { x: 140, y: 20 },
  ],
  circle: Array.from({ length: 13 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return {
      x: Math.round(140 + Math.cos(a) * 55),
      y: Math.round(80 + Math.sin(a) * 55),
    };
  }),
  triangle: [
    { x: 140, y: 22 },
    { x: 205, y: 132 },
    { x: 75, y: 132 },
    { x: 140, y: 22 },
  ],
};

const DEFAULT_VOCAB = [
  { word: "ephemeral", meaning: "일시적인, 덧없는", wrongCount: 0 },
  { word: "serendipity", meaning: "뜻밖의 행운", wrongCount: 0 },
  { word: "resilience", meaning: "회복력, 탄성", wrongCount: 0 },
  { word: "ambivalent", meaning: "양면적인, 모순된", wrongCount: 0 },
  { word: "ubiquitous", meaning: "어디에나 있는", wrongCount: 0 },
];

const DEFAULT_SHADOWS = {
  0: {
    dateLabel: "11/22",
    events: [
      { pct: 25, type: "PASS", label: "불시 검문 통과" },
      { pct: 55, type: "PASS", label: "불시 검문 통과" },
      { pct: 82, type: "PASS", label: "불시 검문 통과" },
    ],
    breaks: [
      { msg: '"1세션 끝! 목 뒤로 한 번 젖히고 물 마시자"', shape: SHAPES.star },
      {
        msg: '"2세션 완료! 어깨 힘 빼고 마지막 세션 가자"',
        shape: SHAPES.circle,
      },
      { msg: '"3세션 완주 직전! 고생했어"', shape: SHAPES.triangle },
    ],
  },
  1: {
    dateLabel: "11/22",
    events: [
      { pct: 25, type: "PASS", label: "불시 검문 통과" },
      { pct: 55, type: "MISS", label: "불시 검문 이탈" },
      { pct: 82, type: "PASS", label: "불시 검문 통과" },
    ],
    breaks: [
      {
        msg: '"작업물 중간 저장 필수! 스트레칭도 꼭 해"',
        shape: SHAPES.circle,
      },
      { msg: '"2세션 넘겼다! 잠깐 환기하고 오자"', shape: SHAPES.star },
      { msg: '"조금만 더 버티면 끝난다 화이팅"', shape: SHAPES.triangle },
    ],
  },
  2: {
    dateLabel: "11/21",
    events: [
      { pct: 25, type: "PASS", label: "불시 검문 통과" },
      { pct: 55, type: "PASS", label: "불시 검문 통과" },
      { pct: 82, type: "PASS", label: "불시 검문 통과" },
    ],
    breaks: [
      {
        msg: '"여기는 이제 오후 시작! 대한민국은 밤이겠네 잘 자지 말고 버텨"',
        shape: SHAPES.triangle,
      },
      {
        msg: '"영단어 외우느라 머리 과부하 옴.. 잠깐 쉬자"',
        shape: SHAPES.star,
      },
      { msg: '"마지막 세션까지 화이팅!"', shape: SHAPES.circle },
    ],
  },
};

const DEFAULT_LAST_SEEN = {
  0: "11/22 21:05",
  1: "11/22 02:20",
  2: "11/21 15:45",
};
// 아래 DEFAULT_CALENDAR 는 2026년 11월 데모 기록 (일자만 키로 사용).
// 실제 순공 기록은 "YYYY-MM-DD" 키로 저장되고, 같은 날짜에 데모 기록이 있으면 그 값에서 이어서 쌓임
const CAL_SEED_YEAR = 2026;
const CAL_SEED_MONTH = 10; // 0부터 시작, 10 = 11월
const DEFAULT_CALENDAR = {
  2: [4820, 4500, 3150],
  4: [3240, 4800, 4910],
  5: [5120, 0, 4680],
  8: [6340, 4800, 3020],
  10: [1850, 4800, 4750],
  12: [4800, 4920, 4810],
  15: [3100, 3420, 0],
  18: [4800, 6450, 3210],
  20: [4950, 4800, 1620],
  21: [3310, 4800, 5140],
  22: [1740, 4800, 3280],
};

// ==========================================
// 2. 앱 전역 상태 변수
// ==========================================
let shared = null;
// 프로필 · 응원 메시지는 자주 바뀌는 메인 공유 데이터와 따로 저장
// (메인 데이터는 접속한 사람들이 1초마다 고쳐 써서, 한 번만 쓰는 값이 덮여 사라짐)
let profilesStore = null; // { "id": { nickname, photo } }
let cheersStore = null; // { "받는사람 id": { "세션": [ ... ] } }
let my = null;
let guests = [];

let myId = 0;
let partnerId = null;
let demoFriendId = null;
let partnerWasPresent = false;

let checkTrigSeen = new Map(); // 친구별로 마지막으로 본 불시검문 신호
let lastMsgId = 0;
let lastPinId = 0;

let pendingAccountId = null;
let calYear = new Date().getFullYear();
let calMonth = new Date().getMonth();

let state = "ACCOUNT_SELECT";
let totalSessions = 3;
let currentSession = 1;
let timeSpeed = 1;

const WORK_SEC = 25 * 60;
const LAST_WORK_SEC = 30 * 60;
const BREAK_SEC = 5 * 60;
const FREE_BREAK_SEC = 30 * 60;

let activeWorkSec = WORK_SEC;
let timeLeft = WORK_SEC;
let lastWallTime = Date.now();
let totalWorkSec = 0;
let sessionEvents = [];

let isPaused = false;
let pauseSec = 0;
let freeBreakLeft = FREE_BREAK_SEC;
let pauseCount = 0;
let pauseLogs = [];

let checkPoints = [];
let checksDone = 0;
let missCount = 0;

let drawnPoints = [];
let isDrawing = false;

// 2단계 관문 상태
let isRetryGate = false;
let gatePhase = "ROUTINE"; // 'ROUTINE' (1단계) -> 'BRAIN_GYM' (2단계)
let gatePassed = false;

let stretchState = { leftDone: false, rightDone: false, holdFrames: 0 };
let shortcutDone = false;
let quizWords = [];

let lobbyChoice = "STOP";
let lobbyPos = { x: 25, y: 48 };
let lobbyLock = false;
let cursorPos = { x: 50, y: 50 };
let pinPos = { x: 50, y: 50 };

// ==========================================
// 3. p5.party 비동기 연결 (Loading... 멈춤 방지 + 실시간 동기화 유지)
// ==========================================
function connectPartyAsync() {
  if (typeof partyConnect !== "function") return;

  try {
    partyConnect(
      "wss://demoserver.p5party.org",
      "fromo_shared_study_room",
      // 테스트용: 주소 뒤에 ?room=이름 을 붙이면 다른 방 (친구들 실제 방에 영향 없음)
      new URLSearchParams(location.search).get("room") || "main",
      () => {
        const badge = document.getElementById("party-conn-badge");
        if (badge) {
          badge.innerText = "🟢 연결됨";
          badge.style.color = "#10B981";
        }
      },
    );

    // 주의: p5.party 는 기본값을 넘기면, 방에 처음 들어온 사람(호스트)이 접속할 때마다
    // 공유 데이터를 기본값으로 "덮어씀" → 프로필 사진·캘린더·응원 메시지가 날아감.
    // 그래서 기본값 없이 불러온 뒤, 비어 있는 항목만 채움.
    const SHARED_DEFAULTS = {
      shadows: structuredClone(DEFAULT_SHADOWS),
      calendar: structuredClone(DEFAULT_CALENDAR),
      calColors: Object.fromEntries(MEMBERS.map((m) => [m.id, m.cal])),
      lastSeen: structuredClone(DEFAULT_LAST_SEEN),
      vocab: structuredClone(DEFAULT_VOCAB),
      liveCheckTrigger: 0,
      liveBreakMessage: null,
      liveSharedSessions: 3,
      liveSetupPin: null,
    };
    shared = partyLoadShared("shared", undefined, (loaded) => {
      Object.entries(SHARED_DEFAULTS).forEach(([key, value]) => {
        if (loaded[key] !== undefined) return;
        // 서버가 초기화돼 기본 단어로 다시 채울 때, 이 기기에서 지운 걸로 기억하는 기본 단어는 빼고 채움
        if (key === "vocab") {
          const del = new Set(readVocabBackup().deleted.map(vocabKey));
          value = value.filter((v) => !del.has(vocabKey(v.word)));
        }
        loaded[key] = value;
      });
      refreshProfiles(true);
      refreshCalendarColors(true);
      restoreVocabFromBackup();
      syncCalendarBackup();
    });

    profilesStore = partyLoadShared("fromo_profiles", undefined, () => {
      profilesLoaded = true;
      restoreProfilesFromBackup();
      refreshProfiles(true);
    });
    cheersStore = partyLoadShared("fromo_cheers");

    my = partyLoadMyShared({
      memberId: null,
      activeState: "ACCOUNT_SELECT",
      isLiveStudying: false,
      progressPct: 0,
      isPaused: false,
      lastCheckPassed: null,
      inLiveLobby: false,
      lobbyChoice: "STOP",
      lobbyX: 25,
      lobbyY: 48,
      cursorX: 50,
      cursorY: 50,
      brainGymPassed: false,
    });

    guests = partyLoadGuestShareds();
  } catch (e) {
    const badge = document.getElementById("party-conn-badge");
    if (badge) badge.innerText = "⚪ 오프라인 모드";
  }
}

// ==========================================
// 4. 초기 렌더링 & 웹캠/ML5 설정
// ==========================================
let video = null;
let bodyPose = null;
let handPose = null;
let poses = [];
let hands = [];
let camMode = "OFF";
let camTimer = null;
let faceDetected = false;
let facePresentFrames = 0;

function setup() {
  const cnv = createCanvas(320, 240);
  cnv.parent("p5-holder");
  noLoop();

  connectPartyAsync();

  renderMemberCards();
  renderTabBars();
  resetAccountPick();
  renderClocks();
  renderCalendar();
  renderSessions();
  updateEndTime();
  initDrawPad();
  initLobbyDrag();
  initCamDrag();
  initCursorTrack();
  initShortcutKey();
  initDemoUiToggle();

  startBgWorker(() => {
    renderClocks();
    saveHeartbeat();
    syncRoomState();
    tickTimers();
    if (state === "SETUP") updateEndTime();
    refreshCalendarColors(false);
    refreshProfiles(false);
    // 검문·관문이 아닐 때 카메라가 남아 있으면 끔
    if (camMode === "OFF" && video) stopCam();
  });

  if (typeof ml5 !== "undefined") {
    if (ml5.bodyPose) bodyPose = ml5.bodyPose("MoveNet", () => {});
    if (ml5.handPose) handPose = ml5.handPose({ maxHands: 2 }, () => {});
  }
}

function renderMemberCards() {
  const grid = document.getElementById("account-cards-grid");
  const row = document.getElementById("start-profile-row");
  const legend = document.getElementById("calendar-legend");

  if (grid) {
    grid.innerHTML = MEMBERS.map(
      (m) => `
      <button type="button" class="account-card" id="account-card-${m.id}" onclick="pickAccount(${m.id})">
        <span class="account-avatar" style="${avatarStyle(m)}"></span>
        <span class="account-name">${m.name}</span>
      </button>
    `,
    ).join("");
  }

  if (row) {
    row.innerHTML = MEMBERS.map(
      (m) => `
      <div class="profile-card" onclick="clickProfile(${m.id})">
        <div class="avatar-circle" style="${avatarStyle(m)}">
          <span class="online-dot" id="online-dot-${m.id}"></span>
        </div>
        <div class="profile-name">${m.name}</div>
        <div class="last-seen-text" id="last-seen-${m.id}">${fmtLastSeenRelative(DEFAULT_LAST_SEEN[m.id])}</div>
      </div>
    `,
    ).join("");
  }

  if (legend) renderCalendarLegend();
}

// ==========================================
// 캘린더 색상 (계정별, 공유 상태로 동시 접속자와 연동)
// ==========================================
function getCalColor(id) {
  return shared?.calColors?.[id] || MEMBERS[id].cal;
}

function setMyCalColor(hex) {
  if (shared) {
    if (!shared.calColors || typeof shared.calColors !== "object")
      shared.calColors = Object.fromEntries(MEMBERS.map((m) => [m.id, m.cal]));
    shared.calColors[myId] = hex;
  } else {
    MEMBERS[myId].cal = hex;
  }
  refreshCalendarColors();
}

let lastCalColorsKey = "";
function calColorsKey() {
  return MEMBERS.map((m) => getCalColor(m.id)).join(",") + "|" + myId;
}

// 상대방이 색을 바꾸면 tick 에서 감지해 다시 그림
function refreshCalendarColors(force = true) {
  const key = calColorsKey();
  if (!force && key === lastCalColorsKey) return;
  lastCalColorsKey = key;
  renderCalendarLegend();
  renderCalendar();
}

// 내 색상으로 고를 수 있는 18가지 (6 x 3)
const CAL_PALETTE = [
  "#FF4D4D",
  "#FF7A45",
  "#FFA62B",
  "#F5C518",
  "#B5D334",
  "#5DDA27",
  "#00A826",
  "#1FB89A",
  "#22B8CF",
  "#3A8DFF",
  "#4E57FF",
  "#3238B6",
  "#6C4CF5",
  "#9B5DE5",
  "#C86DD7",
  "#FF6FA8",
  "#A0785A",
  "#6B6B6B",
];
let calPaletteOpen = false;

function toggleCalPalette(e) {
  e?.stopPropagation();
  calPaletteOpen = !calPaletteOpen;
  renderCalendarLegend();
}

function pickCalColor(hex, e) {
  e?.stopPropagation();
  calPaletteOpen = false;
  setMyCalColor(hex);
}

document.addEventListener("click", (e) => {
  if (!calPaletteOpen) return;
  if (e.target.closest?.(".cal-palette, .legend-item.is-me")) return;
  calPaletteOpen = false;
  renderCalendarLegend();
});

function renderCalendarLegend() {
  const legend = document.getElementById("calendar-legend");
  if (!legend) return;
  const myColor = String(getCalColor(myId)).toUpperCase();
  const items = MEMBERS.map((m) => {
    const color = getCalColor(m.id);
    if (m.id !== myId)
      return `<span class="legend-item"><i class="legend-dot" style="background:${color};"></i>${m.name}</span>`;
    return `<button type="button" class="legend-item is-me" aria-label="내 캘린더 색상 바꾸기" aria-expanded="${calPaletteOpen}" onclick="toggleCalPalette(event)"><i class="legend-dot" style="background:${color};"></i>${m.name}</button>`;
  }).join("");
  const palette = calPaletteOpen
    ? `<div class="cal-palette" role="listbox" aria-label="캘린더 색상">${CAL_PALETTE.map(
        (c) =>
          `<button type="button" class="cal-palette-swatch ${c === myColor ? "is-selected" : ""}" style="background:${c};" aria-label="${c}" onclick="pickCalColor('${c}', event)"></button>`,
      ).join("")}</div>`
    : "";
  legend.innerHTML = items + palette;
}

// 하단 탭바 (홈 / 공부 / 캘린더 / 계정)
// 원본 아이콘을 쓰려면 아래에 이미지 경로를 넣으세요. 비워두면 기본 SVG 아이콘이 나와요.
const TAB_ICON_SRC = {
  home: "assets/icons/home.png",
  study: "assets/icons/study.png",
  calendar: "assets/icons/calendar.png",
  account: "assets/icons/account.png",
};

const TAB_ITEMS = [
  {
    key: "home",
    label: "홈",
    action: "goHome()",
    icon: `<svg viewBox="0 0 48 48"><path d="M24 7 6 22v18a3 3 0 0 0 3 3h30a3 3 0 0 0 3-3V22z" fill="#ccc8ff"/><path d="M24 4 2.5 22.5c-1.2 1 0 3 1.6 2L24 10.5l19.9 14c1.6 1 2.8-1 1.6-2z" fill="#6f63f0"/><rect x="20.5" y="28" width="7.5" height="15" rx="3" fill="#ff9aa2"/></svg>`,
  },
  {
    key: "study",
    label: "공부",
    action: "startStudy()",
    icon: `<svg viewBox="0 0 48 48"><path d="M24 14c-4-3-10-4-16-3v27c6-1 12 0 16 3 4-3 10-4 16-3V11c-6-1-12 0-16 3z" fill="#d8d4ff" stroke="#7b6ff2" stroke-width="3" stroke-linejoin="round"/><path d="M24 14v27" stroke="#7b6ff2" stroke-width="3"/><path d="M33 4l2 5M41 9l-4 3" stroke="#ff9aa2" stroke-width="3" stroke-linecap="round"/></svg>`,
  },
  {
    key: "calendar",
    label: "캘린더",
    action: "openCalendar()",
    icon: `<svg viewBox="0 0 48 48"><rect x="6" y="9" width="36" height="34" rx="7" fill="#e9e7ff"/><path d="M6 16a7 7 0 0 1 7-7h22a7 7 0 0 1 7 7v3H6z" fill="#7b6ff2"/><rect x="14" y="4" width="4" height="9" rx="2" fill="#ff7b86"/><rect x="30" y="4" width="4" height="9" rx="2" fill="#ff7b86"/><g fill="#9a92f5"><rect x="12" y="25" width="7" height="6" rx="2"/><rect x="21" y="25" width="7" height="6" rx="2"/><rect x="30" y="25" width="7" height="6" rx="2"/><rect x="12" y="34" width="7" height="6" rx="2"/><rect x="21" y="34" width="7" height="6" rx="2"/></g><rect x="30" y="34" width="7" height="6" rx="2" fill="#ff7b86"/></svg>`,
  },
  {
    key: "account",
    label: "계정",
    action: "openProfile()",
    icon: `<svg viewBox="0 0 48 48"><circle cx="24" cy="15" r="9" fill="#b2abff"/><path d="M7 41c0-9 7-15 17-15s17 6 17 15c0 2-1 3-3 3H10c-2 0-3-1-3-3z" fill="#9b93ff"/></svg>`,
  },
];

// ==========================================
// 집중 세션 (타이머 설정의 토글): 쉬는 시간 뒤 관문(루틴 · 두뇌체조) 건너뛰기
// ==========================================
let focusSession = false;

function setFocusSession(on) {
  focusSession = Boolean(on);
  bumpSetupRev();
}

// 라이브 타이머 설정: 마지막으로 바꾼 사람의 세션 수 · 집중 세션을 서로 따라감
// 기기마다 시계가 조금씩 달라서 '시각' 대신 '변경 번호'를 씀 (바꿀 때마다 친구 번호보다 1 크게)
let setupRev = 0;

function partnerGuest() {
  return guestOf(partnerId);
}

// 같은 사람이 두 번 접속해 있을 수 있음 (폰에서 앱이 새로 열려도 예전 연결이 서버에 잠시 남음,
// 다른 기기에 같은 계정 탭이 켜져 있음 등). 그럴 땐 '지금 살아 있는' 접속 하나만 그 사람으로 봄.
// (예전 연결을 먼저 집으면 다시 들어온 친구가 안 보이거나 일시정지가 안 전해짐)
function guestScore(g) {
  return (
    (isGuestAlive(g) ? 4 : 0) +
    (IN_SET_STATES.includes(g.activeState) ? 2 : 0) +
    ((g.setRev || 0) === setRev ? 1 : 0)
  );
}
function betterGuest(a, b) {
  // 신호 번호는 '지금 시각(초)'을 따라 올라가므로, 번호가 확실히 더 큰 쪽이 더 최근에 살아 있는 접속
  if (
    typeof a.beat === "number" &&
    typeof b.beat === "number" &&
    Math.abs(a.beat - b.beat) > 6
  )
    return b.beat > a.beat ? b : a;
  const d = guestScore(b) - guestScore(a);
  if (d !== 0) return d > 0 ? b : a;
  return (b.beat || 0) > (a.beat || 0) ? b : a;
}
function roomGuests() {
  if (!Array.isArray(guests)) return [];
  const best = new Map();
  guests.forEach((g) => {
    if (!g || typeof g.memberId !== "number") return;
    const prev = best.get(g.memberId);
    best.set(g.memberId, prev ? betterGuest(prev, g) : g);
  });
  return [...best.values()];
}
function guestOf(id) {
  if (id === null || id === undefined || !Array.isArray(guests)) return null;
  let found = null;
  guests.forEach((g) => {
    if (g && g.memberId === id) found = found ? betterGuest(found, g) : g;
  });
  return found;
}

// 타이머 설정 화면에 같이 있는 친구들 (짝으로 이어진 사람 모두, 2명이든 3명이든)
let setupGroupIds = new Set();
function getSetupGroupIds() {
  const list = roomGuests().filter(
    (g) =>
      typeof g.memberId === "number" &&
      g.memberId !== myId &&
      g.activeState === "SETUP" &&
      isGuestAlive(g),
  );
  const group = new Set([myId]);
  const partners = new Map([[myId, partnerId]]);
  list.forEach((g) => partners.set(g.memberId, g.livePartnerId ?? null));
  let grew = true;
  while (grew) {
    grew = false;
    list.forEach((g) => {
      if (group.has(g.memberId)) return;
      const linked =
        group.has(g.livePartnerId) ||
        [...group].some((id) => partners.get(id) === g.memberId);
      if (linked) {
        group.add(g.memberId);
        grew = true;
      }
    });
  }
  group.delete(myId);
  return [...group];
}

function bumpSetupRev() {
  const ids = new Set([partnerId, ...setupGroupIds]);
  const top = roomGuests()
    .filter((g) => ids.has(g.memberId))
    .reduce((m, g) => Math.max(m, g.setupRev || 0), 0);
  setupRev = Math.max(setupRev, top) + 1;
}

function syncSetupFromPartner(g) {
  if (!g || typeof g.setupRev !== "number") return;
  // 친구 번호가 더 크면 친구 설정을 따름 (같은 번호로 동시에 바꾼 경우는 계정 번호가 작은 쪽 기준)
  const newer =
    g.setupRev > setupRev ||
    (g.setupRev === setupRev &&
      g.memberId < myId &&
      (g.setupSessions !== totalSessions || g.setupFocus !== focusSession));
  if (!newer) return;
  setupRev = g.setupRev;
  let changed = false;
  if (
    typeof g.setupSessions === "number" &&
    g.setupSessions !== totalSessions
  ) {
    totalSessions = g.setupSessions;
    changed = true;
  }
  if (typeof g.setupFocus === "boolean" && g.setupFocus !== focusSession) {
    focusSession = g.setupFocus;
    const t = document.getElementById("focus-session-toggle");
    if (t) t.checked = focusSession;
  }
  if (changed) {
    renderSessions();
    updateEndTime();
  }
}

function skipGateForFocus() {
  stopCam();
  // 라이브 중이면 친구가 나를 기다리지 않도록 통과한 것으로 알림
  if (my) my.brainGymPassed = true;
  gatePassed = true;
  resumeNextSession();
}

// ==========================================
// 프로필: 사진 + 닉네임 (공유 상태로 친구들에게도 보임)
// shared.profiles["id"] = { nickname, photo }
// ==========================================
MEMBERS.forEach((m) => (m.baseName = m.name));

// 닉네임 · 프로필 사진도 이 기기에 백업 (p5.party 데모 서버가 초기화돼도 다시 채움)
// - 서버가 초기화되면 그 사람 항목이 통째로 사라짐 → 그때만 백업으로 채움
// - 직접 '기본 이미지로 바꾸기'를 하거나 닉네임을 지우면 항목은 남고 값만 비므로 되살리지 않음
const PROFILE_BACKUP_KEY = "fromo_profile_backup_v1";
let profilesLoaded = false; // 서버에서 프로필을 다 받아온 뒤에만 백업 · 복원
function backupProfiles() {
  if (!profilesStore || !profilesLoaded) return;
  try {
    const out = {};
    MEMBERS.forEach((m) => {
      const p = profilesStore[String(m.id)];
      if (p) out[m.id] = { nickname: p.nickname || "", photo: p.photo || "" };
    });
    if (Object.keys(out).length)
      localStorage.setItem(PROFILE_BACKUP_KEY, JSON.stringify(out));
  } catch (e) {}
}
function restoreProfilesFromBackup() {
  if (!profilesStore || !profilesLoaded) return;
  let b = {};
  try {
    b = JSON.parse(localStorage.getItem(PROFILE_BACKUP_KEY)) || {};
  } catch (e) {}
  let changed = false;
  MEMBERS.forEach((m) => {
    const k = String(m.id);
    const saved = b[k];
    if (profilesStore[k] || !saved || (!saved.nickname && !saved.photo)) return;
    profilesStore[k] = {
      nickname: saved.nickname || "",
      photo: saved.photo || "",
    };
    changed = true;
  });
  if (changed) refreshProfiles(true);
  backupProfiles();
}
setInterval(() => {
  restoreProfilesFromBackup();
}, 5000);

function getProfile(id) {
  return profilesStore?.[String(id)] || {};
}

function avatarStyle(m) {
  const photo = getProfile(m.id).photo;
  return photo
    ? `background:${m.color} url('${photo}') center / cover no-repeat;`
    : `background:${m.color};`;
}

let lastProfilesKey = "";
function refreshProfiles(force = true) {
  const key =
    JSON.stringify(
      MEMBERS.map((m) => [
        getProfile(m.id).nickname || "",
        (getProfile(m.id).photo || "").length,
      ]),
    ) + myId;
  if (!force && key === lastProfilesKey) return;
  lastProfilesKey = key;
  MEMBERS.forEach((m) => {
    m.name = getProfile(m.id).nickname || m.baseName;
  });
  renderMemberCards();
  const me = MEMBERS[myId];
  const label = document.getElementById("current-user-label");
  if (label && me) label.innerText = me.name;
  const sw = document.getElementById("current-user-swatch");
  if (sw && me) sw.style.cssText = avatarStyle(me);
  if (state === "PROFILE") renderProfile();
  if (state === "LIVE_LOBBY" && partnerId !== null) renderLobbyTokens();
  if (state === "CALENDAR") renderCalendar();
}

function openProfile() {
  stopCam();
  partnerId = null;
  state = "PROFILE";
  renderProfile();
  switchScreen("screen-profile");
}

function renderProfile() {
  const me = MEMBERS[myId];
  if (!me) return;
  const photoEl = document.getElementById("profile-photo");
  if (photoEl) photoEl.style.cssText = avatarStyle(me);
  const reset = document.getElementById("profile-photo-reset");
  if (reset) reset.hidden = !getProfile(myId).photo;
  const inp = document.getElementById("profile-name-input");
  if (inp && document.activeElement !== inp) inp.value = me.name;
  onProfileNameInput();
}

function ensureMyProfile() {
  if (!profilesStore) return null;
  const k = String(myId);
  if (!profilesStore[k]) profilesStore[k] = {};
  return profilesStore[k];
}

// 닉네임 칸을 누르면 비워서 안내 문구(회색)가 보이게, 아무것도 안 쓰고 나가면 원래 이름으로
function onProfileNameFocus() {
  const inp = document.getElementById("profile-name-input");
  if (inp.value === MEMBERS[myId].name) inp.value = "";
  onProfileNameInput();
}

function onProfileNameBlur() {
  const inp = document.getElementById("profile-name-input");
  if (!inp.value.trim()) inp.value = MEMBERS[myId].name;
  onProfileNameInput();
}

function onProfileNameInput() {
  const inp = document.getElementById("profile-name-input");
  const btn = document.getElementById("profile-name-save");
  if (!inp || !btn) return;
  const v = inp.value.trim();
  btn.disabled = !v || v === MEMBERS[myId].name;
}

function saveProfileName() {
  const inp = document.getElementById("profile-name-input");
  const v = inp.value.trim().slice(0, 8);
  if (!v) return;
  const p = ensureMyProfile();
  if (p) p.nickname = v === MEMBERS[myId].baseName ? "" : v;
  else MEMBERS[myId].name = v;
  inp.blur();
  refreshProfiles(true);
  const btn = document.getElementById("profile-name-save");
  if (btn) {
    btn.innerText = "저장됨";
    setTimeout(() => (btn.innerText = "저장"), 1400);
  }
}

// 사진은 가운데를 정사각형으로 잘라 192px JPEG 로 줄여서 저장 (공유 데이터 용량을 작게)
function onProfilePhotoPicked(input) {
  const file = input.files?.[0];
  input.value = "";
  if (!file || !file.type.startsWith("image/")) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const S = 192;
      const side = Math.min(img.width, img.height);
      const cnv = document.createElement("canvas");
      cnv.width = S;
      cnv.height = S;
      cnv
        .getContext("2d")
        .drawImage(
          img,
          (img.width - side) / 2,
          (img.height - side) / 2,
          side,
          side,
          0,
          0,
          S,
          S,
        );
      const data = cnv.toDataURL("image/jpeg", 0.82);
      const p = ensureMyProfile();
      if (p) p.photo = data;
      refreshProfiles(true);
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function resetProfilePhoto() {
  const p = ensureMyProfile();
  if (p) p.photo = "";
  refreshProfiles(true);
}

function renderTabBars() {
  document.querySelectorAll(".tab-bar").forEach((bar) => {
    const active = bar.dataset.active;
    bar.innerHTML = TAB_ITEMS.map(
      (t) =>
        `<button type="button" class="tab-btn tab-${t.key} ${t.key === active ? "active" : ""}" aria-label="${t.label}" onclick="${t.action}">${TAB_ICON_SRC[t.key] ? `<img src="${TAB_ICON_SRC[t.key]}" alt="">` : t.icon}</button>`,
    ).join("");
  });
}

function draw() {
  if (camMode !== "OFF" && video) renderCamFrame();
}

// 촬영용: 카메라 영상은 보여 주지 않고 얼굴 · 손 인식 점만 표시 (데모 바 '화면 가림'으로 켜고 끔)
let camPrivacy = false;

function toggleCamPrivacy() {
  camPrivacy = !camPrivacy;
  const btn = document.getElementById("btn-cam-privacy");
  if (btn) {
    btn.classList.toggle("active", camPrivacy);
    btn.innerText = camPrivacy ? "화면 가림" : "화면 보임";
  }
}

// 인식용 캔버스: 카메라 영상을 화면 캔버스와 같은 크기로 그려서 인식 모델에 넘김
// - 아이폰은 실제 영상 해상도(예: 720×1280)로 인식 좌표가 나와서 점이 화면 밖에 찍히고,
//   영상 요소를 바로 넘기면 인식이 안 되는 경우가 있음 → 캔버스로 넘기면 크기·좌표가 항상 맞음
const detectCanvas = document.createElement("canvas");
const detectCtx = detectCanvas.getContext("2d", { willReadFrequently: true });

function updateDetectCanvas() {
  const el = video?.elt;
  if (!el || el.readyState < 2) return false;
  if (detectCanvas.width !== width || detectCanvas.height !== height) {
    detectCanvas.width = width;
    detectCanvas.height = height;
  }
  detectCtx.drawImage(el, 0, 0, width, height);
  return true;
}

function renderCamFrame() {
  updateDetectCanvas();
  background(camPrivacy ? 28 : 0);
  if (!camPrivacy) {
    push();
    translate(width, 0);
    scale(-1, 1);
    image(video, 0, 0, width, height);
    pop();
  }

  if (camMode === "FINGER_COUNT") {
    if (hands.length > 0) {
      drawKeypoints(hands.flatMap((h) => h.keypoints));
      checkFingerCount(hands);
    }
  } else if (poses.length > 0) {
    drawKeypoints(poses[0].keypoints.filter((k) => k.confidence > 0.3));
    checkBodyPose(poses[0]);
  }
}

function drawKeypoints(kps) {
  fill(16, 185, 129);
  noStroke();
  // 화면을 가렸을 때는 점을 조금 더 크게
  const d = camPrivacy ? 8 : 6;
  for (const kp of kps) circle(width - kp.x, kp.y, d);
}

function startCam(mode, promptText) {
  camMode = mode;
  camStartedAt = Date.now();
  lastVisionAt = 0;
  camReadyFired = false;
  camReadyHandler = null;
  document.getElementById("cam-prompt").innerText = promptText;
  document.getElementById("webcam-box").classList.add("visible");

  const badge = document.getElementById("cam-status");
  badge.style.display = "flex";
  badge.classList.add("on");
  badge.innerHTML = '<div class="dot"></div> 웹캠 ON';

  // 두뇌체조 때는 카메라를 화면 가운데에 크게
  const camBox = document.getElementById("webcam-box");
  camBox.classList.toggle("is-center", mode === "FINGER_COUNT");
  requestAnimationFrame(() => applyCamPos(camBox));
  // 카메라 화면은 공유하지 않음 (개인정보): 내 카메라 칸만 보여 줌

  const attachDetectors = () => {
    if (!video || !video.elt) return;
    const isHand = mode === "FINGER_COUNT";
    if (isHand && !handPose && typeof ml5 !== "undefined" && ml5.handPose)
      handPose = ml5.handPose({ maxHands: 2 }, () => {});
    if (!isHand && !bodyPose && typeof ml5 !== "undefined" && ml5.bodyPose)
      bodyPose = ml5.bodyPose("MoveNet", () => {});
    updateDetectCanvas();
    loop();
    runVision(isHand ? handPose : bodyPose, isHand);
  };

  if (!video) {
    // 휴대폰 브라우저는 HTTPS(또는 localhost)에서만 카메라를 열어줌
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      showCamError(
        "카메라를 쓰려면 https:// 주소로 접속해야 해요. (http:// 나 IP 주소로 열면 휴대폰에서 카메라가 막혀요)",
      );
      return;
    }
    const cap = createCapture(
      {
        video: {
          facingMode: "user",
          width: { ideal: 320 },
          height: { ideal: 240 },
        },
        audio: false,
      },
      (stream) => {
        // 카메라가 켜지기 전에 이미 꺼진(검문이 끝난) 경우: 늦게 들어온 카메라를 바로 끔
        if (video !== cap) {
          (stream || cap.elt.srcObject)?.getTracks?.().forEach((t) => t.stop());
          cap.remove();
          return;
        }
        cap.elt.play().catch(() => {});
      },
    );
    video = cap;
    // iOS Safari: 인라인 재생 + 음소거가 있어야 자동 재생되고 프레임이 들어옴
    video.elt.setAttribute("playsinline", "");
    video.elt.setAttribute("autoplay", "");
    video.elt.muted = true;
    video.size(320, 240);
    // 원본 영상은 캔버스 뒤(카메라 칸 안)에 투명하게 둠
    // - display:none 이면 iOS 가 프레임을 멈추고
    // - 화면 밖에 두면 Android Chrome 이 "안 보이는 음소거 영상"으로 보고 일시정지해서 인식이 멈춤
    video.parent("p5-holder");
    video.addClass("cam-source-video");
    video.elt.onloadeddata = () => {
      if (video !== cap) return;
      fitCamToVideo();
      video.elt.play().catch(() => {});
      attachDetectors();
    };
  } else {
    video.elt.play();
    attachDetectors();
  }
}

// 인식 반복: ml5 의 detectStart 대신 직접 돌림
// - ml5 는 모델이 다 받아지기 전에 시작하면 오류로 멈춘 뒤 '실행 중' 표시가 남아서,
//   그 뒤로는 다시 시작해도 인식이 영영 안 됨 (휴대폰에서 두뇌체조 손 인식이 안 되던 원인)
// - 여기서는 모델 준비를 기다리고, 오류가 나도 다음 프레임에 다시 시도함
let visionRun = 0;
let visionModel = null;
let visionIsHand = false;
let lastVisionAt = 0; // 마지막으로 인식 결과가 나온 시각
let camStartedAt = 0;
let lastVisionKickAt = 0;
function runVision(model, isHand) {
  const run = ++visionRun;
  visionModel = model;
  visionIsHand = isHand;
  if (!model) return;
  const step = async () => {
    if (run !== visionRun || camMode === "OFF") return;
    try {
      await model.ready;
      if (run !== visionRun || camMode === "OFF") return;
      if (updateDetectCanvas()) {
        const res = (await model.detect(detectCanvas)) || [];
        if (run !== visionRun || camMode === "OFF") return;
        if (isHand) hands = res;
        else poses = res;
        lastVisionAt = Date.now();
        notifyCamReady();
        // 화면이 가려져 그리기가 멈춘 동안에도 판정은 계속
        if (document.hidden) renderCamFrame();
      }
    } catch (e) {}
    setTimeout(step, document.hidden ? 180 : 30);
  };
  step();
}

// 인식 감시: 휴대폰에서 영상이 멈추거나 인식 호출이 끝나지 않으면(앱 전환 · 메모리 부족 등)
// 카메라가 켜진 채 아무 판정도 안 하고 멈춤 → 4초 넘게 결과가 없으면 영상을 다시 틀고 인식을 새로 시작
// 그래도 불시검문에서 30초 넘게 결과가 하나도 없으면(카메라 · 모델 문제) 벌점 없이 검문을 끝내고 카메라를 끔
setInterval(() => {
  if (camMode === "OFF" || !video) return;
  const now = Date.now();
  const since = Math.max(lastVisionAt, camStartedAt);
  if (camMode === "RANDOM_CHECK" && now - since > 30000) {
    stopCam();
    lastCheckEndLeft = timeLeft;
    showToast("카메라 인식이 안 돼서 이번 검문은 넘어갈게요");
    return;
  }
  if (now - since > 4000 && now - lastVisionKickAt > 4000 && (visionModel || bodyPose || handPose)) {
    lastVisionKickAt = now;
    video.elt?.play?.().catch(() => {});
    const isHand = camMode === "FINGER_COUNT";
    runVision(isHand ? handPose : bodyPose, isHand);
  }
}, 1000);

// 휴대폰 전면 카메라는 세로 영상이 들어와서, 가로 4:3 캔버스에 그리면 세로로 늘어나 보임
// → 실제 영상 비율에 맞춰 캔버스·인식 크기·화면 타일 크기를 다시 잡음 (긴 변 320px)
function fitCamToVideo() {
  const vw = video?.elt?.videoWidth;
  const vh = video?.elt?.videoHeight;
  if (!vw || !vh) return;
  const LONG = 320;
  const w = vw >= vh ? LONG : Math.round((LONG * vw) / vh);
  const h = vw >= vh ? Math.round((LONG * vh) / vw) : LONG;
  resizeCanvas(w, h);
  video.size(w, h);
  const box = document.getElementById("webcam-box");
  if (box) {
    box.style.setProperty("--cam-w", `${Math.round(w * 0.75)}px`);
    box.style.setProperty("--cam-h", `${Math.round(h * 0.75)}px`);
  }
}

// 카메라 + 인식 모델이 실제로 결과를 내기 시작한 시점 알림 (startCam 마다 한 번)
let camReadyHandler = null;
let camReadyFired = false;

function onCamReady(fn) {
  if (camReadyFired) fn();
  else camReadyHandler = fn;
}

function notifyCamReady() {
  if (camReadyFired) return;
  camReadyFired = true;
  const fn = camReadyHandler;
  camReadyHandler = null;
  if (fn) fn();
}

function showCamError(msg) {
  const prompt = document.getElementById("cam-prompt");
  if (prompt) prompt.innerText = msg;
  const badge = document.getElementById("cam-status");
  if (badge) {
    badge.classList.remove("on");
    badge.innerHTML = '<div class="dot"></div> 카메라 사용 불가';
  }
}

function stopCam() {
  // 진행 중이던 불시검문 타이머도 같이 정리 (안 그러면 나중 화면에서 카메라를 꺼 버림)
  clearTimeout(camTimer);
  camReadyHandler = null;
  camMode = "OFF";
  noLoop();
  visionRun++; // 인식 반복 멈춤
  // 카메라가 아직 켜지는 중이어도 영상 요소를 지움 (켜지면 위의 콜백에서 바로 끔)
  if (video) {
    video.elt?.srcObject?.getTracks?.().forEach((t) => t.stop());
    video.remove();
    video = null;
  }
  poses = [];
  hands = [];
  document.getElementById("webcam-box").classList.remove("visible", "passed");
  const badge = document.getElementById("cam-status");
  badge.classList.remove("on");
  badge.innerHTML = '<div class="dot"></div> 웹캠 OFF';
}

// ==========================================
// 5. 포즈 & 손동작 인식 판정
// ==========================================
function checkBodyPose(pose) {
  const nose = pose.keypoints.find((k) => k.name === "nose");
  const lSh = pose.keypoints.find((k) => k.name === "left_shoulder");
  const rSh = pose.keypoints.find((k) => k.name === "right_shoulder");

  if (camMode === "RANDOM_CHECK") {
    // 코와 눈이 함께, 몇 프레임 연속으로 잡혀야 '자리에 있음'으로 봄 (배경을 사람으로 잘못 보는 것 방지)
    const eyeL = pose.keypoints.find((k) => k.name === "left_eye");
    const eyeR = pose.keypoints.find((k) => k.name === "right_eye");
    const seen =
      nose?.confidence > 0.5 &&
      (eyeL?.confidence > 0.5 || eyeR?.confidence > 0.5);
    facePresentFrames = seen ? facePresentFrames + 1 : 0;
    if (facePresentFrames < 4) return;
  }

  if (camMode === "RANDOM_CHECK") {
    if (!faceDetected) {
      faceDetected = true;
      document.getElementById("cam-prompt").innerText = "착석 확인 완료";
      document.getElementById("webcam-box")?.classList.add("passed");
      // 확인 문구를 잠깐 보여 준 뒤 검문 종료
      clearTimeout(camTimer);
      camTimer = setTimeout(finishCheck, 900);
    }
    return;
  }

  if (camMode === "STRETCH" && nose && nose.confidence > 0.3) {
    // 어깨가 둘 다 보이면 어깨 기준으로, 안 보이면(폰을 가까이 들어 어깨가 화면 밖) 얼굴만으로 판정
    const shouldersOk = lSh?.confidence > 0.25 && rSh?.confidence > 0.25;
    // ② 고개를 어깨 쪽으로 기울이기: 두 눈(없으면 두 귀)을 이은 선의 기울기(도)
    const roll = getHeadRollDeg(pose);
    let tilt = 0;
    let lift = null;
    if (shouldersOk) {
      const midX = (lSh.x + rSh.x) / 2;
      const midY = (lSh.y + rSh.y) / 2;
      const shW = Math.max(40, Math.abs(lSh.x - rSh.x));
      // ① 고개를 옆으로 돌리기/밀기: 코가 어깨 가운데에서 얼마나 벗어났는지 (어깨너비 기준)
      tilt = (midX - nose.x) / shW;
      // ③ 목을 세운 정도: 코가 어깨선보다 얼마나 위에 있는지 (어깨너비 기준)
      lift = (midY - nose.y) / shW;
    } else if (roll === null) {
      document.getElementById("stretch-progress-text").innerText =
        "얼굴이 잘 보이게 카메라를 정면으로 봐 주세요";
      return;
    }
    // 얼굴만으로 정면인지: 코가 두 눈 가운데쯤에 있으면 정면
    const eyeL = pose.keypoints.find((k) => k.name === "left_eye");
    const eyeR = pose.keypoints.find((k) => k.name === "right_eye");
    const eyeW = eyeL && eyeR ? Math.abs(eyeL.x - eyeR.x) : 0;
    const faceFront =
      eyeW > 4 && Math.abs(nose.x - (eyeL.x + eyeR.x) / 2) < eyeW * 0.35;
    const uprightOk = shouldersOk
      ? Math.abs(tilt) < 0.18 &&
        (roll === null || Math.abs(roll) < 10) &&
        lift >= 0.42
      : faceFront && Math.abs(roll) < 8;

    const leanLeft = tilt < -0.24 || roll > 14;
    const leanRight = tilt > 0.24 || roll < -14;

    if (!stretchState.leftDone && leanLeft) {
      stretchState.leftDone = true;
      document.getElementById("stretch-step-left").classList.add("done");
    }
    if (stretchState.leftDone && !stretchState.rightDone && leanRight) {
      stretchState.rightDone = true;
      document.getElementById("stretch-step-right").classList.add("done");
    }

    const infoEl = document.getElementById("stretch-progress-text");
    if (!stretchState.leftDone) {
      infoEl.innerText = "1단계: 고개를 왼쪽 어깨 쪽으로 기울이기";
    } else if (!stretchState.rightDone) {
      infoEl.innerText = "2단계: 고개를 오른쪽 어깨 쪽으로 기울이기";
    } else if (stretchState.postureAt) {
      // 바른 자세가 한 번 인식되면 5초 뒤 통과
      const left = Math.max(
        0,
        5 - Math.floor((Date.now() - stretchState.postureAt) / 1000),
      );
      infoEl.innerText = `3단계: 바른 자세 확인! ${left}초 후 통과`;
      if (Date.now() - stretchState.postureAt >= 5000 && !stretchState.passed) {
        stretchState.passed = true;
        document.getElementById("stretch-step-posture").classList.add("done");
        flashCamPassed(finishCurrentModule);
      }
    } else if (uprightOk) {
      stretchState.postureAt = Date.now();
      infoEl.innerText = "3단계: 바른 자세 확인! 5초 후 통과";
    } else {
      infoEl.innerText = "3단계: 정면을 보고 목을 곧게 세우기";
    }
  }
}

// 두 눈(신뢰도가 낮으면 두 귀)을 이은 선의 기울기. 사용자의 왼쪽 어깨로 기울이면 +, 오른쪽이면 −
function getHeadRollDeg(pose) {
  const kp = (name) => pose.keypoints.find((k) => k.name === name);
  let l = kp("left_eye");
  let r = kp("right_eye");
  if (!(l?.confidence > 0.3 && r?.confidence > 0.3)) {
    l = kp("left_ear");
    r = kp("right_ear");
    if (!(l?.confidence > 0.3 && r?.confidence > 0.3)) return null;
  }
  const dx = Math.abs(l.x - r.x);
  if (dx < 4) return null;
  return (Math.atan2(l.y - r.y, dx) * 180) / Math.PI;
}

// 도형 좌표(280 x 160 그림판 기준)를 비율 그대로 box 안에 맞춰 넣음 (가로/세로로 늘어나지 않게)
function fitShapePoint(pt, box) {
  const s = Math.min(box.w / 280, box.h / 160);
  return {
    x: box.x + (box.w - 280 * s) / 2 + pt.x * s,
    y: box.y + (box.h - 160 * s) / 2 + pt.y * s,
  };
}

// ------------------------------------------
// 두뇌체조: 화면에 뜬 숫자만큼 양손 손가락 펴기 (빠르게 3번 성공하면 통과)
// ------------------------------------------
const FINGER_ROUNDS = 5;
const FINGER_HOLD_FRAMES = 6;
let fingerCountState = {
  round: 0,
  target: [1, 1],
  holdFrames: 0,
  startedAt: 0,
};

function countExtendedFingers(hand) {
  const k = hand.keypoints;
  const wrist = k[0];
  const scale = Math.max(25, dist(wrist.x, wrist.y, k[9].x, k[9].y));
  // 손가락 끝이 손목에서 둘째 마디보다 충분히 멀면 편 것으로 봄 (손 방향과 상관없이)
  const far = (tip, pip) =>
    dist(wrist.x, wrist.y, k[tip].x, k[tip].y) >
    dist(wrist.x, wrist.y, k[pip].x, k[pip].y) + scale * 0.18;
  let n = 0;
  if (far(8, 6)) n++;
  if (far(12, 10)) n++;
  if (far(16, 14)) n++;
  if (far(20, 18)) n++;
  // 엄지: 끝이 새끼손가락 뿌리에서 멀리 벌어져 있으면 편 것
  if (dist(k[4].x, k[4].y, k[17].x, k[17].y) > scale * 1.0) n++;
  return n;
}

function nextFingerTarget() {
  let t;
  do {
    t = [1 + Math.floor(Math.random() * 5), 1 + Math.floor(Math.random() * 5)];
  } while (
    t[0] === fingerCountState.target[0] &&
    t[1] === fingerCountState.target[1]
  );
  fingerCountState.target = t;
  fingerCountState.holdFrames = 0;
  renderFingerTarget();
}

function renderFingerTarget() {
  const [l, r] = fingerCountState.target;
  const el = document.getElementById("finger-count-target");
  if (el)
    el.innerHTML = `<span>왼손 <b>${l}</b></span><span>오른손 <b>${r}</b></span>`;
  const prog = document.getElementById("finger-count-progress");
  if (prog)
    prog.innerText = `${fingerCountState.round} / ${FINGER_ROUNDS} 성공`;
  const prompt = document.getElementById("cam-prompt");
  if (prompt && camMode === "FINGER_COUNT")
    prompt.innerText = `왼손 ${l} · 오른손 ${r}`;
}

function checkFingerCount(detected) {
  if (gatePassed || fingerCountState.done || detected.length < 2) return;
  // 화면(좌우 반전) 기준 왼쪽 손 = 내 왼손
  const sorted = [...detected].sort(
    (a, b) => width - a.keypoints[0].x - (width - b.keypoints[0].x),
  );
  const l = countExtendedFingers(sorted[0]);
  const r = countExtendedFingers(sorted[sorted.length - 1]);
  const [tl, tr] = fingerCountState.target;
  if (l === tl && r === tr) {
    fingerCountState.holdFrames++;
    if (fingerCountState.holdFrames >= FINGER_HOLD_FRAMES) {
      fingerCountState.round++;
      if (fingerCountState.round >= FINGER_ROUNDS) {
        const sec = ((Date.now() - fingerCountState.startedAt) / 1000).toFixed(
          1,
        );
        const prog = document.getElementById("finger-count-progress");
        if (prog) prog.innerText = `통과! ${sec}초 걸렸어요`;
        fingerCountState.done = true;
        flashCamPassed(finishCurrentModule);
      } else {
        nextFingerTarget();
      }
    }
  } else {
    fingerCountState.holdFrames = Math.max(0, fingerCountState.holdFrames - 1);
  }
}

// 통과하면 카메라 칸을 잠깐 초록색으로 보여 준 뒤 다음으로
// ------------------------------------------
// 카메라 창을 손가락/마우스로 끌어서 옮기기 (유튜브 작은 창처럼)
// 옮긴 위치는 이번 접속 동안 기억
// ------------------------------------------
let camDragPos = null; // { x, y } 왼쪽 위 기준(px)

function applyCamPos(box) {
  if (!camDragPos) {
    ["left", "top", "right", "bottom", "transform"].forEach((p) =>
      box.style.removeProperty(p),
    );
    return;
  }
  const r = box.getBoundingClientRect();
  const x = Math.min(
    Math.max(8, camDragPos.x),
    window.innerWidth - r.width - 8,
  );
  const y = Math.min(
    Math.max(8, camDragPos.y),
    window.innerHeight - r.height - 8,
  );
  box.style.setProperty("left", `${x}px`, "important");
  box.style.setProperty("top", `${y}px`, "important");
  box.style.setProperty("right", "auto", "important");
  box.style.setProperty("bottom", "auto", "important");
  box.style.setProperty("transform", "none", "important");
}

function initCamDrag() {
  const box = document.getElementById("webcam-box");
  if (!box) return;
  let start = null;
  box.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button, input")) return;
    const r = box.getBoundingClientRect();
    start = { px: e.clientX, py: e.clientY, x: r.left, y: r.top };
    box.setPointerCapture(e.pointerId);
    box.classList.add("dragging");
  });
  box.addEventListener("pointermove", (e) => {
    if (!start) return;
    camDragPos = {
      x: start.x + e.clientX - start.px,
      y: start.y + e.clientY - start.py,
    };
    applyCamPos(box);
  });
  const end = () => {
    start = null;
    box.classList.remove("dragging");
  };
  box.addEventListener("pointerup", end);
  box.addEventListener("pointercancel", end);
  window.addEventListener("resize", () => camDragPos && applyCamPos(box));
}

function flashCamPassed(next) {
  document.getElementById("webcam-box")?.classList.add("passed");
  setTimeout(next, 700);
}

function forcePassCam() {
  if (camMode === "RANDOM_CHECK") {
    faceDetected = true;
    finishCheck();
  } else if (["STRETCH", "FINGER_COUNT"].includes(camMode)) {
    finishCurrentModule();
  }
}

// ==========================================
// 6. 통합 2단계 관문 엔진 (1단계: 개인 루틴 → 2단계: 공통 두뇌체조)
// ==========================================
function enterGate(isRetry = false) {
  stopCam();
  isRetryGate = isRetry;
  state = "RETURN";
  gatePhase = "ROUTINE";
  gatePassed = false;
  if (my) my.brainGymPassed = false;

  switchScreen("screen-return");
  renderStepBlocks("return-step-blocks", "RETURN");

  launchActivityModule(MEMBERS[myId].routine, "ROUTINE");
}

function finishCurrentModule() {
  if (gatePhase === "ROUTINE_WAIT") return; // 루틴 끝내고 친구 기다리는 중
  if (gatePhase === "ROUTINE") {
    completeRoutine();
  } else {
    passGate();
  }
}

function completeRoutine() {
  stopCam();
  // 라이브: 모두 루틴을 마칠 때까지 기다렸다가 다 같이 두뇌체조로
  if (partnerId !== null && demoFriendId !== partnerId) {
    gatePhase = "ROUTINE_WAIT";
    document
      .querySelectorAll(".gate-module")
      .forEach((el) => (el.style.display = "none"));
    document.getElementById("gate-heading").innerText = "루틴 완료";
    showGateWait();
    syncGateStatus();
    return;
  }
  startBrainGym();
}

function startBrainGym() {
  gatePhase = "BRAIN_GYM";
  document.getElementById("live-gate-wait-banner").style.display = "none";
  document.getElementById("btn-skip-wait").hidden = true;
  clearTimeout(gateWaitTimer);
  // 두뇌체조는 양손 손가락 숫자 맞추기로 통일
  launchActivityModule("FINGER_COUNT", "BRAIN_GYM");
}

// "○○를 기다리는 중..." + 30초 뒤 '기다리지 않고 넘어가기'
function showGateWait() {
  const banner = document.getElementById("live-gate-wait-banner");
  banner.style.display = "block";
  banner.innerText = gateWaitText();
  clearTimeout(gateWaitTimer);
  document.getElementById("btn-skip-wait").hidden = true;
  gateWaitTimer = setTimeout(() => {
    if (state === "RETURN" && (gatePassed || gatePhase === "ROUTINE_WAIT"))
      document.getElementById("btn-skip-wait").hidden = false;
  }, 30000);
}

// 아직 루틴 · 두뇌체조를 안 끝낸 같은 방 친구들 이름으로 "○○, ○○이를 기다리는 중..."
function gateWaitText() {
  const routine = gatePhase === "ROUTINE" || gatePhase === "ROUTINE_WAIT";
  const pending =
    demoFriendId === partnerId
      ? []
      : getLiveGuests()
          .filter((g) =>
            routine
              ? !["ROUTINE_WAIT", "BRAIN_GYM", "PASSED"].includes(g.gatePhase)
              : !g.brainGymPassed,
          )
          .map((g) => MEMBERS[g.memberId]?.name)
          .filter(Boolean);
  const names = pending.length
    ? pending.join(", ")
    : MEMBERS[partnerId]?.name || "친구";
  return `${withObject(names)} 기다리는 중...`;
}

function launchActivityModule(type, phase) {
  document.querySelectorAll(".gate-module").forEach((el) => {
    el.style.display = "none";
  });
  document.getElementById("live-gate-wait-banner").style.display = "none";

  const me = MEMBERS[myId];
  const badge = document.getElementById("gate-step-badge");
  const heading = document.getElementById("gate-heading");

  // 관문 위쪽의 "1단계 · ○○ 루틴" 표시는 쓰지 않음
  if (badge) badge.hidden = true;
  const passCount = document.getElementById("gate-pass-count");
  if (passCount) passCount.hidden = partnerId === null;
  if (partnerId !== null) syncGateStatus();

  const mode = type.toUpperCase();

  if (mode === "STRETCH") {
    heading.innerText = "목 스트레칭 & 자세 점검";
    document.getElementById("module-stretch").style.display = "flex";
    stretchState = {
      leftDone: false,
      rightDone: false,
      holdFrames: 0,
      postureAt: 0,
      passed: false,
    };
    ["left", "right", "posture"].forEach((k) =>
      document.getElementById(`stretch-step-${k}`).classList.remove("done"),
    );
    document.getElementById("stretch-progress-text").innerText =
      "1단계: 고개 왼쪽 기울이기";
    startCam("STRETCH", "목 스트레칭 인식 중...");
  } else if (mode === "SHORTCUT") {
    heading.innerText = "작업물 저장 (Ctrl + S)";
    shortcutDone = false;
    document.getElementById("module-shortcut").style.display = "flex";
    document.getElementById("keycap-ctrl").classList.remove("pressed");
    document.getElementById("keycap-s").classList.remove("pressed");
    const msg = document.getElementById("shortcut-status-msg");
    msg.innerText = "저장 대기 중";
    msg.style.color = "#6B7280";
    const skipInp = document.getElementById("shortcut-skip-input");
    if (skipInp) skipInp.value = "";
  } else if (mode === "VOCAB") {
    heading.innerText = "영단어 복습 테스트";
    document.getElementById("module-vocab").style.display = "flex";
    buildVocabQuiz();
  } else if (mode === "FINGER_COUNT") {
    heading.innerText = "두뇌체조";
    document.getElementById("module-finger-count").style.display = "flex";
    fingerCountState = {
      round: 0,
      target: [0, 0],
      holdFrames: 0,
      startedAt: Date.now(),
    };
    startCam("FINGER_COUNT", "");
    nextFingerTarget();
  }
}

// 데모 기능(아래 데모 버튼들 · 라이브 시뮬레이션) 숨김/보임
// 화면에 버튼 없이: FROMO 로고 1초 꾹 누르기 · 홈 로고 빠르게 5번 탭 · 키보드 Shift+D
const DEMO_UI_KEY = "fromo_demo_ui_v1";
function setDemoUi(on) {
  document.documentElement.classList.toggle("demo-off", !on);
  try {
    localStorage.setItem(DEMO_UI_KEY, on ? "1" : "0");
  } catch (e) {}
  // 숨길 때 켜져 있던 라이브 시뮬레이션은 끔
  if (!on && demoFriendId !== null) toggleDemoFriend();
}
function toggleDemoUi() {
  const on = document.documentElement.classList.contains("demo-off");
  setDemoUi(on);
  showToast(on ? "데모 기능 켜짐" : "데모 기능 꺼짐");
}
function initDemoUiToggle() {
  let on = false;
  try {
    on = localStorage.getItem(DEMO_UI_KEY) === "1";
  } catch (e) {}
  document.documentElement.classList.toggle("demo-off", !on);
  const logo = document.querySelector(".home-logo-svg");
  let taps = 0,
    lastTap = 0;
  logo?.addEventListener("click", () => {
    const now = Date.now();
    taps = now - lastTap < 600 ? taps + 1 : 1;
    lastTap = now;
    if (taps >= 5) {
      taps = 0;
      toggleDemoUi();
    }
  });
  // 공부 중 상단 로고는 누르면 홈으로 가므로: 1초 꾹 누르기로 전환 (그 뒤 클릭은 무시)
  document.querySelectorAll(".brand-logo, .home-logo-svg").forEach((el) => {
    let timer = null,
      fired = false;
    const cancel = () => {
      clearTimeout(timer);
      timer = null;
    };
    el.addEventListener("pointerdown", () => {
      fired = false;
      cancel();
      timer = setTimeout(() => {
        fired = true;
        timer = null;
        toggleDemoUi();
      }, 1000);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) =>
      el.addEventListener(ev, cancel),
    );
    el.addEventListener("contextmenu", (e) => e.preventDefault());
    el.addEventListener(
      "click",
      (e) => {
        if (fired) {
          fired = false;
          taps = 0;
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      true,
    );
  });
  window.addEventListener("keydown", (e) => {
    const t = e.target;
    if (
      t &&
      (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)
    )
      return;
    if (
      e.shiftKey &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      e.code === "KeyD"
    )
      toggleDemoUi();
  });
}

function initShortcutKey() {
  window.addEventListener(
    "keydown",
    (e) => {
      const key = (e.key || "").toLowerCase();
      if ((e.ctrlKey || e.metaKey) && (key === "s" || e.code === "KeyS")) {
        e.preventDefault();
        e.stopPropagation();
        if (
          state === "RETURN" &&
          gatePhase === "ROUTINE" &&
          MEMBERS[myId].routine === "shortcut" &&
          !shortcutDone
        ) {
          passShortcut();
        }
      }
    },
    { capture: true },
  );
}

function passShortcut() {
  if (shortcutDone) return;
  shortcutDone = true;
  document.getElementById("keycap-ctrl").classList.add("pressed");
  document.getElementById("keycap-s").classList.add("pressed");
  const msg = document.getElementById("shortcut-status-msg");
  msg.innerText = "저장 완료";
  msg.style.color = "#10B981";
  setTimeout(finishCurrentModule, 400);
}

// 승주 루틴 대체: "스킵합니다"를 정확히 입력하면 통과
function checkShortcutSkip(input) {
  if (input.value.replace(/\s+/g, "") === "스킵합니다") {
    input.blur();
    passShortcut();
  }
}

function buildVocabQuiz() {
  const pool = [...getVocabList()];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  quizWords = pool.slice(0, 3);

  document.getElementById("btn-quiz-submit").style.display = "block";
  document.getElementById("btn-quiz-next").style.display = "none";

  document.getElementById("quiz-list").innerHTML = quizWords
    .map(
      (item, idx) => `
    <div class="quiz-item-row" id="quiz-row-${idx}">
      <div class="quiz-item-top">
        <span class="quiz-word-label">${idx + 1}. ${item.word}</span>
        <input type="text" id="quiz-ans-${idx}" placeholder="뜻 입력" onkeydown="if(event.key==='Enter') gradeQuiz()" />
        <span id="quiz-ox-${idx}" class="quiz-ox-badge" style="display:none;"></span>
      </div>
      <div id="quiz-reveal-${idx}" class="quiz-answer-reveal" style="display:none;"></div>
    </div>
  `,
    )
    .join("");
}

function gradeQuiz() {
  quizWords.forEach((item, idx) => {
    const input = document.getElementById(`quiz-ans-${idx}`);
    const row = document.getElementById(`quiz-row-${idx}`);
    const ox = document.getElementById(`quiz-ox-${idx}`);
    const rev = document.getElementById(`quiz-reveal-${idx}`);

    input.disabled = true;
    const ans = (input.value || "").replace(/\s+/g, "").toLowerCase();
    const targets = item.meaning
      .split(",")
      .map((s) => s.replace(/\s+/g, "").toLowerCase());
    const ok =
      ans.length > 0 && targets.some((t) => t.includes(ans) || ans.includes(t));

    ox.style.display = "inline-block";
    if (ok) {
      row.classList.add("graded-correct");
      ox.className = "quiz-ox-badge ok";
      ox.innerText = "O";
    } else {
      row.classList.add("graded-wrong");
      ox.className = "quiz-ox-badge no";
      ox.innerText = "X";
      rev.style.display = "block";
      rev.innerText = `정답: ${item.meaning}`;
      if (shared?.vocab) {
        const entry = shared.vocab.find((v) => v.word === item.word);
        if (entry) entry.wrongCount = (entry.wrongCount || 0) + 1;
        backupVocab();
      }
    }
  });

  document.getElementById("btn-quiz-submit").style.display = "none";
  document.getElementById("btn-quiz-next").style.display = "block";
}

function passGate() {
  if (gatePassed) return;
  gatePassed = true;
  if (my) my.brainGymPassed = true;

  const myTile = document.querySelector("#webcam-box .cam-tile");
  if (myTile) myTile.classList.add("passed");

  if (partnerId === null) {
    resumeNextSession();
  } else {
    // 내가 먼저 끝나면 카메라를 끄고 친구를 기다림
    stopCam();
    document
      .querySelectorAll(".gate-module")
      .forEach((el) => (el.style.display = "none"));
    showGateWait();
    syncGateStatus();
  }
}

// 라이브 참여자: 나 + 같은 세트(세트 번호가 같은)를 진행 중인 친구들 (2명이든 3명이든)
function getLiveGuests() {
  if (!Array.isArray(guests) || partnerId === null) return [];
  // 같은 세트(세트 번호가 같은)를 진행 중이고 응답이 있는(폰 잠김 · 앱 멈춤 15초 이상 아님) 친구들
  const list = roomGuests().filter(
    (g) =>
      g.memberId !== myId &&
      IN_SET_STATES.includes(g.activeState) &&
      isGuestAlive(g),
  );
  const ids = new Set([partnerId]);
  list.forEach((g) => {
    if ((g.setRev || 0) === setRev) ids.add(g.memberId);
  });
  // 세트 번호가 어긋나도 짝으로 이어진 사람은 같은 방 (A가 B를 짝으로 보면 B도 A를 같은 방으로 봄)
  // → 셋인데 누구는 셋, 누구는 둘로 보이는 '방 쪼개짐'을 막음. 어긋난 세트 번호는 앞선 쪽으로 따라가며 맞춰짐
  // (단, 이전 세트의 대기방에 남아 있는 사람은 새 세트에 끌어들이지 않음)
  const linkable = (g) =>
    (g.activeState === "LIVE_LOBBY") === (state === "LIVE_LOBBY");
  let grew = true;
  while (grew) {
    grew = false;
    list.forEach((g) => {
      if (ids.has(g.memberId) || !linkable(g)) return;
      const linked =
        g.livePartnerId === myId ||
        ids.has(g.livePartnerId) ||
        list.some((x) => ids.has(x.memberId) && x.livePartnerId === g.memberId);
      if (linked) {
        ids.add(g.memberId);
        grew = true;
      }
    });
  }
  return list.filter((g) => ids.has(g.memberId));
}

// 함께 라이브 중인 친구 id 목록 (데모 친구 포함)
function getLiveMateIds() {
  if (partnerId === null) return [];
  const ids = new Set(getLiveGuests().map((g) => g.memberId));
  // 짝 친구는 실제로 같은 화면 흐름(설정 · 집중 · 휴식 · 관문 · 대기방)에 들어와 있을 때만 함께하는 사람으로 봄
  const pg = guestOf(partnerId);
  if (
    demoFriendId === partnerId ||
    (pg &&
      ["SETUP", ...IN_SET_STATES].includes(pg.activeState) &&
      isGuestAlive(pg))
  )
    ids.add(partnerId);
  ids.delete(myId);
  return [...ids];
}

function syncGateStatus() {
  const partner = MEMBERS[partnerId];
  if (!partner) return;

  const others = getLiveGuests();
  const demo = demoFriendId === partnerId;
  // 실제로 같은 세트에 들어와 있는 사람만 셈 (온라인이지만 안 들어온 친구는 기다리지 않음)
  const total = 1 + (demo ? 1 : others.length);
  const countEl = document.getElementById("gate-pass-count");
  // 기다리는 중 문구도 지금 남은 사람으로 갱신
  const waitBanner = document.getElementById("live-gate-wait-banner");
  if (waitBanner && waitBanner.style.display === "block") {
    const txt = gateWaitText();
    if (waitBanner.innerText !== txt) waitBanner.innerText = txt;
  }

  // 1) 루틴 단계: 모두 루틴을 마치면 다 같이 두뇌체조
  if (gatePhase === "ROUTINE" || gatePhase === "ROUTINE_WAIT") {
    const done =
      (gatePhase === "ROUTINE_WAIT" ? 1 : 0) +
      (demo
        ? gatePhase === "ROUTINE_WAIT"
          ? 1
          : 0
        : others.filter((g) =>
            ["ROUTINE_WAIT", "BRAIN_GYM", "PASSED"].includes(g.gatePhase),
          ).length);
    if (countEl) {
      countEl.hidden = false;
      countEl.innerText = `루틴 ${Math.min(done, total)}/${total}`;
      countEl.classList.toggle("done", done >= total);
    }
    if (gatePhase === "ROUTINE_WAIT" && done >= total) startBrainGym();
    return;
  }

  // 2) 두뇌체조 단계: 모두 통과하면 다음 세션
  const passed =
    (gatePassed ? 1 : 0) +
    (demo
      ? gatePassed
        ? 1
        : 0
      : others.filter((g) => g.brainGymPassed).length);
  if (countEl) {
    countEl.hidden = false;
    countEl.innerText = `두뇌체조 ${Math.min(passed, total)}/${total}`;
    countEl.classList.toggle("done", passed >= total);
  }

  if (gatePassed && passed >= total) resumeNextSession();
}

let gateWaitTimer = null;

function skipWaitingPartner() {
  if (state !== "RETURN") return;
  document.getElementById("live-gate-wait-banner").style.display = "none";
  // 루틴 대기 중이면 두뇌체조로, 두뇌체조 대기 중이면 다음 세션으로
  if (gatePhase === "ROUTINE_WAIT") startBrainGym();
  else resumeNextSession();
}

function resumeNextSession() {
  clearTimeout(gateWaitTimer);
  const skipBtn = document.getElementById("btn-skip-wait");
  if (skipBtn) skipBtn.hidden = true;
  document
    .querySelectorAll("#webcam-box .cam-tile")
    .forEach((t) => t.classList.remove("passed"));
  stopCam();
  if (isRetryGate) {
    isRetryGate = false;
    startWork();
  } else {
    currentSession++;
    startWork();
  }
}

// ==========================================
// 7. 계정 선택, 홈, 영단어장, 캘린더
// ==========================================
function selectAccount(id) {
  myId = id;
  if (my) my.memberId = id;

  const me = MEMBERS[id];
  document.getElementById("current-user-label").innerText = me.name;
  document.getElementById("current-user-swatch").style.cssText =
    avatarStyle(me);
  renderHomeFocus();

  const vocabBtn = document.getElementById("btn-open-vocab");
  if (vocabBtn) {
    vocabBtn.style.display = me.routine === "vocab" ? "block" : "none";
    document.getElementById("home-vocab-count").innerText =
      getVocabList().length;
  }

  saveHeartbeat();
  syncRoomState();
  state = "START";
  switchScreen("screen-start");
}

function openAccountSelect() {
  stopCam();
  partnerId = null;
  partnerWasPresent = false;
  state = "ACCOUNT_SELECT";
  resetAccountPick();
  switchScreen("screen-account-select");
}

function pickAccount(id) {
  pendingAccountId = id;
  MEMBERS.forEach((m) => {
    document
      .getElementById(`account-card-${m.id}`)
      ?.classList.toggle("selected", m.id === id);
  });
  const btn = document.getElementById("btn-account-enter");
  if (btn) btn.disabled = false;
}

function resetAccountPick() {
  pendingAccountId = null;
  MEMBERS.forEach((m) => {
    document
      .getElementById(`account-card-${m.id}`)
      ?.classList.remove("selected");
  });
  const btn = document.getElementById("btn-account-enter");
  if (btn) btn.disabled = true;
}

function enterSelectedAccount() {
  if (pendingAccountId === null) return;
  selectAccount(pendingAccountId);
}

function goHome() {
  stopCam();
  closeMsgPopup();
  partnerId = null;
  partnerWasPresent = false;
  state = "START";
  switchScreen("screen-start");
}

function openVocab() {
  state = "VOCAB";
  renderVocabList();
  switchScreen("screen-vocab");
}

// 영단어장 백업: 공유 서버(데모 서버)는 재시작되면 비워질 수 있어서,
// 이 기기에도 단어장을 저장해 두고 접속할 때 서버에 없는 단어를 다시 채움.
// 지운 단어는 vocabDeleted 에 기록해서 백업 때문에 되살아나지 않게 함.
const VOCAB_BACKUP_KEY = "fromo_vocab_backup_v1";
let vocabRestored = false;

function vocabKey(word) {
  return String(word || "")
    .trim()
    .toLowerCase();
}

function readVocabBackup() {
  try {
    const d = JSON.parse(localStorage.getItem(VOCAB_BACKUP_KEY));
    if (d && Array.isArray(d.list)) {
      return {
        list: d.list,
        deleted: Array.isArray(d.deleted) ? d.deleted : [],
      };
    }
  } catch (e) {}
  return { list: [], deleted: [] };
}

function writeVocabBackup(list, deleted) {
  try {
    localStorage.setItem(
      VOCAB_BACKUP_KEY,
      JSON.stringify({ list, deleted, savedAt: Date.now() }),
    );
  } catch (e) {}
}

// 서버 값이 배열이 아니라 객체({})로 와도 목록으로 다룸 (예전 데이터 대비)
function asList(x) {
  if (Array.isArray(x)) return x;
  if (x && typeof x === "object") return Object.values(x);
  return [];
}

// 백업은 '덮어쓰기'가 아니라 '합치기': 서버가 초기화돼 기본 단어만 남아도 백업은 줄어들지 않음
// (지운 단어만 목록에서 빠짐)
function backupVocab() {
  if (!vocabRestored || !Array.isArray(shared?.vocab)) return;
  const b = readVocabBackup();
  const onServer = new Set(shared.vocab.map((v) => vocabKey(v.word)));
  const deleted = [
    ...new Set([...b.deleted, ...asList(shared.vocabDeleted)].map(vocabKey)),
  ].filter((w) => w && !onServer.has(w));
  const del = new Set(deleted);
  const merged = JSON.parse(JSON.stringify(shared.vocab));
  b.list.forEach((v) => {
    const k = vocabKey(v?.word);
    if (k && !onServer.has(k) && !del.has(k)) merged.push(v);
  });
  writeVocabBackup(merged, deleted);
}

function restoreVocabFromBackup() {
  if (!shared) return;
  if (!Array.isArray(shared.vocab))
    shared.vocab = structuredClone(DEFAULT_VOCAB);
  if (!Array.isArray(shared.vocabDeleted))
    shared.vocabDeleted = asList(shared.vocabDeleted).slice();

  const b = readVocabBackup();
  const deleted = new Set([...b.deleted, ...shared.vocabDeleted].map(vocabKey));
  const have = new Set(shared.vocab.map((v) => vocabKey(v.word)));

  let added = false;
  b.list.forEach((v) => {
    const k = vocabKey(v?.word);
    if (!k || !v.meaning || have.has(k) || deleted.has(k)) return;
    shared.vocab.push({
      word: v.word,
      meaning: v.meaning,
      wrongCount: v.wrongCount || 0,
    });
    have.add(k);
    added = true;
  });

  const wasRestored = vocabRestored;
  vocabRestored = true;
  backupVocab();
  if (!wasRestored || added) renderVocabList();
}

// 5초마다: 서버에서 사라진 단어가 있으면 다시 채우고(앱을 켜 둔 채 서버가 초기화된 경우),
// 다른 사람이 추가한 단어도 이 기기에 백업
setInterval(() => {
  if (vocabRestored) restoreVocabFromBackup();
}, 5000);

function getVocabList() {
  return shared?.vocab?.length > 0 ? shared.vocab : DEFAULT_VOCAB;
}

function renderVocabList() {
  const listEl = document.getElementById("vocab-list");
  if (!listEl) return;
  const list = getVocabList();
  document.getElementById("home-vocab-count").innerText = list.length;

  listEl.innerHTML = list
    .map((item, idx) => {
      const wc = item.wrongCount || 0;
      return `
      <div class="vocab-row-item">
        <div class="vocab-row-left">
          <strong>${item.word}</strong>
          <span class="meaning">${item.meaning}</span>
          <span class="${wc > 0 ? "wrong-count-pill" : "wrong-count-pill zero"}">오답 ${wc}회</span>
        </div>
        <button type="button" class="vocab-del-btn" onclick="removeVocab(${idx})">✕</button>
      </div>
    `;
    })
    .join("");
}

function addVocab() {
  const wEl = document.getElementById("vocab-word-input");
  const mEl = document.getElementById("vocab-meaning-input");
  const word = wEl.value.trim();
  const meaning = mEl.value.trim();
  if (!word || !meaning) return;

  const k = vocabKey(word);
  if (shared) {
    if (!Array.isArray(shared.vocab))
      shared.vocab = structuredClone(DEFAULT_VOCAB);
    shared.vocab.push({ word, meaning, wrongCount: 0 });
    if (Array.isArray(shared.vocabDeleted)) {
      const i = shared.vocabDeleted.findIndex((w) => vocabKey(w) === k);
      if (i >= 0) shared.vocabDeleted.splice(i, 1);
    }
  }
  // 이 기기에도 바로 저장 (서버에 아직 연결 전이어도 다음 접속 때 채워짐)
  const b = readVocabBackup();
  if (!b.list.some((v) => vocabKey(v.word) === k))
    b.list.push({ word, meaning, wrongCount: 0 });
  writeVocabBackup(
    b.list,
    b.deleted.filter((w) => vocabKey(w) !== k),
  );
  backupVocab();
  wEl.value = "";
  mEl.value = "";
  renderVocabList();
}

function removeVocab(idx) {
  if (shared?.vocab?.length > 3) {
    const k = vocabKey(shared.vocab[idx]?.word);
    shared.vocab.splice(idx, 1);
    if (k) {
      if (!Array.isArray(shared.vocabDeleted)) shared.vocabDeleted = [];
      if (!shared.vocabDeleted.includes(k)) shared.vocabDeleted.push(k);
      const b = readVocabBackup();
      writeVocabBackup(
        b.list.filter((v) => vocabKey(v.word) !== k),
        [...new Set([...b.deleted, k])],
      );
    }
    backupVocab();
    renderVocabList();
  }
}

let calSelectedDay = null;

function fmtHourMin(sec) {
  const totalMin = Math.floor((sec || 0) / 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h}시간 ${m}분` : `${m}분`;
}

// 선택한 날짜의 도넛 차트 + 계정별 시간
function renderCalDayDetail() {
  const detail = document.getElementById("cal-day-detail");
  if (!detail) return;
  if (calSelectedDay === null) {
    detail.classList.remove("has-chart");
    detail.innerHTML = "";
    return;
  }
  const secs = getCalRecord(calYear, calMonth, calSelectedDay) || [0, 0, 0];
  const total = secs[0] + secs[1] + secs[2];

  const R = 40;
  const C = 2 * Math.PI * R;
  const W = 16; // 도넛 두께
  const GAP = 2.2; // 조각 사이 간격 (안쪽/바깥쪽 모두 같은 폭)
  const multi = secs.filter((v) => v > 0).length > 1;
  let offset = 0;
  const bounds = [];
  let arcs =
    total > 0
      ? MEMBERS.map((m, i) => {
          const len = (secs[i] / total) * C;
          const start = offset;
          offset += len;
          if (len <= 0) return "";
          bounds.push(start / C);
          return `<circle cx="50" cy="50" r="${R}" fill="none" stroke="${getCalColor(m.id)}" stroke-width="${W}" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-start}" transform="rotate(-90 50 50)"></circle>`;
        }).join("")
      : `<circle cx="50" cy="50" r="${R}" fill="none" stroke="var(--ring-grey)" stroke-width="${W}"></circle>`;
  // 경계마다 일정한 폭의 직선으로 잘라내서, 안쪽으로 갈수록 간격이 좁아지지 않게
  if (multi) {
    arcs += bounds
      .map((f) => {
        const a = f * 2 * Math.PI - Math.PI / 2;
        const r1 = R - W / 2 - 1;
        const r2 = R + W / 2 + 1;
        return `<line x1="${50 + r1 * Math.cos(a)}" y1="${50 + r1 * Math.sin(a)}" x2="${50 + r2 * Math.cos(a)}" y2="${50 + r2 * Math.sin(a)}" stroke="var(--donut-gap, #fdfdfb)" stroke-width="${GAP}"></line>`;
      })
      .join("");
  }

  const rows = MEMBERS.map(
    (m, i) => `
      <div class="cal-donut-row">
        <span class="legend-item"><i class="legend-dot" style="background:${getCalColor(m.id)};"></i>${m.name}</span>
        <span class="cal-donut-time">${fmtHourMin(secs[i])}</span>
      </div>`,
  ).join("");

  detail.classList.add("has-chart");
  detail.innerHTML = `
    <div class="cal-donut-date">${calMonth + 1}월 ${calSelectedDay}일 ${"일월화수목금토"[new Date(calYear, calMonth, calSelectedDay).getDay()]}요일</div>
    <div class="cal-donut-body">
      <div class="cal-donut-chart">
        <svg viewBox="0 0 100 100" role="img" aria-label="${calMonth + 1}월 ${calSelectedDay}일 순공 비율">${arcs}</svg>
        <div class="cal-donut-center">${total > 0 ? fmtHourMin(total) : "기록 없음"}</div>
      </div>
      <div class="cal-donut-legend">${rows}</div>
    </div>`;
}

function openCalendar() {
  state = "CALENDAR";
  calSelectedDay = null;
  calYear = new Date().getFullYear();
  calMonth = new Date().getMonth();
  renderCalendar();
  switchScreen("screen-calendar");
}

function calDateKey(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

// 해당 날짜의 [효정, 승주, 원영] 순공 초 (없으면 undefined)
function getCalRecord(y, m, d) {
  const cal = shared?.calendar || DEFAULT_CALENDAR;
  const rec = cal[calDateKey(y, m, d)];
  if (rec) return rec;
  if (y === CAL_SEED_YEAR && m === CAL_SEED_MONTH) return cal[d];
  return undefined;
}

// 집중 시간이 흐르는 만큼 오늘 날짜 기록에 바로 누적 (실시간)
function addTodayFocus(sec) {
  const cal = shared?.calendar || DEFAULT_CALENDAR;
  const n = new Date();
  const y = n.getFullYear();
  const m = n.getMonth();
  const d = n.getDate();
  const key = calDateKey(y, m, d);
  if (!cal[key]) {
    const seed = getCalRecord(y, m, d);
    cal[key] = seed ? [seed[0], seed[1], seed[2]] : [0, 0, 0];
  }
  cal[key][myId] += sec;
}

// 캘린더는 최근 3개월(이번 달 포함)만 보관/표시
const CAL_KEEP_MONTHS = 3;

function calMonthIndex(y, m) {
  return y * 12 + m;
}

function calOldestMonthIndex() {
  const now = new Date();
  return (
    calMonthIndex(now.getFullYear(), now.getMonth()) - (CAL_KEEP_MONTHS - 1)
  );
}

// 공부 기록(캘린더)도 이 기기에 백업 → p5.party 데모 서버가 초기화돼도 다시 채움
// 기록은 늘어나기만 하므로, 날짜 · 사람마다 서버와 백업 중 더 큰 값을 남김 (잃거나 두 번 더해지지 않음)
const CAL_BACKUP_KEY = "fromo_cal_backup_v1";
function syncCalendarBackup() {
  if (!vocabRestored || !shared) return; // 서버 데이터를 다 받은 뒤에만
  if (!shared.calendar || typeof shared.calendar !== "object")
    shared.calendar = {};
  const cal = shared.calendar;
  let b = {};
  try {
    b = JSON.parse(localStorage.getItem(CAL_BACKUP_KEY)) || {};
  } catch (e) {}
  const oldest = calOldestMonthIndex();
  const keep = (key) => {
    const m = /^(\d{4})-(\d{2})-\d{2}$/.exec(key);
    return m && calMonthIndex(+m[1], +m[2] - 1) >= oldest;
  };
  const out = {};
  // 백업에만 있거나 백업이 더 큰 값 → 서버에 채움
  Object.entries(b).forEach(([key, rec]) => {
    if (!keep(key) || !Array.isArray(rec)) return;
    if (!Array.isArray(cal[key])) cal[key] = [0, 0, 0];
    MEMBERS.forEach((_, i) => {
      if ((rec[i] || 0) > (cal[key][i] || 0)) cal[key][i] = rec[i];
    });
  });
  // 서버 기록 전체를 백업 (최근 3개월 날짜 기록만)
  Object.entries(cal).forEach(([key, rec]) => {
    if (keep(key) && Array.isArray(rec))
      out[key] = MEMBERS.map((_, i) => rec[i] || 0);
  });
  try {
    localStorage.setItem(CAL_BACKUP_KEY, JSON.stringify(out));
  } catch (e) {}
}
setInterval(syncCalendarBackup, 5000);

// 최근 3개월보다 오래된 기록은 삭제
function pruneOldCalendar() {
  const cal = shared?.calendar || DEFAULT_CALENDAR;
  const oldest = calOldestMonthIndex();
  const seedTooOld = calMonthIndex(CAL_SEED_YEAR, CAL_SEED_MONTH) < oldest;
  for (const key of Object.keys(cal)) {
    const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(key);
    if (match) {
      if (calMonthIndex(+match[1], +match[2] - 1) < oldest) delete cal[key];
    } else if (seedTooOld) {
      delete cal[key]; // 날짜(일)만 키로 쓰는 데모 기록
    }
  }
}

function shiftCalendarMonth(delta) {
  const now = new Date();
  const d = new Date(calYear, calMonth + delta, 1);
  const idx = calMonthIndex(d.getFullYear(), d.getMonth());
  if (
    idx > calMonthIndex(now.getFullYear(), now.getMonth()) ||
    idx < calOldestMonthIndex()
  )
    return;
  calYear = d.getFullYear();
  calMonth = d.getMonth();
  calSelectedDay = null;
  renderCalendar();
}

function renderCalendar() {
  const grid = document.getElementById("calendar-grid");
  if (!grid) return;
  grid.innerHTML = "";

  const now = new Date();
  const isCurrentMonth =
    calYear === now.getFullYear() && calMonth === now.getMonth();
  const firstWeekday = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

  pruneOldCalendar();

  const label = document.getElementById("calendar-month-label");
  if (label) label.innerHTML = `<span>${calYear}년 ${calMonth + 1}월</span>`;
  const nextBtn = document.getElementById("cal-next-btn");
  if (nextBtn) nextBtn.disabled = isCurrentMonth;
  const prevBtn = document.getElementById("cal-prev-btn");
  if (prevBtn)
    prevBtn.disabled =
      calMonthIndex(calYear, calMonth) <= calOldestMonthIndex();

  renderCalDayDetail();

  for (let i = 0; i < firstWeekday; i++) {
    const blank = document.createElement("div");
    blank.className = "cal-cell blank";
    grid.appendChild(blank);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const cell = document.createElement("div");
    cell.className = "cal-cell";
    const secs = getCalRecord(calYear, calMonth, day);
    const total = secs ? secs[0] + secs[1] + secs[2] : 0;
    const circle = document.createElement("div");
    circle.className = "pie-circle";
    circle.innerHTML = `<span>${day}</span>`;
    if (isCurrentMonth && day === now.getDate()) circle.classList.add("today");

    if (total > 0) {
      let acc = 0;
      const stops = MEMBERS.map((m, i) => {
        const from = acc;
        acc += (secs[i] / total) * 360;
        return `${getCalColor(m.id)} ${from}deg ${acc}deg`;
      });
      circle.style.background = `conic-gradient(${stops.join(", ")})`;
      circle.classList.add("has-data");
    } else {
      circle.classList.add("empty");
    }

    if (day === calSelectedDay) circle.classList.add("selected");
    cell.onclick = () => {
      calSelectedDay = day;
      renderCalendar();
    };
    cell.appendChild(circle);
    grid.appendChild(cell);
  }
}

// 홈 화면: 오늘 총 집중한 시간 (실제 오늘 날짜 기준)
function getTodayFocusSec() {
  const n = new Date();
  const rec = getCalRecord(n.getFullYear(), n.getMonth(), n.getDate());
  return Math.floor(rec?.[myId] || 0);
}

function fmtFocusClock(totalSec) {
  const sec = Math.max(0, Math.floor(totalSec));
  const h = String(Math.floor(sec / 3600)).padStart(2, "0");
  const m = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${h}: ${m}: ${s}`;
}

function renderHomeFocus() {
  if (joinTargetId !== null) return; // 참가하기 카드일 때는 친구 남은 시간을 보여 줌
  const el = document.getElementById("home-focus-time");
  if (el) el.innerText = fmtFocusClock(getTodayFocusSec());
}

// ------------------------------------------
// 중간 참가: 누군가 공부(라이브) 중이면 홈 카드가 초록색 '참가하기'로 바뀜
// ------------------------------------------
let joinTargetId = null;
let lastMateKey = "";
const IN_SET_STATES = ["WORK", "BREAK", "RETURN", "LIVE_LOBBY"];

function getStudyingGuests() {
  if (!Array.isArray(guests)) return [];
  return roomGuests().filter(
    (g) =>
      typeof g.memberId === "number" &&
      g.memberId !== myId &&
      IN_SET_STATES.includes(g.activeState) &&
      isGuestAlive(g),
  );
}

// 타이머 설정 화면에 들어가 있는 친구들 (아직 시작 전)
function getSetupGuests() {
  if (!Array.isArray(guests)) return [];
  return roomGuests().filter(
    (g) =>
      typeof g.memberId === "number" &&
      g.memberId !== myId &&
      g.activeState === "SETUP" &&
      isGuestAlive(g),
  );
}

// 타이머 설정 중인 친구에게 바로 합류 (아직 시작 전이라 요청 없이 같은 설정 화면으로)
let joinTargetSetup = false;
function joinSetup(id) {
  const g = getSetupGuests().find((x) => x.memberId === id);
  if (!g) {
    startStudy();
    return;
  }
  partnerId = id;
  partnerWasPresent = false;
  if (typeof g.setupSessions === "number") totalSessions = g.setupSessions;
  if (typeof g.setupFocus === "boolean") {
    focusSession = g.setupFocus;
    const t = document.getElementById("focus-session-toggle");
    if (t) t.checked = focusSession;
  }
  if (typeof g.setupRev === "number") setupRev = g.setupRev;
  openSetup();
}

function withSubjectGa(name) {
  // 받침이 있는 이름은 '효정이가', 없는 이름은 '승주가'
  const code = name.charCodeAt(name.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 !== 0
    ? `${name}이가`
    : `${name}가`;
}

function renderJoinCard() {
  const card = document.getElementById("home-focus-card");
  if (!card) return;
  const studying = getStudyingGuests();
  // 라이브 중인 사람이 있으면 그 사람을, 아니면 혼자 공부 중인 사람을 따라 들어감
  const target =
    studying.find((g) => typeof g.livePartnerId === "number") || studying[0];
  const label = document.getElementById("home-focus-label");
  const time = document.getElementById("home-focus-time");
  const cta = document.getElementById("home-focus-cta-text");
  // 공부 중인 사람은 없고 타이머 설정 중인 친구가 있으면: 초록 카드로 '타이머 설정 중'
  const setupGuests = target ? [] : getSetupGuests();
  if (setupGuests.length) {
    const st =
      setupGuests.find(
        (g) =>
          typeof g.livePartnerId === "number" &&
          setupGuests.some((x) => x.memberId === g.livePartnerId),
      ) || setupGuests[0];
    joinTargetId = st.memberId;
    joinTargetSetup = true;
    card.classList.add("is-join");
    const names = setupGuests
      .map((g) => MEMBERS[g.memberId]?.name)
      .filter(Boolean);
    label.innerText =
      names.length > 1
        ? `지금 ${names.join(" · ")} 같이 타이머 설정 중이에요`
        : `지금 ${withSubjectGa(names[0])} 타이머 설정 중이에요`;
    time.classList.add("is-text");
    time.innerText = "타이머 설정 중";
    cta.innerText = "참가하기";
    return;
  }
  joinTargetSetup = false;
  if (!target) {
    if (joinTargetId !== null) {
      joinTargetId = null;
      card.classList.remove("is-join");
      time.classList.remove("is-text");
      label.innerText = "오늘 총 집중한 시간은";
      cta.innerText = "이어서 공부하기";
      renderHomeFocus();
    }
    return;
  }
  joinTargetId = target.memberId;
  card.classList.add("is-join");
  const names = studying.map((g) => MEMBERS[g.memberId]?.name).filter(Boolean);
  const isLive =
    studying.some((g) => typeof g.livePartnerId === "number") ||
    studying.length > 1;
  // 지금 공부 중인지 쉬는 중인지 함께 보여 줌
  const doing =
    target.activeState === "BREAK"
      ? "쉬는 중이에요"
      : target.activeState === "WORK"
        ? "공부 중이에요"
        : target.activeState === "RETURN"
          ? "관문 진행 중이에요"
          : "다음 세트 대기 중이에요";
  label.innerText = isLive
    ? `지금 ${names.join(" · ")} 라이브로 ${doing}`
    : `지금 ${withSubjectGa(names[0])} ${doing}`;
  const stepName =
    target.activeState === "WORK"
      ? `${target.session || 1}세션 집중`
      : target.activeState === "BREAK"
        ? `${target.session || 1}세션 쉬는 시간`
        : target.activeState === "RETURN"
          ? "관문 진행 중"
          : "다음 세트 대기 중";
  // 홈 카드는 평소(오늘 총 집중 시간)처럼 늘어나는 시간으로 보여 줌:
  // 남은 시간 대신, 친구가 지금 단계에서 공부(휴식)한 시간
  const stepTotal =
    target.activeState === "BREAK"
      ? BREAK_SEC
      : (target.session || 1) >= (target.totalSessions || totalSessions)
        ? LAST_WORK_SEC
        : WORK_SEC;
  const showClock =
    typeof target.timeLeft === "number" &&
    ["WORK", "BREAK"].includes(target.activeState);
  // 시간이 아닌 글자(대기 중 등)는 작은 글씨로 (큰 숫자 크기면 잘림)
  time.classList.toggle("is-text", !showClock);
  time.innerText = showClock
    ? fmtTime(Math.max(0, stepTotal - target.timeLeft))
    : target.activeState === "LIVE_LOBBY"
      ? "다음 세트 대기중"
      : stepName;
  cta.innerText = ["WORK", "BREAK"].includes(target.activeState)
    ? `참가하기 · ${stepName}`
    : "참가하기";
}

function onFocusCta() {
  if (joinTargetId !== null && joinTargetSetup) joinSetup(joinTargetId);
  else if (joinTargetId !== null) requestJoin(joinTargetId);
  else startStudy();
}

// ------------------------------------------
// 라이브 전환 요청: 공부 중인 친구에게 '라이브 공부로 전환할까요?'를 묻고,
// 친구가 수락하면 친구의 타이머 진행도 · 세션 설정 그대로 들어감
// ------------------------------------------
let joinReq = null; // 내가 보낸 요청 { to, id, at }
let joinAsk = null; // 내가 받은 요청 { from, id }
let joinAns = { to: null, id: 0, ok: false }; // 내 답
const handledJoinIds = new Set();
const JOIN_TIMEOUT_MS = 30000;

function requestJoin(id) {
  const g = guestOf(id);
  if (!g || !IN_SET_STATES.includes(g.activeState)) {
    startStudy();
    return;
  }
  joinReq = { to: id, id: Date.now(), at: Date.now() };
  const name = MEMBERS[id]?.name || "친구";
  // 받침 있는 이름은 '씅이의', 없는 이름은 '승주의'
  const code = name.charCodeAt(name.length - 1) - 0xac00;
  const whose =
    code >= 0 && code <= 11171 && code % 28 !== 0 ? `${name}이의` : `${name}의`;
  document.getElementById("join-wait-msg").innerText =
    `${whose} 수락을 기다리고 있어요...`;
  document.getElementById("join-wait-modal").style.display = "flex";
}

function cancelJoinRequest() {
  joinReq = null;
  document.getElementById("join-wait-modal").style.display = "none";
}

// 내가 보낸 요청의 답을 확인
function checkJoinAnswer() {
  if (!joinReq) return;
  const name = MEMBERS[joinReq.to]?.name || "친구";
  const target = guestOf(joinReq.to);
  if (!target || !IN_SET_STATES.includes(target.activeState)) {
    cancelJoinRequest();
    showToast(`${withSubjectGa(name)} 공부를 마쳤어요`);
    return;
  }
  // 같은 방(세트)의 누구든 답할 수 있음
  const ans = guests.find(
    (g) => g.joinAnsTo === myId && g.joinAnsId === joinReq.id,
  );
  if (ans) {
    const ok = ans.joinAnsOk === true;
    const to = joinReq.to;
    cancelJoinRequest();
    if (ok) joinLive(to);
    else
      showToast(
        `${withSubjectGa(name)} 라이브 신청을 거절했어요. 조금 이따가 다시 해봐요.`,
      );
    return;
  }
  if (Date.now() - joinReq.at > JOIN_TIMEOUT_MS) {
    cancelJoinRequest();
    showToast(`${MEMBERS[joinReq?.to]?.name || name}에게서 답이 없어요`);
  }
}

// 공부 중인 나에게 온 요청을 확인 → 팝업
function checkJoinAsk() {
  const modal = document.getElementById("join-ask-modal");
  if (!modal) return;
  if (joinAsk) {
    // 상대가 요청을 취소했거나, 이미 같은 방 친구가 대신 답한 경우 닫음
    // 같은 사람의 접속이 둘 이상이어도(예전 연결이 남은 경우) 요청을 보낸 접속이 있으면 유지
    const stillAsking = guests.some(
      (x) => x.memberId === joinAsk.from && x.joinReqId === joinAsk.id,
    );
    const answeredByMate =
      Array.isArray(guests) &&
      guests.some(
        (x) => x.joinAnsTo === joinAsk.from && x.joinAnsId === joinAsk.id,
      );
    if (!stillAsking || answeredByMate || !IN_SET_STATES.includes(state)) {
      handledJoinIds.add(joinAsk.id);
      joinAsk = null;
      modal.style.display = "none";
    }
    return;
  }
  if (!IN_SET_STATES.includes(state) || !Array.isArray(guests)) return;
  const mates = getLiveMateIds();
  const req = guests.find(
    (g) =>
      typeof g.memberId === "number" &&
      g.joinReqId &&
      !handledJoinIds.has(g.joinReqId) &&
      (g.joinReqTo === myId || mates.includes(g.joinReqTo)),
  );
  if (!req) return;
  // 같은 방 친구에게 온 요청은 그 친구가 답함 (나에게 온 것만 묻기)
  if (req.joinReqTo !== myId) return;
  joinAsk = { from: req.memberId, id: req.joinReqId };
  const name = MEMBERS[req.memberId]?.name || "친구";
  document.getElementById("join-ask-msg").innerText =
    `${withSubjectGa(name)} 같이 공부하고 싶어해요.\n라이브 공부로 전환할까요?`;
  modal.style.display = "flex";
}

function answerJoin(ok) {
  if (!joinAsk) return;
  const { from, id } = joinAsk;
  handledJoinIds.add(id);
  joinAsk = null;
  document.getElementById("join-ask-modal").style.display = "none";
  joinAns = { to: from, id, ok };
  if (my) {
    my.joinAnsTo = from;
    my.joinAnsId = id;
    my.joinAnsOk = ok;
  }
  if (ok && partnerId === null) {
    partnerId = from;
    partnerWasPresent = false;
    lastMateKey = "";
  }
}

// 친구가 진행 중인 세트 · 세션 · 단계로 바로 들어감
function joinLive(id) {
  const g = guestOf(id);
  if (!g || !IN_SET_STATES.includes(g.activeState)) {
    startStudy();
    return;
  }
  partnerId = id;
  partnerWasPresent = false;
  if (typeof g.totalSessions === "number") totalSessions = g.totalSessions;
  if (typeof g.setupFocus === "boolean") {
    focusSession = g.setupFocus;
    const t = document.getElementById("focus-session-toggle");
    if (t) t.checked = focusSession;
  }
  joinTargetId = null;
  if (g.activeState === "LIVE_LOBBY") {
    openLobby();
    return;
  }
  startSet({ keepPins: true, keepPartner: true });
  setStartedAt = g.setStartedAt || setStartedAt;
  setRev = g.setRev || setRev;
  followLock = Date.now() + 1500;
  jumpToPartnerStage(g);
}

// 혼자 공부하는데 누가 나를 따라 들어오면, 나도 그 친구와 라이브로 전환
// 혼자 타이머 설정 중인데 친구가 '참가하기'로 들어오면 그 친구와 같이 설정
function adoptSetupJoiner() {
  if (state !== "SETUP" || partnerId !== null) return;
  const joiner = getSetupGuests().find((g) => g.livePartnerId === myId);
  if (!joiner) return;
  partnerId = joiner.memberId;
  partnerWasPresent = false;
  switchScreen("screen-setup"); // 같이 쓰는 메모 칸 켜기
  showToast(`${withSubjectGa(MEMBERS[partnerId].name)} 참가했어요`);
}

function adoptJoiner() {
  if (partnerId !== null || !["WORK", "BREAK", "RETURN"].includes(state))
    return;
  const joiner = getStudyingGuests().find((g) => g.livePartnerId === myId);
  if (!joiner) return;
  partnerId = joiner.memberId;
  partnerWasPresent = false;
  if (state === "WORK") renderStudyRoom();
  if (state === "BREAK") renderBreakRoom();
  showToast(`${withSubjectGa(MEMBERS[partnerId].name)} 참가했어요`);
}

// "MM/DD HH:mm" 형식의 마지막 접속 시각을 "2시간 전" 형태로 변환
function fmtLastSeenRelative(str) {
  const m = /^(\d{2})\/(\d{2}) (\d{2}):(\d{2})$/.exec(str || "");
  if (!m) return str || "";
  const now = new Date();
  let t = new Date(now.getFullYear(), +m[1] - 1, +m[2], +m[3], +m[4]);
  if (t > now)
    t = new Date(now.getFullYear() - 1, +m[1] - 1, +m[2], +m[3], +m[4]);
  const min = Math.floor((now - t) / 60000);
  if (min < 1) return "방금 전";
  if (min < 60) return `${min}분 전`;
  if (min < 60 * 24) return `${Math.floor(min / 60)}시간 전`;
  return `${Math.floor(min / 1440)}일 전`;
}

// ==========================================
// 8. 시계, 세션 설정 & 협업 커서
// ==========================================
function getCityClock(tz) {
  const now = new Date();
  const h24 =
    parseInt(
      new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        hour: "numeric",
        hour12: false,
      }).format(now),
      10,
    ) % 24;
  const ampm = h24 >= 12 ? "오후" : "오전";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const min = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    minute: "2-digit",
  })
    .format(now)
    .padStart(2, "0");

  let label = "낮",
    emoji = "☀️",
    cls = "mood-day";
  if (h24 >= 6 && h24 < 11) {
    label = "아침";
    emoji = "🌅";
    cls = "mood-morning";
  } else if (h24 >= 17 && h24 < 21) {
    label = "저녁";
    emoji = "🌆";
    cls = "mood-evening";
  } else if (h24 >= 21 || h24 < 6) {
    label = "밤";
    emoji = "🌙";
    cls = "mood-night";
  }

  return {
    formatted: `${ampm} ${h12}:${min}`,
    label,
    emoji,
    cls,
    isNight: cls === "mood-night",
  };
}

function renderClocks() {
  const kr = getCityClock("Asia/Seoul");
  const hu = getCityClock("Europe/Budapest");

  const homeClock = document.getElementById("home-world-clock");
  if (homeClock) {
    homeClock.innerHTML = `
      <div class="home-clock-row ${kr.cls}"><span class="home-clock-city">서울</span><span class="home-clock-time">${kr.formatted.replace(":", ": ")}</span></div>
      <div class="home-clock-row ${hu.cls}"><span class="home-clock-city">부다페스트</span><span class="home-clock-time">${hu.formatted.replace(":", ": ")}</span></div>
    `;
  }

  renderHomeFocus();

  const miniClock = document.getElementById("header-mini-clocks");
  if (miniClock) {
    miniClock.innerHTML = `
      <span class="mini-clock-chip ${kr.isNight ? "night" : ""}">🇰🇷 ${kr.formatted}</span>
      <span class="mini-clock-chip ${hu.isNight ? "night" : ""}">🇭🇺 ${hu.formatted}</span>
    `;
  }
}

function clickProfile(id) {
  const studying = getStudyingGuests().find((g) => g.memberId === id);
  if (studying) {
    requestJoin(id);
    return;
  }
  if (getSetupGuests().some((g) => g.memberId === id)) {
    joinSetup(id);
    return;
  }
  if (id !== myId && getOnlineIds().has(id)) {
    partnerId = id;
    partnerWasPresent = false;
    openSetup();
  }
}

function startStudy() {
  // 누군가 이미 공부 중이면 타이머 설정 대신 라이브 전환 요청
  const studying = getStudyingGuests();
  if (studying.length) {
    const t =
      studying.find((g) => typeof g.livePartnerId === "number") || studying[0];
    requestJoin(t.memberId);
    return;
  }
  // 타이머 설정 중인 친구가 있으면 그 설정 화면으로 합류
  const setupGuests = getSetupGuests();
  if (setupGuests.length) {
    joinSetup(setupGuests[0].memberId);
    return;
  }
  const onlineFriend = MEMBERS.find(
    (m) => m.id !== myId && getOnlineIds().has(m.id),
  );
  partnerId = onlineFriend ? onlineFriend.id : null;
  partnerWasPresent = false;
  openSetup();
}

function openSetup() {
  state = "SETUP";
  setupGroupIds = new Set();
  // 새 타이머를 설정할 때는 최근 댓글도 지움 (이전 세트·쉬는 시간 댓글이 남지 않게)
  if (my) my.livePin = null;
  // 타이머 설정 화면에서는 최근(10분 안) 메모만
  collabSince = Date.now() - 10 * 60 * 1000;
  document.getElementById("figma-comment-input-box").style.display = "none";
  document.getElementById("figma-active-pin").style.display = "none";
  renderSessions();
  updateEndTime();
  switchScreen("screen-setup");
}

function renderSessions() {
  const listEl = document.getElementById("session-nodes-list");
  if (!listEl) return;
  let html = "";
  for (let i = 1; i <= totalSessions; i++) {
    const isLast = i === totalSessions;
    const body = isLast
      ? `30분 집중 + 30분 <span class="rest-red">자유 휴식</span>`
      : `25분 집중 + 5분 <span class="rest-green">간단한 휴식</span>`;
    const delBtn =
      i > 1 && !isLast
        ? `<button type="button" class="node-remove-btn" aria-label="세션 삭제" onclick="removeSession()"><svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>`
        : "";
    html += `<div class="session-node-card"><div class="session-top-pill">${i} 세션</div><div class="session-node-text">${body}</div>${delBtn}</div>`;
    if (!isLast) html += `<div class="session-connector-line"></div>`;
  }
  listEl.innerHTML = html;
  const addBtn = document.getElementById("btn-add-session");
  if (addBtn) addBtn.disabled = totalSessions >= 6;
}

function addSession() {
  if (totalSessions >= 6) return;
  totalSessions++;
  bumpSetupRev();
  renderSessions();
  updateEndTime();
}

function removeSession() {
  if (totalSessions <= 2) return;
  totalSessions--;
  bumpSetupRev();
  renderSessions();
  updateEndTime();
}

function fmtKoClock(date, timeZone) {
  const h24 =
    parseInt(
      new Intl.DateTimeFormat("en-US", {
        timeZone,
        hour: "numeric",
        hour12: false,
      }).format(date),
      10,
    ) % 24;
  const min = new Intl.DateTimeFormat("en-US", { timeZone, minute: "2-digit" })
    .format(date)
    .padStart(2, "0");
  return `${h24 >= 12 ? "오후" : "오전"} ${h24 % 12 || 12}:${min}`;
}

function updateEndTime() {
  const etaEl = document.getElementById("live-end-eta");
  if (!etaEl) return;
  const me = MEMBERS[myId] || MEMBERS[0];
  const end = new Date(Date.now() + totalSessions * 30 * 60000);
  etaEl.innerText = `${fmtKoClock(end, me.timeZone)} 종료 예정`;

  const other =
    me.timeZone === "Asia/Seoul"
      ? { label: "헝가리", timeZone: "Europe/Budapest" }
      : { label: "한국", timeZone: "Asia/Seoul" };
  // 다른 나라(한국 계정은 헝가리, 원영은 한국) 기준 시각은 작게 함께 표시
  const otherEl = document.getElementById("live-end-eta-other");
  if (otherEl) {
    otherEl.innerText = `${other.label} 시간 ${fmtKoClock(end, other.timeZone)}`;
  }
}

// 라이브 중 '대기방'(타이머 설정 · 쉬는 시간 · 다음 세트 대기방): 친구 커서와 메모가 보임
function isCollabState() {
  return ["SETUP", "BREAK", "LIVE_LOBBY"].includes(state) && partnerId !== null;
}

// 화면을 누른 위치를 친구에게 알림 (마우스든 손가락이든)
let myTap = { x: 50, y: 50, at: 0 };
const partnerTapSeen = new Map(); // 친구별 마지막으로 표시한 누른 위치

function initCursorTrack() {
  window.addEventListener(
    "pointerdown",
    (e) => {
      if (!isCollabState()) return;
      myTap = {
        x: Math.round((e.clientX / window.innerWidth) * 1000) / 10,
        y: Math.round((e.clientY / window.innerHeight) * 1000) / 10,
        at: Date.now(),
      };
      if (my) {
        my.tapX = myTap.x;
        my.tapY = myTap.y;
        my.tapAt = myTap.at;
      }
    },
    true,
  );
}

function showPartnerTap(x, y, partner) {
  const el = document.getElementById("partner-tap");
  if (!el || typeof x !== "number") return;
  el.style.left = `${x}%`;
  el.style.top = `${y}%`;
  el.style.setProperty("--tap-color", partner.color);
  el.hidden = false;
  el.classList.remove("ping");
  void el.offsetWidth; // 애니메이션 다시 시작
  el.classList.add("ping");
  clearTimeout(showPartnerTap.t);
  showPartnerTap.t = setTimeout(() => (el.hidden = true), 900);
}

// 라이브 중 타이머 설정 · 쉬는 시간: 빈 곳을 누르면 메모 입력
function onCollabBgClick(e) {
  if (!isCollabState()) return;
  // 버튼 · 토글 · 세션 카드 · 탭바 같은 기능을 누를 때는 메모 칸을 열지 않음
  if (
    e.target.closest?.(
      "button, input, label, select, textarea, canvas, a, [role='switch'], .figma-comment-input-box, .cheer-modal, .demo-dock, .lobby-arena, .focus-toggle-row, .session-node-card, .btn-add-session, .tab-bar, .break-seat, .live-pin",
    )
  )
    return;
  const box = document.getElementById("figma-comment-input-box");
  const inp = document.getElementById("figma-comment-input");
  pinPos = {
    x: Math.min(82, Math.max(8, (e.clientX / window.innerWidth) * 100)),
    y: Math.min(88, Math.max(12, (e.clientY / window.innerHeight) * 100)),
  };
  box.style.left = `${pinPos.x}%`;
  box.style.top = `${pinPos.y}%`;
  box.style.display = "flex";
  inp.value = "";
  togglePinDraw(false);
  setTimeout(() => inp.focus(), 10);
}

function onPinInputKey(e) {
  if (e.key === "Enter") {
    e.preventDefault();
    submitPin();
  } else if (e.key === "Escape")
    document.getElementById("figma-comment-input-box").style.display = "none";
}

function togglePinDraw(force) {
  const wrap = document.getElementById("pin-draw-wrap");
  const btn = document.getElementById("pin-draw-toggle");
  const open = typeof force === "boolean" ? force : wrap.hidden;
  wrap.hidden = !open;
  btn.setAttribute("aria-pressed", String(open));
  if (!open) pinPad.clear();
  // 그림 칸이 열리면 화면 아래로 넘치지 않게 위로 올림
  const box = document.getElementById("figma-comment-input-box");
  if (open && pinPos.y > 55) box.style.top = "55%";
}

function submitPin() {
  const text = document.getElementById("figma-comment-input").value.trim();
  const img = pinPad.toImage();
  document.getElementById("figma-comment-input-box").style.display = "none";
  togglePinDraw(false);
  if (!text && !img) return;
  const pin = {
    id: Date.now(),
    senderId: myId,
    screen: state,
    img,
    text,
    xPct: pinPos.x,
    yPct: pinPos.y,
  };
  pin.session = currentSession;
  pin.setRev = setRev;
  // 메모는 각자 자기 칸(my)에 저장 → 여럿이 동시에 남겨도 서로 덮어쓰지 않음
  if (my) my.livePin = pin;
  renderLivePins();
}

const SETUP_PIN_MS = 3 * 60 * 1000; // 타이머 설정 화면 메모는 3분 뒤 사라짐
// 나 · 친구의 최신 메모 1개씩 (이 화면 · 이 세션에 남긴 것만, 30분 지나면 숨김)
function getVisiblePin(id) {
  const g = id === myId ? my : guestOf(id);
  const pin = g?.livePin;
  if (!pin || (pin.screen || "SETUP") !== state) return null;
  // 타이머 설정: 이번 설정 차례(남긴 사람의 세트 번호가 그대로)에 남긴, 3분 안 메모만
  // 쉬는 시간 · 대기방: 같은 세트의 메모만
  // 메모 시각은 보낸 사람 폰의 시계로 찍힘 → 폰마다 시계가 몇 분씩 다를 수 있으므로
  // 보낸 사람의 '지금'(그 폰 시계를 따라 올라가는 신호 번호)과 비교해서 나이를 잼
  const senderNow = id !== myId && typeof g?.beat === "number" && g.beat > 1e9 ? g.beat * 1000 : Date.now();
  const age = senderNow - (pin.id || 0);
  if (state === "SETUP") {
    if (age > SETUP_PIN_MS) return null;
    if ((pin.setRev || 0) !== (g.setRev ?? setRev)) return null;
  }
  if (state !== "SETUP" && (pin.setRev || 0) !== setRev) return null;
  if (state === "BREAK" && pin.session !== currentSession) return null;
  if (Math.abs(age) > 30 * 60 * 1000) return null;
  return pin;
}

function renderLivePins() {
  const wrap = document.getElementById("live-pins");
  if (!wrap) return;
  // 라이브 방에 있는 모두(2명이든 3명이든)의 메모
  const mateIds = state === "SETUP" ? getSetupGroupIds() : getLiveMateIds();
  const ids =
    partnerId !== null ? [myId, ...new Set([partnerId, ...mateIds])] : [myId];
  const html = ids
    .map((id) => {
      const pin = getVisiblePin(id);
      if (!pin) return "";
      const sender = MEMBERS[id];
      const src =
        pin.img || (pin.strokes?.length ? strokesToImage(pin.strokes) : "");
      return `<div class="figma-comment-pin live-pin" style="left:${pin.xPct}%;top:${pin.yPct}%;">
        <span class="figma-pin-author" style="background:${sender.color}">${escapeHtml(sender.name)}</span>
        ${pin.text ? `<span class="figma-pin-text">${escapeHtml(pin.text)}</span>` : ""}
        ${src ? `<img class="figma-pin-drawing" src="${src}" alt="메모 그림" />` : ""}
      </div>`;
    })
    .join("");
  if (wrap.dataset.html !== html) {
    wrap.dataset.html = html;
    wrap.innerHTML = html;
  }
}

function clearLivePins() {
  if (my) my.livePin = null;
  renderLivePins();
}

function renderPin(pin) {
  if (!pin) return;
  const sender = MEMBERS[pin.senderId] || MEMBERS[0];
  const el = document.getElementById("figma-active-pin");
  document.getElementById("figma-pin-author").innerText = sender.name;
  document.getElementById("figma-pin-author").style.background = sender.color;
  document.getElementById("figma-pin-text").innerText = pin.text || "";
  const pinImg = document.getElementById("figma-pin-drawing");
  if (pinImg) {
    const src =
      pin.img || (pin.strokes?.length ? strokesToImage(pin.strokes) : "");
    pinImg.hidden = !src;
    if (src) pinImg.src = src;
  }
  el.style.left = `${pin.xPct}%`;
  el.style.top = `${pin.yPct}%`;
  el.style.display = "inline-flex";
}

function syncSetupCollab() {
  const partner = MEMBERS[partnerId];
  if (!partner) return;
  const cursorEl = document.getElementById("partner-live-cursor");
  const nameEl = document.getElementById("partner-cursor-name");
  const guest = guestOf(partnerId);

  // 휴대폰에는 마우스 커서가 없으므로 커서는 보여 주지 않고, 친구가 누른 위치만 잠깐 표시
  cursorEl.style.display = "none";
  // 같은 방 친구 모두의 누른 위치 표시
  const mateIds = new Set([
    partnerId,
    ...(state === "SETUP" ? getSetupGroupIds() : getLiveMateIds()),
  ]);
  roomGuests().forEach((g) => {
    if (!mateIds.has(g.memberId) || g.activeState !== state || !g.tapAt) return;
    if (partnerTapSeen.get(g.memberId) === g.tapAt) return;
    partnerTapSeen.set(g.memberId, g.tapAt);
    showPartnerTap(g.tapX, g.tapY, MEMBERS[g.memberId]);
  });

  renderLivePins();
  if (state === "SETUP") {
    // 같이 설정하던 친구가 먼저 '시작하기'를 누르면 설정 화면을 떠나므로,
    // 그 친구(세트 진행 중)는 그룹에 남겨 둬야 나머지가 따라 들어감
    const started = [...setupGroupIds].filter((id) => {
      const g = guestOf(id);
      return g && IN_SET_STATES.includes(g.activeState) && isGuestAlive(g);
    });
    setupGroupIds = new Set([...getSetupGroupIds(), ...started]);
    roomGuests()
      .filter((g) => g.memberId === partnerId || setupGroupIds.has(g.memberId))
      .forEach((g) => syncSetupFromPartner(g));
  }
}

// ==========================================
// 9. 집중 세션 & 일시정지(가로선 마커) & 불시검문
// ==========================================
let collabSince = 0; // 이 시각 이후에 남긴 메모만 보여 줌
let setStartedAt = 0; // 이번 세트를 시작한 시각
let setRev = 0; // 세트 번호 (라이브 따라가기용, 시계 대신 번호로 비교)

function startSet(opts = {}) {
  // 같이 타이머 설정 화면에 있던 친구가 아니면 혼자 공부로 시작 (온라인이기만 한 친구는 라이브로 묶지 않음)
  if (partnerId !== null && demoFriendId !== partnerId && !opts.keepPartner) {
    const pg = partnerGuest();
    if (!pg || !["SETUP", ...IN_SET_STATES].includes(pg.activeState))
      partnerId = null;
  }
  // 시작하기를 누르면 지난 라이브 메모는 지움 (나중에 다른 사람들이 라이브할 때 안 보이게)
  if (!opts.keepPins) clearLivePins();
  collabSince = Date.now();
  setStartedAt = Date.now();
  // 새 세트 번호는 같이 하는 모두(짝 · 타이머 설정 친구 · 라이브 친구)보다 크게
  // (한 명이라도 예전 세트 번호가 더 크면, 그 친구는 '새 세트'로 안 보고 안 따라와서 둘만 묶였음)
  const groupIds = new Set([partnerId, ...setupGroupIds, ...getLiveMateIds()]);
  const topRev = roomGuests()
    .filter((g) => groupIds.has(g.memberId))
    .reduce((m, g) => Math.max(m, g.setRev || 0), 0);
  setRev = Math.max(setRev, topRev) + 1;
  document.getElementById("figma-active-pin").style.display = "none";
  currentSession = 1;
  freeBreakLeft = FREE_BREAK_SEC;
  totalWorkSec = 0;
  pauseLogs = [];
  startWork();
}

function startWork() {
  state = "WORK";
  isPaused = false;
  switchScreen("screen-work");
  stopCam();
  // 친구들이 예전에 보낸 불시검문 신호는 무시 (안 그러면 세션 시작하자마자 카메라가 켜짐)
  checkTrigSeen = new Map(roomGuests().map((g) => [g.memberId, g.checkTrigger?.id || 0]));

  renderStepBlocks("session-step-blocks", "WORK");
  renderStudyRoom();

  const pauseBox = document.getElementById("pause-reason-box");
  pauseBox.style.display = "none";
  pauseBox.dataset.partnerPaused = "false";
  document.getElementById("btn-pause-toggle").style.display = "flex";

  activeWorkSec = currentSession === totalSessions ? LAST_WORK_SEC : WORK_SEC;
  timeLeft = activeWorkSec;
  lastWallTime = Date.now();
  checksDone = 0;
  missCount = 0;
  pauseCount = 0;
  sessionEvents = [];

  // 불시검문 3번: 세션을 세 구간으로 나눠 구간마다 무작위 시점 (매번 달라짐, 처음·끝 1분 제외)
  checkPoints = randomCheckPoints(activeWorkSec);
  lastCheckEndLeft = Infinity;

  document.getElementById("work-timer").innerText = fmtTime(timeLeft);
  updateWorkBadges();
}

// 고스트(친구의 지난 공부 기록)는 하루(24시간)가 지나면 스터디룸에서 사라짐
const GHOST_MAX_MIN = 24 * 60;

// 고스트 기록이 몇 분 전 것인지 (저장 시각이 없으면 마지막 접속 시각으로 대신)
function ghostAgeMin(id) {
  const savedAt = getShadows()[id]?.savedAt;
  if (typeof savedAt === "number") return (Date.now() - savedAt) / 60000;
  const seen = shared?.lastSeen?.[id] || DEFAULT_LAST_SEEN[id];
  const m = /^(\d{2})\/(\d{2}) (\d{2}):(\d{2})$/.exec(seen || "");
  if (!m) return Infinity;
  const now = new Date();
  let t = new Date(now.getFullYear(), +m[1] - 1, +m[2], +m[3], +m[4]);
  if (t > now)
    t = new Date(now.getFullYear() - 1, +m[1] - 1, +m[2], +m[3], +m[4]);
  return (now - t) / 60000;
}

function fmtAgo(min) {
  if (min < 1) return "방금 전";
  if (min < 60) return `${Math.floor(min)}분 전`;
  if (min < 1440) return `${Math.floor(min / 60)}시간 전`;
  return `${Math.floor(min / 1440)}일 전`;
}

// 스터디룸에 앉는 사람: 나 + (같이 접속한 친구) 또는 (하루 안에 기록을 남긴 친구 고스트)
// 자리 종류: 나 / 함께 공부 중(라이브) / 온라인이지만 아직 안 들어옴(반투명) / 고스트(지난 기록)
// 라이브 중: 나 · 함께 공부 중(불투명) · 온라인인데 아직 안 들어옴(반투명)만 — 고스트는 숨김
// 혼자 공부: 나 · 온라인 대기(반투명) · 하루 안에 기록이 있는 친구의 고스트
function seatKind(id) {
  if (id === myId) return "me";
  const mates = getLiveMateIds();
  if (mates.includes(id)) return "mate";
  if (getOnlineIds().has(id)) return "away";
  if (mates.length > 0) return null;
  if (ghostAgeMin(id) < GHOST_MAX_MIN) return "ghost";
  return null;
}

function getStudyRoomMembers() {
  return MEMBERS.filter((m) => seatKind(m.id) !== null);
}

function renderStudyRoom() {
  const stage = document.getElementById("study-room-stage");
  if (!stage) return;
  const visible = getStudyRoomMembers();
  stage.dataset.seats = String(visible.length);
  stage.classList.toggle("two-seats", visible.length === 2);

  stage.innerHTML = visible
    .map((m) => {
      const kind = seatKind(m.id);
      const isGhost = kind === "ghost";
      const isAway = kind === "away";
      const fillBg = isGhost
        ? "linear-gradient(180deg, #C4B5FD 0%, #8B5CF6 100%)"
        : m.color;
      // 이름은 표시하지 않고, 고스트는 몇 시간 전 기록인지, 온라인 대기자는 '온라인'
      const label = isGhost
        ? fmtAgo(ghostAgeMin(m.id))
        : isAway
          ? "온라인"
          : "";
      const bubble = isAway
        ? `${withSubject(m.name)} 아직 안 들어왔어요`
        : `${withSubject(m.name)} 공부하는 중...`;

      return `
      <div class="room-seat-card ${isGhost ? "is-ghost" : isAway ? "is-away" : "is-live"}" id="seat-card-${m.id}" style="--char-accent:${m.color};">
        <div class="speech-bubble" id="speech-bubble-${m.id}">${bubble}</div>
        <div class="seat-main-row">
          <div class="char-desk-unit">
            <img class="char-img char-m${m.id}" src="${isGhost ? m.ghostChar : m.char}" alt="${m.name} 캐릭터" draggable="false" />
          </div>
          <div class="vertical-gauge-track" id="v-gauge-track-${m.id}">
            <div class="vertical-gauge-fill" id="v-gauge-fill-${m.id}" style="background:${fillBg};"></div>
          </div>
        </div>
        <div class="seat-meta"><div class="seat-name">${label}</div></div>
      </div>
    `;
    })
    .join("");
}

function tickTimers() {
  const now = Date.now();
  // 화면을 벗어나 있는 동안(다른 앱/탭으로 이동, 화면 꺼짐)은 집중·휴식 타이머를 멈춤
  if (document.hidden && (state === "WORK" || state === "BREAK")) {
    lastWallTime = now;
    return;
  }
  const realSec = Math.floor((now - lastWallTime) / 1000);
  if (realSec < 1) return;
  lastWallTime += realSec * 1000;

  if (state === "WORK") {
    if (isPaused) {
      const byPartner =
        document.getElementById("pause-reason-box")?.dataset.partnerPaused ===
        "true";
      const delta = realSec * timeSpeed;
      pauseSec += delta;
      if (!byPartner) freeBreakLeft = Math.max(0, freeBreakLeft - delta);
      const el = document.getElementById("paused-elapsed-sec");
      if (el) el.innerText = pauseSec;
      updateWorkBadges();
      return;
    }

    const step = Math.min(realSec * timeSpeed, timeLeft);
    timeLeft -= step;
    totalWorkSec += step;
    addTodayFocus(step);
    renderHomeFocus();
    document.getElementById("work-timer").innerText = fmtTime(timeLeft);

    if (
      checksDone < 3 &&
      timeLeft > 0 &&
      timeLeft <= checkPoints[checksDone] &&
      camMode === "OFF" &&
      checkGapOk()
    ) {
      startCheck(false);
    }

    if (timeLeft <= 0) {
      // 세션이 끝날 때까지 얼굴이 확인되지 않은 검문은 '집중 실패'로 기록
      if (camMode === "RANDOM_CHECK" && !faceDetected && !checkMissRecorded)
        recordCheckResult(false);
      saveShadowEvents();
      if (currentSession >= totalSessions) {
        if (getYellowCards() >= 2) enterGate(true);
        else {
          partnerId !== null ? openLobby() : openComplete();
        }
      } else {
        openBreak();
      }
    }
  } else if (state === "BREAK") {
    timeLeft = Math.max(0, timeLeft - realSec * timeSpeed);
    document.getElementById("break-timer").innerText = fmtTime(timeLeft);
    if (timeLeft <= 0) {
      closeMsgPopup();
      closeCheerComposer();
      if (getYellowCards() >= 2) enterGate(true);
      else if (focusSession) skipGateForFocus();
      else enterGate(false);
    }
  } else if (state === "COMPLETE" || state === "LIVE_LOBBY") {
    if (freeBreakLeft > 0)
      freeBreakLeft = Math.max(0, freeBreakLeft - realSec * timeSpeed);
    const id =
      state === "LIVE_LOBBY"
        ? "lobby-free-break-timer"
        : "free-break-live-timer";
    const el = document.getElementById(id);
    if (el) el.innerText = fmtTime(freeBreakLeft);
  }
}

// 가로 게이지 채움 폭: 아주 조금 찼을 때도 양 끝이 같은 둥근 모양이 되도록 최소 폭 = 게이지 높이
function gaugeWidth(pct) {
  const p = Math.max(0, Math.min(100, pct));
  return p > 0 ? `max(var(--gauge-h), ${p}%)` : "0";
}

function addTrackDot(memberId, pct, color, title, customId = "") {
  const track = document.getElementById(`v-gauge-track-${memberId}`);
  if (!track) return;
  const dot = document.createElement("div");
  if (customId) dot.id = customId;
  dot.className = "vertical-check-dot";
  dot.style.left = `${Math.min(96, Math.max(4, pct))}%`;
  dot.style.background = color;
  dot.title = title;
  track.appendChild(dot);
}

function addPauseLine(memberId, pct, title) {
  const track = document.getElementById(`v-gauge-track-${memberId}`);
  if (!track) return;
  const line = document.createElement("div");
  line.className = "vertical-pause-line";
  line.style.left = `${Math.min(96, Math.max(4, pct))}%`;
  line.title = title;
  track.appendChild(line);
}

// 라이브 일시정지: 둘 다 '집중 재개'를 눌러야(2/2) 다시 시작
// 일시정지마다 번호(pauseId)를 붙여서, 이미 같이 재개한 일시정지 때문에 다시 멈추지 않게 함
let resumeReady = false;
let lastCheckEventsKey = "";
let activePauseId = 0; // 지금 진행 중인 일시정지 번호
let lastResumedPauseId = 0; // 마지막으로 재개를 마친 일시정지 번호

function resetResumeUI() {
  resumeReady = false;
  const total = partnerId !== null ? 1 + getLiveMateIds().length : 1;
  updateResumeButton(0, total);
}

// 일시정지 신청자 카드: 프로필(사진 · 색) + 이름 + 사유
function showPauseRequester(member, reason) {
  const av = document.getElementById("pause-avatar");
  if (av) av.style.cssText = avatarStyle(member);
  document.getElementById("pause-requester").innerText = member.name;
  document.getElementById("pause-reason-text").innerText =
    reason || "사유 없음";
}

// 일시정지: 먼저 사유를 적고 '일시정지'를 누르면 멈춤 (사유는 라이브 친구에게도 보임)
let pauseReason = "";

function showPauseStep(step) {
  document.getElementById("pause-step-reason").hidden = step !== "reason";
  document.getElementById("pause-step-paused").hidden = step !== "paused";
}

function pauseWork() {
  if (isPaused) return;
  const box = document.getElementById("pause-reason-box");
  box.dataset.partnerPaused = "false";
  box.style.display = "flex";
  showPauseStep("reason");
  const inp = document.getElementById("pause-reason-input");
  inp.value = "";
  setTimeout(() => inp.focus(), 30);
}

function cancelPause() {
  if (isPaused) return;
  document.getElementById("pause-reason-box").style.display = "none";
}

function confirmPause() {
  if (isPaused) return;
  pauseReason =
    document.getElementById("pause-reason-input").value.trim() || "사유 없음";
  isPaused = true;
  pauseSec = 0;
  lastWallTime = Date.now();
  activePauseId = Date.now();
  resetResumeUI();

  const box = document.getElementById("pause-reason-box");
  box.dataset.partnerPaused = "false";
  document.getElementById("btn-pause-toggle").style.display = "none";
  box.style.display = "flex";
  showPauseStep("paused");
  document.getElementById("paused-elapsed-sec").innerText = "0";
  showPauseRequester(MEMBERS[myId], pauseReason);

  addPauseLine(
    myId,
    ((activeWorkSec - timeLeft) / activeWorkSec) * 100,
    "일시정지 구간",
  );
}

function syncPartnerPause(name, pauseId, reason, memberId) {
  if (isPaused) return;
  isPaused = true;
  pauseSec = 0;
  lastWallTime = Date.now();
  activePauseId = pauseId || Date.now();
  resetResumeUI();

  const box = document.getElementById("pause-reason-box");
  box.dataset.partnerPaused = "true";
  document.getElementById("btn-pause-toggle").style.display = "none";
  box.style.display = "flex";
  showPauseStep("paused");
  document.getElementById("paused-elapsed-sec").innerText = "0";
  showPauseRequester(
    MEMBERS[memberId ?? partnerId] || { name, color: "#969594", id: -1 },
    reason,
  );

  addPauseLine(
    memberId ?? partnerId,
    ((activeWorkSec - timeLeft) / activeWorkSec) * 100,
    `${name} 일시정지`,
  );
}

function clearPartnerPause() {
  isPaused = false;
  lastWallTime = Date.now();
  const box = document.getElementById("pause-reason-box");
  box.dataset.partnerPaused = "false";
  box.style.display = "none";
  document.getElementById("btn-pause-toggle").style.display = "flex";
}

function resumeWork() {
  // 라이브: 내 준비만 표시하고, 친구도 누르면(2/2) 같이 재개
  if (partnerId !== null && isPaused) {
    resumeReady = true;
    checkLiveResume();
    return;
  }
  finishResume();
}

function checkLiveResume() {
  if (!isPaused || partnerId === null) return;
  const mates = getLiveMateIds();
  // 친구가 준비됐거나, 이미 재개했으면(내가 마지막으로 누른 경우) 준비된 것으로 봄
  const isReady = (id) => {
    if (id === demoFriendId) return true;
    const g = guestOf(id);
    if (!g || !isGuestAlive(g)) return true; // 나간 사람 · 응답 없는 사람은 기다리지 않음
    return (
      g.resumeReadyId === activePauseId ||
      g.lastResumedPauseId === activePauseId ||
      (g.isPaused === false && g.pauseId !== activePauseId)
    );
  };
  const total = 1 + mates.length;
  const readyMates = mates.filter(isReady).length;
  const count =
    (resumeReady ? 1 : 0) +
    (resumeReady
      ? readyMates
      : mates.filter((id) => {
          const g = guestOf(id);
          return id !== demoFriendId && g?.resumeReadyId === activePauseId;
        }).length);
  updateResumeButton(Math.min(total, count), total);
  if (resumeReady && readyMates === mates.length) finishResume();
}

function updateResumeButton(count, total) {
  const btn = document.getElementById("btn-resume");
  if (!btn) return;
  if (resumeReady) {
    btn.disabled = true;
    btn.innerText = `기다리는 중이에요... ${count}/${total}`;
  } else {
    btn.disabled = false;
    btn.innerText =
      total > 1 ? `집중 재개하기 ${count}/${total}` : "집중 재개하기";
  }
}

function finishResume() {
  lastResumedPauseId = activePauseId;
  const box = document.getElementById("pause-reason-box");
  if (box.dataset.partnerPaused === "true") {
    clearPartnerPause();
    resetResumeUI();
    return;
  }

  const reason = pauseReason || "사유 없음";
  isPaused = false;
  lastWallTime = Date.now();
  pauseCount++;
  pauseLogs.push({ session: currentSession, seconds: pauseSec, reason });

  box.style.display = "none";
  document.getElementById("btn-pause-toggle").style.display = "flex";
  resetResumeUI();
  updateWorkBadges();
}

function startCheck(fromPartner = false, force = false) {
  if (camMode !== "OFF" || isPaused) return;
  faceDetected = false;

  // 라이브: 내 검문 신호를 내 칸(my)에 올림 → 같은 방 친구들도 같이 검문
  // (데모 '집중 확인' 버튼은 force: 친구 쪽의 최소 간격 · 3번 제한을 무시하고 무조건 같이 켬)
  if (partnerId !== null && !fromPartner && my) {
    my.checkTrigger = { id: Date.now(), setRev, session: currentSession, force };
  }

  checkMissRecorded = false;
  facePresentFrames = 0;
  startCam("RANDOM_CHECK", "");
  clearTimeout(camTimer);
  // 검문은 얼굴이 확인될 때까지 계속됨 (시간이 지났다고 카메라를 끄지 않음)
  // 대신 인식이 시작되고 10초 안에 자리에 없으면 '집중 실패'로 한 번 기록해 둠
  onCamReady(() => {
    clearTimeout(camTimer);
    camTimer = setTimeout(() => {
      if (camMode === "RANDOM_CHECK" && !faceDetected) {
        recordCheckResult(false);
        const prompt = document.getElementById("cam-prompt");
        if (prompt)
          prompt.innerText = "자리를 비웠어요 · 돌아오면 검문이 끝나요";
      }
    }, 10000);
  });
}

let checkMissRecorded = false; // 이번 검문에서 이미 실패로 기록했는지
// 검문이 끝나고 다음 검문까지 최소 간격 (타이머 기준 초) — 끝나자마자 카메라가 다시 켜지지 않게
const CHECK_GAP_SEC = 3 * 60;
let lastCheckEndLeft = Infinity; // 마지막 검문이 끝났을 때의 남은 시간
function checkGapOk() {
  return (
    timeLeft <= lastCheckEndLeft - Math.min(CHECK_GAP_SEC, activeWorkSec * 0.1)
  );
}

function recordCheckResult(passed) {
  checksDone++;
  if (my) my.lastCheckPassed = passed;
  const pct = ((activeWorkSec - timeLeft) / activeWorkSec) * 100;
  if (passed) {
    sessionEvents.push({
      pct: Math.round(pct),
      type: "PASS",
      label: "불시 검문 통과",
    });
    addTrackDot(myId, pct, "#10B981", "불시 검문 통과");
  } else {
    checkMissRecorded = true;
    missCount++;
    sessionEvents.push({
      pct: Math.round(pct),
      type: "MISS",
      label: "불시 검문 이탈",
    });
    addTrackDot(myId, pct, "#FF4D4D", "불시 검문 이탈");
  }
  updateWorkBadges();
}

function triggerCheckNow() {
  // 데모 버튼: 횟수와 상관없이 바로 검문 (라이브면 같은 방 모두 같이)
  if (state === "WORK" && !isPaused) startCheck(false, true);
}

// 얼굴이 확인되면(또는 패스 버튼) 검문을 끝냄
function finishCheck() {
  clearTimeout(camTimer);
  // 불시검문 중이 아닐 때 늦게 도착한 호출은 무시 (관문 카메라를 끄거나 실패로 세지 않게)
  if (camMode !== "RANDOM_CHECK") return;
  stopCam();
  lastCheckEndLeft = timeLeft;
  // 10초 안에 안 돌아와서 이미 실패로 기록했다면 다시 세지 않음
  if (!checkMissRecorded) recordCheckResult(true);
}

// ==========================================
// 10. 5분 휴식 & 메시지/도형 전송
// ==========================================
function openBreak() {
  state = "BREAK";
  stopCam();
  switchScreen("screen-break");
  renderStepBlocks("break-step-blocks", "BREAK");
  closeCheerComposer();

  const cards = getYellowCards();
  const vBox = document.getElementById("verdict-box");
  const rBtn = document.getElementById("btn-retry-session");
  vBox.style.display = cards >= 2 ? "block" : "none";
  rBtn.style.display = cards >= 2 ? "block" : "none";
  if (cards >= 2) vBox.innerText = `레드카드 (옐로카드 ${cards}장)`;

  // 혼자(고스트와) 공부할 때만 지난번에 받은 응원을 보여 줌. 라이브 중엔 아껴 둠
  breakInbox = partnerId === null ? takeCheersForMe(currentSession) : [];
  cheersSentThisBreak = new Set();
  cheerViewIdx = 0;
  renderBreakRoom();
  showNextCheer();

  timeLeft = BREAK_SEC;
  lastWallTime = Date.now();
  document.getElementById("break-timer").innerText = fmtTime(timeLeft);
}

// ------------------------------------------
// 응원 메시지: 내가 n세션 쉬는 시간에 친구에게 쓰면,
// 그 친구가 다음에 공부할 때 n세션 쉬는 시간에 보임 (보고 나면 지워짐)
// shared.cheers["받는사람 id"]["세션 번호"] = [{ from, msg, shape, at }]
// ------------------------------------------
let breakInbox = [];
let cheerTargetId = null;
let cheersSentThisBreak = new Set(); // 쉬는 시간마다 친구 한 명에게 한 번만

// 보낸 사람마다 가장 최근 1개만 남기고, 받은 메시지는 보여 준 뒤 지움
function latestPerSender(list) {
  const byFrom = new Map();
  list.forEach((c) => {
    const prev = byFrom.get(c.from);
    if (!prev || (c.at || 0) >= (prev.at || 0)) byFrom.set(c.from, c);
  });
  return [...byFrom.values()];
}

function takeCheersForMe(sessionNo) {
  const box = cheersStore?.[String(myId)];
  const list = box?.[String(sessionNo)];
  if (!Array.isArray(list) || !list.length) return [];
  const copy = latestPerSender(JSON.parse(JSON.stringify(list)));
  delete box[String(sessionNo)];
  return copy;
}

// 이번 세션(나) / 친구의 같은 세션(가장 최근 기록) 불시검문 결과
// → { checked: 검문 횟수, misses: 실패 횟수 }  기록이 없으면 null
function getCheckSummary(id) {
  if (id === myId) {
    const events = sessionEvents.filter(
      (ev) => ev.type === "PASS" || ev.type === "MISS",
    );
    return { checked: events.length, misses: missCount };
  }
  // 라이브: 같은 방 친구는 지금 이 세트 · 이 세션의 실제 결과 (지난 기록 X)
  if (partnerId !== null && getLiveMateIds().includes(id)) {
    const lc = guestOf(id)?.lastCheck;
    if (lc && lc.setRev === setRev && lc.session === currentSession)
      return { checked: lc.checked || 0, misses: lc.misses || 0 };
    return { checked: 0, misses: 0 };
  }
  const rec = getShadows()[id]?.bySession?.[String(currentSession)];
  if (!rec) return null;
  const events = ghostSessionEvents(id).filter(
    (ev) => ev.type === "PASS" || ev.type === "MISS",
  );
  return {
    checked: events.length,
    misses: events.filter((ev) => ev.type === "MISS").length,
  };
}

function getMissCount(id) {
  return getCheckSummary(id)?.misses || 0;
}

function renderBreakRoom() {
  const room = document.getElementById("break-room");
  if (!room) return;
  // 라이브 중에는 같이 참여한 사람만 표시 (실제로 들어온 친구가 없으면 혼자 공부 화면)
  const mates = getLiveMateIds();
  const isLive = partnerId !== null && mates.length > 0;
  const seats = isLive
    ? MEMBERS.filter((m) => m.id === myId || mates.includes(m.id))
    : MEMBERS;
  room.dataset.seats = String(seats.length);
  room.innerHTML = seats
    .map((m) => {
      const isMe = m.id === myId;
      // 혼자 공부 중에는 친구는 쉐도우(보라색) 캐릭터로
      const summary = getCheckSummary(m.id);
      const misses = summary?.misses || 0;
      // 실패가 있으면 횟수, 검문을 받고 모두 통과했으면 '모두 통과', 검문 기록이 없으면 '기록 없음'
      const status =
        misses > 0
          ? `집중 ${misses}회 실패!`
          : summary?.checked
            ? "모두 통과"
            : "기록 없음";
      const statusCls =
        misses > 0 ? "is-miss" : summary?.checked ? "" : "is-none";
      const bubble = "";
      const sent = cheersSentThisBreak.has(m.id);
      const cta = isLive
        ? ""
        : isMe
          ? `<span class="break-cta-space" aria-hidden="true"></span>`
          : `<button type="button" class="break-cta" ${sent ? "disabled" : ""} onclick="openCheerComposer(${m.id})" aria-label="${m.name}에게 응원 메시지 쓰기">${sent ? "보냈어요" : "응원 보내기"}</button>`;
      return `
      <div class="break-col">
        <div class="break-seat ${isMe ? "is-me" : "is-friend"} ${cheerTargetId === m.id ? "is-selected" : ""}">
          <img class="break-char" src="${!isLive && !isMe ? m.ghostChar : m.char}" alt="${m.name} 캐릭터" draggable="false" />
          <span class="break-status ${statusCls}">${status}</span>
          ${bubble}
        </div>
        ${cta}
      </div>`;
    })
    .join("");

  const hint = document.getElementById("break-room-hint");
  if (hint) hint.hidden = isLive || cheerTargetId !== null;
  const liveHint = document.getElementById("break-live-hint");
  if (liveHint) liveHint.hidden = !isLive;
}

// 받은 응원 메시지를 한 개씩 모달로
let cheerViewIdx = 0;

function showNextCheer() {
  const modal = document.getElementById("cheer-view-modal");
  if (!modal) return;
  const c = breakInbox[cheerViewIdx];
  if (!c) {
    modal.hidden = true;
    return;
  }
  const from = MEMBERS[c.from];
  document.getElementById("cheer-view-char").src = from?.char || "";
  document.getElementById("cheer-view-title").innerText =
    `${from?.name || "친구"}의 응원 메시지`;
  const at = new Date(c.at || Date.now());
  const when = `${at.getMonth() + 1}월 ${at.getDate()}일 ${at.getHours()}시 ${at.getMinutes()}분에 남긴 메시지예요`;
  document.getElementById("cheer-view-count").innerText =
    breakInbox.length > 1
      ? `${when} · ${cheerViewIdx + 1}/${breakInbox.length}`
      : when;
  document.getElementById("cheer-view-msg").innerText = c.msg || "";
  const imgEl = document.getElementById("cheer-view-drawing");
  const oldStrokes = c.strokes || (c.shape?.length ? [c.shape] : []);
  const src = c.img || (oldStrokes.length ? strokesToImage(oldStrokes) : "");
  imgEl.hidden = !src;
  if (src) imgEl.src = src;
  modal.hidden = false;
}

function closeCheerView() {
  cheerViewIdx++;
  showNextCheer();
}

function drawShapeThumb(cnv, pts) {
  const ctx = cnv.getContext("2d");
  ctx.clearRect(0, 0, cnv.width, cnv.height);
  const box = { x: 4, y: 4, w: cnv.width - 8, h: cnv.height - 8 };
  ctx.beginPath();
  pts.forEach((pt, i) => {
    const { x, y } = fitShapePoint(pt, box);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = "#3238B6";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
}

function escapeHtml(str) {
  return String(str).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}

function openCheerComposer(id) {
  if (cheersSentThisBreak.has(id)) return;
  cheerTargetId = id;
  const box = document.getElementById("cheer-modal");
  document.getElementById("cheer-title").innerText =
    `${MEMBERS[id].name}에게 응원 메시지`;
  document.getElementById("my-break-msg-input").value = "";
  clearDrawPad();
  box.hidden = false;
  renderBreakRoom();
  setTimeout(() => document.getElementById("my-break-msg-input")?.focus(), 30);
}

function closeCheerComposer() {
  cheerTargetId = null;
  const box = document.getElementById("cheer-modal");
  if (box) box.hidden = true;
  if (state === "BREAK") renderBreakRoom();
}

function closeMsgPopup() {
  document.getElementById("friend-msg-popup").style.display = "none";
}

// ------------------------------------------
// 그림판 (획 단위로 저장, 좌표는 280 x 160 기준)
// ------------------------------------------
function makeDrawPad(canvasId) {
  const pad = { strokes: [], clear() {} };
  const cnv = document.getElementById(canvasId);
  if (!cnv) return pad;
  const ctx = cnv.getContext("2d");
  let drawing = false;
  const getPos = (e) => {
    const r = cnv.getBoundingClientRect();
    const t = e.touches ? e.touches[0] : e;
    return {
      x: ((t.clientX - r.left) * cnv.width) / r.width,
      y: ((t.clientY - r.top) * cnv.height) / r.height,
    };
  };
  const start = (e) => {
    e.preventDefault();
    drawing = true;
    const p = getPos(e);
    pad.strokes.push([p]);
    ctx.strokeStyle = "#3238B6";
    ctx.lineWidth = 4 * (cnv.width / 280);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    // 점만 찍어도 보이게
    ctx.lineTo(p.x + 0.01, p.y);
    ctx.stroke();
  };
  const move = (e) => {
    if (!drawing) return;
    e.preventDefault();
    const p = getPos(e);
    pad.strokes[pad.strokes.length - 1].push(p);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };
  const end = () => (drawing = false);
  cnv.addEventListener("mousedown", start);
  cnv.addEventListener("mousemove", move);
  window.addEventListener("mouseup", end);
  cnv.addEventListener("touchstart", start, { passive: false });
  cnv.addEventListener("touchmove", move, { passive: false });
  cnv.addEventListener("touchend", end);
  pad.clear = () => {
    pad.strokes = [];
    ctx.clearRect(0, 0, cnv.width, cnv.height);
  };
  // 그린 그림을 그대로 PNG 이미지로 (점 좌표를 저장해서 다시 그리지 않음)
  // 화면에는 140 x 80 크기로만 보이므로 절반 크기(280 x 160)로 줄여서 보냄
  // (원본 그대로면 그림이 수십~수백 KB라 휴대폰 데이터에서 친구에게 잘 안 넘어갈 수 있음)
  pad.toImage = () => {
    if (!pad.strokes.length) return "";
    const small = document.createElement("canvas");
    small.width = Math.round(cnv.width / 2);
    small.height = Math.round(cnv.height / 2);
    small.getContext("2d").drawImage(cnv, 0, 0, small.width, small.height);
    return small.toDataURL("image/png");
  };
  return pad;
}

// 너무 촘촘한 점은 줄이고 정수로 반올림 (모양은 그대로, 용량은 작게)
function simplifyStroke(stroke) {
  const out = [];
  stroke.forEach((p) => {
    const q = { x: Math.round(p.x), y: Math.round(p.y) };
    const last = out[out.length - 1];
    if (!last || Math.hypot(q.x - last.x, q.y - last.y) >= 3) out.push(q);
  });
  const tail = stroke[stroke.length - 1];
  if (tail && out.length)
    out.push({ x: Math.round(tail.x), y: Math.round(tail.y) });
  return out;
}

// 받은 그림 그리기: 그린 사람의 그림판(280 x 160) 비율 그대로
function drawStrokes(cnv, strokes) {
  const ctx = cnv.getContext("2d");
  ctx.clearRect(0, 0, cnv.width, cnv.height);
  const box = { x: 0, y: 0, w: cnv.width, h: cnv.height };
  const s = Math.min(cnv.width / 280, cnv.height / 160);
  ctx.strokeStyle = "#3238B6";
  ctx.lineWidth = Math.max(1.5, 4 * s);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  (strokes || []).forEach((st) => {
    if (!st?.length) return;
    ctx.beginPath();
    st.forEach((pt, i) => {
      const { x, y } = fitShapePoint(pt, box);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    if (st.length === 1) {
      const { x, y } = fitShapePoint(st[0], box);
      ctx.lineTo(x + 0.1, y);
    }
    ctx.stroke();
  });
}

let cheerPad = { strokes: [], clear() {}, toImage: () => "" };
let pinPad = { strokes: [], clear() {}, toImage: () => "" };

// 예전 방식(점 좌표)으로 저장된 그림을 이미지로 바꿔서 보여 줌
function strokesToImage(strokes) {
  const c = document.createElement("canvas");
  c.width = 560;
  c.height = 320;
  drawStrokes(c, strokes);
  return c.toDataURL("image/png");
}

function initDrawPad() {
  cheerPad = makeDrawPad("shape-draw-canvas");
  pinPad = makeDrawPad("pin-draw-canvas");
}

function clearDrawPad() {
  cheerPad.clear();
}

function sendCheer() {
  if (cheerTargetId === null || cheersSentThisBreak.has(cheerTargetId)) return;
  const msg = document.getElementById("my-break-msg-input").value.trim();
  if (!msg && !cheerPad.strokes.length) return;

  // 글 없이 그림만 보내면 글은 비워 둠 (임의 문구를 넣지 않음)
  const finalMsg = msg;
  // 그린 그림은 PNG 이미지 그대로 보냄
  const img = cheerPad.toImage();
  const shape = [];
  const toId = cheerTargetId;

  if (cheersStore) {
    // 받는 친구의 같은 세션 쉬는 시간에 보이도록 보관
    const to = String(toId);
    const ses = String(currentSession);
    if (!cheersStore[to]) cheersStore[to] = {};
    // 같은 친구에게 같은 세션 메시지는 최근 1개만 보관 (예전 것은 지움)
    const prev = Array.isArray(cheersStore[to][ses])
      ? cheersStore[to][ses]
      : [];
    cheersStore[to][ses] = prev
      .filter((c) => c.from !== myId)
      .concat([{ from: myId, msg: finalMsg, img, at: Date.now() }]);

    // 내 그림은 관문 두뇌체조(양손 따라 그리기) 도형으로도 계속 쓰임
    if (shared.shadows && shape.length) {
      if (!shared.shadows[myId])
        shared.shadows[myId] = { dateLabel: fmtDate(), events: [], breaks: [] };
      if (!Array.isArray(shared.shadows[myId].breaks))
        shared.shadows[myId].breaks = [];
      shared.shadows[myId].dateLabel = fmtDate();
      shared.shadows[myId].savedAt = Date.now();
      shared.shadows[myId].breaks[currentSession - 1] = {
        msg: finalMsg,
        shape,
      };
    }
    if (partnerId !== null && toId === partnerId && shape.length) {
      shared.liveBreakMessage = {
        id: Date.now(),
        senderId: myId,
        targetId: toId,
        msg: finalMsg,
        shape,
      };
    }
  }

  cheersSentThisBreak.add(toId);
  closeCheerComposer();
  showToast(`${MEMBERS[toId].name}에게 보냈어요`);
}

// 화면 아래에 잠깐 떴다 사라지는 알림
let toastTimer = null;
function showToast(text) {
  const t = document.getElementById("msg-saved-toast");
  if (!t) return;
  t.innerText = text;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2000);
}

// ==========================================
// 11. 완주, 대기방 & 실시간 동기화 유틸
// ==========================================
function openLobby() {
  stopCam();
  state = "LIVE_LOBBY";
  lobbyLock = false;
  lobbyChoice = "STOP";
  lobbyPos = { x: 25, y: LOBBY_MY_Y };
  lastWallTime = Date.now();
  switchScreen("screen-live-lobby");

  collabSince = Date.now();
  lobbyOpenedAt = Date.now();
  lobbyPartnerSig = "";
  lobbyPartnerMovedAt = Date.now();
  renderLobbyTokens();

  document.getElementById("lobby-free-break-timer").innerText =
    fmtTime(freeBreakLeft);
  updateLobbyToken();
}

// 대기방 동그라미: 프로필 사진(없으면 계정 색) + 이름
// 대기방에 함께 있는 친구들 (짝 친구 + 같은 세트 친구, 2명이든 3명이든)
function getLobbyMateIds() {
  if (partnerId === null) return [];
  return [...new Set([partnerId, ...getLiveMateIds()])].filter(
    (id) => id !== myId && MEMBERS[id],
  );
}

function renderLobbyTokens() {
  const me = MEMBERS[myId];
  if (!me || partnerId === null) return;
  const myAv = document.getElementById("my-token-avatar");
  myAv.innerText = getProfile(me.id).photo ? "" : me.short;
  myAv.style.cssText = `${avatarStyle(me)} color:#faf9f6;`;
  document.getElementById("my-token-name").innerText = `${me.name} (나)`;

  // 친구마다 동그라미 하나씩 (사람이 바뀌면 다시 만듦)
  const arena = document.getElementById("lobby-arena");
  if (!arena) return;
  const ids = getLobbyMateIds();
  arena.querySelectorAll(".mate-token").forEach((el) => {
    if (!ids.includes(Number(el.dataset.id))) el.remove();
  });
  ids.forEach((id) => {
    const m = MEMBERS[id];
    let el = document.getElementById(`lobby-token-${id}`);
    if (!el) {
      el = document.createElement("div");
      el.id = `lobby-token-${id}`;
      el.className = "lobby-token partner-token mate-token";
      el.dataset.id = String(id);
      el.style.left = "25%";
      el.style.top = `${LOBBY_PARTNER_Y}%`;
      el.innerHTML = `<div class="token-avatar"></div><div class="token-name"></div>`;
      arena.appendChild(el);
    }
    const av = el.querySelector(".token-avatar");
    av.innerText = getProfile(id).photo ? "" : m.short;
    av.style.cssText = `${avatarStyle(m)} color:#faf9f6;`;
    el.querySelector(".token-name").innerText = m.name;
  });
}

// 나는 위쪽 줄, 친구는 아래쪽 줄에 놓여서 같은 칸에 있어도 사진 · 이름이 겹치지 않음
const LOBBY_MY_Y = 34;
const LOBBY_PARTNER_Y = 72;
let lobbyPartnerSig = "";
let lobbyOpenedAt = 0;
let lobbyPartnerMovedAt = 0;

function setLobbyChoice(choice) {
  lobbyChoice = choice;
  lobbyPos =
    choice === "CONTINUE" ? { x: 75, y: LOBBY_MY_Y } : { x: 25, y: LOBBY_MY_Y };
  updateLobbyToken();
  syncLobby();
}

function updateLobbyToken() {
  const token = document.getElementById("my-lobby-token");
  if (token) {
    token.style.left = `${lobbyPos.x}%`;
    token.style.top = `${lobbyPos.y}%`;
  }
}

function initLobbyDrag() {
  const token = document.getElementById("my-lobby-token");
  const arena = document.getElementById("lobby-arena");
  if (!token || !arena) return;
  let drag = false;

  const movePtr = (cx, cy) => {
    const r = arena.getBoundingClientRect();
    lobbyPos = {
      x: Math.max(12, Math.min(88, ((cx - r.left) / r.width) * 100)),
      y: Math.max(18, Math.min(50, ((cy - r.top) / r.height) * 100)),
    };
    lobbyChoice = lobbyPos.x >= 50 ? "CONTINUE" : "STOP";
    updateLobbyToken();
  };

  token.addEventListener("mousedown", (e) => {
    e.stopPropagation();
    drag = true;
  });
  window.addEventListener("mousemove", (e) => {
    if (drag) movePtr(e.clientX, e.clientY);
  });
  window.addEventListener("mouseup", () => {
    if (drag) {
      drag = false;
      setLobbyChoice(lobbyChoice);
    }
  });
  token.addEventListener(
    "touchstart",
    (e) => {
      e.stopPropagation();
      drag = true;
    },
    { passive: true },
  );
  window.addEventListener(
    "touchmove",
    (e) => {
      if (drag && e.touches[0])
        movePtr(e.touches[0].clientX, e.touches[0].clientY);
    },
    { passive: true },
  );
  window.addEventListener("touchend", () => {
    if (drag) {
      drag = false;
      setLobbyChoice(lobbyChoice);
    }
  });
}

// ------------------------------------------
// 라이브: 누구든 앞서 나가면 뒤에 있는 사람이 그 화면으로 따라감
// ------------------------------------------
const STAGE_PHASE = { WORK: 1, BREAK: 2, RETURN: 3 };

function stageOf(st, session) {
  if (st === "LIVE_LOBBY") return 9999;
  if (STAGE_PHASE[st]) return (session || 1) * 10 + STAGE_PHASE[st];
  return -1; // 타이머 설정 · 홈 등 (세트 시작 전)
}

let followLock = 0;
function followPartnerIfAhead() {
  if (partnerId === null || demoFriendId === partnerId) return;
  if (Date.now() < followLock) return;
  // 함께하는 사람 중 가장 앞서 있는 사람을 기준으로
  const candidates = roomGuests().filter(
    (x) =>
      x.memberId === partnerId ||
      getLiveMateIds().includes(x.memberId) ||
      // 타이머 설정을 같이 하던 친구가 먼저 시작하면 따라감
      (state === "SETUP" && setupGroupIds.has(x.memberId)),
  );
  // 타이머 설정 중: 같이 설정하던 친구가 시작했으면 세트 번호와 상관없이 그 세트로 따라감
  if (state === "SETUP") {
    const starter = candidates
      .filter(
        (x) =>
          setupGroupIds.has(x.memberId) &&
          ["WORK", "BREAK", "RETURN"].includes(x.activeState) &&
          isGuestAlive(x),
      )
      .sort((a, b) => (b.setRev || 0) - (a.setRev || 0))[0];
    if (starter) {
      followLock = Date.now() + 1500;
      if (typeof starter.totalSessions === "number") totalSessions = starter.totalSessions;
      if (typeof starter.setupFocus === "boolean") {
        focusSession = starter.setupFocus;
        const t = document.getElementById("focus-session-toggle");
        if (t) t.checked = focusSession;
      }
      startSet({ keepPartner: true });
      setStartedAt = starter.setStartedAt;
      setRev = starter.setRev || setRev;
      jumpToPartnerStage(starter);
      return;
    }
  }
  const g = candidates.sort(
    (a, b) =>
      (b.setRev || 0) - (a.setRev || 0) ||
      stageOf(b.activeState, b.session) - stageOf(a.activeState, a.session),
  )[0];
  if (!g || !g.activeState) return;
  const inSet = ["WORK", "BREAK", "RETURN", "LIVE_LOBBY"].includes(
    g.activeState,
  );
  if (!inSet) return;

  // 친구가 새 세트를 먼저 시작함 → 나도 그 세트로 (타이머 설정 · 대기방 · 이전 세트 어디에 있든)
  const partnerNewerSet = (g.setRev || 0) > setRev;
  if (partnerNewerSet && g.activeState !== "LIVE_LOBBY") {
    followLock = Date.now() + 1500;
    if (typeof g.totalSessions === "number") totalSessions = g.totalSessions;
    if (typeof g.setupFocus === "boolean") {
      focusSession = g.setupFocus;
      const t = document.getElementById("focus-session-toggle");
      if (t) t.checked = focusSession;
    }
    startSet({ keepPartner: true });
    setStartedAt = g.setStartedAt;
    setRev = g.setRev || setRev;
    jumpToPartnerStage(g);
    return;
  }

  // 같은 세트 안에서 친구가 더 앞 단계 (이전 세트의 대기방에 남아 있는 친구는 따라가지 않음)
  if ((g.setRev || 0) !== setRev) return;
  const mine = stageOf(state, currentSession);
  const theirs = stageOf(g.activeState, g.session);
  if (mine >= 0 && theirs > mine) {
    followLock = Date.now() + 1500;
    jumpToPartnerStage(g);
    return;
  }
  // 같은 단계면 남은 시간이 더 적은(앞선) 쪽에 맞춤
  if (
    mine >= 0 &&
    theirs === mine &&
    ["WORK", "BREAK"].includes(state) &&
    typeof g.timeLeft === "number" &&
    g.timeLeft < timeLeft - 3
  ) {
    timeLeft = g.timeLeft;
  }
}

function jumpToPartnerStage(g) {
  const st = g.activeState;
  if (st === "LIVE_LOBBY") {
    openLobby();
    return;
  }
  if (typeof g.session === "number") currentSession = g.session;
  if (st === "WORK") {
    startWork();
    if (typeof g.timeLeft === "number")
      timeLeft = Math.min(timeLeft, g.timeLeft);
  } else if (st === "BREAK") {
    openBreak();
    if (typeof g.timeLeft === "number")
      timeLeft = Math.min(timeLeft, g.timeLeft);
  } else if (st === "RETURN") {
    enterGate(false);
  }
}

function syncLobby() {
  if (!MEMBERS[partnerId]) return;
  const ids = getLobbyMateIds();
  // 함께하는 사람이 바뀌었으면 동그라미를 다시 맞춤
  const shown = [...document.querySelectorAll("#lobby-arena .mate-token")].map(
    (el) => Number(el.dataset.id),
  );
  if (shown.length !== ids.length || ids.some((id) => !shown.includes(id)))
    renderLobbyTokens();

  // 친구마다 '멈추기/계속' 선택 → 동그라미 위치 (여럿이면 옆으로 조금씩 비켜서 안 겹치게)
  const choices = ids.map((id, i) => {
    const guest = guestOf(id);
    let c = "STOP";
    if (guest?.inLiveLobby) c = guest.lobbyChoice || "STOP";
    else if (demoFriendId === id)
      c = Date.now() - lobbyOpenedAt > 3000 ? "CONTINUE" : "STOP";
    const offset = (i - (ids.length - 1) / 2) * 22;
    const el = document.getElementById(`lobby-token-${id}`);
    if (el) {
      el.style.left = `${(c === "CONTINUE" ? 75 : 25) + offset}%`;
      el.style.top = `${LOBBY_PARTNER_Y}%`;
    }
    return { c, guest };
  });
  const allContinue =
    choices.length > 0 && choices.every((x) => x.c === "CONTINUE");

  // 친구들이 10초 동안 움직이지 않으면 '나가기' 활성화
  const sig = choices
    .map(
      ({ c, guest }) =>
        `${c}|${guest?.lobbyX ?? ""}|${guest?.inLiveLobby ? 1 : 0}`,
    )
    .join("/");
  if (sig !== lobbyPartnerSig) {
    lobbyPartnerSig = sig;
    lobbyPartnerMovedAt = Date.now();
  }
  const exitBtn = document.getElementById("btn-lobby-exit");
  if (exitBtn) {
    const wait = Math.max(
      0,
      10 - Math.floor((Date.now() - lobbyPartnerMovedAt) / 1000),
    );
    exitBtn.disabled = wait > 0;
    exitBtn.innerText = wait > 0 ? `나가기 (${wait})` : "나가기";
  }

  // 모두 '계속'이면 다 같이 타이머 설정으로 (거기서 누가 시작하면 모두 따라감)
  if (lobbyChoice === "CONTINUE" && allContinue && !lobbyLock) {
    lobbyLock = true;
    setTimeout(() => {
      if (state === "LIVE_LOBBY") openSetup();
    }, 800);
  }
}

function openComplete() {
  stopCam();
  state = "COMPLETE";
  lastWallTime = Date.now();
  switchScreen("screen-complete");
  document.getElementById("complete-summary").innerText =
    `순공시간 ${fmtHMS(totalWorkSec)}`;
  document.getElementById("free-break-live-timer").innerText =
    fmtTime(freeBreakLeft);

  const logEl = document.getElementById("pause-history-log");
  logEl.innerText =
    pauseLogs.length > 0
      ? `-${FREE_BREAK_SEC - freeBreakLeft}초 · ${pauseLogs.map((l) => `세션${l.session}: "${l.reason}" (-${l.seconds}초)`).join(" / ")}`
      : "일시정지 0회";
}

function toggleDemoFriend() {
  const btn = document.getElementById("btn-demo-live");
  if (demoFriendId === null) {
    const other = MEMBERS.find((m) => m.id !== myId);
    demoFriendId = other.id;
    if (shared?.lastSeen) shared.lastSeen[demoFriendId] = fmtNow();
    const code = other.name.charCodeAt(other.name.length - 1) - 0xac00;
    const and = code >= 0 && code <= 11171 && code % 28 !== 0 ? "과" : "와";
    btn.innerText = `${other.name}${and} 라이브 중`;
  } else {
    demoFriendId = null;
    btn.innerText = "라이브 시뮬레이션";
  }
  // 토글 표시와 실제 상태를 맞춤
  const sw = document.getElementById("demo-live-input");
  if (sw) sw.checked = demoFriendId !== null;
  syncRoomState();
}

// 라이브 중 친구가 나감: 셋이면 남은 둘이 계속, 둘이면 혼자 공부로 전환 (공부는 끊지 않음)
function handlePartnerLeft() {
  const leftId = partnerId;
  const name = MEMBERS[leftId]?.name || "친구";
  const others = roomGuests().filter(
    (g) =>
      typeof g.memberId === "number" &&
      g.memberId !== myId &&
      g.memberId !== leftId &&
      IN_SET_STATES.includes(g.activeState) &&
      (g.setRev || 0) === setRev &&
      isGuestAlive(g),
  );
  const pauseBox = document.getElementById("pause-reason-box");
  const pausedByPartner = pauseBox?.dataset.partnerPaused === "true";

  if (others.length) {
    partnerId = others[0].memberId;
    partnerWasPresent = true;
    showToast(`${withSubjectGa(name)} 나갔어요`);
  } else {
    partnerId = null;
    partnerWasPresent = false;
    showToast("친구가 나가서 혼자 공부하기로 전환됐어요");
  }

  // 나간 친구 때문에 멈춰 있었으면 다시 진행
  if (state === "WORK" && isPaused) {
    if (pausedByPartner && partnerId === null) clearPartnerPause();
    else if (partnerId === null && resumeReady)
      finishResume(); // 나는 이미 재개를 눌렀음
    else if (partnerId === null) resetResumeUI();
  }

  lastMateKey = "";
  if (state === "WORK") renderStudyRoom();
  if (state === "BREAK") renderBreakRoom();

  if (state === "RETURN") {
    if (partnerId === null) {
      document.getElementById("live-gate-wait-banner").style.display = "none";
      const count = document.getElementById("gate-pass-count");
      if (count) count.hidden = true;
      if (gatePhase === "ROUTINE_WAIT") startBrainGym();
      else if (gatePassed) resumeNextSession();
    } else syncGateStatus();
  }

  // 다음 세트 대기방에 혼자 남으면 완주 화면으로
  if (state === "LIVE_LOBBY" && partnerId === null) openComplete();
}

// 살아 있는지 확인(하트비트): 앱이 2초마다 번호를 올림.
// 탭을 닫거나 폰이 잠겨도 서버 연결이 한동안 남아 '온라인'으로 보이는 경우가 있어서,
// 이 번호가 일정 시간 안 바뀌면 나간 것으로 봄 (기기 시계가 달라도 되도록 내 시계로 '바뀐 시각'을 잼)
const BEAT_EVERY_MS = 2000;
const BEAT_STALE_MS = 15000;
let lastBeatSentAt = 0;
const beatSeen = new Map(); // memberId → { beat, at }

let lastBeatTickAt = 0;
function sendBeat() {
  const now = Date.now();
  // 내 앱이 멈췄다가(폰 잠김 등) 다시 깨어난 경우: 그동안 친구 신호를 못 받았을 뿐이므로
  // 친구들을 응답 없음으로 보지 않게 기록을 새로 시작 (15초 동안 다시 신호를 기다림)
  if (lastBeatTickAt && now - lastBeatTickAt > 5000) beatSeen.clear();
  lastBeatTickAt = now;
  if (!my) return;
  // (폰 시계가 뒤로 바뀐 경우에도 멈추지 않게)
  if (now - lastBeatSentAt < BEAT_EVERY_MS && now >= lastBeatSentAt) return;
  lastBeatSentAt = now;
  // 새로 열 때마다 큰 번호(현재 초)에서 시작: 예전 접속의 번호와 겹쳐 '응답 없음'으로 오판되지 않게
  my.beat = Math.max((my.beat || 0) + 1, Math.floor(now / 1000));
}

function isGuestAlive(g) {
  if (typeof g?.beat !== "number") return true; // 예전 버전 앱은 그대로 온라인 처리
  const key = `${g.memberId}:${g.beat}`;
  const seen = beatSeen.get(key);
  if (!seen) {
    beatSeen.set(key, Date.now());
    return true;
  }
  return Date.now() - seen < BEAT_STALE_MS;
}

// 오래된 하트비트 기록 정리
setInterval(() => {
  const now = Date.now();
  beatSeen.forEach((at, key) => {
    if (now - at > BEAT_STALE_MS * 4) beatSeen.delete(key);
  });
}, 30000);

function getOnlineIds() {
  const set = new Set();
  if (state !== "ACCOUNT_SELECT") set.add(myId);
  if (Array.isArray(guests))
    roomGuests().forEach((g) => {
      if (typeof g.memberId === "number" && isGuestAlive(g))
        set.add(g.memberId);
    });
  if (demoFriendId !== null) set.add(demoFriendId);
  return set;
}

// 앱 버전 (index.html 의 ?v= 와 같게). 폰에 예전 버전이 캐시돼 있으면 설정 · 메모가 서로 안 맞으므로 알려 줌
const APP_VER = "20261207-06";
const verWarned = new Set();
function checkMateVersions() {
  const ids = state === "SETUP" ? getSetupGroupIds() : isCollabState() || IN_SET_STATES.includes(state) ? getLiveMateIds() : [];
  ids.forEach((id) => {
    const g = guestOf(id);
    if (!g) return;
    const theirs = typeof g.appVer === "string" ? g.appVer : "";
    if (theirs === APP_VER) return;
    const key = `${id}:${theirs}`;
    if (verWarned.has(key)) return;
    verWarned.add(key);
    const name = MEMBERS[id]?.name || "친구";
    if (theirs > APP_VER) showToast("새 버전이 나왔어요. 앱을 새로고침해 주세요");
    else showToast(`${withSubjectGa(name)} 예전 버전 앱을 쓰고 있어요. 새로고침해 달라고 해 주세요`);
  });
}

function syncRoomState() {
  const online = getOnlineIds();
  const seenMap = shared?.lastSeen || DEFAULT_LAST_SEEN;

  MEMBERS.forEach((m) => {
    const isOn = online.has(m.id);
    document
      .getElementById(`online-dot-${m.id}`)
      ?.classList.toggle("active", isOn);
    const seenEl = document.getElementById(`last-seen-${m.id}`);
    if (seenEl) {
      seenEl.className = isOn ? "last-seen-text online" : "last-seen-text";
      seenEl.innerText = isOn
        ? "온라인"
        : fmtLastSeenRelative(seenMap[m.id] || DEFAULT_LAST_SEEN[m.id]);
    }
  });

  sendBeat();
  if (my) {
    my.memberId = state === "ACCOUNT_SELECT" ? null : myId;
    my.activeState = state;
    my.isLiveStudying = state === "WORK" && partnerId !== null;
    my.progressPct =
      state === "WORK" ? ((activeWorkSec - timeLeft) / activeWorkSec) * 100 : 0;
    my.isPaused = isPaused;
    my.inLiveLobby = state === "LIVE_LOBBY";
    my.lobbyChoice = lobbyChoice;
    my.lobbyX = lobbyPos.x;
    my.lobbyY = lobbyPos.y;
    my.cursorX = cursorPos.x;
    my.cursorY = cursorPos.y;
    my.brainGymPassed = gatePassed;
    my.gatePhase =
      state === "RETURN" ? (gatePassed ? "PASSED" : gatePhase) : "";
    // 바뀌었을 때만 보냄 (매번 새 배열을 쓰면 불필요하게 계속 전송됨)
    const evs =
      state === "WORK"
        ? sessionEvents.filter((ev) => ev.type === "PASS" || ev.type === "MISS")
        : [];
    const evKey = JSON.stringify(evs);
    // 쉬는 시간에 친구들이 보는 '모두 통과 / n회 실패'용 이번 세션 결과 (쉬는 시간 · 관문에서도 유지)
    if (["WORK", "BREAK", "RETURN"].includes(state)) {
      const mine = getCheckSummary(myId);
      const lc = { setRev, session: currentSession, checked: mine.checked, misses: mine.misses };
      if (JSON.stringify(lc) !== JSON.stringify(my.lastCheck || null)) my.lastCheck = lc;
    }
    if (evKey !== lastCheckEventsKey) {
      lastCheckEventsKey = evKey;
      my.checkEvents = evs;
    }
    my.resumeReady = resumeReady;
    my.resumeReadyId = resumeReady ? activePauseId : my.resumeReadyId || 0;
    my.pauseId = isPaused ? activePauseId : my.pauseId || 0;
    my.lastResumedPauseId = lastResumedPauseId;
    my.pauseReason =
      isPaused &&
      document.getElementById("pause-reason-box")?.dataset.partnerPaused !==
        "true"
        ? pauseReason
        : "";
    // 타이머 설정(세션 수 · 집중 세션)을 친구와 맞추기 위한 값
    my.setupSessions = totalSessions;
    my.setupFocus = focusSession;
    my.setupRev = setupRev;
    my.appVer = APP_VER;
    my.setStartedAt = setStartedAt;
    my.setRev = setRev;
    my.session = currentSession;
    my.timeLeft = timeLeft;
    my.totalSessions = totalSessions;
    my.livePartnerId = ["SETUP", ...IN_SET_STATES].includes(state)
      ? partnerId
      : null;
    my.joinReqTo = joinReq ? joinReq.to : null;
    my.joinReqId = joinReq ? joinReq.id : 0;
    my.joinAnsTo = joinAns.to;
    my.joinAnsId = joinAns.id;
    my.joinAnsOk = joinAns.ok;
  }

  checkJoinAnswer();
  checkJoinAsk();

  if (
    partnerId !== null &&
    ["WORK", "BREAK", "RETURN", "LIVE_LOBBY"].includes(state)
  ) {
    const connected =
      demoFriendId === partnerId ||
      (Array.isArray(guests) &&
        guests.some(
          (g) =>
            g.memberId === partnerId &&
            !["ACCOUNT_SELECT", "START"].includes(g.activeState) &&
            isGuestAlive(g),
        ));
    if (connected) partnerWasPresent = true;
    else if (partnerWasPresent) handlePartnerLeft();
  }

  if (state === "START") renderJoinCard();
  adoptJoiner();
  adoptSetupJoiner();
  const mateKey =
    getLiveMateIds().sort().join(",") +
    "|" +
    [...getOnlineIds()].sort().join(",") +
    // 쉬는 시간: 친구 결과(모두 통과 / n회 실패)가 들어오거나 바뀌면 다시 그림
    (state === "BREAK" ? "|" + getLiveMateIds().map((id) => JSON.stringify(getCheckSummary(id))).join(",") : "");
  if (mateKey !== lastMateKey) {
    lastMateKey = mateKey;
    if (state === "WORK") renderStudyRoom();
    if (state === "BREAK") renderBreakRoom();
  }
  checkMateVersions();
  syncLiveSpeed();
  if (isCollabState()) syncSetupCollab();
  if (isPaused && partnerId !== null) checkLiveResume();
  followPartnerIfAhead();
  if (state === "RETURN" && partnerId !== null) syncGateStatus();
  if (state === "LIVE_LOBBY" && partnerId !== null) syncLobby();

  if (state === "WORK") {
    const myPct = ((activeWorkSec - timeLeft) / activeWorkSec) * 100;
    const shadows = getShadows();
    const visible = getStudyRoomMembers();

    visible.forEach((m) => {
      const fillEl = document.getElementById(`v-gauge-fill-${m.id}`);
      const bubbleEl = document.getElementById(`speech-bubble-${m.id}`);
      if (!fillEl || !bubbleEl) return;
      const subj = withSubject(m.name);

      if (m.id === myId) {
        fillEl.style.width = gaugeWidth(myPct);
        bubbleEl.innerText = isPaused
          ? `${subj} 일시정지 중...`
          : `${subj} 공부하는 중...`;
      } else if (getLiveMateIds().includes(m.id)) {
        const guest = guestOf(m.id);
        if (guest?.isLiveStudying) {
          fillEl.style.width = gaugeWidth(guest.progressPct || 0);
          // 친구의 불시검문 결과(통과 · 실패)도 친구 바에 점으로 표시
          (guest.checkEvents || []).forEach((ev, idx) => {
            const dotId = `live-ev-${m.id}-${currentSession}-${idx}`;
            if (!document.getElementById(dotId))
              addTrackDot(
                m.id,
                ev.pct,
                ev.type === "MISS" ? "#FF4D4D" : "#10B981",
                `${m.name}: ${ev.label}`,
                dotId,
              );
          });
          bubbleEl.innerText = guest.isPaused
            ? `${subj} 일시정지 중...`
            : `${subj} 공부하는 중...`;
          // 친구의 '새' 일시정지일 때만 따라 멈춤 (이미 같이 재개한 일시정지는 무시)
          if (
            guest.isPaused &&
            !isPaused &&
            guest.pauseId &&
            guest.pauseId !== lastResumedPauseId &&
            guest.lastResumedPauseId !== guest.pauseId
          )
            syncPartnerPause(m.name, guest.pauseId, guest.pauseReason, m.id);
        } else if (demoFriendId === m.id) {
          fillEl.style.width = gaugeWidth(myPct);
          bubbleEl.innerText = isPaused
            ? `${subj} 일시정지 중...`
            : `${subj} 공부하는 중...`;
        } else {
          fillEl.style.width = gaugeWidth(0);
          bubbleEl.innerText = `${subj} 준비하는 중...`;
        }
      } else if (seatKind(m.id) === "away") {
        // 온라인이지만 아직 방에 안 들어온 친구: 진행 없음, 반투명
        fillEl.style.width = gaugeWidth(0);
        bubbleEl.innerText = `${subj} 아직 안 들어왔어요`;
      } else {
        fillEl.style.width = gaugeWidth(myPct);
        bubbleEl.innerText = `${subj} 공부하는 중...`;
        // 친구가 지난번 공부에서 '같은 세션 번호'에 남긴 기록 (없으면 점 없음)
        ghostSessionEvents(m.id).forEach((ev, idx) => {
          const dotId = `ghost-ev-${m.id}-${currentSession}-${idx}`;
          if (myPct >= ev.pct && !document.getElementById(dotId)) {
            addTrackDot(
              m.id,
              ev.pct,
              ev.type === "MISS" ? "#FF4D4D" : "#10B981",
              `${m.name}: ${ev.label}`,
              dotId,
            );
          }
        });
      }
    });

    // 같은 방 친구가 검문을 시작하면 나도 같이 (데모 버튼이면 간격 · 횟수 제한 없이)
    if (partnerId !== null) {
      getLiveMateIds().forEach((id) => {
        const t = guestOf(id)?.checkTrigger;
        if (!t || !t.id || checkTrigSeen.get(id) === t.id) return;
        checkTrigSeen.set(id, t.id);
        if (t.setRev !== setRev || t.session !== currentSession) return;
        if (camMode === "OFF" && !isPaused && (t.force || (checksDone < 3 && checkGapOk())))
          startCheck(true);
      });
    }
  }
}

function switchScreen(id) {
  document
    .querySelectorAll(".screen")
    .forEach((s) => s.classList.remove("active"));
  document.getElementById(id).classList.add("active");

  const header = document.getElementById("app-header");
  const dock = document.getElementById("demo-dock");
  // 휴대폰 상단(상태 표시줄 · 주소창) 색을 화면 배경과 맞춤
  const themeMeta = document.getElementById("theme-color-meta");
  if (themeMeta)
    themeMeta.setAttribute(
      "content",
      id === "screen-account-select" ? "#ff4d4d" : "#faf9f6",
    );
  // 로그인(계정 선택) 화면일 때는 페이지 전체 배경을 그라데이션으로 (따로 떠 있는 층이 아니라 바탕 자체)
  document.documentElement.classList.toggle(
    "is-login",
    id === "screen-account-select",
  );
  const collab = document.getElementById("live-setup-collab-layer");

  if (collab) {
    const on =
      ["screen-setup", "screen-break", "screen-live-lobby"].includes(id) &&
      partnerId !== null;
    collab.style.display = on ? "block" : "none";
    // 화면이 바뀌면 이전 화면의 메모는 숨김 (이 화면의 메모만 다시 그림)
    document.getElementById("figma-active-pin").style.display = "none";
    const pinsWrap = document.getElementById("live-pins");
    if (pinsWrap) {
      pinsWrap.dataset.html = "";
      pinsWrap.innerHTML = "";
    }
    document.getElementById("figma-comment-input-box").style.display = "none";
  }

  if (
    id === "screen-start" ||
    id === "screen-account-select" ||
    id === "screen-calendar" ||
    id === "screen-profile" ||
    id === "screen-setup" ||
    id === "screen-vocab"
  ) {
    header.style.display = "none";
    if (dock) dock.style.display = "none";
  } else {
    header.style.display = "flex";
    if (dock) dock.style.display = "flex";
  }
}

function renderStepBlocks(id, phase) {
  const wrap = document.getElementById(id);
  if (!wrap) return;
  // ✓-②-③-④ : 끝난 세션은 빨간 원 + 체크, 지금 세션은 빨간 테두리 + 번호, 남은 세션은 회색
  const check = `<svg viewBox="0 0 12 12" width="12" height="12" fill="none" aria-hidden="true"><path d="M2.5 6.2l2.4 2.3 4.6-4.9" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const parts = [];
  for (let s = 1; s <= totalSessions; s++) {
    // 휴식·관문 단계에서는 방금 끝낸 세션도 완료로 표시
    const isDone =
      s < currentSession || (s === currentSession && phase !== "WORK");
    const isCurrent = s === currentSession && phase === "WORK";
    const cls = isDone
      ? "step-dot done"
      : isCurrent
        ? "step-dot current"
        : "step-dot";
    if (s > 1)
      parts.push(
        `<span class="step-line ${s <= currentSession ? "done" : ""}"></span>`,
      );
    parts.push(`<span class="${cls}">${isDone ? check : s}</span>`);
  }
  wrap.innerHTML = parts.join("");
  wrap.setAttribute("role", "img");
  wrap.setAttribute(
    "aria-label",
    `전체 ${totalSessions}세션 중 ${currentSession}번째 세션`,
  );
}

function getShadows() {
  return shared?.shadows || DEFAULT_SHADOWS;
}

// 친구 클론(고스트)의 이번 세션 번호 기록: 친구가 가장 최근에 한 공부의 같은 세션 번호 기록
// (그 공부에서 이 세션까지 안 했으면 빈 기록 → '기록 없음')
function ghostSessionEvents(id) {
  const rec = getShadows()[id]?.bySession?.[String(currentSession)];
  return Array.isArray(rec?.events) ? rec.events : [];
}
function getYellowCards() {
  return missCount + pauseCount;
}

// 옐로카드 · 자유 휴식 배지는 화면에서 뺐음 (계산은 그대로 유지)
function updateWorkBadges() {}

function saveHeartbeat() {
  if (state !== "ACCOUNT_SELECT" && shared?.lastSeen)
    shared.lastSeen[myId] = fmtNow();
}

function randomCheckPoints(total) {
  const margin = Math.min(60, total * 0.08);
  const span = (total - margin * 2) / 3;
  const pts = [0, 1, 2].map((i) => {
    const elapsed = margin + span * i + Math.random() * span;
    return Math.floor(total - elapsed); // 남은 시간 기준
  });
  return pts.sort((a, b) => b - a);
}

function saveShadowEvents() {
  if (!shared?.shadows) return;
  if (!shared.shadows[myId])
    shared.shadows[myId] = { dateLabel: fmtDate(), events: [], breaks: [] };
  shared.shadows[myId].dateLabel = fmtDate();
  shared.shadows[myId].savedAt = Date.now();
  shared.shadows[myId].events = [...sessionEvents];
  // 세션 번호별 불시검문 결과 (친구가 혼자 공부할 때 같은 세션 번호의 내 기록을 보여 줌)
  // 새로 공부를 시작했으면 예전 공부의 세션 기록은 지움 → 언제나 '가장 최근에 한 공부' 한 번의 기록만 남음
  // (예: 어제 3세션까지 했으면 4세션은 기록 없음. 그 전날 4세션 기록이 섞이지 않게)
  if (
    !shared.shadows[myId].bySession ||
    typeof shared.shadows[myId].bySession !== "object" ||
    shared.shadows[myId].runAt !== setStartedAt
  )
    shared.shadows[myId].bySession = {};
  shared.shadows[myId].runAt = setStartedAt;
  shared.shadows[myId].bySession[String(currentSession)] = {
    at: Date.now(),
    events: [...sessionEvents],
  };
}

function withObject(name) {
  const code = name.charCodeAt(name.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 !== 0
    ? `${name}이를`
    : `${name}를`;
}

function withSubject(name) {
  const code = name.charCodeAt(name.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 !== 0
    ? `${name}이는`
    : `${name}는`;
}

function fmtNow() {
  const d = new Date();
  return `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function fmtDate() {
  const d = new Date();
  return `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}`;
}

function fmtTime(sec) {
  return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
}

function fmtHMS(totalSec) {
  const sec = Math.max(0, Math.floor(totalSec));
  return `${Math.floor(sec / 3600)}시간 ${String(Math.floor((sec % 3600) / 60)).padStart(2, "0")}분 ${String(sec % 60).padStart(2, "0")}초`;
}

function toggleSpeed() {
  setSpeed(timeSpeed === 1 ? 60 : 1);
  // 라이브: 같은 방 친구들도 같은 배속으로
  if (my) my.speedSet = { id: Date.now(), speed: timeSpeed };
}

function setSpeed(v) {
  timeSpeed = v;
  const btn = document.getElementById("btn-speed");
  if (btn) {
    btn.classList.toggle("active", timeSpeed === 60);
    btn.innerText = timeSpeed === 60 ? "1배속" : "60배속";
  }
}

// 친구가 배속을 바꾸면 따라감 (처음 보는 신호는 10분 안에 60배속으로 바꾼 것만 따름)
const speedSeen = new Map();
function syncLiveSpeed() {
  if (partnerId === null) return;
  const ids = state === "SETUP" ? getSetupGroupIds() : getLiveMateIds();
  ids.forEach((id) => {
    const sp = guestOf(id)?.speedSet;
    if (!sp || !sp.id) {
      // 아직 배속을 바꾼 적 없는 친구: 다음에 바꾸면 바로 따라가도록 '본 적 있음'으로 표시
      if (!speedSeen.has(id)) speedSeen.set(id, 0);
      return;
    }
    const prev = speedSeen.get(id);
    if (prev === sp.id) return;
    speedSeen.set(id, sp.id);
    if (prev === undefined && !(sp.speed === 60 && Math.abs(Date.now() - sp.id) < 10 * 60 * 1000)) return;
    if (sp.speed !== timeSpeed) setSpeed(sp.speed);
  });
}

function skipTimer() {
  if (isPaused) {
    resumeWork();
    return;
  }
  if (state === "WORK" || state === "BREAK") {
    timeLeft = 0;
    lastWallTime = Date.now() - 1000;
    tickTimers();
  } else if (state === "RETURN") {
    // 관문 건너뛰기 (라이브 테스트를 혼자 할 때 친구를 기다리지 않고 넘어감)
    gatePassed = true;
    if (my) my.brainGymPassed = true;
    document.getElementById("live-gate-wait-banner").style.display = "none";
    resumeNextSession();
  }
}
