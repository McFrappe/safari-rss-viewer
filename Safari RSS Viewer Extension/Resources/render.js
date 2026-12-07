(() => {
  "use strict";

  // Elements are created in the XHTML namespace so they render as HTML inside an XML document.
  const XHTML = "http://www.w3.org/1999/xhtml";

  // Replaces the current page with the parsed feed and keeps it in sync with the saved settings.
  // Settings are read before rendering so the page never flashes the wrong colors or width.
  // source is the feed's XML text, shown by the "View source" link.
  async function showFeed(feed, source) {
    const settings = await loadSettings();
    let showSource = false;

    function draw() {
      const toggle = el("a", [showSource ? "View feed" : "View source"], { href: "#" });
      toggle.addEventListener("click", (event) => {
        event.preventDefault();
        showSource = !showSource;
        draw();
      });
      renderPage(feed.title, showSource ? sourceBlocks(source, toggle) : feedBlocks(feed, settings, toggle));
      applySettings(settings);
    }

    draw();
    onSettingsChanged((changed) => {
      Object.assign(settings, changed);
      if (RENDER_SETTINGS.some((key) => key in changed)) {
        draw();
      } else {
        applySettings(changed);
      }
    });
  }

  // Settings that change the page content, so the page is rendered again when they change.
  const RENDER_SETTINGS = ["images", "dateFormat", "summary", "sort"];

  const STYLE = `body {
  overflow-wrap: anywhere
}
img {
  max-width: var(--image-max-width, 100%);
  height: auto
}
pre {
  white-space: pre-wrap
}`;

  // Replaces the current document with blocks of text lines; a blank line separates blocks.
  function renderPage(title, blocks) {
    const html = el("html", [
      el("head", [
        el("base", []),
        el("style", [STYLE]),
        el("title", [title || "Feed"]),
      ]),
      el("body", blocks.flatMap((block) => [...block, br(), br()])),
    ]);
    document.replaceChild(html, document.documentElement);
  }

  function feedBlocks(feed, settings, toggle) {
    const items = settings.sort === "newest" ? newestFirst(feed.items) : feed.items;
    return [
      [toggle],
      joinLines([link(feed.title || "Untitled feed", feed.link), feed.description].filter(Boolean)),
      ...items.map((item) => itemBlock(item, settings)),
    ];
  }

  function sourceBlocks(source, toggle) {
    return [[toggle], [el("pre", [source])]];
  }

  // Items without a date go last.
  function newestFirst(items) {
    return [...items].sort((a, b) => (b.date ?? -Infinity) - (a.date ?? -Infinity));
  }

  // The image gets its own line: above the title (top), before the summary (middle) or after it (bottom).
  // With images "hide" no <img> is created, so no image loads.
  function itemBlock(item, { images, dateFormat, summary }) {
    const title = link(item.title || "Untitled", item.link);
    const byline = [formatDate(item.date, dateFormat), item.author].filter(Boolean).join(" · ");
    const text = formatSummary(item.summary, summary);
    const image = item.image && images !== "hide" && imageLink(item.image);
    const layouts = {
      top: [image, title, byline, text],
      middle: [title, byline, image, text],
      bottom: [title, byline, text, image],
    };
    return joinLines((layouts[images] ?? layouts.middle).filter(Boolean));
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
    const { theme, lineWidth, columnAlign, textAlign, imageSize, font, fontSize, lineHeight, openLinks, minimap } = settings;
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
    if (minimap !== undefined) {
      setMinimap(minimap === "on");
    }
    refreshMinimap();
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
