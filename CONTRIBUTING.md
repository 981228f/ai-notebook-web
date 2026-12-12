# Contributing to AI Notebook

A useful first contribution is a reproducible bug report, a clearer example prompt, or a test for a mobile layout. Use the repository’s **Issues** tab for ordinary bugs. For privacy or security concerns, follow [SECURITY.md](SECURITY.md).

## Run a local copy

From the repository root, serve only the static app.

```sh
python3 -m http.server 8758 --bind 127.0.0.1 --directory site
```

Open http://127.0.0.1:8758/ in a clean browser profile. Use the starter notes or fictional data. Local mode requires no account or API key. Stop the server before running the full test suite, which uses the same port.

## Find the right files

| Change | Start here |
| --- | --- |
| Editing, search, prompt fields or clipboard | [notebook.js](site/notebook.js) and [UI tests](tests/ui.cjs) |
| Encryption, backups or IndexedDB | [storage.js](site/storage.js) and [library.js](site/library.js) |
| Puter sync and connection recovery | [sync.js](site/sync.js), [cloud tests](tests/cloud.cjs) and [connection tests](tests/connection.cjs) |
| Offline app assets | [sw.js](site/sw.js) and [app manifest](site/app.webmanifest) |

## Test a change

The Linux CI setup uses Node 24, npm, Python 3, Bash, curl and Google Chrome. Set `CHROME` to your browser executable if it lives outside `/usr/bin/google-chrome`.

```sh
npm ci --ignore-scripts
npm test
```

The suite opens a real Puter sign-in popup without signing in. It uses simulated accounts for sync tests and downloads a checksum-pinned public prompt dataset for [performance tests](docs/performance.md). Keep generated files in `work/`.

## Send a pull request

- Describe the user-visible problem, the change and the checks you ran. Include a regression test when fixing a bug.
- For storage changes, test recovery from an older synthetic backup. For sync changes, test interruptions and simultaneous edits. Keep Accounts out of AI copies and Markdown exports.
- For a Puter SDK update, verify the original npm bundle, review the license and update the checksum in [the test script](tests/check.sh).
- Review the diff for credentials, notebook files and private screenshots. Use only fictional examples, including in logs and issue attachments.
