# ishmam0ahmed.github.io

The portfolio website of Ishmam Ahmed: <https://ishmam0ahmed.github.io>

- **Repository name:** `ishmam0ahmed.github.io` (exactly this, in small letters)
- **Visibility:** Public
- **Description to paste:** Portfolio of Ishmam Ahmed: machine learning, NLP and data projects, each with a live demo and an honest baseline.
- **Cost:** free. GitHub Pages hosts it.

---

## 1. Put it online

The repository is set up to unpack a zip by itself, so you upload **one file**:

1. Open <https://github.com/Ishmam0Ahmed/ishmam0ahmed.github.io/upload/main>.
2. Drag `ishmam0ahmed.github.io.zip` into the page. Don't unzip it.
3. Press **Commit changes**.
4. Wait two minutes and open <https://ishmam0ahmed.github.io>.

(You can delete `assets/images/ishmam-head.webp` on GitHub. It was the photo face and nothing uses it now.)

The **Actions** tab shows the progress. Green means it is live.

A new version from Claude goes up the same way: upload the new zip. It replaces files with the same names, so tell Claude first if you have edited anything on GitHub since the last zip.

<details>
<summary>If the repository ever has to be made again from nothing</summary>

1. On GitHub, press **+ → New repository**. Name it `ishmam0ahmed.github.io`, choose **Public**, turn on "Add a README", and create it.
2. Press **Add file → Create new file**. Type `.github/workflows/deploy.yml` as the name, paste the text of that file from this folder, and commit. (On a Mac, press **Cmd + Shift + .** to see the hidden `.github` folder.)
3. Open **Settings → Pages**. Under **Source**, choose **GitHub Actions**.
4. Upload the zip as above.

</details>

---

## 2. Update it later

You never touch HTML. Everything you see on the site comes from the files in `data/` and `case-studies/`. Open a file on github.com, press the **pencil**, edit, and press **Commit changes**. The site updates itself in a minute or two.

If you make a typing mistake, the Actions tab shows a red cross and a message with the file and line. **The live site stays as it was** until you fix it.

### Add a skill

Open `data/skills.json` and add the name, in quotes, with a comma between names:

```json
"skills": ["Python", "PyTorch", "Kubernetes"]
```

The number on each skill counts the projects that list it under `"tools"` with the same spelling.

### Add a project

Open `data/projects.json`. Copy this block, paste it after the last project's `}`, and put a comma between the two blocks:

```json
  {
    "id": "my-new-app",
    "name": "My new app",
    "category": "Software",
    "short": "One line that says what it does",
    "tools": ["React", "TypeScript", "Docker"],
    "demo": "https://ishmam0ahmed.github.io/my-new-app/",
    "code": "https://github.com/Ishmam0Ahmed/my-new-app"
  }
```

- `id`: small letters, digits and hyphens.
- `category`: `ML`, `NLP`, `CV`, `Analytics` or `Software`.
- Leave the whole `demo` line out if there is no demo.
- Picture (optional): upload a 640 × 400 WebP to `assets/thumbs/` named after the id, `my-new-app.webp`. Without one, the site shows a tile with the project's name.

### Put a project in the top list, with the walking engineer

Add these lines to that project:

```json
    "featured": true,
    "summary": "Two sentences about the project.",
    "image": "/assets/images/my-new-app.webp",
    "imageAlt": "What the picture shows",
    "metric": { "label": "Page load time (lower is better)", "before": "3.1 s", "beforeName": "first version", "after": "0.8 s", "scale": [4, 0] },
```

- Upload the picture (1280 × 800, WebP or PNG) to `assets/images/` first.
- `scale` is the two ends of the line: **the worst value first, then the best**. For a score where higher is better, write `[0, 100]`.
- To take a project out of the top list, delete its `"featured": true,` line. The order in the file is the order on the site.

### Add a job, a club or a date

Open `data/profile.json` and find `"experience"`. Each entry looks like this. `when` and `text` are optional:

```json
    { "role": "Tutor", "place": "Iqra Coaching Center", "when": "2023 to 2024", "text": "Physics, Chemistry and ICT." }
```

The steps under "How I build a model" are in the same file, under `"process"`.

### Add a case study page

Create `case-studies/<id>.md`, with the same id as the project. The page and its links appear by themselves.

```markdown
## Problem

What was wrong, and for whom.

## Approach

1. First step.
2. Second step.

![What the picture shows](/assets/images/my-new-app-chart.webp)

## What I learned

**A short point.** One or two sentences.
```

Add `"results": [ ... ]` to the project (copy one from an existing project) to show the Result section.

### Send a recruiter straight to one kind of project

Add the filter to the address: <https://ishmam0ahmed.github.io/#software> for software jobs, `#ml`, `#nlp`, `#cv` or `#analytics`.

### Awards, studies, teaching, email, headline

All in `data/profile.json`. New award: edit the `Awards` text.

### The box "View my work in your language"

A visitor searches for a language or a country, or presses one on the globe. The globe turns there, a small you lands on it with the flag of Bangladesh, and two links open the website and the resume in that language through Google Translate. Until someone chooses, everything is in English.

