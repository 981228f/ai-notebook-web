<div align="center">
  <a href="https://981228f.github.io/ai-notebook-web/"><img src="docs/banner.svg" width="100%" alt="AI Notebook — Save a prompt once. Reuse it in any chat."></a>
  <p>
    <a href="https://981228f.github.io/ai-notebook-web/"><strong>Open AI Notebook ↗</strong></a>
    &nbsp; · &nbsp; <a href="#send-this-to-your-agent">Install with an agent</a>
    &nbsp; · &nbsp; <a href="docs/guide.md">User guide</a>
    &nbsp; · &nbsp; <a href="#run-it-locally">Self-host</a>
    &nbsp; · &nbsp; <a href="CONTRIBUTING.md">Contribute</a>
  </p>
  <a href="https://github.com/981228f/ai-notebook-web/releases/latest"><img src="https://img.shields.io/github/v/release/981228f/ai-notebook-web?color=17594b&amp;label=release" alt="Latest release"></a>
  <a href="https://github.com/981228f/ai-notebook-web/actions/workflows/pages.yml"><img src="https://github.com/981228f/ai-notebook-web/actions/workflows/pages.yml/badge.svg?branch=main" alt="Test and deployment status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-17594b" alt="MIT License"></a>
</div>

**[Try it in your browser](https://981228f.github.io/ai-notebook-web/)** with no account or API key. On a fresh notebook, open **Sharpen my idea → Fill in**. Enter your idea and audience, then choose **Copy filled prompt**. Paste it into any chat. Your template stays unchanged.

## Send this to your agent

Copy this block into Codex, Claude Code or another coding agent with access to your computer.

```text
Install AI Notebook for my user account. Follow the setup guide at
https://raw.githubusercontent.com/981228f/ai-notebook-web/main/INSTALL.md
Review the installer before running it. Reuse an existing shortcut if it
points to the official app. Keep my browser profile and notebook intact.
Don’t sign in, read entries or upload anything. Verify the shortcut and
tell me where to find it.
```

For a browser install, choose **Settings & backup → Install AI Notebook**. [See all installation options](INSTALL.md).

[![AI Notebook with favorites, tags and the Sharpen my idea template open in the editor](docs/preview.png)](https://981228f.github.io/ai-notebook-web/)

## From a blank chat to a useful first message

Save this in **Prompts → New**. Each `{{field}}` becomes a question when you choose **Fill in**.

```text
I’m building {{project}} for {{audience}}.
I have {{time}} to test whether anyone wants it.
What assumption should I test first, how can I test it for free,
and what result would make you drop the idea?
```

| When you need to… | Use |
| --- | --- |
| Find a prompt you wrote last month | Search by title, text or tag. Star the ones you reuse. |
| Switch AI tools halfway through a project | Select your preferences, project notes and latest decisions. Preview the combined text, then copy or export Markdown. |
| Remember which email you used | Search **Accounts** by service, URL or email. Account entries stay out of AI copies and Markdown exports. |
| Work without a connection | Open the notebook once online. It can reopen offline after the browser caches the app. |

## Where your data lives

**Local by default.** Entries stay in the current browser profile. The app sends nothing to an AI model. You decide what to paste into a chat.

- **[Puter sync](docs/guide.md#one-account-across-devices)** is optional and experimental. Edits upload encrypted after a pause. On your other device, use **Cloud sync → Sync now** to fetch them.
- **[Encrypted backups](docs/guide.md#google-drive-and-proton-drive-backups)** include Accounts and Trash. Download a snapshot or save one to Google Drive or Proton Drive using your device’s file picker or share sheet.

> [!IMPORTANT]
> Choose **Protect notebook** before adding sensitive information. Keep a separate backup and save the passphrase somewhere safe. Save all four [recovery PDFs](docs/guide.md#forgot-your-passphrase) separately. Any three unlock a matching notebook if you forget your password. Email cannot reset it. AI Notebook has not been independently audited. Use a dedicated password manager for high-value credentials.

[Privacy and limits](docs/guide.md#where-your-data-goes) · [Move desktop data](docs/guide.md#move-from-ai-notebook-desktop) · [Report a security issue](SECURITY.md)

## Run it locally

The app uses vanilla JavaScript, IndexedDB and Web Crypto. Python 3 can serve it directly from the checkout.

```sh
git clone https://github.com/981228f/ai-notebook-web.git
cd ai-notebook-web
python3 -m http.server 8758 --bind 127.0.0.1 --directory site
```

Open [localhost](http://127.0.0.1:8758/). This address has its own notebook, separate from the hosted app. [Self-hosting and deployment guide](docs/guide.md#run-locally-or-publish).

## Contribute

[Read the contributor guide](CONTRIBUTING.md) · [Report a bug](https://github.com/981228f/ai-notebook-web/issues/new/choose) · [Browse releases](https://github.com/981228f/ai-notebook-web/releases)

Use the sample prompts to reproduce a problem. Keep real notebooks, passwords, tokens and personal screenshots out of public issues.

To run the checks on Linux with Node 24, Python 3 and Chrome, use `npm ci --ignore-scripts` followed by `npm test`. The [benchmark report](docs/performance.md) covers 3,259 public prompts, including editor timings, memory use and the cost of saving one edit.

## License

AI Notebook’s original code and documentation are available under the [MIT License](LICENSE). You can use, modify and distribute them, including commercially. Keep the copyright and permission notice with copies or substantial portions.

The optional Puter SDK has its own [Apache 2.0 license](site/PUTER-LICENSE.txt) and [dependency notices](site/THIRD-PARTY-NOTICES.txt).
