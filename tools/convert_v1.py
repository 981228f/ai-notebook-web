"""Offline conversion from AI Notebook desktop exports to a web backup."""
import argparse
import base64
import getpass
import hashlib
import json
import os
import pathlib
import re
import time
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from nacl import pwhash
from nacl.exceptions import CryptoError
from nacl.secret import SecretBox

HEADERS = (b"AINB-backup-v1\0", b"AINB-vault-v1\0")


def read_export(data, password):
    header = next((h for h in HEADERS if data.startswith(h)), None)
    if not header:
        raise ValueError("Expected a desktop .ainb or .vault export")
    payload = data[len(header):]
    key = pwhash.argon2id.kdf(32, password.encode(), payload[:16],
                              opslimit=3, memlimit=256 * 1024**2)
    plain = SecretBox(key).decrypt(payload[16:])
    if not plain.startswith(header):
        raise ValueError("Mismatched export type")
    rows = json.loads(plain[len(header):])
    if header == HEADERS[1]:
        return [dict(kind="login", id=os.urandom(16).hex(), title=name,
                     username=user, password=secret, url="", body="", tags=[],
                     trashed=False, favorite=False, updated=int(time.time()*1000))
                for name, user, secret in rows]
    for row in rows:
        if row["kind"] not in ("note", "prompt"):
            raise ValueError("Invalid note type")
        if not re.fullmatch("[0-9a-f]{32}", row["id"]):
            row["id"] = hashlib.sha256(row["id"].encode()).hexdigest()[:32]
        if len(row["tags"]) > 64 or any(len(t.encode("utf-16-le")) > 128 for t in row["tags"]):
            raise ValueError("Reduce tags to 64 per entry and 64 characters each")
    return rows


def b64(data):
    return base64.b64encode(data).decode("ascii")


def convert(rows, password):
    if len(password.strip()) < 12:
        raise ValueError("Use at least 12 characters")
    key, salt, nonce = os.urandom(32), os.urandom(16), os.urandom(12)
    kek = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 600000)
    wrapped = AESGCM(kek).encrypt(nonce, key, b"ainb1/master")
    info = dict(version=1, salt=b64(salt), iv=b64(nonce), wrapped=b64(wrapped))
    records = []
    for row in rows:
        rev, iv = os.urandom(16).hex(), os.urandom(12)
        data = json.dumps(row, ensure_ascii=False, separators=(",", ":")).encode()
        if len(data) > 250000:
            raise ValueError("Split entries exceeding 250 KB first")
        box = AESGCM(key).encrypt(iv, data, b"ainb1/p" + rev.encode())
        records.append(dict(rev=rev, box="p"+b64(iv)+b64(box)))
    out = json.dumps(dict(format="ai-notebook-1", info=info, records=records)).encode()
    if len(out) > 128 * 1024**2:
        raise ValueError("Output exceeds the 128 MiB import limit")
    return out


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("exports", nargs="+", type=pathlib.Path)
    parser.add_argument("-o", "--output", type=pathlib.Path, required=True)
    args = parser.parse_args()
    if args.output.suffix != ".ainbweb":
        parser.error("Use the .ainbweb output extension")
    os.umask(0o077)
    try:
        rows = []
        for path in args.exports:
            rows.extend(read_export(path.read_bytes(), getpass.getpass(f"{path.name} password: ")))
        password = getpass.getpass("New backup passphrase (12+ characters): ")
        if password != getpass.getpass("Repeat passphrase: "):
            parser.error("Passphrases differ")
        backup = convert(rows, password)
        with args.output.open("xb") as file:
            file.write(backup)
        print(f"Wrote {len(rows)} encrypted entries. Use Settings & backup → Restore encrypted backup.")
    except (CryptoError, ValueError, OSError, TypeError, KeyError) as error:
        parser.error("Conversion failed. Check passwords, export sizes, format and destination. " + type(error).__name__)
