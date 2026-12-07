(async () => {
  "use strict";

  // Content types a feed is served with when Safari parses it as XML.
  const XML_TYPES = new Set([
    "application/rss+xml",
    "application/atom+xml",
    "application/rdf+xml",
    "application/xml",
    "text/xml",
  ]);

  // Start of a feed shown as plain text (served as text/plain or similar).
  const FEED_TEXT_START = /^\s*(<\?xml|<rss[\s>]|<feed[\s>]|<rdf:RDF[\s>])/;

  // Returns true when the page is a feed candidate.
  // parseFeed owns format detection: it throws for XML that is not a feed.
  function isCandidate() {
    if (XML_TYPES.has(document.contentType)) return true;
    if (document.contentType === "text/plain") {
      const text = document.body ? document.body.textContent : "";
      return FEED_TEXT_START.test(text);
    }
    return false;
  }

  // Returns what to pass to parseFeed for a candidate page.
  async function feedInput() {
    if (document.contentType === "text/plain") return document.body.textContent;
    // Safari replaces an XML document that has no stylesheet with its own HTML tree view,
    // so the original XML is no longer in the DOM. Download it again (usually from cache).
    if (document.documentElement.localName === "html") {
      const response = await fetch(location.href, { cache: "force-cache" });
      if (!response.ok) throw new Error(`Refetching the feed failed: HTTP ${response.status}`);
      return response.text();
    }
    return document;
  }

  if (!isCandidate()) return;

  let input;
  let feed;
  try {
    input = await feedInput();
    feed = parseFeed(input, location.href);
  } catch (err) {
    console.info("[Safari RSS Viewer] not a feed or parse failed:", err);
    return;
  }

  await showFeed(feed, typeof input === "string" ? input : new XMLSerializer().serializeToString(input));
})();
