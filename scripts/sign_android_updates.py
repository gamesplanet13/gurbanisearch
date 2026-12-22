#!/usr/bin/env python3
"""Sign the six APKs; reject any signer, package name or version mismatch.
This intentionally does not publish or modify the live update manifest.
"""
import json
import os
import re
import subprocess
from pathlib import Path

root = Path(__file__).resolve().parent.parent
tools = Path(os.environ["ANDROID_HOME"]) / "build-tools" / "35.0.0"
release = json.loads((root / "android-updates.json").read_text())
out = root / "signed-updates"
out.mkdir(exist_ok=True)
ks = Path(os.environ["APK_KEYSTORE"])
alias = os.environ["KEYALIAS"]
roles = ("controller", "searcher", "projection", "book", "camera", "sangat")


def run(tool, *args, capture=False):
    return subprocess.run([str(tools / tool), *map(str, args)], check=True, text=True,
                          stdout=subprocess.PIPE if capture else None).stdout


def identity(apk):
    report = run("apksigner", "verify", "--print-certs", apk, capture=True)
    fingerprints = re.findall(r"Signer #\d+ certificate SHA-256 digest: ([a-fA-F0-9]+)", report)
    if len(fingerprints) != 1:
        raise RuntimeError(f"{apk.name}: expected exactly one verified signer")
    return fingerprints[0].lower()


def metadata(apk):
    info = run("aapt", "dump", "badging", apk, capture=True)
    m = re.search(r"package: name='([^']+)' versionCode='(\d+)'", info)
    if not m:
        raise RuntimeError(f"Cannot read package/version from {apk.name}")
    return m.group(1), int(m.group(2))


updated = {}
for role in roles:
    prior = release[role]
    old_name = prior["apkUrl"].split("/")[-1]
    old = root / "apk" / old_name
    if not old.is_file():
        raise RuntimeError(f"Missing previous trusted release: {old_name}")
    old_id, old_ver = metadata(old)
    old_signer = identity(old)
    unsigned = list((root / "android/app/build/outputs/apk" / role / "release").glob("*.apk"))
    if len(unsigned) != 1:
        raise RuntimeError(f"Expected exactly one release APK for {role}")
    new_id, new_ver = metadata(unsigned[0])
    if new_id != old_id or new_ver <= old_ver or old_ver != prior["versionCode"]:
        raise RuntimeError(f"{role}: incorrect package or non-increasing version")
    aligned = out / f"{role}-aligned.tmp.apk"
    signed = out / f"Gurbani_{role}_{new_ver}.apk"
    run("zipalign", "-p", "-f", "4", unsigned[0], aligned)
    run("apksigner", "sign", "--ks", ks, "--ks-key-alias", alias,
        "--ks-pass", "env:STOREPASS", "--key-pass", "env:KEYPASS",
        "--v1-signing-enabled", "true", "--v2-signing-enabled", "true",
        "--v3-signing-enabled", "true", "--out", signed, aligned)
    aligned.unlink()
    idsig = signed.with_suffix(signed.suffix + ".idsig")
    idsig.unlink(missing_ok=True)
    if identity(signed) != old_signer:
        signed.unlink(missing_ok=True)
        raise RuntimeError(f"{role}: signer does not match current release; no update published")
    if metadata(signed) != (new_id, new_ver):
        raise RuntimeError(f"{role}: signed APK metadata mismatch")
    updated[role] = {"versionCode": new_ver, "apkUrl":
        f"https://gamesplanet13.github.io/gurbanisearch/apk/{signed.name}"}
    print(f"Verified {role}: package {new_id}, {old_ver} -> {new_ver}, original signer unchanged")

(out / "android-updates.json").write_text(json.dumps(updated, indent=2) + "\n")
print("All six updates verified. Publish all six APKs and manifest together after review.")
