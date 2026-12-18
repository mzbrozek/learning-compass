# Learning Compass

A free learning coach that runs inside the AI assistant you already use. It interviews you about the role you want, what you have to work with, and what you can already do. Then it builds a detailed, realistic learning plan around your life and coaches you through it one session at a time.

There's nothing to install or pay for. Learning Compass is a set of plain-text instructions your assistant follows.

## Start with one message

**If your assistant can work with files on your computer** (for example the Claude desktop app, Claude Code, ChatGPT's Codex, or Cursor), send it this:

> Set up Learning Compass for me from https://github.com/mzbrozek/learning-compass and follow its instructions.

It downloads everything, creates your private plan folder and starts the interview.

**If you use an ordinary chat** (for example claude.ai or ChatGPT in a browser or the phone app), send this:

> Read https://raw.githubusercontent.com/mzbrozek/learning-compass/main/START.md and follow it.

If your chat can't open links, open [START.md](START.md), copy all of it, paste it into the chat and add "follow this".

## What happens next

1. **A friendly interview** in five short stages, one question at a time. You can share your CV first so it asks less. You can stop at any point and pick up later.
   - **Roles:** what you want to do, where, by when, and why
   - **Resources:** your time, budget, equipment, and any books or courses you already have
   - **Skills:** what the role needs, how you rate yourself, and a few quick practical questions so the plan starts at the right level
   - **Gaps:** what matters most, what you're already good at, what might get in the way, and whether the timeline is realistic
   - **Plan:** built with you, one phase at a time
2. **A detailed plan.** Every session has a clear goal, steps, an exercise, a way to know you're done, and specific resources (the exact chapter or video, not just "read this book"). Free resources come first. Paid ones only appear if you mention them or ask. You also get recommended certifications, free and paid, ranked by how much they'd help you get hired. Paid exams go into the plan only if you say yes.
3. **Your journey page.** Your assistant gives you a link to a page in your browser showing your next session, your full plan, your progress and your profile. It lives on your computer and updates as you go.
4. **Lessons whenever you like.** Say "continue". Your coach teaches the idea, practises it with you, then lets you try on your own. It never does the exercise for you.
5. **Progress you can trust.** Your coach keeps a log in your own words, separates what you've shown from what you've only claimed, and tracks milestones you can show employers.

See [example/](example/) for a complete plan for a fictional learner.

## Your information stays with you

- With a file-capable assistant, everything is saved in a `my-plan/` folder on your own computer (Mac or Windows). You don't need a GitHub account, and nothing is uploaded.
- In an ordinary chat, everything lives in one document you keep, for example in a Claude or ChatGPT Project. Your assistant explains how.
- If you share your CV, the coach uses it only to tailor the interview and doesn't copy your contact details.
- The coach never asks for passwords, payment details or ID numbers, never signs you up for anything, and never buys anything.
- Practice exercises use made-up data. Never put real work data into them.

What your AI provider does with your conversations is set by their own privacy settings, not by this project.

## What's in this repository

| Path | What it is |
| --- | --- |
| [AGENTS.md](AGENTS.md) | The coach's full instructions for assistants with file access (`CLAUDE.md` points to it) |
| [START.md](START.md) | A self-contained version for ordinary chats |
| [interview/](interview/) | Detailed guides for each interview stage, the resource policy and the optional job-market module |
| [templates/](templates/) | The blank profile, plan and progress files your assistant fills in, and the journey page |
| [example/](example/) | A worked example for a fictional learner. Open `example/journey.html` in your browser to see a journey page |

## Works with any career

The interview and the plan format are general: software or data, nursing, trades, design, teaching, management. The coach's knowledge of a field comes from your AI assistant, so for specialised or regulated careers, check key requirements (licences, accreditation) with official sources in your country.

## Contributing

Improvements are welcome: clearer questions, better probes, sharper resource rules, more examples (always fictional). Keep everything assistant-neutral and in plain language, and never add real personal data.

## Licence

[MIT](LICENSE)
