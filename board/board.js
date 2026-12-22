const $ = (id) => document.getElementById(id),
  canvas = $("board"),
  view = window.foamView?.(canvas),
  c = view ? null : canvas.getContext("2d");
const { Engine, Bodies, Body, Composite, Constraint, Events } = Matter;
const rad = Math.PI / 180,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  round = Math.round;
// name, default length in mm, initial angle, icon path, usage
const catalog = {
  cart: [
    "밀기 카트",
    96,
    -10,
    "M5 23H45V10",
    "핀 없이 두 레일 위에 걸쳐요. 구슬 A가 턱을 밀면 카트 반대쪽이 B를 밀어요. 턱 방향과 높이를 조절하세요.",
  ],
  straw: [
    "빨대 블록",
    160,
    0,
    "M7 22L45 12M7 17v10m38-20v10",
    "끝을 다른 빨대 연결구로 끌어 붙여요. 기둥과 경사로를 만들어 보세요.",
  ],
  stick: [
    "나무 막대",
    140,
    10,
    "M8 23L44 13M9 27L45 17",
    "막대 끝을 겹쳐 이어 보세요.",
  ],
  ruler: [
    "자",
    200,
    6,
    "M4 20h44M10 13v7m8-4v4m8-7v7m8-4v4",
    "눈금으로 거리를 비교하며 경사로를 만들어요.",
  ],
  cup: [
    "종이컵",
    80,
    0,
    "M9 6l7 25h20l7-25",
    "구슬을 받거나 옆으로 돌려 방향을 바꿔요.",
  ],
  tube: [
    "종이관",
    130,
    42,
    "M9 5l36 14M7 15l36 14",
    "두 벽 사이로 구슬이 통과해요.",
  ],
  domino: [
    "지우개",
    48,
    90,
    "M20 5h12v26H20z",
    "평평한 선반에 세우고 구슬로 쓰러뜨려요.",
  ],
  bumps: [
    "요철",
    160,
    12,
    "M4 22l6-6 6 6 6-6 6 6 6-6 6 6",
    "작은 돌기를 넘어가도록 기울기를 조절해요.",
  ],
  start: [
    "구슬 A",
    0,
    0,
    "M26 4v25m-8-8 8 8 8-8",
    "지름 2 cm인 구슬입니다. 경사로 위에 올려놓고 굴려 보세요.",
  ],
  goal: [
    "도착통",
    100,
    0,
    "M9 8v20h34V8",
    "구슬이 통 안에 들어오면 도착으로 기록해요.",
  ],
  rail: [
    "우드락 띠",
    200,
    9,
    "M5 12l42 12",
    "핀을 꽂지 않으면 자유롭게 움직여요. 한 개는 회전축, 두 개는 고정입니다.",
  ],
  wall: [
    "가림벽",
    90,
    90,
    "M26 4v28",
    "구슬이 옆으로 튀거나 레일 끝을 넘는 것을 막아요.",
  ],
  pin: [
    "핀",
    0,
    0,
    "M26 16v13M20 11a6 6 0 1 0 12 0a6 6 0 1 0-12 0",
    "보드 어디에나 꽂을 수 있어요. 핀 머리를 끌면 이동하고 누르면 빠져요.",
  ],
  bounce: [
    "고무줄",
    130,
    -12,
    "M6 22Q26 31 46 10",
    "탄성이 큰 띠로 구슬을 튕겨요.",
  ],
  slow: [
    "펠트",
    150,
    8,
    "M5 12l42 10M10 8l2 6m7-4 2 6m7-4 2 6m7-4 2 6",
    "마찰과 구름 저항으로 속도를 줄여요.",
  ],
  bumper: [
    "고무 핀",
    0,
    0,
    "M26 7a11 11 0 1 0 0 22a11 11 0 1 0 0-22",
    "큰 고무 핀에 부딪히면 튕겨 나와요.",
  ],
  waiting: [
    "구슬 B",
    0,
    0,
    "M26 7a11 11 0 1 0 0 22a11 11 0 1 0 0-22",
    "파란 구슬도 중력을 받아요. 미리 굴러가지 않도록 작은 핀이나 경사를 이용해 보세요.",
  ],
  elbow: [
    "ㄱ자 지레",
    100,
    0,
    "M12 5v24h29",
    "꺾인 두 팔이 한 축에서 돌아가며 힘의 방향을 바꿔요.",
  ],
  gate: [
    "회전문",
    86,
    90,
    "M17 6l15 24M12 6h12",
    "윗부분이 축인 문이에요. 구슬이 밀고 지나가면 중력으로 닫혀요.",
  ],
  rotor: [
    "풍차",
    114,
    0,
    "M26 3v30M11 18h30",
    "네 날개가 구슬과 부딪혀 자유롭게 돌아요.",
  ],
  funnel: [
    "깔때기",
    142,
    0,
    "M4 7l16 20m28-20L32 27",
    "두 경사판 사이의 틈으로 구슬을 모아요.",
  ],
  bell: [
    "종",
    0,
    0,
    "M12 25h28Q35 21 35 15a9 9 0 0 0-18 0Q17 21 12 25M24 30h4",
    "구슬이 닿으면 소리가 나요.",
  ],
};
const fixedTypes = ["wall", "stick", "ruler", "slow", "bounce", "bumps"];
const strip = (o) =>
    o.k === "rail" || o.k === "cart" || fixedTypes.includes(o.k),
  free = (o) => strip(o) && !o.n,
  isBall = (o) => ["start", "waiting"].includes(o.k);
const pivot = (o) =>
  strip(o) ? o.n === 1 : ["gate", "rotor", "elbow"].includes(o.k);
