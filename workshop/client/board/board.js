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
    "레일 안쪽은 고정·회전축, 레일 바로 위나 빈 곳은 멈춤 핀으로 꽂혀요. 놓은 뒤 바로 끌어 옮길 수 있어요.",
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
    r: k === "bumper" ? 16 : k === "bell" ? 13 : 2.2,
  };
}
let parts = [],
  sel = -1,
  multi = new Set(),
  boardW = 1000,
  boardH = 800,
  tool = "",
  drag,
  marquee,
  history = [],
  engine,
  running = false,
  balls = [],
  bodies = [],
  hits = 0,
  time = 0,
  splits = [],
  records = [],
  runRecorded = false,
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
          (f) => Number.isFinite(o[f]) && Math.abs(o[f]) <= 2000,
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
  splits = [];
  runRecorded = false;
  function ball(p, waiting) {
    const b = Bodies.polygon(p.x, p.y, 72, 10, {
      restitution: 0.05,
      friction: 0.12,
      frictionStatic: 0.01,
      frictionAir: 0.0006,
      density: 0.006,
    });
    b.waiting = waiting;
    b.originPoint={x:p.x,y:p.y};
    b.released=!waiting;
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
    if (k === "pin" || (strip(o) && o.n === 2 && k !== "wall"))
      b.collisionFilter.mask = 0xffffffff ^ 2;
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
function checkRelay(){
  if(engine.foul)return;
  const contacts=[];
  for(const pair of engine.pairs.list){
    if(!pair.isActive)continue;
    let a=pair.bodyA.parent,b=pair.bodyB.parent;
    if(a.isStatic||b.isStatic)continue;
    if(!a.originPoint)[a,b]=[b,a];
    if(a.originPoint&&b.originPoint){engine.foul="구슬끼리 충돌";return}
    contacts.push([a,b]);
    if(a.released&&a.speed>0.01)b.driven=true;
  }
  for(const [a,b] of contacts){
    if(!a.originPoint){
      if(a.driven&&(a.speed>.01||a.angularSpeed>.0001))b.driven=true;
      if(b.driven&&(b.speed>.01||b.angularSpeed>.0001))a.driven=true;
    }else if(b.driven&&(b.speed>.01||b.angularSpeed>.0001))a.triggered=true;
  }
  for(const ball of balls){
    if(ball.released)continue;
    const distance=Math.hypot(ball.position.x-ball.originPoint.x,ball.position.y-ball.originPoint.y);
    if(distance>3||ball.done){
      if(!ball.triggered){engine.foul="구조물 작동 전 출발";return}
      ball.released=true;
    }
  }
}
function stepPhysics(dt) {
  for (const b of bodies) {
    if (!b?.armOffset) continue;
    const d = vec(b.armOffset.x, b.armOffset.y, b.angle - b.o.a * rad);
    b.torque = d.x * b.mass * engine.gravity.scale;
    b.force.y = -b.mass * engine.gravity.scale;
  }
  Engine.update(engine, dt);
  checkRelay();
  for (const b of bodies) {
    if (!b || b.isStatic || !pivot(b.o)) continue;
    if (b.boundsAngle) {
      const [lo, hi] = b.boundsAngle;
      if (b.angle < lo) {
        const w = Math.max(0, b.angularVelocity);
        Body.setAngle(b, lo);
        Body.setAngularVelocity(b, w);
      } else if (b.angle > hi) {
        const w = Math.min(0, b.angularVelocity);
        Body.setAngle(b, hi);
        Body.setAngularVelocity(b, w);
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
          splits.push((b.waiting ? "B" : "A") + " " + time.toFixed(2) + "초");
          break;
        }
      }
    if (x < -12 || x > boardW + 12 || y > boardH + 12) b.done = true;
    if (b.done) Composite.remove(engine.world, b);
  }
  if (!runRecorded && balls.length && balls.every((b) => b.done)) {
    finishRun();
  }
}
function finishRun() {
  if (runRecorded) return;
  runRecorded = true;
  const total = balls.length,
    allIn = !engine.foul && total > 0 && hits === total;
  records.unshift({
    no: records.length + 1,
    time,
    hits,
    total,
    allIn,
    splits: [...splits],
  });
  if (records.length > 20) records.pop();
  renderRecords();
  if (allIn && audio) {
    for (const [f, dt] of [
      [587.3, 0],
      [880, 0.11],
    ]) {
      const s = audio.createOscillator(),
        g = audio.createGain();
      s.frequency.value = f;
      g.gain.setValueAtTime(0.08, audio.currentTime + dt);
      g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dt + 0.35);
      s.connect(g).connect(audio.destination);
      s.start(audio.currentTime + dt);
      s.stop(audio.currentTime + dt + 0.38);
    }
  }
}
function renderRecords() {
  const el = $("watchLog");
  if (!el?.replaceChildren) return;
  el.replaceChildren();
  if (!records.length) {
    const s = document.createElement("small");
    s.textContent = "모든 구슬이 도착통에 모이면 걸린 시간이 자동으로 기록돼요.";
    el.append(s);
    return;
  }
  for (const r of records) {
    const row = document.createElement("div");
    row.className = "watch-item" + (r.allIn ? " all" : "");
    const title = document.createElement("b");
    title.textContent =
      "#" +
      r.no +
      " · " +
      r.time.toFixed(2) +
      "초" +
      (r.allIn ? " (전원 도착)" : " (" + r.hits + "/" + r.total + " 도착)");
    row.append(title);
    if (r.splits.length) {
      const sp = document.createElement("small");
      sp.textContent = r.splits.join(" · ");
      row.append(sp);
    }
    el.append(row);
  }
}
function updateTimer() {
  const t = $("timer");
  if (!t) return;
  const total = engine ? balls.length : parts.filter(isBall).length,
    allIn = !!engine && !engine.foul && total > 0 && hits === total;
  t.className = allIn ? "done" : running ? "run" : "";
  if (!engine) {
    t.textContent = "⏱ 0.00초";
    return;
  }
  if(engine.foul){t.textContent=engine.foul;return;}
  const hasGoal = parts.some((o) => o.k === "goal");
  t.textContent =
    "⏱ " +
    time.toFixed(2) +
    "초" +
    (allIn
      ? " · 전원 도착!"
      : hasGoal && total
        ? " · " + hits + "/" + total
        : "");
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
  const qHead = view ? view.point(e, 38) : point(e),
    qMid = view ? view.point(e, 15) : qHead;
  let best = e.pointerType === "touch" ? 24 : 12,
    found;
  parts.forEach((o, i) => {
    if (o.k === "pin") {
      const d = Math.min(
        Math.hypot(o.x - qHead.x, o.y - qHead.y),
        Math.hypot(o.x - qMid.x, o.y - qMid.y),
      );
      if (d < best) {
        best = d;
        found = { i, f: null };
      }
      return;
    }
    if (!strip(o) || !o.n) return;
    const p = local(o, qHead);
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
    chosen = !engine && (sel === i || multi.has(i));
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
    for (const id of ["front", "angle", "orbit", "pan", "minus", "plus"])
      $(id).hidden = true;

  if (view)
    view.draw({
      parts,
      bodies,
      balls,
      engine,
      sel,
      multi,
      shapes,
      pinned,
      pivot,
      axle,
      color,
      isBall,
    });
  else {
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.clearRect(0, 0, boardW, boardH);
    c.fillStyle = "#d7d6ce";
    for (let x = 20; x < boardW; x += 20)
      for (let y = 20; y < boardH; y += 20) c.fillRect(x - 1, y - 1, 2, 2);
    parts.forEach(paint);
    if (engine)
      for (let b of balls)
        if (!b.done)
          marble(b.position.x, b.position.y, b.waiting ? "#36a7ee" : "#ff6727");
  }
  $("msg").textContent = engine
    ? (running ? "실험 중" : "멈춤") +
      " · " +
      time.toFixed(2) +
      "초 · 도착 " +
      hits +
      "/" +
      balls.length
    : tool
      ? tool === "erase"
        ? "지울 부품을 누르세요"
        : tool === "mount"
          ? "띠 위는 고정핀 · 빈 곳은 자유 핀"
          : tool === "pin"
            ? "레일 위는 고정핀 · 빈 곳은 자유 핀"
            : catalog[tool][0] + " 놓을 곳을 누르세요"
      : (parts.length ? parts.length + "개 부품 · " : "") +
        boardW / 10 +
        " × " +
        boardH / 10 +
        " cm · 눈금 2 cm" +
        measure(parts[sel]);
  updateTimer();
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
function clearSel() {
  sel = -1;
  multi.clear();
}
function panel() {
  const box = $("props");
  box.replaceChildren();
  if (multi.size > 1) {
    $("inspector").hidden = false;
    const head = document.createElement("div");
    head.className = "sel-head";
    const nameEl = document.createElement("span");
    nameEl.textContent = multi.size + "개 선택됨";
    const closeBtn = document.createElement("button");
    closeBtn.textContent = "×";
    closeBtn.title = "선택 해제";
    closeBtn.onclick = () => {
      edit();
      clearSel();
      refresh();
    };
    head.append(nameEl, closeBtn);
    box.append(head);
    const actions = document.createElement("div");
    actions.className = "sel-row";
    for (const name of ["복제", "삭제"]) {
      const b = document.createElement("button");
      b.textContent = name;
      if (name === "삭제") b.id = "del";
      b.onclick = () => {
        checkpoint();
        edit();
        const idxs = [...multi].sort((a, b) => a - b);
        if (name === "삭제") {
          for (let j = idxs.length - 1; j >= 0; j--) parts.splice(idxs[j], 1);
          clearSel();
        } else {
          if(!fitsBalls([...parts,...idxs.map(i=>parts[i])]))return;
          const added = [];
          for (const i of idxs) {
            const copy = {
              ...parts[i],
              x: clamp(parts[i].x + 20, 0, boardW),
              y: clamp(parts[i].y + 20, 0, boardH),
            };
            parts.push(copy);
            added.push(parts.length - 1);
          }
          sel = -1;
          multi = new Set(added);
        }
        refresh();
      };
      actions.append(b);
    }
    box.append(actions);
    return;
  }
  const o = parts[sel];
  $("inspector").hidden = !o;
  if (!o) return;

  const head = document.createElement("div");
  head.className = "sel-head";
  const nameEl = document.createElement("span");
  nameEl.textContent = catalog[o.k][0];
  const closeBtn = document.createElement("button");
  closeBtn.textContent = "×";
  closeBtn.title = "선택 해제";
  closeBtn.onclick = () => {
    edit();
    clearSel();
    refresh();
  };
  head.append(nameEl, closeBtn);
  box.append(head);

  if (["rail", "cart"].includes(o.k)) {
    const row = document.createElement("div");
    row.className = "sel-row";
    const lbl = document.createElement("span");
    lbl.textContent = "턱";
    row.append(lbl);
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
      row.append(b);
    }
    box.append(row);
  }

  const actions = document.createElement("div");
  actions.className = "sel-row";
  for (const name of o.l ? ["반전", "복제", "삭제"] : ["복제", "삭제"]) {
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
        if(!fitsBalls([...parts,o]))return;
        parts.push({
          ...o,
          x: clamp(o.x + 15, 0, boardW),
          y: clamp(o.y + 32, 0, boardH),
        });
        sel = parts.length - 1;
      } else o.a = -o.a;
      refresh();
    };
    actions.append(b);
  }
  box.append(actions);
}
function fitsBalls(list) {
  if(list.filter(isBall).length<=4)return true;
  alert("출발 구슬과 대기 구슬을 합쳐 4개까지 놓을 수 있어요.");
  return false;
}
function refresh() {
  const count=parts.filter(isBall).length;
  $("ballsLeft").textContent="구슬 "+count+"/4";
  $("ballsLeft").classList.toggle("full",count===4);
  panel();
  draw();
}
function point(e) {
  if (view) return view.point(e);
  const r = canvas.getBoundingClientRect();
  return {
    x: round(((e.clientX - r.left) * boardW) / r.width),
    y: round(((e.clientY - r.top) * boardH) / r.height),
  };
}
function local(o, p) {
  return vec(p.x - o.x, p.y - o.y, -o.a * rad);
}
function hit(o, p, pad = 0) {
  let q = local(o, p);
  if (isBall(o)) return Math.hypot(q.x, q.y) < 18 + pad;
  if (Math.hypot(q.x, q.y) < 10 + pad) return true;
  return shapes(o).some(([x, y, w, h, a = 0]) => {
    let d = vec(q.x - x, q.y - y, -a);
    return h
      ? Math.abs(d.x) < w / 2 + 7 + pad && Math.abs(d.y) < h / 2 + 8 + pad
      : Math.hypot(d.x, d.y) < w + 7 + pad;
  });
}
function snapPinToBall(pin, ball) {
  let rail, qb;
  for (const o of parts) {
    if (!strip(o)) continue;
    const q = local(o, ball);
    if (Math.abs(q.x) <= o.l / 2 + 6 && Math.abs(q.y + 15) < 6) {
      rail = o;
      qb = q;
      break;
    }
  }
  const distSum = 10 + pin.r + 0.4;
  if (rail) {
    const downhill = Math.sin(rail.a * rad),
      qp = local(rail, pin);
    let side =
      Math.abs(downhill) > 0.02
        ? Math.sign(downhill)
        : Math.sign(qp.x - qb.x) || 1;
    if (Math.abs(qp.x - qb.x) > 10 && Math.sign(qp.x - qb.x) !== side)
      side = Math.sign(qp.x - qb.x);
    if (rail.n === 1) {
      const dy = -Math.min(10, distSum * 0.56),
        dx = Math.sqrt(Math.max(0, distSum * distSum - dy * dy));
      return pos(rail, qb.x + side * dx, qb.y + dy);
    }
    const yPin = -6.8 + pin.r,
      dy = yPin - qb.y,
      dx = Math.sqrt(Math.max(0, distSum * distSum - dy * dy));
    return pos(rail, qb.x + side * dx, yPin);
  }
  const side = Math.sign(pin.x - ball.x) || 1;
  return { x: ball.x + side * distSum, y: ball.y };
}
function snap(t) {
  if (!t || !$("snap").checked) return;
  if (t.k === "pin") {
    let bestBall = 18,
      nearBall;
    for (const o of parts) {
      if (!isBall(o)) continue;
      const d = Math.hypot(o.x - t.x, o.y - t.y);
      if (d < bestBall) {
        bestBall = d;
        nearBall = o;
      }
    }
    if (nearBall) {
      const dest = snapPinToBall(t, nearBall);
      t.x = clamp(dest.x, 0, boardW);
      t.y = clamp(dest.y, 0, boardH);
      return;
    }
  }
  let best = t.k === "pin" ? 13 : 11,
    target;
  for (const o of parts) {
    if (t === o || !strip(o)) continue;
    const q = local(o, t);
    if (isBall(t) && Math.abs(q.x) <= o.l / 2 && Math.abs(q.y + 15) < best) {
      best = Math.abs(q.y + 15);
      target = pos(o, q.x, -15);
    }
    if (t.k === "pin" && Math.abs(q.x) <= o.l / 2 + 4) {
      const dyTop = -6.8 + t.r,
        dyBot = 5 + t.r + 0.5;
      if (o.n === 2 && Math.abs(q.y - dyTop) < best) {
        best = Math.abs(q.y - dyTop);
        target = pos(o, q.x, dyTop);
      }
      if (Math.abs(q.y - dyBot) < best) {
        best = Math.abs(q.y - dyBot);
        target = pos(o, q.x, dyBot);
      }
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
function midPoint(e) {
  return view ? view.point(e, 15) : point(e);
}
function boardPoint(e) {
  return view ? view.point(e, 0) : point(e);
}
// Match only direct hits on rails that still need pins (< 2), and skip when aiming at a ball so stopper pins snap cleanly.
function railTarget(e, moving = false) {
  const mp = midPoint(e);
  if (parts.some((o) => isBall(o) && Math.hypot(o.x - mp.x, o.y - mp.y) < 12))
    return;
  const probe = moving ? mp : point(e),
    band = moving ? 4.5 : 5.5;
  for (let i = parts.length - 1; i >= 0; i--) {
    const o = parts[i];
    if (!strip(o) || o.n >= 2) continue;
    const q = local(o, probe);
    if (Math.abs(q.x) <= o.l / 2 + 1 && Math.abs(q.y) <= band) {
      return {
        i,
        o,
        pin: clamp(round((q.x / o.l + 0.5) * 100), 2, 98),
      };
    }
  }
}
function placePin(e, repeat = false, moving = false) {
  const target = railTarget(e, moving);
  if (target) {
    const { o, pin } = target;
    if (o.n === 1 && Math.abs(pin - o.p) < 3) {
      $("msg").textContent = "첫 핀에서 조금 떨어진 곳을 눌러 주세요";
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
  const p = midPoint(e);
  if (p.x < 0 || p.y < 0 || p.x > boardW || p.y > boardH) return;
  checkpoint();
  const pin = unit("pin", p.x, p.y);
  parts.push(pin);
  snap(pin);
  if (!repeat) {
    edit();
    sel = parts.length - 1;
  }
  refresh();
  view?.insert(pin, 50);
}
function add(k, p) {
  if(!fitsBalls([...parts,{k}]))return;
  p.x = round(p.x);
  p.y = round(p.y);
  checkpoint();
  edit();
  parts.push(unit(k, p.x, p.y));
  multi.clear();
  sel = parts.length - 1;
  snap(parts[sel]);
  refresh();
}
const drawable = (k) =>
  ["rail", "wall", "stick", "ruler", "straw", "tube", "bumps", "slow", "bounce"].includes(k);
function uprightAngle(dx, dy) {
  let a = Math.atan2(dy, dx) / rad;
  if (a > 90) a -= 180;
  else if (a <= -90) a += 180;
  return a <= -89.99 ? 90 : a;
}
const basicTools = ["rail", "pin", "cart", "wall", "start", "waiting", "goal"];
function setBoardSize(w, h) {
  edit();
  boardW = w;
  boardH = h;
  for (const o of parts) {
    o.x = clamp(o.x, 0, boardW);
    o.y = clamp(o.y, 0, boardH);
  }
  if (!view) {
    canvas.width = boardW * 2;
    canvas.height = boardH * 2;
  } else view.setSize?.(boardW, boardH);
  const selEl = $("boardSize");
  if (selEl) selEl.value = w + "x" + h;
  draw();
}
if ($("boardSize")) {
  $("boardSize").onchange = (e) => {
    const [w, h] = e.target.value.split("x").map(Number);
    if (w && h) setBoardSize(w, h);
  };
}
$("erase").onclick = () => {
  const on = tool !== "erase";
  edit();
  clearSel();
  if (on) tool = "erase";
  $("orbit").classList.remove("active");
  $("pan")?.classList.remove("active");
  refresh();
};
$("more").onclick = (e) => {
  if (e.target.tagName === "BUTTON") $("more").open = false;
};
if ($("clearLog")) {
  $("clearLog").onclick = () => {
    records = [];
    renderRecords();
  };
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    edit();
    clearSel();
    refresh();
  }
  if (e.key === "Delete" && (sel >= 0 || multi.size > 1)) $("del")?.click();
});
for (let k of basicTools) {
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
    $("pan")?.classList.remove("active");
    b.setPointerCapture(e.pointerId);
  };
  b.onpointerup = (e) => {
    const p = k === "pin" ? midPoint(e) : point(e),
      rect = canvas.getBoundingClientRect();
    if (
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom &&
      (k === "pin" || (p.x >= 0 && p.y >= 0 && p.x <= boardW && p.y <= boardH))
    )
      k === "pin" ? placePin(e) : add(k, p);
    else {
      if (tool === k) {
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
function partScreenPoints(o) {
  const toScreen = (x, y) => {
    if (view?.screen) return view.screen(x, y, 15);
    const r = canvas.getBoundingClientRect();
    return {
      x: r.left + (x / boardW) * r.width,
      y: r.top + (y / boardH) * r.height,
    };
  };
  if (!o.l) return [toScreen(o.x, o.y)];
  const pts = [];
  for (const t of [-0.5, -0.25, 0, 0.25, 0.5]) {
    const p = pos(o, t * o.l, 0);
    pts.push(toScreen(p.x, p.y));
  }
  return pts;
}
function finishMarquee() {
  const m = marquee;
  marquee = null;
  const boxEl = $("marquee");
  if (boxEl) boxEl.hidden = true;
  if (!m) return;
  if (m.active) {
    const x1 = Math.min(m.x0, m.x1),
      x2 = Math.max(m.x0, m.x1),
      y1 = Math.min(m.y0, m.y1),
      y2 = Math.max(m.y0, m.y1);
    const found = [];
    parts.forEach((o, i) => {
      if (
        partScreenPoints(o).some(
          (pt) => pt.x >= x1 && pt.x <= x2 && pt.y >= y1 && pt.y <= y2,
        )
      )
        found.push(i);
    });
    if (found.length === 1) {
      sel = found[0];
      multi.clear();
    } else if (found.length > 1) {
      sel = -1;
      multi = new Set(found);
    } else clearSel();
  }
  refresh();
}
canvas.addEventListener("pinchstart", () => {
  drag = null;
  if (marquee) finishMarquee();
});
canvas.onpointerdown = (e) => {
  if (drag || marquee) return;
  const touch = e.pointerType === "touch",
    pad = touch ? 10 : 0;
  const picked = !engine && pinAt(e);
  if (tool === "erase") {
    clearSel();
    if (picked) return removePin(picked.i, picked.f);
    const i = parts.findLastIndex((o) => hit(o, point(e), pad));
    if (i >= 0) {
      checkpoint();
      parts.splice(i, 1);
      refresh();
    }
    return;
  }

  if (tool === "pin") {
    multi.clear();
    return placePin(e, false);
  }
  if (tool === "mount") {
    multi.clear();
    return placePin(e);
  }
  if (tool) {
    const p = point(e);
    if (p.x >= 0 && p.x <= boardW && p.y >= 0 && p.y <= boardH) {
      const k = tool;
      add(k, p);
      if (drawable(k)) {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {}
        drag = {
          id: e.pointerId,
          touch,
          p,
          f: "draw",
          o: { ...parts[sel] },
          clientX: e.clientX,
          clientY: e.clientY,
        };
      }
    }
    return;
  }
  if (engine) {
    view?.startDrag?.(e, "rotate");
    return;
  }
  let p = point(e),
    o = parts[sel],
    f;
  // If multiple parts are selected and user grabs any selected part, drag the entire group together!
  if (multi.size > 1) {
    const hitIdx = picked
      ? picked.i
      : parts.findLastIndex((t) =>
          hit(t, view && (isBall(t) || t.k === "pin") ? midPoint(e) : p, pad),
        );
    if (hitIdx >= 0 && multi.has(hitIdx)) {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {}
      drag = {
        id: e.pointerId,
        touch,
        p: midPoint(e),
        f: "group",
        group: [...multi].map((i) => ({ i, x: parts[i].x, y: parts[i].y })),
        clientX: e.clientX,
        clientY: e.clientY,
      };
      panel();
      draw();
      return;
    }
  }
  if (picked) {
    multi.clear();
    sel = picked.i;
    o = parts[sel];
    f = picked.f;
  } else if (o) {
    let q = local(o, p);
    f = handles(o)
      .sort((a, b) => Math.abs(q.x - a[1]) - Math.abs(q.x - b[1]))
      .find(([, x]) => Math.hypot(q.x - x, q.y) < (touch ? 26 : 13))?.[0];
  }
  if (!f && !picked) {
    multi.clear();
    sel = parts.findLastIndex((t) =>
      hit(t, view && (isBall(t) || t.k === "pin") ? midPoint(e) : p, pad),
    );
  }
  o = parts[sel];
  if (o) {
    if (o.k === "pin" || isBall(o)) p = midPoint(e);
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {}
    drag = {
      id: e.pointerId,
      touch,
      p,
      f,
      o: { ...o },
      picked,
      clientX: e.clientX,
      clientY: e.clientY,
    };
  } else {
    clearSel();
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {}
    marquee = {
      id: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      x1: e.clientX,
      y1: e.clientY,
      active: false,
    };
  }
  panel();
  draw();
};
canvas.onpointermove = (e) => {
  if (marquee && marquee.id === e.pointerId) {
    marquee.x1 = e.clientX;
    marquee.y1 = e.clientY;
    if (
      !marquee.active &&
      Math.hypot(marquee.x1 - marquee.x0, marquee.y1 - marquee.y0) >= 6
    )
      marquee.active = true;
    if (marquee.active) {
      const boxEl = $("marquee"),
        sr = canvas.parentElement.getBoundingClientRect();
      if (boxEl) {
        boxEl.hidden = false;
        boxEl.style.left = Math.min(marquee.x0, marquee.x1) - sr.left + "px";
        boxEl.style.top = Math.min(marquee.y0, marquee.y1) - sr.top + "px";
        boxEl.style.width = Math.abs(marquee.x1 - marquee.x0) + "px";
        boxEl.style.height = Math.abs(marquee.y1 - marquee.y0) + "px";
      }
    }
    return;
  }
  if (!drag || drag.id !== e.pointerId) return;
  if (
    !drag.changed &&
    Math.hypot(e.clientX - drag.clientX, e.clientY - drag.clientY) <
      (drag.f === "draw" ? 12 : drag.touch ? 8 : 4)
  )
    return;
  if (!drag.changed) {
    if (drag.f !== "draw") checkpoint();
    drag.changed = true;
  }
  if (drag.f === "group") {
    const p = midPoint(e);
    let minDx = -Infinity,
      maxDx = Infinity,
      minDy = -Infinity,
      maxDy = Infinity;
    for (const item of drag.group) {
      minDx = Math.max(minDx, -item.x);
      maxDx = Math.min(maxDx, boardW - item.x);
      minDy = Math.max(minDy, -item.y);
      maxDy = Math.min(maxDy, boardH - item.y);
    }
    const dx = clamp(p.x - drag.p.x, minDx, maxDx),
      dy = clamp(p.y - drag.p.y, minDy, maxDy);
    for (const item of drag.group) {
      parts[item.i].x = item.x + dx;
      parts[item.i].y = item.y + dy;
    }
    draw();
    return;
  }
  let { o, f } = drag,
    t = parts[sel],
    p = t && (t.k === "pin" || isBall(t)) ? midPoint(e) : point(e);
  if (f === "draw") {
    const a = drag.p;
    let dx = p.x - a.x,
      dy = p.y - a.y,
      dist = Math.hypot(dx, dy);
    if (dist < 1e-3) return;
    const l = clamp(dist, 35, Math.max(660, boardW)),
      scale = l / dist,
      bx = clamp(a.x + dx * scale, 0, boardW),
      by = clamp(a.y + dy * scale, 0, boardH);
    Object.assign(t, {
      x: (a.x + bx) / 2,
      y: (a.y + by) / 2,
      l: Math.hypot(bx - a.x, by - a.y),
      a: uprightAngle(bx - a.x, by - a.y),
    });
    draw();
    return;
  }
  if (drag.picked?.f && strip(o) && Math.abs(local(o, p).y) > 19) {
    if (t.n === 2) t.p = f === "u" ? t.v : t.u;
    t.n--;
    const dest = midPoint(e);
    const pin = unit(
      "pin",
      clamp(dest.x, 0, boardW),
      clamp(dest.y, 0, boardH),
    );
    parts.push(pin);
    sel = parts.length - 1;
    drag = { ...drag, o: { ...pin }, p: dest, f: null, picked: null };
    panel();
    draw();
    return;
  }
  if (!f) {
    t.x = clamp(o.x + p.x - drag.p.x, 0, boardW);
    t.y = clamp(o.y + p.y - drag.p.y, 0, boardH);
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
    if (l < (o.k === "funnel" ? 70 : 35) || l > Math.max(660, boardW)) return;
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
  if (marquee && marquee.id === e.pointerId) return finishMarquee();
  if (!drag || drag.id !== e.pointerId) return;
  if (drag.changed && parts[sel]?.k === "pin") placePin(e, false, true);
  if (drag.picked?.f && !drag.changed) removePin(drag.picked.i, drag.picked.f);
};
canvas.onpointercancel = () => {
  if (marquee) {
    marquee.active = false;
    finishMarquee();
  }
  drag = null;
  refresh();
};
canvas.onlostpointercapture = () => {
  if (marquee) finishMarquee();
  if (drag?.changed && !drag.f) snap(parts[sel]);
  drag = null;
  refresh();
};
$("run").onclick = () => {
  if (engine && (balls.every((b) => b.done) || time > 180)) edit();
  if (!engine) {
    if (!parts.some((o) => isBall(o))) {
      $("msg").textContent = "구슬을 먼저 놓으세요";
      return;
    }
    edit();
    clearSel();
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
    clearSel();
    refresh();
  }
};
function loadParts(arr) {
  if(!fitsBalls(arr))return;
  checkpoint();
  edit();
  parts = arr;
  let needW = boardW,
    needH = boardH;
  for (const o of parts) {
    if (o.x > needW) needW = o.x;
    if (o.y > needH) needH = o.y;
  }
  if (needW > boardW || needH > boardH) {
    const presets = [
      [800, 700],
      [1000, 800],
      [1200, 900],
      [1600, 1100],
    ];
    const fit = presets.find(([w, h]) => w >= needW && h >= needH) || [
      1600, 1100,
    ];
    setBoardSize(fit[0], fit[1]);
  }
  clearSel();
  refresh();
}
function makeShowcase4() {
  const fixedRail = (x, y, l, a) => ({ ...unit("rail", x, y, l, a), n: 2 });
  const guardWall = (x, y, l) => ({ ...unit("wall", x, y, l, 90), n: 2 });
  const stopPinFor = (rail, lx, bump = 1.2) => {
    const p = unit("pin", 0, 0),
      yPin = -5 - bump + p.r,
      dSum = 10 + p.r + 0.4,
      dx = Math.sqrt(Math.max(0, dSum * dSum - (yPin - -15) ** 2)),
      side = Math.sign(Math.sin(rail.a * rad)) || 1;
    return Object.assign(p, pos(rail, lx + side * dx, yPin));
  };
  const arr = [];
  function zigzag(xL, xR, y0, dy, count, startDir, ang = 4.0, firstAngle = ang, lastAngle = ang) {
    const rails = [],
      span = xR - xL,
      len = span - 42;
    for (let i = 0; i < count; i++) {
      const dir = i % 2 === 0 ? startDir : -startDir,
        a = (i === 0 ? firstAngle : i === count - 1 ? lastAngle : ang) * dir,
        cx = dir > 0 ? xL + len / 2 : xR - len / 2,
        r = fixedRail(cx, y0 + i * dy, len, a);
      rails.push(r);
      arr.push(r);
      if (i < count - 1) {
        const wx = dir > 0 ? xR + 4 : xL - 4;
        arr.push(guardWall(wx, y0 + i * dy + dy * 0.48, dy * 0.85));
      }
    }
    return rails;
  }

  // 1구역 (좌측 9단 지그재그) — 구슬 A(주황) -> ① 세로지레 작동 -> 좌측 수집 레일
  const z1 = zigzag(112, 420, 128, 86, 9, -1, 4.0, 4.0, 15.0);
  z1[8].l = 328;
  z1[8].x = 252;
  z1[8].y = 838;
  arr.push(Object.assign(unit("start", 0, 0), pos(z1[0], 115, -15)));

  // 장치 ① 세로지레 (좌측 끝에서 아래 충격을 최상단으로 전달)
  const v1 = { ...unit("rail", 78, 460, 840, 90), n: 1, p: 28 };
  arr.push(v1);

  // 상단 연결 다리 + 구슬 B1(파랑)
  const bridge = fixedRail(272, 70, 372, 3.8),
    b2 = Object.assign(unit("waiting", 0, 0), pos(bridge, -178, -15));
  arr.push(bridge, b2, stopPinFor(bridge, -178, 1.0));

  // 좌측 수집 레일 -> 중앙 도착통
  arr.push(guardWall(18, 935, 86), fixedRail(388, 982, 725, 4.5));

  // 2구역 (우상단 4단 장거리 지그재그) — 구슬 B1 -> ② 밀고 빠지기 카트
  zigzag(455, 1560, 124, 96, 4, 1, 3.0, 3.0, 3.0);
  arr.push(guardWall(446, 452, 95));

  // 장치 ② 밀고 빠지기 (구슬 B1은 틈으로 빠져 전용 낙하통로로, 카트가 구슬 B2 출발)
  const cBase = { x: 675, y: 502, a: 10 },
    r2Feed = { ...fixedRail(0, 0, 225, 10), ...pos(cBase, -132.5, 0) },
    r3In = { ...fixedRail(0, 0, 225, 10), ...pos(cBase, 132.5, 0) },
    cart = { ...unit("cart", 0, 0, 96, 10), tab: -18, ...pos(cBase, 10, -10) },
    b3 = { ...unit("waiting", 0, 0), ...pos(cBase, 76, -15) },
    pB3 = { ...unit("pin", 0, 0), r: 3, ...pos(cBase, 82, -4) };
  arr.push(r2Feed, r3In, cart, b3, pB3);

  // 구슬 B1 전용 복귀 수로 -> 좌측 수집 레일
  arr.push(
    fixedRail(585, 574, 250, -7.5),
    guardWall(428, 755, 360),
    guardWall(464, 770, 330),
  );

  // 3구역 (우중단 3단 지그재그) — 구슬 B2 -> ③ 가로지레
  const z3_0 = fixedRail(1218, 568, 610, 3.2),
    z3_1 = fixedRail(1035, 656, 1040, -3.2),
    z3_2 = fixedRail(968, 750, 980, 3.4);
  arr.push(
    z3_0,
    guardWall(1564, 610, 88),
    z3_1,
    guardWall(474, 706, 88),
    z3_2,
    guardWall(1528, 762, 54),
  );

  // 장치 ③ 가로지레 (구슬 B2가 오른쪽을 눌러 빠지고, 왼쪽 끝이 구슬 B3을 올려 출발)
  const h1 = { ...unit("rail", 1412, 822, 250, -9), n: 1, p: 51 },
    h1RestPin = Object.assign(unit("pin", 0, 0), pos(h1, -95, 7.6)),
    h1StopPin = Object.assign(unit("pin", 0, 0), pos(h1, 95, 42));
  arr.push(h1, h1RestPin, h1StopPin);

  // 우측 낙하 가이드 + 우측 수집 레일 -> 중앙 도착통
  arr.push(guardWall(1564, 885, 190), fixedRail(1212, 982, 725, -4.5));

  // 4구역 (하단 중앙 2단 지그재그) — 구슬 B3 -> 우측 수집 레일 -> 중앙 도착통
  const z4_0 = fixedRail(908, 842, 774, -3.6),
    b4 = Object.assign(unit("waiting", 0, 0), pos(z4_0, 377, -15)),
    pB4 = stopPinFor(z4_0, 377, 0.9),
    z4_1 = fixedRail(812, 922, 668, 3.4);
  arr.push(z4_0, b4, pB4, guardWall(474, 882, 84), z4_1);

  arr.push(unit("goal", 800, 1055, 150, 0));
  return arr;
}
function openShowcase() {
  setBoardSize(1600, 1100);
  loadParts(makeShowcase4());
  $("front")?.click();
  $("msg").textContent =
    "예시 작품 불러옴 (4구 무충돌 · 세로지레·밀빠·가로지레 · 약 75초) — ▶ 굴리기를 눌러 보세요!";
}
if ($("showcaseBtn")) $("showcaseBtn").onclick = openShowcase;
if ($("showcaseMenu")) $("showcaseMenu").onclick = openShowcase;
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
    while (debt >= 1000 / 240 && !balls.every((b) => b.done)) {
      tick();
      debt -= 1000 / 240;
    }
    if (balls.every((b) => b.done) || time > 180) {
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
