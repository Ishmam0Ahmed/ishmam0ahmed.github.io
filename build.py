"""Builds the website from data/, case-studies/ and assets/ into _site/.

    python3 build.py            build
    python3 build.py --serve    build, then open http://localhost:8000

Needs only Python 3.9 or newer, no packages. GitHub runs it for you after every
change (see .github/workflows/deploy.yml). If a data file has a mistake, the
build stops with a message that says where, and the live site stays as it was.
"""
import html
import json
import re
import shutil
import sys
from datetime import date
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "_site"
CATEGORIES = ["ML", "NLP", "CV", "Analytics", "Software"]


class DataError(Exception):
    pass


def load(name):
    path = ROOT / "data" / name
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        raise DataError(
            f"data/{name}, line {e.lineno}: {e.msg}. "
            "Look at that line and the one above it for a missing comma, a missing quote, "
            "or an extra comma before a closing bracket."
        )


def esc(s):
    return html.escape(str(s), quote=True)


# ---------------------------------------------------------------- checking

def number(text):
    m = re.search(r"-?\d[\d,]*\.?\d*", str(text))
    if not m:
        raise DataError(f'"{text}" needs a number in it')
    return float(m.group().replace(",", ""))


def check(projects, skills, profile):
    seen = set()
    for i, p in enumerate(projects, 1):
        who = f'data/projects.json, project {i} ("{p.get("name", "no name")}")'
        for key in ("id", "name", "category", "short", "code"):
            if not p.get(key):
                raise DataError(f'{who}: "{key}" is missing')
        if not re.fullmatch(r"[a-z0-9-]+", p["id"]):
            raise DataError(f'{who}: "id" may hold only small letters, digits and hyphens')
        if p["id"] in seen:
            raise DataError(f'{who}: another project already uses the id "{p["id"]}"')
        seen.add(p["id"])
        if p["category"] not in CATEGORIES:
            raise DataError(f'{who}: "category" must be one of {", ".join(CATEGORIES)}')
        if p.get("featured"):
            for key in ("summary", "metric"):
                if not p.get(key):
                    raise DataError(f'{who}: a featured project needs "{key}"')
        for m in ([p["metric"]] if p.get("metric") else []) + p.get("results", []):
            for key in ("label", "before", "after", "scale"):
                if key not in m:
                    raise DataError(f'{who}: a metric or result has no "{key}"')
            if len(m["scale"]) != 2 or m["scale"][0] == m["scale"][1]:
                raise DataError(f'{who}: "scale" needs two different numbers, worst first, then best')
        if p.get("image") and not (ROOT / p["image"].lstrip("/")).exists():
            raise DataError(f'{who}: the image {p["image"]} is not in the repository')
    for key in ("resume", "photo"):
        if profile.get(key) and not (ROOT / profile[key].lstrip("/")).exists():
            raise DataError(f'data/profile.json: the file {profile[key]} is not in the repository')


# ---------------------------------------------------------------- small Markdown

def inline(s):
    s = esc(s)
    s = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", r'<a href="\2">\1</a>', s)
    s = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s)
    s = re.sub(r"\*(.+?)\*", r"<em>\1</em>", s)
    s = re.sub(r"`(.+?)`", r"<code>\1</code>", s)
    return s


def image_size(src):
    """Width and height of a local WebP or PNG, so the page doesn't jump while loading."""
    f = ROOT / src.lstrip("/")
    if not f.exists():
        raise DataError(f"the image {src} is not in the repository")
    b = f.read_bytes()[:32]
    if b[:8] == b"\x89PNG\r\n\x1a\n":
        return int.from_bytes(b[16:20], "big"), int.from_bytes(b[20:24], "big")
    if b[8:16] == b"WEBPVP8 ":
        return int.from_bytes(b[26:28], "little") & 0x3FFF, int.from_bytes(b[28:30], "little") & 0x3FFF
    if b[8:16] == b"WEBPVP8L":
        n = int.from_bytes(b[21:25], "little")
        return (n & 0x3FFF) + 1, ((n >> 14) & 0x3FFF) + 1
    if b[8:16] == b"WEBPVP8X":
        return int.from_bytes(b[24:27], "little") + 1, int.from_bytes(b[27:30], "little") + 1
    return None


