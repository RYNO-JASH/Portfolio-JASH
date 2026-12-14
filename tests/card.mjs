import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const dir = path.resolve(process.env.CARD_OUTPUT ?? "references/phase-10");
fs.mkdirSync(dir, { recursive: true });
const results = [],
  errors = [];
function check(name, ok, detail = "") {
  results.push({ id: "CARD-" + name, ok: !!ok, detail });
  if (!ok) console.error(name, detail);
}
const shell = path.join(
  "C:\\Users\\JASH\\AppData\\Local",
  "ms-playwright",
  "chromium_headless_shell-1259",
  "chrome-headless-shell-win64",
  "chrome-headless-shell.exe",
);
const browser = await chromium.launch({
  executablePath: fs.existsSync(shell) ? shell : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
async function open(width, height, video, options = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    ...options,
    ...(video ? { recordVideo: { dir, size: { width, height } } } : {}),
  });
  const p = await context.newPage();
  p.setDefaultTimeout(10000);
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    window.draws = 0;
    const proto = WebGL2RenderingContext.prototype;
    for (const method of ["drawArrays", "drawElements"]) {
      const original = proto[method];
      proto[method] = function (...args) {
        window.draws++;
        return original.apply(this, args);
      };
    }
  });
  await p.goto(base + "/home", { waitUntil: "networkidle" });
  const button = (name) => p.getByRole("button", { name, exact: true });
  const pill = button("My ability card"),
    flip = button("Flip card"),
    reset = button("Reset view"),
    close = button("× Close");
  const card = p.locator("[data-face]");
  const face = () => card.getAttribute("data-face");
  const yaw = async () => Number(await card.getAttribute("data-yaw"));
  const wait = (ms) => p.waitForTimeout(ms);
  const settle = async () => {
    await p.waitForSelector("[data-settled=true]");
    await wait(120);
  };
  const webgl = () => p.waitForSelector("[data-renderer=webgl]");
  const shot = async (name, clip) =>
    p.screenshot({
      path: path.join(dir, "ability-card-" + name + ".png"),
      clip,
    });
  async function finish() {
    const v = p.video();
    await context.close();
    if (v) {
      await v.saveAs(path.join(dir, "ability-card-" + video + ".webm"));
      await v.delete();
    }
  }
  return {
    p,
    pill,
    flip,
    reset,
    close,
    card,
    face,
    yaw,
    wait,
    settle,
    webgl,
    shot,
    finish,
  };
}

