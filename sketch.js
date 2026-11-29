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
let my = null;
let guests = [];

let myId = 0;
let partnerId = null;
let demoFriendId = null;
let partnerWasPresent = false;

let lastTriggerId = 0;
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
let isMsgExpanded = false;

// 2단계 관문 상태
let isRetryGate = false;
let gatePhase = "ROUTINE"; // 'ROUTINE' (1단계) -> 'BRAIN_GYM' (2단계)
let gatePassed = false;
let lastCamSendTime = 0;

let stretchState = { leftDone: false, rightDone: false, holdFrames: 0 };
let shortcutDone = false;
let quizWords = [];
let traceState = {
  leftShape: [],
  rightShape: [],
  leftDone: [],
  rightDone: [],
  leftTrail: [],
  rightTrail: [],
};
let fingerState = { step1Frames: 0, step1Done: false, step2Frames: 0 };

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
      "main",
      () => {
        const badge = document.getElementById("party-conn-badge");
        if (badge) {
          badge.innerText = "🟢 연결됨";
          badge.style.color = "#10B981";
        }
      },
    );

    shared = partyLoadShared("shared", {
      shadows: structuredClone(DEFAULT_SHADOWS),
      calendar: structuredClone(DEFAULT_CALENDAR),
      calColors: Object.fromEntries(MEMBERS.map((m) => [m.id, m.cal])),
      lastSeen: structuredClone(DEFAULT_LAST_SEEN),
      vocab: structuredClone(DEFAULT_VOCAB),
      liveCheckTrigger: 0,
      liveBreakMessage: null,
      liveSharedSessions: 3,
      liveSetupPin: null,
    });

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
      liveCamFrame: "",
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
let bgVisionTimer = null;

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
  initCursorTrack();
  initShortcutKey();

  startBgWorker(() => {
    renderClocks();
    saveHeartbeat();
    syncRoomState();
    tickTimers();
    if (state === "SETUP") updateEndTime();
    refreshCalendarColors(false);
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
        <span class="account-avatar" style="background:${m.color};"></span>
        <span class="account-name">${m.name}</span>
      </button>
    `,
    ).join("");
  }

  if (row) {
    row.innerHTML = MEMBERS.map(
      (m) => `
      <div class="profile-card" onclick="clickProfile(${m.id})">
        <div class="avatar-circle" style="background:${m.color};">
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
  "#FF4D4D", "#FF7A45", "#FFA62B", "#F5C518", "#B5D334", "#5DDA27",
  "#00A826", "#1FB89A", "#22B8CF", "#3A8DFF", "#4E57FF", "#3238B6",
  "#6C4CF5", "#9B5DE5", "#C86DD7", "#FF6FA8", "#A0785A", "#6B6B6B",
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
    action: "openAccountSelect()",
    icon: `<svg viewBox="0 0 48 48"><circle cx="24" cy="15" r="9" fill="#b2abff"/><path d="M7 41c0-9 7-15 17-15s17 6 17 15c0 2-1 3-3 3H10c-2 0-3-1-3-3z" fill="#9b93ff"/></svg>`,
  },
];

function renderTabBars() {
  document.querySelectorAll(".tab-bar").forEach((bar) => {
    const active = bar.dataset.active;
    bar.innerHTML = TAB_ITEMS.map(
      (t) =>
        `<button type="button" class="tab-btn ${t.key === active ? "active" : ""}" aria-label="${t.label}" onclick="${t.action}">${TAB_ICON_SRC[t.key] ? `<img src="${TAB_ICON_SRC[t.key]}" alt="">` : t.icon}</button>`,
    ).join("");
  });
}

function draw() {
  if (camMode !== "OFF" && video) renderCamFrame();
}

function renderCamFrame() {
  background(0);
  push();
  translate(width, 0);
  scale(-1, 1);
  image(video, 0, 0, width, height);
  pop();

  if (camMode === "DUAL_TRACE") {
    drawTraceOverlay();
    if (hands.length > 0) {
      drawKeypoints(hands.flatMap((h) => h.keypoints));
      checkDualTrace(hands);
    }
  } else if (camMode === "FINGER_SWITCH") {
    if (hands.length > 0) {
      drawKeypoints(hands.flatMap((h) => h.keypoints));
      checkFingerSwitch(hands);
    }
  } else if (poses.length > 0) {
    drawKeypoints(poses[0].keypoints.filter((k) => k.confidence > 0.3));
    checkBodyPose(poses[0]);
  }

  if (
    partnerId !== null &&
    ["STRETCH", "DUAL_TRACE", "FINGER_SWITCH"].includes(camMode)
  ) {
    const now = Date.now();
    if (now - lastCamSendTime > 240 && my && drawingContext?.canvas) {
      lastCamSendTime = now;
      try {
        my.liveCamFrame = drawingContext.canvas.toDataURL("image/jpeg", 0.32);
      } catch (e) {}
    }
  }
}

function drawKeypoints(kps) {
  fill(16, 185, 129);
  noStroke();
  for (const kp of kps) circle(width - kp.x, kp.y, 6);
}

