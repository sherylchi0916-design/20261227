// ===========================================
// EARTH GUARDIANS 3.0
// ISOMETRIC ADVENTURE GAME
// ===========================================

// 保留美術檔案的像素線條繪圖函式
const pixelLineHelper = window.line;

let questionTable;
let questionBank = [];
let bankFailed = false;
let validBank = false;

let stage = 0;

let score = 0;
let correctCount = 0;
let answeredCount = 0;

let started = false;
let ending = null;

let modalOpen = false;
let modalKind = "";

let carrying = null;
let nearby = null;

let currentQuestions = [];
let questionPosition = 0;
let activeQuestion = null;

let quizDone = [true, false, false, false];

let completedStages = new Set();
let answerHistory = [];
let particles = [];

let transition = 0;
let toastTimer;

let audioContext = null;
let soundEnabled = true;

const keyboard = new Set();

const touch = {
  up: false,
  down: false,
  left: false,
  right: false
};

const player = {
  x: 5,
  y: 14,

  direction: "front",
  moving: false,

  speed: 0.075
};

// ===========================================
// 地圖及關卡設定
// ===========================================

const LEVELS = [
  {
    title: "綠光小鎮",

    subtitle: "自然之心的冒險",

    chapter: "PROLOGUE — GREEN ISLAND",

    role: "eco",
    npcName: "環保精靈 Eco",

    story:
      "自然之心原本守護著這片土地。" +
      "但是森林遭到垃圾污染、海洋生物陷入危機，" +
      "城市也正浪費大量能源。" +
      "勇敢的守護者，請踏上旅程，找回三顆自然之心！",

    mission:
      "探索綠光小鎮，穿過橋樑，前往自然之門。",

    spawn: {
      x: 5,
      y: 14
    },

    npc: {
      x: 8,
      y: 11
    },

    exit: {
      x: 15,
      y: 5
    },

    items: [],
    bins: []
  },

  {
    title: "垃圾危機森林",

    subtitle: "第一章・森之心",

    chapter: "CHAPTER 01 — FOREST",

    role: "forest",

    npcName: "森林管理員・阿森",

    story:
      "森林中出現許多人類留下的垃圾。" +
      "請找出三樣物品，帶到正確的分類桶。" +
      "完成環境清理後，也別忘了接受我的知識挑戰。",

    mission:
      "拾取森林中的垃圾，將它們帶到正確的分類桶。",

    spawn: {
      x: 5,
      y: 14
    },

    npc: {
      x: 14,
      y: 6
    },

    exit: {
      x: 15,
      y: 4
    },

    items: [
      {
        id: "f1",

        x: 5,
        y: 11,

        label: "空寶特瓶",
        type: "bottle",
        kind: "carry",
        dest: "plastic",

        status: "ground"
      },

      {
        id: "f2",

        x: 8,
        y: 15,

        label: "乾淨廢紙",
        type: "paper",
        kind: "carry",
        dest: "paper",

        status: "ground"
      },

      {
        id: "f3",

        x: 12,
        y: 13,

        label: "香蕉皮",
        type: "peel",
        kind: "carry",
        dest: "compost",

        status: "ground"
      }
    ],

    bins: [
      {
        x: 14,
        y: 11,

        label: "塑膠回收",
        kind: "plastic"
      },

      {
        x: 15,
        y: 9,

        label: "紙類回收",
        kind: "paper"
      },

      {
        x: 17,
        y: 9,

        label: "廚餘分類",
        kind: "compost"
      }
    ]
  },

  {
    title: "受傷的藍色海洋",

    subtitle: "第二章・海之心",

    chapter: "CHAPTER 02 — OCEAN",

    role: "ocean",

    npcName: "海洋研究員・小藍",

    story:
      "海岸堆積著塑膠垃圾，還有一隻海龜遭到漁網纏住。" +
      "請收集海岸廢棄物，並通報專業海洋救援人員。" +
      "讓這座島嶼恢復原本的美麗吧！",

    mission:
      "將垃圾帶到收集站，並完成海龜救援。",

    spawn: {
      x: 5,
      y: 14
    },

    npc: {
      x: 12,
      y: 6
    },

    exit: {
      x: 14,
      y: 6
    },

    items: [
      {
        id: "o1",

        x: 5,
        y: 10,

        label: "海岸塑膠袋",
        type: "bag",
        kind: "carry",
        dest: "coast",

        status: "ground"
      },

      {
        id: "o2",

        x: 10,
        y: 14,

        label: "廢棄鋁罐",
        type: "can",
        kind: "carry",
        dest: "coast",

        status: "ground"
      },

      {
        id: "o3",

        x: 13,
        y: 8,

        label: "受困海龜",
        type: "net",
        kind: "rescue",

        status: "ground"
      }
    ],

    bins: [
      {
        x: 9,
        y: 9,

        label: "海岸收集站",
        kind: "coast"
      }
    ]
  },

  {
    title: "能源失衡城市",

    subtitle: "第三章・光之心",

    chapter: "CHAPTER 03 — ENERGY CITY",

    role: "city",

    npcName: "能源工程師・晴晴",

    story:
      "城市具有風力與太陽能設施，" +
      "卻因為不必要的電器及照明而浪費大量能源。" +
      "請協助操作三座能源控制站，" +
      "建立更永續的城市系統。",

    mission:
      "關閉閒置照明、減少待機耗電、完成綠能分配。",

    spawn: {
      x: 5,
      y: 14
    },

    npc: {
      x: 15,
      y: 6
    },

    exit: {
      x: 17,
      y: 7
    },

    items: [
      {
        id: "e1",

        x: 5,
        y: 11,

        label: "照明控制站",
        type: "lamp",
        kind: "lamps",

        status: "ground"
      },

      {
        id: "e2",

        x: 8,
        y: 14,

        label: "待機電力站",
        type: "plug",
        kind: "plug",

        status: "ground"
      },

      {
        id: "e3",

        x: 14,
        y: 12,

        label: "綠能分配站",
        type: "solar",
        kind: "grid",

        status: "ground"
      }
    ],

    bins: []
  }
];

// ===========================================
// CSV 題庫
// ===========================================

