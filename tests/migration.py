"""Use synthetic inputs only. Run from the project root via python3 -m tests.migration."""
import os, json
from pathlib import Path
from tools.convert_v1 import HEADERS, SecretBox, pwhash, convert, read_export

phrase = "Synthetic example only"
entries = []
note = dict(id="abc", kind="note", title="Olá", tags=["A"], body="body",
            favorite=True, trashed=False, updated=42)
for header, data in zip(HEADERS, [[note], [["Site", "example", "dummy-only"]]]):
    salt = os.urandom(16)
    key = pwhash.argon2id.kdf(32, phrase.encode(), salt, opslimit=3, memlimit=256*1024**2)
    export = header + salt + SecretBox(key).encrypt(header + json.dumps(data).encode())
    entries.extend(read_export(export, phrase))
output = convert(entries, phrase)
assert b"dummy-only" not in output
Path("work").mkdir(exist_ok=True)
Path("work/migration.ainbweb").write_bytes(output)
