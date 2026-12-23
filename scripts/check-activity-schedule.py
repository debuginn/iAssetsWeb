#!/usr/bin/env python3
"""Check Hugo's static activity pages at their actual schedule boundaries.

Run with Python 3.11+ and the site's Hugo version on PATH. Builds are temporary.
"""
import subprocess
import tempfile
import tomllib
from datetime import UTC, datetime, timedelta
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ZH = ROOT / "content/zh"


def frontmatter(path):
    return tomllib.loads(path.read_text(encoding="utf-8").split("+++", 2)[1])


class ActivityHTML(HTMLParser):
    """Distinguish a hidden upcoming card from a removed expired one."""

    def __init__(self, path):
        super().__init__()
        self.cards = {}
        self.meta = {}
        self.status = ""
        self.redeem = self._card = None
        self._status = False
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        classes = attrs.get("class", "").split()
        visible = "hidden" not in attrs
        if tag == "meta" and "property" in attrs:
            self.meta[attrs["property"]] = attrs.get("content", "")
        if tag == "article" and ("activity-slide" in classes or "list-card" in classes):
            self._card = visible
        if tag == "a" and self._card is not None:
            self.cards[attrs["href"]] = self._card
        if "activity-status" in classes:
            self._status = visible
        if "activity-detail-redemption" in classes:
            self.redeem = visible

    def handle_data(self, data):
        if self._status:
            self.status += data.strip()

    def handle_endtag(self, tag):
        if tag == "article":
            self._card = None
        if tag == "p":
            self._status = False


def check_site(dest, env, clock, pages, featured):
    subprocess.run(["hugo", "--environment", env, "--clock", clock.astimezone(UTC).isoformat(),
                    "--destination", str(dest), "--noBuildLock", "--quiet"], cwd=ROOT, check=True)
    home = ActivityHTML(dest / "zh/index.html")
    listing = ActivityHTML(dest / "zh/activities/index.html")
    for slug, page in pages.items():
        url = f"/zh/act/{slug}/"
        schedule = page.get("schedule", {})
        pending = "starts_at" in schedule and clock < datetime.fromisoformat(schedule["starts_at"])
        ended = "ends_at" in schedule and clock >= datetime.fromisoformat(schedule["ends_at"])
        visible = None if ended else not pending
        where = f"{env} {clock} {url}"
        if env == "production" and url in featured:
            assert home.cards.get(url) == visible, f"{where} homepage"
        if ended:
            assert url not in home.cards, f"{where} expired card"
        assert listing.cards.get(url) == visible, f"{where} activities list"
        detail = ActivityHTML(dest / "zh/act" / slug / "index.html")
        expected = "活动已结束" if ended else "活动尚未开始" if pending else ""
        assert detail.status == expected, f"{where} status {detail.status!r}"
        if ended:
            assert "活动已结束" in detail.meta["og:title"], f"{where} share preview"
        if "redemption" in page:
            assert detail.redeem == visible, f"{where} redemption"
        for alias in page.get("aliases", []):
            redirect = (dest / "zh" / alias.removeprefix("/zh/").lstrip("/") / "index.html").read_text(encoding="utf-8")
            assert 'http-equiv="refresh"' in redirect and f'{url}"' in redirect, f"{where} {alias}"


def main():
    pages = {p.stem: frontmatter(p) for p in (ZH / "activities").glob("*.md") if p.stem != "_index"}
    items = frontmatter(ZH / "_index.md")["home"]["activities"]["items"]
    featured = {item.get("detailUrl", item.get("href")) for item in items}
    boundaries = {datetime.fromisoformat(t) for page in pages.values()
                  for t in page.get("schedule", {}).values()}
    assert boundaries, "No scheduled activities found"
    clocks = boundaries | {t - timedelta(seconds=1) for t in boundaries}
    clocks.add(max(boundaries) + timedelta(days=365))
    for clock in sorted(clocks):
        for env in ("production", "cn"):
            with tempfile.TemporaryDirectory() as tmp:
                check_site(Path(tmp), env, clock, pages, featured)
    print(f"Activity schedules passed for {len(pages)} pages at {len(clocks)} times in both builds")


if __name__ == "__main__":
    main()
