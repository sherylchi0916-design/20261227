// ===========================================
// EARTH GUARDIANS 3.0
// ISOMETRIC PIXEL ART ENGINE
// ===========================================

const WORLD_W = 640;
const WORLD_H = 360;

const GRID = 20;
const TILE_W = 28;
const TILE_H = 14;

const ART = {
  maps: [],
  sprites: {},
  portraits: {}
};

const TERRAIN = {
  water: ["#568ba9", "#467c9d", "#376481"],
  shallow: ["#79b4c5", "#639eb9", "#548ba8"],
  grass: ["#91ba7e", "#709b69", "#587f5b"],
  moss: ["#719d70", "#5e8b64", "#46745b"],
  sand: ["#dcd0a7", "#c0b58c", "#9da187"],
  path: ["#c6c4a1", "#a8ae8c", "#8e997e"],
  bridge: ["#ba9b70", "#987c5a", "#75654e"],
  road: ["#aebfbd", "#859e9d", "#6d8989"],
  plaza: ["#c2cebc", "#a4b7a8", "#859e90"],
  rock: ["#82969c", "#687e8b", "#4a6373"]
};

function seeded(seed) {
  let n = seed >>> 0;

  return () => {
    n = (n * 1664525 + 1013904223) >>> 0;
    return n / 4294967296;
  };
}

// ===========================================
// 像素繪圖工具
// ===========================================

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;

  ctx.fillRect(
    Math.round(x),
    Math.round(y),
    Math.max(1, Math.round(w)),
    Math.max(1, Math.round(h))
  );
}

