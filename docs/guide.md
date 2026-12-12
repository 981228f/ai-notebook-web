# AI Notebook guide

[Open the notebook](https://981228f.github.io/ai-notebook-web/) · [Installation](../INSTALL.md)

## Start in one minute

1. Open the app in a current browser. On a phone, tap the menu at the top left. Local mode needs no account, subscription, AI key or installation. Bookmark it or add it to your home screen.
2. Try **Sharpen my idea → Fill in**. Fill the blanks, copy the result, then paste into your preferred chat. The original stays editable. The five starters can be edited or moved to Trash.
3. Select **Protect notebook** before using sensitive data. Set a unique passphrase of at least 12 characters and save it separately. **Losing the passphrase can mean permanently losing your data.**
4. Open **Settings & backup → Download encrypted backup**. Keep a copy outside the browser. Clearing site data, a private window closing or device storage eviction can erase the local copy.

## Forgot your passphrase?

**If you forget your password, you need your recovery kit or a previously enabled recovery code.** Neither email nor a Puter password reset can decrypt your notebook.

### Set up the kit before a lockout

1. Choose **Protect notebook**. For an existing protected notebook, go to **Settings & backup → Create 24-word recovery kit** while you still know its password. If it syncs with Puter, sign in to the same account first.
2. Download the four numbered PDFs. Select **Verify all 4 PDFs** and choose the four original files together. Verification runs in the browser. Finish the passphrase step to activate the kit. If you cancel, the downloaded set cannot unlock anything. Match the kit ID in Settings before relying on it.
3. Move the PDFs out of Downloads and keep them separately. Check whether Downloads is automatically synced. Anyone with three sheets and a copy of the notebook can read everything, including saved passwords. Never share these files or words with support, a chatbot or a public repository.
4. Download a fresh encrypted backup and store it separately. The PDFs hold key material only. They do not restore deleted browser data on their own. A kit cannot open backups created before activation or exports made with **Save with a different passphrase**.

### Recover access

- On the original device, choose **Forgot your password? → Use recovery kit**. Match the kit ID. Select any three original PDFs or type the eight words from each under its sheet number. Leave one missing row blank. Set a new local passphrase within two minutes. The kit remains valid.
- On another device, sign into the same Puter account and choose **Use recovery kit** when asked to open the cloud notebook. Or open **Restore encrypted backup**, select a matching backup, and choose **Use recovery kit**. A new local destination needs its own kit and passphrase before importing.
- Other devices, the cloud passphrase and old backups retain their passwords. A local reset does not revoke the old cloud credential. Joining another cloud notebook switches to that notebook's kit. Back up before merging.
- A one-time code created separately works only in the browser that created it. **Use recovery code** consumes it. If another device is unlocked, keep it open and use **Save with a different passphrase** to make an independent backup. Otherwise preserve your locked backup and check your password manager. Kits cannot be created retroactively.

### How the kit works

The browser generates 24 independent random indices into the 2,048-word English BIP-39 vocabulary. The first three sheets each carry eight words. The fourth carries the bitwise XOR of each column, so any three reconstruct the phrase. Two sheets expose partial information and leave 88 unknown random bits. This is a notebook-specific format, incompatible with wallet recovery. The phrase protects a separate encrypted copy of the notebook key using the same key derivation and authenticated encryption as a passphrase. The phrase and plaintext sheets are never uploaded by the app. Encrypted backups and synced notebooks carry the wrapped key and kit ID. The kit is reusable and cannot be revoked by changing the local password. This design has not been independently audited.

## Google Drive and Proton Drive backups

1. Choose **Settings & backup → Back up to Google Drive or Proton Drive**. If prompted, protect the notebook with a passphrase. Keep this passphrase separate from the file.
2. On a supported phone, choose **Share encrypted file** and select a Drive app you trust. On a desktop, use **Save to a folder** and pick a folder your Drive client syncs. Only the options supported on your device appear.
3. If your Drive app is missing from the picker, choose **Download file** and upload the encrypted file yourself in [Google Drive](https://drive.google.com/) or [Proton Drive](https://drive.proton.me/). Check the file arrived before relying on it. The notebook cannot verify the external upload.
4. On another device, download the file. Choose **Settings & backup → Restore encrypted backup** and select the .ainbweb or .ainbweb.txt file. Enter the backup passphrase. A fresh guest notebook will also ask you to create its own local passphrase first. If you restore into a notebook already linked to Puter, restored entries will sync to that account.

This is a snapshot, including Accounts and Trash. Make a fresh copy after changes. The app has no direct access to your Drive or Gmail account. The share sheet may offer a .txt extension for compatibility. The file still contains encrypted entries. No provider login is required to create or restore a backup.

## One account across devices

- On the first device select **Cloud sync → Sign in with Puter**. Allow the sign-in popup. Use the sign-in options offered in the provider window. If you choose Google there, your synced entries still use Puter storage. If already signed in, choose **Connect notebook**. Confirm the account, set your notebook passphrase if prompted and wait for **Synced just now**.
- Click sign-in once and complete the popup. Wait for the account check to finish. Temporary network and service errors trigger up to three retries with increasing delays. A blocked or canceled popup, account mismatch, quota or permission error needs your attention. The app never reopens sign-in automatically. If a write confirmation is lost, it checks for the existing wrapped key before accepting it. An existing cloud notebook will never be replaced during setup.
- On your other device, open the **same site**, select **Cloud sync**, sign into the same permanent Puter account, enter the notebook passphrase and choose **Unlock & merge**. This adds local entries you created or edited to that account. Untouched samples on the joining device are skipped. A different protected local notebook gets re-encrypted under the cloud notebook key when joining. Back up first.
- **Saved** means saved to this browser. Edits are queued for upload after six quiet seconds. Wait for **Changes uploaded** before switching devices. Use **Cloud sync → Sync now** on the receiving device to fetch changes. Downloads also run at unlock or reconnect when idle. There is no continuous polling. Some sync operations pause editing. If offline or interrupted, unlock and retry sync when connected.
- A simultaneous edit can produce two copies. Review both before removing one. Sync includes Accounts and Trash. **Delete forever** propagates to other devices. Keep backups independent of sync.
- **Sign out** ends the provider session and locks the notebook. The encrypted local copy remains linked to that account. Use separate browser profiles for different accounts. This version has no cloud passphrase reset, account unlink or one-click cloud wipe.
- Email identifies the account. The separate notebook passphrase unlocks its contents. A provider password reset cannot recover that key. [Puter authentication](https://docs.puter.com/Auth/signIn/) and [usage limits](https://docs.puter.com/rate-limits-and-quotas/) apply. Verification or credits may be required by the provider. AI Notebook does not request payment. Stay local to avoid provider usage.
- **Cloud is experimental.** Tests cover the real sign-in popup, blocked popups, interrupted first connections, queued sync and two databases with a simulated provider. A signed-in transfer between two real accounts or devices has not been verified. Test with a harmless note before relying on it.

## Everyday use

| Goal | How |
| --- | --- |
| Find a forgotten login | **Accounts → New**. Record service, email, URL and optionally a password. Search by any of the first three. Passwords are excluded from search. |
| Save a reusable prompt | **Prompts → New**. Type `{{audience}}` or `{{task}}` anywhere. Repeated fields use the same answer. |
| Give a chat context | Choose the checkbox above the list, select notes in order, review the combined text, then copy or export Markdown. Account entries are excluded. |
| Organize | Star frequent notes, add tags, search multiple terms, or sort by title or date. Restore mistakes from Trash. |
| Import or back up | Import .md or .txt in Settings. Restore an encrypted .ainbweb file with its backup passphrase. Restore merges entries and preserves conflicts. Repeating a merge may create duplicates. |

Keyboard shortcuts include **Alt+N** for a note, **Alt+P** for a prompt, **Ctrl/Cmd+K** for search, **Alt+C** to copy, **Ctrl/Cmd+S** to save and **Alt+L** to lock. Browser and OS shortcuts may override these.

## Where your data goes

- The public repository contains the app, samples, tests and documentation. It contains no user notebooks. GitHub Pages serves static files and receives web requests. There is no app analytics, AI API or notebook server operated by this repository.
- Browser storage uses IndexedDB. **Unprotected mode stores the key beside your data.** Anyone with access to that browser profile could read it. Protection creates a fresh encryption key and rewrites the entries. Previous guest copies may remain in device backups. Protected notebooks stay unlocked while the tab is idle by default. Lock manually with **Alt + L** before stepping away, or choose **Settings & backup → Enable 5-minute auto-lock** in each browser. Reloading or reopening the notebook requires your passphrase. Stay until **Saved**, especially on mobile.
- Each record uses AES-256-GCM, a fresh random 96-bit nonce and a random 128-bit revision bound as additional data. PBKDF2-HMAC-SHA256 with a 16-byte random salt and 600,000 rounds wraps the notebook key. See [OWASP work factors](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#pbkdf2). Larger non-account entries use gzip when smaller. Backups include the wrapped key, all active records and Trash.
- Cloud sync uses [private Puter KV writes](https://docs.puter.com/KV/set/). The notebook passphrase stays in the browser. Puter receives the sign-in details, wrapped key, encrypted records, sizes and transfer metadata. The browser stores an account identifier and username for connected notebooks. Changed entries upload under new revisions before previous revisions are retired. Deletions, rollback and missing records cannot be prevented by record encryption.
- **Unaudited software.** Use a dedicated password manager for high-value credentials. A compromised device, extension, hosting account, same-origin script or SDK could read unlocked data. GitHub Pages projects under the same hostname share a browser origin. Use a dedicated HTTPS origin for stronger isolation. [GitHub Pages usage limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) apply. Provider authentication takes place on Puter.
- Clipboard history and exported Markdown may keep plaintext. Nothing scans ordinary notes for secrets. Review the preview before sharing. Never put passwords in prompts.
- Limits include 250,000 bytes per serialized entry, 64 tags per entry, 220,000 bytes per text import, 128 MiB per backup restore, browser storage quotas and available memory. All entries are decrypted into memory on unlock. Use one tab at a time. Modern Web Crypto, IndexedDB, Web Locks and compression APIs are recommended. Offline use needs one successful online load and a working service worker.

## Move from AI Notebook desktop

The web edition starts separately. For a single note, export Markdown in the desktop app and import it in Settings. For encrypted migration, export a desktop **.ainb** notebook backup and optionally a **.vault** password backup. In a local checkout run the following with Python 3, PyNaCl and cryptography installed. You can omit either input.

```sh
python3 tools/convert_v1.py ~/Downloads/notes.ainb ~/Downloads/accounts.vault -o ~/Downloads/import.ainbweb
```

Enter the original passwords at the terminal prompts, then choose a passphrase for the new backup. The converter needs about 256 MiB for Argon2id, operates offline and refuses to overwrite the destination. In the web app select **Settings & backup → Restore encrypted backup**. Check the result before enabling sync or removing originals. Never commit exports.

## Moving to a different site address

Before a username change or domain move, download an encrypted backup from **Settings & backup** on every device with unsynced edits. Test a restore in an isolated browser profile. Keep your passphrase separate. A new hostname has its own browser storage. Do not rely on the same Puter account finding the old notebook at a new site address.

After the move, redeploy the site and verify the new URL. Open it in your regular browser, check for existing entries and restore the backup if needed. Reconnect sync only after checking which notebook is present. Update your bookmarks and launchers. If you maintain a deployment, also check repository remotes, README links, agent instructions, release assets and the repository homepage. Stop using the old hostname.

## Run locally or publish

```sh
python3 -m http.server 8758 --bind 127.0.0.1 --directory site
```

Open http://127.0.0.1:8758/ in a browser. Use HTTPS outside localhost. Different origins have separate local storage and may have separate provider namespaces. Only serve the contents of `site/`. No build step or environment secrets are needed.

For GitHub Pages, enable **Settings → Pages → GitHub Actions** on a public fork. Push to main or dispatch the workflow. It checks the editor and sync, runs benchmarks, versions the offline cache, verifies the uploaded artifact ID and name, serializes deployments, and compares the live files against the exact release. Close existing tabs and reopen to activate a new offline cache. The Pages workflow uses the publishing repository and its configured Pages URL for the source link and social preview metadata. On a different host update og:url and og:image in site/index.html. For a fork, also update the README, installation guide and launcher destination if you want them to point to your instance. On another host change the cache version in `sw.js` for each release.

For development, use Node 24, npm, Python 3 and Google Chrome on Linux. Install the test dependencies via `npm ci --ignore-scripts`, then run `npm test`. Set `CHROME` if Chrome is outside /usr/bin/google-chrome. To include desktop migration, first run `PYTHONPATH=. python3 tests/migration.py` with the two Python libraries installed, then `MIGRATION=1 npm test`.

[The benchmark report](performance.md) includes the source corpus, raw measurements, limitations and regression checks. The optional browser SDK is the unmodified dist/puter.cjs from [@heyputer/puter.js 2.6.5](https://www.npmjs.com/package/@heyputer/puter.js/v/2.6.5), shipped under its [Apache 2.0 license](PUTER-LICENSE). The app loads it only for cloud features.