function unit(k, x, y, l = catalog[k][1], a = catalog[k][2]) {
  return {
    k,
    x,
    y,
    l,
    a,
    n: fixedTypes.includes(k) ? 2 : 0,
    tab: k === "cart" ? 18 : 0,
    p: k === "gate" ? 6 : 50,
    u: 12,
    v: 88,
    limit: k === "gate" ? 80 : 180,
    r: k === "bumper" ? 16 : k === "bell" ? 13 : 5,
  };
}
let parts = [],
  sel = -1,
  tool = "",
  drag,
  history = [],
  engine,
  running = false,
  balls = [],
  bodies = [],
  hits = 0,
  time = 0,
  audio;

function valid(arr) {
  return (
    Array.isArray(arr) &&
    arr.length <= 500 &&
    arr.every(
      (o) =>
        o &&
        Object.hasOwn(catalog, o.k) &&
        ["x", "y", "l", "a", "r", "p", "u", "v", "limit"].every(
          (f) => Number.isFinite(o[f]) && Math.abs(o[f]) <= 1000,
        ) &&
        (!strip(o) ||
          ([0, 1, 2].includes(o.n) &&
            Number.isFinite(o.tab) &&
            Math.abs(o.tab) <= 40)) &&
        o.r > 0 &&
        o.l >= 0 &&
        (!catalog[o.k][1] || o.l >= 30),
    )
  );
}
function checkpoint() {
  history.push(JSON.stringify(parts));
  if (history.length > 60) history.shift();
}

function vec(x, y, a) {
  return {
    x: x * Math.cos(a) - y * Math.sin(a),
    y: x * Math.sin(a) + y * Math.cos(a),
  };
}
function pos(o, x = 0, y = 0) {
  let v = vec(x, y, o.a * rad);
  return { x: o.x + v.x, y: o.y + v.y };
}
const axle = (o) =>
  ["elbow", "rotor"].includes(o.k) ? 0 : o.l * (o.p / 100 - 0.5);
