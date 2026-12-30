#!/usr/bin/env python3
"""Decodifica imágenes/APK guardados como texto base64 en el repo (en partes).
© 2026 Héctor Valencia."""
import base64, glob, json, pathlib, sys
root = pathlib.Path(__file__).resolve().parent.parent
site = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else root / "_site"
site.mkdir(parents=True, exist_ok=True)
manifest = {}
for f in sorted(glob.glob(str(root / "assets*.b64.json"))):
    manifest.update(json.loads(pathlib.Path(f).read_text(encoding="utf-8")))
for rel, encoded in manifest.items():
    target = site / rel
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(base64.b64decode(encoded))
    print("asset", rel, target.stat().st_size)
parts = sorted(glob.glob(str(root / "apk.part*.b64")))
if parts:
    encoded = "".join(pathlib.Path(p).read_text(encoding="utf-8") for p in parts)
elif (root / "apk.b64").exists():
    encoded = (root / "apk.b64").read_text(encoding="utf-8")
else:
    encoded = ""
if encoded:
    apk = root / "viajeros-con-pasaporte.apk"
    apk.write_bytes(base64.b64decode(encoded))
    print("apk", apk.stat().st_size)
