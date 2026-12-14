const clamp = (n: number, bound: number) =>
  Math.max(-bound, Math.min(bound, n));
const pi = Math.PI;

export function bindCard(
  el: HTMLElement,
  reduced: boolean,
  select: (back: boolean) => void,
) {
  let yaw = el.dataset.face === "back" ? pi : 0,
    pitch = 0;
  let base = yaw,
    target = yaw,
    tilt = 0,
    frame = 0;
  let gesture:
    | { id: number; x: number; y: number; start: number; moved: boolean }
    | undefined;
  let ignoreUntil = 0;
  let previousTime = 0;
  const paint = () => {
    el.dataset.pitch = String(pitch);
    el.dataset.yaw = String(yaw);
    el.style.setProperty("--pitch", pitch + "rad");
    el.style.setProperty("--yaw", yaw + "rad");
    el.style.setProperty("--glint", 50 + Math.sin(yaw) * 80 + pitch * 75 + "%");
    el.dispatchEvent(new Event("pose"));
  };
  const tick = () => {
    frame = 0;
    if (document.hidden) {
      previousTime = 0;
      return;
    }
    const now = performance.now();
    const dt = previousTime ? Math.min((now - previousTime) / 1000, 0.05) : 1 / 60;
    previousTime = now;
    const perFrame = gesture?.moved ? 0.42 : 0.18;
    const amount = reduced ? 1 : 1 - Math.pow(1 - perFrame, dt * 60);
    yaw += (target - yaw) * amount;
    pitch += (tilt - pitch) * amount;
    if (Math.abs(yaw - target) + Math.abs(pitch - tilt) < 0.001) {
      yaw = target;
      pitch = tilt;
      el.dataset.settled = "true";
    } else frame = requestAnimationFrame(tick);
    paint();
  };
  const run = () => {
    el.dataset.settled = "false";
    if (!frame) tick();
  };
  function release() {
    const id = gesture?.id;
    gesture = undefined;
    if (id !== undefined && el.hasPointerCapture(id))
      el.releasePointerCapture(id);
    el.dataset.dragging = "false";
  }
  function align(angle: number) {
    release();
    base = target = angle;
    tilt = 0;
    select(Math.cos(base) < 0);
    run();
  }
  const flip = () => align(base === 0 ? pi : 0);
  const reset = () => align(base);
  function down(e: PointerEvent) {
    if (reduced || gesture || !e.isPrimary || e.button !== 0) return;
    gesture = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      start: yaw,
      moved: false,
    };
    el.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (reduced || !e.isPrimary) return;
    const r = el.getBoundingClientRect();
    if (gesture) {
      if (gesture.id !== e.pointerId) return;
      const dx = e.clientX - gesture.x,
        dy = e.clientY - gesture.y;
      if (!gesture.moved && Math.hypot(dx, dy) < 6) return;
      gesture.moved = true;
      el.dataset.dragging = "true";
      target = gesture.start + clamp((dx / r.width) * 4, pi);
      tilt = clamp((-dy / r.height) * 2, 0.6);
    } else {
      if (e.pointerType === "touch") return;
      target = base + clamp((e.clientX - r.left) / r.width - 0.5, 0.5) * 0.6;
      tilt = clamp(0.5 - (e.clientY - r.top) / r.height, 0.5) * 0.4;
    }
    run();
  }
  function end(e: PointerEvent) {
    if (gesture?.id !== e.pointerId) return;
    if (gesture.moved) {
      ignoreUntil = performance.now() + 450;
      // Settle to the nearest face, then normalize complete turns without animating them.
      if (e.type === "pointerup") {
        const nearest = Math.round(target / pi) * pi;
        base = Math.cos(nearest) < 0 ? pi : 0;
        yaw += base - nearest;
      }
    }
    reset();
  }
  const leave = () => {
    if (!gesture) reset();
  };
  const double = () => {
    if (performance.now() > ignoreUntil) flip();
  };
  const events = {
    pointerdown: down,
    pointermove: move,
    pointerup: end,
    pointercancel: end,
    lostpointercapture: end,
    pointerleave: leave,
    dblclick: double,
  };
  const controller = new AbortController();
  for (const [key, fn] of Object.entries(events))
    el.addEventListener(key, fn as EventListener, {
      signal: controller.signal,
    });
  document.addEventListener("visibilitychange", run, {
    signal: controller.signal,
  });
  reset();
  return {
    flip,
    reset,
    dispose() {
      controller.abort();
      cancelAnimationFrame(frame);
      release();
    },
  };
}
