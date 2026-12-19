# Stage 5: Plan

**Goal:** a detailed, realistic, sequenced course that the learner has reviewed and accepted, written to `my-plan/course.json` in the format of [templates/course-format.md](../templates/course-format.md), passing `python3 -B learn.py check`, and shown in their dashboard.

Read [templates/course-format.md](../templates/course-format.md) and the worked example [example/my-plan/course.json](../example/my-plan/course.json) before you start. Copy the example's structure. Don't invent fields, pages or files.

## Before you write

1. Re-read the whole of `my-plan/profile.md`.
2. Summarise it to the learner in under 200 words: target roles, timeline, hours, budget, top gaps, strengths, risks. Ask them to correct anything.
3. Agree the shape before the detail: "I'm thinking two stages over about N weeks: first …, then …. Does that sound right?"

## How long the course is

The checker prints the total hours and roughly how many weeks that is at their normal weekly hours. Lessons run in order, so a week is simply the next lessons that fit in their weekly hours.

- Fill the time to their target date, minus a buffer of about one week in five for catch-up and busy periods.
- If that would be more than about 16 weeks of lessons, plan the first 12 to 16 weeks in detail and end with an `R` lesson to plan the next stretch together. Say so in `guide.intro`.
- If it doesn't fit, go back to the feasibility decision from stage 4. Never quietly drop a top gap.

## Design rules

- **Fit the hours.** Lesson time in a normal week must not exceed their weekly hours. Keep the stretch hours for catching up. No lesson is longer than their longest focused sitting. Busy periods get lighter weeks.
- **Start with a quick win** in the first week, so they see progress early. A starter lab (four short lessons, see the format guide) is a good first week for most careers.
- **Start with a practical baseline.** Early in the course, add an `H` lesson that checks the essential skills on an unfamiliar task, and repeat the same kind of task near the end (`meta.firstAttempt` and `meta.finalAttempt`).
- **Long poles run throughout.** Essential skills with big gaps get lessons from the first weeks, not a block at the end.
- **Teach, practise, then assess.** Every unit follows the shape in the format guide: `B` teaches with an `intro`, `C` or `B` practises, `A` repeats alone. Every `A` and `H` lesson lists its preparation in `learnFirst`.
- **Regular checks.** An `H` assessment about once a month and an `R` reflection at least every two weeks.
- **Build evidence.** Each target role gets 3 to 6 milestones (`roles.*.milestones`) that produce something they can show employers. Mark those lessons with `career`.
- **Career skills count.** Portfolio, CV (`meta.cvLesson`) and interview practice (`O` lessons) in the last third, sooner if the timeline is short.
- **Hard requirements first.** If a role needs a licence, degree or years of experience the learner lacks, say so plainly in `guide.gaps` and plan the step before it.
- **Two routes.** The `focus` route is the quickest path to the first piece of evidence (4 to 8 weeks). The full route is everything.
- **Resources follow [resource-policy.md](resource-policy.md).** Free first. Paid only with consent, always with a free alternative.
- **Be specific.** Every lesson has a goal (`task`), 2 to 6 steps ending with the exercise, and `success` criteria the learner can check.

## Present it in pieces

First write a minimal course that passes the check: `meta`, `roles`, `skills`, the first stage in `stages` and `units`, and its lessons. Then show one stage at a time: its goal, its units and what they'll be able to do at the end. Ask for changes after each. Write it into `my-plan/course.json` as you go, so nothing is lost if the conversation ends. After each stage, run `python3 -B learn.py check`, run `python3 -B learn.py open --restart` and give them the link so they can look at the map.

## Recommend certifications

Once the stages are agreed, follow [certifications.md](certifications.md): a shortlist of 3 to 6 free and paid certifications ranked by hiring value for their roles and region. Put them in `credentials`, with study blocks in `certLessons` for the ones they choose.

## Fill in the rest

- `skills`: every skill from stage 3, with the scores you recorded and the level each role needs as the `target`.
- `journey`: one entry per unit, with a `uses` sentence for every role.
- `voice`: an audience they'll really face, and one benchmark question from their field.
- `guide`: two or three short paragraphs on what they'll be able to show, and honest `gaps`.
- `meta`: `weeklyHours` from stage 2 (normal and good week), `maxMinutes`, their longest focused sitting, and `language`, the teaching language they chose. Write the lessons in that language too.

## Quality check before you say "done"

Run `python3 -B learn.py check` until it reports no errors. Then go through this list and fix anything that fails:

- [ ] No week is over their weekly hours. No lesson is over their longest sitting.
- [ ] The top three gaps from the profile all start in the first stage.
- [ ] Every `A` and `H` lesson comes after teaching and practice on its skills, and lists them in `learnFirst`.
- [ ] Every lesson has a `recall` question, and every teaching lesson has an `intro` with an `idea`. A voice coach sees only these fields with the title, task and `success`, so they must make sense without the lesson page.
- [ ] There's a reflection at least every two weeks and an assessment about once a month.
- [ ] Every target role has milestones on real lessons.
- [ ] Every resource is free, owned, library or agreed paid. Paid items have a free alternative on the same lesson.
- [ ] Every link was opened, or the learner knows which ones are unchecked.
- [ ] Books name the chapter or section and the edition the learner has.
- [ ] Certifications were recommended (at least one free), each with a checked cost and hiring signal. Paid ones are planned only if the learner said yes.
- [ ] Every example and sample is fictional.

## Done when

- The check passes with no errors.
- The learner has seen every stage in the dashboard and said yes.

Then set **5. Plan** to `done` in the profile and record the acceptance date. Run `python3 -B learn.py open --restart` and give them the link `http://127.0.0.1:48780/`.

**Before the first lesson, finish setup with [jobs.md](jobs.md):** propose job titles to target, then ask once whether they'd like you to find example job ads. Only then ask if they'd like to start the first lesson now.
