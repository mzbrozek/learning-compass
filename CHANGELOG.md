# Changelog

Learning Compass uses [semantic versioning](https://semver.org): a change in the first number means your assistant may need to update your `my-plan/course.json`. Run `python3 -B learn.py --version` to see which version you have.

## 1.0.1 · 2026-12-19

- **The dashboard always loads fully.** Browsers open many connections at once. The local server queued only five, so some page loads lost a file, showed an error or stayed on "Opening your workspace". It now queues 128.
- **Progress survives damage.** If the progress file goes missing, it comes back from the automatic backup instead of starting empty and later overwriting that backup. If it's damaged, `python3 -B learn.py repair` sets it aside and restores the last good save. Nothing is deleted.
- **Steadier dashboard.** Several `open` commands at once no longer restart over each other, and connections that send nothing are closed after a minute.
- **The name fits the sidebar.** "Learning Compass" sits on two lines instead of being cut off on wide screens.

## 1.0.0 · 2026-12-19

The first public release.

- **Interview and plan.** A five-stage interview covers roles, resources, skills, gaps and the plan, with an optional CV. The detailed course puts free resources first, recommends certifications, and ends by proposing job titles and, if you ask, example job ads.
- **Dashboard.** A local dashboard shows your next lesson, path, starter lab, skills, certifications, voice practice, notes, jobs and progress. It runs only on your Mac, on `127.0.0.1`.
- **Coaching.** Guided lessons follow the order teach, practise, then try alone. Logs are kept in your own words, and skills are only rated on evidence.
- **Voice reviews.** The coach is told what the lesson covered and asks you to explain it first. Only course text and a random review ID leave your Mac.
- **Document version.** In an ordinary chat, or on Windows, you get the same interview and plan kept in one document.
- **Safety.**
  - Duplicate logs are refused unless you confirm another sitting.
  - `stop` never touches another program or another plan's dashboard.
  - A broken course file gets a clear message instead of a crash.
  - `open` restarts a dashboard that is out of date.
  - Python older than 3.9 and Windows are refused with a clear message.
- **Licences.** The project is MIT. The Lucide icon licences are in THIRD-PARTY-NOTICES.md.
