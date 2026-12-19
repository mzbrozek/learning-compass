# The course file: `my-plan/course.json`

The dashboard shows whatever is in this one file. You, the assistant, write it at the end of the interview (stage 5), from `my-plan/profile.md`. The look and features of the dashboard never change. Only this file does.

**Start from the worked example.** [example/my-plan/course.json](../example/my-plan/course.json) is a complete course for a fictional learner. Copy its structure and replace the content. Don't invent new field names: the dashboard ignores them.

**After every change, run the checker:**

```
python3 -B learn.py check
```

Fix every `Error` line and as many `Warning` lines as you sensibly can, then run it again. The checker also warns about any field this guide doesn't list: the dashboard ignores those, so don't add them. Never tell the learner the plan is ready while the check reports errors.

## Rules that apply everywhere

- **JSON only.** One object, double quotes, no comments, no trailing commas. Save as UTF-8.
- **IDs** are lowercase letters, digits and dashes, for example `u3-s2`. Once a lesson has been logged, never change or reuse its ID: progress is stored against it.
- **Links** start with `https://`. Open each one before adding it if you can browse. If you can't, tell the learner which ones are unchecked.
- **Fictional data** in every example, sample and exercise. Never the learner's employer, colleagues or real work data.
- **Plain language.** Short sentences. Explain a term the first time it appears.
- **No placeholders.** `TODO`, `TBD` or `{{…}}` fail the check.

## Top level

```json
{
  "meta": {},
  "units": [],
  "stages": [],
  "lessons": [],
  "focus": [],
  "resources": {},
  "roles": {},
  "journey": {},
  "skills": [],
  "credentials": [],
  "certLessons": [],
  "lab": {},
  "voice": {},
  "guide": {},
  "links": [],
  "prompts": {}
}
```

Only `lessons`, `roles` and `skills` are essential. Leave out anything you don't need. The dashboard hides a page that has nothing in it (for example the starter lab or certifications).

## `meta`: the course as a whole

| Field | Meaning |
| --- | --- |
| `title` | Shown in the browser tab. Keep `Learning Compass` unless the learner wants a different name |
| `region` | Where they're looking for work, as it reads after "in", e.g. `the Netherlands`. Leave empty if remote or unsure |
| `goal` | One sentence: what the plan gets them to, in their words |
| `language` | The teaching language from stage 2, as its name in English, e.g. `Dutch`. The voice coach uses it. Default `English` |
| `weeklyHours` | `[normal, stretch]` hours a week, e.g. `[6, 8]`. Sets the starting weekly target |
| `maxMinutes` | Their longest focused sitting in minutes, e.g. `90`. The checker warns about longer lessons |
| `focusLabel` | Title of the focus path on the map, e.g. `First case study in eight weeks` |
| `firstAttempt`, `finalAttempt` | Lesson IDs of the same benchmark exercise, early and late, shown on the progress page |
| `cvLesson` | Lesson ID where they draft their CV |
| `checked` | Date (`YYYY-MM-DD`) you last checked certification prices and rules |
| `certAdvice` | One or two sentences on which certification to start with and why |

## `units` and `stages`: the map

A **unit** is one stop on the map: a group of lessons on one skill. Number them `1, 2, 3 …` in learning order. Use `-1` for an optional starter lab. A **stage** is a group of up to 10 units shown as one map.

```json
"units": [{"n": 1, "title": "Questions and charts"}],
"stages": [{"label": "Foundations", "description": "What this stage builds, in one sentence.", "units": [1, 2, 3, 4]}]
```

Every unit with lessons must be in exactly one stage (the starter lab, unit `-1`, is in none). A stage holds 1 to 10 units, and 4 to 8 looks best.

## `journey`: what each unit is for

Keyed by unit number as text. The map shows this when a unit is selected.

