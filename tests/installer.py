import os
from pathlib import Path
import plistlib
import tempfile
from unittest.mock import patch
from tools.install import install, launcher, URL

with tempfile.TemporaryDirectory() as tmp, patch.dict(os.environ, {"XDG_DATA_HOME": ""}):
    home = Path(tmp)
    (home / "Desktop").mkdir()
    for platform in ["linux", "darwin", "win32"]:
        file, data = launcher(home, platform)
        assert home in file.parents
        if platform == "darwin":
            assert plistlib.loads(data) == {"URL": URL}
        elif platform == "win32":
            assert data.decode().splitlines() == ["[InternetShortcut]", "URL=" + URL]
        else:
            assert f"Exec=xdg-open {URL}" in data.decode().splitlines()
        install(file, data)
        install(file, data)
        file.write_bytes(b"existing launcher")
        try:
            install(file, data)
        except SystemExit:
            assert file.read_bytes() == b"existing launcher"
        else:
            raise AssertionError("Did not protect a pre-existing launcher")
