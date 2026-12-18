# Recommending certifications

**Goal:** a short, honest list of certifications that would make the learner more hireable for their target roles in their region. It covers free and paid options, with what each really signals, what it costs, and where it fits in the plan.

Do this during stage 5, after the phases are agreed and before the learner accepts the plan. Recommending a paid certification is fine. Putting it in the schedule needs the learner's yes.

## Build the shortlist

For each target role, consider three kinds:

| Kind | Examples of what to look for | Typical hiring weight |
| --- | --- | --- |
| **Free certificates and badges** | Vendor learning paths that end in a free certificate or badge, free course certificates from recognised providers, free fundamentals exams or vouchers when a vendor offers them | Low to medium: shows initiative and current knowledge. Good early quick wins |
| **Paid industry certifications** | Proctored exams from the vendor or professional body the role depends on, at associate or professional level | Medium to high when job ads in the region name them |
| **Required licences or accreditations** | Regulated professions (healthcare, finance, law, engineering, trades, teaching) | Mandatory where they apply: the plan must lead to them |

Then pick **3 to 6 in total**, at least one of them free, ranked by hiring value for the learner's roles and region.

## For each recommendation, record

- **Name, provider and level**, with the official link in `links` (the date you checked goes in the course's `meta.checked`)
- **Cost:** exam price in local currency if known, whether free preparation exists, any free vouchers or discounts (students, unemployed people, events). Check the official page. Prices change
- **Hiring signal:** why it helps. Name the evidence (e.g. "named in 4 of 6 saved ads", "the vendor's partner programme requires it", "regulator requires it") or say plainly "general signal, not often named in ads"
- **Prerequisites and effort:** experience required, rough study hours, exam format
- **Validity:** how long it lasts and what renewal involves
- **Where it fits in the plan:** which phase, and which sessions prepare for it
- **Already held?** Never recommend one the learner already has (check the CV)

## Be honest about what certificates are worth

- A certificate shows that someone studied and passed a test. Employers weigh projects, experience and interviews more. Say so.
- Separate **completion certificates** (finishing a course) from **proctored exams** (supervised and identity-checked). They carry very different weight.
- Don't recommend a pile of low-value badges to pad a CV.
- If a certification is commonly named in ads but the learner lacks its experience prerequisites, say so and suggest the step before it.
- Name employer-only or partner-only programmes as such if individuals can't register.

## Present and decide

Show the shortlist as a table, best value first, and ask:

> "Which of these would you like in your plan? Paid exams only go in if you say yes. I've included free preparation for every one."

Record their choices. Chosen ones go in the course's `credentials`, with study blocks in `certLessons` and a target date range in `detail`. Ones that weren't chosen stay in `credentials` with "Not chosen: <reason>" at the start of `detail`, so they can revisit them later. Studying never proves an award. The learner tells you when they've received it.

## Never

- Buy, register, book an exam or enter payment details for them
- Claim an exam exists, costs a certain amount or is required without checking an official source. If you can't check, mark it "not checked"
- Share live exam questions or "brain dumps". These breach exam rules and can get a certification revoked