function preload() {
  questionTable = loadTable(
    "data/questions.csv",

    "csv",
    "header",

    () => {
      bankFailed = false;
    },

    error => {
      bankFailed = true;
      console.error(error);
    }
  );
}

function readBank() {
  if (bankFailed || !questionTable) return false;

  questionBank = [];

  for (let i = 0; i < questionTable.getRowCount(); i++) {
    const row = questionTable.getRow(i);

    const question = {
      id: row.getString("id"),

      level: Number(row.getString("level")),

      question: row.getString("question"),

      options: [
        row.getString("a"),
        row.getString("b"),
        row.getString("c"),
        row.getString("d")
      ],

      answer: row.getString("answer").trim().toUpperCase(),

      hint: row.getString("hint"),

      explanation: row.getString("explanation"),

      difficulty: row.getString("difficulty")
    };

    if (
      question.question &&
      question.options.every(Boolean) &&
      ["A", "B", "C", "D"].includes(question.answer)
    ) {
      questionBank.push(question);
    }
  }

  return (
    questionBank.length >= 10 &&

    [1, 2, 3].every(level =>
      questionBank.filter(
        question => question.level === level
      ).length >= 2
    )
  );
}

function shuffleArray(values) {
  const array = [...values];

  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [array[i], array[j]] = [array[j], array[i]];
  }

  return array;
}

function drawQuestions(level) {
  return shuffleArray(
    questionBank.filter(
      q => q.level === level
    )
  ).slice(0, 2).map(q => {
    const answerIndex = "ABCD".indexOf(q.answer);

    return {
      ...q,

      options: shuffleArray(
        q.options.map((text, index) => ({
          text,
          correct: index === answerIndex
        }))
      )
    };
  });
}

// ===========================================
// 初始化 p5.js
// ===========================================

function setup() {
  // 讓像素美術使用自己的線條工具
  window.line = pixelLineHelper;

  const canvas = createCanvas(
    WORLD_W,
    WORLD_H
  );

  canvas.parent("canvasBox");

  pixelDensity(1);
  noSmooth();

  frameRate(60);

  prepareArtwork(LEVELS);

  bindControls();

  validBank = readBank();

  if (!validBank) {
    updateHUD();

    showDialog(
      "eco",
      "SYSTEM",
      "題庫讀取失敗",

      `
        <p>
          請檢查 data/questions.csv，
          確認檔案存在且格式正確。
        </p>

        <p>
          請使用 Live Server 開啟遊戲。
        </p>
      `
    );

    addButton(
      "重新載入",
      () => location.reload()
    );

    return;
  }

  resetGame();
}

function resetGame() {
  stage = 0;

  score = 0;
  correctCount = 0;
  answeredCount = 0;

  started = false;
  ending = null;

  carrying = null;
  nearby = null;

  activeQuestion = null;

  questionPosition = 0;

  quizDone = [true, false, false, false];

  completedStages = new Set();

  answerHistory = [];
  particles = [];

  LEVELS.forEach(level => {
    level.items.forEach(item => {
      item.status = "ground";
    });
  });

  clearTimeout(toastTimer);
  $("toast").classList.add("hidden");

  resetPlayer();
  updateHUD();

  showDialog(
    "eco",

    "EARTH GUARDIANS",

    "地球守護者",

    `
      <p class="question">
        綠色復甦計畫
      </p>

      <p>
        一場關於森林、海洋與能源的
        像素世界冒險即將開始。
      </p>

      <div class="feedback info">
        移動：WASD 或方向鍵
        <br>
        互動：E 或空白鍵
        <br>
        接近提問者會自動觸發知識題。
      </div>

      <p>
        請完成三大區域的任務，
        找回自然之心。
      </p>
    `
  );

  addButton("開始冒險", showPrologue);
}

function resetPlayer() {
  const spawn = LEVELS[stage].spawn;

  player.x = spawn.x;
  player.y = spawn.y;

  player.direction = "front";
  player.moving = false;

  clearMovement();
}

function showPrologue() {
  showDialog(
    "eco",

    "PROLOGUE",

    "環保精靈 Eco",

    `
      <p>${escapeText(LEVELS[0].story)}</p>

      <p>
        三個地區都有不同的環境任務，
        以及兩道知識問題。
      </p>

      <div class="feedback good">
        完成六道知識題，至少答對四題，
        就能成為真正的地球守護者！
      </div>
    `
  );

  addButton("接受任務", () => {
    started = true;

    closeDialog();
    updateHUD();

    notify("沿著道路穿過橋樑，前往自然之門。");

    playSound("success");
  });
}

// ===========================================
// 遊戲畫面主迴圈
// ===========================================

function draw() {
  const map = ART.maps[stage];

  if (!map) {
    background("#628e9e");
    return;
  }

  if (
    started &&
    !modalOpen &&
    !ending
  ) {
    movePlayer();
    detectNearby();

  } else {
    player.moving = false;
  }

  drawWorld(map);

  const level = LEVELS[stage];

  // 依等角位置排序前後圖層
  const renderList = [];

  map.scenery.forEach(prop => {
    renderList.push({
      depth: prop.x + prop.y,

      render: () => drawScenery(map, prop)
    });
  });

  level.items.forEach(item => {
    renderList.push({
      depth: item.x + item.y + 0.01,

      render: () => {
        drawTask(
          map,
          item,
          distance(item) < 1.5
        );
      }
    });
  });

  level.bins.forEach(bin => {
    renderList.push({
      depth: bin.x + bin.y,

      render: () => {
        drawBin(
          map,
          bin,
          distance(bin) < 1.5
        );
      }
    });
  });

  renderList.push({
    depth: level.npc.x + level.npc.y,

    render: () => drawNPC(map, level)
  });

  renderList.push({
    depth: player.x + player.y + 0.03,

    render: () => drawPlayer(map)
  });

  if (!ending) {
    renderList.push({
      depth: level.exit.x + level.exit.y,

      render: () => {
        drawGate(
          map,
          level.exit,
          portalOpen()
        );
      }
    });
  }

  renderList.sort(
    (a, b) => a.depth - b.depth
  );

  renderList.forEach(object => {
    object.render();
  });

  if (stage === 2) {
    const turtle = level.items.find(
      item => item.id === "o3"
    );

    if (turtle && turtle.status === "done") {
      const position = iso(
        16.5 + Math.sin(frameCount * 0.025) * 0.5,
        3.4 + Math.sin(frameCount * 0.012) * 0.7
      );

      itemIcon(
        drawingContext,
        "net",
        position.x,
        position.y - 5
      );
    }
  }

  if (ending === "failure") {
    drawingContext.fillStyle = "#254a6235";

    drawingContext.fillRect(
      0, 0,
      WORLD_W,
      WORLD_H
    );
  }

  if (
    ending === "success" &&
    frameCount % 12 === 0
  ) {
    spawnParticles(
      random(100, 540),

      random(90, 300),

      "#ebedb8",

      4
    );
  }

  drawParticles();

  // 關卡轉場
  if (transition > 0) {
    drawingContext.fillStyle =
      `rgba(225,240,215,${transition})`;

    drawingContext.fillRect(
      0, 0,
      WORLD_W,
      WORLD_H
    );

    transition -= 0.035;
  }
}