async function desktop() {
  const {
    p,
    pill,
    flip,
    reset,
    close,
    card,
    face,
    yaw,
    wait,
    settle,
    webgl,
    shot,
    finish,
  } = await open(1440, 900, "desktop");
  const dialog = p.getByRole("dialog");
  const before = await p.evaluate(() => [
    window.draws,
    performance.getEntriesByType("resource").map((r) => r.name),
  ]);
  let unblock;
  const delay = new Promise((resolve) => {
    unblock = resolve;
  });
  const delayed = [];
  await p.route("**/*.js*", async (route) => {
    delayed.push(route.request().url());
    await delay;
    if (!route.request().failure()) await route.continue();
  });
  await p.locator('img[src$="hero-portrait.webp"]').click();
  await close.waitFor();
  await wait(250);
  check("MODAL-OPEN", (await dialog.getAttribute("aria-modal")) === "true");
  check("PORTRAIT-TRIGGER", (await face()) === "front");
  check(
    "IMMEDIATE-CLOSE-CONTROL",
    (await close.evaluate((e) => e === document.activeElement)) &&
      (await card.getAttribute("data-renderer")) === "css",
  );
  check(
    "SCROLL-LOCK",
    await p.evaluate(
      () => getComputedStyle(document.documentElement).overflow === "hidden",
    ),
  );
  check(
    "INERT-OWNERSHIP",
    await p
      .locator("#app-shell")
      .evaluate(
        (e) => e.inert && e.dataset.inertOwners.includes("dialog:ability-card"),
      ),
  );
  await close.click();
  unblock();
  await p.unrouteAll({ behavior: "wait" });
  await wait(500);
  check(
    "LAZY-SCENE-LOADING",
    before[0] === 0 &&
      delayed.some((u) => !before[1].includes(u)) &&
      (await card.count()) === 0 &&
      (await p.evaluate(() => window.draws === 0)),
    delayed,
  );
  await pill.click();
  check("PILL-TRIGGER", await card.isVisible());
  await webgl();
  await wait(550);
  const gl = card.locator("canvas[data-engine]");
  const details = await gl.evaluate((c) => [
    c.width,
    c.height,
    window.draws,
    c.getContext("webgl2").getParameter(7937),
  ]);
  check("WEBGL-INITIALIZATION", details[0] > 0 && details[2] > 0, details);
  check(
    "CORRECT-IDENTITY",
    (await dialog.innerText()).includes("Jash · AI + Full Stack Developer"),
  );
  await shot("front-desktop");
  const idle = await p.evaluate(() => window.draws);
  await wait(420);
  check(
    "NO-IDLE-RENDERING",
    idle === (await p.evaluate(() => window.draws)),
    idle,
  );
  await p.keyboard.press("Shift+Tab");
  const trapped = await dialog.getByRole("button").last().evaluate(
    (el) => el === document.activeElement,
  );
  await p.keyboard.press("Tab");
  check(
    "FOCUS-TRAP",
    trapped && (await close.evaluate((el) => el === document.activeElement)),
  );
  const box = await card.boundingBox();
  const { x, y, width: w, height: h } = box;
  const move = (a, b = 0.5, steps = 6) =>
    p.mouse.move(x + w * a, y + h * b, { steps });
  await move(0.1, 0.2);
  await settle();
  const left = await yaw();
  await shot("tilt-left");
  await move(0.88, 0.75);
  await settle();
  await shot("tilt-right");
  check("POINTER-TILT", left < -0.15 && (await yaw()) > 0.15);
  await move(0.7, 0.35);
  await settle();
  await shot("holographic-detail", {
    x: x - 32,
    y: y - 32,
    width: w + 64,
    height: h + 64,
  });
  await move(0.2);
  await settle();
  await p.mouse.down();
  await move(0.62, 0.48, 12);
  await settle();
  const angle = await yaw();
  check(
    "DRAG-ROTATION",
    angle > 1.2 && (await card.getAttribute("data-dragging")) === "true",
    angle,
  );
  await shot("edge-detail", {
    x: x - 65,
    y: y - 65,
    width: w + 130,
    height: h + 130,
  });
  // Read pixels from the real edge-on draw before the drawing buffer is cleared.
  await p.evaluate(() => {
    const proto = WebGL2RenderingContext.prototype;
    const draw = proto.drawElements;
    proto.drawElements = function (...args) {
      draw.apply(this, args);
      const w = this.drawingBufferWidth,
        h = this.drawingBufferHeight;
      const row = new Uint8Array(w * 4);
      this.readPixels(
        0,
        Math.floor(h / 2),
        w,
        1,
        this.RGBA,
        this.UNSIGNED_BYTE,
        row,
      );
      window.edgePixels =
        row.filter((v, i) => i % 4 === 3 && v > 128).length / w;
    };
    window.restoreDraw = () => {
      proto.drawElements = draw;
    };
  });
  await move(0.2 + (Math.PI / 2 + 0.18) / 4, 0.5);
  await settle();
  const thickness = await p.evaluate(() => {
    window.restoreDraw();
    return window.edgePixels;
  });
  check("PHYSICAL-GEOMETRY", thickness > 0.012 && thickness < 0.095, thickness);
  await p.mouse.up();
  await settle();
  await reset.click();
  await settle();
  if ((await face()) === "back") {
    await flip.click();
    await settle();
  }
  await move(0.5);
  await p.mouse.down();
  await move(0.63);
  await card.dispatchEvent("pointercancel", { pointerId: 1, isPrimary: true });
  await p.mouse.up();
  await settle();
  check(
    "POINTER-CANCEL",
    (await card.getAttribute("data-dragging")) === "false" &&
      Math.abs(await yaw()) < 0.01,
  );
  await move(0.5);
  await p.mouse.down();
  await move(0.58);
  await p.mouse.up();
  await settle();
  check("DRAG-NO-ACCIDENTAL-FLIP", (await face()) === "front");
  await wait(500);
  await card.dblclick();
  await settle();
  check(
    "DOUBLE-CLICK-FLIP",
    (await face()) === "back" && Math.abs((await yaw()) - Math.PI) < 0.01,
  );
  await shot("back-desktop");
  const content = await dialog.innerText();
  check(
    "REVERSE-CONTENT",
    [
      "Artificial Intelligence",
      "Full Stack Development",
      "Automation & Systems",
      "Hardware & Engineering",
    ].every((t) => content.includes(t)),
    content,
  );
  check(
    "APPROVED-CONTENT",
    [
      "RAG",
      "React",
      "Odoo exposure",
      "Digital twin concepts",
      "Arduino design",
    ].every((t) => content.includes(t)) && !/\d+%/.test(content),
  );
  check(
    "NO-PUBLIC-PLACEHOLDERS",
    !/TBD|pending|Editable Card|approvalStatus|phase \d/i.test(content),
  );
  await flip.click();
  await settle();
  check("SEMANTIC-FLIP", (await face()) === "front");
  await flip.press("Space");
  await settle();
  const space = await face();
  await flip.press("Enter");
  await settle();
  check("KEYBOARD-FLIP", space === "back" && (await face()) === "front");
  await flip.evaluate((e) => {
    for (let i = 0; i < 7; i++) e.click();
  });
  await settle();
  check(
    "RAPID-INPUT",
    (await face()) === "back" && Math.abs((await yaw()) - Math.PI) < 0.01,
  );
  await move(0.2);
  await settle();
  const tilted = await yaw();
  await reset.click();
  await settle();
  check(
    "RESET-VIEW",
    tilted !== (await yaw()) &&
      (await face()) === "back" &&
      (await yaw()) === Math.PI,
  );
  await dialog.getByRole("button", { name: "Get in touch" }).click();
  await wait(300);
  const contact = await p.evaluate(
    () =>
      document.activeElement.closest('[role="dialog"]') !== null &&
      document.querySelector("#app-shell").inert &&
      document.documentElement.classList.contains("lenis-stopped"),
  );
  await shot("contact-handoff");
  await p.keyboard.press("Escape");
  await wait(180);
  check(
    "CONTACT-HANDOFF",
    contact &&
      (await pill.evaluate((e) => document.activeElement === e)) &&
      (await dialog.count()) === 0,
  );
  await pill.click();
  await webgl();
  await p.keyboard.press("Escape");
  await wait(180);
  check("ESCAPE-CLOSE", (await dialog.count()) === 0);
  check(
    "FOCUS-RESTORATION",
    await pill.evaluate((e) => document.activeElement === e),
  );
  await finish();
}
async function mobile() {
  const {
    p,
    pill,
    flip,
    close,
    card,
    face,
    yaw,
    wait,
    settle,
    webgl,
    shot,
    finish,
  } = await open(390, 844, "mobile", { hasTouch: true, isMobile: true });
  await pill.tap();
  await webgl();
  await wait(350);
  await shot("mobile-front");
  const { x, y, width, height } = await card.boundingBox();
  const session = await p.context().newCDPSession(p);
  const touch = (type, f) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: f ? [{ x: x + width * f, y: y + height * 0.45 }] : [],
    });
  await touch("touchStart", 0.18);
  for (let i = 1; i <= 14; i++) await touch("touchMove", 0.18 + 0.045 * i);
  await settle();
  const rotation = await yaw();
  await touch("touchEnd");
  await settle();
  check(
    "TOUCH-INTERACTION",
    rotation > 2 &&
      (await face()) === "back" &&
      (await card.getAttribute("data-dragging")) === "false",
    rotation,
  );
  await shot("mobile-back");
  await flip.tap();
  await settle();
  await close.tap();
  await wait(300);
  await finish();
}

