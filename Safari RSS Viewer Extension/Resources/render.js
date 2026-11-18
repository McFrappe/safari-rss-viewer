(() => {
  "use strict";

  // Elements are created in the XHTML namespace so they render as HTML inside an XML document.
  const XHTML = "http://www.w3.org/1999/xhtml";

  // Replaces the current document with the feed as monospace text lines separated by <br/>.
  function renderFeed(feed) {
    const lines = [link(feed.title || "Untitled feed", feed.link)];
    if (feed.description) lines.push(feed.description);
    const blocks = [lines];

    for (const item of feed.items) {
      const itemLines = [link(item.title || "Untitled", item.link)];
      if (item.date) itemLines.push(item.date.toLocaleString());
      const body = item.summary || item.content;
      if (body) itemLines.push(plainText(body));
      blocks.push(itemLines);
    }

    const html = el("html", [
      el("head", [
        el("style", ["body {\n  font-family: monospace;\n  overflow-wrap: anywhere\n}"]),
        el("title", [feed.title || "Feed"]),
      ]),
      el("body", blocks.flatMap((block) => [...joinLines(block), br(), br()])),
    ]);
    document.replaceChild(html, document.documentElement);
  }

  // Applies the settings present in `settings` (see settings.js) to the rendered page.
  function applySettings({ theme, lineWidth }) {
    // color-scheme switches the browser's default colors (background, text, links).
    if (theme !== undefined) {
      document.documentElement.style.colorScheme = theme === "light" || theme === "dark" ? theme : "light dark";
    }
    // The font is monospace, so 1ch is one character: lines wrap at lineWidth characters.
    if (lineWidth !== undefined) {
      document.body.style.maxWidth = `${lineWidth}ch`;
    }
  }

  // [a, b, c] -> [a, <br/>, b, <br/>, c]
  function joinLines(lines) {
    return lines.flatMap((line, i) => (i === 0 ? [line] : [br(), line]));
  }

  function br() {
    return el("br", []);
  }

  // Feed HTML is shown as text only: parsed inertly ("text/html" DOMParser never runs scripts),
  // then reduced to its text content.
  function plainText(markup) {
    if (markup.type === "text") return markup.value;
    return new DOMParser().parseFromString(markup.value, "text/html").body.textContent.trim();
  }

  // Links come from parseFeed, which only returns http(s) URLs.
  function link(text, href) {
    return href ? el("a", [text], { href }) : text;
  }

  function el(tag, children, attrs = {}) {
    const node = document.createElementNS(XHTML, tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    for (const child of children) {
      if (child !== null) node.append(child);
    }
    return node;
  }

  globalThis.renderFeed = renderFeed;
  globalThis.applySettings = applySettings;
})();