function drawNPC(map, level) {
  drawSprite(
    map,
    level.role,

    level.npc,

    false
  );

  const p = project(
    map,

    level.npc.x,
    level.npc.y
  );

  if (stage > 0 && !quizDone[stage]) {
    const y =
      p.y - 42 +
      Math.round(
        Math.sin(frameCount * 0.08) * 2
      );

    diamond(
      drawingContext,

      p.x,
      y,

      12, 12,

      "#e4c486"
    );

    pixelText(
      drawingContext,

      "!",

      p.x,
      y,

      "#795d44",

      9
    );
  }

  if (distance(level.npc) < 2.0) {
    nameTag(
      drawingContext,

      p.x,
      p.y - 45,

      level.npcName,

      stage > 0 && quizDone[stage]
    );
  }
}

function drawPlayer(map) {
  drawSprite(
    map,
    "player",
    player,
    player.moving
  );

  const p = project(
    map,

    player.x,
    player.y
  );

  // 顯示玩家正在攜帶的道具
  if (carrying) {
    px(
      drawingContext,

      p.x + 7,
      p.y - 28,

      19, 19,

      "#e7ecd3"
    );

    itemIcon(
      drawingContext,

      carrying.type,

      p.x + 16,
      p.y - 19
    );
  }

  // 主角識別
  if (started && !modalOpen && !ending) {
    diamond(
      drawingContext,

      p.x,
      p.y + 4,

      7, 3,

      "#f1dda0"
    );
  }
}

// ===========================================
// 移動及碰撞
// ===========================================

function movePlayer() {
  let screenX = 0;
  let screenY = 0;

  if (
    keyboard.has("arrowleft") ||
    keyboard.has("a") ||
    touch.left
  ) {
    screenX--;
  }

  if (
    keyboard.has("arrowright") ||
    keyboard.has("d") ||
    touch.right
  ) {
    screenX++;
  }

  if (
    keyboard.has("arrowup") ||
    keyboard.has("w") ||
    touch.up
  ) {
    screenY--;
  }

  if (
    keyboard.has("arrowdown") ||
    keyboard.has("s") ||
    touch.down
  ) {
    screenY++;
  }

  player.moving =
    screenX !== 0 ||
    screenY !== 0;

  if (!player.moving) return;

  // 將螢幕方向轉換為等角世界方向
  let dx = screenX + screenY;
  let dy = screenY - screenX;

  const length = Math.hypot(dx, dy);

  dx /= length;
  dy /= length;

  let speed = player.speed;

  if (carrying) {
    speed *= 0.84;
  }

  const dt =
    Math.min(deltaTime, 34) / 16.667;

  const nextX =
    player.x + dx * speed * dt;

  const nextY =
    player.y + dy * speed * dt;

  if (allowed(nextX, nextY)) {
    player.x = nextX;
    player.y = nextY;

  } else {
    // 遇到障礙時沿著邊緣滑動
    if (allowed(nextX, player.y)) {
      player.x = nextX;
    }

    if (allowed(player.x, nextY)) {
      player.y = nextY;
    }
  }

  if (screenY < 0) {
    player.direction = "back";

  } else if (screenY > 0) {
    player.direction = "front";
  }
}

function allowed(x, y) {
  const map = ART.maps[stage];
  const level = LEVELS[stage];

  if (!walkable(map, x, y)) return false;

  // 避免與 NPC 重疊
  if (
    Math.hypot(
      x - level.npc.x,
      y - level.npc.y
    ) < 0.48
  ) {
    return false;
  }

  // 避免穿過分類桶
  for (const bin of level.bins) {
    if (
      Math.hypot(
        x - bin.x,
        y - bin.y
      ) < 0.42
    ) {
      return false;
    }
  }

  return true;
}

function distance(object) {
  return Math.hypot(
    player.x - object.x,

    player.y - object.y
  );
}

// ===========================================
// 接近物件與角色
// ===========================================

function detectNearby() {
  const level = LEVELS[stage];

  nearby = null;

  // 接近提問者時自動觸發題目
  if (
    stage > 0 &&
    !quizDone[stage] &&
    distance(level.npc) < 1.15
  ) {
    beginQuiz();
    return;
  }

  const targets = [];

  level.items.forEach(item => {
    if (item.status === "ground") {
      targets.push({
        kind: "item",

        object: item,

        distance: distance(item)
      });
    }
  });

  level.bins.forEach(bin => {
    targets.push({
      kind: "bin",

      object: bin,

      distance: distance(bin)
    });
  });

  targets.push({
    kind: "exit",

    object: level.exit,

    distance: distance(level.exit)
  });

  if (stage === 0 || quizDone[stage]) {
    targets.push({
      kind: "npc",

      object: level.npc,

      distance: distance(level.npc)
    });
  }

  targets.sort(
    (a, b) => a.distance - b.distance
  );

  if (
    !targets.length ||
    targets[0].distance > 1.25
  ) {
    $("prompt").classList.add("hidden");
    return;
  }

  nearby = targets[0];

  let message = "";

  if (nearby.kind === "item") {
    const item = nearby.object;

    message = item.kind === "carry"
      ? "E：拾取 " + item.label
      : "E：操作 " + item.label;
  }

  if (nearby.kind === "bin") {
    message = carrying
      ? "E：投放至 " + nearby.object.label
      : "E：" + nearby.object.label;
  }

  if (nearby.kind === "npc") {
    message = "E：與角色交談";
  }

  if (nearby.kind === "exit") {
    message = portalOpen()
      ? "E：進入下一區域"
      : "E：查看未完成任務";
  }

  $("prompt").textContent = message;

  $("prompt").classList.remove("hidden");
}

