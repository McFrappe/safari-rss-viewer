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

  const SHORT_SUMMARY_LENGTH = 200;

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

  // Returns the summary for the summary setting (see settings.js). "short" cuts at a word boundary.
  function formatSummary(summary, format) {
    if (format === "hidden") return "";
    if (format !== "short" || summary.length <= SHORT_SUMMARY_LENGTH) return summary;
    const cut = summary.slice(0, SHORT_SUMMARY_LENGTH);
    const space = cut.lastIndexOf(" ");
    return `${(space > SHORT_SUMMARY_LENGTH / 2 ? cut.slice(0, space) : cut).trimEnd()}…`;
  }

  globalThis.formatDate = formatDate;
  globalThis.formatSummary = formatSummary;
})();
