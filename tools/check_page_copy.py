# -*- coding: utf-8 -*-
"""Fail when docs/index.html and docs/copy.zh-CN.json disagree.

The page's words are written into the HTML (they must be readable with scripts off), and
docs/copy.zh-CN.json is where they are drafted. Two copies of the same sentence drift, so this
walks every string in the copy file and checks it appears verbatim in the page.

Usage:  python tools/check_page_copy.py
"""
import html
import json
import os
import re
import sys

_HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.environ.get('UIYCS_HOME') or (os.path.dirname(_HERE) if os.path.basename(_HERE) == 'tools' else _HERE)

# Keys the page fills at run time from this file: the HTML holds an empty container and page.js reads
# these into it, so they are checked against the script, not against the page source.
# Filled by the script, so absent from the page source. The tools' request JSON is built into <pre> by
# the page, and the player's words appear only after a click; everything else must be on the page.
FILLED_BY_SCRIPT = {'installSteps', 'sources', 'skillSteps', 'copied', 'player', 'copyFail'}
SCRIPT_ONLY_PATHS = {'copyFail'}


def strings(node, path=''):
    if isinstance(node, dict):
        for k, v in node.items():
            if k.startswith('_'):
                continue
            yield from strings(v, f'{path}.{k}' if path else k)
    elif isinstance(node, list):
        for i, v in enumerate(node):
            yield from strings(v, f'{path}.{i}' if path else str(i))
    elif isinstance(node, str):
        yield path, node


def main():
    copy = json.load(open(os.path.join(ROOT, 'docs', 'copy.zh-CN.json'), encoding='utf-8'))
    page = open(os.path.join(ROOT, 'docs', 'index.html'), encoding='utf-8').read()
    body = re.sub(r'<[^>]+>', ' ', page)
    text = html.unescape(re.sub(r'\s+', ' ', body))
    # words with the tags between them removed, so an <h1> with a <br> and an <em> still matches
    joined = re.sub(r'\s+', '', html.unescape(re.sub(r'<[^>]+>', '', page)))
    # navigation labels, footer links and headings that live in the tab bar are compared on their own
    missing = []
    script = open(os.path.join(ROOT, 'docs', 'assets', 'page.js'), encoding='utf-8').read()
    for path, s in strings(copy):
        if not s.strip():
            continue
        needle = html.unescape(re.sub(r'\s+', ' ', s)).strip()
        if needle in text or needle in page:
            continue
        # same words, only markup differs (a line break, an accent span, a caption in two spans)
        if re.sub(r'\s+', '', needle) in joined and '<' not in s:
            continue
        if '<' in s and re.sub(r'\s+', '', re.sub(r'<[^>]+>', '', s)) in joined:
            continue
        # filled at run time: present if the script reads that key from the copy file
        root = path.split('.')[0]
        if root in FILLED_BY_SCRIPT and re.search(r'\bcopy\.' + root + r'\b', script):
            continue
        # a tools[].req is the JSON the page shows in its <pre>: compare it with the tags stripped
        if path.endswith('.req') and needle in re.sub(r'\s+', ' ', text):
            continue
        missing.append((path, needle))
    for p, s in missing:
        print(f'  MISSING  {p}: {s}')
    print(f'{len(missing)} string(s) in the copy file are not on the page')
    return 1 if missing else 0


if __name__ == '__main__':
    sys.exit(main())
