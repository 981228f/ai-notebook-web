"""Install a launcher to the public site in the current user's account only."""
import os
from pathlib import Path
import plistlib
import sys

URL = "https://sailoroarthur.github.io/ai-notebook-web/"
NAME = "AI Notebook Web"


def launcher(home, platform):
    if platform == "darwin":
        return home / "Desktop" / (NAME + ".webloc"), plistlib.dumps({"URL": URL})
    if platform == "win32":
        return home / "Desktop" / (NAME + ".url"), (
            "[InternetShortcut]\r\nURL=" + URL + "\r\n").encode()
    if not platform.startswith("linux"):
        raise SystemExit("Open " + URL + " and use Settings & backup → Install AI Notebook.")
    base = Path(os.environ.get("XDG_DATA_HOME") or home / ".local/share")
    if not base.is_absolute():
        raise SystemExit("Use an absolute XDG_DATA_HOME.")
    path = base / "applications" / "io.github.sailoroarthur.AINotebookWeb.desktop"
    return path, f"""[Desktop Entry]
Version=1.0
Type=Application
Name={NAME}
Comment=Open AI Notebook in the default browser
Exec=xdg-open {URL}
Icon=accessories-text-editor
Terminal=false
Categories=Office;
Keywords=AI;Prompts;Notes;Notebook;
""".encode()


def install(target, data):
    if target.is_symlink():
        raise SystemExit("An existing link is in the way. No changes made.")
    if target.suffix == ".desktop":
        target.parent.mkdir(exist_ok=True, parents=True)
    if not target.parent.is_dir():
        raise SystemExit("Desktop folder unavailable. Use the browser install option.")
    try:
        with target.open("xb") as out:
            out.write(data)
    except FileExistsError:
        if not target.is_file() or target.read_bytes() != data:
            raise SystemExit(f"Existing shortcut preserved. Check its destination manually at {target}")
    if target.read_bytes() != data:
        raise SystemExit("Launcher verification failed.")
    print(f"Verified {target}\nOpens {URL}")


if __name__ == "__main__":
    install(*launcher(Path.home(), sys.platform))
