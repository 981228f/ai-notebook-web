# Install AI Notebook

Use the public web edition at **https://sailoroarthur.github.io/ai-notebook-web/**. A launcher opens this same address in the default browser. The first visit needs internet access. Everything below is optional if you just want to use the link.

## Install with a browser

Open the notebook in the browser profile where you want to keep your entries. Choose **Settings & backup → Install AI Notebook**. If the browser offers installation, accept it. Otherwise use its install or bookmark menu. On iOS, open the link in Safari and use **Share → Add to Home Screen**. Install support varies by browser.

An installed app or another profile may have separate storage. If you already have entries, download an encrypted backup first. Confirm you can see them before relying on a new installation.

## Instructions for a coding agent

The requested task is a user-level shortcut to the official web app. Keep the current notebook and authentication intact. No account, administrator permission, background service, browser extension, dependency installation or cloud configuration is needed.

1. Check for an existing **AI Notebook Web** launcher for the URL above. Reuse it if it already points there. Leave other shortcuts untouched, including the original desktop edition.
2. Use an existing checkout of [this repository](https://github.com/sailoroarthur/ai-notebook-web) or fetch the release in a fresh temporary directory. Review [tools/install.py](tools/install.py) before running it. Confirm it only writes the intended launcher and contains the official URL. Never pipe a remote response into a shell.
3. Run the installer as the current user with Python 3.9 or later. On Linux and macOS use `python3 tools/install.py`. On Windows use `py -3 tools/install.py`. If Python is unavailable or the desktop folder is redirected, prefer the browser route instead of installing dependencies.
4. Read the resulting launcher to verify its destination. Verify the public URL responds successfully without inspecting the user's browser data. Do not open private entries, read credentials, accept permissions on behalf of the user, set up sync or upload a backup.
5. Report the launcher location, verified URL and how to remove the shortcut. If a managed device blocks installation, provide the official link. Do not change device policy.

For a fresh checkout of this release, use a new destination path.

```sh
git clone --depth 1 --branch v2.1.0 https://github.com/sailoroarthur/ai-notebook-web.git
cd ai-notebook-web
```

## What changes

| Platform | Launcher |
| --- | --- |
| Linux | AI Notebook Web in the application menu under Office. The desktop file goes in the user's XDG applications directory and runs xdg-open. |
| macOS | AI Notebook Web.webloc on the current user's Desktop |
| Windows | AI Notebook Web.url on the current user's Desktop |

The installer refuses to overwrite unrelated files. Remove just the launcher to undo the shortcut installation. Clearing browser storage can erase notebooks. The launcher always opens the current hosted version. For a separate origin or a pinned offline deployment see the [self-hosting instructions](docs/guide.md#run-locally-or-publish).
