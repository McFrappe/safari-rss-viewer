(() => {
  "use strict";

  // Elements are created in the XHTML namespace so they render as HTML inside an XML document.
  const XHTML = "http://www.w3.org/1999/xhtml";

  // Replaces the current page with the parsed feed and keeps it in sync with the saved settings.
  // Settings are read before rendering so the page never flashes the wrong colors or width.
  async function showFeed(feed) {
    const settings = await loadSettings();
    renderFeed(feed, settings);
    applySettings(settings);
    onSettingsChanged((changed) => {
      Object.assign(settings, changed);
      if (RENDER_SETTINGS.some((key) => key in changed)) {
        renderFeed(feed, settings);
        applySettings(settings);
      } else {
        applySettings(changed);
      }
    });
  }

  // Settings that change the page content, so the page is rendered again when they change.
  const RENDER_SETTINGS = ["images", "dateFormat"];

  const STYLE = `body {
  overflow-wrap: anywhere
}
img {
  max-width: var(--image-max-width, 100%);
  height: auto
}`;

  // Replaces the current document with the feed as text lines separated by <br/>.
  // With images "hide" no <img> is created, so no image loads.
  function renderFeed(feed, { images, dateFormat }) {
    const blocks = [
      joinLines([link(feed.title || "Untitled feed", feed.link), feed.description].filter(Boolean)),
      ...feed.items.map((item) => itemBlock(item, images, dateFormat)),
    ];

    const html = el("html", [
      el("head", [
        el("base", []),
        el("style", [STYLE]),
        el("title", [feed.title || "Feed"]),
      ]),
      el("body", blocks.flatMap((block) => [...block, br(), br()])),
    ]);
    document.replaceChild(html, document.documentElement);
  }

  // The image gets its own line: above the title (top), before the summary (middle) or after it (bottom).
  function itemBlock(item, imageLayout, dateFormat) {
    const title = link(item.title || "Untitled", item.link);
    const date = formatDate(item.date, dateFormat);
    const image = item.image && imageLayout !== "hide" && imageLink(item.image);
    const layouts = {
      top: [image, title, date, item.summary],
      middle: [title, date, image, item.summary],
      bottom: [title, date, item.summary, image],
    };
    return joinLines((layouts[imageLayout] ?? layouts.middle).filter(Boolean));
  }

  // A click opens the image alone in a new tab.
  function imageLink(src) {
    const img = el("img", [], { src, alt: "", loading: "lazy" });
    return el("a", [img], { href: src, target: "_blank", rel: "noopener" });
  }

  // Inline margins of the body for each columnAlign setting. 8px is the browser's default body margin.
  const COLUMN_MARGINS = { left: "8px auto", center: "auto", right: "auto 8px" };

  // Largest image width for each imageSize setting. Pixel sizes do not change with the font size;
  // an image is never wider than the column, except with "original".
  const IMAGE_MAX_WIDTHS = {
    small: "min(160px, 100%)",
    medium: "min(320px, 100%)",
    large: "min(640px, 100%)",
    column: "100%",
    original: "none",
  };

  const FONTS = {
    mono: "ui-monospace, monospace",
    serif: "ui-serif, Georgia, serif",
    sans: "-apple-system, system-ui, sans-serif",
  };

  const LINE_HEIGHTS = { compact: "normal", normal: "1.5", relaxed: "1.8" };

  // Applies the settings present in `settings` (see settings.js) to the rendered page.
  function applySettings(settings) {
    const { theme, lineWidth, columnAlign, textAlign, imageSize, font, fontSize, lineHeight, openLinks } = settings;
    // color-scheme switches the browser's default colors (background, text, links).
    if (theme !== undefined) {
      document.documentElement.style.colorScheme = theme === "light" || theme === "dark" ? theme : "light dark";
    }
    // 1ch is the width of "0": one character in a monospace font, close to an average one otherwise.
    if (lineWidth !== undefined) {
      document.body.style.maxWidth = lineWidth === "full" ? "none" : `${lineWidth}ch`;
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
    if (font !== undefined) {
      document.body.style.fontFamily = FONTS[font] ?? FONTS.mono;
    }
    if (fontSize !== undefined) {
      document.body.style.fontSize = `${fontSize}px`;
    }
    if (lineHeight !== undefined) {
      document.body.style.lineHeight = LINE_HEIGHTS[lineHeight] ?? LINE_HEIGHTS.compact;
    }
    // Image links always open in a new tab; their own target overrides <base>.
    if (openLinks !== undefined) {
      document.querySelector("base").target = openLinks === "new" ? "_blank" : "_self";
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
