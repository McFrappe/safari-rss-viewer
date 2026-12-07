<p align="center">
  <img src="Safari%20RSS%20Viewer/Resources/Icon.png" width="128" alt="Safari RSS Viewer icon">
</p>

<h1 align="center">Safari RSS Viewer</h1>

<p align="center">A Safari extension to view RSS content.</p>

## What it does

When you open an RSS or Atom feed in Safari, the extension replaces the raw XML with a plain, readable page: the feed's title, then each item's title (linked), date and summary.

Click the extension's toolbar button to choose the theme (auto, light or dark), the font, text size and line spacing, the line width, the position of the text column and the alignment of the text, how dates show, the summary length, whether links open in a new tab, a minimap of the page, and where item images go (or hide them) and how large they are. Click an image to open it in a new tab. The **View source** link at the top of a feed page shows the feed's XML.

## Limitations

Feeds served with the content type `application/rss+xml`, `application/atom+xml` or `application/rdf+xml` don't work, for example https://news.ycombinator.com/rss. Safari downloads those files instead of displaying them, so the extension never sees the page. Safari extensions can't change a response's content type, so the extension can't make Safari display them.

Feeds served as `application/xml` or `text/xml` work, for example https://www.nrk.no/nyheter/siste.rss.

## Install

Download `SafariRSSViewer.dmg` from the latest [release](https://github.com/McFrappe/safari-rss-viewer/releases), open it and drag the app to `Applications`.

The app is not signed with an Apple Developer ID, so:

1. The first time, right-click the app and select **Open**.
2. In Safari, open **Settings → Advanced** and select **Show features for web developers**.
3. Select **Develop → Developer Settings → Allow unsigned extensions**. Safari clears this setting each time it quits.
4. In **Safari → Settings → Extensions**, turn on **Safari RSS Viewer**.

## Build

You need Xcode 27.2 or later.

```sh
./build.sh
```

The app is at `build/Safari RSS Viewer.app`. If `xcode-select -p` shows `/Library/Developer/CommandLineTools`, the script uses `/Applications/Xcode.app`.

To install it in `/Applications` and open it:

```sh
./build.sh install
```

Safari shows the extension one time for each copy of the app that macOS knows about. If you also build in Xcode, Safari can show the extension two times.

## Release

Push a version tag. GitHub Actions builds the app and publishes `SafariRSSViewer.dmg` in a release.

```sh
git tag v1.0.0
git push origin v1.0.0
```
