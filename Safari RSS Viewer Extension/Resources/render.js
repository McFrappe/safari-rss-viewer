(() => {
  "use strict";

  // Elements are created in the XHTML namespace so they render as HTML inside an XML document.
  const XHTML = "http://www.w3.org/1999/xhtml";

  // Replaces the current page with the parsed feed and keeps it in sync with the saved settings.
  // Settings are read before rendering so the page never flashes the wrong colors or width.
  async function showFeed(feed) {
    const settings = await loadSettings();
    renderFeed(feed, settings.images === "show");
    applySettings(settings);
    onSettingsChanged((changed) => {
      Object.assign(settings, changed);
      if ("images" in changed) {
        renderFeed(feed, settings.images === "show");
        applySettings(settings);
      } else {
        applySettings(changed);
      }
    });
  }

  // Replaces the current document with the feed as monospace text lines separated by <br/>.
  // Hidden images are left out of the page, so they never load.
  function renderFeed(feed, showImages) {
    const blocks = [
      [link(feed.title || "Untitled feed", feed.link), feed.description],
      ...feed.items.map((item) => [
        link(item.title || "Untitled", item.link),
        item.date && item.date.toLocaleString(),
        showImages && item.image && el("img", [], { src: item.image, alt: "", loading: "lazy" }),
        item.summary,
      ]),
    ];

    const html = el("html", [
      el("head", [
        el("style", ["body {\n  font-family: monospace;\n  overflow-wrap: anywhere\n}\nimg {\n  max-width: 100%;\n  height: auto\n}"]),
        el("title", [feed.title || "Feed"]),
      ]),
      el("body", blocks.flatMap((block) => [...joinLines(block.filter(Boolean)), br(), br()])),
    ]);
    document.replaceChild(html, document.documentElement);
  }

  // Inline margins of the body for each columnAlign setting. 8px is the browser's default body margin.
  const COLUMN_MARGINS = { left: "8px auto", center: "auto", right: "auto 8px" };

  // Applies the settings present in `settings` (see settings.js) to the rendered page.
  function applySettings({ theme, lineWidth, columnAlign, textAlign }) {
    // color-scheme switches the browser's default colors (background, text, links).
    if (theme !== undefined) {
      document.documentElement.style.colorScheme = theme === "light" || theme === "dark" ? theme : "light dark";
    }
    // The font is monospace, so 1ch is one character: lines wrap at lineWidth characters.
    if (lineWidth !== undefined) {
      document.body.style.maxWidth = `${lineWidth}ch`;
    }
    if (columnAlign !== undefined) {
      document.body.style.marginInline = COLUMN_MARGINS[columnAlign] ?? COLUMN_MARGINS.left;
    }
    if (textAlign !== undefined) {
      document.body.style.textAlign = textAlign;
    }
  }

  // [a, b, c] -> [a, <br/>, b, <br/>, c]
  function joinLines(lines) {
    return lines.flatMap((line, i) => (i === 0 ? [line] : [br(), line]));
  }

  function br() {
    return el("br", []);
  }

  // Links come from parseFeed, which only returns http(s) URLs.
  function link(text, href) {
    return href ? el("a", [text], { href }) : text;
  }

  function el(tag, children, attrs = {}) {
    const node = document.createElementNS(XHTML, tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    node.append(...children);
    return node;
  }

  globalThis.showFeed = showFeed;
})();
