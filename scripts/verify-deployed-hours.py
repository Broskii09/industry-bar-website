"""Verify the exact weekly/exception configuration and status markup, not a time-sensitive label."""
import argparse
import json
import os
import time
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlparse
from urllib.request import Request, urlopen

class HoursParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.configs = []
        self.labels = 0
        self.noindex = False
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if 'data-hours-config' in a:
            self.configs.append(json.loads(a['data-hours-config']))
        if 'data-hours-status' in a:
            self.labels += 1
        if tag == 'meta' and a.get('name') == 'robots':
            self.noindex = 'noindex' in (a.get('content') or '').lower()

def verify(html, expected):
    parser = HoursParser()
    parser.feed(html)
    if parser.configs != [expected] or parser.labels != 1 or not parser.noindex:
        raise ValueError('Hours configuration, status markup or preview protection mismatch')

def main():
    p = argparse.ArgumentParser()
    p.add_argument('--hosted', action='store_true')
    opts = p.parse_args()
    expected = {'weekly':json.loads(Path('src/data/site.json').read_text())['hours'],
                'exceptions':json.loads(Path('src/data/hours.generated.json').read_text())['items']}
    for relative in ['', 'visit/']:
        verify(Path('dist', relative, 'index.html').read_text(), expected)
        if opts.hosted:
            root = os.environ['PAGE_URL']
            if urlparse(root).scheme != 'https':
                raise ValueError('Expected HTTPS Pages URL')
            url = urljoin(root.rstrip('/')+'/', relative)
            last = None
            for attempt in range(12):
                try:
                    with urlopen(Request(url, headers={'Cache-Control':'no-cache','User-Agent':'IndustryBarReleaseCheck/1.0'}), timeout=15) as response:
                        verify(response.read(2*1024*1024).decode('utf-8'), expected)
                    break
                except Exception as error:
                    last = error
                    if attempt == 11:
                        raise RuntimeError(f'Hosted hours verification failed: {last}') from error
                    time.sleep(5)
    print(('Hosted' if opts.hosted else 'Built')+f' hours verified: 7 weekly days, {len(expected["exceptions"])} approved exceptions on Home and Visit')

if __name__ == '__main__':
    main()
