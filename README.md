<div align="center">
  <img src="site/icon-192.png" width="72" alt="">
  <h1>AI Notebook</h1>
  <p><strong>Stop digging through old AI chats.</strong><br>Save a prompt once. Fill in what changes. Paste it into any AI.</p>
  <p><a href="https://sailoroarthur.github.io/ai-notebook-web/start.html"><strong>Try a live prompt</strong></a> &nbsp;·&nbsp; <a href="https://sailoroarthur.github.io/ai-notebook-web/"><strong>Open notebook</strong></a> &nbsp;·&nbsp; <a href="#send-this-to-your-agent">Install with an agent</a> &nbsp;·&nbsp; <a href="docs/guide.md">User guide</a></p>
  <a href="https://github.com/sailoroarthur/ai-notebook-web/actions/workflows/pages.yml"><img src="https://github.com/sailoroarthur/ai-notebook-web/actions/workflows/pages.yml/badge.svg?branch=main" alt="Tests and deployment"></a>
  <a href="https://github.com/sailoroarthur/ai-notebook-web/releases/latest"><img src="https://img.shields.io/github/v/release/sailoroarthur/ai-notebook-web?color=17594b&amp;label=release" alt="Latest release"></a>
  <a href="docs/guide.md#where-your-data-goes"><img src="https://img.shields.io/badge/local-first-17594b" alt="Local first"></a>
</div>

## Send this to your agent

Copy this into Codex, Claude Code or another coding agent with access to your computer. It creates a shortcut for your user account. No server or API key needed.

```text
Install AI Notebook for my user account using
https://raw.githubusercontent.com/sailoroarthur/ai-notebook-web/main/INSTALL.md
Review the installer first. Keep my existing browser profile and notebook data intact.
Don’t sign in, read entries or upload anything.
Verify the shortcut and tell me how to open it.
```

**Prefer to install it yourself?** [Open the notebook](https://sailoroarthur.github.io/ai-notebook-web/) and choose **Settings & backup → Install AI Notebook**. You can also just use it in a browser. [All installation options](INSTALL.md)

[![AI Notebook with the Sharpen my idea prompt open, ready to fill in](docs/preview.png)](https://sailoroarthur.github.io/ai-notebook-web/start.html)

## Try it in 20 seconds

1. Open [Sharpen my idea](https://sailoroarthur.github.io/ai-notebook-web/start.html). Replace the café finder example with your own project and audience.
2. Choose **Copy filled prompt** and paste it into your favorite AI. You’ll ask for the riskiest assumption, a free test and a reason to drop the idea.
3. Open the notebook and save your own template with fields like `{{idea}}` and `{{audience}}`. Filling it in leaves the original unchanged.

| What you want to do | How |
| --- | --- |
| Start a chat with context | Select your preferences, project notes and a prompt. Preview the combined text, then copy or export Markdown. |
| Find a prompt you used last month | Search across titles, tags and text. Star your favorites. |
| Remember which email you used | Search Accounts by service, URL or email. Account entries stay out of AI copies and Markdown exports. |
| Work offline | Open the notebook once online and let the browser cache it. Local mode needs no account. |

## Where your notebook lives

| Option | What happens |
| --- | --- |
| **Local** · default | Entries stay in this browser profile. Set a passphrase to protect them. |
| [Google Drive or Proton Drive](docs/guide.md#google-drive-and-proton-drive-backups) | Save a one-time encrypted backup using the system share sheet, a synced folder or a manual upload. No inbox access. |
| [Puter sync](docs/guide.md#one-account-across-devices) · experimental | Edits upload automatically after a pause. Use **Sync now** to fetch other devices’ changes. A separate notebook passphrase is required. |

> [!IMPORTANT]
> Protect your notebook before adding sensitive information. Keep a separate encrypted backup and save the passphrase somewhere safe. An email reset cannot recover it. The app has not been independently audited. Use a dedicated password manager for high-value credentials.

## Build and verify

The app uses vanilla JavaScript, IndexedDB and Web Crypto. Serve the static files locally with Python 3.

```sh
git clone https://github.com/sailoroarthur/ai-notebook-web.git
cd ai-notebook-web
python3 -m http.server 8758 --bind 127.0.0.1 --directory site
```

Open **http://127.0.0.1:8758/**. Localhost is a separate notebook. For tests use Node 24, Python 3 and Chrome on Linux, then run `npm ci --ignore-scripts` and `npm test`.

The [benchmark](docs/performance.md) exercises 3,259 public prompts. On the recorded Linux run, the median editor handler plus layout fell from 611.6 ms to 0.2 ms. The report includes memory, CPU, storage, limitations and raw data.

[Privacy and limits](docs/guide.md#where-your-data-goes) · [Move desktop data](docs/guide.md#move-from-ai-notebook-desktop) · [Self-host](docs/guide.md#run-locally-or-publish) · [Release notes](https://github.com/sailoroarthur/ai-notebook-web/releases) · [Report a bug](https://github.com/sailoroarthur/ai-notebook-web/issues/new/choose)

Please use fictional examples in bug reports. Keep notebooks, passwords, tokens, backups and private screenshots out of public issues.
