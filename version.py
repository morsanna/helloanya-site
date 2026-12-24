"""Stamps every local css, js and image link in the pages with ?v=<hash of the file>.
When a file changes, its address changes too, so browsers load the new one at once.
Run before each release: python3 version.py"""
import glob
import hashlib
import os
import re

LINK = re.compile(r'((?:href|src)=")((?!https?:|//|#|mailto:)[^"?#]+\.(?:css|js|webp|png|svg|jpg))(?:\?v=\w+)?(")')


def stamp(match):
    path = match[2]
    if not os.path.exists(path):
        return match[0]
    with open(path, 'rb') as file:
        digest = hashlib.md5(file.read()).hexdigest()[:8]
    return f'{match[1]}{path}?v={digest}{match[3]}'


for page in glob.glob('*.html'):
    with open(page, encoding='utf-8') as file:
        text = file.read()
    with open(page, 'w', encoding='utf-8') as file:
        file.write(LINK.sub(stamp, text))
