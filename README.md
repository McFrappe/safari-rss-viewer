# safari-rss-viewer
A safari extension to view rss content

## What it does

When you open an RSS or Atom feed in Safari, the extension replaces the raw XML with a plain, readable page: the feed's title, then each item's title (linked), date and summary.

Click the extension's toolbar button to choose the theme (auto, light or dark), the line width, the position of the text column and the alignment of the text (left, center or right).

## Limitations

Feeds served with the content type `application/rss+xml`, `application/atom+xml` or `application/rdf+xml` don't work, for example https://news.ycombinator.com/rss. Safari downloads those files instead of displaying them, so the extension never sees the page. Safari extensions can't change a response's content type, so the extension can't make Safari display them.

Feeds served as `application/xml` or `text/xml` work, for example https://www.nrk.no/nyheter/siste.rss.
