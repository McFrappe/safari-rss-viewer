(() => {
  "use strict";

  // A scaled-down copy of the page on the right edge, like the Xcode minimap.
  // The highlighted box is the visible part of the page: drag it, or click anywhere, to scroll.
  const XHTML = "http://www.w3.org/1999/xhtml";
  const WIDTH = 120;

  const STYLE = `#minimap {
  position: fixed;
  top: 0;
  right: 0;
  width: ${WIDTH}px;
  height: 100vh;
  overflow: hidden;
  background: Canvas;
  border-left: 1px solid rgb(128 128 128 / 25%);
  -webkit-user-select: none;
  user-select: none;
  touch-action: none
}
#minimap .content {
  transform-origin: 0 0
}
#minimap .view {
  position: absolute;
  left: 0;
  right: 0;
  background: rgb(128 128 128 / 22%)
}`;

  let map = null;
  let frame = 0;

  // The page replaces its whole document when it renders again, which removes the minimap.
  function setMinimap(enabled) {
    if (map && !map.root.isConnected) {
      map.observer.disconnect();
      map = null;
    }
    if (enabled && !map) create();
    if (!enabled && map) remove();
  }

  function create() {
    const content = el("div", { class: "content", inert: "" });
    content.append(...Array.from(document.body.childNodes, (node) => node.cloneNode(true)));
    const view = el("div", { class: "view" });
    const root = el("div", { id: "minimap", "aria-hidden": "true" });
    root.append(content, view);
    root.addEventListener("pointerdown", startDrag);

    const style = el("style", {});
    style.textContent = STYLE;
    document.head.append(style);
    document.body.append(root);
    document.documentElement.style.paddingRight = `${WIDTH + 16}px`;

    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    map = { root, content, view, style, observer, scale: 1, follow: 0 };
    schedule();
  }

  function remove() {
    map.observer.disconnect();
    map.root.remove();
    map.style.remove();
    document.documentElement.style.paddingRight = "";
    map = null;
  }

  function schedule() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(update);
  }

  // When the scaled page is taller than the window, the minimap scrolls too: `follow` is how far
  // it moves per pixel the page scrolls, so its top and bottom line up with the page's.
  function update() {
    if (!map || !map.root.isConnected) return;
    const width = document.body.getBoundingClientRect().width;
    const pageHeight = document.documentElement.scrollHeight;
    const viewHeight = window.innerHeight;
    const scale = WIDTH / width;
    const mapHeight = pageHeight * scale;
    const follow = mapHeight > viewHeight ? (mapHeight - viewHeight) / (pageHeight - viewHeight) : 0;
    const offset = window.scrollY * follow;

    map.scale = scale;
    map.follow = follow;
    map.content.style.width = `${width}px`;
    map.content.style.transform = `translateY(${-offset}px) scale(${scale})`;
    map.view.style.top = `${window.scrollY * scale - offset}px`;
    map.view.style.height = `${viewHeight * scale}px`;
  }

  // Grabbing the box keeps the pointer at the same place in it; a click elsewhere centers the box there.
  function startDrag(event) {
    event.preventDefault();
    const box = map.view.getBoundingClientRect();
    const grab = event.clientY >= box.top && event.clientY <= box.bottom ? event.clientY - box.top : box.height / 2;
    const root = map.root;
    const move = (e) => window.scrollTo(0, (e.clientY - grab) / (map.scale - map.follow));
    const stop = () => root.removeEventListener("pointermove", move);
    move(event);
    root.setPointerCapture(event.pointerId);
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerup", stop, { once: true });
    root.addEventListener("pointercancel", stop, { once: true });
  }

  function el(tag, attrs) {
    const node = document.createElementNS(XHTML, tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    return node;
  }

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);

  globalThis.setMinimap = setMinimap;
})();