def img(src, alt, cls="", lazy=True, sizes=""):
    size = image_size(src)
    small = src.replace(".webp", "-800.webp")
    srcset = f' srcset="{esc(small)} 800w, {esc(src)} {size[0]}w" sizes="{sizes}"' if sizes and size and (ROOT / small.lstrip("/")).exists() and small != src else ""
    dims = f' width="{size[0]}" height="{size[1]}"' if size else ""
    return f'<img src="{esc(src)}" alt="{esc(alt)}"{srcset}{dims}{f" class={chr(34)}{cls}{chr(34)}" if cls else ""}{" loading=lazy" if lazy else ""} decoding="async">'


def markdown(text):
    """Sections (## Heading) with paragraphs, lists, links, bold, italics and images."""
    sections = []
    fig = 1  # Fig. 1 is the picture at the top
    for part in re.split(r"^## ", text, flags=re.M)[1:]:
        head, _, body = part.partition("\n")
        out = []
        figures = []
        for block in re.split(r"\n\s*\n", body.strip()):
            block = block.strip()
            if not block:
                continue
            m = re.fullmatch(r"!\[([^\]]*)\]\(([^)]+)\)", block)
            if m:
                fig += 1
                figures.append(f'<figure>{img(m[2], "")}<figcaption><b>Fig. {fig}</b> {inline(m[1].rstrip("."))}.</figcaption></figure>')
            elif re.match(r"\d+\. ", block):
                items = re.split(r"\n?^\d+\. ", block, flags=re.M)[1:]
                out.append("<ol>" + "".join(f"<li>{inline(x.strip())}</li>" for x in items) + "</ol>")
            elif re.match(r"[-*] ", block):
                items = re.split(r"\n?^[-*] ", block, flags=re.M)[1:]
                out.append("<ul>" + "".join(f"<li>{inline(x.strip())}</li>" for x in items) + "</ul>")
            else:
                out.append(f"<p>{inline(' '.join(block.split()))}</p>")
        sections.append((head.strip(), "\n".join(out), "\n".join(figures)))
    return sections


# ---------------------------------------------------------------- pieces

def plot(m, names=None, small=False):
    lo, hi = m["scale"]
    a, b = ((number(m[k]) - lo) / (hi - lo) * 100 for k in ("before", "after"))
    for v in (a, b):
        if not -0.01 <= v <= 100.01:
            raise DataError(f'"{m["label"]}": {m["before"]} or {m["after"]} is outside the scale {m["scale"]}')
    base = m.get("beforeName") or (names[0] if names else "before")
    alt = f'{m["label"]}: {m["after"]}, against {m["before"]} ({base})'
    left, width = min(a, b), abs(b - a)
    name = "" if small else f' {esc(m.get("beforeName", ""))}'
    return f'''<div class="plot{" small" if small else ""}">
<p class="plot-label">{esc(m["label"])}</p>
<div class="stage" role="img" aria-label="{esc(alt)}" data-a="{a:.2f}" data-b="{b:.2f}" style="--a:{a:.2f}%;--b:{b:.2f}%;--l:{left:.2f}%;--w:{width:.2f}%">
<span class="axis"></span><span class="trail"></span><span class="ring"></span><span class="dot"></span>
<span class="sign">{esc(m["after"])}</span>
<span class="base"><b>{esc(m["before"])}</b>{name}</span>
</div>
</div>'''


RESUME = {"id": "resume", "name": "Resume"}


def sheets(projects):
    """Every page is a numbered sheet: the home page is 1, then the projects in order, then the resume."""
    return [None] + [p for p in projects if study_url(p)] + [RESUME]


def title_block(profile, projects, p=None):
    """The box in the corner of an engineering drawing."""
    s = sheets(projects)
    n = s.index(p) if p in s else 0
    nxt = s[(n + 1) % len(s)]
    after = f'<a href="{study_url(nxt) or "/resume/"}">{esc(nxt["name"])}</a>' if nxt else '<a href="/">Home</a>'
    today = date.today()
    cells = [("Drawn by", esc(profile["name"])), ("Title", esc(p["name"]) if p else "Portfolio"), ("Sheet", f"{n + 1} of {len(s)}"),
             ("Revised", f"{today.day} {today:%B %Y}"), ("Next sheet", after)]
    return '<dl class="titleblock">' + "".join(f"<div><dt>{k}</dt><dd>{v}</dd></div>" for k, v in cells) + "</dl>"