function poly(ctx, points, color) {
  ctx.beginPath();

  ctx.moveTo(
    Math.round(points[0][0]),
    Math.round(points[0][1])
  );

  points.slice(1).forEach(point => {
    ctx.lineTo(
      Math.round(point[0]),
      Math.round(point[1])
    );
  });

  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function line(ctx, x1, y1, x2, y2, color, width = 1) {
  ctx.beginPath();

  ctx.moveTo(
    Math.round(x1) + 0.5,
    Math.round(y1) + 0.5
  );

  ctx.lineTo(
    Math.round(x2) + 0.5,
    Math.round(y2) + 0.5
  );

  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function diamond(ctx, x, y, w, h, color) {
  poly(ctx, [
    [x, y - h / 2],
    [x + w / 2, y],
    [x, y + h / 2],
    [x - w / 2, y]
  ], color);
}

function pixelCircle(ctx, x, y, size, color) {
  px(ctx, x - size / 2 + 1, y - size / 2, size - 2, size, color);
  px(ctx, x - size / 2, y - size / 2 + 1, size, size - 2, color);
}

function pixelText(ctx, text, x, y, color = "#eef5d8", size = 8) {
  ctx.save();

  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = color;
  ctx.fillText(text, Math.round(x), Math.round(y));

  ctx.restore();
}

function nameTag(ctx, x, y, text, good = false) {
  ctx.save();

  ctx.font = "bold 8px sans-serif";

  const w = Math.ceil(ctx.measureText(text).width) + 9;

  px(ctx, x - w / 2 + 1, y - 5 + 1, w, 12, "#183a4b88");
  px(ctx, x - w / 2, y - 5, w, 12, good ? "#527d5a" : "#2e5261");
  px(ctx, x - w / 2, y - 5, w, 1, "#a3bfad");

  pixelText(ctx, text, x, y + 1);

  ctx.restore();
}

// ===========================================
// 等角座標系統
// ===========================================

function iso(x, y, height = 0) {
  return {
    x: WORLD_W / 2 + (x - y) * TILE_W / 2,

    y:
      39 +
      (x + y) * TILE_H / 2 -
      height
  };
}

function getTile(map, x, y) {
  const gx = Math.round(x);
  const gy = Math.round(y);

  if (
    gx < 0 || gx >= GRID ||
    gy < 0 || gy >= GRID
  ) return null;

  return map.tiles[gy][gx];
}

function project(map, x, y) {
  const tile = getTile(map, x, y);

  return iso(
    x, y,
    tile ? tile.height : 0
  );
}

function tileKey(x, y) {
  return `${Math.round(x)},${Math.round(y)}`;
}

function walkable(map, x, y) {
  const tile = getTile(map, x, y);

  if (!tile) return false;

  if (
    tile.type === "water" ||
    tile.type === "shallow" ||
    tile.type === "rock"
  ) {
    return false;
  }

  return !map.blocked.has(tileKey(x, y));
}

// ===========================================
// 四張原創島嶼地圖
// ===========================================

function landShape(mode, x, y) {
  if (x < 1 || y < 1 || x > 18 || y > 18) {
    return false;
  }

  const ellipse =
    Math.pow((x - 9.5) / 8.9, 2) +
    Math.pow((y - 9.5) / 8.9, 2);

  if (mode === 0) {
    return ellipse < 1.02;
  }

  if (mode === 1) {
    return ellipse < 1.07;
  }

  if (mode === 2) {
    return (
      Math.pow((x - 9) / 8.2, 2) +
      Math.pow((y - 11) / 7.2, 2)
    ) < 1.03;
  }

  return (
    x >= 2 &&
    y >= 2 &&
    x <= 17 &&
    y <= 17 &&
    x + y >= 7 &&
    x + y <= 32
  );
}

function terrainType(mode, x, y, r) {
  if (!landShape(mode, x, y)) {
    const nearLand = [
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
      [x, y + 1]
    ].some(p => landShape(mode, p[0], p[1]));

    return nearLand ? "shallow" : "water";
  }

  // 小鎮和城市有河流及橋樑
  if ((mode === 0 || mode === 3) && (x === 10 || x === 11)) {
    if (y >= 8 && y <= 10) {
      return "bridge";
    }

    return "shallow";
  }

  if (mode === 0) {
    if (
      y >= 8 && y <= 10 ||
      x === 5 ||
      x === 6 ||
      x === 15
    ) {
      return "path";
    }

    return r() > 0.8 ? "moss" : "grass";
  }

  if (mode === 1) {
    if (
      x === 5 ||
      x === 6 ||
      y === 9 ||
      y === 10 ||
      x === 14
    ) {
      return "path";
    }

    return r() > 0.45 ? "moss" : "grass";
  }

  if (mode === 2) {
    if (
      x >= 12 ||
      y <= 7 ||
      y >= 15 ||
      x <= 4
    ) {
      return "sand";
    }

    return r() > 0.82 ? "path" : "grass";
  }

  if (
    y >= 8 && y <= 10 ||
    x === 5 ||
    x === 6 ||
    x === 14 ||
    x === 15
  ) {
    return "road";
  }

  return r() > 0.5 ? "plaza" : "grass";
}

function buildMap(mode, level) {
  const map = {
    mode,
    tiles: [],
    blocked: new Set(),
    scenery: [],
    waterTiles: [],
    layer: null
  };

  const r = seeded(1000 + mode * 777);

  const anchors = [
    level.spawn,
    level.npc,
    level.exit,

    ...level.items,
    ...level.bins
  ];

  function reserved(x, y, range = 1.0) {
    return anchors.some(anchor => {
      return Math.hypot(
        x - anchor.x,
        y - anchor.y
      ) < range;
    });
  }

  for (let y = 0; y < GRID; y++) {
    const row = [];

    for (let x = 0; x < GRID; x++) {
      let type = terrainType(mode, x, y, r);

      // 保證所有任務所在的地磚可通行
      if (
        reserved(x, y, 0.75) &&
        (type === "water" || type === "shallow")
      ) {
        type = mode === 2 ? "sand" : "grass";
      }

      const height =
        type === "water" ||
        type === "shallow"
          ? 0
          : 9;

      const tile = {
        x,
        y,
        type,
        height,
        seed: x * 79 + y * 17 + mode * 311
      };

      row.push(tile);

      if (height === 0) {
        map.waterTiles.push(tile);
      }
    }

    map.tiles.push(row);
  }

  function add(type, x, y, blocking = true, extra = {}) {
    const tile = getTile(map, x, y);

    if (!tile) return;

    if (blocking) {
      if (tile.height === 0) return;
      if (reserved(x, y, 1.5)) return;
      if (map.blocked.has(tileKey(x, y))) return;

      map.blocked.add(tileKey(x, y));
    }

    map.scenery.push({
      type,
      x,
      y,
      seed: 900 + x * 32 + y * 21,
      ...extra
    });
  }

  // 綠光小鎮
  if (mode === 0) {
    add("house", 4, 5, true, { color: "#ba826f" });
    add("house", 7, 4, true, { color: "#77968b" });
    add("house", 14, 13, true, { color: "#a78b82" });
    add("house", 16, 12, true, { color: "#a5a077" });

    add("pinkTree", 3, 12);
    add("pinkTree", 13, 15);
    add("pinkTree", 15, 4);

    add("solar", 14, 15);
    add("wind", 6, 3);
  }

  // 垃圾危機森林
  if (mode === 1) {
    add("house", 13, 3, true, { color: "#769076" });

    add("pinkTree", 4, 6);
    add("oak", 9, 4);
    add("oak", 15, 12);

    add("cliff", 2, 8, false);
    add("cliff", 17, 15, false);
    add("cliff", 10, 1, false);
  }

  // 海洋保育島
  if (mode === 2) {
    add("house", 7, 6, true, { color: "#6997a1" });

    add("palm", 4, 8);
    add("palm", 5, 13);
    add("palm", 12, 15);

    add("boat", 14, 2, false);
    add("rock", 5, 3, false);
    add("rock", 16, 8, false);
    add("cliff", 15, 4, false);
    add("cliff", 3, 4, false);
  }

  // 永續能源城市
  if (mode === 3) {
    add("building", 4, 4);
    add("building", 8, 4);
    add("building", 16, 13);
    add("building", 13, 14);

    add("factory", 15, 3);
    add("solar", 7, 12);
    add("solar", 8, 12);
    add("solar", 13, 6);

    add("wind", 3, 5);
    add("wind", 16, 15);
    add("wind", 13, 3);

    add("pinkTree", 4, 13);
    add("pinkTree", 13, 16);
  }

  // 放置植被及地面小裝飾
  for (let y = 2; y < 18; y++) {
    for (let x = 2; x < 18; x++) {
      const tile = map.tiles[y][x];

      const number = r();

      if (
        tile.type === "grass" ||
        tile.type === "moss"
      ) {
        if (
          !reserved(x, y, 1.5) &&
          !map.blocked.has(tileKey(x, y))
        ) {
          if (mode === 1 && number < 0.16) {
            add("pine", x, y);

          } else if (mode === 0 && number < 0.085) {
            add("oak", x, y);

          } else if (mode === 3 && number < 0.06) {
            add("oak", x, y);

          } else if (number > 0.72) {
            add("flowers", x, y, false);
          }
        }
      }

      if (tile.type === "shallow" && r() > 0.73) {
        add(
          mode === 2 ? "coral" : "reeds",
          x, y, false
        );
      }
    }
  }

  map.layer = createGraphics(WORLD_W, WORLD_H);

  map.layer.pixelDensity(1);
  map.layer.noSmooth();

  paintTerrainMap(map);

  return map;
}

// ===========================================
// 立體地磚與岩層
// ===========================================

function paintTerrainMap(map) {
  const ctx = map.layer.drawingContext;

  ctx.imageSmoothingEnabled = false;

  const sky = ctx.createLinearGradient(
    0, 0, 0, WORLD_H
  );

  sky.addColorStop(0, "#477992");
  sky.addColorStop(1, "#77b6c6");

  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  const r = seeded(93 + map.mode);

  // 背景海面及波紋
  for (let i = 0; i < 400; i++) {
    const x = Math.floor(r() * WORLD_W);
    const y = Math.floor(r() * WORLD_H);

    px(
      ctx,
      x, y,
      2 + Math.floor(r() * 12),
      1,
      i % 2
        ? "#87bdcd20"
        : "#315d7b22"
    );
  }

  const tiles = map.tiles
    .flat()
    .sort((a, b) => a.x + a.y - b.x - b.y);

  tiles.forEach(tile => {
    paintTile(ctx, map, tile);
  });
}

function paintTile(ctx, map, tile) {
  const p = iso(
    tile.x,
    tile.y,
    tile.height
  );

  const x = p.x;
  const y = p.y;

  const w = TILE_W / 2;
  const h = TILE_H / 2;

  const palette = TERRAIN[tile.type];

  // 南方與東方岩壁
  const east = getTile(map, tile.x + 1, tile.y);
  const west = getTile(map, tile.x, tile.y + 1);

  const rightDrop =
    tile.height - (east ? east.height : 0);

  const leftDrop =
    tile.height - (west ? west.height : 0);

  if (rightDrop > 0) {
    poly(ctx, [
      [x + w, y],
      [x, y + h],
      [x, y + h + rightDrop],
      [x + w, y + rightDrop]
    ], "#567f81");

    poly(ctx, [
      [x + w, y + 3],
      [x, y + h + 3],
      [x, y + h + 6],
      [x + w, y + 6]
    ], "#71979a");

    line(
      ctx,
      x + w,
      y + 1,

      x,
      y + h + 1,

      "#d3dbc1"
    );
  }

  if (leftDrop > 0) {
    poly(ctx, [
      [x - w, y],
      [x, y + h],
      [x, y + h + leftDrop],
      [x - w, y + leftDrop]
    ], "#416b7e");

    poly(ctx, [
      [x - w, y + 4],
      [x, y + h + 4],
      [x, y + h + 7],
      [x - w, y + 7]
    ], "#588c9c");
  }

  diamond(ctx, x, y, TILE_W, TILE_H, palette[0]);

  const r = seeded(tile.seed + 14);

  // 地磚上方的小像素材質
  for (let i = 0; i < 8; i++) {
    const dx = (r() - 0.5) * 23;
    const dy = (r() - 0.5) * 10;

    if (
      Math.abs(dx / 14) +
      Math.abs(dy / 7) < 0.84
    ) {
      px(
        ctx,
        x + dx,
        y + dy,
        2 + Math.floor(r() * 3),
        1,

        i % 3 === 0
          ? palette[2]
          : palette[1]
      );
    }
  }

  if (tile.type === "bridge") {
    for (let i = -3; i <= 3; i += 2) {
      line(
        ctx,
        x - 7 + i,
        y - 3,

        x + 5 + i,
        y + 3,

        "#8e7252"
      );
    }
  }

  if (tile.type === "road") {
    if ((tile.x + tile.y) % 3 === 0) {
      line(
        ctx,
        x - 5, y + 1,
        x + 5, y - 4,
        "#e6e6cf"
      );
    }
  }
}

// ===========================================
// 等角立體方塊
// ===========================================

function cube(
  ctx,
  x, y,
  width, depth, height,
  top, left, right
) {
  const hw = width / 2;
  const hd = depth / 2;

  const topY = y - height;

  poly(ctx, [
    [x - hw, topY],
    [x, topY + hd],
    [x, y + hd],
    [x - hw, y]
  ], left);

  poly(ctx, [
    [x, topY + hd],
    [x + hw, topY],
    [x + hw, y],
    [x, y + hd]
  ], right);

  diamond(
    ctx, x, topY,
    width, depth,
    top
  );
}

function shadow(ctx, x, y, w = 25, h = 12) {
  diamond(ctx, x + 2, y + 2, w, h, "#234d4c36");
}

// ===========================================
// 像素風樹木與自然裝飾
// ===========================================

function paintTree(ctx, x, y, type, seed) {
  const r = seeded(seed);

  shadow(ctx, x, y, 29, 14);

  px(ctx, x - 2, y - 18, 5, 19, "#856b50");
  px(ctx, x - 2, y - 18, 2, 18, "#b79264");

  if (type === "pine") {
    for (let i = 0; i < 3; i++) {
      const yy = y - 17 - i * 9;
      const w = 30 - i * 7;

      poly(ctx, [
        [x, yy - 18],
        [x - w / 2, yy + 1],
        [x, yy + 5]
      ], "#538159");

      poly(ctx, [
        [x, yy - 18],
        [x + w / 2, yy + 1],
        [x, yy + 5]
      ], "#34665a");

      poly(ctx, [
        [x, yy - 14],
        [x - w / 3, yy],
        [x - 3, yy + 1]
      ], "#76a06a");
    }

    return;
  }

  if (type === "palm") {
    px(ctx, x - 1, y - 26, 4, 28, "#b09871");

    const leaf = "#629569";

    for (const [dx, dy] of [
      [-17, -4],
      [17, -3],
      [-10, -10],
      [12, -10]
    ]) {
      poly(ctx, [
        [x, y - 28],
        [x + dx, y - 28 + dy],
        [x + dx * 0.8, y - 23 + dy],
        [x, y - 24]
      ], leaf);
    }

    px(ctx, x - 4, y - 27, 8, 4, "#8eb27a");

    return;
  }

  const colors = type === "pinkTree"
    ? ["#d58d8c", "#e4a39b", "#b96f80"]
    : ["#62915f", "#86b074", "#487b58"];

  const leaves = [
    [-8, -21, 20, 13],
    [8, -23, 19, 14],
    [0, -34, 24, 16],
    [-11, -30, 19, 13],
    [10, -34, 18, 13],
    [0, -22, 23, 15]
  ];

  leaves.forEach((leaf, index) => {
    cube(
      ctx,
      x + leaf[0],
      y + leaf[1],

      leaf[2],
      leaf[3],
      5,

      colors[index % 2],
      colors[0],
      colors[2]
    );
  });

  for (let i = 0; i < 13; i++) {
    const dx = Math.floor((r() - 0.5) * 25);
    const dy = -22 - Math.floor(r() * 17);

    px(
      ctx,
      x + dx, y + dy,
      3, 2,
      colors[1]
    );
  }
}

function paintFlowers(ctx, x, y, seed) {
  const r = seeded(seed);

  for (let i = 0; i < 4; i++) {
    const xx = x - 7 + Math.round(r() * 14);
    const yy = y - 3 + Math.round(r() * 6);

    px(ctx, xx, yy - 3, 1, 5, "#547f58");

    px(
      ctx, xx - 1, yy - 4,
      3, 2,
      i % 2 ? "#edc47e" : "#e1a194"
    );
  }
}

function paintReef(ctx, x, y, seed, coral = true) {
  const r = seeded(seed);

  for (let i = 0; i < 4; i++) {
    const xx = x - 8 + r() * 16;
    const yy = y + r() * 6;

    const color = coral
      ? (i % 2 ? "#d39e8d" : "#ba889f")
      : "#78a78d";

    px(ctx, xx, yy - 9, 2, 10, color);
    px(ctx, xx - 3, yy - 6, 4, 2, color);
    px(ctx, xx + 1, yy - 4, 4, 2, color);
    px(ctx, xx - 3, yy - 8, 2, 3, color);
  }
}

function paintRock(ctx, x, y, large = false) {
  const w = large ? 39 : 18;
  const h = large ? 24 : 12;

  shadow(ctx, x, y, w + 7, 13);

  poly(ctx, [
    [x - w / 2, y],
    [x - w / 3, y - h / 2],
    [x - 4, y - h],
    [x + 9, y - h + 3],
    [x + w / 2, y - 5],
    [x + 4, y + 5]
  ], "#647f93");

  poly(ctx, [
    [x - w / 3, y - h / 2],
    [x - 4, y - h],
    [x + 9, y - h + 3],
    [x + 2, y - h / 2]
  ], "#9baeb2");

  poly(ctx, [
    [x + 2, y - h / 2],
    [x + 9, y - h + 3],
    [x + w / 2, y - 5],
    [x + 4, y + 5]
  ], "#435d76");

  px(ctx, x - 7, y - 5, 5, 2, "#8299a3");
}

// ===========================================
// 細緻像素建築
// ===========================================

function paintHouse(ctx, x, y, roof = "#ad8077") {
  shadow(ctx, x, y, 42, 22);

  cube(
    ctx,
    x, y,

    34, 22, 23,

    "#e7ddbd",
    "#c8c9ae",
    "#9baea5"
  );

  // 有厚度的斜屋頂
  poly(ctx, [
    [x - 20, y - 23],
    [x - 7, y - 42],
    [x + 17, y - 31],
    [x + 4, y - 13]
  ], roof);

  poly(ctx, [
    [x - 7, y - 42],
    [x + 21, y - 27],
    [x + 4, y - 13],
    [x + 17, y - 31]
  ], "#776975");

  for (let i = 0; i < 4; i++) {
    line(
      ctx,

      x - 17 + i * 3,
      y - 24 - i * 5,

      x + 4 + i * 3,
      y - 14 - i * 5,

      "#e2b4a36b"
    );
  }

  // 門窗
  poly(ctx, [
    [x - 10, y - 12],
    [x - 3, y - 8],
    [x - 3, y + 2],
    [x - 10, y - 2]
  ], "#6a7068");

  px(ctx, x - 14, y - 17, 5, 6, "#577c8a");
  px(ctx, x - 13, y - 16, 3, 2, "#c9dde0");

  px(ctx, x + 7, y - 16, 6, 7, "#537f96");
  px(ctx, x + 8, y - 15, 4, 2, "#cde1df");

  // 煙囪
  cube(
    ctx,
    x - 5,
    y - 32,
    7, 5, 10,

    "#d9cab2",
    "#af9a86",
    "#8f8f88"
  );
}

function paintSolarPanel(ctx, x, y, s = 1) {
  ctx.save();

  ctx.translate(x, y);
  ctx.scale(s, s);

  px(ctx, -2, -8, 4, 10, "#6f898b");

  poly(ctx, [
    [-13, -17],
    [4, -25],
    [16, -12],
    [-2, -4]
  ], "#496e90");

  poly(ctx, [
    [-12, -16],
    [4, -23],
    [14, -12],
    [-2, -6]
  ], "#91c4d2");

  for (let i = 1; i < 4; i++) {
    line(
      ctx,

      -12 + i * 4,
      -16 - i * 1.8,

      -2 + i * 4,
      -6 - i * 1.6,

      "#436c89"
    );
  }

  line(
    ctx,
    -7, -11,
    9, -18,
    "#436c89"
  );

  ctx.restore();
}

function paintBuilding(ctx, x, y) {
  shadow(ctx, x, y, 43, 23);

  cube(
    ctx,
    x, y,
    34, 21, 44,

    "#7fa278",
    "#c3d0c1",
    "#849fa5"
  );

  // 樓層窗戶
  for (let i = 0; i < 3; i++) {
    const yy = y - 33 + i * 12;

    for (let j = 0; j < 2; j++) {
      const xx = x - 13 + j * 7;

      px(ctx, xx, yy + j * 3, 6, 6, "#3d6275");

      px(ctx, xx + 1, yy + j * 3 + 1, 4, 3, "#9fc9d9");
    }

    for (let j = 0; j < 2; j++) {
      const xx = x + 4 + j * 7;

      px(ctx, xx, yy + 5 - j * 3, 6, 6, "#365c6e");

      px(ctx, xx + 1, yy + 6 - j * 3, 4, 3, "#88b3ce");
    }
  }

  // 頂樓植物及太陽能
  diamond(ctx, x, y - 44, 35, 21, "#527e61");
  diamond(ctx, x, y - 45, 29, 17, "#8cac78");

  paintSolarPanel(ctx, x + 2, y - 40, 0.64);

  px(ctx, x - 10, y - 47, 4, 3, "#b0c78a");
}

function paintFactory(ctx, x, y) {
  shadow(ctx, x, y, 61, 32);

  cube(
    ctx,
    x, y,
    49, 28, 25,
    "#94af80",
    "#c4d0bc",
    "#829d92"
  );

  cube(
    ctx,
    x - 10, y - 12,
    15, 10, 24,
    "#729081",
    "#688177",
    "#4a6566"
  );

  paintSolarPanel(ctx, x + 8, y - 18, 1.1);

  px(ctx, x + 5, y - 11, 8, 10, "#365f76");
  px(ctx, x + 15, y - 16, 6, 8, "#6b9eb2");

  cube(
    ctx,
    x - 1,
    y - 23,
    7, 5, 15,

    "#dddcd0",
    "#c2c4bd",
    "#8ea29c"
  );
}

function paintWindmill(ctx, x, y, t) {
  shadow(ctx, x, y, 25, 12);

  px(ctx, x - 2, y - 48, 4, 49, "#dbe0d4");
  px(ctx, x + 1, y - 48, 2, 48, "#a5beb8");

  const cy = y - 48;

  for (let i = 0; i < 3; i++) {
    const angle =
      t * 0.025 +
      i * Math.PI * 2 / 3;

    const dx = Math.cos(angle) * 18;
    const dy = Math.sin(angle) * 18;

    line(
      ctx,
      x, cy,
      x + dx, cy + dy,

      "#f1efda", 2
    );

    px(
      ctx,
      x + dx - 1,
      cy + dy - 1,

      3, 2,

      "#e4eadf"
    );
  }

  px(ctx, x - 3, cy - 3, 6, 6, "#9db7ac");
}

function paintBoat(ctx, x, y, t) {
  y += Math.round(Math.sin(t * 0.035) * 1.5);

  poly(ctx, [
    [x - 15, y - 2],
    [x + 11, y - 13],
    [x + 19, y - 3],
    [x - 2, y + 8],
    [x - 11, y + 6]
  ], "#825f62");

  poly(ctx, [
    [x - 15, y - 4],
    [x + 11, y - 15],
    [x + 17, y - 5],
    [x - 2, y + 5]
  ], "#e1d6b9");

  cube(
    ctx,
    x - 2, y - 7,
    13, 9, 10,

    "#d1e2d6",
    "#b1c8c6",
    "#779ba9"
  );

  px(ctx, x - 3, y - 14, 5, 4, "#507b91");
}

// ===========================================
// 高精度像素角色精靈
// ===========================================

const CHARACTER_COLORS = {
  player: {
    outline: "#344e48",
    skin: "#e4b78e",
    hair: "#634f44",
    shirt: "#67966b",
    light: "#a1b884",
    pants: "#536a77",
    hat: "#7da576",
    accent: "#d7a468"
  },

  forest: {
    outline: "#405548",
    skin: "#d8ab85",
    hair: "#79614b",
    shirt: "#7f9664",
    light: "#b4bd86",
    pants: "#796c5c",
    hat: "#c4ae7a",
    accent: "#d2c488"
  },

  ocean: {
    outline: "#36566a",
    skin: "#e8c6a2",
    hair: "#52616b",
    shirt: "#679fb1",
    light: "#b2d2d4",
    pants: "#567a99",
    hat: "#dce8d7",
    accent: "#b2d6ce"
  },

  city: {
    outline: "#52625d",
    skin: "#c89878",
    hair: "#6a5144",
    shirt: "#cda557",
    light: "#e9ca82",
    pants: "#627c86",
    hat: "#dfb967",
    accent: "#e9e9b9"
  }
};

function makeSprite(role, direction, frame) {
  const g = createGraphics(28, 34);

  g.pixelDensity(1);
  g.noSmooth();

  const ctx = g.drawingContext;

  if (role === "eco") {
    // 環保精靈
    px(ctx, 4, 12, 6, 8, "#a1c8c1");
    px(ctx, 18, 12, 6, 8, "#a1c8c1");
    px(ctx, 6, 10, 5, 6, "#cce5d0");
    px(ctx, 17, 10, 5, 6, "#cce5d0");

    px(ctx, 9, 18, 10, 10, "#719768");
    px(ctx, 10, 19, 8, 7, "#adc690");

    px(ctx, 6, 10, 16, 12, "#ebddac");
    px(ctx, 8, 8, 12, 16, "#e9e5b7");

    px(ctx, 10, 12, 2, 3, "#506f53");
    px(ctx, 17, 12, 2, 3, "#506f53");
    px(ctx, 13, 16, 3, 1, "#8d8357");

    px(ctx, 13, 4, 2, 5, "#70966b");
    px(ctx, 8, 2, 6, 3, "#8eb378");
    px(ctx, 15, 1, 6, 3, "#83af73");

    return g;
  }

  const c = CHARACTER_COLORS[role];
  const back = direction === "back";

  let step = 0;

  if (frame === 1) step = 1;
  if (frame === 3) step = -1;

  const bob = step !== 0 ? -1 : 0;

  ctx.save();
  ctx.translate(0, bob);

  // 背包
  if (role === "player") {
    px(ctx, 3, 15, 7, 12, "#755f48");
    px(ctx, 4, 15, 5, 10, "#b99360");
    px(ctx, 4, 17, 3, 4, "#d4b47c");
  }

  // 隨走路動畫改變雙腳
  const leftLeg = 27 + step;
  const rightLeg = 27 - step;

  px(ctx, 8, 24, 5, 5 + step, c.outline);
  px(ctx, 15, 24, 5, 5 - step, c.outline);

  px(ctx, 9, 24, 3, 5 + step, c.pants);
  px(ctx, 16, 24, 3, 5 - step, c.pants);

  px(ctx, 7, leftLeg + 2, 7, 3, "#4f554a");
  px(ctx, 14, rightLeg + 2, 7, 3, "#4f554a");

  // 外套
  px(ctx, 7, 15, 14, 11, c.outline);
  px(ctx, 8, 16, 12, 9, c.shirt);
  px(ctx, 9, 16, 3, 7, c.light);

  px(ctx, 7, 23, 14, 2, "#786a50");
  px(ctx, 13, 23, 3, 2, c.accent);

  // 雙手
  px(ctx, 4, 16 + step, 4, 8, c.outline);
  px(ctx, 20, 16 - step, 4, 8, c.outline);

  px(ctx, 5, 16 + step, 3, 6, c.shirt);
  px(ctx, 20, 16 - step, 3, 6, c.shirt);

  px(ctx, 5, 22 + step, 3, 3, c.skin);
  px(ctx, 20, 22 - step, 3, 3, c.skin);

  // 頭部輪廓
  px(ctx, 7, 5, 14, 12, c.hair);
  px(ctx, 5, 8, 18, 7, c.hair);

  if (!back) {
    px(ctx, 8, 8, 12, 8, c.skin);
    px(ctx, 7, 10, 2, 4, c.skin);
    px(ctx, 19, 10, 2, 4, c.skin);

    // 瀏海
    px(ctx, 8, 7, 12, 3, c.hair);
    px(ctx, 8, 10, 3, 2, c.hair);

    // 眼睛
    px(ctx, 11, 11, 2, 2, "#344944");
    px(ctx, 17, 11, 2, 2, "#344944");

    px(ctx, 9, 14, 3, 1, "#d18d80");
    px(ctx, 18, 14, 2, 1, "#d18d80");

    px(ctx, 13, 14, 3, 1, "#a67963");
  } else {
    px(ctx, 7, 7, 14, 10, c.hair);
    px(ctx, 9, 8, 10, 2, "#98775b");
  }

  // 帽子
  px(ctx, 8, 2, 12, 5, c.hat);
  px(ctx, 6, 4, 16, 5, c.hat);
  px(ctx, 3, 7, 22, 3, c.outline);
  px(ctx, 4, 7, 20, 2, c.hat);
  px(ctx, 9, 3, 10, 1, c.light);

  if (role === "player") {
    px(ctx, 13, 4, 3, 3, "#416d53");

    // 圍巾
    px(ctx, 10, 16, 8, 2, c.accent);
    px(ctx, 16, 18, 3, 4, c.accent);
  }

  if (role === "ocean" && !back) {
    px(ctx, 10, 10, 4, 1, "#466e7b");
    px(ctx, 16, 10, 4, 1, "#466e7b");
    px(ctx, 14, 11, 2, 1, "#466e7b");
  }

  if (role === "city") {
    px(ctx, 9, 16, 2, 7, "#e1d197");
    px(ctx, 17, 16, 2, 7, "#e1d197");
  }

  ctx.restore();

  return g;
}

function prepareArtwork(levels) {
  ART.maps = levels.map((level, index) => {
    return buildMap(index, level);
  });

  const roles = [
    "player",
    "forest",
    "ocean",
    "city",
    "eco"
  ];

  roles.forEach(role => {
    ART.sprites[role] = {};

    for (const direction of ["front", "back"]) {
      ART.sprites[role][direction] = [];

      for (let frame = 0; frame < 4; frame++) {
        ART.sprites[role][direction].push(
          makeSprite(role, direction, frame)
        );
      }
    }

    ART.portraits[role] =
      ART.sprites[role].front[0].canvas.toDataURL();
  });
}

function drawSprite(map, role, object, moving = false) {
  const p = project(
    map,
    object.x,
    object.y
  );

  const ctx = drawingContext;

  shadow(ctx, p.x, p.y + 1, 18, 8);

  const direction = object.direction || "front";

  const frame = moving
    ? Math.floor(frameCount / 6) % 4
    : 0;

  const sprite =
    ART.sprites[role][direction === "back" ? "back" : "front"][frame];

  const bob = role === "eco"
    ? Math.round(Math.sin(frameCount * 0.06) * 3) - 7
    : 0;

  image(
    sprite,

    Math.round(p.x - 14),
    Math.round(p.y - 32 + bob),

    28,
    34
  );
}

// ===========================================
// 任務道具像素圖案
// ===========================================

function itemIcon(ctx, type, x, y) {
  x = Math.round(x);
  y = Math.round(y);

  if (type === "bottle") {
    px(ctx, x - 2, y - 8, 4, 3, "#426c87");
    px(ctx, x - 3, y - 5, 6, 3, "#abcdd7");
    px(ctx, x - 4, y - 2, 8, 12, "#689cb8");
    px(ctx, x - 3, y, 2, 8, "#c4e3db");
    px(ctx, x - 4, y + 3, 8, 3, "#e2e7c8");
  }

  if (type === "paper") {
    px(ctx, x - 6, y - 6, 12, 14, "#a7aaa1");
    px(ctx, x - 7, y - 8, 12, 14, "#f0e9cf");

    px(ctx, x - 4, y - 4, 7, 1, "#829c9b");
    px(ctx, x - 4, y - 1, 6, 1, "#829c9b");
    px(ctx, x - 4, y + 2, 7, 1, "#829c9b");
  }

  if (type === "peel") {
    px(ctx, x - 6, y - 5, 3, 8, "#d8ac58");
    px(ctx, x - 4, y + 2, 9, 4, "#e7c26b");
    px(ctx, x + 3, y - 4, 3, 7, "#e7c26b");
    px(ctx, x - 7, y - 7, 3, 3, "#806c4a");
  }

  if (type === "bag") {
    px(ctx, x - 6, y - 4, 12, 12, "#bfcdd1");
    px(ctx, x - 6, y - 8, 3, 6, "#dce5df");
    px(ctx, x + 3, y - 8, 3, 6, "#dce5df");
    px(ctx, x - 3, y - 1, 4, 6, "#e4e9df");
  }

  if (type === "can") {
    px(ctx, x - 4, y - 8, 9, 15, "#ad7869");
    px(ctx, x - 3, y - 9, 7, 2, "#d9e1d8");
    px(ctx, x - 4, y - 2, 9, 4, "#e6c9a6");
    px(ctx, x - 3, y + 7, 7, 2, "#b6c5c1");
  }

  if (type === "net") {
    px(ctx, x - 8, y - 4, 13, 9, "#749c80");
    px(ctx, x + 4, y - 2, 5, 4, "#b5c79c");

    px(ctx, x - 9, y + 2, 5, 3, "#7faf93");
    px(ctx, x + 1, y + 5, 5, 3, "#7faf93");

    line(ctx, x - 8, y - 5, x + 5, y + 4, "#c5bca4");
    line(ctx, x - 8, y + 4, x + 5, y - 5, "#c5bca4");

    px(ctx, x + 7, y - 2, 1, 1, "#244f4c");
  }

  if (type === "lamp") {
    pixelCircle(ctx, x, y - 3, 13, "#efd284");
    px(ctx, x - 4, y + 3, 8, 6, "#7e9999");
    px(ctx, x - 2, y - 6, 3, 5, "#fff3b6");
  }

  if (type === "plug") {
    px(ctx, x - 5, y - 3, 11, 9, "#dae2d1");
    px(ctx, x - 4, y - 8, 3, 6, "#81999b");
    px(ctx, x + 2, y - 8, 3, 6, "#81999b");
    px(ctx, x, y + 6, 3, 4, "#456a72");
  }

  if (type === "solar") {
    paintSolarPanel(ctx, x, y + 8, 0.6);
  }
}

function drawTask(map, item, near) {
  if (item.status === "carried") return;

  const ctx = drawingContext;
  const p = project(map, item.x, item.y);

  if (item.status === "done") {
    diamond(ctx, p.x, p.y, 12, 7, "#9abc85");

    px(ctx, p.x - 3, p.y - 3, 6, 6, "#729d69");

    pixelText(
      ctx,
      "✓",
      p.x,
      p.y,
      "#f4f1d0",
      8
    );

    return;
  }

  const bob = Math.round(
    Math.sin(frameCount * 0.06 + item.x) * 1.5
  );

  diamond(
    ctx,
    p.x, p.y,
    23, 12,

    near ? "#e9e8b6" : "#d6e6b65c"
  );

  itemIcon(
    ctx,
    item.type,

    p.x,
    p.y - 10 + bob
  );

  px(ctx, p.x - 1, p.y - 24 + bob, 3, 3, "#f7e8b3");

  if (near) {
    nameTag(
      ctx,
      p.x,
      p.y - 34,

      item.label
    );
  }
}

function drawBin(map, bin, near) {
  const ctx = drawingContext;
  const p = project(map, bin.x, bin.y);

  const colors = {
    plastic: "#619eb4",
    paper: "#c1a274",
    compost: "#83a66d",
    coast: "#72a798"
  };

  shadow(ctx, p.x, p.y, 23, 13);

  cube(
    ctx,
    p.x, p.y,

    19, 14, 19,

    colors[bin.kind],
    "#7a9c8f",
    "#496e77"
  );

  diamond(
    ctx,
    p.x,
    p.y - 20,
    23, 15,

    colors[bin.kind]
  );

  px(
    ctx,
    p.x - 5,
    p.y - 20,
    10, 3,

    "#355e67"
  );

  px(ctx, p.x - 8, p.y - 11, 7, 6, "#e1e7c9");

  pixelText(
    ctx,
    "↻",

    p.x - 5,
    p.y - 8,

    "#4c7660",
    7
  );

  if (near) {
    nameTag(
      ctx,
      p.x,
      p.y - 29,
      bin.label
    );
  }
}

// ===========================================
// 像素自然傳送門
// ===========================================

function drawGate(map, gate, open) {
  const ctx = drawingContext;
  const p = project(map, gate.x, gate.y);

  const x = p.x;
  const y = p.y;

  shadow(ctx, x, y, 37, 17);

  cube(
    ctx,
    x, y,
    32, 18, 5,
    "#b2bfa6",
    "#799a96",
    "#63848d"
  );

  px(ctx, x - 12, y - 31, 6, 26, "#526f7d");
  px(ctx, x + 6, y - 31, 6, 26, "#526f7d");

  px(ctx, x - 10, y - 32, 4, 26, "#a6bab5");
  px(ctx, x + 8, y - 32, 4, 26, "#a6bab5");

  px(ctx, x - 9, y - 36, 18, 5, "#a6bab5");
  px(ctx, x - 5, y - 39, 10, 4, "#a6bab5");

  px(
    ctx,
    x - 6, y - 30,

    12, 24,

    open ? "#b1d6c6" : "#405b6e"
  );

  if (open) {
    for (let i = 0; i < 5; i++) {
      const yy =
        y - 7 -
        (frameCount + i * 8) % 24;

      px(
        ctx,
        x + Math.round(Math.sin(i * 2) * 4),
        yy,
        2, 2,
        "#f1f3be"
      );
    }

    diamond(
      ctx,
      x, y - 18,
      9, 13,
      "#e8efbd"
    );
  } else {
    px(ctx, x - 3, y - 19, 6, 6, "#c6b685");
    px(ctx, x - 2, y - 22, 4, 3, "#c6b685");
  }
}

// ===========================================
// 場景動畫與景物渲染
// ===========================================

function drawWorld(map) {
  image(map.layer, 0, 0);

  const ctx = drawingContext;

  // 動態像素海水
  map.waterTiles.forEach((tile, i) => {
    if (i % 4 !== 0) return;

    const p = iso(tile.x, tile.y);

    const movement =
      Math.round(Math.sin(frameCount * 0.04 + i) * 3);

    px(
      ctx,
      p.x - 4 + movement,
      p.y,

      6 + i % 4,
      1,

      tile.type === "shallow"
        ? "#d2e9df9c"
        : "#a7ccdc65"
    );
  });
}

function drawScenery(map, prop) {
  const ctx = drawingContext;

  const p = project(
    map,
    prop.x,
    prop.y
  );

  const x = p.x;
  const y = p.y;

  switch (prop.type) {
    case "house":
      paintHouse(ctx, x, y, prop.color);
      break;

    case "pine":
    case "oak":
    case "pinkTree":
    case "palm":
      paintTree(ctx, x, y, prop.type, prop.seed);
      break;

    case "flowers":
      paintFlowers(ctx, x, y, prop.seed);
      break;

    case "rock":
      paintRock(ctx, x, y);
      break;

    case "cliff":
      paintRock(ctx, x, y, true);
      break;

    case "reeds":
      paintReef(ctx, x, y, prop.seed, false);
      break;

    case "coral":
      paintReef(ctx, x, y, prop.seed, true);
      break;

    case "solar":
      paintSolarPanel(ctx, x, y, 0.9);
      break;

    case "wind":
      paintWindmill(ctx, x, y, frameCount);
      break;

    case "building":
      paintBuilding(ctx, x, y);
      break;

    case "factory":
      paintFactory(ctx, x, y);
      break;

    case "boat":
      paintBoat(ctx, x, y, frameCount);
      break;
  }
}