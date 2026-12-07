(async () => {
  "use strict";

  // Shows the saved settings (see settings.js) in the form and saves changes.
  // Open feed pages apply changes immediately.
  const settings = await loadSettings();
  const sliders = document.querySelectorAll('input[type="range"]');
  const imageSize = document.querySelector('select[name="imageSize"]');

  function save(key, value) {
    settings[key] = value;
    saveSetting(key, value);
    update();
  }

  function update() {
    for (const slider of sliders) {
      const value = settings[slider.name];
      document.querySelector(`output[for="${slider.id}"]`).value =
        value === "full" ? "Full" : `${value} ${slider.dataset.unit}`;
    }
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

  // A slider with data-full saves "full" at its last step.
  for (const slider of sliders) {
    const full = "full" in slider.dataset ? Number(slider.max) : null;
    slider.value = settings[slider.name] === "full" ? full : settings[slider.name];
    slider.addEventListener("input", () => {
      const value = Number(slider.value);
      save(slider.name, value === full ? "full" : value);
    });
  }

  document.getElementById("reset").addEventListener("click", async () => {
    await resetSettings();
    location.reload();
  });

  document.getElementById("github").addEventListener("click", (event) => {
    event.preventDefault();
    browser.tabs.create({ url: event.currentTarget.href });
    window.close();
  });

  update();
})();
