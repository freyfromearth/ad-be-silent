"""Check all downloads against source and keep Chromium audio behavior in sync."""

import hashlib
import json
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]

for folder in ["edge", "opera"]:
    for name in ["background.js", "watch.js", "popup.html", "popup.css"]:
        if (ROOT / "chrome" / name).read_bytes() != (ROOT / folder / name).read_bytes():
            raise SystemExit(f"chrome/{name} and {folder}/{name} differ")

for folder, prefix in [
    ("addon", "Ad-Be-Silent"),
    ("tester", "Ad-Be-Silent-Test"),
    ("opera", "Ad-Be-Silent-Opera-GX"),
    ("chrome", "Ad-Be-Silent-Chrome"),
    ("edge", "Ad-Be-Silent-Edge"),
]:
    source = ROOT / folder
    manifest = json.loads((source / "manifest.json").read_bytes())
    package = ROOT / "downloads" / f"{prefix}-{manifest['version']}.zip"
    files = {f.relative_to(source).as_posix(): f for f in source.rglob("*") if f.is_file()}
    with ZipFile(package) as archive:
        if sorted(archive.namelist()) != sorted(files):
            raise SystemExit(f"Unexpected or missing files in {package.name}")
        for name, file in files.items():
            if archive.read(name) != file.read_bytes():
                raise SystemExit(f"{name} differs in {package.name}")
    print(hashlib.sha256(package.read_bytes()).hexdigest(), package.name)
