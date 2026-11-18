# safari-rss-viewer
A safari extension to view rss content

## Limitations

Feeds served with the content type `application/rss+xml`, `application/atom+xml` or `application/rdf+xml` don't work, for example https://news.ycombinator.com/rss. Safari downloads those files instead of displaying them, so the extension never sees the page. Safari extensions can't change a response's content type, so the extension can't make Safari display them.

Feeds served as `application/xml` or `text/xml` work, for example https://www.nrk.no/nyheter/siste.rss.
