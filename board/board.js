const $ = (id) => document.getElementById(id),
  canvas = $("board"),
  c = canvas.getContext("2d");
const { Engine, Bodies, Body, Composite, Constraint, Events } = Matter;
const rad = Math.PI / 180,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  round = Math.round;
// name, default length in mm, initial angle, icon path, usage
const catalog = {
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
    "출발",
    0,
    0,
    "M26 4v25m-8-8 8 8 8-8",
    "이곳에서 구슬 한 개를 놓아요. 여러 개를 놓으면 동시에 출발해요.",
  ],
  goal: [
    "도착통",
    100,
    0,
    "M9 8v20h34V8",
    "구슬이 통 안에 들어오면 도착으로 기록해요.",
  ],
  rail: [
    "직선 레일",
    200,
    9,
    "M5 12l42 12",
    "두 고정핀으로 받친 우드락 레일입니다.",
  ],
  wall: [
    "가림벽",
    90,
    90,
    "M26 4v28",
    "구슬이 옆으로 튀거나 레일 끝을 넘는 것을 막아요.",
  ],
  pin: [
    "압정",
    0,
    0,
    "M26 16v13M20 11a6 6 0 1 0 12 0a6 6 0 1 0-12 0",
    "구슬이 부딪히면 방향이 바뀌어요.",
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
  lever: [
    "시소 지레",
    170,
    0,
    "M5 14h42M26 16l-7 12h14z",
    "하중이 걸리는 쪽이 내려가요. 축을 옮겨 양쪽 팔의 길이를 바꿔 보세요.",
  ],
  vertical: [
    "세로 지레",
    136,
    90,
    "M26 4v28M8 9h11m14 18h11",
    "위쪽을 옆으로 밀면 아래쪽이 반대로 움직여요. 축보다 아래가 길면 중력으로 복귀해요.",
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
  relay: [
    "밀고 빠지기",
    110,
    0,
    "M4 26h43M34 10a6 6 0 1 0 .1 0M5 13h12",
    "수평 선반 끝의 대기 구슬을 뒤에서 밀어요. 들어온 구슬이 너무 빠르면 둘 다 떨어져요.",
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
const pivot = (k) =>
  ["lever", "vertical", "gate", "rotor", "elbow"].includes(k);
function unit(k, x, y, l = catalog[k][1], a = catalog[k][2]) {
  return {
    k,
    x,
    y,
    l,
    a,
    p: k === "gate" ? 6 : k === "vertical" ? 38 : 50,
    u: 12,
    v: 88,
    limit: k === "gate" ? 80 : 36,
    r: k === "bumper" ? 16 : k === "bell" ? 13 : 5,
  };
}
function example(name) {
  if (name === "festival")
    return [
      unit("start", 160, 90),
      unit("ruler", 234, 238 - 116 * Math.sin(9 * rad), 232, 9),
      unit("relay", 405, 238),
      unit("stick", 534, 389, 230, 13),
      unit("straw", 785, 394, 350, 90),
      unit("goal", 685, 605, 210),
      unit("straw", 120, 430, 400, 90),
      unit("straw", 340, 430, 400, 90),
      unit("straw", 230, 630, 220),
      unit("straw", 230, 430, 220),
      unit("cup", 220, 550),
    ];
  if (name === "empty") return [];
  if (name === "relay")
    return [
      unit("start", 140, 90),
      unit("rail", 234, 238 - 116 * Math.sin(8 * rad), 232, 8),
      unit("relay", 405, 238),
      unit("rail", 534, 389, 230, 13),
      unit("wall", 785, 394, 350),
      unit("goal", 685, 605, 210),
    ];
  if (name === "lever")
    return [
      unit("start", 164, 70),
      unit("rail", 235, 150, 234, 14),
      unit("vertical", 375, 220, 150),
      unit("lever", 341, 380, 232),
      unit("funnel", 360, 534, 430),
      unit("goal", 360, 657, 180),
    ];
  let arr = [];
  for (let j = 0; j < 2; j++) {
    let x = 200 + 400 * j;
    arr.push(
      unit("start", x - 125, 42),
      unit("wall", x - 175, 307, 558),
      unit("wall", x + 175, 307, 558),
    );
    for (let i = 0; i < 6; i++)
      arr.push(
        unit("rail", x + (i % 2 ? 25 : -25), 108 + i * 89, 292, i % 2 ? -8 : 8),
      );
    arr.push(unit("goal", x - 115, 651, 150));
  }
  return arr;
}
let parts = example("zig"),
  sel = 3,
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
const key = "foam-lab-v1";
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
        o.r > 0 &&
        o.l >= 0 &&
        (!catalog[o.k][1] || o.l >= 30),
    )
  );
}
try {
  let data = JSON.parse(localStorage.getItem(key));
  if (valid(data)) {
    parts = data;
    sel = parts.length - 1;
  }
} catch {}
function checkpoint() {
  history.push(JSON.stringify(parts));
  if (history.length > 60) history.shift();
}
function persist() {
  try {
    localStorage.setItem(key, JSON.stringify(parts));
  } catch {}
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
  if (k === "start") return [];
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
function launch() {
  engine = Engine.create({ positionIterations: 10, constraintIterations: 6 });
  engine.gravity.scale = 0.007;
  balls = [];
  hits = 0;
  time = 0;
  function ball(p, waiting) {
    const b = Bodies.polygon(p.x, p.y, 40, 10, {
      restitution: waiting ? 0.92 : 0.2,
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
      dynamic = pivot(k) || k === "domino";
    if (k === "start") {
      ball(o, false);
      return;
    }
    if (k === "relay") ball(pos(o, o.l / 2 - 8, -15), true);
    const opts = {
      isStatic: !dynamic,
      friction: k === "slow" ? 0.95 : 0.22,
      restitution: ["bounce", "bumper"].includes(k)
        ? 0.92
        : k === "relay"
          ? 0.78
          : 0.08,
      density: 0.001,
      frictionAir: 0.025,
    };
    const pieces = shapes(o).map(([x, y, w, h, a = 0]) =>
      h
        ? Bodies.rectangle(x, y, w, h, { ...opts, angle: a })
        : Bodies.circle(x, y, w, opts),
    );
    const b =
      pieces.length === 1 ? pieces[0] : Body.create({ ...opts, parts: pieces });
    const offset = { ...b.position },
      anchor = pos(o, axle(o)),
      center = pos(o, offset.x, offset.y);
    Body.setAngle(b, o.a * rad);
    Body.setPosition(b, center);
    Object.assign(b, { offset, anchor, o });
    Composite.add(engine.world, b);
    if (pivot(k))
      Composite.add(
        engine.world,
        Constraint.create({
          pointA: anchor,
          bodyB: b,
          pointB: vec(axle(o) - offset.x, -offset.y, b.angle),
          length: 0,
          stiffness: 1,
        }),
      );
    return b;
  });
  function contacts(e) {
    for (const { bodyA, bodyB } of e.pairs) {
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
function tick() {
  Engine.update(engine, 1000 / 240);
  time += 1 / 240;
  for (const b of bodies) {
    if (!b || b.isStatic || b.o.k === "domino") continue;
    const o = b.o;
    if (o.k !== "rotor") {
      const angle =
        o.a * rad + clamp(b.angle - o.a * rad, -o.limit * rad, o.limit * rad);
      if (angle !== b.angle) {
        Body.setAngle(b, angle);
        Body.setAngularVelocity(b, 0);
      }
    }
    const v = vec(axle(o) - b.offset.x, -b.offset.y, b.angle);
    Body.setPosition(b, { x: b.anchor.x - v.x, y: b.anchor.y - v.y });
  }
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
  rail: "#fff",
  wall: "#fff",
  start: "#ef6436",
  goal: "#079c86",
  relay: "#7b66bd",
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
const pinned = (o) =>
  [
    "rail",
    "wall",
    "stick",
    "ruler",
    "slow",
    "bounce",
    "bumps",
    "relay",
  ].includes(o.k);
function handles(o) {
  let a = [];
  if (pinned(o))
    for (let f of ["u", "v"]) a.push([f, (o[f] / 100 - 0.5) * o.l]);
  if (pivot(o.k) && !["rotor", "elbow"].includes(o.k)) a.push(["p", axle(o)]);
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
  if (k === "start") {
    c.fillStyle = "#b54822";
    c.font = "bold 13px sans-serif";
    c.fillText("출발", -12, -16);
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
  if (k === "relay" && !engine) marble(l / 2 - 8, -15, "#36a7ee");
  if (k === "straw") for (let x of [-l / 2, l / 2]) disk(x, 0, 7, "#ffb62f");
  if (pinned(o))
    for (let f of ["u", "v"])
      marble((o[f] / 100 - 0.5) * l, 0, "#ef5143", chosen ? 7 : 4);
  if (pivot(k)) marble(axle(o), 0, "#ffbd38", 8);
  if (chosen) {
    c.lineWidth = 2;
    if (l && k !== "elbow")
      for (let x of [-l / 2, l / 2]) disk(x, 0, 7, "#fff", "#00856c");
    else disk(0, 0, 17, "transparent", "#00856c");
  }
  c.restore();
}
function draw() {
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
  $("msg").textContent = engine
    ? (running ? "실험 중" : "멈춤") +
      " · " +
      time.toFixed(1) +
      "초 · 도착 " +
      hits +
      "개"
    : tool
      ? catalog[tool][0] + " 놓을 곳을 누르세요"
      : parts.length + "개 유닛 · 편집 중";
}
function edit() {
  engine = null;
  running = false;
  $("run").textContent = "▶ 굴리기";
  tool = "";
  for (let b of $("tools").children) b.classList.remove("active");
}
function panel() {
  const o = parts[sel],
    box = $("props");
  box.replaceChildren();
  const title = document.createElement("h3");
  title.textContent = o ? catalog[o.k][0] : "설계 노트";
  box.append(title);
  const p = document.createElement("p");
  p.textContent = o
    ? catalog[o.k][4]
    : "유닛을 선택하면 크기와 위치를 바꿀 수 있어요.";
  box.append(p);
  if (o) {
    function range(f, label, min, max, suffix = "", scale = 1) {
      let el = document.createElement("label"),
        val = document.createElement("output"),
        s = document.createElement("input");
      s.type = "range";
      s.min = min;
      s.max = max;
      s.value = round(o[f]);
      const update = () => (val.textContent = round(o[f]) / scale + suffix);
      update();
      s.onpointerdown = checkpoint;
      s.onkeydown = checkpoint;
      s.oninput = () => {
        edit();
        o[f] = +s.value;
        update();
        persist();
        draw();
      };
      el.append(label, val, s);
      box.append(el);
    }
    if (o.l) {
      range("l", "길이", o.k === "funnel" ? 70 : 35, 660, " cm", 10);
      range("a", "회전각", -180, 180, "°");
      if (pinned(o)) {
        range("u", "고정핀 A", 2, 49, "%");
        range("v", "고정핀 B", 51, 98, "%");
      }
      if (pivot(o.k) && !["elbow", "rotor"].includes(o.k))
        range("p", "회전축", 2, 98, "%");
      if (pivot(o.k) && o.k !== "rotor")
        range("limit", "회전 한도", 5, 180, "°");
    } else if (o.k !== "start") range("r", "반지름", 3, 30, " cm", 10);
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
      parts.filter((o) => pivot(o.k)).length +
      "개",
  );
  box.append(details);
}
function refresh() {
  persist();
  panel();
  draw();
}
function point(e) {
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
  if (o.k === "start") return Math.hypot(q.x, q.y) < 18;
  if (Math.hypot(q.x, q.y) < 12) return true;
  return shapes(o).some(([x, y, w, h, a = 0]) => {
    let d = vec(q.x - x, q.y - y, -a);
    return h
      ? Math.abs(d.x) < w / 2 + 7 && Math.abs(d.y) < h / 2 + 8
      : Math.hypot(d.x, d.y) < w + 7;
  });
}
function add(k, p) {
  checkpoint();
  edit();
  parts.push(unit(k, p.x, p.y));
  sel = parts.length - 1;
  refresh();
}
for (let k of [
  "start",
  "goal",
  "rail",
  "wall",
  "pin",
  "bounce",
  "lever",
  "vertical",
  "elbow",
  "gate",
  "relay",
  "rotor",
  "funnel",
  "bell",
  "slow",
  "bumper",
  "bumps",
  "straw",
  "stick",
  "cup",
  "tube",
  "ruler",
  "domino",
]) {
  let b = document.createElement("button"),
    [name, , , path] = catalog[k];
  b.innerHTML =
    '<svg viewBox="0 0 52 36"><path d="' +
    path +
    '" stroke="' +
    (color(k) === "#fff" ? "#738797" : color(k)) +
    '" stroke-width="5" stroke-linecap="round" fill="none"/></svg>' +
    name;
  b.style.touchAction = "pan-x";
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
  };
  b.onpointerup = (e) => {
    const p = point(e);
    if (p.x >= 0 && p.y >= 0 && p.x <= 800 && p.y <= 700) add(k, p);
    else {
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
canvas.onpointerdown = (e) => {
  if (tool) return add(tool, point(e));
  if (engine) return;
  let p = point(e),
    o = parts[sel],
    f;
  if (o) {
    let q = local(o, p);
    f = handles(o)
      .sort((a, b) => Math.abs(q.x - a[1]) - Math.abs(q.x - b[1]))
      .find(([, x]) => Math.hypot(q.x - x, q.y) < 13)?.[0];
  }
  if (!f) sel = parts.findLastIndex((t) => hit(t, p));
  o = parts[sel];
  if (o) {
    canvas.setPointerCapture(e.pointerId);
    drag = { p, f, o: { ...o } };
  }
  panel();
  draw();
};
canvas.onpointermove = (e) => {
  if (!drag) return;
  if (!drag.changed) {
    checkpoint();
    drag.changed = true;
  }
  let { o, f } = drag,
    t = parts[sel],
    p = point(e);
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
      f === "v" ? 51 : 2,
      f === "u" ? 49 : 98,
    );
  draw();
};
canvas.onlostpointercapture = () => {
  drag = null;
  refresh();
};
$("run").onclick = () => {
  if (engine && (balls.every((b) => b.done) || time > 60)) edit();
  if (!engine) {
    if (!parts.some((o) => o.k === "start")) {
      $("msg").textContent = "출발 유닛을 먼저 놓으세요";
      return;
    }
    edit();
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
$("preset").onchange = (e) => {
  if (e.target.value) loadParts(example(e.target.value));
  e.target.value = "";
};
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
