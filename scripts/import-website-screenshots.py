#!/usr/bin/env python3
"""Import bare light/dark simulator captures. Requires Pillow and cwebp.

Input: ROOT/{web-language}/{light,dark}/{scene}.png. By default validate
without writing. --prepare caches complete locales under ROOT during capture.
Only --apply can update the website, after the entire collection validates.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import io
import json
from pathlib import Path
import re
import runpy
import subprocess
import tempfile

from PIL import Image, ImageStat


ROOT = Path(__file__).resolve().parents[1]
mapping = runpy.run_path(str(ROOT / "scripts/import-store-screenshots.py"))
SCENES, SECTIONS = mapping["SCENES"], mapping["SECTIONS"]
# Record the simulator language resource, which can differ from the Store locale.
APP_CODES = {"zh": "zh-Hans", "zh-hant": "zh-Hant", "pt-br": "pt-BR", "pt-pt": "pt-PT"}
LOCALES = {lang: APP_CODES.get(lang, lang) for lang in mapping["LOCALES"]}
VERSION = "1.1.1"
PNG_SIZE, WEB_SIZE = (1206, 2622), (804, 1748)
# Taller rows in these locales need the Pro Max viewport above the search bar.
PRO_MAX_MARKETS = {"th", "hi"}
PRO_MAX_SIZE = (1320, 2868)
ENCODER = ["cwebp", "-quiet", "-resize", *map(str, WEB_SIZE), "-sharp_yuv", "-q", "91"]
MANIFEST = ROOT / "docs/screenshot-assets.json"


def write_if_changed(path, data):
    if path.is_file() and path.read_bytes() == data:
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as temp:
        temp.write(data)
    Path(temp.name).chmod(0o644)
    Path(temp.name).replace(path)


def validate_image(data, kind, dimensions, label, mode=None):
    with Image.open(io.BytesIO(data), formats=[kind]) as image:
        if image.size != dimensions or getattr(image, "is_animated", False):
            raise ValueError(f"Expected one {dimensions} {kind} for {label}, got {image.size}")
        image.load()  # Check the whole stream, not just its header.
        if mode:
            # These seven screens have a predominantly light or dark background.
            brightness = sum(ImageStat.Stat(image).mean[:3]) / 3
            if (mode == "light") != (brightness > 128):
                raise ValueError(f"Unexpected appearance for {label}")


def encode(source, cache, key, prepare):
    # Cache entries are bound to both the input and the exact encoder settings.
    hit = next(cache.glob(f"{key}.*.webp"), None)
    if hit:
        data = hit.read_bytes()
        if hashlib.sha256(data).hexdigest() != hit.name.split(".")[1]:
            raise ValueError(f"Bad prepared WebP checksum: {hit.name}")
    else:
        data = subprocess.check_output([*ENCODER, "-o", "-", "--", "-"], input=source)
    digest = hashlib.sha256(data).hexdigest()
    validate_image(data, "WEBP", WEB_SIZE, key)
    if prepare and not hit:
        write_if_changed(cache / f"{key}.{digest}.webp", data)
    return digest, data


def import_locale(lang, source_root, encoder_id, prepare):
    assets, files = {}, {}
    for scene in SCENES:
        pair = {}
        dimensions = PRO_MAX_SIZE if scene == "markets" and lang in PRO_MAX_MARKETS else PNG_SIZE
        for mode in ("light", "dark"):
            relative = f"{mode}/{scene}.png"
            source = (source_root / lang / relative).read_bytes()
            validate_image(source, "PNG", dimensions, f"{lang}/{relative}", mode)
            key = hashlib.sha256(encoder_id + source).hexdigest()
            digest, data = encode(source, source_root / f".webp-{VERSION}", key, prepare)
            src = f"/assets/screenshots/{VERSION}/{lang}/{scene}.{mode}.{digest[:12]}.webp"
            pair[mode] = {
                "src": src, "width": WEB_SIZE[0], "height": WEB_SIZE[1],
                "bytes": len(data), "sha256": digest, "sourceLocale": LOCALES[lang],
                "sourceFile": relative, "sourceMD5": hashlib.md5(source).hexdigest(),
            }
            if dimensions != PNG_SIZE:
                pair[mode]["phoneCrop"] = [0, 0, *dimensions]
            files[ROOT / "static" / src.lstrip("/")] = data
        if pair["light"]["sha256"] == pair["dark"]["sha256"]:
            raise ValueError(f"Identical light and dark screenshots: {lang}/{scene}")
        # Keep legacy fields at scene level for existing manifest readers.
        assets[scene] = {**pair["light"], "dark": pair["dark"]}
    return lang, assets, files


def update_content(text, assets):
    for section, scenes in SECTIONS.items():
        pattern = re.compile(r"^\[\[" + re.escape(section) + r"\]\]\n.*?(?=^\[|^\+\+\+$|\Z)", re.M | re.S)
        if len(pattern.findall(text)) != len(scenes):
            raise ValueError(f"Expected {len(scenes)} images in {section}")
        order = iter(scenes)

        def replace(match):
            block = match.group()
            image = assets[next(order)]
            if len(re.findall(r'^src = ".*"$', block, re.M)) != 1:
                raise ValueError(f"Expected one src per image in {section}")
            block = re.sub(r"^(srcDark|width|height) = .*\n", "", block, flags=re.M)
            fields = (f'src = "{image["src"]}"\nsrcDark = "{image["dark"]["src"]}"\n'
                      f"width = {WEB_SIZE[0]}\nheight = {WEB_SIZE[1]}")
            return re.sub(r'^src = ".*"$', fields, block, flags=re.M)

        text = pattern.sub(replace, text)
    return text


def verify_manifest(manifest):
    for assets in manifest["locales"].values():
        for scene in assets.values():
            for image in (scene, scene["dark"]):
                path = ROOT / "static" / image["src"].lstrip("/")
                data = path.read_bytes()
                if len(data) != image["bytes"] or hashlib.sha256(data).hexdigest() != image["sha256"]:
                    raise ValueError(f"Manifest checksum mismatch: {path}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-root", type=Path, required=True)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--prepare", action="store_true", help="Cache WebPs only for complete locales")
    mode.add_argument("--apply", action="store_true", help="Import the complete set")
    args = parser.parse_args()
    locales = (ROOT / "config/_default/languages.toml").read_text()
    if set(re.findall(r"^\[([a-z]+(?:-[a-z]+)?)\]$", locales, re.M)) != set(LOCALES):
        raise ValueError("Website languages differ from the screenshot mapping")
    complete = [lang for lang in LOCALES if all(
        (args.source_root / lang / mode / f"{scene}.png").is_file()
        for mode in ("light", "dark") for scene in SCENES)]
    if not args.prepare and len(complete) != len(LOCALES):
        parser.error("Incomplete languages: " + ", ".join(sorted(set(LOCALES) - set(complete))))

    encoder_id = subprocess.check_output(["cwebp", "-version"]) + " ".join(ENCODER).encode()
    manifest = {"version": VERSION, "source": "iAssets simulator sample data, light and dark",
                "phoneCrop": [0, 0, *PNG_SIZE], "webSize": WEB_SIZE, "locales": {}}
    packed = {}
    with ThreadPoolExecutor(max_workers=4) as pool:
        jobs = [pool.submit(import_locale, lang, args.source_root, encoder_id, args.prepare)
                for lang in complete]
        for job in jobs:
            lang, assets, files = job.result()
            manifest["locales"][lang] = assets
            packed.update(files)
            print(f"Validated {lang}: {len(files)} images", flush=True)
    if args.prepare:
        print(f"Prepared {len(complete)}/{len(LOCALES)} languages. Website unchanged.")
        return

    pages = {}
    for lang in [*LOCALES, "zh-cn"]:
        page = ROOT / "content" / lang / "_index.md"
        assets = manifest["locales"]["zh" if lang == "zh-cn" else lang]
        pages[page] = update_content(page.read_text(), assets).encode()
    if args.apply:
        for path, data in packed.items():
            write_if_changed(path, data)
        verify_manifest(manifest)
        for path, data in pages.items():
            write_if_changed(path, data)
        write_if_changed(MANIFEST, (json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode())
    print(f"{'Imported' if args.apply else 'Validated'} {len(packed)} images, {len(pages)} pages.")


if __name__ == "__main__":
    main()
