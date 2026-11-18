(async () => {
  "use strict";

  // Theme for feed pages: "auto" (follow the system), "light" or "dark".
  // Stored in browser.storage.local; content.js applies changes to open feed pages.
  const { theme = "auto" } = await browser.storage.local.get("theme");
  for (const radio of document.querySelectorAll('input[name="theme"]')) {
    radio.checked = radio.value === theme;
    radio.addEventListener("change", () => browser.storage.local.set({ theme: radio.value }));
  }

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
