"""Prepare the static files in the disposable Pages checkout."""
import os
from pathlib import Path
import re
from urllib.parse import urlsplit


def prepare(site, repo, url, sha, bundle):
    parsed = urlsplit(url)
    if (parsed.scheme != "https" or not parsed.hostname
            or not re.fullmatch(r"https://[a-zA-Z0-9.\-]+(?:/[a-zA-Z0-9._\-]+)*/?", url)):
        raise ValueError("Unexpected GitHub Pages address")
    if not re.fullmatch(r"[a-zA-Z0-9._-]+/[a-zA-Z0-9._-]+", repo):
        raise ValueError("Unexpected repository name")
    base = url.rstrip("/") + "/"
    index = site / "index.html"
    source = index.read_text()
    for field, value in (("url", base), ("image", base + "share.png")):
        source, count = re.subn(f'(<meta property="og:{field}" content=")[^"]+',
                                lambda m: m[1] + value, source)
        if count != 1:
            raise ValueError("Expected one preview field for " + field)
    mail = os.getenv("RECOVERY_EMAILJS", "")
    if mail:
        if not re.fullmatch(r"[A-Za-z0-9_-]{1,100} service_[A-Za-z0-9_-]+ template_[A-Za-z0-9_-]+", mail):
            raise ValueError("Expected EmailJS public key, service ID and template ID")
        source = source.replace("</head>", f'<meta name="recovery-email" content="{mail}"></head>')
        source = source.replace("connect-src 'self'", "connect-src 'self' https://api.emailjs.com")
    index.write_text(source)
    app = site / "notebook.js"
    source, count = re.subn(r'(window.open\("https://github.com/)[a-zA-Z0-9._-]+/[a-zA-Z0-9._-]+(?=")',
                            lambda m: m[1] + repo, app.read_text())
    if count != 1:
        raise ValueError("Expected one GitHub source link")
    app.write_text(source)
    worker = site / "sw.js"
    code = worker.read_text()
    if code.count("ai-notebook-offline-1'") != 1:
        raise ValueError("Missing offline cache version")
    worker.write_text(code.replace("ai-notebook-offline-1'", f"ai-notebook-offline-{sha}'"))
    (site / "build.txt").write_text(f"{sha} {bundle}\n")


if __name__ == "__main__":
    prepare(Path("site"), os.environ["GITHUB_REPOSITORY"], os.environ["SITE_URL"],
            os.environ["GITHUB_SHA"], os.environ["BUNDLE"])