async function lifecycle() {
  const {
    p,
    pill,
    flip,
    close,
    wait,
    settle,
    webgl,
    shot,
    finish,
  } = await open(1280, 800, "flip");
  await pill.click();
  await webgl();
  await wait(350);
  await flip.click();
  await p.waitForFunction(
    () => Number(document.querySelector("[data-face]").dataset.yaw) > 1,
  );
  await shot("flip-midpoint");
  await settle();
  await wait(400);
  await flip.click();
  await settle();
  await close.click();
  await wait(250);
  await finish();
}

async function resilience() {
  const {
    p,
    pill,
    flip,
    card,
    face,
    wait,
    settle,
    webgl,
    shot,
    finish,
    close,
  } = await open(1024, 600);
  await pill.click();
  await webgl();
  await flip.click();
  await settle();
  await card
    .locator("canvas[data-engine]")
    .evaluate((c) =>
      c.getContext("webgl2").getExtension("WEBGL_lose_context").loseContext(),
    );
  await p.waitForSelector("[data-renderer=css]");
  check(
    "CONTEXT-LOSS",
    (await face()) === "back" &&
      (await p.getByText("Get in touch", { exact: true }).last().isVisible()) &&
      (await card.locator("canvas[data-engine]").count()) === 0,
  );
  await close.click();
  let clean = true;
  for (let i = 0; i < 4; i++) {
    await pill.click();
    await webgl();
    if (i % 2) await close.click();
    else await p.mouse.click(12, 200);
    await wait(130);
    clean &&= await p.evaluate(
      () =>
        !document.querySelector("[data-face],canvas[data-engine]") &&
        !document.querySelector("#app-shell").inert &&
        !document.documentElement.classList.contains("lenis-stopped"),
    );
  }
  check("REPEATED-OPEN-CLOSE", clean);
  await pill.click();
  await webgl();
  await p.mouse.move(512, 270);
  await p.mouse.down();
  await p.mouse.move(597, 285);
  const active = await card.getAttribute("data-dragging");
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.waitForSelector("[data-renderer=css]");
  await p.mouse.up();
  check(
    "MOTION-CHANGE",
    active === "true" &&
      (await card.getAttribute("data-dragging")) === "false" &&
      (await card.getAttribute("data-yaw")) === "0",
  );
  await flip.click();
  await wait(100);
  await shot("reduced-motion");
  check(
    "REDUCED-MOTION",
    (await face()) === "back" &&
      (await card.getAttribute("data-settled")) === "true" &&
      (await card.locator("canvas[data-engine]").count()) === 0,
  );
  await close.click();
  await p.evaluate(() => history.pushState({}, "", "/home#home"));
  await pill.click();
  await p.goBack();
  await wait(350);
  const backClean = (await card.count()) === 0;
  if (!backClean) await close.click();
  await pill.click();
  await p.evaluate(() => history.pushState({}, "", "/ai-ml"));
  await wait(350);
  check(
    "ROUTE-CLEANUP",
    backClean &&
      (await card.count()) === 0 &&
      (await p.evaluate(
        () =>
          !document.querySelector("#app-shell").inert &&
          !document.documentElement.classList.contains("lenis-stopped"),
      )),
  );
  await finish();
}

