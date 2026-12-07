(async () => {
  "use strict";

  // Shows the saved settings (see settings.js) in the form and saves changes.
  // Open feed pages apply changes immediately.
  const settings = await loadSettings();
  const lineWidth = document.querySelector('input[name="lineWidth"]');
  const lineWidthOutput = document.querySelector('output[for="lineWidth"]');
  const imageSize = document.querySelector('select[name="imageSize"]');
  const FULL_WIDTH = Number(lineWidth.max);

  function save(key, value) {
    settings[key] = value;
    saveSetting(key, value);
    update();
  }

  function update() {
    lineWidthOutput.value = settings.lineWidth === "full" ? "Full" : `${settings.lineWidth} ch`;
    imageSize.disabled = settings.images === "hide";
  }

  for (const radio of document.querySelectorAll('input[type="radio"]')) {
    radio.checked = radio.value === settings[radio.name];
    radio.addEventListener("change", () => save(radio.name, radio.value));
  }

  for (const select of document.querySelectorAll("select")) {
    select.value = settings[select.name];
    select.addEventListener("change", () => save(select.name, select.value));
  }

  lineWidth.value = settings.lineWidth === "full" ? FULL_WIDTH : settings.lineWidth;
  lineWidth.addEventListener("input", () => {
    const value = Number(lineWidth.value);
    save("lineWidth", value === FULL_WIDTH ? "full" : value);
  });

  update();
})();
