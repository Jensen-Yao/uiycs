# -*- coding: utf-8 -*-
"""Check docs/index.html as a page that will be published from docs/ alone.

Catches what has gone wrong with this page before:
  * a section that was deleted by accident (three were once)
  * a nav link to an anchor that is not there
  * a reference to a file outside docs/, or to one that does not exist
  * an absolute path from the machine it was built on

Usage:  python tools/check_page.py
"""
import os
from html.parser import HTMLParser
import re
import sys

_HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.environ.get('UIYCS_HOME') or (os.path.dirname(_HERE) if os.path.basename(_HERE) == 'tools' else _HERE)
DOCS = os.path.join(ROOT, 'docs')
EXPECTED = ['turn', 'scale', 'strip', 'tools', 'capture', 'install', 'sources', 'skill', 'close']

sys.stdout.reconfigure(encoding='utf-8', errors='replace')


def main():
    page = open(os.path.join(DOCS, 'index.html'), encoding='utf-8').read()
    js = open(os.path.join(DOCS, 'assets', 'page.js'), encoding='utf-8').read()
    problems = []

    ids = re.findall(r'<section[^>]*\bid="([^"]+)"', page)
    for s in EXPECTED:
        if s not in ids:
            problems.append(f'section #{s} is missing')
    order = [s for s in ids if s in EXPECTED]
    if order != EXPECTED:
        problems.append(f'sections out of order: {order}')

    dead = sorted({a for a in re.findall(r'href="#([^"]+)"', page) if a not in ids and a not in ('main', 'top')})
    if dead:
        problems.append(f'links to anchors that are not on the page: {dead}')

    refs = set(re.findall(r'(?:src|href)="([^"]+)"', page)) | set(re.findall(r"fetch\('([^']+)'\)", js))
    refs |= set(re.findall(r"path: '([^']+)'", js))
    local = sorted(r for r in refs if not re.match(r'^(https?:|mailto:|#|data:)', r))
    for r in local:
        if r.startswith('/') or '..' in r.split('/'):
            problems.append(f'reaches outside docs/: {r}')
        elif not os.path.exists(os.path.join(DOCS, r.split('?')[0].split('#')[0])):
            problems.append(f'file not found: {r}')

    # a Windows drive path is ONE letter followed by a separator ("F:\...", "C:/..."). Matching any
    # letter would also catch the "s:" of "https://", which is not a path.
    for abs_path in re.findall(r'(?<![A-Za-z0-9])[A-Za-z]:[\\/][^"\'\s<]+', page + js):
        problems.append(f'absolute path from this machine: {abs_path}')
    if re.search(r'(?:REA-anything|\\Users\\|/Users/|/home/)', page + js):
        problems.append('names a folder on the machine it was built on')

    one_h1 = len(re.findall(r"<h1[\s>]", page)) == 1
    if not one_h1:
        problems.append('the page must have exactly one h1')
    imgs = re.findall(r'<img\b[^>]*>', page)
    for tag in imgs:
        if 'alt=' not in tag:
            problems.append('img without alt: ' + tag[:70])

    # A real parse: every tag closed in order. Counting sections is not enough. Two tab panels
    # were once left inside the section above them by a careless splice; their sections still
    # counted, so a count-only check passed while the page was wrong.
    class Balanced(HTMLParser):
        VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}

        def __init__(self):
            super().__init__()
            self.stack, self.errors, self.ids = [], [], {}

        def handle_starttag(self, tag, attrs):
            i = dict(attrs).get('id')
            if i:
                self.ids[i] = self.ids.get(i, 0) + 1
            if tag not in self.VOID:
                self.stack.append((tag, self.getpos()))

        def handle_endtag(self, tag):
            if tag in self.VOID:
                return
            if not self.stack:
                self.errors.append(f'</{tag}> closes nothing at {self.getpos()}')
                return
            top, pos = self.stack.pop()
            if top != tag:
                self.errors.append(f'</{tag}> at {self.getpos()} closes <{top}> opened at {pos}')

    b = Balanced()
    b.feed(page)
    b.close()
    for tag, pos in b.stack:
        problems.append(f'<{tag}> opened at {pos} is never closed')
    problems.extend(b.errors[:8])
    dup = [i for i, n in b.ids.items() if n > 1]
    if dup:
        problems.append(f'duplicate ids: {dup}')

    # each section's own content must be inside it: a tab panel belongs to #tools and nowhere else
    tools_a = page.index('id="tools"'); tools_b = page.index('</section>', tools_a)
    for pid in ('panel-0', 'panel-1', 'panel-2'):
        if not (tools_a < page.index(f'id="{pid}"') < tools_b):
            problems.append(f'#{pid} is not inside #tools')
    # the one picture of #turn is inside #turn
    turn_a = page.index('id="turn"'); turn_b = page.index('</section>', turn_a)
    if 'class="turn-pic"' not in page[turn_a:turn_b]:
        problems.append('#turn has lost its picture')

    print(f'sections   {len(ids)}  {ids}')
    print(f'local refs {len(local)}')
    print(f'images     {len(imgs)}, all with alt: {all("alt=" in t for t in imgs)}')
    for p in problems:
        print('  FAIL  ' + p)
    print('OK' if not problems else f'{len(problems)} problem(s)')
    return 1 if problems else 0


if __name__ == '__main__':
    sys.exit(main())