async function responsive() {
  const sizes = [
    [1920, 1080],
    [1440, 900],
    [1280, 800],
    [1024, 600],
    [768, 1024],
    [430, 932],
    [390, 844],
    [375, 812],
    [320, 640],
    [844, 390],
  ];
  const fits = [];
  for (const theme of ["light", "dark"]) {
    const { p, pill, flip, close, card, face, wait, settle, shot, finish } =
      await open(1440, 900, null, { colorScheme: theme });
    if (theme === "dark") {
      await p.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          return type === "webgl2" ? null : original.call(this, type, ...args);
        };
      });
      await p.reload({ waitUntil: "networkidle" });
    }
    await pill.click();
    await wait(650);
    if (theme === "light") await p.waitForSelector("[data-renderer=webgl]");
    else {
      await shot("css-fallback");
      await flip.click();
      await settle();
      check(
        "WEBGL-FALLBACK",
        (await card.getAttribute("data-renderer")) === "css" &&
          (await face()) === "back" &&
          (await card.locator("canvas").count()) === 2,
      );
      await flip.click();
      await settle();
    }
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      await wait(150);
      for (const side of ["front", "back"]) {
        if ((await face()) !== side) {
          await flip.click();
          await settle();
        }
        const fit = await p.evaluate(() => {
          const controls = [
            ...document.querySelectorAll("[role=dialog] button,[data-face]"),
          ];
          return (
            document.documentElement.scrollWidth <= innerWidth &&
            controls.every((el) => {
              const r = el.getBoundingClientRect();
              return (
                r.left >= 0 &&
                r.top >= 0 &&
                r.right <= innerWidth &&
                r.bottom <= innerHeight &&
                el.offsetHeight >= 44 &&
                el.contains(
                  document.elementFromPoint(
                    r.x + r.width / 2,
                    r.y + r.height / 2,
                  ),
                )
              );
            })
          );
        });
        fits.push({ width, height, side, theme, fit });
        if (
          theme === "light" &&
          side === "back" &&
          (width === 320 || width === 844)
        )
          await shot(width === 320 ? "mobile-320px" : "landscape");
      }
    }
    await close.click();
    check(
      "THEME-PERSISTENCE",
      (await p.evaluate(() => document.documentElement.dataset.mode)) === theme,
      theme,
    );
    await finish();
  }
  check(
    "RESPONSIVE-OVERFLOW",
    fits.length === 40 && fits.every((x) => x.fit),
    fits.filter((x) => !x.fit),
  );
  check(
    "SHORT-LANDSCAPE",
    fits.filter((x) => x.width === 844 && x.fit).length === 4,
  );
}

