(async () => {
  "use strict";

  // Shows the saved settings (see settings.js) in the form and saves changes.
  // Open feed pages apply changes immediately.
  const settings = await loadSettings();

  for (const radio of document.querySelectorAll('input[type="radio"]')) {
    radio.checked = radio.value === settings[radio.name];
    radio.addEventListener("change", () => saveSetting(radio.name, radio.value));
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
})();
