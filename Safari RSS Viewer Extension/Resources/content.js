(() => {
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

  // Returns what to pass to parseFeed, or null when the page is not a feed candidate.
  // parseFeed owns format detection: it throws for XML that is not a feed.
  function feedInput() {
    if (XML_TYPES.has(document.contentType)) return document;
    if (document.contentType === "text/plain") {
      const text = document.body ? document.body.textContent : "";
      if (FEED_TEXT_START.test(text)) return text;
    }
    return null;
  }

  // Detection result, reported to the popup on request.
  const status = { detected: false, contentType: document.contentType };

  browser.runtime.onMessage.addListener((message) => {
    if (message && message.type === "getFeedStatus") return Promise.resolve(status);
  });

  const input = feedInput();
  if (input === null) return;
  status.detected = true;

  let feed;
  try {
    feed = parseFeed(input, location.href);
  } catch (err) {
    status.error = String(err && err.message || err);
    console.info("[Safari RSS Viewer] not a feed or parse failed:", err);
    return;
  }
  status.title = feed.title;
  status.itemCount = feed.items.length;

  // TODO: render the feed in place of the XML.
  console.log("[Safari RSS Viewer] parsed feed:", feed);
})();
