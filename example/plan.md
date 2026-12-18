# Learning plan: from retail operations to data analyst

> Fictional example. For: Alex · Created: 2026-11-06 · Starts: 2026-11-09 · Weekly hours: 6 · Aim: entry-level Data Analyst (or Reporting Analyst) by September 2027

## Summary

Alex already thinks like an analyst: they ask the right questions and explain numbers well. The plan adds the technical core employers screen for (SQL, data cleaning, Power BI), lets December's peak season run as light practice weeks, and ends with two portfolio case studies built on retail scenarios Alex can talk about with real confidence.

## The route at a glance

| Phase | Weeks | Goal | Session hours |
| --- | --- | --- | --- |
| 1. Foundations | 1–11 | Write basic SQL, clean messy data, make clear charts, first look at Power BI | 33 |
| 2. Analysis and dashboards | 12–26 | Join tables, summarise with statistics, build a Power BI dashboard | about 60 |
| 3. Portfolio and applications | 27–42 | One end-to-end capstone, two case studies, CV and interview practice | about 64 |

Session hours are time with the coach. The rest of each week goes on reading the assigned sections, finishing exercises and catching up.

## Weekly rhythm

| Slot | Usually | Length |
| --- | --- | --- |
| Tuesday evening | learn session | 90 min |
| Thursday evening | practice or review session | 60 min, plus 30 min reading |
| Saturday morning | build, project or assess session, then a break, then exercises and catch-up | 90 min + 90 min |

Lighter weeks: weeks 4–8 (December) are 3 hours, with practice and review only and no new topics. Sundays are always free.

## Milestones for each role

### Data Analyst · `data-analyst`

| ID | Milestone | Evidence it produces | Sessions |
| --- | --- | --- | --- |
| m1 | Cleaned a messy dataset and explained every change | Before/after file and a one-page change log | u4-s5 |
| m2 | Answered five business questions with SQL | Query file with a plain-language answer under each query | u5-s3 |
| m3 | End-to-end analysis with a recommendation | Capstone write-up, reviewed by a friend in the field | u8-s1, u8-s2, u8-s3, u8-s4, u8-s5, u8-s6 |
| m4 | Portfolio with two case studies | Portfolio folder with two one-page case studies | u9-s1, u9-s2 |
| m5 | Mock interview with a technical task | Coach scorecard and Alex's own notes | u10-s3 |

### Reporting / BI Analyst · `reporting-analyst`

| ID | Milestone | Evidence it produces | Sessions |
| --- | --- | --- | --- |
| m6 | A Power BI dashboard for a fictional store chain | Dashboard file and screenshots | u7-s3 |
| m7 | Explained a dashboard to a non-specialist | Two-minute walkthrough notes and the coach's feedback | u7-s4 |

## Phase 1: Foundations · weeks 1–11

**Goal:** by week 11, Alex writes basic SQL queries, cleans a messy export without losing the original, chooses clear charts, and has opened Power BI.

### Unit u1: thinking like an analyst · weeks 1–2

**Goal:** turn Alex's instincts into a repeatable method and get a quick win in week one.

#### u1-s1 · From a vague request to an analysis question

- **Mode:** learn · **Time:** 60 min · **Skills:** business-questions, portfolio
- **Objective:** turn a vague request into a specific question, the data it needs, and how the answer will be used
- **Steps:**
  1. The coach explains the question → data → answer → decision loop with one retail example.
  2. Together: rewrite "why are sales down?" into three precise questions.
  3. Start a decision log (a plain document) for the portfolio.
- **Exercise:** rewrite three made-up manager requests into analysis questions, each naming the data needed
- **Done when:**
  - Each question names a measure, a period and a comparison
  - Alex explains in their own words why "compared to what?" matters
- **Resources:** none needed. The coach teaches this one.
- **Portfolio prompt:** note one request from your own experience you'd now phrase differently (no real company data)

#### u1-s2 · Quick win: a pivot table and a trend chart

- **Mode:** build · **Time:** 90 min · **Skills:** spreadsheets, data-visualisation
- **Objective:** go from 2,000 rows of made-up sales to a monthly trend chart per store
- **Steps:**
  1. The coach supplies a made-up sales sheet (4 stores, 12 months).
  2. Build a pivot table: sales by store by month.
  3. Make a line chart with one line per store. Remove anything that doesn't help.
- **Exercise:** answer "which store's sales fell most in the last quarter?" with the chart and one sentence
- **Done when:**
  - The pivot totals match the raw total
  - The chart has a title that states the finding, not just the topic