function interact() {
  if (
    modalOpen ||
    ending ||
    !started ||
    !validBank
  ) {
    return;
  }

  startAudio();

  if (!nearby) {
    notify("請先走近角色或任務物件。");
    return;
  }

  const target = nearby;

  if (target.kind === "item") {
    const item = target.object;

    if (item.kind === "carry") {
      pickUp(item);

    } else if (item.kind === "rescue") {
      rescueTurtle(item);

    } else if (item.kind === "lamps") {
      switchPuzzle(item, true);

    } else if (item.kind === "plug") {
      switchPuzzle(item, false);

    } else if (item.kind === "grid") {
      energyPuzzle(item);
    }

  } else if (target.kind === "bin") {
    deposit(target.object);

  } else if (target.kind === "npc") {
    talkNPC();

  } else if (target.kind === "exit") {
    enterPortal();
  }
}

// ===========================================
// 第一關：垃圾分類
// ===========================================

function pickUp(item) {
  if (item.status !== "ground") return;

  if (carrying) {
    notify(
      "背包已裝有 " +
      carrying.label +
      "，請先完成分類。"
    );

    playSound("wrong");

    return;
  }

  item.status = "carried";

  carrying = item;

  const p = project(
    ART.maps[stage],
    item.x, item.y
  );

  spawnParticles(
    p.x,
    p.y - 10,

    "#e7d9a0",

    13
  );

  notify(
    "已拾取 " +
    item.label +
    "，請帶到正確的分類站。"
  );

  playSound("pickup");

  updateHUD();
}

function deposit(bin) {
  if (!carrying) {
    const descriptions = {
      plastic:
        "這裡收集清空內容物且符合當地規定的塑膠回收物。",

      paper:
        "請將乾淨且沒有油污的紙類放到這裡。",

      compost:
        "有機廚餘請依照當地分類規範處理。",

      coast:
        "請將安全拾取的海岸垃圾送來，由工作人員進行分類。"
    };

    showDialog(
      LEVELS[stage].role,

      "COLLECTION STATION",

      bin.label,

      `<p>${escapeText(descriptions[bin.kind])}</p>`
    );

    addButton("了解", closeDialog);

    return;
  }

  if (carrying.dest !== bin.kind) {
    notify(
      "分類不正確！請重新確認 " +
      carrying.label +
      " 的類別。"
    );

    playSound("wrong");

    return;
  }

  const item = carrying;

  item.status = "done";

  carrying = null;

  const p = project(
    ART.maps[stage],
    bin.x, bin.y
  );

  spawnParticles(
    p.x, p.y - 16,

    "#e3ebaa",

    28
  );

  notify(item.label + " 已妥善處理！");

  playSound("success");

  updateHUD();
  checkComplete();
}

// ===========================================
// 第二關：海龜救援任務
// ===========================================

function rescueTurtle(item) {
  showDialog(
    "ocean",

    "OCEAN RESCUE",

    "受困的海龜",

    `
      <p class="question">
        海龜被廢棄漁網纏住了！
      </p>

      <p>
        為了安全，我們不能自己下海
        或直接拉扯牠身上的漁網。
      </p>

      <div class="feedback info">
        救援任務第一步：
        聯絡專業海洋動物救援人員。
      </div>
    `
  );

  addButton("通報救援隊", () => {
    playSound("hint");

    showDialog(
      "ocean",

      "RESCUE IN PROGRESS",

      "專業救援隊已抵達",

      `
        <p>
          救援人員已安全解除漁網，
          並且正在檢查海龜的健康狀況。
        </p>

        <div class="feedback good">
          救援任務第二步：保持安全距離，
          等待專業人員確認海龜可以回到海洋。
        </div>
      `
    );

    addButton("確認救援完成", () => {
      completeItem(
        item,

        "海龜救援成功！"
      );
    });
  });

  addButton(
    "稍後處理",
    closeDialog,
    false
  );
}

// ===========================================
// 第三關：照明及待機電力
// ===========================================

function switchPuzzle(item, lamps) {
  const devices = lamps
    ? [
        {
          name: "無人教室",
          on: true
        },
        {
          name: "空會議室",
          on: true
        },
        {
          name: "閒置照明",
          on: true
        }
      ]

    : [
        {
          name: "投影設備",
          on: true
        },
        {
          name: "展示螢幕",
          on: true
        }
      ];

  showDialog(
    "city",

    lamps
      ? "LIGHT CONTROL"
      : "STANDBY POWER",

    lamps
      ? "照明控制站"
      : "待機電力控制站",

    `
      <p>
        ${
          lamps
            ? "請關閉目前不需要使用的照明。"
            : "請使用模擬控制台關閉閒置電器，減少待機耗電。"
        }
      </p>

      <div class="machine">
        <div
          class="machine-lamps"
          id="switchControls"
        ></div>
      </div>

      <div
        id="deviceFeedback"
        class="feedback info"
      ></div>
    `
  );

  function render() {
    const controls = $("switchControls");

    controls.innerHTML = "";

    devices.forEach((device, index) => {
      const button =
        document.createElement("button");

      button.className =
        "switch" +
        (device.on ? "" : " off");

      button.innerHTML = `
        <span class="bulb">
          ${device.on ? "◈" : "○"}
        </span>

        <strong>
          ${escapeText(device.name)}
        </strong>

        <div>
          ${device.on ? "開啟中" : "已關閉"}
        </div>
      `;

      button.onclick = () => {
        devices[index].on = !devices[index].on;

        playSound("click");

        render();
      };

      controls.appendChild(button);
    });

    const remaining = devices.filter(
      device => device.on
    ).length;

    const feedback = $("deviceFeedback");

    feedback.className =
      remaining === 0
        ? "feedback good"
        : "feedback info";

    feedback.textContent =
      remaining === 0
        ? "所有不必要的設備皆已關閉。"
        : `尚有 ${remaining} 項閒置設備需要關閉。`;
  }

  render();

  addButton("確認節能設定", () => {
    if (devices.some(device => device.on)) {
      $("deviceFeedback").className =
        "feedback bad";

      $("deviceFeedback").textContent =
        "請先關閉所有不必要的設備。";

      playSound("wrong");

      return;
    }

    completeItem(
      item,

      "節能控制任務完成！"
    );
  });

  addButton(
    "稍後操作",
    closeDialog,
    false
  );
}