def track(stops):
    """The menu that follows the reader. The engineer walks along it."""
    items = "".join(f'<li{" class=more" if len(x) > 2 else ""}><a href="#{x[0]}">{esc(x[1])}</a></li>' for x in stops)
    wide = sum(len(x) > 2 for x in stops)
    return f'''<nav class="track" aria-label="On this page" hidden><div class="wrap"><div class="trackline"><div class="rule"></div><ol style="--n:{len(stops)};--m:{len(stops) - wide}">{items}</ol></div></div></nav>
'''


def head(profile, title, description, path, og, extra=""):
    site = profile["siteUrl"].rstrip("/")
    og_file = f"/assets/og/{og}.png"
    if not (ROOT / og_file.lstrip("/")).exists():
        og_file = "/assets/og/home.png"
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(description)}">
<link rel="canonical" href="{site}{path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{esc(profile["name"])}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(description)}">
<meta property="og:url" content="{site}{path}">
<meta property="og:image" content="{site}{og_file}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#F3F7F4" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0C2C50" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/assets/images/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/images/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/anek-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/style.css">
<script>(function(d){{d.classList.add("js");try{{var t=localStorage.getItem("theme");if(t)d.dataset.theme=t}}catch(e){{}}}})(document.documentElement)</script>
<script type="module" src="/assets/js/site.js"></script>
{extra}</head>
<body>
<a class="skip" href="#main">Skip to the content</a>
'''


def nav(profile, home):
    p = "" if home else "/"
    who = "" if home else f'<a class="who notranslate" translate="no" href="/">{esc(profile["name"])}</a>'
    return f'''<header class="top wrap">
<nav aria-label="Main">{who}<a class="wide-only" href="{p}#about">About</a><a href="{p}#projects">Projects</a><a href="{p}#skills">Skills</a><a href="{p}#experience">Experience</a><a href="{p}#contact">Contact</a></nav>
<button type="button" class="theme" hidden>Blueprint</button>
</header>
'''


def contact(profile, projects, p=None):
    social = "".join(f'<li><a href="{esc(profile[k])}">{n}</a></li>' for k, n in (("facebook", "Facebook"), ("instagram", "Instagram")) if profile.get(k))
    return f'''<footer id="contact" class="contact wrap">
<h2 class="onrule">Let’s talk</h2>
<div class="rule"><span class="sitter" aria-hidden="true"></span></div>
{f'<p class="say">{esc(profile["contactLine"])}</p>' if profile.get("contactLine") else ""}
<p class="cta"><a class="btn main" href="mailto:{esc(profile["email"])}">Email me</a></p>
<p class="email"><span id="address" class="notranslate" translate="no">{esc(profile["email"])}</span> <button type="button" class="copy" hidden>Copy address</button></p>
<ul class="links">
<li><a href="{esc(profile["linkedin"])}">LinkedIn</a></li>
<li><a href="{esc(profile["github"])}">GitHub</a></li>
<li><a href="/resume/">Resume</a></li>
{social}
</ul>
{title_block(profile, projects, p)}
</footer>
</body>
</html>
'''


def study_url(p):
    return f'/projects/{p["id"]}/' if (ROOT / "case-studies" / f'{p["id"]}.md').exists() else None


def links(p, study=True):
    out = []
    name = esc(p["name"])
    if study and study_url(p):
        out.append(f'<a href="{study_url(p)}">Case study<span class="vh"> of {name}</span></a>')
    if p.get("demo"):
        out.append(f'<a href="{esc(p["demo"])}">Live demo<span class="vh"> of {name}</span></a>')
    out.append(f'<a href="{esc(p["code"])}">Code<span class="vh"> of {name}</span></a>')
    return "".join(out)


def process(profile, projects):
    """How I build: the steps he walks through."""
    steps = profile.get("process")
    if not steps:
        return ""
    by = {p["id"]: p for p in projects}
    buttons, details = [], []
    for i, x in enumerate(steps, 1):
        p = by.get(x.get("project"))
        if x.get("project") and not p:
            raise DataError(f'data/profile.json, process step {i}: there is no project with the id "{x["project"]}"')
        proof = f' <a href="{esc(study_url(p) or p["code"])}">See it in {esc(p["name"])}</a>' if p else ""
        buttons.append(f'<li><button type="button" class="step" data-tool="{esc(x["tool"])}" aria-controls="step{i}"><b>{i}</b><span>{esc(x["title"])}</span></button></li>')
        details.append(f'<div class="detail" id="step{i}"><h3>{esc(x["title"])}</h3><p>{esc(x["text"])}{proof}</p></div>')
    return f'''