function startCam(mode, promptText) {
  camMode = mode;
  document.getElementById("cam-prompt").innerText = promptText;
  document.getElementById("webcam-box").classList.add("visible");

  const badge = document.getElementById("cam-status");
  badge.style.display = "flex";
  badge.classList.add("on");
  badge.innerHTML = '<div class="dot"></div> 웹캠 ON';

  document.getElementById("my-cam-tile-label").innerText =
    `${MEMBERS[myId].name} (나)`;
  const partnerTile = document.getElementById("partner-cam-tile");

  if (
    partnerId !== null &&
    ["STRETCH", "DUAL_TRACE", "FINGER_SWITCH"].includes(mode)
  ) {
    partnerTile.style.display = "flex";
    document.getElementById("partner-cam-tile-label").innerText =
      MEMBERS[partnerId].name;
  } else {
    partnerTile.style.display = "none";
  }

  const attachDetectors = () => {
    if (!video || !video.elt) return;
    if (bodyPose && bodyPose.detectStop) bodyPose.detectStop();
    if (handPose && handPose.detectStop) handPose.detectStop();

    const isHand = mode === "DUAL_TRACE" || mode === "FINGER_SWITCH";
    if (isHand) {
      if (!handPose && typeof ml5 !== "undefined" && ml5.handPose) {
        handPose = ml5.handPose({ maxHands: 2 }, () =>
          handPose.detectStart(video.elt, (res) => {
            hands = res;
          }),
        );
      } else if (handPose) {
        handPose.detectStart(video.elt, (res) => {
          hands = res;
        });
      }
    } else {
      if (!bodyPose && typeof ml5 !== "undefined" && ml5.bodyPose) {
        bodyPose = ml5.bodyPose("MoveNet", () =>
          bodyPose.detectStart(video.elt, (res) => {
            poses = res;
          }),
        );
      } else if (bodyPose) {
        bodyPose.detectStart(video.elt, (res) => {
          poses = res;
        });
      }
    }
    loop();

    clearInterval(bgVisionTimer);
    bgVisionTimer = setInterval(async () => {
      if (
        camMode === "OFF" ||
        !video?.elt ||
        video.elt.readyState < 2 ||
        !document.hidden
      )
        return;
      try {
        if (isHand && handPose?.detect)
          hands = (await handPose.detect(video.elt)) || hands;
        else if (bodyPose?.detect)
          poses = (await bodyPose.detect(video.elt)) || poses;
        renderCamFrame();
      } catch (e) {}
    }, 180);
  };

  if (!video) {
    // 휴대폰 브라우저는 HTTPS(또는 localhost)에서만 카메라를 열어줌
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      showCamError(
        "카메라를 쓰려면 https:// 주소로 접속해야 해요. (http:// 나 IP 주소로 열면 휴대폰에서 카메라가 막혀요)",
      );
      return;
    }
    video = createCapture(
      {
        video: { facingMode: "user", width: { ideal: 320 }, height: { ideal: 240 } },
        audio: false,
      },
      () => {
        video.elt.play().catch(() => {});
      },
    );
    // iOS Safari: 인라인 재생 + 음소거가 있어야 자동 재생되고 프레임이 들어옴
    video.elt.setAttribute("playsinline", "");
    video.elt.setAttribute("autoplay", "");
    video.elt.muted = true;
    video.size(320, 240);
    // display:none 대신 화면 밖으로 숨김 (iOS 는 display:none 영상의 프레임을 멈추기도 함)
    video.style("position", "fixed");
    video.style("left", "-9999px");
    video.style("top", "0");
    video.style("opacity", "0");
    video.style("pointer-events", "none");
    video.elt.onloadeddata = () => {
      video.elt.play().catch(() => {});
      attachDetectors();
    };
  } else {
    video.elt.play();
    attachDetectors();
  }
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
  camMode = "OFF";
  noLoop();
  clearInterval(bgVisionTimer);
  if (bodyPose && bodyPose.detectStop) bodyPose.detectStop();
  if (handPose && handPose.detectStop) handPose.detectStop();
  if (video?.elt?.srcObject) {
    video.elt.srcObject.getTracks().forEach((t) => t.stop());
    video.remove();
    video = null;
  }
  poses = [];
  hands = [];
  if (my) my.liveCamFrame = "";
  document.getElementById("partner-cam-tile").style.display = "none";
  document.getElementById("webcam-box").classList.remove("visible");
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

  if (camMode === "RANDOM_CHECK" && nose?.confidence > 0.4) {
    faceDetected = true;
    document.getElementById("cam-prompt").innerText = "착석 확인 완료";
    return;
  }

  if (
    camMode === "STRETCH" &&
    nose &&
    lSh &&
    rSh &&
    nose.confidence > 0.3 &&
    lSh.confidence > 0.25 &&
    rSh.confidence > 0.25
  ) {
    const midX = (lSh.x + rSh.x) / 2;
    const midY = (lSh.y + rSh.y) / 2;
    const shW = Math.max(40, Math.abs(lSh.x - rSh.x));
    const tilt = (midX - nose.x) / shW;
    const lift = (midY - nose.y) / shW;

    if (!stretchState.leftDone && tilt < -0.24) {
      stretchState.leftDone = true;
      document.getElementById("stretch-step-left").classList.add("done");
    }
    if (stretchState.leftDone && !stretchState.rightDone && tilt > 0.24) {
      stretchState.rightDone = true;
      document.getElementById("stretch-step-right").classList.add("done");
    }

    const infoEl = document.getElementById("stretch-progress-text");
    if (!stretchState.leftDone) {
      infoEl.innerText = "1단계: 고개 왼쪽 기울이기";
    } else if (!stretchState.rightDone) {
      infoEl.innerText = "2단계: 고개 오른쪽 기울이기";
    } else if (Math.abs(tilt) < 0.16 && lift >= 0.56) {
      stretchState.holdFrames++;
      const pct = Math.min(
        100,
        Math.round((stretchState.holdFrames / 20) * 100),
      );
      infoEl.innerText = `3단계: 바른 자세 유지 (${pct}%)`;
      if (stretchState.holdFrames >= 20) {
        document.getElementById("stretch-step-posture").classList.add("done");
        finishCurrentModule();
      }
    } else {
      infoEl.innerText = "3단계: 정면 응시 및 목 세우기";
    }
  }
}

function drawTraceOverlay() {
  stroke(255, 255, 255, 90);
  strokeWeight(1.5);
  line(width / 2, 10, width / 2, height - 10);

  const renderTarget = (pts, doneArr, offsetX, dotColor) => {
    if (!pts.length) return;
    noFill();
    stroke(255, 255, 255, 180);
    strokeWeight(3);
    beginShape();
    for (const pt of pts)
      vertex(
        offsetX + (pt.x / 280) * (width * 0.46),
        (pt.y / 160) * (height * 0.72) + 34,
      );
    endShape();

    noStroke();
    pts.forEach((pt, i) => {
      fill(doneArr[i] ? "#10B981" : dotColor);
      circle(
        offsetX + (pt.x / 280) * (width * 0.46),
        (pt.y / 160) * (height * 0.72) + 34,
        doneArr[i] ? 8 : 6,
      );
    });
  };

  renderTarget(traceState.leftShape, traceState.leftDone, 8, "#FF4D4D");
  renderTarget(
    traceState.rightShape,
    traceState.rightDone,
    width * 0.52,
    "#3B82F6",
  );

  const renderTrail = (trail, col) => {
    if (trail.length < 2) return;
    noFill();
    stroke(col);
    strokeWeight(3.5);
    beginShape();
    for (const p of trail) vertex(p.x, p.y);
    endShape();
  };
  renderTrail(traceState.leftTrail, "#10B981");
  renderTrail(traceState.rightTrail, "#60A5FA");
}