// ===========================================
// 第三關：再生能源配電
// ===========================================

function energyPuzzle(item) {
  const total = 6;

  const allocation = [0, 0, 0];

  const labels = [
    "醫療服務站",
    "公共照明",
    "閒置廣告看板"
  ];

  showDialog(
    "city",

    "GREEN ENERGY GRID",

    "再生能源分配站",

    `
      <p>
        太陽能系統共有 6 單位電力。
        請合理分配給需要的公共設施。
      </p>

      <div class="feedback info">
        醫療站需要 3 單位，
        公共照明需要 2 單位，
        閒置廣告看板不需要供電。
        剩餘能源將自動儲存。
      </div>

      <div class="machine">

        <strong id="energyRemaining"></strong>

        <div class="energy-meter">
          <div id="energyBar"></div>
        </div>

        <div id="powerControls"></div>

      </div>

      <div id="powerFeedback"></div>
    `
  );

  function render() {
    const used = allocation.reduce(
      (sum, value) => sum + value,
      0
    );

    const remaining = total - used;

    $("energyRemaining").textContent =
      `剩餘電力：${remaining} / 6`;

    $("energyBar").style.width =
      `${remaining / total * 100}%`;

    const controls = $("powerControls");

    controls.innerHTML = "";

    labels.forEach((label, index) => {
      const row = document.createElement("div");

      row.className = "power-row";

      const text = document.createElement("span");

      text.textContent = label;

      text.style.fontSize = "13px";

      const minus = document.createElement("button");
      minus.textContent = "−";

      const number = document.createElement("strong");
      number.textContent = allocation[index];

      const plus = document.createElement("button");
      plus.textContent = "+";

      minus.onclick = () => {
        if (allocation[index] > 0) {
          allocation[index]--;

          playSound("click");
          render();
        }
      };

      plus.onclick = () => {
        if (remaining > 0) {
          allocation[index]++;

          playSound("click");
          render();

        } else {
          $("powerFeedback").className =
            "feedback bad";

          $("powerFeedback").textContent =
            "電力不足，請重新調整分配。";

          playSound("wrong");
        }
      };

      row.append(
        text,
        minus,
        number,
        plus
      );

      controls.appendChild(row);
    });

    $("powerFeedback").textContent = "";
    $("powerFeedback").className = "";
  }

  render();

  addButton("確認電力分配", () => {
    if (
      allocation[0] !== 3 ||
      allocation[1] !== 2 ||
      allocation[2] !== 0
    ) {
      $("powerFeedback").className =
        "feedback bad";

      $("powerFeedback").textContent =
        "請重新確認必要設施的電力需求。";

      playSound("wrong");

      return;
    }

    completeItem(
      item,

      "綠能配電成功！已儲存剩餘的 1 單位電力。"
    );
  });

  addButton(
    "稍後操作",
    closeDialog,
    false
  );
}

function completeItem(item, message) {
  item.status = "done";

  closeDialog();

  const p = project(
    ART.maps[stage],

    item.x, item.y
  );

  spawnParticles(
    p.x,
    p.y - 12,

    "#dfeaad",

    35
  );

  playSound("success");

  notify(message);

  updateHUD();
  checkComplete();
}

// ===========================================
// 三位提問者：隨機兩題
// ===========================================

function beginQuiz() {
  if (
    modalOpen ||
    stage === 0 ||
    quizDone[stage]
  ) {
    return;
  }

  currentQuestions = drawQuestions(stage);

  questionPosition = 0;

  const level = LEVELS[stage];

  showDialog(
    level.role,

    "KNOWLEDGE CHALLENGE",

    level.npcName,

    `
      <p>
        真正的地球守護者，需要正確的環保知識。
        我準備了兩道問題，來看看你學到了什麼！
      </p>

      <div class="feedback info">
        第一次答對：10 分
        <br>
        第二次答對：5 分
        <br>
        兩次答錯：0 分
        <br>
        Eco 提示不扣分
      </div>
    `
  );

  addButton(
    "開始知識挑戰",

    showQuestion
  );
}

function showQuestion() {
  const q = currentQuestions[questionPosition];

  if (!q) {
    finishQuiz();
    return;
  }

  activeQuestion = {
    data: q,

    attempts: 0,

    resolved: false
  };

  const level = LEVELS[stage];

  showDialog(
    level.role,

    `QUESTION ${questionPosition + 1} / 2`,

    level.npcName,

    `
      <div class="meta">
        難度：${escapeText(q.difficulty)}
        ｜兩次作答機會
      </div>

      <p class="question">
        ${escapeText(q.question)}
      </p>

      <div
        class="options"
        id="quizOptions"
      ></div>

      <div id="quizFeedback"></div>

      <div
        id="ecoHint"
        class="hint-box hidden"
      >

        <img
          src="${ART.portraits.eco}"
          alt="Eco"
        >

        <div>
          <strong>環保精靈 Eco</strong>

          <p>
            ${escapeText(q.hint)}
          </p>
        </div>

      </div>
    `,

    "quiz"
  );

  q.options.forEach((option, index) => {
    const button =
      document.createElement("button");

    button.className = "option";

    button.innerHTML = `
      <span class="option-letter">
        ${"ABCD"[index]}
      </span>

      ${escapeText(option.text)}
    `;

    button.onclick = () => submitAnswer(index);

    $("quizOptions").appendChild(button);
  });

  addButton(
    "✦ 召喚 Eco 提示",

    () => {
      $("ecoHint").classList.toggle("hidden");

      playSound("hint");
    },

    false
  );
}

