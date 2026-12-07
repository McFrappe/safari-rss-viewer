(() => {
  "use strict";

  // A skeleton of the page on the right edge, like the Xcode minimap: each word is a bar at its
  // place on the page, scaled down, and each loaded image is drawn as a small copy. The highlighted box is the visible part of
  // the page: drag it, or click anywhere, to scroll.
  const XHTML = "http://www.w3.org/1999/xhtml";
  const WIDTH = 120;
  const WORD = /\S+/g;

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
#minimap canvas {
  display: block;
  width: ${WIDTH}px;
  height: 100vh
}
#minimap .view {
  position: absolute;
  left: 0;
  right: 0;
  background: rgb(128 128 128 / 22%)
}`;

  let map = null;
  let frame = 0;
  let layoutChanged = true;

  // The page replaces its whole document when it renders again, which removes the minimap.
  function setMinimap(enabled) {
    if (map && !map.root.isConnected) {
      map.observer.disconnect();
      map = null;
    }
    if (enabled && !map) create();
    if (!enabled && map) remove();
  }

  // Call after a change that can move text without resizing the page, such as text alignment.
  function refreshMinimap() {
    if (map) schedule(true);
  }

  function create() {
    const canvas = el("canvas");
    const view = el("div", { class: "view" });
    const root = el("div", { id: "minimap", "aria-hidden": "true" });
    root.append(canvas, view);
    root.addEventListener("pointerdown", startDrag);

    const style = el("style");
    style.textContent = STYLE;
    document.head.append(style);
    document.body.append(root);
    document.documentElement.style.paddingRight = `${WIDTH + 16}px`;

    const observer = new ResizeObserver(() => schedule(true));
    observer.observe(document.body);
    map = { root, canvas, view, style, observer, shapes: [], scale: 1, follow: 0 };
    schedule(true);
  }

  function remove() {
    map.observer.disconnect();
    map.root.remove();
    map.style.remove();
    document.documentElement.style.paddingRight = "";
    map = null;
  }

  function schedule(relayout = false) {
    layoutChanged ||= relayout;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(update);
  }

  // When the scaled page is taller than the window, the minimap scrolls too: `follow` is how far
  // it moves per pixel the page scrolls, so its top and bottom line up with the page's.
  function update() {
    if (!map || !map.root.isConnected) return;
    if (layoutChanged) {
      map.shapes = measure();
      layoutChanged = false;
    }
    const width = document.body.getBoundingClientRect().width;
    const pageHeight = document.documentElement.scrollHeight;
    const viewHeight = window.innerHeight;
    const scale = WIDTH / width;
    const mapHeight = pageHeight * scale;
    const follow = mapHeight > viewHeight ? (mapHeight - viewHeight) / (pageHeight - viewHeight) : 0;
    const offset = window.scrollY * follow;

    map.scale = scale;
    map.follow = follow;
    draw(scale, offset, viewHeight);
    map.view.style.top = `${window.scrollY * scale - offset}px`;
    map.view.style.height = `${viewHeight * scale}px`;
  }

  // Returns a shape for each word and image: x from the body's left edge, y from the top of the page.
  // An image that is still loading is drawn once it loads.
  function measure() {
    const origin = document.body.getBoundingClientRect();
    const shapes = [];
    const add = (rect, color, image = null) => {
      if (rect.width === 0 || rect.height === 0) return;
      shapes.push({
        x: rect.left - origin.left,
        y: rect.top + window.scrollY,
        width: rect.width,
        height: rect.height,
        color,
        image,
      });
    };

    const range = document.createRange();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (map.root.contains(node)) continue;
      const color = getComputedStyle(node.parentElement).color;
      for (const word of node.data.matchAll(WORD)) {
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        for (const rect of range.getClientRects()) add(rect, color);
      }
    }
    for (const img of document.body.querySelectorAll("img")) {
      if (!img.complete) img.addEventListener("load", () => schedule(), { once: true });
      add(img.getBoundingClientRect(), null, img);
    }
    return shapes;
  }

  // Words are drawn as bars a little thinner than the text, so lines stay apart.
  function draw(scale, offset, viewHeight) {
    const canvas = map.canvas;
    const ratio = window.devicePixelRatio || 1;
    if (canvas.width !== WIDTH * ratio || canvas.height !== Math.round(viewHeight * ratio)) {
      canvas.width = WIDTH * ratio;
      canvas.height = Math.round(viewHeight * ratio);
    }
    const context = canvas.getContext("2d");
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, WIDTH, viewHeight);

    for (const shape of map.shapes) {
      const y = shape.y * scale - offset;
      const height = shape.height * scale;
      if (y + height < 0 || y > viewHeight) continue;
      const x = shape.x * scale;
      const width = Math.max(shape.width * scale, 1);
      if (shape.image) {
        if (shape.image.complete && shape.image.naturalWidth > 0) {
          context.globalAlpha = 1;
          context.drawImage(shape.image, x, y, width, height);
        }
      } else {
        const bar = Math.max(height * 0.6, 1);
        context.globalAlpha = 0.55;
        context.fillStyle = shape.color;
        context.fillRect(x, y + (height - bar) / 2, width, bar);
      }
    }
    context.globalAlpha = 1;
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

  function el(tag, attrs = {}) {
    const node = document.createElementNS(XHTML, tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    return node;
  }

  window.addEventListener("scroll", () => schedule(), { passive: true });
  window.addEventListener("resize", () => schedule(true));

  globalThis.setMinimap = setMinimap;
  globalThis.refreshMinimap = refreshMinimap;
})();
