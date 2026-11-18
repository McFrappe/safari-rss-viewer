(async () => {
  "use strict";

  bindSettings(await loadSettings());
  document.getElementById("status").textContent = await pageStatusText();

  // Shows the saved settings (see settings.js) in the form and saves changes.
  // Open feed pages apply changes immediately.
  function bindSettings(settings) {
    for (const radio of document.querySelectorAll('input[name="theme"]')) {
      radio.checked = radio.value === settings.theme;
      radio.addEventListener("change", () => saveSetting("theme", radio.value));
    }

    const lineWidthInput = document.querySelector('input[name="lineWidth"]');
    lineWidthInput.value = settings.lineWidth;
    lineWidthInput.addEventListener("change", () => {
      // Save only whole numbers within the input's min/max; otherwise show the saved value again.
      if (lineWidthInput.value !== "" && lineWidthInput.validity.valid) {
        settings.lineWidth = Number(lineWidthInput.value);
        saveSetting("lineWidth", settings.lineWidth);
      } else {
        lineWidthInput.value = settings.lineWidth;
      }
    });
  }

  // Describes whether the current tab is a feed, as reported by content.js.
  async function pageStatusText() {
    let status;
    try {
      const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
      status = await browser.tabs.sendMessage(tab.id, { type: "getFeedStatus" });
    } catch {
      // No content script answered: the site isn't allowed, or the page needs a reload.
      return "Can't check this page. Allow Safari RSS Viewer on this website, then reload the page.";
    }

    if (!status || !status.detected) return "No feed on this page.";
    if (status.error) return `Feed detected (${status.contentType}), but parsing failed: ${status.error}`;
    if (status.itemCount === undefined) return `Feed detected (${status.contentType}), loading…`;
    return `Feed detected: ${status.title || "Untitled"} (${status.itemCount} items)`;
  }
})();
