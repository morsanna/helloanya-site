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


SITE = 'https://helloanya.com/'


def preview(text, page):
    """Adds the picture, title and text that LinkedIn and Slack show for a link to the page."""
    text = re.sub(r'<meta (?:property="og:|name="twitter:).*\n', '', text)
    title = re.search(r'<title>(.*?)</title>', text)
    about = re.search(r'<meta name="description" content="(.*?)">', text)
    if not about:
        return text
    with open('assets/preview.png', 'rb') as file:
        picture = f'{SITE}assets/preview.png?v={hashlib.md5(file.read()).hexdigest()[:8]}'
    tags = [('og:type', 'website'), ('og:site_name', 'Anya Budzinskaya'), ('og:title', title[1]), ('og:description', about[1]),
            ('og:url', SITE + ('' if page == 'index.html' else page)), ('og:image', picture), ('og:image:width', '1200'),
            ('og:image:height', '630'), ('og:image:alt', 'Anya Budzinskaya, product designer, with screens of three projects')]
    block = ''.join(f'<meta property="{k}" content="{v}">\n' for k, v in tags)
    block += '<meta name="twitter:card" content="summary_large_image">\n'
    return text.replace(about[0] + '\n', about[0] + '\n' + block, 1)


for page in glob.glob('*.html'):
    with open(page, encoding='utf-8') as file:
        text = file.read()
    with open(page, 'w', encoding='utf-8') as file:
        file.write(preview(LINK.sub(stamp, text), page))
