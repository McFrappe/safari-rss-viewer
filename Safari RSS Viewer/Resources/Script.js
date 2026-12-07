function show(enabled) {
    document.body.classList.toggle("state-on", enabled === true);
    document.body.classList.toggle("state-off", enabled === false);
}

document.querySelector("button.open-preferences").addEventListener("click", () => {
    webkit.messageHandlers.controller.postMessage("open-preferences");
});

document.querySelector("a.github").addEventListener("click", (event) => {
    event.preventDefault();
    webkit.messageHandlers.controller.postMessage(`open-url:${event.currentTarget.href}`);
});
