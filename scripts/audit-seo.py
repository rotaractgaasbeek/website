"""Dependency-free structural audit of the generated public website."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import json
import re
import sys

root = Path(__file__).resolve().parent.parent / 'public'
errors = []

class Page(HTMLParser):
    def __init__(self, name):
        super().__init__(convert_charrefs=True)
        self.name, self.ids, self.refs = name, set(), []
        self.heading = 0

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if 'id' in attrs:
            if attrs['id'] in self.ids:
                errors.append(f'{self.name}: duplicate ID {attrs["id"]}')
            self.ids.add(attrs['id'])
        if re.fullmatch(r'h[1-6]', tag):
            level = int(tag[1])
            if self.heading and level > self.heading + 1:
                errors.append(f'{self.name}: heading skips H{self.heading} to H{level}')
            self.heading = level
        if tag in ('a', 'link', 'img', 'script'):
            url = attrs.get('href', attrs.get('src'))
            if url:
                self.refs.append((tag, url))
            self.refs.extend(('img', src.strip().split()[0]) for src in attrs.get('srcset', '').split(',') if src.strip())
        if tag == 'img':
            for attribute in ('alt', 'width', 'height', 'decoding'):
                if attribute not in attrs:
                    errors.append(f'{self.name}: image without {attribute}')

if not root.is_dir():
    sys.exit('Run npm run build before this audit.')

pages = {}
for file in sorted(root.glob('*.html')):
    html = file.read_text()
    page = Page(file.name)
    page.feed(html)
    pages[file.name] = page
    for raw in re.findall(r'<script type="application/ld\+json">(.*?)</script>', html, re.S):
        try:
            json.loads(raw)
        except json.JSONDecodeError as error:
            errors.append(f'{file.name}: invalid JSON-LD: {error}')

checked = 0
for name, page in pages.items():
    for tag, value in page.refs:
        url = urlsplit(value)
        if url.netloc and url.netloc != 'www.rotaractgaasbeek.be':
            continue
        if url.scheme and not url.netloc:
            continue
        if url.path.startswith(('/api/', '/_vercel/')):
            continue
        target = unquote(url.path).lstrip('/') or name
        if url.path == '/':
            target = 'index.html'
        checked += 1
        if not (root / target).is_file():
            errors.append(f'{name}: missing {value}')
        elif tag == 'a' and url.fragment and target in pages and unquote(url.fragment) not in pages[target].ids:
            errors.append(f'{name}: missing fragment {value}')

print(f'Audited {len(pages)} HTML pages and {checked} internal resource/link references.')
if errors:
    print('\n'.join(errors))
    sys.exit(1)
print('No missing files, broken anchors, duplicate IDs, heading skips or invalid JSON-LD.')
