# Enable recovery emails on GitHub Pages

This optional integration sends a fixed guide. It does not verify notebook ownership, issue keys or change a password. The browser sends the recipient address and public routing identifiers to EmailJS only when the user requests delivery. EmailJS and the connected mail provider process delivery data. Without a sender, users can download the guide or open a draft in their own mail app.

1. In [EmailJS](https://dashboard.emailjs.com/), connect a dedicated sender under **Email Services** and test it. Check [plan limits](https://www.emailjs.com/pricing/). Prefer a transactional provider for public traffic.
2. Create a template with **To Email** set to `{{to_email}}`. Use a fixed sender and subject **AI Notebook recovery instructions**. Leave CC, BCC and auto-reply off. Paste the following fixed body. Do not add other variables.

> Keep your browser data. Don’t close or refresh an unlocked notebook.
>
> Open the notebook in the original browser profile and site. Choose **Forgot my password?** and download a locked backup. It still needs the original passphrase.
>
> If you previously saved a code, choose **Use recovery code**, enter it in the notebook and set a new passphrase. Save a fresh code in **Settings & backup**.
>
> Otherwise check your password manager and any device still unlocked. On an unlocked copy, choose **Settings & backup → Save with a different passphrase** if available.
>
> Email cannot unlock encrypted entries. Never send anyone a passphrase or recovery code. If you did not request this guide, ignore this message.

3. Disable template history where possible. Public identifiers can be reused to exhaust the quota or send unwanted copies of this guide. Restrict origins where supported, monitor usage and disable the template if abused. The browser cooldown cannot enforce a server limit.
4. In **GitHub → Settings → Secrets and variables → Actions → Variables**, create `RECOVERY_EMAILJS` with three space-separated values, in this order.

   ```text
   PUBLIC_KEY service_ID template_ID
   ```

   Use the public key from **Account**. Never include a private key, password or access token. All three values are published.
5. Run **Actions → Test and publish AI Notebook → Run workflow** on main. Test **Forgot my password? → Email me instructions → Send instructions** with your own inbox. An accepted request does not confirm inbox delivery. To disable sending, disable the template, remove the variable and rerun the workflow.
