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

  // Detection result, reported to the popup on request.
  const status = { detected: false, contentType: document.contentType };

  browser.runtime.onMessage.addListener((message) => {
    if (message && message.type === "getFeedStatus") return Promise.resolve(status);
  });

  if (!isCandidate()) return;
  status.detected = true;

  let feed;
  try {
    feed = parseFeed(await feedInput(), location.href);
  } catch (err) {
    status.error = String(err && err.message || err);
    console.info("[Safari RSS Viewer] not a feed or parse failed:", err);
    return;
  }
  status.title = feed.title;
  status.itemCount = feed.items.length;

  // Read the theme before rendering so the page never flashes the wrong colors.
  const { theme = "auto" } = await browser.storage.local.get("theme");
  renderFeed(feed);
  applyTheme(theme);
  browser.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.theme) applyTheme(changes.theme.newValue || "auto");
  });
})();
