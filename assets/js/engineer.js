// The engineer: a small jointed figure drawn as SVG.
// Units: the ground is y = 0, up is negative, and he is about 200 units tall.

const NS = "http://www.w3.org/2000/svg";
const el = (name, attrs = {}, parent) => {
  const e = document.createElementNS(NS, name);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.append(e);
  return e;
};
export const calm = matchMedia("(prefers-reduced-motion: reduce)");
export const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const mix = (a, b, t) => a + (b - a) * t;

// Runs fn(progress 0..1) for ms milliseconds. Returns a promise; stop() ends it early.
export function play(ms, fn) {
  let id, done;
  const p = new Promise((r) => (done = r));
  if (calm.matches) {
    fn(1);
    done();
  } else {
    const t0 = performance.now();
    const tick = (now) => {
      const t = Math.min(1, Math.max(0, (now - t0) / ms));
      fn(t);
      if (t < 1) id = requestAnimationFrame(tick);
      else done();
    };
    id = requestAnimationFrame(tick);
  }
  p.stop = () => cancelAnimationFrame(id);
  return p;
}

// Where the elbow or knee goes, given both ends and the two lengths.
function joint(ax, ay, bx, by, l1, l2, side) {
  const dx = bx - ax, dy = by - ay;
  const d = Math.min(Math.hypot(dx, dy) || 0.01, l1 + l2 - 0.01);
  const k = Math.hypot(dx, dy) || 0.01;
  const ux = dx / k, uy = dy / k;
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const off = Math.sqrt(Math.max(0, l1 * l1 - along * along)) * side;
  return [ax + ux * along - uy * off, ay + uy * along + ux * off, ax + ux * d, ay + uy * d];
}

const ITEMS = {
  laptop: (g) => {
    el("path", { d: "M-31 4 L31 4 L36 13 L-36 13 Z", fill: "var(--soft)" }, g);
    el("rect", { x: -29, y: -34, width: 58, height: 39, rx: 4, fill: "var(--ink)" }, g);
    el("circle", { cx: 0, cy: -15, r: 6, fill: "var(--lily)" }, g);
  },
  data: (g) => {
    for (const y of [4, -11, -26]) {
      el("path", { d: `M-24 ${y - 9} v9 a24 8 0 0 0 48 0 v-9 z`, fill: "var(--ink)" }, g);
      el("ellipse", { cx: 0, cy: y - 9, rx: 24, ry: 8, fill: "var(--lily)", stroke: "var(--ink)", "stroke-width": 3 }, g);
    }
  },
  network: (g) => {
    el("rect", { x: -35, y: -42, width: 70, height: 56, rx: 4, fill: "var(--leaf)", stroke: "var(--ink)", "stroke-width": 3 }, g);
    const layers = [[-22, [-28, -14, 0]], [0, [-21, -7]], [22, [-14]]];
    for (let i = 0; i < 2; i++)
      for (const a of layers[i][1]) for (const b of layers[i + 1][1])
        el("path", { d: `M${layers[i][0]} ${a} L${layers[i + 1][0]} ${b}`, stroke: "var(--ink)", "stroke-width": 1.6 }, g);
    layers.forEach(([x, ys], i) => ys.forEach((y) => el("circle", { cx: x, cy: y, r: 5, fill: i === 2 ? "var(--lily)" : "var(--ink)" }, g)));
  },
  chat: (g) => {
    el("path", { d: "M-30 -42 h60 a6 6 0 0 1 6 6 v32 a6 6 0 0 1 -6 6 h-34 l-14 13 v-13 h-12 a6 6 0 0 1 -6 -6 v-32 a6 6 0 0 1 6 -6 z", fill: "var(--lily)" }, g);
    for (const x of [-15, 0, 15]) el("circle", { cx: x, cy: -20, r: 4.6, fill: "var(--on)" }, g);
  },
  ruler: (g) => {
    el("rect", { x: -40, y: -18, width: 80, height: 24, rx: 2, fill: "var(--lily)" }, g);
    for (let i = 0; i < 9; i++) el("path", { d: `M${-32 + i * 8} -18 v${i % 4 ? 8 : 14}`, stroke: "var(--on)", "stroke-width": 2 }, g);
  },
  wrench: (g) => {
    el("path", { d: "M-34 4 L10 -18", stroke: "var(--ink)", "stroke-width": 11, "stroke-linecap": "round" }, g);
    el("path", { d: "M8 -30 a14 14 0 1 0 22 14 l-12 3 l-8 -7 z", fill: "var(--ink)", stroke: "var(--ink)", "stroke-width": 3, "stroke-linejoin": "round" }, g);
    el("circle", { cx: -31, cy: 2, r: 3.4, fill: "var(--lily)" }, g);
  },
  clipboard: (g) => {
    el("rect", { x: -25, y: -44, width: 50, height: 58, rx: 3, fill: "var(--ink)" }, g);
    el("rect", { x: -20, y: -36, width: 40, height: 46, fill: "var(--bg)" }, g);
    el("rect", { x: -10, y: -48, width: 20, height: 9, rx: 2, fill: "var(--lily)" }, g);
    for (const y of [-27, -15, -3]) {
      el("path", { d: `M-15 ${y} l3 3 l6 -6`, fill: "none", stroke: "var(--lily)", "stroke-width": 2.6 }, g);
      el("path", { d: `M-1 ${y} h16`, stroke: "var(--soft)", "stroke-width": 3 }, g);
    }
  },
  camera: (g) => {
    el("path", { d: "M-32 -28 h15 l5 -8 h24 l5 8 h15 v36 h-64 z", fill: "var(--ink)", stroke: "var(--ink)", "stroke-width": 3, "stroke-linejoin": "round" }, g);
    el("circle", { cx: 0, cy: -10, r: 14, fill: "var(--bg)" }, g);
    el("circle", { cx: 0, cy: -10, r: 9.5, fill: "var(--lily)" }, g);
    el("circle", { cx: 3, cy: -13, r: 2.6, fill: "var(--bg)" }, g);
    el("rect", { x: 18, y: -23, width: 9, height: 5, fill: "var(--lily)" }, g);
  },
  server: (g) => {
    for (const y of [-40, -22, -4]) {
      el("rect", { x: -31, y, width: 62, height: 16, rx: 3, fill: "var(--ink)" }, g);
      el("circle", { cx: -22, cy: y + 8, r: 3, fill: "var(--lily)" }, g);
      el("path", { d: `M-10 ${y + 8} h32`, stroke: "var(--soft)", "stroke-width": 3 }, g);
    }
  },
};

