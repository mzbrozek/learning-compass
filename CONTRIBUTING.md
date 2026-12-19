# Contributing

Thank you for helping. Improvements are welcome: clearer interview questions, better quick probes, sharper resource rules, fixes to the dashboard and more examples.

## Ground rules

- **Fictional data only.** Never add real names, employers, CVs, plans or notes, including your own. The example learner is invented.
- **Works with any assistant.** Instructions must work in Claude, ChatGPT, Codex, Cursor and others. Don't rely on one product's features.
- **Plain language.** People who have never used a terminal read the README and the interview text.
- **Standard library only.** The app must run on the Python that ships with macOS (3.9) with nothing to install.
- **Keep the learner in charge.** The coach never does exercises for the learner, never signs them up or buys anything, and never claims skills they haven't shown.

## Making a change

1. Fork the repository and make your change on a branch.
2. Run the checks from the project folder:

   ```bash
   /usr/bin/python3 -B -m unittest discover -s Tests
   ```

   ```bash
   LEARNING_COMPASS_PLAN=example/my-plan /usr/bin/python3 -B learn.py check
   ```

3. If you changed the dashboard, try it with the example course:

   ```bash
   LEARNING_COMPASS_PLAN=example/my-plan /usr/bin/python3 -B learn.py open
   ```

4. Add a line under a new "Unreleased" heading in [CHANGELOG.md](CHANGELOG.md).
5. Open a pull request and say what changed and how you checked it.

A maintainer reviews every pull request. Tests from forks run only after a maintainer approves them.
