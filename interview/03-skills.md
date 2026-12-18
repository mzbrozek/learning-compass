# Stage 3: Skills

**Goal:** an honest map of the skills each target role needs, the level each needs, and the learner's current level, checked with short probes rather than taken on trust.

This is the longest stage. Tell the learner roughly how long it will take (usually 30 to 60 minutes) and offer to split it across two sittings. Save after each skill area.

## The level scale

Use the same five levels everywhere and show the learner this table once:

| Level | Name | Means |
| --- | --- | --- |
| 0 | New | Has never used it |
| 1 | Aware | Knows what it is and why it matters, can follow someone else doing it |
| 2 | Guided | Can do it with a tutorial, template or help |
| 3 | Independent | Does typical tasks alone and fixes common problems |
| 4 | Expert | Handles unusual cases, makes judgement calls, teaches others |

## Step 1: build the skill map together

1. Draft 8 to 20 skills the target roles need, grouped into areas:
   - **core**: the field's main technical or craft skills
   - **tools**: the specific software, equipment or methods employers expect
   - **domain**: knowledge of the industry or subject
   - **professional**: communication, stakeholder work, planning, ownership
   - **career**: portfolio, CV, interviewing, networking in that field
2. For each skill, propose the level the role needs (`required_level`) and how much it matters for getting hired (`importance`: 1 nice to have, 2 important, 3 essential).
3. Base the draft on your knowledge of the role at the chosen seniority and region. If the learner shared job ads, use them and say so. Label the whole map as a draft.
4. Walk the learner through it and ask: "Does this match what you've seen? Anything missing or overrated?" Their knowledge of the market wins over yours where they have direct evidence.

## Step 2: self-rating

For each skill: "Where would you put yourself on the 0 to 4 scale, and why?" The "why" matters. Ask for a recent example of using the skill. Record their level as `self_level`.

## Step 3: quick probes

For every skill rated 1 or higher, ask at least one short probe, and two for essential skills (importance 3). Say why first: "I'll ask a quick practical question, not to test you, but to make sure the plan starts at the right place."

Good probes:

- are concrete scenarios with fictional details ("A manager sends you this table and asks…")
- can be answered in conversation in two to five minutes
- separate the levels: a level-2 person can describe the steps, a level-3 person anticipates problems, a level-4 person weighs trade-offs
- cover the skill itself, not trivia or memorised definitions

Probe patterns that work in almost any field:

- **Explain**: "How would you explain X to a new colleague?"
- **Walk-through**: "Here's a situation… what would you do first, and then?"
- **Spot the problem**: "Here's a short example with a mistake in it. What's wrong?"
- **Trade-off**: "When would you choose A over B?"
- **Debrief**: "Tell me about a time you used this. What would you do differently now?"

After each answer, give one line of feedback and record an `observed_level`. If it differs from the self-rating, say so kindly and specifically ("you described the steps well, the part to grow is handling exceptions, so I'll put this at 2"). Let the learner disagree. If they give new evidence, update the level. Don't teach during the probe. Offer a short explanation afterwards if they want one.

For skills rated 0, don't probe. Record `observed_level` as `null`.

Keep the tone encouraging. Probes are for calibration, not judgement.

## Step 4: transferable strengths

Ask: "What are you known for being good at, at work or outside it?" Map those strengths to the skill map (e.g. "resolving customer complaints" maps to stakeholder communication). These often lift the `professional` area and become strong interview stories.

## Done when

- Every skill has `required_level`, `importance` and `self_level`.
- Every skill rated 1 or higher has at least one probe recorded (two for essential skills).
- The learner has reviewed and accepted the final map.

## Write it down

Fill in **3. Skills** in `my-plan/profile.md`. Save after each skill area, not only at the end.

- One row per skill: a number (1, 2, 3 … in order, as the course file uses), the name, area, which target roles need it, the level needed, importance, the self-rating, the observed level (blank if not probed), and the **current** level with its basis. The current level is the observed level if there is one, otherwise the self-rating.
- One row per probe: the made-up scenario, a one-line summary of what they showed, and the level it suggests.
- List transferable strengths underneath.

Set the stage status to `done` when the "done when" list is met.
