// The globe in the hero: press a country and his name turns into its language.
import { Globe } from "./globe.js";

const $ = (s) => document.querySelector(s);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
// which small font draws which language (see assets/fonts)
const FONT = { bn: "bengali", hi: "devanagari", ne: "devanagari", ur: "arabic", fa: "arabic", ar: "arabic", he: "hebrew", ru: "cyrillic", uk: "cyrillic", be: "cyrillic", bg: "cyrillic", sr: "cyrillic", mk: "cyrillic", kk: "cyrillic", ky: "cyrillic", tg: "cyrillic", mn: "cyrillic", el: "greek", ka: "georgian", hy: "armenian", zh: "sc", zht: "tc", ja: "jp", ko: "kr", th: "thai", lo: "lao", km: "khmer", my: "myanmar", am: "ethiopic", ti: "ethiopic", si: "sinhala", ta: "tamil" };
const RTL = ["ur", "fa", "ar", "he"];
// what Google Translate and the lang attribute call them, where that differs
const GOOGLE = { zh: "zh-CN", zht: "zh-TW", he: "iw", cnr: "sr" }, TAG = { zh: "zh-Hans", zht: "zh-Hant", cnr: "sr-Latn-ME" };
const flagOf = (id) => `/assets/flags/${id.toLowerCase()}.svg`;

export async function hello(man, calm) {
  const box = $(".globe"), select = $("#country"), answer = $(".answer"), pin = $(".pin");
  const name = $("#name"), hi = $("#hi"), h1 = name.parentNode, english = name.textContent;
  const breathe = () => new Promise((done) => setTimeout(done)); // lets the page answer between two heavy steps
  const world = await (await fetch("/assets/world/world.json")).json();
  await breathe();
  const { names } = world, fonts = new Map();
  let live = false, turn = 0, shown = "en";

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
      const f = new Image(30, 20);
      f.src = flagOf(id);
      f.alt = "";
      pin.replaceChildren(f, p[1]);
    }
    pin.classList.toggle("over", over);
    pin.style.transform = `translate(calc(${x}px - 50%), calc(${y}px - 100% - 12px))`;
  };
  let globe = null;
  globe = new Globe($(".globe canvas"), world, {
    turn: (px) => man.stride(px),
    touch: () => (live = false),
    pick: (id) => choose(id),
    draw: () => {
      const at = globe?.picked && globe.where(globe.picked);
      if (at) tag(globe.picked, at[0], at[1], false);
      else pin.hidden = true;
    },
    hover: (p, x, y) => {
      if (p && p.id !== globe.picked) tag(p.id, x, y, true);
      else globe.draw();
    },
  });

  async function show(id, lang, quick) {
    new Image().src = flagOf(id);
    font(lang);
    const there = await globe.pick(id, quick || calm.matches);
    if (!there || globe.picked !== id) return;
    man.flag(flagOf(id));
    await say(lang, quick);
  }
  async function home() {
    man.flag(null);
    say("en");
    await globe.pick(null, calm.matches);
  }

  function tell(id, lang) {
    const [, country, langs] = world.countries.find((c) => c[0] === id), n = names[lang];
    const line = document.createElement("p"), flag = new Image(36, 24), more = document.createElement("p");
    flag.src = flagOf(id);
    flag.alt = `Flag of ${country}`;
    line.append(flag, ` “Hello, I’m Ishmam Ahmed” in ${n.language}.`);
    if (langs.length > 1) {
      more.className = "langs";
      for (const l of langs) {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = names[l].language;
        b.setAttribute("aria-pressed", String(l === lang));
        b.addEventListener("click", () => { tell(id, l); say(l); });
        more.append(b);
      }
    }
    const last = document.createElement("p"), back = document.createElement("button");
    last.className = "after";
    if (lang !== "en") {
      const a = document.createElement("a");
      a.href = `https://translate.google.com/translate?sl=en&tl=${GOOGLE[lang] || lang}&u=${encodeURIComponent("https://ishmam0ahmed.github.io/")}`;
      a.textContent = `Read this site in ${n.language}`;
      a.rel = "noopener";
      last.append(a);
    }
    back.type = "button";
    back.textContent = "Back to English";
    back.addEventListener("click", () => {
      select.value = "";
      answer.replaceChildren();
      home();
      select.focus({ preventScroll: true });
    });
    last.append(back);
    answer.replaceChildren(line, ...(langs.length > 1 ? [more] : []), last);
  }

  function choose(id) {
    live = false;
    const c = world.countries.find((x) => x[0] === id);
    if (!c) return false;
    select.value = id;
    tell(id, c[2][0]);
    show(id, c[2][0]);
    return c;
  }
  select.addEventListener("change", () => (select.value ? choose(select.value) : (answer.replaceChildren(), home())));
  addEventListener("resize", () => say(shown, true));

  // A short tour when the page opens: the visitor's own language if it isn't English, otherwise Japanese.
  async function tour() {
    let id = "JP";
    try {
      const l = new Intl.Locale(navigator.language).maximize(), c = world.countries.find((x) => x[0] === l.region);
      if (c && l.language !== "en" && l.language !== "bn" && c[2][0] !== "en") id = c[0];
    } catch {}
    live = true;
    globe.centre = [-60, 20];
    globe.draw();
    await man.land();
    if (!live) return;
    await wait(200);
    if (!live) return;
    await show(id, world.countries.find((x) => x[0] === id)[2][0]);
    await wait(1500);
    if (!live) return;
    await home();
    if (!live) return;
    live = false;
    man.perform(2);
  }
  await breathe();
  if (calm.matches) {
    globe.centre = [90.4, 18];
    globe.draw();
  } else tour();

  return {
    find: (q) => {
      const t = q.toLowerCase();
      return world.countries.find((c) => c[1].toLowerCase() === t) || world.countries.find((c) => c[1].toLowerCase().startsWith(t)) || world.countries.find((c) => c[2].some((l) => names[l].language.toLowerCase() === t));
    },
    choose,
    names,
  };
}
