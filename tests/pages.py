from pathlib import Path
from tempfile import TemporaryDirectory
import shutil
from tools.pages import prepare

for base in ["https://new-owner.github.io/my-fork/", "https://example.org"]:
    with TemporaryDirectory() as tmp:
        site = Path(tmp)
        for name in ["index.html", "notebook.js", "sw.js"]:
            shutil.copy(Path("site") / name, site)
        prepare(site, "new-owner/my-fork", base, "abcdef", "pages-1-2")
        assert base.rstrip("/") + "/share.png" in (site / "index.html").read_text()
        assert "github.com/new-owner/my-fork" in (site / "notebook.js").read_text()
        assert "ai-notebook-offline-abcdef" in (site / "sw.js").read_text()
        assert (site / "build.txt").read_text() == "abcdef pages-1-2\n"
print("Pages links and offline cache verified for a renamed repository and a custom domain")

from unittest.mock import patch
with TemporaryDirectory() as tmp:
    site = Path(tmp)
    for name in ["index.html", "notebook.js", "sw.js"]:
        shutil.copy(Path("site") / name, site)
    with patch.dict("os.environ", RECOVERY_EMAILJS="public service_test template_test"):
        prepare(site, "owner/project", "https://example.org", "abcdef", "pages-1-2")
    html = (site / "index.html").read_text()
    assert '<meta name="recovery-email" content="public service_test template_test">' in html
    assert "connect-src 'self' https://api.emailjs.com" in html