function shapes(o) {
  const { k, l, r } = o;
  if (isBall(o)) return [];
  if (strip(o) && o.tab)
    return [
      [0, 0, l, 10],
      [
        Math.sign(o.tab) * (l / 2 - 4),
        -5 - Math.abs(o.tab) / 2,
        8,
        Math.abs(o.tab),
      ],
    ];
  if (!l) return [[0, 0, r]];
  if (k === "tube")
    return [
      [0, -19, l, 6],
      [0, 19, l, 6],
    ];
  if (k === "cup")
    return [
      [0, 25, l * 0.72, 6],
      ...[-1, 1].map((s) => [
        s * l * 0.42,
        0,
        6,
        Math.hypot(54, l * 0.16),
        s * Math.atan((l * 0.16) / 54),
      ]),
    ];
  if (k === "bumps")
    return [
      [0, 0, l, 10],
      ...Array.from({ length: Math.floor(l / 24) }, (_, i) => [
        12 - l / 2 + 24 * i,
        -5,
        3,
      ]),
    ];
  if (k === "goal")
    return [
      [0, 18, l, 9],
      [-l / 2 + 4, -5, 8, 48],
      [l / 2 - 4, -5, 8, 48],
    ];
  if (k === "funnel") {
    let d = (l - 38) / 2;
    return [-1, 1].map((s) => [
      s * (19 + d / 2),
      0,
      Math.hypot(d, 56),
      9,
      -s * Math.atan2(56, d),
    ]);
  }
  if (k === "elbow")
    return [
      [l / 2, 0, l, 10],
      [0, -l / 2, 10, l],
    ];
  const list = [[0, 0, l, 10]];
  if (k === "rotor") list.push([0, 0, 10, l]);
  return list;
}
function rectCircleHits(cx, cy, w, h, q, r) {
  const x1 = cx - w / 2,
    x2 = cx + w / 2,
    y1 = cy - h / 2,
    y2 = cy + h / 2;
  const R = Math.hypot(q.x, q.y);
  if (R <= r) return [];
  const phi = Math.atan2(q.y, q.x);
  const dist2 = (p) => {
    const dx = Math.max(x1 - p.x, 0, p.x - x2),
      dy = Math.max(y1 - p.y, 0, p.y - y2);
    return dx * dx + dy * dy;
  };
  const d0 = dist2(q);
  const hits = [];
  if (d0 <= r * r + 1e-6) {
    // Already touching: block only directions that penetrate further.
    const dp = dist2(vec(q.x, q.y, -0.004)),
      dm = dist2(vec(q.x, q.y, 0.004));
    if (dp <= d0 + 1e-9 && dp <= r * r + 1e-6) hits.push(0.0001);
    if (dm <= d0 + 1e-9 && dm <= r * r + 1e-6) hits.push(-0.0001);
    return hits;
  }
  const norm = (a) =>
    ((((a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
  const tryPoint = (px, py) => hits.push(norm(phi - Math.atan2(py, px)));
  for (const y of [y1 - r, y2 + r]) {
    if (Math.abs(y) <= R) {
      const x = Math.sqrt(Math.max(0, R * R - y * y));
      for (const sx of [-x, x]) if (sx >= x1 && sx <= x2) tryPoint(sx, y);
    }
  }
  for (const x of [x1 - r, x2 + r]) {
    if (Math.abs(x) <= R) {
      const y = Math.sqrt(Math.max(0, R * R - x * x));
      for (const sy of [-y, y]) if (sy >= y1 && sy <= y2) tryPoint(x, sy);
    }
  }
  for (const ux of [x1, x2]) {
    for (const uy of [y1, y2]) {
      const d = Math.hypot(ux, uy);
      if (d < 1e-9 || d > R + r || d < Math.abs(R - r)) continue;
      const cosA = (R * R + d * d - r * r) / (2 * R * d);
      if (Math.abs(cosA) > 1) continue;
      const base = Math.atan2(uy, ux),
        da = Math.acos(cosA);
      hits.push(norm(phi - (base + da)), norm(phi - (base - da)));
    }
  }
  return hits;
}
function stops(o, anchor) {
  let lo = -o.limit * rad,
    hi = -lo;
  if (o.k === "rotor") return null;
  const ax = axle(o);
  const rects = shapes(o)
    .filter((s) => s[3] && !s[4])
    .map(([x, y, w, h]) => [x - ax, y, w, h]);
  for (const pin of parts) {
    if (pin.k !== "pin") continue;
    const q = vec(pin.x - anchor.x, pin.y - anchor.y, -o.a * rad);
    for (const [cx, cy, w, h] of rects) {
      for (const th of rectCircleHits(cx, cy, w, h, q, pin.r)) {
        if (th > 0 && th < hi) hi = th <= 0.0002 ? 0 : th;
        if (th < 0 && th > lo) lo = th >= -0.0002 ? 0 : th;
      }
    }
  }
  return [o.a * rad + lo, o.a * rad + hi];
}
function launch() {
  engine = Engine.create({
    positionIterations: 10,
    velocityIterations: 6,
    constraintIterations: 6,
  });
  engine.gravity.scale = 0.007;
  balls = [];
  hits = 0;
  time = 0;
  function ball(p, waiting) {
    const b = Bodies.polygon(p.x, p.y, 40, 10, {
      restitution: 0.05,
      friction: 0.12,
      frictionStatic: 0.02,
      frictionAir: 0.0006,
      density: 0.006,
    });
    b.waiting = waiting;
    balls.push(b);
    Composite.add(engine.world, b);
  }
  bodies = parts.map((o) => {
    const k = o.k,
      dynamic = pivot(o) || free(o) || k === "domino";
    if (isBall(o)) {
      ball(o, k === "waiting");
      return;
    }
    const density =
      k === "cart"
        ? 0.00016
        : k === "stick" || k === "ruler"
          ? 0.00045
          : strip(o)
            ? 0.00022
            : k === "domino"
              ? 0.0012
              : 0.0006;
    const opts = {
      isStatic: !dynamic,
      friction: free(o) ? 0.11 : k === "slow" ? 0.95 : 0.22,
      restitution: ["bounce", "bumper"].includes(k)
        ? 0.92
        : k === "pin"
          ? 0.1
          : 0.04,
      density,
      frictionAir: 0.025,
    };
    const pieces = shapes(o).map(([x, y, w, h, a = 0]) =>
      h
        ? Bodies.rectangle(x, y, w, h, { ...opts, angle: a })
        : Bodies.circle(x, y, w, opts),
    );
    const b =
      pieces.length === 1 ? pieces[0] : Body.create({ ...opts, parts: pieces });
    b.restitution = opts.restitution;
    const offset = { ...b.position },
      anchor = pos(o, axle(o)),
      center = pos(o, offset.x, offset.y);
    Body.setAngle(b, o.a * rad);
    Body.setPosition(b, center);
    Object.assign(b, { offset, anchor, o });
    if (k === "pin") b.collisionFilter.mask = 0xffffffff ^ 2;
    Composite.add(engine.world, b);
    if (pivot(o)) {
      const d = vec(offset.x - axle(o), offset.y, b.angle);
      b.armOffset = d;
      b.boundsAngle = stops(o, anchor);
      if (o.k !== "rotor") b.collisionFilter.category = 2;
      Body.setInertia(b, b.inertia + b.mass * (d.x * d.x + d.y * d.y));
      Body.setCentre(b, anchor);
      b.inverseMass = 0;
      b.offset = { x: axle(o), y: 0 };
    }
    return b;
  });
  function contacts(e) {
    for (const pair of e.pairs) {
      const { bodyA, bodyB } = pair;
      if (balls.includes(bodyA.parent) && balls.includes(bodyB.parent)) {
        pair.restitution = 0.65;
        continue;
      }
      const b = bodyA.parent.o ? bodyA.parent : bodyB.parent,
        other = b === bodyA.parent ? bodyB.parent : bodyA.parent;
      if (!balls.includes(other)) continue;
      if (b.o?.k === "slow")
        Body.setVelocity(other, {
          x: other.velocity.x * 0.97,
          y: other.velocity.y * 0.97,
        });
      if (b.o?.k === "bell" && e.name === "collisionStart" && audio) {
        const s = audio.createOscillator(),
          g = audio.createGain();
        s.frequency.value = 880;
        g.gain.value = 0.1;
        g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.55);
        s.connect(g).connect(audio.destination);
        s.start();
        s.stop(audio.currentTime + 0.6);
      }
    }
  }
  Events.on(engine, "collisionStart collisionActive", contacts);
}
function stepPhysics(dt) {
  for (const b of bodies) {
    if (!b?.armOffset) continue;
    const d = vec(b.armOffset.x, b.armOffset.y, b.angle - b.o.a * rad);
    b.torque = d.x * b.mass * engine.gravity.scale;
    b.force.y = -b.mass * engine.gravity.scale;
  }
  Engine.update(engine, dt);
  for (const b of bodies) {
    if (!b || b.isStatic || !pivot(b.o)) continue;
    if (b.boundsAngle) {
      const angle = clamp(b.angle, b.boundsAngle[0], b.boundsAngle[1]);
      if (angle !== b.angle) {
        Body.setAngle(b, angle);
        Body.setAngularVelocity(b, 0);
      }
    }
    if (b.armOffset) {
      Body.setPosition(b, b.anchor);
      Body.setVelocity(b, { x: 0, y: 0 });
      b.positionImpulse.x = b.positionImpulse.y = 0;
    }
  }
}
function tick() {
  const fast = balls.some((b) => !b.done && Math.hypot(b.velocity.x, b.velocity.y) > 24);
  if (fast) {
    stepPhysics(1000 / 480);
    stepPhysics(1000 / 480);
  } else {
    stepPhysics(1000 / 240);
  }
  time += 1 / 240;
  for (const b of balls) {
    if (b.done) continue;
    let { x, y } = b.position;
    for (const o of parts)
      if (o.k === "goal") {
        let p = vec(x - o.x, y - o.y, -o.a * rad);
        if (Math.abs(p.x) < o.l / 2 - 7 && p.y > -15 && p.y < 10) {
          hits++;
          b.done = true;
          break;
        }
      }
    if (x < -12 || x > 812 || y > 712) b.done = true;
    if (b.done) Composite.remove(engine.world, b);
  }
}

// rendering
const colors = {
  waiting: "#218be3",
  rail: "#fff",
  wall: "#fff",
  cart: "#17ad94",
  start: "#ef6436",
  goal: "#079c86",

  straw: "#14b7ac",
  ruler: "#f4bc42",
  stick: "#dcaa6b",
  cup: "#e97867",
  tube: "#bc926f",
  bumps: "#8399ba",
  slow: "#7bad85",
  domino: "#ea7790",
  bounce: "#e36896",
  bumper: "#e86464",
  pin: "#de4741",
  bell: "#ebad33",
  funnel: "#46a3be",
};
const color = (k) => colors[k] || "#4587cd";
function disk(x, y, r, fill, stroke = "#28425455") {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = stroke;
  c.stroke();
}
function marble(x, y, fill, r = 10) {
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.45, 0, x, y, r);
  g.addColorStop(0, "white");
  g.addColorStop(0.46, fill);
  g.addColorStop(1, "#392e40");
  disk(x, y, r, g);
}
const pinned = (o) => strip(o) && o.n === 2;
function pinAt(e) {
  const q = view ? view.point(e, 38) : point(e);
  let best = 10,
    found;
  parts.forEach((o, i) => {
    if (o.k === "pin") {
      const d = Math.hypot(o.x - q.x, o.y - q.y);
      if (d < best) {
        best = d;
        found = { i, f: null };
      }
      return;
    }
    if (!strip(o) || !o.n) return;
    const p = local(o, q);
    for (const f of o.n === 2 ? ["u", "v"] : ["p"]) {
      const d = Math.hypot(p.x - (o[f] / 100 - 0.5) * o.l, p.y);
      if (d < best) {
        found = { i, f };
        best = d;
      }
    }
  });
  return found;
}
function removePin(i, f) {
  const o = parts[i];
  if (o?.k === "pin") {
    checkpoint();
    parts.splice(i, 1);
    sel = -1;
    refresh();
    return;
  }
  if (!o?.n) return;
  checkpoint();
  if (o.n === 2) o.p = f === "u" ? o.v : o.u;
  o.n--;
  sel = tool === "erase" ? -1 : i;
  refresh();
}
function handles(o) {
  let a = [];
  if (pinned(o))
    for (let f of ["u", "v"]) a.push([f, (o[f] / 100 - 0.5) * o.l]);
  if (pivot(o) && !["rotor", "elbow"].includes(o.k)) a.push(["p", axle(o)]);
  if (o.l && o.k !== "elbow") a.push(["left", -o.l / 2], ["right", o.l / 2]);
  return a;
}
function paint(o, i) {
  const { k, l } = o,
    b = engine && bodies[i],
    chosen = !engine && sel === i;
  c.save();
  if (b) {
    c.translate(b.position.x, b.position.y);
    c.rotate(b.angle);
    c.translate(-b.offset.x, -b.offset.y);
  } else {
    c.translate(o.x, o.y);
    c.rotate(o.a * rad);
  }
  if (isBall(o)) {
    c.fillStyle = "#b54822";
    c.font = "bold 13px sans-serif";
    c.fillText("구슬 A", -12, -16);
    if (!engine) marble(0, 0, color(k));
    else disk(0, 0, 9, "#f7805022");
  }
  for (let [x, y, w, h, a = 0] of shapes(o)) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.shadowColor = "#23323e44";
    c.shadowOffsetY = 6;
    c.shadowBlur = 8;
    if (h) {
      c.beginPath();
      c.roundRect(-w / 2, -h / 2, w, h, 3);
      c.fillStyle = color(k);
      c.fill();
      c.shadowColor = "transparent";
      c.strokeStyle = chosen ? "#008b72" : "#475c7066";
      c.lineWidth = chosen ? 2 : 1;
      c.stroke();
      c.fillStyle = "#ffffff88";
      c.fillRect(-w / 2 + 2, -h / 2 + 1, w - 4, 2);
    } else marble(0, 0, w > 6 ? color(k) : "#db383b", w);
    c.restore();
  }
  if (k === "ruler") {
    c.fillStyle = "#64451e";
    for (let x = 0; x < l; x += 10)
      c.fillRect(x - l / 2, -5, 1, x % 50 ? 4 : 7);
  }

  if (k === "straw") for (let x of [-l / 2, l / 2]) disk(x, 0, 7, "#ffb62f");
  if (pinned(o))
    for (let f of ["u", "v"])
      marble((o[f] / 100 - 0.5) * l, 0, "#ef5143", chosen ? 7 : 4);
  if (pivot(o)) marble(axle(o), 0, "#ffbd38", 8);
  if (chosen) {
    c.lineWidth = 2;
    if (l && k !== "elbow")
      for (let x of [-l / 2, l / 2]) disk(x, 0, 7, "#fff", "#00856c");
    else disk(0, 0, 17, "transparent", "#00856c");
  }
  c.restore();
}
function draw() {
  document.body.classList.toggle("sim", !!engine);
  $("undo").disabled = !history.length;
  $("erase").classList.toggle("active", tool === "erase");
  if (!view)
    for (const id of ["front", "angle", "orbit", "minus", "plus"])
      $(id).hidden = true;

  if (view)
    view.draw({
      parts,
      bodies,
      balls,
      engine,
      sel,
      shapes,
      pinned,
      pivot,
      axle,
      color,
      isBall,
    });
  else {
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.clearRect(0, 0, 800, 700);
    c.fillStyle = "#d7d6ce";
    for (let x = 20; x < 800; x += 20)
      for (let y = 20; y < 700; y += 20) c.fillRect(x - 1, y - 1, 2, 2);
    parts.forEach(paint);
    if (engine)
      for (let b of balls)
        if (!b.done)
          marble(b.position.x, b.position.y, b.waiting ? "#36a7ee" : "#ff6727");
  }
  $("msg").textContent = engine
    ? (running ? "실험 중" : "멈춤") +
      " · " +
      time.toFixed(1) +
      "초 · 도착 " +
      hits +
      "개"
    : tool
      ? tool === "erase"
        ? "지울 부품을 누르세요"
        : tool === "mount"
          ? "띠 위는 고정핀 · 빈 곳은 자유 핀"
          : tool === "pin"
            ? "레일 위는 고정핀 · 빈 곳은 자유 핀"
            : catalog[tool][0] + " 놓을 곳을 누르세요"
      : (parts.length ? parts.length + "개 부품 · " : "") +
        "80 × 70 cm · 눈금 2 cm" +
        measure(parts[sel]);
}
function edit() {
  engine = null;
  running = false;
  $("run").textContent = "▶ 굴리기";
  tool = "";
  for (let b of $("tools").children) b.classList.remove("active");
}
function measure(o) {
  if (!o || !strip(o)) return "";
  for (const t of parts) {
    if (t === o || !strip(t) || Math.abs(o.a - t.a) > 0.1) continue;
    const q = local(o, t),
      gap = Math.abs(q.x) - (o.l + t.l) / 2;
    if (Math.abs(q.y) < 1 && gap >= 0 && gap < 140)
      return " · 틈 " + (gap / 10).toFixed(1) + " cm";
  }
  return "";
}
function panel() {
  const o = parts[sel],
    box = $("props");
  box.replaceChildren();
  $("library").hidden = !!o;
  $("inspector").hidden = !o;
  if (!o) return;

  const title = document.createElement("h3");
  title.textContent = o ? catalog[o.k][0] : "설계 노트";
  box.append(title);
  const p = document.createElement("p");
  p.textContent = o
    ? catalog[o.k][4]
    : "유닛을 선택하면 크기와 위치를 바꿀 수 있어요.";
  box.append(p);
  if (o && strip(o)) {
    const info = document.createElement("p");
    info.textContent = [
      "핀 없음 · 자유 이동",
      "핀 1개 · 회전",
      "핀 2개 · 고정",
    ][o.n];
    box.append(info);
    for (const name of ["핀 꽂기", "핀 빼기"]) {
      const b = document.createElement("button");
      b.textContent = name;
      b.disabled = name === "핀 꽂기" ? o.n === 2 : !o.n;
      b.onclick = () => {
        edit();
        if (name === "핀 꽂기") {
          $("orbit").classList.remove("active");
          tool = "mount";
          draw();
          return;
        }
        removePin(sel, "v");
      };
      box.append(b);
    }
    if (o.n) {
      const hint = document.createElement("small");
      hint.style.display = "block";
      hint.textContent = "핀 머리를 누르면 빠지고 끌면 위치가 바뀌어요.";
      box.append(hint);
    }
  }
  if (o && ["rail", "cart"].includes(o.k)) {
    const tab = document.createElement("p");
    tab.textContent = "띠 끝에 턱 붙이기";
    box.append(tab);
    for (const [name, sign] of [
      ["왼쪽", -1],
      ["없음", 0],
      ["오른쪽", 1],
    ]) {
      const b = document.createElement("button");
      b.textContent = name;
      b.className = Math.sign(o.tab) === sign ? "active" : "";
      b.onclick = () => {
        edit();
        checkpoint();
        o.tab = sign * (Math.abs(o.tab) || 18);
        refresh();
      };
      box.append(b);
    }
  }
  if (o) {
    function range(f, label, min, max, suffix = "", scale = 1) {
      let el = document.createElement("label"),
        val = document.createElement("output"),
        s = document.createElement("input");
      s.type = "range";
      s.min = min;
      s.max = max;
      s.value = round(o[f]);
      const update = () =>
        (val.textContent =
          (f === "tab" ? Math.abs(round(o[f])) : round(o[f])) / scale + suffix);
      update();
      s.onpointerdown = checkpoint;
      s.onkeydown = checkpoint;
      s.oninput = () => {
        edit();
        o[f] = +s.value;
        update();

        draw();
      };
      s.onchange = () => {
        if (f === "u" || f === "v") panel();
      };
      el.append(label, val, s);
      box.append(el);
    }
    if (strip(o) && o.tab) {
      const side = Math.sign(o.tab);
      range(
        "tab",
        "턱 높이",
        side > 0 ? 3 : -40,
        side > 0 ? 40 : -3,
        " cm",
        10,
      );
    }
    if (o.l) {
      range("l", "길이", o.k === "funnel" ? 70 : 35, 660, " cm", 10);
      range("a", "회전각", -180, 180, "°");
      if (pinned(o)) {
        range("u", "고정핀 A", 2, o.v - 1, "%");
        range("v", "고정핀 B", o.u + 1, 98, "%");
      }
      if (pivot(o) && !["elbow", "rotor"].includes(o.k))
        range("p", "회전축", 2, 98, "%");
      if (pivot(o) && o.k !== "rotor") range("limit", "회전 한도", 5, 180, "°");
    } else if (!isBall(o)) range("r", "반지름", 3, 30, " cm", 10);
    range("x", "가로 위치", 0, 800, " cm", 10);
    range("y", "세로 위치", 0, 700, " cm", 10);
    for (const name of ["복제", "반전", "삭제"]) {
      const b = document.createElement("button");
      b.textContent = name;
      if (name === "삭제") b.id = "del";
      b.onclick = () => {
        checkpoint();
        edit();
        if (name === "삭제") {
          parts.splice(sel, 1);
          sel = -1;
        } else if (name === "복제") {
          parts.push({
            ...o,
            x: clamp(o.x + 15, 0, 800),
            y: clamp(o.y + 32, 0, 700),
          });
          sel = parts.length - 1;
        } else o.a = -o.a;
        refresh();
      };
      box.append(b);
    }
  }
  const details = document.createElement("details"),
    summary = document.createElement("summary");
  summary.textContent = "준비물 목록 · " + parts.length + "개";
  details.style.marginTop = "14px";
  details.append(summary);
  for (let k in catalog) {
    let group = parts.filter((o) => o.k === k);
    if (group.length) {
      const row = document.createElement("p");
      row.textContent =
        catalog[k][0] +
        " × " +
        group.length +
        (group[0].l
          ? " · " + group.map((o) => round(o.l) / 10).join(", ") + " cm"
          : "");
      details.append(row);
    }
  }
  details.append(
    "고정핀 " +
      parts.filter(pinned).length * 2 +
      "개 · 회전축 " +
      parts.filter((o) => pivot(o)).length +
      "개",
  );
  box.append(details);
}
function refresh() {
  panel();
  draw();
}
function point(e) {
  if (view) return view.point(e);
  const r = canvas.getBoundingClientRect();
  return {
    x: round(((e.clientX - r.left) * 800) / r.width),
    y: round(((e.clientY - r.top) * 700) / r.height),
  };
}
function local(o, p) {
  return vec(p.x - o.x, p.y - o.y, -o.a * rad);
}
function hit(o, p) {
  let q = local(o, p);
  if (isBall(o)) return Math.hypot(q.x, q.y) < 18;
  if (Math.hypot(q.x, q.y) < 10) return true;
  return shapes(o).some(([x, y, w, h, a = 0]) => {
    let d = vec(q.x - x, q.y - y, -a);
    return h
      ? Math.abs(d.x) < w / 2 + 7 && Math.abs(d.y) < h / 2 + 8
      : Math.hypot(d.x, d.y) < w + 7;
  });
}
function snap(t) {
  if (!$("snap").checked) return;
  let best = 11,
    target;
  for (const o of parts) {
    if (t === o || !strip(o)) continue;
    const q = local(o, t);
    if (isBall(t) && Math.abs(q.x) <= o.l / 2 && Math.abs(q.y + 15) < best) {
      best = Math.abs(q.y + 15);
      target = pos(o, q.x, -15);
    }
    if (strip(t) && Math.abs(o.a - t.a) < 6) {
      const gap = Math.abs(q.x) - (o.l + t.l) / 2;
      const dy = gap >= -1 ? 0 : -10;
      if (Math.abs(q.y - dy) < best && gap < 140 && (!dy || free(t))) {
        best = Math.abs(q.y - dy);
        target = { ...pos(o, q.x, dy), a: o.a };
      }
    }
  }
  if (target) Object.assign(t, target);
}
function boardPoint(e) {
  return view ? view.point(e, 0) : point(e);
}
// Test the visible strip through its full 3D depth, front to back.
function railTarget(e) {
  const front = point(e),
    back = boardPoint(e);
  let best;
  for (let i = parts.length - 1; i >= 0; i--) {
    const o = parts[i];
    if (!strip(o)) continue;
    const a = local(o, front),
      b = local(o, back);
    let lo = 0,
      hi = 1;
    for (const [u, v, extent] of [
      [a.x, b.x, o.l / 2 + 2],
      [a.y, b.y, 7],
    ]) {
      if (Math.abs(u - v) < 1e-8) {
        if (Math.abs(u) > extent) hi = -1;
        continue;
      }
      const m = (-extent - u) / (v - u),
        n = (extent - u) / (v - u);
      lo = Math.max(lo, Math.min(m, n));
      hi = Math.min(hi, Math.max(m, n));
    }
    if (lo > hi || (best && best.depth <= lo)) continue;
    best = {
      i,
      o,
      depth: lo,
      pin: clamp(round(((a.x + (b.x - a.x) * lo) / o.l + 0.5) * 100), 2, 98),
    };
  }
  return best;
}
function placePin(e, repeat = false, moving = false) {
  const target = railTarget(e);
  if (target) {
    const { o, pin } = target;
    if (o.n === 2 || (o.n === 1 && Math.abs(pin - o.p) < 3)) {
      $("msg").textContent =
        o.n === 2
          ? "이미 핀 두 개로 고정됐어요"
          : "첫 핀에서 조금 떨어진 곳을 눌러 주세요";
      return;
    }
    if (moving) parts.splice(sel, 1);
    else checkpoint();
    if (o.n === 0) o.p = pin;
    else [o.u, o.v] = [o.p, pin].sort((a, b) => a - b);
    o.n++;
    if (!repeat) {
      edit();
      sel = parts.indexOf(o);
    }
    refresh();
    view?.insert(o, pin);
    $("msg").textContent =
      o.n === 1
        ? "핀 1개 · 회전축이 생겼어요. 하나 더 꽂으면 고정돼요."
        : "핀 2개 · 레일 고정 완료";
    return;
  }
  if (moving) return;
  const p = boardPoint(e);
  if (p.x < 0 || p.y < 0 || p.x > 800 || p.y > 700) return;
  checkpoint();
  const pin = unit("pin", p.x, p.y);
  parts.push(pin);
  if (!repeat) {
    edit();
    sel = parts.length - 1;
  }
  refresh();
  view?.insert(pin, 50);
}
function add(k, p) {
  p.x = round(p.x);
  p.y = round(p.y);
  checkpoint();
  edit();
  parts.push(unit(k, p.x, p.y));
  sel = parts.length - 1;
  snap(parts[sel]);
  refresh();
}
const categories = [
  ["rail", "pin", "cart", "wall", "start", "waiting", "goal"],
  ["straw", "stick", "ruler", "cup", "tube", "domino"],
  [
    "bumps",
    "slow",
    "bounce",
    "bumper",
    "elbow",
    "rotor",
    "bell",
    "gate",
    "funnel",
  ],
];
function show(i) {
  for (const b of $("tools").children)
    b.hidden = !categories[i].includes(b.dataset.k);
  document.querySelectorAll("nav button").forEach((b, j) => {
    b.classList.toggle("active", i === j);
    b.onclick = () => {
      edit();
      show(j);
      draw();
    };
  });
}
$("back").onclick = () => {
  edit();
  sel = -1;
  refresh();
};
$("erase").onclick = () => {
  const on = tool !== "erase";
  edit();
  sel = -1;
  if (on) tool = "erase";
  $("orbit").classList.remove("active");
  refresh();
};
$("more").onclick = (e) => {
  if (e.target.tagName === "BUTTON") $("more").open = false;
};
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") $("back").click();
  if (e.key === "Delete" && sel >= 0) $("del")?.click();
});
for (let k of categories.flat()) {
  let b = document.createElement("button"),
    [name, , , path] = catalog[k];
  b.dataset.k = k;
  const art = {
    cart: '<path d="M4 22L36 16V5L47 9V24L15 31L4 27Z" fill="#188e88"/><path d="M4 22L36 16L47 20L15 27Z" fill="#75e6ca"/><path d="M36 5L47 9V20L36 16Z" fill="#fc993f"/>',
    rail: '<path d="M4 17l33-9 12 6-33 10z" fill="#fffdf5"/><path d="M16 24l33-10v6l-33 10z" fill="#e4d8c4"/><path d="M4 17l12 7v6L4 23z" fill="#c6b79c"/>',
    pin: '<path d="M15 31L32 12" stroke="#8898ab" stroke-width="2"/><circle cx="32" cy="12" r="8" fill="url(#pin)"/>',
    wall: '<path d="M19 6l9-4 6 4v23l-10 4-5-3z" fill="#c9bfac"/><path d="M24 10l10-4v23l-10 4z" fill="#f9efd9"/>',
    goal: '<path d="M6 11l11-5 29 5-12 6z" fill="#0b7474"/><path d="M6 11l28 6v14L6 25z" fill="#29b49a"/><path d="M34 17l12-6v14l-12 6z" fill="#0b8a80"/>',
  };
  const tint = k === "pin" ? "#e52f25" : color(k);
  b.innerHTML =
    '<svg viewBox="0 0 52 36"><defs><radialGradient id="' +
    k +
    '" cx=".33" cy=".24" r=".78"><stop stop-color="white"/><stop offset=".38" stop-color="' +
    tint +
    '"/><stop offset=".85" stop-color="' +
    tint +
    '"/><stop offset="1" stop-color="#28364b"/></radialGradient></defs>' +
    (art[k] ||
      (["start", "waiting"].includes(k)
        ? '<circle cx="26" cy="18" r="12" fill="url(#' + k + ')"/>'
        : '<path d="' +
          path +
          '" stroke="' +
          tint +
          '" stroke-width="5" stroke-linecap="round" fill="none"/>')) +
    "</svg>" +
    name;

  b.onpointerdown = (e) => {
    $("orbit").classList.remove("active");
    b.setPointerCapture(e.pointerId);
  };
  b.onpointerup = (e) => {
    const p = k === "pin" ? boardPoint(e) : point(e),
      rect = canvas.getBoundingClientRect();
    if (
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom &&
      (k === "pin" || (p.x >= 0 && p.y >= 0 && p.x <= 800 && p.y <= 700))
    )
      k === "pin" ? placePin(e) : add(k, p);
    else {
      if (k === "pin" && tool === "pin") {
        edit();
        refresh();
        return;
      }
      edit();
      sel = -1;
      tool = k;
      b.classList.add("active");
      panel();
      draw();
    }
  };
  b.onclick = (e) => {
    if (!e.detail) {
      edit();
      tool = k;
      b.classList.add("active");
      draw();
    }
  };
  $("tools").append(b);
}
show(0);
canvas.onpointerdown = (e) => {
  if (drag) return;
  const picked = !engine && pinAt(e);
  if (tool === "erase") {
    if (picked) return removePin(picked.i, picked.f);
    const i = parts.findLastIndex((o) => hit(o, point(e)));
    if (i >= 0) {
      checkpoint();
      parts.splice(i, 1);
      refresh();
    }
    return;
  }

  if (tool === "pin") return placePin(e, true);
  if (tool === "mount") return placePin(e);
  if (tool) {
    const p = point(e);
    if (p.x >= 0 && p.x <= 800 && p.y >= 0 && p.y <= 700) add(tool, p);
    return;
  }
  if (engine) return;
  let p = point(e),
    o = parts[sel],
    f;
  if (picked) {
    sel = picked.i;
    o = parts[sel];
    f = picked.f;
  } else if (o) {
    let q = local(o, p);
    f = handles(o)
      .sort((a, b) => Math.abs(q.x - a[1]) - Math.abs(q.x - b[1]))
      .find(([, x]) => Math.hypot(q.x - x, q.y) < 13)?.[0];
  }
  if (!f && !picked)
    sel = parts.findLastIndex((t) =>
      hit(t, view && isBall(t) ? view.point(e, 15) : p),
    );
  o = parts[sel];
  if (o) {
    canvas.setPointerCapture(e.pointerId);
    drag = {
      p,
      f,
      o: { ...o },
      picked,
      clientX: e.clientX,
      clientY: e.clientY,
    };
  }
  panel();
  draw();
};
canvas.onpointermove = (e) => {
  if (!drag) return;
  if (
    !drag.changed &&
    Math.hypot(e.clientX - drag.clientX, e.clientY - drag.clientY) < 4
  )
    return;
  if (!drag.changed) {
    checkpoint();
    drag.changed = true;
  }
  let { o, f } = drag,
    t = parts[sel],
    p = point(e);
  if (drag.picked?.f && strip(o) && Math.abs(local(o, p).y) > 19) {
    if (t.n === 2) t.p = f === "u" ? t.v : t.u;
    t.n--;
    const dest = view ? view.point(e, 38) : p;
    const pin = unit("pin", clamp(dest.x, 0, 800), clamp(dest.y, 0, 700));
    parts.push(pin);
    sel = parts.length - 1;
    drag = { ...drag, o: { ...pin }, p, f: null, picked: null };
    panel();
    draw();
    return;
  }
  if (!f) {
    t.x = clamp(o.x + p.x - drag.p.x, 0, 800);
    t.y = clamp(o.y + p.y - drag.p.y, 0, 700);
  } else if (f === "left" || f === "right") {
    const s = f === "left" ? -1 : 1,
      a = pos(o, (-s * o.l) / 2);
    if (o.k === "straw")
      for (const other of parts)
        if (other !== t && other.k === "straw")
          for (const sign of [-1, 1]) {
            let end = pos(other, (sign * other.l) / 2);
            if (Math.hypot(end.x - p.x, end.y - p.y) < 14) p = end;
          }
    let dx = p.x - a.x,
      dy = p.y - a.y,
      l = Math.hypot(dx, dy);
    if (l < (o.k === "funnel" ? 70 : 35) || l > 660) return;
    Object.assign(t, {
      x: (a.x + p.x) / 2,
      y: (a.y + p.y) / 2,
      l,
      a: Math.atan2(s * dy, s * dx) / rad,
    });
  } else
    t[f] = clamp(
      round(50 + (local(o, p).x / o.l) * 100),
      f === "v" ? o.u + 1 : 2,
      f === "u" ? o.v - 1 : 98,
    );
  draw();
};
canvas.onpointerup = (e) => {
  if (drag?.changed && parts[sel]?.k === "pin") placePin(e, false, true);

  if (drag?.picked && !drag.changed) removePin(drag.picked.i, drag.picked.f);
};
canvas.onlostpointercapture = () => {
  if (drag?.changed && !drag.f) snap(parts[sel]);
  drag = null;
  refresh();
};
$("run").onclick = () => {
  if (engine && (balls.every((b) => b.done) || time > 60)) edit();
  if (!engine) {
    if (!parts.some((o) => isBall(o))) {
      $("msg").textContent = "구슬을 먼저 놓으세요";
      return;
    }
    edit();
    sel = -1;
    panel();
    if (window.AudioContext) audio ??= new AudioContext();
    launch();
  }
  running = !running;
  $("run").textContent = running ? "Ⅱ 일시정지" : "▶ 이어서";
  draw();
};
$("reset").onclick = () => {
  edit();
  refresh();
};
$("undo").onclick = () => {
  if (history.length) {
    edit();
    parts = JSON.parse(history.pop());
    sel = -1;
    refresh();
  }
};
function loadParts(arr) {
  checkpoint();
  edit();
  parts = arr;
  sel = -1;
  refresh();
}
$("clear").onclick = () => loadParts([]);
$("save").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(parts)], { type: "application/json" }),
  );
  a.download = "롤링볼.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
$("open").onclick = () => $("file").click();
$("file").onchange = async (e) => {
  try {
    let arr = JSON.parse(await e.target.files[0].text());
    if (!valid(arr)) throw Error();
    loadParts(arr);
  } catch {
    alert("설계 파일을 확인하세요.");
  }
  e.target.value = "";
};
let last = performance.now(),
  debt = 0;
function frame(now) {
  if (running) {
    debt += Math.min(60, now - last) * Number($("speed").value);
    while (debt >= 1000 / 240) {
      tick();
      debt -= 1000 / 240;
    }
    if (balls.every((b) => b.done) || time > 60) {
      running = false;
      $("run").textContent = "▶ 다시 굴리기";
      draw();
    } else draw();
  }
  last = now;
  requestAnimationFrame(frame);
}
panel();
draw();
requestAnimationFrame(frame);