<section class="wrap block process" aria-labelledby="how">
<h2 id="how">How I build a model</h2>
<div class="buildline"><div class="rule"></div><ol class="steps" style="--n:{len(steps)}">{"".join(buttons)}</ol></div>
<div class="details" aria-live="polite">{"".join(details)}</div>
<button type="button" class="btn nextstep" hidden>Next step</button>
</section>'''


def facts(profile):
    """What a recruiter wants to know first."""
    cells = "".join(f"<div><dt>{esc(k)}</dt><dd>{esc(v)}</dd></div>" for k, v in profile.get("facts", []))
    return f'<dl class="glance">{cells}</dl>' if cells else ""


def write_to(profile, subject):
    return f'mailto:{esc(profile["email"])}?subject={quote(subject)}'


def hello():
    """The box under the globe. The languages are in data/names.json, and assets/js/hello.js fills the list."""
    return '''<div class="tongue"><label for="language">View my work in your language</label>
<div class="combo"><input id="language" type="text" role="combobox" aria-expanded="false" aria-controls="languages" aria-autocomplete="list" placeholder="Search a language or country" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go">
<ul id="languages" role="listbox" aria-label="Languages and countries" hidden></ul></div>
<p class="doors"></p><p class="vh" id="chosen" role="status"></p>
<div class="extra"><p class="soft">Or turn the globe and press a country.</p></div></div>'''


def roles(profile, projects):
    """What a recruiter is hiring for, and the projects that answer it."""
    items = profile.get("roles")
    if not items:
        return ""
    by = {p["id"]: p for p in projects}
    buttons, panels = [], []
    for i, x in enumerate(items, 1):
        proof = []
        for pid, text in x["proof"]:
            if pid not in by:
                raise DataError(f'data/profile.json, role "{x["role"]}": there is no project with the id "{pid}"')
            p = by[pid]
            proof.append(f'<li><a href="{esc(study_url(p) or p["code"])}">{esc(p["name"])}</a><p class="soft">{esc(text)}</p></li>')
        buttons.append(f'<li><button type="button" class="role" data-tool="{esc(x["tool"])}" aria-controls="role{i}">{esc(x["role"])}</button></li>')
        panels.append(f'<div class="rolepanel" id="role{i}"><h3 class="onlyplain">{esc(x["role"])}</h3><p class="pitch">{esc(x["pitch"])}</p><ul class="proof">{"".join(proof)}</ul><p class="soft">Tools: {esc(", ".join(x["skills"]))}.</p><p class="acts"><a href="{write_to(profile, x["role"] + " role")}">Email me about this role</a><a href="/resume/">Read my resume</a></p></div>')
    return f'''
<section id="roles" class="wrap block" aria-labelledby="hiring">
<h2 id="hiring">What are you hiring for?</h2>
<div class="rolegrid"><ul class="rolelist">{"".join(buttons)}</ul><div class="rolepanels" aria-live="polite">{"".join(panels)}</div></div>
</section>'''


def more_link(x):
    return f' <a href="{esc(x["link"]["url"])}">{esc(x["link"]["text"])}</a>' if x.get("link") else ""


def hobbies(profile):
    items = profile.get("hobbies")
    if not items:
        return ""
    rows = "".join(f'<li><h3>{esc(h["title"])}</h3><p class="soft">{esc(h["text"])}{more_link(h)}</p></li>' for h in items)
    return f'''
<section class="wrap block hobbies" aria-labelledby="off">
<h2 id="off">Away from the screen</h2>
<div class="road"><button type="button" class="rider" aria-label="Ishmam riding a bicycle with a trophy. Press for another lap." hidden></button><div class="rule"></div></div>
<ul class="hangers">{rows}</ul>
</section>'''


def when(job):
    return f', {esc(job["when"])}' if job.get("when") else ""


def experience(profile):
    jobs = profile.get("experience")
    if not jobs:
        return ""
    rows = "".join(
        f'<li><h3>{esc(j["role"])}</h3><p class="place">{esc(j["place"])}{when(j)}</p>'
        + (f'<p class="soft">{esc(j["text"])}{more_link(j)}</p>' if j.get("text") else "") + "</li>" for j in jobs)
    return f'''
