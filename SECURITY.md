# Security

## Supported versions

Only the latest release gets fixes. To update, ask your assistant to update Learning Compass. It runs `git pull` and never touches your `my-plan/` folder.

## How Learning Compass protects you

- **The dashboard is local.** It listens only on `127.0.0.1`, so other devices on your network can't reach it.
- **Requests are checked.**
  - Every request must carry a random token that the page gets when it loads.
  - Requests from other websites are refused by their Host and Origin headers.
  - A strict Content Security Policy blocks outside scripts.
- **Your files stay in one place.**
  - Your answers, course, progress and notes live in `my-plan/`, which git ignores.
  - The dashboard reads notes only from its notes folder.
- **Nothing is uploaded by default.** Voice review sync is off unless you set it up. Even then, only the lesson's course text and a random review ID are sent, never your notes, results or evidence.
- **There are no extra packages.** The app uses only Python's standard library, so there's no dependency to compromise.

## Reporting a problem

Please report security problems privately:

1. Open the repository's **Security** tab.
2. Choose **Report a vulnerability**.

Please don't open a public issue for these.

Include the steps to reproduce the problem and what an attacker could do with it. **Never include your own plan, CV, notes or other personal data.** Make up an example instead.

We aim to reply within 7 days.
