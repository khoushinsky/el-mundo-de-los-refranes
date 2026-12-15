#!/usr/bin/env python3
"""Extract an auditable wording manifest from the pinned Wikipedia article."""
import argparse
from html import unescape
import json
from pathlib import Path
import re
from urllib.request import Request, urlopen

ARTICLE = "https://en.wikipedia.org/wiki/Spanish_proverbs"
REVISION = 1391025054
LICENSE = "https://creativecommons.org/licenses/by-sa/4.0/"
PERMALINK = f"https://en.wikipedia.org/w/index.php?title=Spanish_proverbs&oldid={REVISION}"
OUTPUT = Path(__file__).resolve().parents[1] / "src/content/wikipedia-source.json"


def clean(markup):
    markup = re.sub(r"<sup\b[^>]*>.*?</sup>", "", markup, flags=re.S)
    return " ".join(unescape(re.sub(r"<[^>]+>", "", markup)).split())


def section(markup, title):
    return re.search(
        rf'<section\b[^>]*aria-labelledby="{title}"[^>]*>(.*?)</section>', markup, re.S
    ).group(1)


def extract(markup):
    revision = re.search(r'oldid=(\d+)[^>]+>[^<]+oldid=\1', markup)
    if not revision or int(revision.group(1)) != REVISION:
        raise ValueError(f"Expected Wikipedia revision {REVISION}")

    notes = {}
    for note_id, body in re.findall(
        r'<li\b[^>]*about="#(cite_note-[^"]+)"[^>]*>(.*?)</li>', markup, re.S
    ):
        notes[note_id] = [
            unescape(url) for url in re.findall(
                r'<a\b[^>]*href="([^"]+)"[^>]*class="external text"', body
            )
        ]

    examples = section(markup, "Examples")
    candidates = list(re.finditer(
        r'^<ul\b[^>]*><li\b[^>]*>\s*<b\b[^>]*>(.*?)</b>([^\n]*?)</li></ul>',
        examples, re.M
    ))
    if len(candidates) != 41:
        raise ValueError(f"Expected 41 listed examples, got {len(candidates)}")

    items = []
    for i, candidate in enumerate(candidates):
        expression = clean(candidate[1])
        entry_end = candidates[i + 1].start() if i + 1 < len(candidates) else len(examples)
        details = examples[candidate.end():entry_end]
        references = []
        for note_id in re.findall(r'href="#(cite_note-[^"]+)"', details):
            references.extend(notes.get(note_id, []))
        variants = []
        alternately = re.search(r"\(alternately:\s*(.*?)\)", clean(candidate[2]))
        if alternately:
            variant = alternately[1]
            if variant.startswith("..."):
                variant = f"{expression.rsplit(' ', 2)[0]} {variant[3:]}"
            variants.append(variant)
        labeled_variant = re.search(r'Variation:</i>\s*<dl\b[^>]*><dd\b[^>]*>(.*?)</dd>', details)
        if labeled_variant:
            variants.append(clean(labeled_variant[1]).rstrip("."))
        substitution = re.search(r'phrase is changed to <i\b[^>]*>(.*?)</i>', details)
        if substitution:
            variants.append(clean(substitution[1]))
        items.append({
            "ordinal": i + 1,
            "section": "Examples",
            "expression": expression,
            "heading": clean(candidate[0]),
            "variants": variants,
            "references": list(dict.fromkeys(references)),
        })

    origins = section(markup, "Origins")
    quoted_example = re.search(r'the Spanish proverb <i\b[^>]*>“(.*?)”</i>', origins)
    similar_example = re.search(
        r'Similar Spanish proverb:</i>\s*<dl\b[^>]*><dd\b[^>]*>(.*?)</dd>', examples
    )
    if not quoted_example or not similar_example:
        raise ValueError("Could not locate the examples outside the main list")
    for section_name, match in [("Origins", quoted_example), ("Examples", similar_example)]:
        phrase = clean(match[1]).rstrip(".")
        items.append({
            "ordinal": len(items) + 1, "section": section_name,
            "expression": phrase, "heading": clean(match[1]), "variants": [], "references": [],
        })

    return {
        "article": ARTICLE, "permalink": PERMALINK, "revision": REVISION,
        "license": LICENSE, "entries": items,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--html", type=Path, help="use a previously downloaded copy of the full page")
    parser.add_argument("--check", action="store_true", help="compare with the committed manifest")
    args = parser.parse_args()

    if args.html:
        markup = args.html.read_text(encoding="utf-8")
    else:
        request = Request(PERMALINK, headers={"User-Agent": "ElMundoDeLosRefranes/1.0 (educational project source verification)"})
        with urlopen(request, timeout=20) as response:
            markup = response.read().decode("utf-8")
    manifest = extract(markup)
    result = json.dumps(manifest, indent=2, ensure_ascii=False) + "\n"
    if args.check:
        if result != OUTPUT.read_text(encoding="utf-8"):
            raise SystemExit("The checked-in wording manifest differs from the parsed revision.")
    else:
        OUTPUT.write_text(result, encoding="utf-8")
    print(f"Verified {len(manifest['entries'])} Spanish expressions from Wikipedia revision {REVISION}.")


if __name__ == "__main__":
    main()