<section id="experience" class="wrap block experience">
<div>
<h2>Teaching, and a camera</h2>
<ul class="jobs">{rows}</ul>
</div>
<div class="studio"><button type="button" class="photographer" aria-label="Engineer holding a camera. Press to take a picture." hidden></button><div class="rule"></div></div>
</section>'''


def terminal(profile, skills, projects):
    data = {
        "projects": [{"id": p["id"], "name": p["name"], "cat": p["category"], "short": p["short"], "url": study_url(p) or p["code"], "demo": p.get("demo"), "code": p["code"]} for p in projects],
        "skills": [[g["group"], g["skills"]] for g in skills],
        "experience": [[j["role"], j["place"]] for j in profile.get("experience", [])],
        "contact": {k: profile[k] for k in ("email", "linkedin", "github", "resume")},
        "gate": load("quality-gate.json"),
    }
    blob = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    chips = "".join(f'<button type="button" data-run="{c}">{c}</button>' for c in ("projects", "test", "hello japan", "skills", "jump", "help"))
    return f'''
<section class="wrap block termblock" aria-labelledby="term">
<h2 id="term">Or ask the terminal</h2>
<p class="soft lead">Type a command or press one. <b>test</b> shows two of my credit models at their quality gate, with three of its six checks.</p>
<div class="terminal">
<div class="screen" role="log" aria-label="Terminal output" tabindex="0"></div>
<form class="prompt"><label for="command">ishmam $</label><input id="command" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"></form>
</div>
<div class="filters runs" role="group" aria-label="Commands">{chips}</div>
<script type="application/json" id="terminal-data">{blob}</script>
</section>'''


# ---------------------------------------------------------------- pages

def home(profile, skills, projects):
    person = {
        "@context": "https://schema.org", "@type": "Person", "name": profile["name"],
        "jobTitle": "AI and machine learning engineer", "email": profile["email"], "url": profile["siteUrl"],
        "image": profile["siteUrl"] + profile["photo"], "description": profile["seoDescription"],
        "sameAs": [profile[k] for k in ("linkedin", "github", "facebook", "instagram") if profile.get(k)],
        "alumniOf": {"@type": "CollegeOrUniversity", "name": "East West University"},
        "knowsAbout": [s for g in skills for s in g["skills"]][:20],
    }
    ld = '<script type="application/ld+json">' + json.dumps(person, ensure_ascii=False).replace("</", "<\\/") + "</script>\n"
    featured = [p for p in projects if p.get("featured")]
    words = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"]
    count = words[len(featured)] if len(featured) < len(words) else str(len(featured))

    rows = []
    for p in featured:
        target = study_url(p) or p.get("demo") or p["code"]
        shot = f'<a class="shot" href="{esc(target)}" tabindex="-1" aria-hidden="true">{img(p["image"], "", sizes="(max-width: 900px) 92vw, 540px")}</a>' if p.get("image") else ""
        rows.append(f'''<article class="feature">
{shot}
<div>
<h3>{esc(p["name"])}</h3>
<p class="soft">{esc(p["summary"])}</p>
{plot(p["metric"])}
<p class="acts">{links(p)}</p>
</div>
</article>''')

    listing = []
    for p in projects:
        title = esc(p["name"])
        if study_url(p):
            title = f'<a href="{study_url(p)}">{title}</a>'
        thumb = f'/assets/thumbs/{p["id"]}.webp'
        if not (ROOT / thumb.lstrip("/")).exists():
            thumb = p.get("image")
        picture = img(thumb, "") if thumb else f'<span class="noimg">{esc(p["name"])}</span>'
        target = study_url(p) or p.get("demo") or p["code"]
        listing.append(f'''<li data-cat="{esc(p["category"])}" id="p-{p["id"]}">