```json
"journey": {
  "1": {
    "label": "Questions and charts",
    "skill": "Turn a vague request into a precise question and a clear chart",
    "proof": "Three rewritten questions and one redesigned chart.",
    "skills": [8, 4, 1],
    "uses": {"analyst": "Most analyst work starts with a vague request.", "reporting": "A dashboard title should state the finding."},
    "rest": false
  }
}
```

- `skill`: what they'll be able to do, as a phrase.
- `proof`: the evidence to keep.
- `skills`: IDs from the skills list that this unit practises.
- `uses`: one sentence per role key, saying why the unit matters for that role.
- `rest: true` marks a planned break week.

## `lessons`: the sessions

Order lessons in the order they should be done. Each lesson is one sitting, never longer than the learner's longest focused session.

```json
{
  "id": "u2-s1",
  "title": "Your first SELECT and WHERE",
  "unit": 2,
  "mode": "B",
  "minutes": 90,
  "task": "Write SELECT queries with WHERE conditions on one table.",
  "steps": ["Your assistant explains tables, rows and columns.", "Do SQLBolt lessons 1 and 2.", "Exercise: list all orders over 50 from March."],
  "success": "The query returns the expected rows. You can explain WHERE without notes.",
  "readings": ["sqlbolt-lesson-1"],
  "practises": [2]
}
```

| Field | Required | Meaning |
| --- | --- | --- |
| `id`, `title`, `unit`, `mode`, `minutes`, `task` | yes | `minutes` is a whole number. `task` is the goal in one or two sentences |
| `steps` | yes | 2 to 6 short steps. The learner ticks them off. Put the independent exercise last |
| `success` | yes | How the learner can check the result themselves |
| `kind` | no | `personal` (default), `pilot` (starter lab), `writing`, `extra`, `exam`, `work` (time only, no notes) |
| `type` | no | `assessment` for a skills check (`H` lessons). No other values |
| `readings` | no | Resource keys from `resources`, most useful first |
| `practises` | no | Skill IDs this lesson practises. Used for "practise this" links on the skills page |
| `learnFirst` | no | Lesson IDs that must be studied before this one. Use it on every independent task and assessment |
| `related` | no | Lesson IDs worth doing next |
| `intro` | no | A teach-first panel: `{"topic", "idea", "example", "practice", "reveal"}`. `example` is a worked example; `practice` a variation to try together; `reveal` the walkthrough of that variation |
| `tip` | no | One practical hint |
| `terms` | no | `[["word", "plain meaning"], …]` for new vocabulary |
| `sample`, `sampleLabel`, `sampleNote` | no | A small fictional dataset or text the learner can copy or download. `sampleLabel` says what it is, e.g. `Sales sheet (CSV)` |
| `how` | no | Commands to run in Terminal: `[{"title", "where": "local", "code", "expect"}]`. `expect` says what success looks like |
| `delivery`, `verification` | no | For real-world releases. `delivery` labels the lesson in the hands-on labs list. `verification` is what the learner must confirm before the lesson can be marked complete |
| `career` | no | `[{"role": "analyst", "proof": "…"}]`: the portfolio evidence this lesson produces |
| `voice` | no | One sentence telling the voice coach what to focus its follow-up questions on |
| `recall` | expected | One question about this lesson, answerable in two minutes. Used as a warm-up later and in the voice review. The checker warns if it's missing |

**What a voice review sees.** The review prompt tells the coach what the lesson covered, built from this lesson's own fields in this order: `title`, `intro.idea`, `task`, `recall` and `success`. It then asks the learner to explain the lesson in their own words before any questions. Write those fields so they make sense to someone who hasn't seen the lesson page. Sentences with links, file paths, addresses or commands are left out, and so are the learner's notes and results. Credential study blocks and exam lessons get no lesson details.
| `assignment`, `prep`, `refs` | no | Short labels: an assignment code, preparation to do beforehand, or a reference note |

### Modes