- **Resources:**
  - `a` · [Create a PivotTable to analyze worksheet data](https://support.microsoft.com/en-us/office/create-a-pivottable-to-analyze-worksheet-data-a9a84538-bfe9-40a9-a8e9-f99134456576) · whole page · free · checked 2026-12-18

#### u1-s3 · Choosing an effective chart

- **Mode:** learn · **Time:** 90 min · **Skills:** data-visualisation
- **Objective:** pick the right chart for a comparison, a trend or a part-to-whole, and remove clutter
- **Steps:**
  1. Read chapter 2 of the library copy, then talk through the main chart types with the coach.
  2. Together: redesign a cluttered made-up chart.
  3. Skim chapter 3 on clutter.
- **Exercise:** redesign the 9-slice pie chart from the skills interview and explain the choice
- **Done when:**
  - The redesign uses sorted bars or a better alternative, with a reason
  - Alex names two kinds of clutter they removed
- **Resources:**
  - `a` · *Storytelling with Data* (Cole Nussbaumer Knaflic, 2015) · Chapter 2 "Choosing an effective visual" and chapter 3 "Clutter is your enemy!" · library

#### u1-s4 · First look at Power BI

- **Mode:** learn · **Time:** 60 min · **Skills:** bi-tool
- **Objective:** install Power BI Desktop, load a spreadsheet and make one visual
- **Steps:**
  1. Install Power BI Desktop (free, Windows).
  2. Work through the "Get started" module's first units.
  3. Load the sales sheet from u1-s2 and recreate the trend chart.
- **Exercise:** add a slicer so the chart can be filtered by store
- **Done when:**
  - The chart matches the spreadsheet version
  - The slicer filters correctly
- **Resources:**
  - `a` · [Power BI Desktop](https://www.microsoft.com/en-us/power-platform/products/power-bi/desktop) · download page · free · checked 2026-12-18
  - `b` · [Get started building with Power BI](https://learn.microsoft.com/en-us/training/modules/get-started-with-power-bi/) · first three units · free · checked 2026-12-18

#### u1-s5 · Set up your portfolio folder

- **Mode:** build · **Time:** 60 min · **Skills:** portfolio
- **Objective:** a portfolio structure that every later project drops into
- **Steps:**
  1. The coach shows what a one-page case study contains: question, data, method, finding, recommendation, what you'd do next.
  2. Create the folder and a template page.
  3. Write a first draft "about me" paragraph that tells the operations-to-analyst story.
- **Exercise:** fill in the template for the u1-s2 quick win
- **Done when:**
  - The template has all six parts
  - The quick-win page fits on one screen
- **Resources:** none needed

### Unit u2: SQL basics · weeks 2–3

**Goal:** select, filter, sort and summarise a single table.

#### u2-s1 · Your first SELECT and WHERE

- **Mode:** learn · **Time:** 90 min · **Skills:** sql
- **Objective:** write SELECT queries with WHERE conditions on one table
- **Steps:**
  1. The coach explains tables, rows and columns using the sales sheet Alex knows.
  2. Do SQLBolt lessons 1 and 2 in the browser.
  3. Install DB Browser for SQLite and open the coach's made-up `orders` database.
- **Exercise:** list all orders over 50 from March, in the local database
- **Done when:**
  - The query returns the rows the coach expects
  - Alex explains what WHERE does without notes
- **Resources:**
  - `a` · [SQLBolt lesson 1: SELECT queries 101](https://sqlbolt.com/lesson/select_queries_introduction) · lessons 1–2 · free · checked 2026-12-18
  - `b` · [DB Browser for SQLite](https://sqlitebrowser.org/) · download page · free · checked 2026-12-18

#### u2-s2 · Filtering and sorting

- **Mode:** practice · **Time:** 90 min · **Skills:** sql
- **Objective:** combine conditions, sort results and limit rows
- **Steps:**
  1. Quick recap of u2-s1.
  2. SQLBolt lessons 3 and 4.
  3. Five rising-difficulty questions on the `orders` table.
- **Exercise:** find the ten largest orders from Store 2 in the last quarter
- **Done when:**
  - All five practice queries run and return sensible results
  - Alex spots the mistake in a query the coach breaks on purpose
- **Resources:**
  - `a` · [SQLBolt lesson 4: Filtering and sorting query results](https://sqlbolt.com/lesson/filtering_sorting_query_results) · lessons 3–4 · free · checked 2026-12-18

#### u2-s3 · Counting and totals with GROUP BY

- **Mode:** learn · **Time:** 90 min · **Skills:** sql
- **Objective:** use COUNT, SUM, AVG and GROUP BY to summarise
- **Steps:**
  1. The coach links GROUP BY to the pivot table Alex already knows.
  2. SQLBolt lessons 10 and 11.
  3. Rebuild the u1-s2 pivot table in SQL.
- **Exercise:** total sales and number of orders per store per month
- **Done when:**
  - The SQL totals match the pivot table
  - Alex explains the difference between WHERE and HAVING
- **Resources:**
  - `a` · [SQLBolt lesson 10: Queries with aggregates](https://sqlbolt.com/lesson/select_queries_with_aggregates) · lessons 10–11 · free · checked 2026-12-18

#### u2-s4 · Review: weeks 1–3

- **Mode:** review · **Time:** 60 min · **Skills:** business-questions, data-visualisation, sql
- **Objective:** recall and apply everything so far without notes
- **Steps:**
  1. Recall questions, one at a time.
  2. One mixed task: question → query → chart.
- **Exercise:** a made-up manager asks "which store has the most small orders?" Phrase the question, write the query, sketch the chart.
- **Done when:**
  - The question is precise and the query runs
  - Alex names one thing to revisit
- **Resources:**
  - `a` · [SQLBolt review: simple SELECT queries](https://sqlbolt.com/lesson/select_queries_review) · whole page · free · checked 2026-12-18

### Unit u3: peak-season practice · weeks 4–8 (light weeks, 3 hours)

**Goal:** keep SQL and charts fresh through December without new topics. In weeks 4–7, repeat u3-s1 and u3-s2 each week. The coach supplies a fresh made-up dataset each time. Week 8 is u3-s3.

#### u3-s1 · SQL drills

- **Mode:** practice · **Time:** 90 min · **Skills:** sql
- **Objective:** write the queries from u2 faster and with fewer errors
- **Steps:**
  1. Five questions on a new made-up dataset.
  2. One "spot the bug" query.
- **Exercise:** five queries, timed loosely, without looking at earlier answers
- **Done when:**
  - At least four of five are correct first time
  - The bug is found and explained
- **Resources:** none needed. The coach supplies the data.

#### u3-s2 · Chart makeovers

- **Mode:** review · **Time:** 90 min · **Skills:** data-visualisation, spreadsheets
- **Objective:** recall chart choice and decluttering
- **Steps:**
  1. Recall questions on u1-s3.
  2. Make over one cluttered made-up chart.
- **Exercise:** the makeover, plus a one-sentence title stating the finding
- **Done when:**
  - The chart type fits the message
  - The title states a finding
- **Resources:** `a` from u1-s3 (library book) if needed

#### u3-s3 · SQL check 1

- **Mode:** assess · **Time:** 60 min · **Skills:** sql
- **Objective:** show independent single-table SQL on an unseen dataset
- **Steps:**
  1. The coach checks u2 and u3 are done.
  2. Three unfamiliar questions, one at a time, with one follow-up each.
- **Exercise:** three questions on an unseen made-up dataset (filter, sort, group)
- **Done when:**
  - Two of three are correct without help
  - The coach records an observed SQL level
- **Resources:** none (no notes during the check)

### Unit u4: cleaning data · weeks 9–11

**Goal:** clean messy data methodically, keep the original, and explain every change.

#### u4-s1 · Spotting problems in a messy export

- **Mode:** learn · **Time:** 90 min · **Skills:** data-cleaning
- **Objective:** find duplicates, inconsistent labels, text dates and blanks, and decide what to do with each
- **Steps:**
  1. The coach explains the "never edit the original" rule and a change log.
  2. Read the Microsoft guide together and try three of its techniques.
  3. Find every problem in a small made-up export.
- **Exercise:** list every problem in a made-up returns export, with a proposed fix for each
- **Done when:**
  - At least eight of the ten planted problems are found
  - Each fix is written in the change log
- **Resources:**
  - `a` · [Top ten ways to clean your data](https://support.microsoft.com/en-us/office/top-ten-ways-to-clean-your-data-2844b620-677c-47a7-ac3e-c2e157d1db19) · whole page · free · checked 2026-12-18

#### u4-s2 · Clean a messy returns export

- **Mode:** practice · **Time:** 90 min · **Skills:** data-cleaning, spreadsheets
- **Objective:** apply the fixes from u4-s1 in a copy, with a change log
- **Steps:**
  1. Copy the original.
  2. Fix store labels, dates and duplicates.
  3. Check the row count before and after.
- **Exercise:** produce a clean file and a change log for the made-up export
- **Done when:**
  - Row counts are explained (e.g. "removed 14 duplicates")
  - No mixed date formats remain
- **Resources:** `a` from u4-s1

#### u4-s3 · Review: SQL and cleaning

- **Mode:** review · **Time:** 45 min · **Skills:** sql, data-cleaning
- **Objective:** recall u2 and u4-s1 before combining them
- **Steps:**
  1. Recall questions, one at a time.
  2. Explain the change log idea back to the coach.
- **Exercise:** answer five recall questions without notes
- **Done when:**
  - Four of five answered correctly
- **Resources:** none needed

#### u4-s4 · Cleaning with SQL

- **Mode:** learn · **Time:** 90 min · **Skills:** sql, data-cleaning
- **Objective:** use TRIM, LOWER, REPLACE and CASE to standardise values in a query
- **Steps:**
  1. The coach shows each function on the store-label problem.
  2. Together: standardise "Store 4", "store4" and "Store 04".
- **Exercise:** a query that returns one clean store name per row for the whole returns table
- **Done when:**
  - Exactly four distinct store names come back
  - Alex explains why this is safer than editing by hand
- **Resources:**
  - `a` · [SQLite built-in scalar functions](https://www.sqlite.org/lang_corefunc.html) · trim(), lower(), replace() · free · checked 2026-12-18

#### u4-s5 · Mini case: why are returns up at Store 3?

- **Mode:** project · **Time:** 90 min · **Skills:** data-cleaning, sql, business-questions, portfolio
- **Objective:** clean, analyse and explain a small made-up case end to end
- **Steps:**
  1. Phrase the question.
  2. Clean the data (with a change log).
  3. Query, chart and write a one-page case study using the portfolio template.
- **Exercise:** the case study itself
- **Done when:**
  - The finding is supported by a query and one chart
  - The change log explains every cleaning step
- **Resources:** `a` from u4-s1, `a` from u4-s4
- **Portfolio prompt:** what was the one data problem that would have changed the answer if you'd missed it?

#### u4-s6 · Cleaning check

- **Mode:** assess · **Time:** 60 min · **Skills:** data-cleaning
- **Objective:** show independent cleaning on an unseen export
- **Steps:**
  1. The coach checks u4-s1 to u4-s5 are done.
  2. One unseen export, one follow-up question.
- **Exercise:** clean an unseen made-up export and explain three decisions
- **Done when:**
  - Eight of ten planted problems handled
  - The coach records an observed level
- **Resources:** none (no notes during the check)

#### u4-s7 · Review: phase 1

- **Mode:** review · **Time:** 60 min · **Skills:** sql, data-cleaning, data-visualisation, bi-tool
- **Objective:** consolidate phase 1 before moving on
- **Steps:**
  1. Recall questions across the phase.
  2. Update the portfolio page from u4-s5.
- **Exercise:** explain the u4-s5 case study in two minutes
- **Done when:**
  - The explanation covers question, method, finding and next step
- **Resources:** none needed

## Phase 2: Analysis and dashboards · weeks 12–26

*Shortened in this example: only the main sessions are listed. A real plan lists every session, including extra practice and review, with the full detail shown in phase 1.*

| Session | Title | Mode | Time | Skills |
| --- | --- | --- | --- | --- |
| u5-s1 | Joining two tables | learn | 90 | sql |
| u5-s2 | Join practice on store and product tables | practice | 90 | sql |
| u5-s3 | Five business questions in SQL | project | 90 | sql, business-questions, portfolio |
| u5-s4 | SQL check 2 | assess | 60 | sql |
| u5-s5 | Review: SQL | review | 60 | sql |
| u6-s1 | Averages, medians and outliers | learn | 90 | statistics |
| u6-s2 | Spread and comparing groups | learn | 90 | statistics |
| u6-s3 | Statistics on the returns data | practice | 90 | statistics, sql |
| u6-s4 | Review: statistics | review | 60 | statistics |
| u7-s1 | Loading and modelling data in Power BI | learn | 90 | bi-tool |
| u7-s2 | Report design in Power BI | learn | 90 | bi-tool, data-visualisation |
| u7-s3 | Build a store-chain dashboard | build | 90 | bi-tool, data-visualisation |
| u7-s4 | Explain the dashboard to a non-specialist | practice | 60 | stakeholder-communication, bi-tool |
| u7-s5 | Power BI check | assess | 60 | bi-tool |

Main resources for phase 2:

- [SQLBolt lesson 6: Multi-table queries with JOINs](https://sqlbolt.com/lesson/select_queries_with_joins) · free · checked 2026-12-18
- [OpenIntro Statistics](https://www.openintro.org/book/os/) · chapter 2 "Summarizing data" · free PDF · checked 2026-12-18
- [Khan Academy: summarizing quantitative data](https://www.khanacademy.org/math/statistics-probability/summarizing-quantitative-data) · free · not checked (the site blocked the automated check)
- [Design effective reports in Power BI](https://learn.microsoft.com/en-us/training/paths/create-use-analytics-reports-power-bi/) · free · checked 2026-12-18

## Phase 3: Portfolio and applications · weeks 27–42

*Shortened in this example, in the same way as phase 2.*

| Session | Title | Mode | Time | Skills |
| --- | --- | --- | --- | --- |
| u8-s1 | Capstone: define the question with a "manager" | project | 90 | business-questions, stakeholder-communication |
| u8-s2 | Capstone: get and clean the data | project | 90 | data-cleaning, sql |
| u8-s3 | Capstone: analyse | project | 90 | sql, statistics |
| u8-s4 | Capstone: dashboard | project | 90 | bi-tool, data-visualisation |
| u8-s5 | Capstone: write-up and recommendation | project | 90 | stakeholder-communication, portfolio |
| u8-s6 | Capstone: review with a friend in the field | review | 60 | portfolio |
| u9-s1 | Case study 1: polish the returns case | build | 90 | portfolio |
| u9-s2 | Case study 2: the capstone | build | 90 | portfolio |
| u9-s3 | CV for analyst roles | build | 90 | portfolio |
| u9-s4 | Review: portfolio | review | 60 | portfolio |
| u10-s1 | Interview stories from operations | learn | 60 | interviewing |
| u10-s2 | SQL interview tasks | practice | 90 | sql, interviewing |
| u10-s3 | Mock interview | assess | 90 | interviewing, sql, stakeholder-communication |
| u10-s4 | Review: what to keep practising | review | 60 | interviewing |

**Optional stretch (only in good weeks):** Python for analysis. [Kaggle Learn: Python](https://www.kaggle.com/learn/python), then [Kaggle Learn: Pandas](https://www.kaggle.com/learn/pandas), then chapter 5 of [Python for Data Analysis, 3rd edition](https://wesmckinney.com/book/pandas-basics.html) (free online edition). All free, checked 2026-12-18.

## Checkpoints

| After | Checkpoint | Questions |
| --- | --- | --- |
| u4 | End of foundations | Is 6 h/week still realistic? Does SQL feel independent yet? Still aiming for September? |
| u7 | End of analysis | Data Analyst or Reporting Analyst first? Worth taking the Power BI exam? |
| u9 | Before applying | Are both case studies ready to show? Has the friend reviewed one? |

## Recommended certifications

Ranked by hiring value for entry-level data roles in the Netherlands. Paid exams are scheduled only if Alex agrees.

| ID | Certification | Provider · type | Cost (checked) | Hiring signal | Free preparation | When | Chosen? |
| --- | --- | --- | --- | --- | --- | --- | --- |
| pl-300 | [Power BI Data Analyst Associate](https://learn.microsoft.com/en-us/credentials/certifications/data-analyst-associate/) | Microsoft · proctored exam | Paid exam. Price shown on the official page by country (checked 2026-12-18) | Named in some BI analyst ads. The strongest signal on this list for the reporting role | All Microsoft Learn preparation is free | Phase 2, after u7 | Decide at the u7 checkpoint |
| kaggle-learn | [Kaggle Learn course certificates](https://www.kaggle.com/learn) (Intro to SQL, Pandas) | Kaggle · free completion certificate | Free (checked 2026-12-18) | Low: shows initiative and current practice, not proof of skill | The courses themselves | Phase 1–2, alongside u2 and u5 | Yes |
| google-da | [Google Data Analytics Certificate](https://www.coursera.org/professional-certificates/google-data-analytics) | Google via Coursera · completion certificate | Paid subscription (checked 2026-12-18) | General entry-level signal. Covers ground this plan already covers | This plan's SQL, spreadsheet and dashboard units | — | Not chosen: Alex's budget is 0 |

## Risks and what we'll do about them

| Risk | Plan |
| --- | --- |
| December peak season | Weeks 4–8 are light practice weeks with no new topics |
| Falling behind and giving up | No dates on individual sessions. A missed week moves everything back, nothing is "behind" |
| Not knowing what's good enough | Every session has "done when" criteria. A friend reviews the capstone |

## Cost summary

- Free resources: SQLBolt, Microsoft Learn, Microsoft Support, SQLite docs, DB Browser for SQLite, Power BI Desktop, OpenIntro Statistics, Khan Academy, Kaggle Learn, Python for Data Analysis (online edition)
- Owned or library: *Storytelling with Data* (library)
- Paid, only where agreed: none yet. The PL-300 exam is decided at the u7 checkpoint
- Free certificates: Kaggle Learn course certificates

## Plan changes

| Date | Change | Why |
| --- | --- | --- |
| | | |