<a class="thumb" href="{esc(target)}" tabindex="-1" aria-hidden="true">{picture}</a>
<div>
<h3>{title}</h3>
<p class="soft">{esc(p["short"])}</p>
<p class="acts">{links(p, study=False)}</p>
</div>
</li>''')
    used = [c for c in CATEGORIES if any(p["category"] == c for p in projects)]
    chips = "".join(f'<button type="button" data-filter="{c}" aria-pressed="{"true" if c == "All" else "false"}">{c} <span class="n">{len(projects) if c == "All" else sum(p["category"] == c for p in projects)}</span></button>' for c in ["All"] + used)

    groups = []
    for g in skills:
        tags = []
        for s in g["skills"]:
            where = [p for p in projects if s in p.get("tools", [])]
            if where:
                data = esc(json.dumps([[p["name"], study_url(p) or p.get("demo") or p["code"]] for p in where], ensure_ascii=False))
                tags.append(f'<li><button type="button" class="tag" aria-expanded="false" data-where="{data}">{esc(s)}<span class="vh">, used in </span><span class="n">{len(where)}</span><span class="vh"> {"project" if len(where) == 1 else "projects"}</span></button></li>')
            else:
                tags.append(f'<li><span class="tag plain">{esc(s)}</span></li>')
        groups.append(f'<div class="skillgroup"><h3>{esc(g["group"])}</h3><ul class="tags">{"".join(tags)}</ul><p class="where" aria-live="polite"></p></div>')

    about = "".join(f'<div><h3>{esc(a["title"])}</h3><p class="soft">{esc(a["text"])}</p></div>' for a in profile["about"])
    education = "".join(f'<li><p class="when">{esc(e["when"])}</p><div><h3>{esc(e["place"])}</h3><p class="soft">{esc(e["text"])}</p></div></li>' for e in profile["education"])
    return head(profile, profile["seoTitle"], profile["seoDescription"], "/", "home", ld) + nav(profile, True) + track([("about", "About"), ("roles", "Roles", 1), ("projects", "Projects"), ("how", "How I build", 1), ("all", f"All {len(projects)}", 1), ("skills", "Skills"), ("experience", "Experience"), ("contact", "Contact")]) + f'''<main id="main">
<section class="hero wrap">
<div class="name"><p class="hi" aria-hidden="true"><span id="hi" class="notranslate" translate="no">Hello, I’m</span></p><h1 class="onrule"><span id="name" class="notranslate" translate="no">{esc(profile["name"])}</span></h1></div>
<div class="man"><button type="button" class="engineer" id="engineer" aria-label="Engineer holding the flag of Bangladesh. Press to make him jump and juggle." hidden></button><button type="button" class="still" aria-pressed="false" aria-label="Pause the engineer"><i></i></button></div>
<div class="rule"></div>
<p class="say">{esc(profile["headline"])}</p>
<div class="intro">
<p class="soft">{esc(profile["intro"])}</p>
<p class="cta"><a class="btn main" href="#projects">See projects</a><a class="btn" href="{esc(profile["resume"])}" download>Download resume</a><a class="plainlink" href="#contact">Contact me</a></p>
{facts(profile)}
</div>
<div class="globe"><div class="ball"><canvas role="img" aria-label="A globe. The box below it, “View my work in your language”, does the same without it."></canvas><span class="pin" hidden></span><div class="me" aria-hidden="true" hidden><p></p></div></div>
{hello()}</div>
</section>

<section id="about" class="wrap block about">
{img(profile["photo"], profile["photoAlt"], "photo", lazy=False)}
<div>
<h2>Education</h2>
<ol class="edu">{education}</ol>
<div class="facts">{about}</div>
</div>
</section>
{roles(profile, projects)}

<section id="projects" class="wrap block">
<h2 class="big">{count} projects, and what they had to beat</h2>
<p class="key soft"><span><i class="k-ring"></i>the baseline</span><span><i class="k-dot"></i>my result</span><span>Further right is better. Each line has its own scale.</span></p>
<div class="features">
{chr(10).join(rows)}
</div>
</section>
{process(profile, projects)}

<section class="wrap block" aria-labelledby="all">
<h2 id="all">Everything I’ve built</h2>
<p class="soft lead">{len(projects)} projects, each with its code{" and a live demo" if all(p.get("demo") for p in projects) else ""}.</p>
<div class="filters" role="group" aria-label="Filter projects">{chips}</div>
<ul class="all">
{chr(10).join(listing)}
</ul>
</section>

<section id="skills" class="wrap block">
<h2>What I work with</h2>
<p class="soft lead press">Press a skill to see the projects that use it.</p>
{chr(10).join(groups)}
</section>
{terminal(profile, skills, projects)}
{experience(profile)}
{hobbies(profile)}
</main>
''' + contact(profile, projects)


def scorecard_widget():
    data = load("scorecard.json")
    sliders = "".join(
        f'<div class="slider"><label for="s{i}">{esc(f["name"])}</label><output for="s{i}">{esc(f["bins"][f["start"]]["t"])}</output>'
        f'<input id="s{i}" type="range" min="0" max="{len(f["bins"]) - 1}" step="1" value="{f["start"]}"></div>'
        for i, f in enumerate(data["features"]))
    blob = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    return f'''<section class="widget" aria-labelledby="score">
