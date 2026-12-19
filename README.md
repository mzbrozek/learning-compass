# Learning Compass

A free learning coach that runs inside the AI assistant you already use. It interviews you about the role you want, what you have to work with, and what you can already do. Then it builds a detailed, realistic course around your life, shows it in a dashboard in your browser, and coaches you through it one session at a time.

There's nothing to pay for. Your assistant sets everything up on your Mac. It needs only the Python that comes with macOS.

Version 1.0.1 · [What's new](CHANGELOG.md)

## Start with one message

Send this to your AI assistant:

```text
Set up Learning Compass for me. Read https://raw.githubusercontent.com/mzbrozek/learning-compass/main/START.md and follow it exactly.
```

The same message works everywhere. Your assistant works out what it can do:

- **An assistant that can work with files on a Mac** (for example the Claude desktop app's Code tab, Claude Code, Codex or Cursor) downloads everything into `Documents/Learning Compass`, creates your private plan folder, opens your dashboard and starts the interview. This is the full experience.
- **An ordinary chat** (for example claude.ai or ChatGPT in a browser or the phone app), or a Windows PC, can't run the dashboard. You get the same interview and plan, kept in one document instead. You can move to the dashboard later.

If your chat can't open links, open [START.md](START.md), copy all of it, paste it into the chat and add "follow this".

## What happens next

1. **A friendly interview** in five short stages, one question at a time. You can share your CV first so it asks less. You can stop at any point and pick up later.
   - **Roles:** what you want to do, where, by when, and why
   - **Resources:** your time, budget, equipment, and any books or courses you already have
   - **Skills:** what the role needs, how you rate yourself, and a few quick practical questions so the plan starts at the right level
   - **Gaps:** what matters most, what you're already good at, what might get in the way, and whether the timeline is realistic
   - **Plan:** built with you, one phase at a time
2. **A detailed plan.** Every session has a clear goal, steps, an exercise, a way to know you're done, and specific resources (the exact chapter or video, not just "read this book"). Free resources come first. Paid ones only appear if you mention them or ask. You also get recommended certifications, free and paid, ranked by how much they'd help you get hired. Paid exams go into the plan only if you say yes.
3. **Your dashboard.** Your assistant gives you a link, `http://127.0.0.1:48780/`, to a dashboard in your browser: your next lesson, a map of your path, a starter lab, skills, certifications, voice practice, notes and progress. It runs only on your Mac and updates as you go.
4. **Lessons whenever you like.** Say "continue". Your coach teaches the idea, practises it with you, then lets you try on your own. It never does the exercise for you.
5. **Progress you can trust.** Your coach keeps a log in your own words, separates what you've shown from what you've only claimed, and tracks milestones you can show employers.

See [example/](example/) for a complete course for a fictional learner.

## Your information stays with you

- With a file-capable assistant, everything is saved in a `my-plan/` folder on your own Mac. The dashboard only listens on your Mac. You don't need a GitHub account, and nothing is uploaded.
- In an ordinary chat, everything lives in one document you keep, for example in a Claude or ChatGPT Project. Your assistant explains how.
- If you share your CV, the coach uses it only to tailor the interview and doesn't copy your contact details.
- The coach never asks for passwords, payment details or ID numbers, never signs you up for anything, and never buys anything.
- Practice exercises use made-up data. Never put real work data into them.

What your AI provider does with your conversations is set by their own privacy settings, not by this project.

## What's in this repository

| Path | What it is |
| --- | --- |
| [AGENTS.md](AGENTS.md) | The coach's full instructions for assistants with file access (`CLAUDE.md` points to it) |
| [learn.py](learn.py), [App/](App/) | The dashboard and the commands your assistant uses. Standard-library Python, no extra packages |
| [START.md](START.md) | A self-contained version for ordinary chats |
| [interview/](interview/) | Detailed guides for each interview stage, the resource policy and the optional job-market module |
| [templates/](templates/) | The blank profile and settings, and [course-format.md](templates/course-format.md), the format of the course file your assistant writes |
| [example/](example/) | A complete course for a fictional learner |
| [Tests/](Tests/) | Automated checks for the app. They run on GitHub for every change |
| [CHANGELOG.md](CHANGELOG.md), [SECURITY.md](SECURITY.md), [CONTRIBUTING.md](CONTRIBUTING.md) | What changed in each version, how to report a security problem, and how to help |

## Requirements

- A Mac with macOS and Python 3.9 or newer (macOS offers to install it the first time it's needed).
- An AI assistant that can read files and run commands, for the dashboard. Any chat works for the document-only version.
- Windows and Linux aren't supported yet.

## Updating

Ask your assistant: "Update Learning Compass." It downloads the new version, leaves your `my-plan/` folder untouched, checks your course still works and tells you what changed. An open dashboard picks up the new version by itself.

## Stopping or removing it

- **Stop the dashboard:** ask your assistant to stop it, or leave it alone. It stops by itself after four hours unused.
- **Keep a backup:** copy the `my-plan` folder somewhere safe. It holds everything personal: your answers, course, progress and notes.
- **Remove it completely:** stop the dashboard, then delete the `Learning Compass` folder in Documents. Nothing else was installed.

## If something goes wrong

- **"Another program is using port 48780".** Something else on your Mac uses that number. Your assistant can pick another one with `LEARNING_COMPASS_PORT`.
- **The dashboard shows an error about `course.json`.** Ask your assistant to run `python3 -B learn.py check` and fix what it reports.
- **"Progress could not be read".** Ask your assistant to run `python3 -B learn.py repair`. It keeps the damaged file and restores your last good save.
- **The page says to reopen the dashboard.** Ask your assistant to open it again, then reload the page.
- **Python is missing.** If macOS offers to install the Command Line Tools, click Install, wait, then try again.

Still stuck? [Open an issue](https://github.com/mzbrozek/learning-compass/issues/new/choose) and leave out anything personal.

## Works with any career

The interview and the plan format are general: software or data, nursing, trades, design, teaching, management. The coach's knowledge of a field comes from your AI assistant, so for specialised or regulated careers, check key requirements (licences, accreditation) with official sources in your country.

## Contributing

Improvements are welcome: clearer questions, better probes, sharper resource rules, more examples (always fictional). See [CONTRIBUTING.md](CONTRIBUTING.md). Keep everything assistant-neutral and in plain language, and never add real personal data.

## Licence

[MIT](LICENSE). The dashboard's icons come from Lucide, under the licences in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
