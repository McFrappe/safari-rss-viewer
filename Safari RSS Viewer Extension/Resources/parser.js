(() => {
  "use strict";

  const NS = {
    atom: "http://www.w3.org/2005/Atom",
    rdf: "http://www.w3.org/1999/02/22-rdf-syntax-ns#",
    rss1: "http://purl.org/rss/1.0/",
    content: "http://purl.org/rss/1.0/modules/content/",
    dc: "http://purl.org/dc/elements/1.1/",
    xhtml: "http://www.w3.org/1999/xhtml",
    xml: "http://www.w3.org/XML/1998/namespace",
  };

  // Parses an RSS 2.0, RSS 1.0 (RDF) or Atom feed.
  //   input:   XML string or an already-parsed Document.
  //   baseUrl: the feed's own URL, used to resolve relative links.
  // Returns { format, title, link, description, items: [{ id, title, link, date, author, summary, content }] }.
  // summary/content are { type: "text" | "html", value } or null. HTML values are unsanitized.
  // Throws on malformed XML or a document that is not a feed.
  function parseFeed(input, baseUrl) {
    const doc = toDocument(input);
    const root = doc.documentElement;

    if (root.localName === "rss" && root.namespaceURI === null) {
      const channel = child(root, null, "channel");
      if (!channel) throw new Error("RSS feed has no <channel>");
      return parseRssLike("rss", null, channel, children(channel, null, "item"), baseUrl);
    }
    if (root.localName === "RDF" && root.namespaceURI === NS.rdf) {
      const channel = child(root, NS.rss1, "channel");
      if (!channel) throw new Error("RSS 1.0 feed has no <channel>");
      return parseRssLike("rdf", NS.rss1, channel, children(root, NS.rss1, "item"), baseUrl);
    }
    if (root.localName === "feed" && root.namespaceURI === NS.atom) {
      return parseAtom(root, baseUrl);
    }
    throw new Error(`Not a feed: root element <${root.nodeName}>`);
  }

  function toDocument(input) {
    let doc;
    if (typeof input === "string") {
      doc = new DOMParser().parseFromString(input, "application/xml");
    } else if (input && input.nodeType === Node.DOCUMENT_NODE) {
      doc = input;
    } else {
      throw new TypeError("parseFeed: input must be an XML string or a Document");
    }
    // Browsers report XML errors as a <parsererror> element, not always at the root.
    if (!doc.documentElement || doc.getElementsByTagName("parsererror").length > 0) {
      throw new Error("Malformed XML");
    }
    return doc;
  }

  // RSS 2.0 (ns = null) and RSS 1.0 (ns = RSS 1.0 namespace) share the same element names.
  function parseRssLike(format, ns, channel, itemEls, baseUrl) {
    const feedBase = resolveBase(channel, baseUrl);
    return {
      format,
      title: text(child(channel, ns, "title")),
      link: safeUrl(text(child(channel, ns, "link")), feedBase),
      description: text(child(channel, ns, "description")),
      items: itemEls.map((item) => {
        const link = safeUrl(text(child(item, ns, "link")), resolveBase(item, baseUrl));
        return {
          id: text(child(item, ns, "guid")) || item.getAttributeNS(NS.rdf, "about") || link,
          title: text(child(item, ns, "title")),
          link,
          date: parseDate(text(child(item, ns, "pubDate")) || text(child(item, NS.dc, "date"))),
          author: text(child(item, NS.dc, "creator")) || text(child(item, ns, "author")),
          summary: markup("html", child(item, ns, "description")),
          content: markup("html", child(item, NS.content, "encoded")),
        };
      }),
    };
  }

  function parseAtom(feed, baseUrl) {
    const feedAuthor = text(child(child(feed, NS.atom, "author"), NS.atom, "name"));
    const title = (el) => (atomText(el) || { value: "" }).value;
    return {
      format: "atom",
      title: title(child(feed, NS.atom, "title")),
      link: atomLink(feed, baseUrl),
      description: title(child(feed, NS.atom, "subtitle")),
      items: children(feed, NS.atom, "entry").map((entry) => {
        const link = atomLink(entry, baseUrl);
        return {
          id: text(child(entry, NS.atom, "id")) || link,
          title: title(child(entry, NS.atom, "title")),
          link,
          date: parseDate(text(child(entry, NS.atom, "updated")) || text(child(entry, NS.atom, "published"))),
          author: text(child(child(entry, NS.atom, "author"), NS.atom, "name")) || feedAuthor,
          summary: atomText(child(entry, NS.atom, "summary")),
          content: atomText(child(entry, NS.atom, "content")),
        };
      }),
    };
  }

  // The rel="alternate" link, or a link with no rel (which means alternate).
  function atomLink(el, baseUrl) {
    const link = children(el, NS.atom, "link").find((l) => {
      const rel = l.getAttribute("rel");
      return rel === null || rel === "alternate";
    });
    return link ? safeUrl(link.getAttribute("href"), resolveBase(link, baseUrl)) : null;
  }

  // Atom text construct: type "text" (default), "html" (escaped HTML) or "xhtml" (inline XHTML in a <div>).
  function atomText(el) {
    if (!el) return null;
    const type = (el.getAttribute("type") || "text").toLowerCase();
    if (type === "xhtml") {
      const div = child(el, NS.xhtml, "div");
      if (!div) return null;
      const serializer = new XMLSerializer();
      const value = Array.from(div.childNodes, (n) => serializer.serializeToString(n)).join("").trim();
      return value ? { type: "html", value } : null;
    }
    return markup(type === "html" || type === "text/html" ? "html" : "text", el);
  }

  function markup(type, el) {
    const value = text(el);
    return value ? { type, value } : null;
  }

  // Direct children only: nested elements (Atom <source>, atom:link in an RSS channel) must not match.
  function children(el, ns, name) {
    if (!el) return [];
    return Array.from(el.children).filter((c) => c.localName === name && c.namespaceURI === ns);
  }

  function child(el, ns, name) {
    return children(el, ns, name)[0] || null;
  }

  function text(el) {
    return el ? el.textContent.trim() : "";
  }

  function parseDate(str) {
    if (!str) return null;
    const date = new Date(str);
    return isNaN(date) ? null : date;
  }

  // Applies xml:base attributes from the outermost ancestor inward, starting at baseUrl.
  function resolveBase(el, baseUrl) {
    const bases = [];
    for (let n = el; n && n.nodeType === Node.ELEMENT_NODE; n = n.parentNode) {
      const b = n.getAttributeNS(NS.xml, "base");
      if (b) bases.unshift(b);
    }
    let base = baseUrl;
    for (const b of bases) {
      try {
        base = new URL(b, base).href;
      } catch {
        // Ignore an invalid xml:base and keep the outer one.
      }
    }
    return base;
  }

  // Absolute http(s) URL, or null for empty, unresolvable or other-scheme links (javascript:, data:, ...).
  function safeUrl(href, base) {
    if (!href) return null;
    try {
      const url = new URL(href.trim(), base);
      return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
    } catch {
      return null;
    }
  }

  globalThis.parseFeed = parseFeed;
})();
