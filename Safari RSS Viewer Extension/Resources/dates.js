(() => {
  "use strict";

  const UNITS = [
    ["year", 365 * 24 * 3600],
    ["month", 30 * 24 * 3600],
    ["week", 7 * 24 * 3600],
    ["day", 24 * 3600],
    ["hour", 3600],
    ["minute", 60],
    ["second", 1],
  ];

  // Returns the date as text for the dateFormat setting (see settings.js), or "" for "hidden".
  function formatDate(date, format) {
    if (!date || format === "hidden") return "";
    if (format === "relative") return relativeDate(date);
    return date.toLocaleString();
  }

  function relativeDate(date) {
    const seconds = (date - Date.now()) / 1000;
    const [unit, size] = UNITS.find(([, size]) => Math.abs(seconds) >= size) ?? UNITS.at(-1);
    return new Intl.RelativeTimeFormat(undefined, { numeric: "auto" }).format(Math.round(seconds / size), unit);
  }

  globalThis.formatDate = formatDate;
})();
