"""Check the built menu against the validated sheet snapshot and optionally the hosted page."""
import argparse
from html.parser import HTMLParser
from pathlib import Path
import json
import os
import time
from urllib.parse import urljoin, urlparse
from urllib.request import Request, urlopen

class MenuParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.items = []
        self.current = None
        self.field = None
        self.noindex = False
        self.demo = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        classes = (a.get("class") or "").split()
        if tag == "meta" and a.get("name") == "robots":
            self.noindex = "noindex" in (a.get("content") or "").lower()
        if "menu-coming-soon" in classes:
            self.demo = True
        if tag == "article" and "menu-item" in classes:
            self.current = {"category": a.get("data-category"), "name": "", "ingredients": "", "description": "", "price": ""}
        if self.current is not None:
            self.field = {"h4": "name", "p": "ingredients", "small": "description", "strong": "price"}.get(tag, self.field)

    def handle_data(self, data):
        if self.current is not None and self.field:
            self.current[self.field] += data

    def handle_endtag(self, tag):
        if self.current is None:
            return
        if tag in ("h4", "p", "small", "strong"):
            self.field = None
        if tag == "article":
            self.items.append({key: (value or "").strip() for key, value in self.current.items()})
            self.current = None
            self.field = None

def normalized(item):
    return {key: str(item.get(key) or "").strip() for key in ("category", "name", "ingredients", "description", "price")}

def verify(html, expected):
    parser = MenuParser()
    parser.feed(html)
    if not parser.noindex or parser.demo:
        raise ValueError("Menu missing preview noindex or still showing demo content")
    # The menu groups items by category, preserving order within each group.
    categories = list(dict.fromkeys(item["category"] for item in expected))
    grouped = [item for category in categories for item in expected if item["category"] == category]
    if parser.items != grouped:
        raise ValueError("Rendered cocktail fields or order do not match the imported menu")
    return len(parser.items)

def main():
    args = argparse.ArgumentParser()
    args.add_argument("--hosted", action="store_true")
    options = args.parse_args()
    data = json.loads(Path("src/data/menu.generated.json").read_text(encoding="utf-8"))
    if data.get("source") != "google-sheets":
        raise ValueError("Menu must originate from Google Sheets")
    expected = [normalized(item) for item in data["items"] if item.get("published")]
    html = Path("dist/menu/index.html").read_text(encoding="utf-8")
    count = verify(html, expected)
    print(f"Verified {count} published cocktails in built menu")
    for item in expected:
        print(f"{item['category']}: {item['name']} — {item['price']}")
    if options.hosted:
        root = os.environ["PAGE_URL"]
        if urlparse(root).scheme != "https":
            raise ValueError("Expected an HTTPS Pages URL")
        url = urljoin(root.rstrip("/") + "/", "menu/")
        last_error = None
        for attempt in range(12):
            try:
                request = Request(url, headers={"Cache-Control": "no-cache", "User-Agent": "IndustryBarReleaseCheck/1.0"})
                with urlopen(request, timeout=15) as response:
                    hosted = response.read(2 * 1024 * 1024).decode("utf-8")
                    if response.status != 200:
                        raise ValueError(f"HTTP {response.status}")
                verify(hosted, expected)
                print(f"Hosted menu verified: {count} published cocktails at {url}")
                return
            except Exception as error:
                last_error = error
                if attempt < 11:
                    time.sleep(5)
        raise RuntimeError(f"Hosted menu verification failed: {last_error}")

if __name__ == "__main__":
    main()
