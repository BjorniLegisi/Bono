#!/usr/bin/env python3
"""Bundle the project into ONE self-contained page: dist/writing-pad.html

    python3 build.py

index.html lists the CSS and JS files between the <!-- build:css --> / <!-- build:js -->
markers. This script reads those lists, pastes the files in the same order into a single
<style> and a single <script>, and writes the result to dist/writing-pad.html.
(That single file is what gets published as the Claude artifact, because a published page
has to be one file. Everything else you edit as separate files.)
"""
import os, re, sys

root = os.path.dirname(os.path.abspath(__file__))

def read(rel):
    with open(os.path.join(root, rel), encoding="utf-8") as f:
        text = f.read()
    return text if text.endswith("\n") else text + "\n"

def inline(match):
    kind, block = match.group(1), match.group(2)
    if kind == "css":
        files = re.findall(r'href="([^"]+)"', block)
        text = "".join(read(f) for f in files)
        if "</style" in text.lower():
            sys.exit("a CSS file contains </style, which would break the bundled page")
        return "<style>\n" + text + "</style>\n"
    files = re.findall(r'src="([^"]+)"', block)
    text = "\n".join(read(f) for f in files)
    if "</script" in text.lower():
        sys.exit("a JS file contains </script, which would break the bundled page")
    return "<script>\n" + text + "</script>\n"

with open(os.path.join(root, "index.html"), encoding="utf-8") as f:
    html = f.read()

out, n = re.subn(r"<!-- build:(css|js) -->\n(.*?)<!-- endbuild -->\n", inline, html, flags=re.S)
if n != 2:
    sys.exit("expected a build:css and a build:js block in index.html")

os.makedirs(os.path.join(root, "dist"), exist_ok=True)
dest = os.path.join(root, "dist", "writing-pad.html")
with open(dest, "w", encoding="utf-8") as f:
    f.write(out)
print("built", os.path.relpath(dest, root), f"({len(out) // 1024} KB)")
