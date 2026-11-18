(() => {
  "use strict";

  const NS = {
    atom: "http://www.w3.org/2005/Atom",
    rdf: "http://www.w3.org/1999/02/22-rdf-syntax-ns#",
    rss1: "http://purl.org/rss/1.0/",
    content: "http://purl.org/rss/1.0/modules/content/",
    dc: "http://purl.org/dc/elements/1.1/",
    xml: "http://www.w3.org/XML/1998/namespace",
  };

  // Parses an RSS 2.0, RSS 1.0 (RDF) or Atom feed.
  //   input:   XML string or an already-parsed Document.
  //   baseUrl: the feed's own URL, used to resolve relative links.
  // Returns { title, link, description, items: [{ title, link, date, summary }] }.
  // Text fields are plain text ("" when missing), links are absolute http(s) URLs or null,
  // and date is a Date or null.
  // Throws on malformed XML or a document that is not a feed.
  function parseFeed(input, baseUrl) {
    const root = toDocument(input).documentElement;

    if (root.localName === "rss" && root.namespaceURI === null) {
      const channel = child(root, null, "channel");
      if (!channel) throw new Error("RSS feed has no <channel>");
      return parseRss(null, channel, children(channel, null, "item"), baseUrl);
    }
    if (root.localName === "RDF" && root.namespaceURI === NS.rdf) {
      const channel = child(root, NS.rss1, "channel");
      if (!channel) throw new Error("RSS 1.0 feed has no <channel>");
      return parseRss(NS.rss1, channel, children(root, NS.rss1, "item"), baseUrl);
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
  function parseRss(ns, channel, itemEls, baseUrl) {
    return {
      title: text(child(channel, ns, "title")),
      link: safeUrl(text(child(channel, ns, "link")), resolveBase(channel, baseUrl)),
      description: text(child(channel, ns, "description")),
      items: itemEls.map((item) => ({
        title: text(child(item, ns, "title")),
        link: safeUrl(text(child(item, ns, "link")), resolveBase(item, baseUrl)),
        date: parseDate(text(child(item, ns, "pubDate")) || text(child(item, NS.dc, "date"))),
        summary: htmlText(child(item, ns, "description")) || htmlText(child(item, NS.content, "encoded")),
      })),
    };
  }

  function parseAtom(feed, baseUrl) {
    return {
      title: atomText(child(feed, NS.atom, "title")),
      link: atomLink(feed, baseUrl),
      description: atomText(child(feed, NS.atom, "subtitle")),
      items: children(feed, NS.atom, "entry").map((entry) => ({
        title: atomText(child(entry, NS.atom, "title")),
        link: atomLink(entry, baseUrl),
        date: parseDate(text(child(entry, NS.atom, "updated")) || text(child(entry, NS.atom, "published"))),
        summary: atomText(child(entry, NS.atom, "summary")) || atomText(child(entry, NS.atom, "content")),
      })),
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

  // Atom text construct as plain text. type="html" holds escaped HTML;
  // type="text" (the default) and type="xhtml" read correctly as text content.
  function atomText(el) {
    if (!el) return "";
    const type = (el.getAttribute("type") || "text").toLowerCase();
    return type === "html" || type === "text/html" ? htmlText(el) : text(el);
  }

  // Text of an element that holds HTML (RSS description, content:encoded), as plain text.
  // A "text/html" DOMParser document is inert: no scripts run and nothing loads.
  function htmlText(el) {
    const html = text(el);
    if (!html) return "";
    return new DOMParser().parseFromString(html, "text/html").body.textContent.trim();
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