| Code | Name | Use it for |
| --- | --- | --- |
| `B` | Tutor | Learning something new: explain, worked example, variation together |
| `C` | Build together | Making something with the assistant, in small reviewable steps |
| `A` | Independent | The learner works alone with documentation only. Always after `B` or `C` on the same skill |
| `H` | Assessment | One unfamiliar task at a time on skills already practised. Add `"type": "assessment"` and `learnFirst` |
| `O` | Live exercise | The assistant plays a customer, manager or interviewer |
| `R` | Reflection | Looking back in the learner's own words |
| `W` | Work study | Time logged only, no notes (study done at work) |
| `X` | Exam | Planning or debriefing an exam. Never help during one |

### Shape of a good unit

1. A `B` lesson that teaches, with an `intro`.
2. One or two `C` or `B` lessons that practise.
3. An `A` lesson: the same skill on new data, alone.
4. Every three or four units, an `H` assessment with `learnFirst`, and an `R` review.

Put a quick win in the first week. Start the biggest gaps early and keep returning to them. Put portfolio, CV and interview lessons in the last third.

## `focus`: the short route

The dashboard has two routes through the same lessons: **focus** (the quickest path to the first piece of evidence) and **full** (everything). Progress is shared.

```json
"focus": [
  {"name": "Try a small decision", "ids": ["lab-frame", "lab-rules", "lab-eval", "lab-pitch"]},
  {"name": "First case study", "ids": ["u1-s1", "u1-s2", "u2-s1"]}
]
```

The full route is every `personal` and `pilot` lesson in order. Aim for a focus route of 4 to 8 weeks.

## `resources`: what to read, watch or use

Keyed by a short ID. Follow [interview/resource-policy.md](../interview/resource-policy.md): free first.

```json
"sqlbolt-lesson-1": {
  "title": "SQLBolt lesson 1: SELECT queries 101",
  "kind": "Guide",
  "section": "Lessons 1 and 2",
  "url": "https://sqlbolt.com/lesson/select_queries_introduction",
  "cost": "free",
  "links": [["Lesson 2", "https://sqlbolt.com/lesson/select_queries_with_constraints"]]
}
```

- `kind`: `Book`, `Guide`, `Course`, `Video`, `Tool`, `Paper` or `Credential`.
- `section`: the exact chapter, module, timestamp or page. Name the edition for books.
- `cost`: `free`, `free-audit`, `library`, `owned` or `paid`. `paid` only if the learner agreed. Name a free alternative in another resource on the same lesson.
- A resource shows in the library only if a lesson lists it in `readings`.

## `roles`: one to three target roles

Keyed by a short lowercase ID that you also use in `uses` and `career`.

```json
"analyst": {
  "name": "Data Analyst",
  "icon": "ChartLine",
  "goal": "Answer business questions from sales and operations data.",
  "history": "What in their background already counts, and what to be careful to describe honestly.",
  "gap": "What they still need to show.",
  "titles": "Data Analyst · Junior Data Analyst",
  "milestones": [{"key": "u4-s5", "label": "First case", "proof": "A case study where cleaning changed the answer."}]
}
```

`icon` is one of `BriefcaseBusiness`, `ChartLine`, `Code`, `CodeXml`, `Network`, `Users`, `Compass`, `Award`, `BookOpen`, `Route`, `Layers3`, `ShieldCheck`, `MessagesSquare`, `BrainCircuit`, `Waypoints`, `Settings` or `FileText`. Give each role 3 to 6 milestones. Each `key` is a lesson ID.

## `skills`: the skills matrix

Numbered from 1 in the order of the skill map from stage 3. Each skill has five scores, one per capability: **Concepts**, **Independent**, **AI-assisted**, **Operations** and **Judgement**.

```json
{"id": 2, "title": "SQL queries", "scores": ["2E", "1E", "0", "n/a", "0"], "target": "4 / n/a / 3"}
```

**A score** is a level from 1 to 5 followed by how you know it: `E` you observed it (a probe or exercise), `S` they rated themselves, `I` you inferred it. `0` means "not yet": new to it, or not assessed. `n/a` means the capability doesn't apply to that skill.

