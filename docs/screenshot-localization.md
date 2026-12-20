# Homepage screenshots

The hero, feature showcase and download backdrop share seven iAssets screens per
language. Each has independent light and dark captures. The 31 website languages
use 434 WebP files. The mainland Chinese homepage shares the Simplified Chinese
set. The 1.0.9 Store artwork stays available for older links.

## Capture

Use the simulator-only AppStoreScreenshotFixture from iAssets 1.1.1. The website
capture uses the fixture's isolated in-memory sample ledger, offline market
service and disabled cloud sync. In the capture copy only, let the fixture use
the selected appTheme and defer account creation until after capturing
`home` and `insights`. This lets the normal empty-ledger path render
`HomeDemoData` and the localized sample badges. Select Total Assets in the
trend legend (simulator launch argument `-home.trend.snapshot.selectedSeries totalAsset`).
Verify a single green line, the selected legend and the 440,000 net balance
against 560,000 in assets and 120,000 in liabilities.
Populate the memory-only ledger with matching group totals for `assets`
and `history`. Use a fresh launch for each language and appearance.

Capture the screens without device bezels on an iPhone 17 simulator by default.
For Thai (`th`) and Hindi (`hi`) `markets`, use an iPhone 17 Pro Max simulator
in both appearances. The taller rows need extra space above the search bar.
Keep the list at the top and check that NVDA through AMD are fully visible,
including their logos, prices and percentage changes.

Only the Dev avatar rendered inside the app is authorized here.
Never include a profile original, a real ledger or device metadata in the site.

Before capturing `markets`, seed only the isolated simulator's stock logo cache
(`Library/Caches/StockLogoCache/<symbol>.img`) with the corresponding company
marks. The US sample uses NVDA, AAPL, MSFT, GOOG, AMZN, META, TSLA, AVGO, NFLX
and AMD. Check that the actual images have replaced all orange placeholders
in both appearances. For this set, [Financial Modeling Prep](https://images.financialmodelingprep.com/symbol/NVDA.png)
provided the symbol images. Only the rendered screens belong in this repository.

On the Japanese captures, confirm both 資産 and 推移 display in full. This
capture used a trailing ideographic space for these two titles in the temporary
simulator bundle to avoid truncation without changing the App project.

The input directory layout is `<site-language>/<light|dark>/<scene>.png`.
Scene names are `home`, `markets`, `assets`, `ai`, `family`, `insights` and
`history`. Check the ready marker's scene, request ID and language before each
capture. Review the home and insights avatar, the status bar, contrast, and text
direction for each layout. The public image manifest records dimensions, source
locale, relative filenames and checksums.

## Import and verify

Use Python 3 with Pillow and the cwebp CLI. The default invocation validates a
complete collection without changing the website. Add `--prepare` to cache
encoded files under the source directory as languages finish. Add `--apply` to
write the full set, manifest and 32 content files after validation.

```sh
python3 scripts/import-website-screenshots.py --source-root /path/to/raw
python3 scripts/import-website-screenshots.py --source-root /path/to/raw --apply
hugo --destination /tmp/iassets-web-global
hugo --environment cn --destination /tmp/iassets-web-cn
```

Use Hugo 0.147.1 as pinned in the CN workflow. Check both builds for language
coverage and broken links. The browser selects the appropriate asset using
`picture`. Manual theme selection and the stored preference take precedence
over system appearance. Verify a fresh load, theme changes and reloads, carousel
navigation, the three feature screens, and the deferred download images.

The default input is 1206 × 2622 pixels. The four Pro Max captures must be
1320 × 2868 pixels. Their individual `phoneCrop` values override the default
in the manifest and describe the full screen. The importer emits a bare 804 × 1748
WebP with a content hash in the URL. Pebble's optional
`assets.screenshotFrame = "phone"` renders an SVG shell at display size,
with a separate rounded screen mask. This keeps the device edge independent
of the capture background and avoids cutting a white matte out of a raster
image. Do not add a second frame to the inputs.
