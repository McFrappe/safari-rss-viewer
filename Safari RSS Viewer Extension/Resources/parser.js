(() => {
  "use strict";

  // Parses an RSS 2.0, RSS 1.0 (RDF) or Atom feed.
  // input: XML string or an already-parsed Document.
  function parseFeed(input) {
    throw new Error("parseFeed: not implemented");
  }

  globalThis.parseFeed = parseFeed;
})();