function checkDualTrace(detected) {
  if (gatePassed) return;

  for (const h of detected) {
    const tip = h.keypoints[8];
    if (!tip) continue;
    const fx = width - tip.x;
    const fy = tip.y;

    const isLeft = fx < width / 2;
    const trail = isLeft ? traceState.leftTrail : traceState.rightTrail;
    const shape = isLeft ? traceState.leftShape : traceState.rightShape;
    const done = isLeft ? traceState.leftDone : traceState.rightDone;
    const offsetX = isLeft ? 8 : width * 0.52;

    trail.push({ x: fx, y: fy });
    if (trail.length > 45) trail.shift();

    shape.forEach((pt, i) => {
      const sx = offsetX + (pt.x / 280) * (width * 0.46);
      const sy = (pt.y / 160) * (height * 0.72) + 34;
      if (dist(fx, fy, sx, sy) < 28) done[i] = true;
    });
  }

  const lPct = traceState.leftShape.length
    ? Math.round(
        (traceState.leftDone.filter(Boolean).length /
          traceState.leftShape.length) *
          100,
      )
    : 0;
  const rPct = traceState.rightShape.length
    ? Math.round(
        (traceState.rightDone.filter(Boolean).length /
          traceState.rightShape.length) *
          100,
      )
    : 0;

  document.getElementById("dual-trace-progress").innerText =
    `왼손 ${lPct}% · 오른손 ${rPct}%`;
  if (lPct >= 75 && rPct >= 75) finishCurrentModule();
}

function getThumbPinkyState(hand) {
  const wrist = hand.keypoints[0];
  const thumbTip = hand.keypoints[4];
  const thumbIp = hand.keypoints[3];
  const indexMcp = hand.keypoints[5];
  const pinkyMcp = hand.keypoints[17];

  const scale = Math.max(25, dist(wrist.x, wrist.y, indexMcp.x, indexMcp.y));
  const thumbOut =
    dist(thumbTip.x, thumbTip.y, pinkyMcp.x, pinkyMcp.y) > scale * 1.05 &&
    dist(thumbTip.x, thumbTip.y, thumbIp.x, thumbIp.y) > scale * 0.22;

  const idxOut = hand.keypoints[8].y < hand.keypoints[6].y - 6;
  const midOut = hand.keypoints[12].y < hand.keypoints[10].y - 6;
  const rngOut = hand.keypoints[16].y < hand.keypoints[14].y - 6;
  const pnkOut = hand.keypoints[20].y < hand.keypoints[18].y - 6;

  return {
    thumbOnly: thumbOut && !idxOut && !midOut && !rngOut && !pnkOut,
    pinkyOnly: pnkOut && !idxOut && !midOut && !rngOut,
  };
}

function checkFingerSwitch(detected) {
  if (gatePassed || detected.length < 2) return;

  const sorted = [...detected].sort(
    (a, b) => width - a.keypoints[0].x - (width - b.keypoints[0].x),
  );
  const left = getThumbPinkyState(sorted[0]);
  const right = getThumbPinkyState(sorted[sorted.length - 1]);
  const progEl = document.getElementById("finger-switch-progress");

  if (!fingerState.step1Done) {
    if (left.thumbOnly && right.pinkyOnly) {
      fingerState.step1Frames++;
      progEl.innerText = `1단계 인식 중 (${Math.min(100, Math.round((fingerState.step1Frames / 12) * 100))}%)`;
      if (fingerState.step1Frames >= 12) {
        fingerState.step1Done = true;
        document
          .getElementById("finger-step-1-card")
          .classList.replace("active", "done");
        document.getElementById("finger-step-2-card").classList.add("active");
        progEl.innerText =
          "2단계: 반대로 바꿔주세요! (왼손 새끼 · 오른손 엄지)";
      }
    }
  } else if (left.pinkyOnly && right.thumbOnly) {
    fingerState.step2Frames++;
    progEl.innerText = `2단계 인식 중 (${Math.min(100, Math.round((fingerState.step2Frames / 12) * 100))}%)`;
    if (fingerState.step2Frames >= 12) {
      document
        .getElementById("finger-step-2-card")
        .classList.replace("active", "done");
      finishCurrentModule();
    }
  }
}