**The course levels** are 1 Recognise · 2 Explain · 3 Build with help · 4 Implement and fix alone · 5 Evaluate, design and teach. The interview used 0 to 4. Convert like this:

| Interview level | Course level |
| --- | --- |
| 0 New | `0` |
| 1 Aware | `1`, or `2` if they explained it well in a probe |
| 2 Guided | `3` |
| 3 Independent | `4` |
| 4 Expert | `5` |

**Filling the five scores** from one interview row:

| Capability | Score |
| --- | --- |
| Concepts (understands it) | The converted current level. Letter `E` if probed, otherwise `S` |
| Independent (does it alone) | The converted current level, with `E` or `S` |
| AI-assisted (does it well with AI tools, checking the output) | `0` unless they described doing it with AI tools (then `S`) or showed it (`E`) |
| Operations (keeps it running, handles problems over time) | `n/a` if the skill isn't something that runs or repeats; otherwise `0` unless they described it |
| Judgement (weighs trade-offs, decides when not to) | `0` unless a probe showed trade-off thinking (`E`) or they're at interview level 4 (`S`) |

**`target`** is the converted level the target roles need, for **Independent / Operations / Judgement**, e.g. `"4 / n/a / 3"`. Use the highest need across their roles.

Worked example. The interview recorded "SQL: needed 3 Independent, self-rating 1 Aware, probe showed 1 (could describe a filter but not write it)". In the course that becomes `"scores": ["1E", "1E", "0", "n/a", "0"]` and `"target": "4 / n/a / 3"`.

Add `"evidence": false` for a skill that can only be self-rated (for example one used only at work). Optional `units`: unit numbers where it's practised, if the journey doesn't already say so.

## `credentials` and `certLessons`: certifications

Follow [interview/certifications.md](../interview/certifications.md). List the ones the learner chose and the ones recommended for later.

```json
{
  "id": "pl-300",
  "provider": "Microsoft",
  "title": "PL-300: Power BI Data Analyst Associate",
  "kind": "Certification exam",
  "cost": "Paid exam · free study path",
  "role": "Reporting / BI Analyst",
  "detail": "Why it helps, in this region, and when to book it.",
  "links": [["Official certification page", "https://learn.microsoft.com/…"]],
  "slots": ["u5-s1"],
  "recommended": false
}
```

- `kind`: `Certification exam`, `Course`, `Course badge`, `Completion certificate` or `Licence`.
- `slots`: course lessons that also prepare for it.
- `recommended: true` on the one to start with.
- `accessOnly: true` if individuals can only check eligibility (invitation-only programmes).
- `providerCourses: true` if the study blocks are the provider's own courses.

Study blocks go in `certLessons`, each with `"credential": "<credential id>"`, plus `id`, `title`, `minutes`, `mode` (usually `B`), `task` and `steps`. A study block can take several sittings (for example a whole free course), so `maxMinutes` doesn't apply: say "one module per sitting" in its steps.

Put certifications the learner didn't choose in `credentials` too, starting `detail` with "Not chosen: <reason>". Give them no study blocks.

## `lab`: an optional starter lab

A first-week experiment of four short lessons (`kind: "pilot"`, `unit: -1`). The learner labels 4 to 12 fictional examples themselves, writes a simple rule, compares it with an AI model's blind predictions and makes a recommendation. It works for almost any field: triaging requests, spotting data errors, sorting patient messages, classifying support tickets.

