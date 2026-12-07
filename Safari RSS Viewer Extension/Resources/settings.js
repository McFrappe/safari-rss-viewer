(() => {
  "use strict";

  // Feed page settings, edited in the popup and stored in browser.storage.local.
  //   theme:     "auto" (follow the system), "light" or "dark"
  //   lineWidth: maximum characters per line on feed pages, or "full" for the window width
  //   columnAlign: position of the text column on feed pages: "left", "center" or "right"
  //   textAlign: alignment of the lines in the text column: "left", "center" or "right"
  //   images:    where item images go: "hide", "top", "middle" or "bottom"
  //   imageSize: largest image width: "small", "medium", "large", "column" (column width) or "original"
  //   font:       "mono", "serif" or "sans"
  //   fontSize:   text size in pixels
  //   lineHeight: "compact", "normal" or "relaxed"
  //   dateFormat: "absolute", "relative" or "hidden"
  //   openLinks:  "same" or "new" tab
  //   summary:    "full", "short" (about 200 characters) or "hidden"
  //   sort:       "feed" (the feed's order) or "newest" first
  //   minimap:    "off" or "on"
  const DEFAULTS = {
    theme: "auto",
    font: "mono",
    fontSize: 13,
    lineHeight: "compact",
    dateFormat: "absolute",
    openLinks: "same",
    summary: "full",
    sort: "feed",
    minimap: "off",
    lineWidth: 80,
    columnAlign: "left",
    textAlign: "left",
    images: "middle",
    imageSize: "large",
  };

  // Resolves to every setting, with defaults filled in for unset ones.
  globalThis.loadSettings = () => browser.storage.local.get(DEFAULTS);

  globalThis.saveSetting = (key, value) => browser.storage.local.set({ [key]: value });

  globalThis.resetSettings = () => browser.storage.local.remove(Object.keys(DEFAULTS));

  // Calls listener with only the settings that changed. A removed setting reports its default.
  globalThis.onSettingsChanged = (listener) => {
    browser.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      const changed = {};
      for (const key of Object.keys(DEFAULTS)) {
        if (key in changes) changed[key] = changes[key].newValue ?? DEFAULTS[key];
      }
      if (Object.keys(changed).length > 0) listener(changed);
    });
  };
})();