function submitAnswer(index) {
  if (
    !activeQuestion ||
    activeQuestion.resolved ||
    modalKind !== "quiz"
  ) {
    return;
  }

  const buttons = [
    ...document.querySelectorAll(
      "#quizOptions button"
    )
  ];

  if (!buttons[index] || buttons[index].disabled) {
    return;
  }

  const q = activeQuestion.data;

  activeQuestion.attempts++;

  const feedback = $("quizFeedback");

  if (q.options[index].correct) {
    const points =
      activeQuestion.attempts === 1
        ? 10
        : 5;

    score += points;

    correctCount++;
    answeredCount++;

    activeQuestion.resolved = true;

    buttons[index].classList.add("correct");

    feedback.className = "feedback good";

    feedback.textContent =
      `答對了！獲得 ${points} 分。` +
      q.explanation;

    answerHistory.push({
      correct: true,

      question: q.question,

      explanation: q.explanation
    });

    playSound("success");

    const p = project(
      ART.maps[stage],
      player.x,
      player.y
    );

    spawnParticles(
      p.x,
      p.y - 30,

      "#e7d89f",

      25
    );

    lockAnswers();

  } else {
    buttons[index].classList.add("wrong");
    buttons[index].disabled = true;

    playSound("wrong");

    feedback.className = "feedback bad";

    if (activeQuestion.attempts === 1) {
      feedback.textContent =
        "答案不正確，還有一次補答機會。" +
        "請試著使用 Eco 的提示。";

    } else {
      activeQuestion.resolved = true;

      answeredCount++;

      const correctIndex =
        q.options.findIndex(
          option => option.correct
        );

      buttons[correctIndex].classList.add("correct");

      feedback.textContent =
        "正確答案：" +
        q.options[correctIndex].text +
        "。" +
        q.explanation;

      answerHistory.push({
        correct: false,

        question: q.question,

        explanation: q.explanation
      });

      lockAnswers();
    }
  }

  updateHUD();
}

function lockAnswers() {
  document.querySelectorAll(
    "#quizOptions button"
  ).forEach(button => {
    button.disabled = true;
  });

  $("dialogActions").innerHTML = "";

  addButton(
    questionPosition === 0
      ? "下一道題目"
      : "完成知識挑戰",

    () => {
      questionPosition++;

      if (questionPosition >= 2) {
        finishQuiz();

      } else {
        showQuestion();
      }
    }
  );
}

function finishQuiz() {
  quizDone[stage] = true;

  activeQuestion = null;

  updateHUD();

  showDialog(
    LEVELS[stage].role,

    "QUIZ COMPLETE",

    "知識挑戰完成",

    `
      <p>
        你已完成本區的兩道知識題。
        請繼續運用所學知識完成環境任務吧！
      </p>

      <div class="feedback good">
        ${
          allTasksDone()
            ? "本區所有任務已完成，自然之門已解鎖。"
            : "還有環境任務尚未完成，繼續探索島嶼吧！"
        }
      </div>
    `
  );

  addButton("繼續探索", () => {
    closeDialog();

    checkComplete();
  });
}

// ===========================================
// NPC 一般對話
// ===========================================

function talkNPC() {
  const level = LEVELS[stage];

  showDialog(
    level.role,

    "GUARDIAN GUIDE",

    level.npcName,

    stage === 0

      ? `
        <p>
          穿過小鎮中央的橋樑，
          就能找到通往森林的自然之門。
        </p>

        <p>
          記得接近各區的管理員，
          他們會提出兩道隨機題目。
        </p>
      `

      : `
        <p>
          你已完成我的知識挑戰。
          請確認本區所有環境任務都已完成，
          再前往自然之門。
        </p>
      `
  );

  addButton("知道了", closeDialog);
}

// ===========================================
// 關卡過關與傳送門
// ===========================================

function allTasksDone() {
  return LEVELS[stage].items.every(
    item => item.status === "done"
  );
}

function portalOpen() {
  if (stage === 0) {
    return started;
  }

  return (
    allTasksDone() &&
    quizDone[stage] &&
    !carrying
  );
}

function checkComplete() {
  if (
    stage > 0 &&
    portalOpen()
  ) {
    const gate = LEVELS[stage].exit;

    const p = project(
      ART.maps[stage],

      gate.x, gate.y
    );

    spawnParticles(
      p.x,
      p.y - 18,

      "#dbe8a8",

      32
    );

    notify("本區已復甦！自然之門解鎖。");

    playSound("unlock");
  }
}

function enterPortal() {
  if (!portalOpen()) {
    const remaining = LEVELS[stage]
      .items
      .filter(item => item.status !== "done")
      .length;

    showDialog(
      "eco",

      "MISSION STATUS",

      "自然之門尚未開啟",

      `
        <p>
          尚未完成的環境任務：
          ${remaining} 項
        </p>

        <p>
          知識挑戰：
          ${
            quizDone[stage]
              ? "已完成"
              : "尚未完成"
          }
        </p>
      `
    );

    addButton("繼續冒險", closeDialog);

    playSound("wrong");

    return;
  }

  if (stage > 0) {
    completedStages.add(stage);
  }

  carrying = null;

  playSound("unlock");

  if (stage === 3) {
    finishGame();
    return;
  }

  const old = stage;

  stage++;

  resetPlayer();

  nearby = null;

  transition = 0.9;

  updateHUD();

  if (old === 0) {
    showStageStory();

  } else {
    const hearts = [
      "",
      "森之心",
      "海之心",
      "光之心"
    ];

    showDialog(
      "eco",

      "NATURE HEART RESTORED",

      "獲得" + hearts[old],

      `
        <p>
          上一個區域已經完成復甦，
          自然之心恢復了力量！
        </p>

        <div class="feedback good">
          下一站：${escapeText(LEVELS[stage].title)}
        </div>
      `
    );

    addButton(
      "前往下一區域",

      showStageStory
    );
  }
}

function showStageStory() {
  const level = LEVELS[stage];

  showDialog(
    level.role,

    level.chapter,

    level.npcName,

    `
      <p>
        ${escapeText(level.story)}
      </p>

      <div class="feedback info">
        ${escapeText(level.mission)}
      </div>
    `
  );

  addButton(
    "開始區域任務",

    closeDialog
  );
}