function forcePassCam() {
  if (camMode === "RANDOM_CHECK") {
    faceDetected = true;
    finishCheck();
  } else if (["STRETCH", "DUAL_TRACE", "FINGER_SWITCH"].includes(camMode)) {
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
  if (gatePhase === "ROUTINE") {
    completeRoutine();
  } else {
    passGate();
  }
}

function completeRoutine() {
  stopCam();
  gatePhase = "BRAIN_GYM";

  const myRoutine = MEMBERS[myId].routine;
  const gymPool = ["DUAL_TRACE", "FINGER_SWITCH", "STRETCH"].filter(
    (type) => type.toLowerCase() !== myRoutine,
  );
  const nextGym = gymPool[Math.floor(Math.random() * gymPool.length)];

  launchActivityModule(nextGym, "BRAIN_GYM");
}

function launchActivityModule(type, phase) {
  document.querySelectorAll(".gate-module").forEach((el) => {
    el.style.display = "none";
  });
  document.getElementById("live-gate-wait-banner").style.display = "none";

  const me = MEMBERS[myId];
  const badge = document.getElementById("gate-step-badge");
  const heading = document.getElementById("gate-heading");

  if (phase === "ROUTINE") {
    badge.innerText = `1단계 · ${me.name} 루틴`;
    badge.style.background = me.bg;
    badge.style.color = me.color;
  } else {
    badge.innerText = `2단계 · 두뇌체조`;
    badge.style.background = "#EEF2FF";
    badge.style.color = "#3238B6";
  }

  const mode = type.toUpperCase();

  if (mode === "STRETCH") {
    heading.innerText = "목 스트레칭 & 자세 점검";
    document.getElementById("module-stretch").style.display = "flex";
    stretchState = { leftDone: false, rightDone: false, holdFrames: 0 };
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
  } else if (mode === "VOCAB") {
    heading.innerText = "영단어 복습 테스트";
    document.getElementById("module-vocab").style.display = "flex";
    buildVocabQuiz();
  } else if (mode === "DUAL_TRACE") {
    heading.innerText = "양손 다른 문양 따라 그리기";
    document.getElementById("module-dual-trace").style.display = "flex";
    setupDualShapes();
    startCam("DUAL_TRACE", "양손 검지로 좌우 문양 따라 그리기");
  } else if (mode === "FINGER_SWITCH") {
    heading.innerText = "엄지 · 새끼손가락 엇갈려 펴기";
    document.getElementById("module-finger-switch").style.display = "flex";
    fingerState = { step1Frames: 0, step1Done: false, step2Frames: 0 };
    const c1 = document.getElementById("finger-step-1-card");
    const c2 = document.getElementById("finger-step-2-card");
    c1.classList.add("active");
    c1.classList.remove("done");
    c2.classList.remove("active", "done");
    document.getElementById("finger-switch-progress").innerText =
      "1단계 손모양 인식 대기 중...";
    startCam("FINGER_SWITCH", "그림의 손모양을 따라 해주세요");
  }
}

function setupDualShapes() {
  const shadows = getShadows();
  const breakIdx = Math.max(0, currentSession - 1);

  const myShape =
    shadows[myId]?.breaks?.[breakIdx]?.shape?.length >= 3
      ? shadows[myId].breaks[breakIdx].shape
      : SHAPES.star;

  let otherShape = SHAPES.circle;
  let otherLabel = "기본 도형 (원)";

  if (partnerId !== null && shared?.liveBreakMessage?.shape?.length >= 3) {
    otherShape = shared.liveBreakMessage.shape;
    otherLabel = `${MEMBERS[partnerId].name}의 문양`;
  } else {
    const other = MEMBERS.find(
      (m) =>
        m.id !== myId && shadows[m.id]?.breaks?.[breakIdx]?.shape?.length >= 3,
    );
    if (other) {
      otherShape = shadows[other.id].breaks[breakIdx].shape;
      otherLabel = `${other.name}의 문양`;
    } else {
      const defaults = [
        { pts: SHAPES.circle, label: "기본 도형 (원)" },
        { pts: SHAPES.triangle, label: "기본 도형 (삼각형)" },
        { pts: SHAPES.star, label: "기본 도형 (별)" },
      ];
      const pick = defaults[currentSession % defaults.length];
      otherShape = pick.pts;
      otherLabel = pick.label;
    }
  }

  const myOnLeft = Math.random() < 0.5;
  traceState = {
    leftShape: myOnLeft ? myShape : otherShape,
    rightShape: myOnLeft ? otherShape : myShape,
    leftDone: new Array((myOnLeft ? myShape : otherShape).length).fill(false),
    rightDone: new Array((myOnLeft ? otherShape : myShape).length).fill(false),
    leftTrail: [],
    rightTrail: [],
  };

  document.getElementById("left-shape-tag").innerText = myOnLeft
    ? "왼손: 내가 그린 문양"
    : `왼손: ${otherLabel}`;
  document.getElementById("right-shape-tag").innerText = myOnLeft
    ? `오른손: ${otherLabel}`
    : "오른손: 내가 그린 문양";
  drawPreviewCanvas("left-shape-preview", traceState.leftShape, "#10B981");
  drawPreviewCanvas("right-shape-preview", traceState.rightShape, "#3238B6");
  document.getElementById("dual-trace-progress").innerText =
    "왼손 0% · 오른손 0%";
}

function drawPreviewCanvas(canvasId, pts, color) {
  const cnv = document.getElementById(canvasId);
  if (!cnv || !pts.length) return;
  const ctx = cnv.getContext("2d");
  ctx.clearRect(0, 0, cnv.width, cnv.height);

  ctx.beginPath();
  pts.forEach((pt, i) => {
    const x = (pt.x / 280) * (cnv.width - 24) + 12;
    const y = (pt.y / 160) * (cnv.height - 20) + 10;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();

  const sx = (pts[0].x / 280) * (cnv.width - 24) + 12;
  const sy = (pts[0].y / 160) * (cnv.height - 20) + 10;
  ctx.beginPath();
  ctx.arc(sx, sy, 5, 0, Math.PI * 2);
  ctx.fillStyle = "#FF4D4D";
  ctx.fill();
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
    const banner = document.getElementById("live-gate-wait-banner");
    banner.style.display = "block";
    banner.innerText = `${MEMBERS[partnerId].name} 대기 중...`;
    syncGateStatus();
  }
}

function syncGateStatus() {
  const partner = MEMBERS[partnerId];
  if (!partner) return;

  const guest = Array.isArray(guests)
    ? guests.find((g) => g.memberId === partnerId)
    : null;
  const imgEl = document.getElementById("partner-live-cam-img");
  const phEl = document.getElementById("partner-cam-placeholder");
  const pTile = document.getElementById("partner-cam-tile");
  const pLabel = document.getElementById("partner-cam-tile-label");

  if (guest?.liveCamFrame) {
    imgEl.src = guest.liveCamFrame;
    imgEl.style.display = "block";
    phEl.style.display = "none";
  } else if (demoFriendId === partnerId) {
    phEl.innerText = partner.name;
    phEl.style.display = "block";
    imgEl.style.display = "none";
  }

  const partnerDone = Boolean(
    guest?.brainGymPassed || (demoFriendId === partnerId && gatePassed),
  );
  pTile.classList.toggle("passed", partnerDone);
  pLabel.innerText = partnerDone ? `${partner.name} · 완료` : partner.name;

  if (gatePassed && partnerDone) resumeNextSession();
}

function resumeNextSession() {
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
  document.getElementById("current-user-swatch").style.background = me.color;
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

  if (shared) {
    if (!Array.isArray(shared.vocab))
      shared.vocab = structuredClone(DEFAULT_VOCAB);
    shared.vocab.push({ word, meaning, wrongCount: 0 });
  }
  wEl.value = "";
  mEl.value = "";
  renderVocabList();
}

function removeVocab(idx) {
  if (shared?.vocab?.length > 3) {
    shared.vocab.splice(idx, 1);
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
  return calMonthIndex(now.getFullYear(), now.getMonth()) - (CAL_KEEP_MONTHS - 1);
}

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
  const el = document.getElementById("home-focus-time");
  if (el) el.innerText = fmtFocusClock(getTodayFocusSec());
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
  if (id !== myId && getOnlineIds().has(id)) {
    partnerId = id;
    partnerWasPresent = false;
    openSetup();
  }
}

function startStudy() {
  const onlineFriend = MEMBERS.find(
    (m) => m.id !== myId && getOnlineIds().has(m.id),
  );
  partnerId = onlineFriend ? onlineFriend.id : null;
  partnerWasPresent = false;
  openSetup();
}

function openSetup() {
  state = "SETUP";
  document.getElementById("figma-comment-input-box").style.display = "none";
  document.getElementById("figma-active-pin").style.display = "none";
  if (partnerId !== null && typeof shared?.liveSharedSessions === "number") {
    totalSessions = shared.liveSharedSessions;
  }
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
  if (partnerId !== null && shared) shared.liveSharedSessions = totalSessions;
  renderSessions();
  updateEndTime();
}

function removeSession() {
  if (totalSessions <= 2) return;
  totalSessions--;
  if (partnerId !== null && shared) shared.liveSharedSessions = totalSessions;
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

function initCursorTrack() {
  window.addEventListener("mousemove", (e) => {
    if (state === "SETUP" && partnerId !== null) {
      cursorPos = {
        x: Math.round((e.clientX / window.innerWidth) * 1000) / 10,
        y: Math.round((e.clientY / window.innerHeight) * 1000) / 10,
      };
    }
  });
}

function onSetupBgClick(e) {
  if (state !== "SETUP" || partnerId === null) return;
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
  setTimeout(() => inp.focus(), 10);
}

function onPinInputKey(e) {
  if (e.key === "Enter") {
    e.preventDefault();
    submitPin();
  } else if (e.key === "Escape")
    document.getElementById("figma-comment-input-box").style.display = "none";
}

function submitPin() {
  const text = document.getElementById("figma-comment-input").value.trim();
  document.getElementById("figma-comment-input-box").style.display = "none";
  if (!text) return;
  const pin = {
    id: Date.now(),
    senderId: myId,
    text,
    xPct: pinPos.x,
    yPct: pinPos.y,
  };
  if (shared) shared.liveSetupPin = pin;
  renderPin(pin);
}

function renderPin(pin) {
  if (!pin) return;
  const sender = MEMBERS[pin.senderId] || MEMBERS[0];
  const el = document.getElementById("figma-active-pin");
  document.getElementById("figma-pin-author").innerText = sender.name;
  document.getElementById("figma-pin-author").style.background = sender.color;
  document.getElementById("figma-pin-text").innerText = pin.text;
  el.style.left = `${pin.xPct}%`;
  el.style.top = `${pin.yPct}%`;
  el.style.display = "inline-flex";
}

function syncSetupCollab() {
  const partner = MEMBERS[partnerId];
  if (!partner) return;
  const cursorEl = document.getElementById("partner-live-cursor");
  const nameEl = document.getElementById("partner-cursor-name");
  const guest = Array.isArray(guests)
    ? guests.find((g) => g.memberId === partnerId)
    : null;

  if (guest?.activeState === "SETUP") {
    cursorEl.style.display = "flex";
    cursorEl.style.color = partner.color;
    nameEl.style.background = partner.color;
    nameEl.innerText = partner.name;
    cursorEl.style.left = `${guest.cursorX || 50}%`;
    cursorEl.style.top = `${guest.cursorY || 50}%`;
  } else if (demoFriendId === partnerId) {
    const t = Date.now() / 1200;
    cursorEl.style.display = "flex";
    cursorEl.style.color = partner.color;
    nameEl.style.background = partner.color;
    nameEl.innerText = partner.name;
    cursorEl.style.left = `${52 + Math.cos(t) * 14}%`;
    cursorEl.style.top = `${42 + Math.sin(t) * 8}%`;
  } else {
    cursorEl.style.display = "none";
  }

  if (shared?.liveSetupPin && shared.liveSetupPin.id !== lastPinId) {
    lastPinId = shared.liveSetupPin.id;
    renderPin(shared.liveSetupPin);
  }
  if (
    typeof shared?.liveSharedSessions === "number" &&
    shared.liveSharedSessions !== totalSessions
  ) {
    totalSessions = shared.liveSharedSessions;
    renderSessions();
    updateEndTime();
  }
}

// ==========================================
// 9. 집중 세션 & 일시정지(가로선 마커) & 불시검문
// ==========================================
function startSet() {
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

  renderStepBlocks("session-step-blocks", "WORK");
  renderStudyRoom();

  const pauseBox = document.getElementById("pause-reason-box");
  pauseBox.style.display = "none";
  pauseBox.dataset.partnerPaused = "false";
  document.getElementById("btn-pause-toggle").style.display = "flex";
  document.getElementById("live-check-result-banner").style.display = "none";

  activeWorkSec = currentSession === totalSessions ? LAST_WORK_SEC : WORK_SEC;
  timeLeft = activeWorkSec;
  lastWallTime = Date.now();
  checksDone = 0;
  missCount = 0;
  pauseCount = 0;
  sessionEvents = [];

  checkPoints = [
    Math.floor(activeWorkSec * 0.75),
    Math.floor(activeWorkSec * 0.45),
    Math.floor(activeWorkSec * 0.18),
  ];

  document.getElementById("work-timer").innerText = fmtTime(timeLeft);
  updateWorkBadges();
}

function renderStudyRoom() {
  const stage = document.getElementById("study-room-stage");
  if (!stage) return;
  const shadows = getShadows();
  const isLive = partnerId !== null;
  stage.classList.toggle("two-seats", isLive);

  const visible = isLive
    ? MEMBERS.filter((m) => m.id === myId || m.id === partnerId)
    : MEMBERS;
  stage.innerHTML = visible
    .map((m) => {
      const isMe = m.id === myId;
      const isGhost = !isMe && m.id !== partnerId;
      const fillBg = isGhost
        ? "linear-gradient(180deg, #C4B5FD 0%, #8B5CF6 100%)"
        : m.color;
      const label = isMe
        ? `${m.name} (나 · ${m.city})`
        : isGhost
          ? `${shadows[m.id]?.dateLabel || "11/22"} ${m.name} (${m.city})`
          : `${m.name} (${m.city})`;

      return `
      <div class="room-seat-card ${isGhost ? "is-ghost" : "is-live"}" id="seat-card-${m.id}" style="--char-accent:${m.color};">
        <div class="speech-bubble" id="speech-bubble-${m.id}">${withSubject(m.name)} 공부하는 중...</div>
        <div class="seat-main-row">
          <div class="char-desk-unit">
            <div class="char-figure">
              <div class="char-head"><div class="char-hair-cap"></div><div class="char-eyes"><i></i><i></i></div></div>
              <div class="char-torso"></div>
            </div>
            <div class="char-desk-3d"><div class="desk-laptop"></div><div class="desk-top-surface"></div><div class="desk-front-panel"></div></div>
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
      timeLeft <= checkPoints[checksDone] &&
      camMode === "OFF"
    ) {
      startCheck(false);
    }

    if (timeLeft <= 0) {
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
      getYellowCards() >= 2 ? enterGate(true) : enterGate(false);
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

function addTrackDot(memberId, pct, color, title, customId = "") {
  const track = document.getElementById(`v-gauge-track-${memberId}`);
  if (!track) return;
  const dot = document.createElement("div");
  if (customId) dot.id = customId;
  dot.className = "vertical-check-dot";
  dot.style.bottom = `${Math.min(96, Math.max(4, pct))}%`;
  dot.style.background = color;
  dot.title = title;
  track.appendChild(dot);
}

function addPauseLine(memberId, pct, title) {
  const track = document.getElementById(`v-gauge-track-${memberId}`);
  if (!track) return;
  const line = document.createElement("div");
  line.className = "vertical-pause-line";
  line.style.bottom = `${Math.min(96, Math.max(4, pct))}%`;
  line.title = title;
  track.appendChild(line);
}

function pauseWork() {
  if (isPaused) return;
  isPaused = true;
  pauseSec = 0;
  lastWallTime = Date.now();

  const box = document.getElementById("pause-reason-box");
  box.dataset.partnerPaused = "false";
  document.getElementById("btn-pause-toggle").style.display = "none";
  box.style.display = "flex";
  document.getElementById("pause-reason-input").style.display = "block";
  document.getElementById("pause-reason-input").value = "";
  document.getElementById("paused-elapsed-sec").innerText = "0";

  addPauseLine(
    myId,
    ((activeWorkSec - timeLeft) / activeWorkSec) * 100,
    "일시정지 구간",
  );
}

function syncPartnerPause(name) {
  if (isPaused) return;
  isPaused = true;
  pauseSec = 0;
  lastWallTime = Date.now();

  const box = document.getElementById("pause-reason-box");
  box.dataset.partnerPaused = "true";
  document.getElementById("btn-pause-toggle").style.display = "none";
  box.style.display = "flex";
  document.getElementById("pause-reason-input").style.display = "none";
  box.querySelector(".pause-warning").innerHTML =
    `${name} 일시정지 (<span id="paused-elapsed-sec">0</span>초 경과)`;

  addPauseLine(
    partnerId,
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
  box.querySelector(".pause-warning").innerHTML =
    `일시정지 (<span id="paused-elapsed-sec">0</span>초 경과)`;
  document.getElementById("btn-pause-toggle").style.display = "flex";
}

function resumeWork() {
  const box = document.getElementById("pause-reason-box");
  if (box.dataset.partnerPaused === "true") {
    clearPartnerPause();
    return;
  }

  const reason =
    document.getElementById("pause-reason-input").value.trim() || "사유 없음";
  isPaused = false;
  lastWallTime = Date.now();
  pauseCount++;
  pauseLogs.push({ session: currentSession, seconds: pauseSec, reason });

  box.style.display = "none";
  document.getElementById("btn-pause-toggle").style.display = "flex";
  updateWorkBadges();
}

function startCheck(fromPartner = false) {
  if (camMode !== "OFF" || isPaused) return;
  faceDetected = false;

  if (partnerId !== null && !fromPartner && shared) {
    lastTriggerId = Date.now();
    shared.liveCheckTrigger = lastTriggerId;
  }

  startCam("RANDOM_CHECK", `불시 검문 (${checksDone + 1}/3)`);
  clearTimeout(camTimer);
  camTimer = setTimeout(finishCheck, 4000);
}

function triggerCheckNow() {
  if (state === "WORK" && checksDone < 3 && !isPaused) startCheck(false);
}

function finishCheck() {
  clearTimeout(camTimer);
  stopCam();
  checksDone++;
  if (my) my.lastCheckPassed = faceDetected;

  const pct = ((activeWorkSec - timeLeft) / activeWorkSec) * 100;
  if (faceDetected) {
    sessionEvents.push({
      pct: Math.round(pct),
      type: "PASS",
      label: "불시 검문 통과",
    });
    addTrackDot(myId, pct, "#10B981", "불시 검문 통과");
  } else {
    missCount++;
    sessionEvents.push({
      pct: Math.round(pct),
      type: "MISS",
      label: "불시 검문 이탈",
    });
    addTrackDot(myId, pct, "#FF4D4D", "불시 검문 이탈");
  }
  updateWorkBadges();

  if (partnerId !== null) {
    const partner = MEMBERS[partnerId];
    const banner = document.getElementById("live-check-result-banner");
    setTimeout(() => {
      const guest = Array.isArray(guests)
        ? guests.find((g) => g.memberId === partnerId)
        : null;
      const partnerOk =
        typeof guest?.lastCheckPassed === "boolean"
          ? guest.lastCheckPassed
          : true;
      banner.innerText = `검문 결과 — 나: ${faceDetected ? "성공" : "실패"} · ${partner.name}: ${partnerOk ? "성공" : "실패"}`;
      banner.style.display = "block";
    }, 500);
  }
}

// ==========================================
// 10. 5분 휴식 & 메시지/도형 전송
// ==========================================
function openBreak() {
  state = "BREAK";
  stopCam();
  switchScreen("screen-break");
  renderStepBlocks("break-step-blocks", "BREAK");
  collapseMsgCard(true);

  const cards = getYellowCards();
  const vBox = document.getElementById("verdict-box");
  const rBtn = document.getElementById("btn-retry-session");
  vBox.style.display = cards >= 2 ? "block" : "none";
  rBtn.style.display = cards >= 2 ? "block" : "none";
  if (cards >= 2) vBox.innerText = `레드카드 (옐로카드 ${cards}장)`;

  if (partnerId === null) {
    const shadows = getShadows();
    const other = MEMBERS.find(
      (m) => m.id !== myId && shadows[m.id]?.breaks?.[currentSession - 1]?.msg,
    );
    if (other) {
      document.getElementById("popup-msg-sender").innerText = other.name;
      document.getElementById("popup-msg-content").innerText =
        shadows[other.id].breaks[currentSession - 1].msg;
      document.getElementById("friend-msg-popup").style.display = "flex";
    }
  }

  timeLeft = BREAK_SEC;
  lastWallTime = Date.now();
  document.getElementById("break-timer").innerText = fmtTime(timeLeft);
}

function closeMsgPopup() {
  document.getElementById("friend-msg-popup").style.display = "none";
}

function toggleMsgCardAction() {
  isMsgExpanded ? sendBreakMsg() : expandMsgCard();
}

function expandMsgCard() {
  isMsgExpanded = true;
  document.getElementById("msg-prompt-card").classList.add("expanded");
  document.getElementById("msg-card-title").innerText = "응원 메시지 & 도형";
  document.getElementById("btn-cancel-msg-composer").style.display =
    "inline-block";
  document.getElementById("msg-saved-toast").style.display = "none";
  const btn = document.getElementById("btn-msg-card-action");
  btn.className = "btn-main";
  btn.style.padding = "14px 28px";
  btn.innerText = "보내기";
  clearDrawPad();
}

function collapseMsgCard(reset = false) {
  isMsgExpanded = false;
  const card = document.getElementById("msg-prompt-card");
  if (!card) return;
  card.classList.remove("expanded");
  document.getElementById("msg-card-title").innerText = "응원 메시지";
  document.getElementById("btn-cancel-msg-composer").style.display = "none";
  const btn = document.getElementById("btn-msg-card-action");
  btn.className = "btn-sub";
  btn.style.padding = "16px 28px";
  btn.innerText = "작성하기";

  if (reset) {
    document.getElementById("msg-saved-toast").style.display = "none";
    const inp = document.getElementById("my-break-msg-input");
    if (inp) inp.value = "";
    clearDrawPad();
  }
}

function initDrawPad() {
  const cnv = document.getElementById("shape-draw-canvas");
  if (!cnv) return;
  const ctx = cnv.getContext("2d");
  const getPos = (e) => {
    const r = cnv.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: cx - r.left, y: cy - r.top };
  };
  const start = (e) => {
    isDrawing = true;
    const p = getPos(e);
    drawnPoints.push(p);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };
  const move = (e) => {
    if (!isDrawing) return;
    e.preventDefault();
    const p = getPos(e);
    drawnPoints.push(p);
    ctx.strokeStyle = "#3238B6";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };
  const end = () => {
    isDrawing = false;
  };

  cnv.addEventListener("mousedown", start);
  cnv.addEventListener("mousemove", move);
  window.addEventListener("mouseup", end);
  cnv.addEventListener("touchstart", start, { passive: false });
  cnv.addEventListener("touchmove", move, { passive: false });
  cnv.addEventListener("touchend", end);
}

function clearDrawPad() {
  drawnPoints = [];
  const cnv = document.getElementById("shape-draw-canvas");
  if (cnv) cnv.getContext("2d").clearRect(0, 0, cnv.width, cnv.height);
}

function sendBreakMsg() {
  const msg = document.getElementById("my-break-msg-input").value.trim();
  if (!msg && drawnPoints.length < 5) return;

  const finalMsg = msg ? `"${msg}"` : `"${currentSession}세션 화이팅!"`;
  const shape =
    drawnPoints.length >= 5
      ? drawnPoints.filter(
          (_, i) => i % Math.max(1, Math.floor(drawnPoints.length / 20)) === 0,
        )
      : SHAPES.star;

  if (shared?.shadows) {
    if (!shared.shadows[myId])
      shared.shadows[myId] = { dateLabel: fmtDate(), events: [], breaks: [] };
    shared.shadows[myId].dateLabel = fmtDate();
    shared.shadows[myId].breaks[currentSession - 1] = { msg: finalMsg, shape };

    if (partnerId !== null) {
      shared.liveBreakMessage = {
        id: Date.now(),
        senderId: myId,
        targetId: partnerId,
        msg: finalMsg,
        shape,
      };
    }
  }

  collapseMsgCard(true);
  const toast = document.getElementById("msg-saved-toast");
  if (toast) {
    toast.innerText = "전송됨";
    toast.style.display = "block";
  }
}

// ==========================================
// 11. 완주, 대기방 & 실시간 동기화 유틸
// ==========================================
function openLobby() {
  state = "LIVE_LOBBY";
  lobbyLock = false;
  lobbyChoice = "STOP";
  lobbyPos = { x: 25, y: 48 };
  lastWallTime = Date.now();
  switchScreen("screen-live-lobby");

  const me = MEMBERS[myId];
  const pt = MEMBERS[partnerId];
  const myAv = document.getElementById("my-token-avatar");
  myAv.innerText = me.short;
  myAv.style.borderColor = me.color;
  myAv.style.background = me.bg;
  myAv.style.color = me.color;
  document.getElementById("my-token-name").innerText = `${me.name} (나)`;

  const ptAv = document.getElementById("partner-token-avatar");
  ptAv.innerText = pt.short;
  ptAv.style.borderColor = pt.color;
  ptAv.style.background = pt.bg;
  ptAv.style.color = pt.color;
  document.getElementById("partner-token-name").innerText = pt.name;

  document.getElementById("lobby-free-break-timer").innerText =
    fmtTime(freeBreakLeft);
  updateLobbyToken();
}

function setLobbyChoice(choice) {
  lobbyChoice = choice;
  lobbyPos = choice === "CONTINUE" ? { x: 75, y: 48 } : { x: 25, y: 48 };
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
      y: Math.max(24, Math.min(84, ((cy - r.top) / r.height) * 100)),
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

function syncLobby() {
  const partner = MEMBERS[partnerId];
  if (!partner) return;
  const guest = Array.isArray(guests)
    ? guests.find((g) => g.memberId === partnerId)
    : null;
  let pChoice = "STOP",
    px = 25,
    py = 68;

  if (guest?.inLiveLobby) {
    pChoice = guest.lobbyChoice || "STOP";
    px =
      typeof guest.lobbyX === "number"
        ? guest.lobbyX
        : pChoice === "CONTINUE"
          ? 75
          : 25;
    py =
      typeof guest.lobbyY === "number" ? Math.min(84, guest.lobbyY + 14) : 68;
  } else if (demoFriendId === partnerId) {
    pChoice = lobbyChoice;
    px = pChoice === "CONTINUE" ? 75 : 25;
  }

  const pToken = document.getElementById("partner-lobby-token");
  if (pToken) {
    pToken.style.left = `${px}%`;
    pToken.style.top = `${py}%`;
  }

  const status = document.getElementById("lobby-sync-status");
  if (lobbyChoice === "CONTINUE" && pChoice === "CONTINUE") {
    status.innerText = "모두 준비 완료 · 곧 시작합니다";
    if (!lobbyLock) {
      lobbyLock = true;
      setTimeout(() => {
        if (state === "LIVE_LOBBY") startSet();
      }, 1200);
    }
  } else if (lobbyChoice === "CONTINUE") {
    status.innerText = `${partner.name} 대기 중`;
  } else if (pChoice === "CONTINUE") {
    status.innerText = `${partner.name} 준비 완료`;
  } else {
    status.innerText = "멈추기 대기 중";
  }
}

function openComplete() {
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
    btn.classList.add("active");
    btn.innerText = `🟢 ${other.name} 라이브 중`;
  } else {
    demoFriendId = null;
    btn.classList.remove("active");
    btn.innerText = "🟢 라이브 시뮬레이션";
  }
  syncRoomState();
}

function getOnlineIds() {
  const set = new Set();
  if (state !== "ACCOUNT_SELECT") set.add(myId);
  if (Array.isArray(guests))
    guests.forEach((g) => {
      if (typeof g.memberId === "number") set.add(g.memberId);
    });
  if (demoFriendId !== null) set.add(demoFriendId);
  return set;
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
  }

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
            !["ACCOUNT_SELECT", "START"].includes(g.activeState),
        ));
    if (connected) partnerWasPresent = true;
    else if (partnerWasPresent) {
      goHome();
      return;
    }
  }

  if (state === "SETUP" && partnerId !== null) syncSetupCollab();
  if (state === "RETURN" && partnerId !== null) syncGateStatus();
  if (state === "LIVE_LOBBY" && partnerId !== null) syncLobby();

  if (state === "WORK") {
    const myPct = ((activeWorkSec - timeLeft) / activeWorkSec) * 100;
    const shadows = getShadows();
    const visible =
      partnerId !== null
        ? MEMBERS.filter((m) => m.id === myId || m.id === partnerId)
        : MEMBERS;

    visible.forEach((m) => {
      const fillEl = document.getElementById(`v-gauge-fill-${m.id}`);
      const bubbleEl = document.getElementById(`speech-bubble-${m.id}`);
      if (!fillEl || !bubbleEl) return;
      const subj = withSubject(m.name);

      if (m.id === myId) {
        fillEl.style.height = `${myPct}%`;
        bubbleEl.innerText = isPaused
          ? `${subj} 일시정지 중...`
          : `${subj} 공부하는 중...`;
      } else if (m.id === partnerId) {
        const guest = Array.isArray(guests)
          ? guests.find((g) => g.memberId === m.id)
          : null;
        if (guest?.isLiveStudying) {
          fillEl.style.height = `${guest.progressPct || 0}%`;
          bubbleEl.innerText = guest.isPaused
            ? `${subj} 일시정지 중...`
            : `${subj} 공부하는 중...`;
          if (guest.isPaused && !isPaused) syncPartnerPause(m.name);
          else if (
            !guest.isPaused &&
            isPaused &&
            document.getElementById("pause-reason-box").dataset
              .partnerPaused === "true"
          )
            clearPartnerPause();
        } else if (demoFriendId === m.id) {
          fillEl.style.height = `${myPct}%`;
          bubbleEl.innerText = isPaused
            ? `${subj} 일시정지 중...`
            : `${subj} 공부하는 중...`;
        } else {
          fillEl.style.height = "0%";
          bubbleEl.innerText = `${subj} 준비하는 중...`;
        }
      } else {
        fillEl.style.height = `${myPct}%`;
        bubbleEl.innerText = `${subj} 공부하는 중...`;
        shadows[m.id]?.events?.forEach((ev, idx) => {
          const dotId = `ghost-ev-${m.id}-${idx}`;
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

    if (
      partnerId !== null &&
      shared?.liveCheckTrigger &&
      shared.liveCheckTrigger !== lastTriggerId
    ) {
      lastTriggerId = shared.liveCheckTrigger;
      if (camMode === "OFF" && !isPaused && checksDone < 3) startCheck(true);
    }
  }

  if (state === "BREAK" && partnerId !== null && shared?.liveBreakMessage) {
    const msg = shared.liveBreakMessage;
    if (msg.id && msg.id !== lastMsgId && msg.senderId === partnerId) {
      lastMsgId = msg.id;
      document.getElementById("popup-msg-sender").innerText =
        MEMBERS[msg.senderId].name;
      document.getElementById("popup-msg-content").innerText = msg.msg;
      document.getElementById("friend-msg-popup").style.display = "flex";
    }
  }
}

function switchScreen(id) {
  document
    .querySelectorAll(".screen")
    .forEach((s) => s.classList.remove("active"));
  document.getElementById(id).classList.add("active");

  const header = document.getElementById("app-header");
  const camBadge = document.getElementById("cam-status");
  const modeBadge = document.getElementById("room-mode-badge");
  const collab = document.getElementById("live-setup-collab-layer");

  if (collab)
    collab.style.display =
      id === "screen-setup" && partnerId !== null ? "block" : "none";

  if (
    id === "screen-start" ||
    id === "screen-account-select" ||
    id === "screen-calendar"
  ) {
    header.style.display = "none";
  } else {
    header.style.display = "flex";
    camBadge.style.display = [
      "screen-calendar",
      "screen-live-lobby",
      "screen-vocab",
    ].includes(id)
      ? "none"
      : "flex";
    modeBadge.className = partnerId !== null ? "mode-badge live" : "mode-badge";
    modeBadge.innerText =
      partnerId !== null
        ? `🟢 ${MEMBERS[partnerId].name} 라이브`
        : "기록 동기화";
  }
}

function renderStepBlocks(id, phase) {
  const wrap = document.getElementById(id);
  if (!wrap) return;
  wrap.innerHTML = Array.from({ length: totalSessions }, (_, i) => {
    const s = i + 1;
    let cls = "step-block";
    if (s < currentSession) cls += " done";
    else if (s === currentSession)
      cls += phase === "WORK" ? " current" : " break-current";
    return `<div class="${cls}"></div>`;
  }).join("");
}

function getShadows() {
  return shared?.shadows || DEFAULT_SHADOWS;
}
function getYellowCards() {
  return missCount + pauseCount;
}

function updateWorkBadges() {
  document.getElementById("yellow-card-badge").innerText =
    `옐로카드 ${getYellowCards()}장`;
  const m = Math.floor(Math.max(0, freeBreakLeft) / 60);
  const s = Math.floor(Math.max(0, freeBreakLeft) % 60);
  document.getElementById("free-break-remain-text").innerText =
    `${m}분 ${String(s).padStart(2, "0")}초`;
}

function saveHeartbeat() {
  if (state !== "ACCOUNT_SELECT" && shared?.lastSeen)
    shared.lastSeen[myId] = fmtNow();
}

function saveShadowEvents() {
  if (!shared?.shadows) return;
  if (!shared.shadows[myId])
    shared.shadows[myId] = { dateLabel: fmtDate(), events: [], breaks: [] };
  shared.shadows[myId].dateLabel = fmtDate();
  shared.shadows[myId].events = [...sessionEvents];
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
  timeSpeed = timeSpeed === 1 ? 60 : 1;
  const btn = document.getElementById("btn-speed");
  btn.classList.toggle("active", timeSpeed === 60);
  btn.innerText = timeSpeed === 60 ? "1배속 복귀" : "60배속 전환";
  document.getElementById("sim-speed-label").innerText = `${timeSpeed}x`;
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
  }
}