```json
"lab": {
  "title": "Starter lab",
  "question": "Is this sales record a mistake?",
  "itemName": "sales rows",
  "intro": "Eight fictional rows, three choices. …",
  "summary": "Label eight odd sales rows yourself, then compare a simple rule with an AI model.",
  "categories": [
    {"id": "error", "label": "Error", "rule": "for a clear typing or system mistake", "keywords": ["negative", "duplicate"]},
    {"id": "real", "label": "Real event", "rule": "for a genuine unusual sale", "keywords": ["promotion"]},
    {"id": "check", "label": "Check", "rule": ""}
  ],
  "costs": {"review": 3, "wrong": 20},
  "ruleTask": "Write a rule as a spreadsheet formula or a short checklist …",
  "lessons": {"frame": "lab-frame", "rules": "lab-rules", "eval": "lab-eval", "pitch": "lab-pitch"},
  "requests": ["Store 2 · Tuesday · quantity -4 …", "…"]
}
```

Exactly three categories. The last one always means "a person decides". `keywords` make a sample rule appear after the learner's own attempt. `costs` are the minutes a manual check and a wrong automatic decision take.

## `voice`: speaking practice

```json
"voice": {
  "audience": "a busy store manager",
  "benchmark": "Have me explain to a busy store manager in 90 seconds whether to … I should give one risk, a fallback and how I would know it worked.",
  "example": "Check negative quantities by hand first. That catches most errors. If there is a return slip, leave it."
}
```

The benchmark is the same 90-second question every time, so scores can be compared over months.

## `guide`: the course review page

```json
"guide": {
  "intro": ["Two or three short paragraphs about what they'll be able to show."],
  "focus": "One sentence about the focus route.",
  "gaps": [{"title": "Ask a real analyst to review one project", "detail": "…", "ids": ["u4-s5"]}]
}
```

`gaps` are honest limits of the plan: things practice alone can't prove, and how to close them.

## `delivery` and `milestones`: optional hands-on labs

For courses with real releases or deployments. Lessons with a `delivery` label appear in the labs overview. `milestones` (`[{"key", "label", "detail", "icon"}]`) show as a ribbon above the map. `delivery` is `{"title", "headline", "intro", "groups": [{"from", "to", "title", "detail"}]}`, with unit ranges.

## `links` and `prompts`

`links`: `[{"group", "title", "url"}]`, extra reading kept in the library's Archive tab. `prompts`: `{"A": {"title", "text"}}`, reusable prompts the learner can copy.

`routes`, `requests` and `foundationSections` are filled in by the app. Leave them out.

## Other files in `my-plan/`

### `settings.json`

Copy [templates/settings.json](settings.json). Change only what the learner chooses.

| Setting | Meaning |
| --- | --- |
| `learner` | First name or nickname, optional |
| `timezone` | e.g. `Europe/Amsterdam`. Empty uses the computer's time zone |
| `assistant.name` | What to call their assistant in buttons, e.g. `Claude` |
| `assistant.launch` | `none` (buttons copy a prompt) or `codex` (buttons open the Codex app) |
| `notes.kind` | `folder` (notes in `my-plan/notes`) or `obsidian` (an Obsidian vault) |
| `notes.vault`, `notes.inbox`, `notes.project`, `notes.hub` | For Obsidian only: the vault folder, the inbox folder for new notes, the folder for the index notes, and the index note's title |
| `voice.repo`, `voice.repoId` | Optional phone voice reviews through the learner's own private GitHub repository. Leave empty unless they set it up |

### `jobs.json`: optional role examples

Saved job adverts that show why each skill matters. Add only when the learner asks (see [interview/jobs.md](../interview/jobs.md)).

```json
{
  "date": "2026-12-18",
  "places": ["Utrecht", "Remote"],
  "facts": ["Entry level", "English at work"],
  "questions": ["Questions to ask recruiters, one per line"],
  "jobs": [{"company": "…", "title": "…", "location": "…", "fit": "Closest fit", "best": true, "why": "…", "gap": "…", "lesson": "u4-s5", "units": [2, 3, 4], "url": "https://…", "verified": "Checked on the date above"}]
}
```

### What the app writes itself

`my-plan/data/` holds progress and `my-plan/notes/` holds session notes. Never edit `data/` by hand: use `learn.py` commands.