The languages are in `data/names.json`. Each line is one language: `language` is its English name, `native` is what its speakers call it, `country` is where the globe turns, `also` holds other words people may type, `hello` is the greeting, and `name` is your name in that script. Languages that use English letters have no `name`, so your name stays as it is. The font files hold only the letters used now, so if you add a new letter in another script, ask Claude to rebuild the fonts.

### Your resume

It is in two places, so change both:

- **The page** <https://ishmam0ahmed.github.io/resume/>, which can be read in every language. Its project texts and awards are in `data/resume.json`. The skills, education and experience come from the files the rest of the site uses, so they update by themselves.
- **The PDF** `assets/files/Ishmam-Ahmed-CV.pdf`. Upload a new file with the same name, or ask Claude to make it.

### What the engineer holds

The flag of Bangladesh is always in one hand. The things in his other hand are the list `names` in `assets/js/engineer.js`, under "hero": `"ai", "network", "code", "learn", "chat", "data"`. You can change the order, or add `"laptop"`, `"server"`, `"camera"` or `"wrench"`.

### When you start looking for something else, or get the job

In `data/profile.json`, change `"facts"` (the four facts beside the globe) and `"contactLine"` (the sentence under "Let's talk"). Change the same sentence in `data/resume.json`, under `"summary"`.

### Change the hiring section, education or hobbies

They are in `data/profile.json`, under `"roles"`, `"education"` and `"hobbies"`. In `"roles"`, each proof is a project's `id` and one sentence.

### Sheets, paper and blueprint

Every page is a numbered sheet with a title block at the bottom. The numbers, the "Revised" date and the "Next sheet" link fill themselves in, in the order of `data/projects.json`. Dark mode is the blueprint.

The menu that follows the reader is built from the page: on a case study, its stops are the `## headings` of the file.

### Change the engineer's colours

Open `assets/css/style.css`. The first lines hold `--skin`, `--hair`, `--beard`, `--suit` and `--shirt`.

### Replace the CV or photo

- CV: upload the new PDF to `assets/files/` with the same name, `Ishmam-Ahmed-CV.pdf`.
- Photo: upload to `assets/images/` as `ishmam-ahmed.webp`, portrait shape (4:5).

### Or ask Claude

Send the project's GitHub link or your report and say "update my website with this". You get back the changed files to upload.

---

## 3. Your own domain (optional, later)

1. Buy the domain. In **Settings → Pages → Custom domain**, type it and press Save. GitHub shows the DNS records to add at the shop where you bought it.
2. When the check passes, turn on **Enforce HTTPS**.
3. In `data/profile.json`, change `siteUrl` to the new address, with `https://` and no slash at the end.

The old github.io address will forward to the new one.

---

## 4. See it on your computer first (optional)

Needs only Python 3.9 or newer:

```bash
python3 build.py --serve
```

Open <http://localhost:8000>.

---

## What is in here

| Path | What it is |
|---|---|
| `data/projects.json` | Every project: text, links, tools, results |
| `data/skills.json` | Skills, in groups |
| `data/profile.json` | Name, headline, email, social links, education, awards, hiring section, experience, hobbies, build steps |
| `data/names.json` | Your name and the greeting in 69 languages |
| `data/quality-gate.json` | The numbers behind the terminal's `test` command, from the credit risk API |
| `data/scorecard.json` | Points for "Score an applicant", from the credit risk project |
| `case-studies/*.md` | One file for each case study page |
| `data/resume.json` | The project texts and awards on the resume page |
| `assets/files/` | The AI, ML and software resume as a PDF |
| `assets/thumbs/` | Small picture for each project in "Everything I've built" |
| `assets/images/`, `assets/og/` | Pictures (`-800` is the smaller copy for phones); `og` holds the previews shown on Facebook and LinkedIn |
| `assets/profile/` | The four moving drawings that your GitHub profile page shows. Keep their names |
| `assets/css/style.css` | Colours, type and layout, for paper (light) and blueprint (dark) |
| `assets/js/engineer.js` | The drawn engineer and everything he does: landing, jumping, juggling, walking |
| `assets/js/site.js` | Theme button, walking menu, hiring section, build line, terminal, filters, skills, scorecard |
| `assets/js/globe.js`, `hello.js` | The globe, and the switch that turns your name into each language |
| `assets/world/world.json`, `assets/flags/` | The map with its 203 countries and their languages, and the flags |
| `assets/js/vendor/geo.js` | d3-geo and topojson-client, the open-source map tools the globe uses |
| `assets/fonts/` | Anek Latin, and the small `name-*.woff2` files that hold only the letters of your name and greeting in other scripts, with their open licence |
| `build.py` | Turns all of this into web pages |
| `.github/workflows/deploy.yml` | Tells GitHub to build and publish after each change |

## Where the facts come from

Project numbers come from the README of each project's repository. Studies, awards and teaching come from the CV and from you. Screenshots are of the project demos.

## After it is live

- Put the link on LinkedIn (**Contact info → Website**), Facebook, your GitHub profile and your CV.
- Facebook remembers old previews. If it shows a wrong picture, paste the link into <https://developers.facebook.com/tools/debug/> and press **Scrape Again**.
- The email on the site is the university one. Before it closes after graduation, change `email` in `data/profile.json`.
