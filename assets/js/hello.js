// The globe in the hero, and the box under it: search for a language or press a country. The globe turns there, a small
// engineer lands on the place, his name changes, and two links open the website and the resume in that language.
import { Globe } from "./globe.js";
import { miniature } from "./engineer.js";

const $ = (s) => document.querySelector(s);
// which small font draws which language (see assets/fonts)
const FONT = { bn: "bengali", hi: "devanagari", ne: "devanagari", ur: "arabic", fa: "arabic", ar: "arabic", he: "hebrew", ru: "cyrillic", uk: "cyrillic", be: "cyrillic", bg: "cyrillic", sr: "cyrillic", mk: "cyrillic", kk: "cyrillic", ky: "cyrillic", tg: "cyrillic", mn: "cyrillic", el: "greek", ka: "georgian", hy: "armenian", zh: "sc", zht: "tc", ja: "jp", ko: "kr", th: "thai", lo: "lao", km: "khmer", my: "myanmar", am: "ethiopic", ti: "ethiopic", si: "sinhala", ta: "tamil" };
const RTL = ["ur", "fa", "ar", "he"];
// what Google Translate and the lang attribute call them, where that differs
const GOOGLE = { zh: "zh-CN", zht: "zh-TW", he: "iw", cnr: "sr" }, TAG = { zh: "zh-Hans", zht: "zh-Hant", cnr: "sr-Latn-ME" };
// other names people type for a country
const ALSO = { US: "usa america", GB: "uk great britain england scotland wales", AE: "uae emirates dubai", CZ: "czech republic", CI: "cote d’ivoire", NL: "holland", MM: "burma", KR: "korea", TR: "turkey", SZ: "swaziland", CD: "drc democratic republic of the congo", MK: "macedonia", CV: "cabo verde", TL: "east timor", BA: "bosnia" };
const SITE = "https://ishmam0ahmed.github.io";
const flagOf = (id) => `/assets/flags/${id.toLowerCase()}.svg`;
const plain = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const make = (tag, props = {}, ...inside) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...inside);
  return e;
};
const flagImage = (id, w) => make("img", { src: flagOf(id), alt: "", width: w, height: (w * 2) / 3 });

