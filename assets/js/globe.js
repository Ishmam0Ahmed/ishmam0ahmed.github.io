// A globe you can turn by hand. It draws the countries, finds the one you press, and turns to face it.
import { geoOrthographic, geoPath, geoGraticule10, geoContains, geoInterpolate, geoDistance, feature, mesh } from "./vendor/geo.js";

const HOME = [90.4, 23.8]; // Dhaka
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const RAD = Math.PI / 180;
const unit = ([lng, lat]) => [Math.cos(lat * RAD) * Math.cos(lng * RAD), Math.cos(lat * RAD) * Math.sin(lng * RAD), Math.sin(lat * RAD)];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// The middle of a list of points, and how far it reaches: enough to know when it is round the back.
const cap = (points) => {
  const all = points.map(unit), sum = all.reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], [0, 0, 0]), n = Math.hypot(...sum) || 1;
  const mid = sum.map((x) => x / n), reach = Math.acos(Math.max(-1, Math.min(...all.map((p) => dot(p, mid)))));
  return { mid, limit: reach > 1.5 ? -1 : Math.cos(Math.PI / 2 + reach) };
};

export class Globe {
  constructor(canvas, world, on = {}) {
    this.canvas = canvas;
    this.on = on;
    this.ctx = canvas.getContext("2d");
    this.places = new Map(world.countries.map(([id, name, langs, at, dot]) => [id, { id, name, langs, at, dot }]));
    const shapes = world.map.objects.countries;
    this.land = feature(world.map, shapes);
    // cut into pieces, so that only the pieces facing you are drawn
    this.lands = this.land.features.flatMap((f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates)).map((c) => ({ ...cap(c[0]), c }));
    this.edges = mesh(world.map, shapes, (a, b) => a !== b).coordinates.map((c) => ({ ...cap(c), c }));
    this.shape = new Map(this.land.features.map((f) => [f.id, f]));
    this.lines = geoGraticule10();
    this.projection = geoOrthographic().precision(0.7).clipAngle(90);
    this.path = geoPath(this.projection, this.ctx);
    this.centre = [20, 18];
    this.picked = this.hover = null;
    this.colours();
    new MutationObserver(() => this.colours()).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => this.colours());
    new ResizeObserver(() => this.size()).observe(canvas);
    this.size();
    this.listen();
  }

  colours() {
    const s = getComputedStyle(document.documentElement);
    this.c = Object.fromEntries(["ink", "bg", "leaf", "lily", "soft", "sea"].map((n) => [n, s.getPropertyValue(`--${n}`).trim()]));
    if (this.w) this.draw();
  }

  size() {
    const w = this.canvas.clientWidth, d = Math.min(innerWidth < 760 ? 1.6 : 2, devicePixelRatio || 1);
    if (!w) return;
    this.w = w;
    this.r = w / 2 - 2;
    this.canvas.width = this.canvas.height = Math.round(w * d);
    this.ctx.setTransform(d, 0, 0, d, 0, 0);
    this.projection.translate([w / 2, w / 2]).scale(this.r);
    this.draw();
  }

  draw() {
    const { ctx, c, path, w, r } = this;
    if (!w) return;
    this.projection.rotate([-this.centre[0], -this.centre[1]]);
    const here = unit(this.centre), front = (list) => list.filter((x) => dot(x.mid, here) > x.limit).map((x) => x.c);
    const shape = (o, fill) => {
      ctx.beginPath();
      path(o);
      ctx.fillStyle = fill;
      ctx.fill();
    };
    const line = (o, colour, width) => {
      ctx.beginPath();
      path(o);
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.stroke();
    };
    ctx.clearRect(0, 0, w, w);
    shape({ type: "Sphere" }, c.sea);
    if (!this.moving) line(this.lines, c.bg, 1); // the thin lines wait until it stops
    shape({ type: "MultiPolygon", coordinates: front(this.lands) }, c.ink);
    if (this.hover && this.shape.has(this.hover)) shape(this.shape.get(this.hover), c.soft);
    if (this.picked && this.shape.has(this.picked)) shape(this.shape.get(this.picked), c.lily);
    line({ type: "MultiLineString", coordinates: front(this.edges) }, c.sea, 0.8);
    for (const p of this.places.values()) {
      if (!p.dot || !this.faces(p.at)) continue;
      const [x, y] = this.projection(p.at);
      ctx.beginPath();
      ctx.arc(x, y, p.id === this.picked || p.id === this.hover ? 5 : 2.8, 0, 7);
      ctx.fillStyle = p.id === this.picked ? c.lily : c.ink;
      ctx.fill();
      ctx.strokeStyle = c.sea;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    if (this.picked !== "BD" && this.faces(HOME)) {
      const [x, y] = this.projection(HOME);
      ctx.beginPath();
      ctx.arc(x, y, 5.5, 0, 7);
      ctx.fillStyle = c.bg;
      ctx.strokeStyle = c.lily;
      ctx.lineWidth = 3.5;
      ctx.fill();
      ctx.stroke();
    }
    line({ type: "Sphere" }, c.ink, 3);
    this.on.draw?.();
  }

  // While it turns it draws less, so that it stays smooth on a small phone.
  rush() {
    this.moving = true;
    clearTimeout(this.settle);
    this.settle = setTimeout(() => {
      this.moving = false;
      this.draw();
    }, 140);
  }

  faces(at) {
    return geoDistance(at, this.centre) < 1.5;
  }

  // Where a country is on the canvas, or null when it is round the back.
  where(id) {
    const p = this.places.get(id);
    return p && this.faces(p.at) ? this.projection(p.at) : null;
  }

  find(x, y) {
    if (Math.hypot(x - this.w / 2, y - this.w / 2) > this.r) return null;
    let best = null, near = 11;
    for (const p of this.places.values()) {
      if (!p.dot || !this.faces(p.at)) continue;
      const [a, b] = this.projection(p.at), d = Math.hypot(a - x, b - y);
      if (d < near) [best, near] = [p.id, d];
    }
    if (best) return best;
    const at = this.projection.invert([x, y]);
    const f = this.land.features.find((f) => this.places.has(f.id) && geoContains(f, at));
    return f ? f.id : null;
  }

  // Turns the globe by a number of degrees, and says how far the ground moved so that he can walk with it.
  turn(dx, dy = 0) {
    this.centre = [((this.centre[0] - dx + 540) % 360) - 180, Math.max(-58, Math.min(66, this.centre[1] + dy))];
    this.on.turn?.(dx * RAD * this.r);
    this.rush();
    this.draw();
  }

  stop() {
    cancelAnimationFrame(this.id);
    this.id = 0;
  }

  // Turns until a place faces you.
  go(to, still) {
    this.stop();
    const from = this.centre, way = geoInterpolate(from, to), far = geoDistance(from, to);
    if (still || far < 0.01) {
      this.centre = to;
      this.draw();
      return Promise.resolve(true);
    }
    const ms = 550 + far * 520, start = performance.now();
    return new Promise((done) => {
      this.finish = done;
      const step = (now) => {
        const t = Math.min(1, (now - start) / ms), at = way(ease(t));
        let d = at[0] - this.centre[0];
        d -= Math.round(d / 360) * 360;
        if (t === 1 || !this.slow || (this.odd = !this.odd)) { // a slow phone draws every other step
          const before = performance.now();
          this.centre = at;
          this.on.turn?.(-d * RAD * this.r);
          this.rush();
          this.draw();
          this.slow = performance.now() - before > 9;
        }
        if (t < 1) this.id = requestAnimationFrame(step);
        else done(true);
      };
      this.id = requestAnimationFrame(step);
    });
  }

  pick(id, still) {
    this.picked = id;
    const p = this.places.get(id);
    return this.go(p ? [p.at[0], Math.max(-46, Math.min(60, p.at[1]))] : [HOME[0], 18], still);
  }

  listen() {
    const el = this.canvas;
    let last = null, moved = 0, speed = 0;
    const at = (e) => {
      const b = el.getBoundingClientRect();
      return [e.clientX - b.left, e.clientY - b.top];
    };
    el.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      this.stop();
      this.finish?.(false);
      this.on.touch?.();
      last = at(e);
      moved = speed = 0;
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener("pointermove", (e) => {
      const [x, y] = at(e);
      if (last) {
        const k = 1 / (RAD * this.r), dx = x - last[0], dy = y - last[1];
        moved += Math.hypot(dx, dy);
        if (moved > 4) {
          el.classList.add("held");
          speed = dx * k;
          this.turn(dx * k, e.pointerType === "mouse" ? dy * k : 0);
        }
        last = [x, y];
      } else if (e.pointerType === "mouse") {
        const id = this.find(x, y);
        el.classList.toggle("over", !!id);
        if (id !== this.hover) {
          this.hover = id;
          this.draw();
        }
        this.on.hover?.(id && this.places.get(id), x, y);
      }
    });
    const up = (e) => {
      if (!last) return;
      last = null;
      el.classList.remove("held");
      if (e.type === "pointerup" && moved <= 4) {
        const id = this.find(...at(e));
        if (id) this.on.pick?.(id);
        return;
      }
      const roll = () => { // it keeps rolling for a moment
        speed *= 0.95;
        if (Math.abs(speed) < 0.05) return (this.id = 0);
        this.turn(speed);
        this.id = requestAnimationFrame(roll);
      };
      if (Math.abs(speed) > 0.3 && !matchMedia("(prefers-reduced-motion: reduce)").matches) this.id = requestAnimationFrame(roll);
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerleave", () => {
      if (this.hover) {
        this.hover = null;
        this.draw();
      }
      this.on.hover?.(null);
    });
    el.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; // up and down still scrolls the page
      e.preventDefault();
      this.stop();
      this.on.touch?.();
      this.turn(-e.deltaX * 0.25);
    }, { passive: false });
  }
}
