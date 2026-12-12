# Security and privacy

## Report a vulnerability privately

Open this repository’s **Security** tab and choose **Report a vulnerability**. If the option is unavailable, open a public issue asking for a private contact channel **without disclosing the problem**.

Include the affected release or commit, browser, operating system, expected behavior, observed impact and minimal steps using fictional entries. Identify whether the issue involves local storage, an encrypted backup or Puter sync.

Never send recovery PDFs, recovery words, a real notebook, backup, password, passphrase, session token, account email or sign-in link. Keep vulnerability details out of public issues and pull requests until maintainers coordinate disclosure.

## Protect your notebook

- **Local mode** stores the key alongside your entries until you set a passphrase. Choose **Protect notebook** before adding sensitive information. Use a dedicated password manager for high-value credentials. This project has not been independently audited.
- **Unlocked entries** are readable by code running in the app. Browser extensions and other sites sharing the same origin can affect privacy. For stronger isolation, serve the app on a dedicated HTTPS origin.
- **Sharing** copies ordinary notes and prompts as plain text. Accounts are excluded from AI copies and Markdown exports. Review text before sharing it and remember that the clipboard may retain it.
- **Recovery** requires preserved encrypted data and a passphrase, a matching [recovery kit](docs/guide.md#forgot-your-passphrase) or a previously enrolled local code. Test restoration in an isolated profile before changing devices or site addresses. A new hostname has separate browser storage. An account reset cannot recover a lost notebook passphrase.

See the [data flow and limits](docs/guide.md#where-your-data-goes) for details on encryption, cloud metadata and backups.