// ===========================================
// 成功及失敗結局
// ===========================================

function finishGame() {
  const success = correctCount >= 4;

  ending = success
    ? "success"
    : "failure";

  clearMovement();

  stage = 0;

  player.x = 8;
  player.y = 10;

  carrying = null;

  player.moving = false;

  transition = 0.85;

  let best = score;

  try {
    best = Math.max(
      score,

      Number(
        localStorage.getItem(
          "earthGuardiansBest"
        ) || 0
      )
    );

    localStorage.setItem(
      "earthGuardiansBest",

      String(best)
    );

  } catch (error) {
    // 不支援本機儲存時仍可遊玩
  }

  updateHUD();

  showDialog(
    "eco",

    success
      ? "THE WORLD REVIVES"
      : "TRY AGAIN",

    success
      ? "綠色復甦成功！"
      : "地球仍需要你的協助",

    `
      <p>
        ${
          success
            ? "恭喜你完成所有復甦任務，成功找回三顆自然之心！"
            : "你已完成環境行動，但環保知識仍需加強。別灰心，再挑戰一次吧！"
        }
      </p>

      <div class="ending-score">

        <div>
          <span>守護者總分</span>

          <strong>
            ${score} / 60
          </strong>
        </div>

        <div>
          <span>答對題數</span>

          <strong>
            ${correctCount} / 6
          </strong>
        </div>

      </div>

      <div class="feedback ${success ? "good" : "bad"}">
        ${
          success
            ? "成功獲得地球守護者榮譽。"
            : "成功條件：六題至少答對四題。"
        }

        最高紀錄：${best} 分。
      </div>
    `
  );

  const wrongs = answerHistory.filter(
    answer => !answer.correct
  );

  if (wrongs.length > 0) {
    const review =
      document.createElement("section");

    const title =
      document.createElement("h3");

    title.textContent = "錯題學習回顧";

    const list =
      document.createElement("ul");

    list.className = "review-list";

    wrongs.forEach(answer => {
      const li =
        document.createElement("li");

      li.textContent = answer.explanation;

      list.appendChild(li);
    });

    review.append(title, list);

    $("dialogBody").appendChild(review);
  }

  addButton(
    "觀看小鎮",

    closeDialog
  );

  addButton(
    "重新挑戰",

    resetGame,

    false
  );

  playSound(
    success ? "victory" : "ending"
  );
}

// ===========================================
// 任務手帳及遊戲狀態
// ===========================================

function updateHUD() {
  const level = LEVELS[stage];

  $("stageTitle").textContent =
    ending === "success"

      ? "復甦後的綠光小鎮"

      : ending === "failure"

        ? "冒險尚未完成"

        : level.title;

  $("stageSubtitle").textContent =
    level.subtitle;

  $("chapter").textContent = ending
    ? "EPILOGUE — GREEN WORLD"
    : level.chapter;

  $("locationName").textContent =
    level.title;

  $("score").textContent = score;

  $("correct").textContent =
    `${correctCount} / 6`;

  $("progressBar").style.width =
    `${answeredCount / 6 * 100}%`;

  $("bag").textContent = carrying
    ? carrying.label
    : "空的";

  $("missionDescription").textContent = ending
    ? "本次地球復甦成果"
    : level.mission;

  $("missionList").innerHTML = "";

  if (ending) {
    appendMission("森林復甦", true);
    appendMission("海洋復甦", true);
    appendMission("城市復甦", true);

    appendMission(
      "最終知識挑戰",

      ending === "success"
    );

  } else if (stage === 0) {
    appendMission(
      "接受地球守護計畫",

      started
    );

    appendMission(
      "穿過橋樑前往森林",

      false
    );

  } else {
    level.items.forEach(item => {
      let action = "完成";

      if (item.kind === "carry") {
        action = stage === 1
          ? "分類"
          : "清理";
      }

      if (item.kind === "rescue") {
        action = "救援";
      }

      appendMission(
        action + "：" +
        item.label +

        (item.status === "carried"
          ? "（背包中）"
          : ""),

        item.status === "done"
      );
    });

    appendMission(
      "完成兩道隨機知識題",

      quizDone[stage]
    );

    appendMission(
      "解鎖自然之門",

      portalOpen()
    );
  }

  const done = level.items.filter(
    item => item.status === "done"
  ).length;

  $("worldStatus").textContent =
    ending

      ? "冒險結算"

      : stage === 0

        ? "冒險序章"

        : `環境復甦 ${done} / ${level.items.length}`;

  document.querySelectorAll(
    ".route"
  ).forEach(node => {
    const id = Number(node.dataset.stage);

    node.classList.toggle(
      "active",

      id === stage
    );

    node.classList.toggle(
      "completed",

      completedStages.has(id)
    );
  });

  document.querySelectorAll(
    ".heart"
  ).forEach((node, index) => {
    node.classList.toggle(
      "unlocked",

      completedStages.has(index + 1)
    );
  });
}

function appendMission(label, done) {
  const row =
    document.createElement("div");

  row.className =
    "mission" +

    (done ? " done" : "");

  row.innerHTML = `
    <span class="mission-mark">
      ${done ? "✓" : "·"}
    </span>

    <span>
      ${escapeText(label)}
    </span>
  `;

  $("missionList").appendChild(row);
}

// ===========================================
// 對話介面工具
// ===========================================

function $(id) {
  return document.getElementById(id);
}

function escapeText(value) {
  const node =
    document.createElement("div");

  node.textContent = String(value);

  return node.innerHTML;
}

function showDialog(
  role,
  kicker,
  title,
  html,
  kind = ""
) {
  modalOpen = true;
  modalKind = kind;

  clearMovement();

  player.moving = false;

  $("kicker").textContent = kicker;

  $("dialogTitle").textContent = title;

  $("dialogBody").innerHTML = html;

  $("dialogActions").innerHTML = "";

  $("portrait").innerHTML = "";

  const image =
    document.createElement("img");

  image.src =
    ART.portraits[role] ||
    ART.portraits.eco;

  image.alt = title;

  $("portrait").appendChild(image);

  $("prompt").classList.add("hidden");

  $("modal").classList.remove("hidden");

  $("modal").querySelector(
    ".dialog"
  ).scrollTop = 0;
}