<h2 id="score">Score an applicant</h2>
<div>
<p>These are the real points from the project’s scorecard. Four of its twelve lines are here; the other eight stay at a typical applicant’s value.</p>
<div class="stage moving" id="score-stage" aria-hidden="true"><span class="axis"></span><span class="trail"></span><span class="ring"></span><span class="dot"></span><span class="sign">585</span><span class="base"><b>538</b> cut-off</span></div>
<p class="verdict" id="verdict" role="status"></p>
<div class="sliders">{sliders}</div>
</div>
<script type="application/json" id="scorecard">{blob}</script>
</section>'''


def study(profile, p, projects):
    text = (ROOT / "case-studies" / f'{p["id"]}.md').read_text(encoding="utf-8")
    parts = []
    names = p.get("resultNames", ["before", "after"])
    result = ""
    if p.get("results"):
        rows = "".join(plot(r, names, small=True) for r in p["results"])
        result = f'''<section class="result" id="result"><div class="part"><h2>Result</h2>
<p class="key soft"><span><i class="k-ring"></i>{esc(names[0])}</span><span><i class="k-dot"></i>{esc(names[1])}</span><span>Further right is better.</span></p></div>
<div class="rows">{rows}</div></section>'''
    widget = scorecard_widget() if p.get("widget") == "scorecard" else ""
    placed = False
    stops = []
    for title, body, figures in markdown(text):
        if title.lower().startswith("what i learned") and not placed:
            if result:
                stops.append(("result", "Result"))
            parts.append(result + widget)
            placed = True
        slug = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
        if slug not in [x[0] for x in stops]:
            stops.append((slug, title))
        parts.append(f'<section class="part" id="{slug}"><h2>{esc(title)}</h2><div class="prose">{body}</div></section>{figures}')
    if not placed:
        parts.append(result + widget)
    studies = [q for q in projects if study_url(q)]
    nxt = studies[(studies.index(p) + 1) % len(studies)]
    demo = f'<a class="btn main" href="{esc(p["demo"])}">Open live demo</a>' if p.get("demo") else ""
    summary = p.get("summary", p["short"])
    longname = " long" if len(p["name"]) > 12 else ""
    more = f'<p class="next">Next case study: <a href="{study_url(nxt)}">{esc(nxt["name"])}</a></p>' if nxt is not p else ""
    tools = f'<p class="soft tools">Built with {esc(", ".join(p["tools"]))}.</p>' if p.get("tools") else ""
    shot = (f'<figure class="wide">{img(p["image"], "", lazy=False, sizes="(max-width: 1360px) 92vw, 1200px")}'
            f'<figcaption><b>Fig. 1</b> {esc(p.get("imageAlt", p["name"]).rstrip("."))}.</figcaption></figure>') if p.get("image") else ""
    return head(profile, f'{p["name"]}, a project by {profile["name"]}', summary, study_url(p), p["id"]) + nav(profile, False) + track(stops + [("contact", "Contact")]) + f'''<main id="main" class="wrap study">
<h1 class="onrule{longname}">{esc(p["name"])}</h1>
<div class="rule"></div>
<div class="intro">
<p class="say">{esc(summary)}</p>
<div><p class="cta">{demo}<a class="btn" href="{esc(p["code"])}">Read the code</a></p>{tools}</div>
</div>
{shot}
{chr(10).join(parts)}
{more}
</main>
''' + contact(profile, projects, p)


def resume(profile, skills, projects):
    """The resume as a page, so that a browser can translate it. The project texts are in data/resume.json."""
    r = load("resume.json")
    by = {p["id"]: p for p in projects}
    work = []
    for x in r["projects"]:
        p = by.get(x["id"])
        if not p:
            raise DataError(f'data/resume.json: there is no project with the id "{x["id"]}"')
        work.append(f'<li><h3><a href="{esc(study_url(p) or p["code"])}">{esc(p["name"])}</a></h3><p>{esc(x["text"])}</p><p class="soft">{esc(x["tools"])}</p></li>')
    known = "".join(f'<li><h3>{esc(g["group"])}</h3><p>{esc(", ".join(g["skills"]))}</p></li>' for g in skills)
    school = "".join(f'<li><h3>{esc(e["place"])}</h3><p>{esc(e["text"])}</p><p class="soft">{esc(e["when"])}</p></li>' for e in profile["education"])
    jobs = "".join(f'<li><h3>{esc(j["role"])}</h3><p>{esc(j["place"])}{when(j)}{". " + esc(j["text"]) if j.get("text") else ""}</p></li>' for j in profile["experience"])
    more = "".join(f'<li><p>{esc(x)}</p></li>' for x in r["awards"])
    part = lambda title, items: f'<section class="part"><h2>{title}</h2><ul class="cv">{items}</ul></section>'
    bare = lambda u: re.sub(r"^https?://(www\.)?|/$", "", u)
    return head(profile, f'Resume of {profile["name"]}', r["summary"], "/resume/", "home") + nav(profile, False) + f'''<main id="main" class="wrap study resume">
