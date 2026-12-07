(() => {
  "use strict";

  // Elements are created in the XHTML namespace so they render as HTML inside an XML document.
  const XHTML = "http://www.w3.org/1999/xhtml";

  // Replaces the current page with the parsed feed and keeps it in sync with the saved settings.
  // Settings are read before rendering so the page never flashes the wrong colors or width.
  async function showFeed(feed) {
    const settings = await loadSettings();
    renderFeed(feed, settings.images);
    applySettings(settings);
    onSettingsChanged((changed) => {
      Object.assign(settings, changed);
      if ("images" in changed) {
        renderFeed(feed, settings.images);
        applySettings(settings);
      } else {
        applySettings(changed);
      }
    });
  }

  const STYLE = `body {
  font-family: monospace;
  overflow-wrap: anywhere
}
img {
  max-width: var(--image-max-width, 100%);
  height: auto
}
a.left {
  float: left;
  margin-right: 1ch
}
a.right {
  float: right;
  margin-left: 1ch
}
br.end {
  clear: both
}`;

  // Replaces the current document with the feed as monospace text lines separated by <br/>.
  // imageLayout is the images setting; with "hide" no <img> is created, so no image loads.
  function renderFeed(feed, imageLayout) {
    const blocks = [
      joinLines([link(feed.title || "Untitled feed", feed.link), feed.description].filter(Boolean)),
      ...feed.items.map((item) => itemBlock(item, imageLayout)),
    ];

    const html = el("html", [
      el("head", [
        el("style", [STYLE]),
        el("title", [feed.title || "Feed"]),
      ]),
      el("body", blocks.flatMap((block) => [...block, br(), el("br", [], { class: "end" })])),
    ]);
    document.replaceChild(html, document.documentElement);
  }

  // left and right float the image beside the text; top, middle and bottom give it its own line.
  function itemBlock(item, imageLayout) {
    const title = link(item.title || "Untitled", item.link);
    const date = item.date && item.date.toLocaleString();
    const image = item.image && imageLayout !== "hide" && imageLink(item.image, imageLayout);
    const lines = {
      top: [image, title, date, item.summary],
      middle: [title, date, image, item.summary],
      bottom: [title, date, item.summary, image],
    }[imageLayout] ?? [title, date, item.summary];
    const floated = image && (imageLayout === "left" || imageLayout === "right");
    return [...(floated ? [image] : []), ...joinLines(lines.filter(Boolean))];
  }

  // A click opens the image alone in a new tab. The class places a left or right image.
  function imageLink(src, imageLayout) {
    const img = el("img", [], { src, alt: "", loading: "lazy" });
    return el("a", [img], { href: src, target: "_blank", rel: "noopener", class: imageLayout });
  }

  // Inline margins of the body for each columnAlign setting. 8px is the browser's default body margin.
  const COLUMN_MARGINS = { left: "8px auto", center: "auto", right: "auto 8px" };

  // Largest image width for each imageSize setting. The column is at most lineWidth characters wide.
  const IMAGE_MAX_WIDTHS = { small: "min(16ch, 100%)", medium: "min(40ch, 100%)", large: "100%", original: "none" };

  // Applies the settings present in `settings` (see settings.js) to the rendered page.
  function applySettings({ theme, lineWidth, columnAlign, textAlign, imageSize }) {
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
    if (imageSize !== undefined) {
      document.body.style.setProperty("--image-max-width", IMAGE_MAX_WIDTHS[imageSize] ?? IMAGE_MAX_WIDTHS.large);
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