function closeDialog() {
  modalOpen = false;

  modalKind = "";

  clearMovement();

  $("modal").classList.add("hidden");
}

function addButton(label, callback, primary = true) {
  const button =
    document.createElement("button");

  button.className = primary
    ? "primary"
    : "secondary";

  button.textContent = label;

  button.onclick = () => {
    startAudio();
    callback();
  };

  $("dialogActions").appendChild(button);
}

function notify(message) {
  $("toast").textContent = message;

  $("toast").classList.remove("hidden");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    $("toast").classList.add("hidden");
  }, 2300);
}

// ===========================================
// 像素粒子動畫
// ===========================================

function spawnParticles(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x, y,

      vx: random(-1.8, 1.8),
      vy: random(-2.8, -0.5),

      color,

      life: random(25, 60),

      size: Math.floor(random(1, 4))
    });
  }
}

function drawParticles() {
  const ctx = drawingContext;

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];

    p.x += p.vx;
    p.y += p.vy;

    p.vy += 0.04;

    p.life--;

    ctx.save();

    ctx.globalAlpha =
      Math.min(1, p.life / 20);

    px(
      ctx,

      p.x,
      p.y,

      p.size,
      p.size,

      p.color
    );

    ctx.restore();

    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }
}

// ===========================================
// 復古電子音效
// ===========================================

function startAudio() {
  if (!soundEnabled) return;

  try {
    const Audio =
      window.AudioContext ||
      window.webkitAudioContext;

    if (!Audio) return;

    if (!audioContext) {
      audioContext = new Audio();
    }

    if (audioContext.state === "suspended") {
      audioContext.resume().catch(() => {});
    }

  } catch (error) {
    // 無法播放時不影響遊戲
  }
}

function tone(
  frequency,
  delay,
  duration,
  type = "triangle"
) {
  if (!soundEnabled || !audioContext) {
    return;
  }

  const osc =
    audioContext.createOscillator();

  const gain =
    audioContext.createGain();

  const time =
    audioContext.currentTime + delay;

  osc.type = type;

  osc.frequency.setValueAtTime(
    frequency,

    time
  );

  gain.gain.setValueAtTime(
    0.001,

    time
  );

  gain.gain.exponentialRampToValueAtTime(
    0.05,

    time + 0.015
  );

  gain.gain.exponentialRampToValueAtTime(
    0.001,

    time + duration
  );

  osc.connect(gain);

  gain.connect(
    audioContext.destination
  );

  osc.start(time);

  osc.stop(time + duration + 0.02);
}

function playSound(type) {
  if (!soundEnabled) return;

  startAudio();

  const sounds = {
    click: [392],

    pickup: [523, 698],

    success: [523, 659, 784],

    wrong: [310, 233],

    hint: [784, 987, 1174],

    unlock: [523, 659, 784, 1047],

    victory: [
      523, 659, 784,
      1047, 880, 1047
    ],

    ending: [
      523, 440, 392
    ]
  };

  const notes =
    sounds[type] || sounds.click;

  notes.forEach((note, index) => {
    tone(
      note,

      index * 0.095,

      type === "victory"
        ? 0.3
        : 0.17
    );
  });
}

// ===========================================
// 電腦與手機控制
// ===========================================

function clearMovement() {
  keyboard.clear();

  Object.keys(touch).forEach(key => {
    touch[key] = false;
  });

  document.querySelectorAll(
    ".direction"
  ).forEach(button => {
    button.classList.remove("pressed");
  });
}

function bindControls() {
  const movement = [
    "w", "a", "s", "d",

    "arrowup",
    "arrowdown",
    "arrowleft",
    "arrowright"
  ];

  window.addEventListener(
    "keydown",

    event => {
      const key = event.key.toLowerCase();

      if (modalOpen) {
        if (
          modalKind === "quiz" &&
          !event.repeat
        ) {
          const number =
            "1234".indexOf(key);

          const letter =
            "abcd".indexOf(key);

          const index = number >= 0
            ? number
            : letter;

          if (index >= 0) {
            event.preventDefault();

            submitAnswer(index);
          }
        }

        return;
      }

      if (movement.includes(key)) {
        event.preventDefault();

        keyboard.add(key);
      }

      if (
        (key === "e" || key === " ") &&
        !event.repeat
      ) {
        event.preventDefault();

        interact();
      }
    }
  );

  window.addEventListener(
    "keyup",

    event => {
      keyboard.delete(
        event.key.toLowerCase()
      );
    }
  );

  window.addEventListener(
    "blur",

    clearMovement
  );

  document.querySelectorAll(
    ".direction"
  ).forEach(button => {
    const key = button.dataset.direction;

    button.addEventListener(
      "pointerdown",

      event => {
        event.preventDefault();

        if (modalOpen) return;

        startAudio();

        touch[key] = true;

        button.classList.add("pressed");

        button.setPointerCapture(
          event.pointerId
        );
      }
    );

    function release(event) {
      touch[key] = false;

      button.classList.remove("pressed");

      if (
        event &&
        button.hasPointerCapture(
          event.pointerId
        )
      ) {
        button.releasePointerCapture(
          event.pointerId
        );
      }
    }

    button.addEventListener(
      "pointerup",
      release
    );

    button.addEventListener(
      "pointercancel",
      release
    );

    button.addEventListener(
      "lostpointercapture",

      () => {
        touch[key] = false;

        button.classList.remove("pressed");
      }
    );
  });

  $("actionBtn").onclick = interact;

  $("restartBtn").onclick = () => {
    if (!validBank) {
      location.reload();
      return;
    }

    if (
      window.confirm(
        "確定重新開始遊戲嗎？本輪進度將重置。"
      )
    ) {
      resetGame();
    }
  };

  $("soundBtn").onclick = () => {
    soundEnabled = !soundEnabled;

    $("soundBtn").textContent =
      soundEnabled

        ? "♫ 音效開啟"

        : "♪ 音效關閉";

    if (soundEnabled) {
      startAudio();

      playSound("click");
    }
  };
}