export class Engineer {
  constructor(svg) {
    this.svg = svg;
    const g = (this.root = el("g", {}, svg));
    const limb = (c, w) => el("path", { fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    const shoe = () => {
      const k = el("g", {}, g);
      el("path", { d: "M-8.5 0 V-7 Q-8.5 -12 -3 -12 H3.5 Q8 -9.5 13.5 -7.5 Q17 -6 17 -1.5 V0 Z", fill: "var(--shirt)" }, k);
      el("path", { d: "M-8.5 -1 H17", stroke: "var(--sole)", "stroke-width": 2 }, k);
      return k;
    };
    this.legL = limb("var(--suit2)", 16.5);
    this.legR = limb("var(--suit)", 16.5);
    this.shoeL = shoe();
    this.shoeR = shoe();

    // jacket, black shirt, badge
    const b = (this.body = el("g", {}, g));
    el("path", { d: "M-7.5 -70 H7.5 V-54 H-7.5 Z", fill: "var(--skin2)" }, b);
    el("path", { d: "M-24 -53 Q-15 -61 0 -61 Q15 -61 24 -53 L25.5 8 Q12 13.5 0 12 Q-12 13.5 -25.5 8 Z", fill: "var(--suit)" }, b);
    el("path", { d: "M-24 -53 L-25.5 8 Q-19 10.8 -13 11.7 L-17 -56.5 Z", fill: "var(--suit2)", opacity: 0.55 }, b);
    el("path", { d: "M-10 -62 L0 -55 L10 -62 L6 -20 L0 -8 L-6 -20 Z", fill: "var(--shirt)" }, b);
    el("path", { d: "M-9.5 -64 L0 -54 L-6 -48 Z M9.5 -64 L0 -54 L6 -48 Z", fill: "var(--collar)" }, b);
    el("path", { d: "M-7 -72 H7 L6 -61 L0 -54.5 L-6 -61 Z", fill: "var(--skin2)" }, b);
    el("path", { d: "M-10.5 -61.5 L-17 -47 L-12.5 -43 L-14.5 -39.5 L-1 -7 Q-7 -25 -7.5 -50 Z M10.5 -61.5 L17 -47 L12.5 -43 L14.5 -39.5 L1 -7 Q7 -25 7.5 -50 Z", fill: "var(--suit2)" }, b);
    el("path", { d: "M0 -7 V11.5", stroke: "var(--suit2)", "stroke-width": 1.8 }, b);
    el("circle", { cx: 3.2, cy: -2, r: 1.5, fill: "var(--shirt)" }, b);
    el("path", { d: "M13 -33 L20.5 -34.5 L20 -30 L13.5 -29 Z", fill: "var(--shirt)" }, b);
    el("path", { d: "M-6 -58 L0 -27 L6 -58", fill: "none", stroke: "#4C7FD0", "stroke-width": 2 }, b);
    el("rect", { x: -5.5, y: -28, width: 11, height: 14, rx: 1.8, fill: "#F4F8FC" }, b);
    el("rect", { x: -3.2, y: -25.5, width: 6.4, height: 5, rx: 1, fill: "#4C7FD0" }, b);
    el("path", { d: "M-3.2 -17.8 H3.2", stroke: "#8FA3B8", "stroke-width": 1.4 }, b);

    this.armL = limb("var(--suit2)", 13);
    this.armR = limb("var(--suit2)", 13);
    this.cuffL = limb("var(--shirt)", 12.5);
    this.cuffR = limb("var(--shirt)", 12.5);
    for (const c of [this.cuffL, this.cuffR]) c.setAttribute("stroke-linecap", "butt");

    // head: curly hair, short beard, strong eyebrows
    this.head = el("g", {}, g);
    const h = el("g", { transform: "translate(0 -2) scale(1.14)" }, this.head);
    el("path", { d: "M-15.5 -4 Q-20.5 -5.5 -20 0.5 Q-19.5 6 -15 6 Z M15.5 -4 Q20.5 -5.5 20 0.5 Q19.5 6 15 6 Z", fill: "var(--skin2)" }, h);
    el("path", { d: "M-16 -9 Q-15 -21 0 -21 Q15 -21 16 -9 V3 Q15.5 13 9 18 Q4.5 21.5 0 21.5 Q-4.5 21.5 -9 18 Q-15.5 13 -16 3 Z", fill: "var(--skin)" }, h);
    el("path", { d: "M16 -9 V3 Q15.5 13 9 18 Q4.5 21.5 0 21.5 Q9 16 10.5 5 Q11.5 -5 9 -19 Q15.5 -16.5 16 -9 Z", fill: "var(--skin2)", opacity: 0.5 }, h);
    el("path", { d: "M-16.2 -3 Q-14.6 4 -13 6.2 Q-11 8.6 -8.6 7 Q-5.6 5 0 6.2 Q5.6 5 8.6 7 Q11 8.6 13 6.2 Q14.6 4 16.2 -3 V3 Q15.8 13.4 9.2 18.6 Q4.6 22.4 0 22.4 Q-4.6 22.4 -9.2 18.6 Q-15.8 13.4 -16.2 3 Z", fill: "var(--beard)" }, h);
    // short sides, then the curls on top
    el("path", { d: "M-16.4 -2 Q-18 -12 -13 -18 L-11.4 -10 Q-14 -8 -14.2 -2.5 Z M16.4 -2 Q18 -12 13 -18 L11.4 -10 Q14 -8 14.2 -2.5 Z", fill: "var(--hair)" }, h);
    el("path", { d: "M-13.6 -9.6 Q-19.4 -10.6 -18.8 -16 Q-21.4 -20.6 -16.6 -23.6 Q-16 -29.4 -10 -28.6 Q-6.6 -33.2 -1.4 -30.8 Q3.6 -34.4 7.6 -30.2 Q13.6 -31.4 14.8 -26 Q20.4 -24 18.8 -18.4 Q21 -12.6 14.4 -9.6 Q12.6 -14.4 8.4 -12.2 Q5.4 -15.6 1.6 -12.8 Q-2 -16 -5.4 -12.6 Q-10 -15 -13.6 -9.6 Z", fill: "var(--hair)" }, h);
    el("path", { d: "M-13.4 -21.6 Q-10.6 -26 -6.6 -24 M-3.6 -26.4 Q0.4 -29 3.6 -25.4 M7 -25.6 Q11.6 -26.2 12.6 -21.8 M-8.6 -18 Q-5.4 -20.6 -2.4 -18 M4.2 -19.4 Q7.6 -21.4 10.4 -18", fill: "none", stroke: "var(--curl)", "stroke-width": 1.5, "stroke-linecap": "round" }, h);
    this.face = el("g", {}, h);
    this.eyes = [-6.3, 6.3].map((x) => {
      const e = el("g", {}, this.face);
      el("ellipse", { cx: x, cy: 0, rx: 2.15, ry: 2.6, fill: "#17120F" }, e);
      el("circle", { cx: x + 0.8, cy: -0.9, r: 0.7, fill: "#fff" }, e);
      return e;
    });
    el("path", { d: "M-10 -5.8 Q-6.6 -8.2 -3.2 -6 M3.2 -6 Q6.6 -8.2 10 -5.8", fill: "none", stroke: "var(--hair)", "stroke-width": 2.3, "stroke-linecap": "round" }, this.face);
    el("path", { d: "M0.6 -1.5 Q2.6 2.6 1.8 3.4 Q0.2 4.6 -1.6 3.6", fill: "none", stroke: "var(--skin3)", "stroke-width": 1.5, "stroke-linecap": "round" }, this.face);
    el("path", { d: "M-5.4 10 Q0 12 5.4 10 Q3.6 15 0 15 Q-3.6 15 -5.4 10 Z", fill: "#fff" }, this.face);

    this.back = el("g", {}, g); // what he holds, in front of him but behind his hands
    const hand = (side) => {
      const k = el("g", {}, g);
      el("circle", { r: 6.8, fill: "var(--skin)" }, k);
      el("path", { d: `M${-side * 1} -6.6 q${-side * 5} -0.6 ${-side * 6.4} 3.4`, fill: "none", stroke: "var(--skin)", "stroke-width": 4.4, "stroke-linecap": "round" }, k);
      el("path", { d: `M${side * 0.5} 1 q${-side * 3} 0.4 ${-side * 5} 0 M${side * 0.8} 3.8 q${-side * 2.4} 0.4 ${-side * 4} 0`, fill: "none", stroke: "var(--skin3)", "stroke-width": 1.1, "stroke-linecap": "round" }, k);
      return k;
    };
    this.handL = hand(-1);
    this.handR = hand(1);

    this.p = { x: 0, y: 0, s: 1, hip: [0, -91], lean: 0, footL: [-10, 0], footR: [10, 0], kneeL: 1, kneeR: -1, handL: [-20, -96], handR: [20, -96], elbowL: 1, elbowR: -1, look: [0, 0], tilt: 0, blink: 1, turn: 0 };
  }

  hold(name) {
    this.back.replaceChildren();
    if (name) ITEMS[name](this.back);
  }

  draw(change) {
    const p = Object.assign(this.p, change);
    this.root.setAttribute("transform", `translate(${p.x} ${p.y}) scale(${p.s})`);
    const [hx, hy] = p.hip;
    const c = Math.cos((p.lean * Math.PI) / 180), s = Math.sin((p.lean * Math.PI) / 180);
    const on = (x, y) => [hx + x * c - y * s, hy + x * s + y * c];
    const leg = (path, shoe, sx, foot, knee) => {
      const [kx, ky, ax, ay] = joint(hx + sx, hy + 2, foot[0], foot[1] - 9, 40, 40, knee);
      path.setAttribute("d", `M${hx + sx} ${hy + 2} L${kx} ${ky} L${ax} ${ay}`);
      shoe.setAttribute("transform", `translate(${ax} ${ay + 9}) rotate(${foot[2] || 0} 0 -8)`);
    };
    leg(this.legL, this.shoeL, -9, p.footL, p.kneeL);
    leg(this.legR, this.shoeR, 9, p.footR, p.kneeR);
    this.body.setAttribute("transform", `translate(${hx} ${hy}) rotate(${p.lean})`);
    const arm = (path, cuff, hand, sx, at, side) => {
      const [ax, ay] = on(sx, -50);
      const [ex, ey, wx, wy] = joint(ax, ay, at[0], at[1], 32, 32, side);
      path.setAttribute("d", `M${ax} ${ay} L${ex} ${ey} L${wx} ${wy}`);
      const n = Math.hypot(wx - ex, wy - ey) || 1, ux = (wx - ex) / n, uy = (wy - ey) / n;
      cuff.setAttribute("d", `M${wx - ux * 8} ${wy - uy * 8} L${wx - ux * 4} ${wy - uy * 4}`);
      hand.setAttribute("transform", `translate(${wx} ${wy})`);
    };
    arm(this.armL, this.cuffL, this.handL, -20, p.handL, p.elbowL);
    arm(this.armR, this.cuffR, this.handR, 20, p.handR, p.elbowR);
    const [nx, ny] = on(0, -83);
    this.head.setAttribute("transform", `translate(${nx} ${ny}) rotate(${p.lean * 0.4 + p.tilt})`);
    this.face.setAttribute("transform", `translate(${p.look[0] * 2.6 + p.turn * 3} ${p.look[1] * 1.8})`);
    for (const e of this.eyes) e.setAttribute("transform", `scale(1 ${p.blink})`);
  }

  // Both feet for a walking cycle; t counts cycles, reach is half a step.
  walk(t, reach = 20) {
    const foot = (u) => {
      u = ((u % 1) + 1) % 1;
      if (u < 0.5) return [mix(reach, -reach, u * 2), 0, 0];
      const v = (u - 0.5) * 2;
      return [mix(-reach, reach, v), -13 * Math.sin(Math.PI * v), 14 * Math.cos(Math.PI * v)];
    };
    return { footL: foot(t), footR: foot(t + 0.5), hip: [0, -86 + 2.5 * Math.cos(4 * Math.PI * t)] };
  }

  async blink() {
    await play(160, (t) => this.draw({ blink: Math.abs(1 - 2 * t) * 0.9 + 0.1 }));
    this.draw({ blink: 1 });
  }
}

// ---------------------------------------------------------------- juggling three things

const FLY = 0.72, GAP = 0.35, HAND_Y = -99; // seconds in the air, seconds between throws, height of the hands
const clamp = (t) => Math.min(1, Math.max(0, t));
export const JUGGLE_CYCLE = 3 * GAP;

export class Juggler {
  constructor(e, names) {
    this.e = e;
    this.items = names.map((n) => {
      const g = el("g", {}, e.root);
      ITEMS[n](g);
      return g;
    });
  }
  // Where a hand is at time t. It scoops in with a thing, then swings back out for the next.
  hand(h, t) {
    const side = h ? 1 : -1, free = 2 * GAP - (3 * GAP - FLY);
    const u = (((t - h * GAP) % (2 * GAP)) + 2 * GAP) % (2 * GAP);
    if (u < free) return [side * mix(17, 45, ease(u / free)), HAND_Y - 5 * Math.sin((u / free) * Math.PI)];
    const w = (u - free) / (2 * GAP - free);
    return [side * mix(45, 17, ease(w)), HAND_Y + 12 * Math.sin(w * Math.PI)];
  }
  // t runs from -0.45 (still holding the first thing) to end + 0.6 (holding it again).
  draw(t, end) {
    const e = this.e, into = ease(clamp((t + 0.45) / 0.45)), out = ease(clamp((t - end) / 0.55));
    let sx = 0;
    this.items.forEach((g, k) => {
      const u = t - k * GAP, n = Math.max(0, Math.floor(u / (3 * GAP))), v = u - n * 3 * GAP;
      const from = (k + 3 * n) % 2;
      let x, y, turn = 0;
      if (u >= 0 && v < FLY) {
        const f = v / FLY, side = from ? 1 : -1;
        x = side * mix(17, -45, f);
        y = HAND_Y - 4 * 152 * f * (1 - f);
        turn = -side * 360 * f;
      } else [x, y] = this.hand(u < 0 ? from : 1 - from, t);
      let scale = 0.56;
      y -= 9;
      if (k === 0) {
        const c = Math.max(1 - into, out); // the first thing starts and ends at his chest
        x = mix(x, 0, c);
        y = mix(y, -98, c);
        scale = mix(scale, 1, c);
        turn *= 1 - c;
      } else {
        const a = Math.max(1 - ease(clamp((t + 0.45) / (0.35 + k * GAP))), out); // the others fly in from above, and leave the same way
        x = mix(x, k === 1 ? 70 : -70, a);
        y = mix(y, -420, a);
      }
      sx += x;
      g.setAttribute("transform", `translate(${x} ${y}) rotate(${turn}) scale(${scale})`);
    });
    const c = Math.max(1 - into, out), hold = [[-31, -92], [31, -92]];
    const [l, q] = [0, 1].map((h) => this.hand(h, t).map((v, i) => mix(v, hold[h][i], c)));
    const beat = Math.sin((t / GAP) * Math.PI);
    e.draw({ hip: [0, -91 + (1 - c) * (1.4 + 1.4 * beat)], footL: [-11, 0], footR: [11, 0], handL: l, handR: q, look: [clamp(sx / 90 + 0.5) * 2 - 1, -1.5 * (1 - c)], tilt: (1 - c) * 3 * beat });
  }
  remove() {
    for (const g of this.items) g.remove();
  }
}

// ---------------------------------------------------------------- hero

export function heroEngineer(button) {
  button.hidden = false;
  const svg = el("svg", { viewBox: "-100 -250 200 250", "aria-hidden": "true" }, button);
  const shadow = el("ellipse", { cx: 0, cy: 1, rx: 30, ry: 4, fill: "var(--ink)", opacity: 0 }, svg);
  const e = new Engineer(svg);
  const names = ["laptop", "network", "chat", "server", "data", "wrench", "camera"];
  const said = { laptop: "a laptop", data: "a database", network: "a neural network", wrench: "a wrench", chat: "a chatbot", server: "a server", camera: "a camera" };
  let i = 0, busy = false;
  const place = (y, turn) => e.back.setAttribute("transform", `translate(0 ${y}) rotate(${turn})`);
  const stand = { hip: [0, -91], footL: [-10, 0], footR: [10, 0], handL: [-31, -92], handR: [31, -92], tilt: 0, look: [0, 0] };
  const bump = (t, a, b) => (t > a && t < b ? Math.sin(((t - a) / (b - a)) * Math.PI) : 0);
  e.root.append(e.head); // what he throws in a jump passes behind his head
  e.hold(names[0]);
  place(-98, 0);
  e.draw(stand);

  // He drops onto the line and bends his knees.
  const land = () => play(760, (t) => {
    const f = clamp(t / 0.52), air = 430 * (1 - f * f), dip = 24 * bump(t, 0.52, 1);
    place(-98 - air + dip, 0);
    shadow.setAttribute("opacity", 0.16 * f * (t < 0.52 ? 1 : 0));
    e.draw({ hip: [0, -91 - air + dip], footL: [-10 - 6 * (1 - f), -air, 16 * (1 - f)], footR: [10 + 6 * (1 - f), -air, -10 * (1 - f)], handL: [-31, -92 - air + dip], handR: [31, -92 - air + dip], look: [0, 1.2 * (1 - f)] });
  });

  // He crouches, jumps, throws what he's holding and lands with the next thing.
  const jump = () => {
    i = (i + 1) % names.length;
    let swapped = false;
    return play(1050, (t) => {
      const dip = 20 * bump(t, 0, 0.2) + 16 * bump(t, 0.8, 1);
      const f = clamp((t - 0.14) / 0.68);
      const up = 4 * f * (1 - f), air = 40 * up;
      if (f >= 0.5 && !swapped) {
        swapped = true;
        e.hold(names[i]);
      }
      const reach = Math.min(1, up * 1.6), y = dip - air;
      place(-98 + y - 118 * up, f * 360);
      shadow.setAttribute("opacity", 0.18 * up);
      e.draw({ hip: [0, -91 + y], footL: [-10 - 7 * up, -air - 5 * up, 14 * up], footR: [10 + 7 * up, -air, -8 * up], handL: [-31 - reach * 5, -92 + y - reach * 62], handR: [31 + reach * 5, -92 + y - reach * 62], tilt: 7 * Math.sin(f * Math.PI * 2), look: [0, -up * 1.6] });
    });
  };

  // Then he keeps three things in the air.
  async function juggle(cycles) {
    if (calm.matches) return;
    const j = new Juggler(e, [0, 1, 2].map((k) => names[(i + k) % names.length]));
    const end = cycles * JUGGLE_CYCLE;
    e.back.replaceChildren();
    e.root.append(e.head);
    await play((end + 1.05) * 1000, (t) => j.draw(-0.45 + t * (end + 1.05), end));
    j.remove();
    e.hold(names[i]);
    place(-98, 0);
    e.draw(stand);
  }

  // How he stands when nothing is happening: with his laptop, or with a flag.
  let flag = null, wave = 0;
  const pose = () => (flag ? { handL: [-30 - 12 * wave, -92 - 72 * wave], handR: [35, -112], elbowL: wave > 0.5 ? 1 : -1, tilt: -3 * wave } : { handL: [-31, -92], handR: [31, -92], elbowL: -1, tilt: 0 });
  const rest = () => e.draw({ ...stand, ...pose(), kneeL: 1, kneeR: -1, lean: 0, turn: 0 });
  const pole = (url) => {
    e.back.replaceChildren();
    e.back.setAttribute("transform", "translate(0 0)");
    el("path", { d: "M35 0 V-212", stroke: "var(--ink)", "stroke-width": 3.4, "stroke-linecap": "round" }, e.back);
    el("circle", { cx: 35, cy: -214, r: 4, fill: "var(--lily)" }, e.back);
    const cloth = el("g", { class: "cloth" }, e.back);
    el("image", { href: url, x: 37, y: -208, width: 72, height: 48, preserveAspectRatio: "none" }, cloth);
    el("rect", { x: 37, y: -208, width: 72, height: 48, fill: "none", stroke: "var(--ink)", "stroke-width": 1.4 }, cloth);
  };
  const again = () => {
    if (flag) pole(flag);
    else {
      e.hold(names[i]);
      place(-98, 0);
    }
    rest();
  };

  async function perform(cycles = 4) {
    if (busy) return;
    busy = true;
    if (flag) {
      e.hold(names[i]);
      place(-98, 0);
      e.draw({ ...stand, elbowL: -1 });
    }
    await jump();
    await juggle(cycles);
    busy = false;
    again();
    button.setAttribute("aria-label", flag ? "Engineer holding a flag. Press to make him jump and juggle." : `Engineer holding ${said[names[i]]}. Press to make him jump and juggle.`);
    e.blink();
  }
  button.addEventListener("click", () => perform());

  // His eyes and head follow the pointer.
  let step = 0, timer = 0;
  addEventListener("pointermove", (ev) => {
    if (busy || timer || calm.matches || ev.pointerType === "touch") return;
    const r = button.getBoundingClientRect();
    if (r.bottom < 0) return;
    const dx = ev.clientX - (r.left + r.width / 2), dy = ev.clientY - (r.top + r.height * 0.3);
    const k = Math.max(160, Math.hypot(dx, dy));
    e.draw({ look: [dx / k, dy / k], tilt: (dx / k) * 6 });
  }, { passive: true });

  if (!calm.matches) {
    busy = true;
    e.draw({ hip: [0, -900], footL: [-10, -900], footR: [10, -900], handL: [-31, -900], handR: [31, -900] });
    place(-900, 0);
    setInterval(() => {
      if (!busy && !timer && !document.hidden && button.getBoundingClientRect().bottom > 0) e.blink();
    }, 3800);
  }

  return {
    perform,
    async land() {
      if (calm.matches) return;
      await land();
      busy = false;
      rest();
    },
    // The ground moved this many pixels to the right: he walks the other way to stay on top.
    stride(px) {
      if (busy || calm.matches || Math.abs(px) < 0.05) return;
      const dir = -Math.sign(px);
      step += Math.max(-0.07, Math.min(0.07, -px / (80 * (button.clientWidth / 200))));
      wave = 0;
      e.draw({ ...stand, ...e.walk(step), ...pose(), kneeL: -dir, kneeR: -dir, lean: 4 * dir, turn: dir, tilt: 3 * Math.sin(step * 4 * Math.PI) });
      clearTimeout(timer);
      timer = setTimeout(() => {
        timer = 0;
        if (!busy) rest();
      }, 110);
    },
    // He plants a flag and waves, or takes his laptop back.
    async flag(url) {
      flag = url;
      wave = 0;
      if (busy) return;
      again();
      if (!url || calm.matches) return;
      await play(1700, (t) => {
        if (busy || timer || flag !== url) return;
        wave = Math.min(1, t * 6, (1 - t) * 6);
        const p = pose();
        p.handL[0] += 9 * wave * Math.sin(t * Math.PI * 8);
        e.draw({ ...stand, ...p, kneeL: 1, kneeR: -1 });
      });
      wave = 0;
      if (!busy && !timer) rest();
    },
  };
}

// ---------------------------------------------------------------- the menu line: he walks along it as the page scrolls

export function strider(line) {
  const rule = line.querySelector(".rule");
  const svg = el("svg", { width: 10, height: 10, "aria-hidden": "true" }, line);
  const e = new Engineer(svg);
  e.hold("laptop");
  e.back.setAttribute("transform", "translate(0 -98)");
  let x = null, goal = 0, step = 0, id = 0;
  const pose = (dir) => e.draw({ x, y: rule.offsetTop, s: 0.225, ...(dir ? e.walk(step) : { footL: [-10, 0], footR: [10, 0], hip: [0, -91] }), kneeL: dir ? -dir : 1, kneeR: dir ? -dir : -1, handL: [-29, -94], handR: [29, -94], lean: 4 * dir, tilt: dir ? 3 * Math.sin(step * 4 * Math.PI) : 0, turn: dir });
  const tick = () => {
    const d = goal - x;
    if (Math.abs(d) < 0.6) {
      x = goal;
      id = 0;
      return pose(0);
    }
    const move = Math.sign(d) * Math.min(Math.abs(d), Math.max(0.6, Math.abs(d) * 0.14));
    x += move;
    step += Math.max(-0.09, Math.min(0.09, move / (80 * 0.225)));
    pose(Math.sign(d));
    id = requestAnimationFrame(tick);
  };
  return (to) => {
    goal = to;
    if (x === null || calm.matches) {
      x = to;
      return pose(0);
    }
    id ||= requestAnimationFrame(tick);
  };
}

// ---------------------------------------------------------------- plots: he carries the result from the baseline

export function carrier(stage) {
  const sign = stage.querySelector(".sign"), trail = stage.querySelector(".trail"), dot = stage.querySelector(".dot");
  const svg = el("svg", { width: 10, height: 10, "aria-hidden": "true" });
  stage.insertBefore(svg, sign);
  const e = new Engineer(svg);
  const small = !!stage.closest(".small");
  let at = 0, run = null;

  const ground = () => parseFloat(getComputedStyle(stage).getPropertyValue("--y")) - 1;
  function show(pct, step, moving, from) {
    const W = stage.clientWidth, x = (pct / 100) * W, y = ground();
    const top = sign.offsetTop + sign.offsetHeight;
    const s = (y - top) / 203;
    const w = sign.offsetWidth, sx = Math.min(W - w / 2 + 12, Math.max(w / 2 - 12, x));
    sign.style.left = `${sx}px`;
    const off = (sx - x) / s;
    const legs = moving ? e.walk(step) : { footL: [-10, 0], footR: [10, 0], hip: [0, -91] };
    e.draw({ x, y, s, ...legs, kneeL: moving ? -(Math.sign(moving) || 1) : 1, kneeR: moving ? -(Math.sign(moving) || 1) : -1, handL: [-25 + off * 0.8, -202], handR: [25 + off * 0.8, -202], elbowL: 1, elbowR: -1, lean: moving ? 4 * moving : 0, tilt: moving ? 4 * Math.sin(step * 4 * Math.PI) : 0, turn: moving || 0 });
    dot.style.left = `${pct}%`;
    if (from !== undefined) {
      trail.style.left = `${Math.min(from, pct)}%`;
      trail.style.width = `${Math.abs(pct - from)}%`;
    }
    at = pct;
    return s;
  }
  // Walk to a new place on the line. The trail starts at `from`.
  function go(to, from, start = at, onstep) {
    run?.stop();
    const W = stage.clientWidth, dist = (Math.abs(to - start) / 100) * W;
    const s = show(start, 0, 0, from), dir = Math.sign(to - start);
    if (dist < 1) return onstep?.(1);
    const ms = Math.min(2600, Math.max(500, (dist / 190) * 1000));
    run = play(ms, (t) => {
      const k = ease(t);
      show(start + (to - start) * k, (dir * k * dist) / (80 * s), t < 1 ? dir : 0, from);
      onstep?.(k);
    });
    run.then(hop);
    return run;
  }
  // A small jump when he gets there.
  function hop() {
    if (calm.matches) return;
    for (const x of [svg, sign]) x.animate({ translate: ["0 0", "0 -13px", "0 0"] }, { duration: 340, easing: "ease-out" });
  }
  return { show, go, get at() { return at; }, small };
}

// ---------------------------------------------------------------- the build line: he carries a tool from step to step

export function builder(line, stops, tools) {
  const rule = line.querySelector(".rule");
  const svg = el("svg", { width: 10, height: 10, "aria-hidden": "true" }, line);
  const e = new Engineer(svg);
  let at = 0, run = null;
  const x = (i) => stops[i].offsetLeft + stops[i].offsetWidth / 2;
  const y = () => rule.offsetTop;
  const s = () => (line.clientWidth < 700 ? 0.5 : 0.66);
  const show = (px, step, dir) => {
    e.back.setAttribute("transform", "translate(0 -98)");
    e.draw({ x: px, y: y(), s: s(), ...(dir ? e.walk(step) : { footL: [-10, 0], footR: [10, 0], hip: [0, -91] }), kneeL: dir ? -dir : 1, kneeR: dir ? -dir : -1, handL: [-29, -94], handR: [29, -94], lean: 4 * dir, tilt: dir ? 4 * Math.sin(step * 4 * Math.PI) : 0, turn: dir });
  };
  const place = () => show(x(at), 0, 0);
  e.hold(tools[0]);
  place();
  return {
    place,
    go(i) {
      run?.stop();
      const a = e.p.x, b = x(i), d = Math.abs(b - a), dir = Math.sign(b - a);
      at = i;
      e.hold(tools[i]);
      if (!dir) return place();
      run = play(Math.min(1600, Math.max(400, d * 4.2)), (t) => {
        const k = ease(t);
        show(a + (b - a) * k, (dir * k * d) / (80 * s()), t < 1 ? dir : 0);
      });
    },
  };
}

// ---------------------------------------------------------------- the list of jobs: he hops to the line you press

export function hopper(list, rows, tools) {
  const svg = el("svg", { width: 10, height: 10, "aria-hidden": "true" }, list);
  const e = new Engineer(svg);
  let at = 0, run = null;
  const floor = (i) => rows[i].offsetTop + rows[i].offsetHeight - 3;
  const s = () => (list.clientWidth < 420 ? 0.36 : 0.42);
  const show = (y, up = 0) => {
    e.back.setAttribute("transform", "translate(0 -98)");
    e.draw({ x: list.clientWidth - 44, y, s: s(), hip: [0, -91], footL: [-10 - 7 * up, -7 * up, 12 * up], footR: [10 + 7 * up, -2 * up, -8 * up], handL: [-29, -94], handR: [29, -94] });
  };
  e.hold(tools[0]);
  show(floor(0));
  return {
    place: () => show(floor(at)),
    go(i) {
      run?.stop();
      const a = e.p.y, b = floor(i);
      at = i;
      if (Math.abs(a - b) < 2) return e.hold(tools[i]);
      let swapped = false;
      run = play(420 + Math.abs(b - a) * 0.8, (t) => {
        const up = 4 * t * (1 - t);
        if (t > 0.5 && !swapped) {
          swapped = true;
          e.hold(tools[i]);
        }
        show(a + (b - a) * ease(t) - (34 + Math.abs(b - a) * 0.12) * up, up);
      });
    },
  };
}

// ---------------------------------------------------------------- the cyclist: he rides in along the line; press him for another lap

export function rider(button) {
  button.hidden = false;
  const road = button.parentNode;
  const svg = el("svg", { viewBox: "-110 -240 220 240", "aria-hidden": "true" }, button);
  const bike = el("g", {}, svg), wheels = [];
  const R = 37, A = [-60, -R], B = [62, -R], C = [-4, -36], S = [-22, -92], H = [44, -104];
  for (const [x, y] of [A, B]) {
    el("circle", { cx: x, cy: y, r: R - 3, fill: "none", stroke: "var(--ink)", "stroke-width": 5 }, bike);
    const w = el("g", {}, bike);
    for (let k = 0; k < 5; k++) el("path", { d: `M0 0 L${(R - 5) * Math.cos((k * Math.PI * 2) / 5)} ${(R - 5) * Math.sin((k * Math.PI * 2) / 5)}`, stroke: "var(--soft)", "stroke-width": 1.8 }, w);
    el("circle", { r: 4.5, fill: "var(--lily)" }, w);
    wheels.push([w, x, y]);
  }
  const tube = (d, c = "var(--lily)", w = 6) => el("path", { d, fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, bike);
  tube(`M${A} L${S} L${C} L${A} M${S[0] + 1} ${S[1] + 8} L40 -88 L${C} M${B} L40 -92 L${H[0] - 5} ${H[1]}`);
  tube(`M${S[0] - 12} ${S[1] - 3} H${S[0] + 12}`, "var(--ink)", 7);
  tube(`M${H[0] - 8} ${H[1]} H${H[0] + 8}`, "var(--ink)", 6);
  const crank = tube("", "var(--ink)", 4.5);
  const e = new Engineer(svg);
  // the cup he won, in his free hand
  const cup = el("g", {}, e.back);
  el("path", { d: "M-12 -40 Q-24 -40 -21 -29 Q-18 -21 -8 -22 M12 -40 Q24 -40 21 -29 Q18 -21 8 -22", fill: "none", stroke: "var(--lily)", "stroke-width": 3.6, "stroke-linecap": "round" }, cup);
  el("path", { d: "M-13 -45 H13 Q13 -20 3 -16 V-6 H-3 V-16 Q-13 -20 -13 -45 Z", fill: "var(--lily)" }, cup);
  el("path", { d: "M0 -39 l1.9 4 4.3 .5 -3.2 3 .9 4.3 -3.9 -2.2 -3.9 2.2 .9 -4.3 -3.2 -3 4.3 -.5 z", fill: "var(--on)" }, cup);
  el("path", { d: "M-9 -5 H9 V1 H-9 Z", fill: "var(--ink)" }, cup);
  const draw = (turn) => {
    const r = 15, a = turn, p = [C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)], q = [C[0] - r * Math.cos(a), C[1] - r * Math.sin(a)];
    crank.setAttribute("d", `M${p} L${q}`);
    for (const [w, x, y] of wheels) w.setAttribute("transform", `translate(${x} ${y}) rotate(${(a * 1.6 * 180) / Math.PI})`);
    const bob = 1.2 * Math.sin(a * 2), hand = [-52, -172 + bob];
    e.back.setAttribute("transform", `translate(${hand[0] - 1} ${hand[1] - 2})`);
    e.draw({ hip: [S[0] + 2, S[1] - 12 + bob], footL: [q[0] - 3, q[1] + 4], footR: [p[0] - 3, p[1] + 4], kneeL: -1, kneeR: -1, lean: 10, turn: 1, handL: hand, handR: [H[0] - 2, H[1] - 3], elbowL: 1, elbowR: -1, tilt: -4 });
  };
  draw(0.6);
  let turn = 0.6, busy = false;
  const far = () => road.clientWidth - button.clientWidth;
  const at = (x) => (button.style.transform = `translateX(${x}px)`);
  const lap = async (from, to) => {
    const d = to - from, k = button.clientWidth / 220;
    const t0 = turn;
    await play(Math.max(900, Math.abs(d) * 2.6), (t) => {
      const u = 1 - (1 - t) ** 2;
      at(from + d * u);
      turn = t0 + (d * u) / (R * k * 1.6);
      draw(turn);
    });
  };
  const home = () => far() * 0.62;
  if (calm.matches) at(home());
  else at(-innerWidth);
  const ride = async () => {
    if (busy) return;
    busy = true;
    await lap(-button.clientWidth - road.getBoundingClientRect().left, home());
    busy = false;
  };
  button.addEventListener("click", async () => {
    if (busy) return;
    busy = true;
    if (!calm.matches) {
      await lap(home(), innerWidth - road.getBoundingClientRect().left + 40);
      busy = false;
      await ride();
    }
    busy = false;
  });
  new ResizeObserver(() => { if (!busy && button.style.transform !== `translateX(${-innerWidth}px)`) at(home()); }).observe(road);
  return ride;
}

// ---------------------------------------------------------------- the photographer: press him and he takes a picture

export function photographer(button) {
  button.hidden = false;
  const svg = el("svg", { viewBox: "-100 -240 200 240", "aria-hidden": "true" }, button);
  const e = new Engineer(svg);
  e.hold("camera");
  const pose = (up) => {
    e.back.setAttribute("transform", `translate(0 ${-92 - 14 * up})`);
    e.draw({ hip: [0, -91 + 4 * up], handL: [-29, -88 - 14 * up], handR: [29, -88 - 14 * up], tilt: -5 * up });
  };
  pose(0);
  const flash = el("circle", { cx: 22, cy: -127, r: 0, fill: "#fff", opacity: 0 }, svg);
  let busy = false;
  button.addEventListener("click", async () => {
    if (busy) return;
    busy = true;
    await play(200, (t) => pose(ease(t)));
    await play(420, (t) => {
      flash.setAttribute("r", calm.matches ? 0 : 150 * Math.sqrt(t));
      flash.setAttribute("opacity", 0.9 * (1 - t));
    });
    await play(200, (t) => pose(1 - ease(t)));
    busy = false;
  });
}

// ---------------------------------------------------------------- sitting on the last line

export function sitter(box) {
  const svg = el("svg", { viewBox: "-65 -152 130 152" }, box);
  const e = new Engineer(svg);
  e.hold("laptop");
  e.back.setAttribute("transform", "translate(2 -22) scale(.82)");
  const pose = (a) => e.draw({ hip: [0, -9], footL: [-12 + 9 * Math.sin(a), 62, 0], footR: [16 + 9 * Math.sin(a + 2), 62, 0], kneeL: -1, kneeR: -1, handL: [-22, -20], handR: [27, -20], look: [0, 0.7], tilt: 3 + 3 * Math.sin(a * 1.5) });
  pose(0);
  return () => play(4200, (t) => pose(Math.sin(t * Math.PI) * 0.6 * Math.sin(t * 16)));
}