async function carryForward() {
  const { p, pill, card, close, webgl, finish } = await open(390, 844, null);
  await p.evaluate(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    window.blockCardWebGL = true;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (window.blockCardWebGL && type === "webgl2") return null;
      if (window.blockCardPrint && type === "2d" && this.width === 800 && this.height === 1120) return null;
      return original.call(this, type, ...args);
    };
  });
  await pill.click();
  const details = p.getByRole("button", { name: "Read card details" });
  await details.press("Enter");
  const readable = p.getByRole("dialog").getByRole("region", { name: "Jash" });
  check("READABLE-DETAILS-CARRY-FORWARD", await readable.getByText("Hardware & Engineering").isVisible());
  await p.getByRole("button", { name: "Return to card" }).click();
  check("CSS-RECOVERY-START", (await card.getAttribute("data-renderer")) === "css");
  await close.click();
  await p.evaluate(() => { window.blockCardWebGL = false; });
  await pill.click();
  await webgl();
  check("WEBGL-RECOVERY-ON-REOPEN", (await card.getAttribute("data-renderer")) === "webgl");
  await close.click();
  await p.evaluate(() => { window.blockCardPrint = true; });
  await pill.click();
  await readable.waitFor();
  const cf1 = await readable.getByText("Artificial Intelligence").isVisible();
  const cf2 = await p.getByRole("dialog").getByRole("button", { name: "Get in touch" }).isVisible();
  const cf3 = (await card.locator("canvas[data-engine]").count()) === 0;
  check("CANVAS2D-FAILURE-CARRY-FORWARD", cf1 && cf2 && cf3, JSON.stringify({ cf1, cf2, cf3 }));
  await close.click();
  await finish();
}

try {
  await desktop();
  await mobile();
  await lifecycle();
  await resilience();
  await responsive();
  await carryForward();
} finally {
  await browser.close();
  console.log(JSON.stringify({ results, errors }, null, 2));
  const expected = JSON.parse(
    fs.readFileSync(new URL("./card-required.json", import.meta.url), "utf8"),
  );
  const missing = expected.filter((id) => !results.some((r) => r.id === id));
  if (missing.length) console.error("Unexecuted required checks", missing);
  if (missing.length || results.some((r) => !r.ok) || errors.length)
    process.exitCode = 1;
}