export async function hello(man, calm) {
  const input = $("#language"), list = $("#languages"), extra = $(".extra"), doors = $(".doors"), status = $("#chosen"), pin = $(".pin"), me = $(".me"), bubble = $(".me p");
  const hint = extra.firstElementChild, small = miniature(me), clear = make("button", { type: "button", className: "clear", textContent: "Back to English" });
  const name = $("#name"), hi = $("#hi"), h1 = name.parentNode, english = name.textContent;
  const breathe = () => new Promise((done) => setTimeout(done)); // lets the page answer between two heavy steps
  const world = await (await fetch("/assets/world/world.json")).json();
  await breathe();
  const { names } = world, fonts = new Map();
  // Is this page being read through Google Translate? Then he is already in that language.
  const seen = location.hostname.endsWith(".translate.goog") && new URLSearchParams(location.search).get("_x_tr_tl");
  const reading = seen && Object.keys(names).find((l) => (GOOGLE[l] || l) === seen);
  let turn = 0, shown = "en", landed = false;

  const font = (lang) => {
    const f = FONT[lang];
    if (!f) return Promise.resolve("");
    if (!fonts.has(f)) {
      const face = new FontFace(`Name ${f}`, `url(/assets/fonts/name-${f}.woff2)`, { weight: "700" });
      document.fonts.add(face);
      fonts.set(f, face.load().then(() => `"Name ${f}"`, () => ""));
    }
    return fonts.get(f);
  };

  // The old name sinks into the line, and the new one comes up out of it.
  async function say(lang, quick) {
    const n = names[lang], me = ++turn, face = await font(lang);
    if (me !== turn) return;
    const text = n.name || english, same = text === name.textContent && n.hello === hi.textContent;
    const move = (el, frames, ms) => (quick || calm.matches || same ? Promise.resolve() : el.animate(frames, { duration: ms, easing: "ease-in-out", fill: "both" }).finished);
    h1.classList.add("swap");
    hi.parentNode.classList.add("swap");
    await Promise.all([move(name, { transform: ["none", "translateY(105%)"] }, 230), move(hi, { transform: ["none", "translateY(110%)"] }, 200)]);
    if (me !== turn) return;
    shown = lang;
    for (const [el, t] of [[name, text], [hi, n.hello]]) {
      el.textContent = t;
      el.lang = TAG[lang] || lang;
      el.dir = RTL.includes(lang) ? "rtl" : "ltr";
      el.style.fontFamily = face && (el === hi || n.name) ? `${face}, "Anek Latin", sans-serif` : "";
    }
    name.style.fontSize = "";
    const fit = h1.clientWidth / name.offsetWidth;
    if (fit < 1) name.style.fontSize = `${fit * 0.995}em`;
    await Promise.all([move(name, { transform: ["translateY(105%)", "none"] }, 380), move(hi, { transform: ["translateY(110%)", "none"] }, 320)]);
    if (me === turn) {
      h1.classList.remove("swap");
      hi.parentNode.classList.remove("swap");
      for (const el of [name, hi]) for (const a of el.getAnimations()) a.cancel();
    }
  }

  const tag = (id, x, y, over) => {
    const p = world.countries.find((c) => c[0] === id);
    pin.hidden = !p;
    if (!p) return;
    if (pin.dataset.id !== id) {
      pin.dataset.id = id;
      pin.replaceChildren(flagImage(id, 30), p[1]);
    }
    pin.classList.toggle("over", over);
    pin.style.transform = `translate(calc(${x}px - 50%), calc(${y}px - 100% - 12px))`;
  };
  let globe = null;
  globe = new Globe($(".globe canvas"), world, {
    turn: (px) => man.stride(px),
    pick: (id) => choose(id),
    draw: () => { // the label, or the small engineer once he has landed, stays on its country
      const at = globe?.picked && globe.where(globe.picked);
      if (landed) me.hidden = !at;
      if (at && landed) small.at(...at);
      if (at && !landed) tag(globe.picked, at[0], at[1], false);
      else pin.hidden = true;
    },
    hover: (p, x, y) => {
      if (p && p.id !== globe.picked) tag(p.id, x, y, true);
      else globe.draw();
    },
  });

  async function show(id, lang) {
    new Image().src = flagOf(id);
    font(lang);
    landed = false;
    small.leave();
    const there = await globe.pick(id, calm.matches);
    if (!there || globe.picked !== id) return;
    landed = true;
    small.at(...globe.where(id));
    globe.draw();
    small.arrive();
    man.greet();
    await say(lang);
  }
  async function home() {
    landed = false;
    small.leave();
    input.value = chosen = "";
    extra.replaceChildren(hint);
    doors.replaceChildren();
    status.textContent = "";
    say("en");
    await globe.pick(null, calm.matches);
  }

  // ---- what stands in the box once a language is chosen
  let chosen = "";
  function tell(id, lang) {
    const [, country, langs] = world.countries.find((c) => c[0] === id), n = names[lang];
    chosen = input.value = n.country === id ? n.language : `${n.language}, ${country}`;
    bubble.textContent = `Here I am in ${n.language}`;
    const to = (path) => (lang === "en" ? path : `https://translate.google.com/translate?sl=en&tl=${GOOGLE[lang] || lang}&u=${encodeURIComponent(SITE + path)}`);
    const link = (text, path, main) => make("a", { className: main ? "btn main" : "btn", href: to(path) }, text, make("span", { className: "vh", textContent: ` in ${n.language}` }));
    const inside = (text, path, main) => make("a", { className: main ? "btn main" : "btn", href: path }, text);
    if (lang === reading) doors.replaceChildren(inside("My projects", "#projects", true), inside("My resume", `/resume/${location.search}`));
    else doors.replaceChildren(lang === "en" ? link("My projects", "#projects", true) : link("My website", "/", true), link("My resume", "/resume/"));
    status.textContent = `${n.language} chosen. Two links follow.`;
    const more = langs.map((l) => {
      const b = make("button", { type: "button", textContent: names[l].language });
      b.setAttribute("aria-pressed", String(l === lang));
      b.addEventListener("click", () => {
        tell(id, l);
        say(l);
        extra.querySelector("[aria-pressed=true]").focus({ preventScroll: true });
      });
      return b;
    });
    extra.replaceChildren(...(langs.length > 1 ? more : []), clear);
  }

  function choose(id, lang) {
    const c = world.countries.find((x) => x[0] === id);
    if (!c) return false;
    shut();
    tell(id, lang || c[2][0]);
    show(id, lang || c[2][0]);
    return c;
  }

  // ---- the search box: every language, and every country, by any name people use
  const rows = [
    ...Object.entries(names).map(([l, n]) => ({ id: n.country, lang: l, name: n.language, side: l === "en" ? "" : n.native, sideLang: TAG[l] || l, words: plain(`${n.language} ${n.native} ${n.also || ""}`) })).sort((a, b) => a.name.localeCompare(b.name)),
    ...world.countries.map(([id, name, langs]) => ({ id, lang: langs[0], name, side: names[langs[0]].language, words: plain(`${name} ${ALSO[id] || ""}`), country: true })),
  ];
  const search = (q) => {
    const t = plain(q.trim());
    if (!t) return rows.filter((r) => !r.country);
    const rank = (r) => (r.words.startsWith(t) ? 0 : r.words.includes(` ${t}`) ? 1 : r.words.includes(t) && t.length > 2 ? 2 : 9);
    return rows.map((r) => [rank(r), r]).filter((x) => x[0] < 9).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  };
  let at = -1, found = [];
  const mark = (n) => {
    list.children[at]?.setAttribute("aria-selected", "false");
    at = n;
    const o = list.children[at];
    if (!o || !found.length) return input.removeAttribute("aria-activedescendant");
    o.setAttribute("aria-selected", "true");
    input.setAttribute("aria-activedescendant", o.id);
    if (o.offsetTop < list.scrollTop) list.scrollTop = o.offsetTop;
    else if (o.offsetTop + o.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = o.offsetTop + o.offsetHeight - list.clientHeight;
  };
  function open(q = "") {
    found = search(q);
    at = -1;
    list.replaceChildren(...found.map((r, n) => {
      const o = make("li", { id: `l${n}` }, Object.assign(flagImage(r.id, 30), { loading: "lazy" }), make("b", { textContent: r.name }));
      if (r.side) o.append(make("span", { textContent: r.side, lang: r.sideLang || "en" }));
      o.setAttribute("role", "option");
      o.setAttribute("aria-selected", "false");
      return o;
    }));
    if (!found.length) {
      const o = make("li", { className: "none", textContent: "Nothing found. Try a country, such as Brazil." });
      o.setAttribute("role", "option");
      o.setAttribute("aria-disabled", "true");
      o.setAttribute("aria-selected", "false");
      list.append(o);
    }
    list.hidden = false;
    list.scrollTop = 0;
    input.setAttribute("aria-expanded", "true");
    // it opens upwards when there is more room there
    const r = input.getBoundingClientRect(), high = visualViewport?.height || innerHeight, below = high - r.bottom - 12, above = r.top - 12, up = below < 260 && above > below;
    list.classList.toggle("up", up);
    list.style.maxHeight = `${Math.max(140, Math.min(330, up ? above : below))}px`;
    const now = found.findIndex((x) => chosen && x.lang === shown);
    if (q.trim() && found.length) mark(0);
    else if (now >= 0) mark(now);
  }
  function shut() {
    list.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
  }
  const take = (n) => {
    if (!found[n]) return;
    choose(found[n].id, found[n].lang);
    if (matchMedia("(pointer: coarse)").matches) input.blur(); // puts the phone's keyboard away
    const r = $(".ball").getBoundingClientRect();
    if (r.top < 90 || r.bottom > innerHeight) $(".globe").scrollIntoView({ block: "center", behavior: calm.matches ? "auto" : "smooth" });
  };
  input.addEventListener("focus", () => input.select());
  input.addEventListener("click", () => list.hidden && open());
  input.addEventListener("input", () => open(input.value));
  input.addEventListener("keydown", (e) => {
    const n = found.length;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (list.hidden) return open();
      if (n) mark(e.key === "ArrowDown" ? (at + 1) % n : (at - 1 + n) % n);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (!list.hidden && at >= 0) take(at);
    } else if (e.key === "Escape") {
      if (!list.hidden) shut();
      input.value = chosen;
    }
  });
  input.addEventListener("blur", () => {
    shut();
    if (!input.value.trim() && chosen && !reading) home();
    else input.value = chosen;
  });
  list.addEventListener("pointerdown", (e) => e.pointerType === "mouse" && e.preventDefault()); // the box keeps the focus
  list.addEventListener("mousedown", (e) => e.preventDefault());
  list.addEventListener("click", (e) => {
    const o = e.target.closest("li");
    if (o) take([...list.children].indexOf(o));
  });
  clear.addEventListener("click", () => {
    if (reading) return location.assign(SITE);
    home();
    input.focus({ preventScroll: true });
  });
  addEventListener("resize", () => say(shown, true));

  // When the page opens he lands on the line, and the world turns under him until Dhaka is in front. Everything stays in English.
  await breathe();
  if (calm.matches) {
    globe.centre = [90.4, 18];
    globe.draw();
    if (reading) choose(names[reading].country, reading);
  } else {
    globe.centre = [20, 20];
    globe.draw();
    man.land().then(() => {
      if (reading) choose(names[reading].country, reading);
      else if (!globe.picked && !globe.moving) globe.pick(null);
    });
  }
  if (reading) say(reading, true);

  return {
    find: (q) => {
      const r = search(q)[0];
      return r && world.countries.find((c) => c[0] === r.id);
    },
    choose,
    names,
  };
}
