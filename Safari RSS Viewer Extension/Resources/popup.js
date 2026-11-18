(async () => {
  "use strict";

  // Settings for feed pages (see settings.js). content.js applies changes to open feed pages.
  const settings = await loadSettings();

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

  const statusEl = document.getElementById("status");

  let status;
  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    status = await browser.tabs.sendMessage(tab.id, { type: "getFeedStatus" });
  } catch (err) {
    // No content script answered: the site isn't allowed, or the page needs a reload.
    statusEl.textContent = "Can't check this page. Allow Safari RSS Viewer on this website, then reload the page.";
    return;
  }

  if (!status || !status.detected) {
    statusEl.textContent = "No feed on this page.";
  } else if (status.itemCount === undefined && !status.error) {
    statusEl.textContent = `Feed detected (${status.contentType}), loading…`;
  } else if (status.error) {
    statusEl.textContent = `Feed detected (${status.contentType}), but parsing failed: ${status.error}`;
  } else {
    statusEl.textContent = `Feed detected: ${status.title || "Untitled"} (${status.itemCount} items)`;
  }
})();