<h1 class="onrule notranslate" translate="no">{esc(profile["name"])}</h1>
<div class="rule"></div>
<div class="intro">
<p class="say">{esc(r["title"])}</p>
<div><p>{esc(r["summary"])}</p>
<p class="cta"><a class="btn main" href="{esc(profile["resume"])}" download>Download PDF</a><button type="button" class="btn printer" hidden>Print this page</button></p></div>
</div>
<ul class="reach"><li>Dhaka, Bangladesh</li><li><a href="mailto:{esc(profile["email"])}">{esc(profile["email"])}</a></li><li><a href="{esc(profile["siteUrl"])}">{bare(profile["siteUrl"])}</a></li><li><a href="{esc(profile["github"])}">{bare(profile["github"])}</a></li><li><a href="{esc(profile["linkedin"])}">{bare(profile["linkedin"])}</a></li></ul>
{part("Projects", "".join(work))}
{part("Skills", known)}
{part("Education", school)}
{part("Experience", jobs)}
{part("Awards and more", more)}
</main>
''' + contact(profile, projects, RESUME)


def missing(profile, projects):
    return head(profile, "Page not found", "This page doesn’t exist.", "/404.html", "home", '<meta name="robots" content="noindex">\n') + nav(profile, False) + '''<main id="main" class="wrap study">
<h1 class="onrule">Not here</h1>
<div class="rule"></div>
<div class="intro"><p class="say">There’s no page at this address.</p><div><p class="cta"><a class="btn main" href="/">Go to the home page</a></p></div></div>
</main>
''' + contact(profile, projects)


def build():
    profile, skills, projects = load("profile.json"), load("skills.json"), load("projects.json")
    check(projects, skills, profile)
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    shutil.copytree(ROOT / "assets", OUT / "assets")
    # the globe loads one file: the map, the countries, and the greetings from data/names.json
    world = json.loads((ROOT / "assets/world/world.json").read_text(encoding="utf-8"))
    world["names"] = load("names.json")
    (OUT / "assets/world/world.json").write_text(json.dumps(world, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (OUT / "index.html").write_text(home(profile, skills, projects), encoding="utf-8")
    (OUT / "404.html").write_text(missing(profile, projects), encoding="utf-8")
    (OUT / "resume").mkdir()
    (OUT / "resume/index.html").write_text(resume(profile, skills, projects), encoding="utf-8")
    urls = ["/", "/resume/"]
    for p in projects:
        url = study_url(p)
        if url:
            d = OUT / url.strip("/")
            d.mkdir(parents=True)
            (d / "index.html").write_text(study(profile, p, projects), encoding="utf-8")
            urls.append(url)
    site = profile["siteUrl"].rstrip("/")
    today = date.today().isoformat()
    (OUT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f"<url><loc>{site}{u}</loc><lastmod>{today}</lastmod></url>\n" for u in urls) + "</urlset>\n", encoding="utf-8")
    (OUT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {site}/sitemap.xml\n", encoding="utf-8")
    print(f"Built {len(urls)} pages and {len(projects)} projects into _site/")


if __name__ == "__main__":
    try:
        build()
    except DataError as e:
        sys.exit(f"\nThe site was not built.\n{e}\n")
    if "--serve" in sys.argv:
        import functools
        import http.server
        handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(OUT))
        print("Open http://localhost:8000 (press Ctrl+C to stop)")
        http.server.ThreadingHTTPServer(("127.0.0.1", 8000), handler).serve_forever()
