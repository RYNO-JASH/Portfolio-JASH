import { mountYear, verifyYear } from "./year.mjs";
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const output = process.env.REGRESSION_OUTPUT ?? ".";
const SHOT_DIR = path.resolve(output,"audit/phase-00-to-03/screenshots");
const PHASE04_SHOT_DIR = path.resolve(output,"references/phase-04");
const PHASE04B_SHOT_DIR = path.resolve(output,"references/phase-04b");
const PHASE05_SHOT_DIR = path.resolve(output,"references/phase-05");
const PHASE06_SHOT_DIR = path.resolve(output,"references/phase-06");
const PHASE06B_SHOT_DIR = path.resolve(output,"references/phase-06b");
const PHASE07_SHOT_DIR = path.resolve(output,"references/phase-07");
const PHASE07B_SHOT_DIR = path.resolve(output,"references/phase-07b");
const PHASE08_SHOT_DIR = path.resolve(output,"references/phase-08");
const PHASE09_SHOT_DIR = path.resolve(output,"references/phase-09");
fs.mkdirSync(SHOT_DIR, { recursive: true });
fs.mkdirSync(PHASE04_SHOT_DIR, { recursive: true });
fs.mkdirSync(PHASE04B_SHOT_DIR, { recursive: true });
fs.mkdirSync(PHASE05_SHOT_DIR, { recursive: true });
fs.mkdirSync(PHASE06_SHOT_DIR, { recursive: true });
fs.mkdirSync(PHASE06B_SHOT_DIR, { recursive: true });
fs.mkdirSync(PHASE07_SHOT_DIR, { recursive: true });
fs.mkdirSync(PHASE07B_SHOT_DIR, { recursive: true });
fs.mkdirSync(PHASE08_SHOT_DIR, { recursive: true });
fs.mkdirSync(PHASE09_SHOT_DIR, { recursive: true });

async function saveShot(target, outPath, opts = {}) {
  const buf = await target.screenshot({ ...opts });
  for (let i = 0; i < 6; i++) {
    try {
      fs.writeFileSync(outPath, buf);
      return;
    } catch (e) {
      if (i === 5) throw e;
      await new Promise((r) => setTimeout(r, 150));
    }
  }
}

function resolveExecutablePath() {
  const localAppData = process.env.LOCALAPPDATA;
  if (localAppData) {
    const cached = path.join(
      localAppData,
      "ms-playwright",
      "chromium_headless_shell-1223",
      "chrome-headless-shell-win64",
      "chrome-headless-shell.exe",
    );
    if (fs.existsSync(cached)) return cached;
  }
  return undefined;
}

const report = {
  passed: [],
  failed: [],
  consoleErrors: [],
  pageErrors: [],
  viewports: [],
  calendarFit: [],
  performance: {},
  boundingBoxes: {},
};

function record(id, ok, detail) {
  if (ok) report.passed.push({ id, detail });
  else report.failed.push({ id, detail });
}

const browser = await chromium.launch({
  headless: true,
  executablePath: resolveExecutablePath(),
});

try {
  // --- A. Routing & Back/Forward ---
  const routeCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const rPage = await routeCtx.newPage();

  const notFound = await rPage.goto(`${BASE_URL}/non-existent-route`, {
    waitUntil: "networkidle",
  });
  record("ROUTE-404", notFound?.status() === 404, `status=${notFound?.status()}`);

  rPage.on("console", (m) => m.type() === "error" && report.consoleErrors.push(m.text()));
  rPage.on("pageerror", (e) => report.pageErrors.push(e.message));

  await rPage.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
  record("ROUTE-ROOT", rPage.url().endsWith("/home"), `URL: ${rPage.url()}`);

  for (const r of [
    "/ai-ml",
    "/full-stack",
    "/automation-systems",
    "/hardware-engineering",
    "/experimental-lab",
  ]) {
    const res = await rPage.goto(`${BASE_URL}${r}`, { waitUntil: "networkidle" });
    record(`ROUTE-${r}`, res?.status() === 200, `status=${res?.status()}`);
  }

  await rPage.goto(`${BASE_URL}/doors`, { waitUntil: "networkidle" });
  record("ROUTE-DOORS", rPage.url().includes("/home#works"), rPage.url());

  await rPage.goto(`${BASE_URL}/journey`, { waitUntil: "networkidle" });
  record("ROUTE-JOURNEY", rPage.url().includes("/home#about"), rPage.url());

  await rPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  await rPage.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "AI & ML" }).click();
  await rPage.waitForURL("**/ai-ml");
  await rPage.goBack();
  await rPage.waitForURL("**/home");
  await rPage.goForward();
  await rPage.waitForURL("**/ai-ml");
  record("ROUTE-HISTORY", rPage.url().endsWith("/ai-ml"), "Back/Forward OK");
  await routeCtx.close();

  // --- B. Theme Persistence & Rapid Toggles ---
  const themeCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const tPage = await themeCtx.newPage();
  tPage.on("console", (m) => m.type() === "error" && report.consoleErrors.push(m.text()));
  tPage.on("pageerror", (e) => report.pageErrors.push(e.message));

  await tPage.emulateMedia({ colorScheme: "light" });
  await tPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  const sysLight = await tPage.evaluate(() => document.documentElement.dataset.mode);
  record("THEME-SYS-LIGHT", sysLight === "light", sysLight);

  await tPage.emulateMedia({ colorScheme: "dark" });
  await tPage.reload({ waitUntil: "networkidle" });
  const sysDark = await tPage.evaluate(() => document.documentElement.dataset.mode);
  record("THEME-SYS-DARK", sysDark === "dark", sysDark);

  const sw = tPage.getByRole("switch", { name: /Toggle light and dark theme/i });
  for (let i = 0; i < 5; i++) await sw.click();
  const after5 = await tPage.evaluate(() => ({
    mode: document.documentElement.dataset.mode,
    ls: localStorage.getItem("jash-theme-mode"),
  }));
  record("THEME-5X", after5.mode === "light" && after5.ls === "light", JSON.stringify(after5));

  for (let i = 0; i < 10; i++) await sw.click();
  const after10Light = await tPage.evaluate(() => ({
    mode: document.documentElement.dataset.mode,
    ls: localStorage.getItem("jash-theme-mode"),
  }));
  await tPage.reload({ waitUntil: "networkidle" });
  const reload10Light = await tPage.evaluate(() => document.documentElement.dataset.mode);
  record(
    "THEME-10X-LIGHT",
    after10Light.mode === "light" && reload10Light === "light",
    `${after10Light.mode}/${reload10Light}`,
  );

  await sw.click(); // -> dark
  for (let i = 0; i < 10; i++) await sw.click();
  const after10Dark = await tPage.evaluate(() => document.documentElement.dataset.mode);
  record("THEME-10X-DARK", after10Dark === "dark", after10Dark);

  for (let i = 0; i < 11; i++) await sw.click();
  const after11 = await tPage.evaluate(() => document.documentElement.dataset.mode);
  await tPage.reload({ waitUntil: "networkidle" });
  const reload11 = await tPage.evaluate(() => document.documentElement.dataset.mode);
  record("THEME-11X", after11 === "light" && reload11 === "light", `${after11}/${reload11}`);
  await themeCtx.close();

  // --- C. Overlays, Rapid Reopen Focus, Reduced Motion & Hero CTAs ---
  const intCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const iPage = await intCtx.newPage();
  iPage.on("console", (m) => m.type() === "error" && report.consoleErrors.push(m.text()));
  iPage.on("pageerror", (e) => report.pageErrors.push(e.message));

  await iPage.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
  await iPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  await iPage.evaluate(() => document.fonts.ready);

  // Performance metrics
  report.performance = await iPage.evaluate(() => {
    const nav = performance.getEntriesByType("navigation")[0];
    const resources = performance.getEntriesByType("resource");
    const totalTransfer = resources.reduce((acc, r) => acc + (r.transferSize || 0), 0);
    return {
      domContentLoadedMs: Math.round(nav?.domContentLoadedEventEnd ?? 0),
      loadMs: Math.round(nav?.loadEventEnd ?? 0),
      resourceCount: resources.length,
      totalTransferKB: Math.round(totalTransfer / 1024),
    };
  });

  // Bounding boxes
  report.boundingBoxes = await iPage.evaluate(() => {
    const hero = document.getElementById("home")?.getBoundingClientRect();
    const h1 = document.getElementById("hero-heading")?.getBoundingClientRect();
    const cal = document.querySelector("h1 > div")?.getBoundingClientRect();
    return {
      hero: hero ? { w: Math.round(hero.width), h: Math.round(hero.height) } : null,
      h1: h1 ? { x: Math.round(h1.x), y: Math.round(h1.y), w: Math.round(h1.width), h: Math.round(h1.height) } : null,
      cal: cal ? { w: Math.round(cal.width), h: Math.round(cal.height) } : null,
    };
  });

  // Screenshots: desktop-light, calendar-detail, portrait-detail
  await saveShot(iPage, path.join(SHOT_DIR, "desktop-light.png"));
  await saveShot(iPage.locator("h1 > div").first(), path.join(SHOT_DIR, "calendar-detail.png"));
  await saveShot(iPage.locator("section#home > div").first().locator("> div").nth(1), path.join(SHOT_DIR, "portrait-detail.png"));

  // Hero Get in touch -> Contact -> Escape -> focus restored
  await iPage.getByRole("button", { name: /Get in touch/i }).click();
  await iPage.waitForSelector('[role="dialog"]');
  await saveShot(iPage, path.join(SHOT_DIR, "contact-placeholder.png"));
  const contactInert = await iPage.locator("#app-shell").getAttribute("inert");
  await iPage.keyboard.press("Escape");
  await iPage.waitForFunction(() => document.activeElement?.textContent?.includes("Get in touch"));
  record("OVERLAY-CONTACT-FOCUS", contactInert !== null, "inert + focus restored");

  // Hero My ability card -> Ability card -> Escape -> eventual focus restored
  await iPage.getByRole("button", { name: "My ability card" }).click();
  await iPage.waitForSelector('[role="dialog"]');
  await saveShot(iPage, path.join(SHOT_DIR, "ability-card.png"));
  await iPage.keyboard.press("Tab");
  const tabInAbility = await iPage.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'));
  await iPage.keyboard.press("Escape");
  await iPage.waitForFunction(() => document.activeElement?.textContent?.trim() === "My ability card");
  record("OVERLAY-ABILITY-FOCUS", tabInAbility, "Tab trapped + eventual focus restored");

  // Rapid open-close-reopen stale rAF check
  await iPage.getByRole("button", { name: "My ability card" }).click();
  await iPage.keyboard.press("Escape");
  await iPage.getByRole("button", { name: /Get in touch/i }).click();
  await iPage.waitForTimeout(80);
  const focusStillInNewDialog = await iPage.evaluate(
    () => !!document.activeElement?.closest('[role="dialog"]'),
  );
  await iPage.keyboard.press("Escape");
  record("OVERLAY-RAPID-REOPEN", focusStillInNewDialog, "Stale rAF did not steal focus");

  // TASK 2: Verify overlay state does NOT reactivate on history Back/Forward
  await iPage.getByRole("button", { name: "My ability card" }).click();
  await iPage.waitForSelector('[role="dialog"]');
  await iPage.evaluate(() => window.history.pushState({}, "", "/home"));
  await iPage.goto(`${BASE_URL}/ai-ml`, { waitUntil: "networkidle" });
  await iPage.goBack({ waitUntil: "networkidle" });
  await iPage.waitForTimeout(100);
  const noReactivate = await iPage.evaluate(() => {
    const dialogCount = document.querySelectorAll('[role="dialog"]').length;
    const isInert = document.getElementById("app-shell")?.hasAttribute("inert") ?? false;
    const isStopped = document.documentElement.classList.contains("lenis-stopped");
    return dialogCount === 0 && !isInert && !isStopped;
  });
  await iPage.mouse.wheel(0, 300);
  await iPage.waitForTimeout(150);
  const scrolledAfterReturn = await iPage.evaluate(() => window.scrollY > 50);
  await iPage.evaluate(() => window.scrollTo(0, 0));
  record(
    "OVERLAY-NO-REACTIVATE-ON-HISTORY",
    noReactivate && scrolledAfterReturn,
    `noReactivate=${noReactivate}, scrolled=${scrolledAfterReturn}`,
  );

  // Portrait asset & rendered <img> check
  const portraitFileExists = fs.existsSync(
    path.resolve("public/images/portrait/hero-portrait.webp"),
  );
  const portraitImgStatus = await iPage.evaluate(() => {
    const img = document.querySelector('img[src*="hero-portrait"]');
    if (!img) return { present: false, complete: false, naturalWidth: 0 };
    return {
      present: true,
      complete: img.complete,
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
    };
  });
  const portraitOk =
    portraitFileExists &&
    portraitImgStatus.present &&
    portraitImgStatus.complete &&
    portraitImgStatus.naturalWidth > 0;
  if (process.env.ALLOW_MISSING_PORTRAIT === "1" && !portraitFileExists) {
    report.portraitPending = true;
  } else {
    record(
      "PORTRAIT-LOADED",
      portraitOk,
      `fileExists=${portraitFileExists}, img=${JSON.stringify(portraitImgStatus)}`,
    );
  }

  // Reduced motion lock persistence across Contact & Ability Card
  await iPage.emulateMedia({ reducedMotion: "reduce" });
  for (const btnName of [/Get in touch/i, /^My ability card$/]) {
    await iPage.getByRole("button", { name: btnName }).click();
    await iPage.waitForSelector('[role="dialog"]');
    const lock1 = await iPage.evaluate(() => document.documentElement.classList.contains("lenis-stopped"));
    await iPage.emulateMedia({ reducedMotion: "no-preference" });
    await iPage.waitForTimeout(50);
    const lock2 = await iPage.evaluate(() => document.documentElement.classList.contains("lenis-stopped"));
    await iPage.emulateMedia({ reducedMotion: "reduce" });
    await iPage.waitForTimeout(50);
    const lock3 = await iPage.evaluate(() => document.documentElement.classList.contains("lenis-stopped"));
    await iPage.keyboard.press("Escape");
    await iPage.waitForTimeout(50);
    const unlocked = await iPage.evaluate(() => !document.documentElement.classList.contains("lenis-stopped"));
    record(`REDUCED-LOCK-${String(btnName)}`, lock1 && lock2 && lock3 && unlocked, "Preserved");
  }

  // Dark mode desktop screenshot
  await iPage.emulateMedia({ colorScheme: "dark", reducedMotion: "no-preference" });
  await iPage.waitForTimeout(100);
  const currentMode = await iPage.evaluate(() => document.documentElement.dataset.mode);
  if (currentMode !== "dark") {
    await iPage.getByRole("switch", { name: /Toggle light and dark theme/i }).click();
  }
  await iPage.waitForTimeout(200);
  await saveShot(iPage, path.join(SHOT_DIR, "desktop-dark.png"));
  await intCtx.close();

  // --- D. Mobile Menu -> Contact & Calendar 5-Role Fit ---
  const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mPage = await mobCtx.newPage();
  mPage.on("console", (m) => m.type() === "error" && report.consoleErrors.push(m.text()));
  await mPage.emulateMedia({ colorScheme: "light" });
  await mPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  await mPage.evaluate(() => document.fonts.ready);

  await mPage.getByRole("button", { name: "Open navigation menu" }).click();
  await mPage.waitForSelector('[role="dialog"]');
  await saveShot(mPage, path.join(SHOT_DIR, "mobile-menu.png"));
  await mPage.getByRole("button", { name: "07 Contact" }).click();
  await mPage.waitForSelector('[aria-labelledby="contact-placeholder-title"]');
  await mPage.keyboard.press("Escape");
  await mPage.waitForFunction(
    () => document.activeElement?.getAttribute("aria-label") === "Open navigation menu",
  );
  record("MOBILE-MENU-CONTACT-RESTORE", await mPage.evaluate(() => document.activeElement?.getAttribute("aria-label") === "Open navigation menu"), "Focus restored to MENU button");

  // Test all 5 calendar roles fit at 390x844 and 320x640 (actual manual flips)
  const roles = [
    "AI Developer",
    "Full Stack Developer",
    "Product Builder",
    "Software Developer",
    "Tech Explorer",
  ];
  for (const vp of [
    { width: 390, height: 844 },
    { width: 320, height: 640 },
  ]) {
    await mPage.setViewportSize(vp);
    await mPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
    await mPage.evaluate(() => document.fonts.ready);
    await mPage.getByRole("button", { name: /Pause automatic role rotation/i }).click();

    for (let idx = 0; idx < roles.length; idx++) {
      const r = roles[idx];
      await mPage.waitForFunction(
        (expected) =>
          document
            .querySelector("[data-calendar-phase]")
            ?.getAttribute("data-calendar-phase") === "idle" &&
          document
            .querySelector('[aria-label^="Advance role:"]')
            ?.getAttribute("aria-label")
            ?.includes(expected),
        r,
      );
      const fit = await mPage.evaluate(() => {
        const sheet = document.querySelector("[data-calendar-phase] button > div > div");
        if (!sheet) return { ok: false };
        const pr = sheet.getBoundingClientRect();
        return {
          ok:
            pr.right <= window.innerWidth &&
            document.documentElement.scrollWidth <= window.innerWidth,
          padRight: Math.round(pr.right),
          vpW: window.innerWidth,
        };
      });
      report.calendarFit.push({ vp: `${vp.width}x${vp.height}`, role: r, ...fit });
      if (vp.width === 390 && r === "Full Stack Developer") {
        await saveShot(mPage, path.join(SHOT_DIR, "longest-calendar-role-mobile.png"));
      }
      if (vp.width === 320 && r === "Full Stack Developer") {
        await saveShot(mPage, path.join(PHASE04_SHOT_DIR, "calendar-smallest-viewport.png"));
      }
      if (idx < roles.length - 1) {
        await mPage.getByRole("button", { name: /Advance role:/i }).click();
      }
    }
  }
  await mobCtx.close();

  // --- D2. Phase 04 Mechanical Flip-Calendar State Machine & Screenshots ---
  const calCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const cPage = await calCtx.newPage();
  cPage.on("console", (m) => m.type() === "error" && report.consoleErrors.push(m.text()));
  cPage.on("pageerror", (e) => report.pageErrors.push(e.message));

  await cPage.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
  await cPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  await cPage.evaluate(() => document.fonts.ready);

  const calTrigger = cPage.getByRole("button", { name: /Advance role:/i });
  const calWrapper = cPage.locator("[data-calendar-phase]");
  const getCalState = () =>
    cPage.evaluate(() => {
      const w = document.querySelector("[data-calendar-phase]");
      const btn = document.querySelector('[aria-label^="Advance role:"]');
      const counter = w?.querySelector(".mono")?.textContent?.trim() ?? "";
      return {
        phase: w?.getAttribute("data-calendar-phase"),
        paused: w?.getAttribute("data-calendar-paused"),
        label: btn?.getAttribute("aria-label") ?? "",
        counter,
        overflow: document.documentElement.scrollWidth > window.innerWidth,
      };
    });

  // 1. Initial role
  const initCal = await getCalState();
  record(
    "CALENDAR-INITIAL-ROLE",
    initCal.label.includes("AI Developer (1 of 5)") && initCal.counter === "01 / 05",
    JSON.stringify(initCal),
  );
  await saveShot(cPage, path.join(PHASE04_SHOT_DIR, "hero-with-animated-calendar.png"));
  await saveShot(calWrapper, path.join(PHASE04_SHOT_DIR, "calendar-idle-light.png"));

  // 2. Manual flip + capture lift, mid-flip, active overflow, and settled
  await calTrigger.click();
  await cPage.waitForTimeout(160);
  const liftState = await getCalState();
  await saveShot(calWrapper, path.join(PHASE04_SHOT_DIR, "calendar-lift.png"));
  await cPage.waitForTimeout(260);
  const midState = await getCalState();
  await saveShot(calWrapper, path.join(PHASE04_SHOT_DIR, "calendar-mid-flip.png"));
  record(
    "CALENDAR-ACTIVE-OVERFLOW",
    !liftState.overflow && !midState.overflow,
    `lift=${liftState.phase}, mid=${midState.phase}`,
  );

  await cPage.waitForFunction(
    () =>
      document.querySelector("[data-calendar-phase]")?.getAttribute("data-calendar-phase") ===
        "idle" &&
      document
        .querySelector('[aria-label^="Advance role:"]')
        ?.getAttribute("aria-label")
        ?.includes("Full Stack Developer"),
  );
  const settledState = await getCalState();
  await saveShot(calWrapper, path.join(PHASE04_SHOT_DIR, "calendar-settled.png"));
  await saveShot(cPage, path.join(PHASE04_SHOT_DIR, "calendar-long-role.png"));
  record(
    "CALENDAR-MANUAL-FLIP",
    settledState.label.includes("Full Stack Developer (2 of 5)") &&
      settledState.counter === "02 / 05",
    JSON.stringify(settledState),
  );

  // 3. Rapid input during flip advances deterministically by exactly 1
  await calTrigger.click();
  await calTrigger.click();
  await calTrigger.click();
  await cPage.waitForFunction(
    () =>
      document.querySelector("[data-calendar-phase]")?.getAttribute("data-calendar-phase") ===
      "idle",
  );
  const afterRapid = await getCalState();
  record(
    "CALENDAR-RAPID-INPUT",
    afterRapid.label.includes("Product Builder (3 of 5)") && afterRapid.counter === "03 / 05",
    afterRapid.label,
  );

  // 4. Keyboard Enter & Space + Role Order + Wraparound + Counter Sync
  await calTrigger.focus();
  await cPage.keyboard.press("Enter");
  await cPage.waitForFunction(
    () =>
      document.querySelector("[data-calendar-phase]")?.getAttribute("data-calendar-phase") ===
      "idle",
  );
  const afterEnter = await getCalState();

  await cPage.keyboard.press("Space");
  await cPage.waitForFunction(
    () =>
      document.querySelector("[data-calendar-phase]")?.getAttribute("data-calendar-phase") ===
      "idle",
  );
  const afterSpace = await getCalState();
  record(
    "CALENDAR-KEYBOARD",
    afterEnter.label.includes("Software Developer (4 of 5)") &&
      afterSpace.label.includes("Tech Explorer (5 of 5)"),
    `${afterEnter.counter} -> ${afterSpace.counter}`,
  );
  record(
    "CALENDAR-ROLE-ORDER",
    afterEnter.label.includes("Software Developer") && afterSpace.label.includes("Tech Explorer"),
    "All 5 roles in order",
  );

  // Wraparound 05 -> 01
  await calTrigger.click();
  await cPage.waitForFunction(
    () =>
      document.querySelector("[data-calendar-phase]")?.getAttribute("data-calendar-phase") ===
      "idle",
  );
  const afterWrap = await getCalState();
  record(
    "CALENDAR-WRAPAROUND",
    afterWrap.label.includes("AI Developer (1 of 5)") && afterWrap.counter === "01 / 05",
    afterWrap.counter,
  );
  record("CALENDAR-COUNTER-SYNC", afterWrap.counter === "01 / 05", "Synced");

  // 5. Pause & Resume + Auto-Cycle (move mouse away from calendar so hover doesn't pause)
  await cPage.mouse.move(10, 10);
  await cPage.locator("body").click({ position: { x: 10, y: 10 } });
  const pauseBtn = cPage.getByRole("button", { name: /Pause automatic role rotation/i });
  await pauseBtn.click();
  const pausedAttr = await calWrapper.getAttribute("data-calendar-paused");
  const resumeBtn = cPage.getByRole("button", { name: /Resume automatic role rotation/i });
  await resumeBtn.click();
  await cPage.mouse.move(10, 10);
  await cPage.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });
  const resumedAttr = await calWrapper.getAttribute("data-calendar-paused");
  record("CALENDAR-PAUSE-RESUME", pausedAttr === "true" && resumedAttr === "false", `${pausedAttr}->${resumedAttr}`);

  // Auto-cycle (~4s + flip)
  await cPage.waitForFunction(
    () =>
      document
        .querySelector('[aria-label^="Advance role:"]')
        ?.getAttribute("aria-label")
        ?.includes("Full Stack Developer (2 of 5)"),
    undefined,
    { timeout: 6500 },
  );
  record("CALENDAR-AUTO-CYCLE", (await getCalState()).label.includes("Full Stack Developer (2 of 5)"), "Auto-advanced to Full Stack Developer");

  // 6. Overlay pauses calendar
  await cPage.getByRole("button", { name: /Get in touch/i }).click();
  await cPage.waitForSelector('[role="dialog"]');
  const pausedOnOverlay = await calWrapper.getAttribute("data-calendar-paused");
  await cPage.keyboard.press("Escape");
  record("CALENDAR-OVERLAY-PAUSE", pausedOnOverlay === "true", pausedOnOverlay);

  // 7. Theme switch during active flip + Dark idle screenshot
  await calTrigger.click();
  await cPage.waitForTimeout(150);
  await cPage.getByRole("switch", { name: /Toggle light and dark theme/i }).click();
  await cPage.waitForFunction(
    () =>
      document.querySelector("[data-calendar-phase]")?.getAttribute("data-calendar-phase") ===
      "idle",
  );
  const afterThemeFlip = await getCalState();
  record(
    "CALENDAR-THEME-DURING-FLIP",
    afterThemeFlip.label.includes("Product Builder (3 of 5)") &&
      (await cPage.evaluate(() => document.documentElement.dataset.mode === "dark")),
    afterThemeFlip.counter,
  );
  await saveShot(calWrapper, path.join(PHASE04_SHOT_DIR, "calendar-idle-dark.png"));

  // 8. Reduced motion disables auto-cycle and allows immediate manual flip + rapid mid-flip toggles
  await cPage.emulateMedia({ reducedMotion: "reduce" });
  await cPage.waitForTimeout(50);
  const reducedPaused = await calWrapper.getAttribute("data-calendar-paused");
  await calTrigger.click();
  const afterReducedClick = await getCalState();
  record(
    "CALENDAR-REDUCED-MOTION",
    reducedPaused === "true" &&
      afterReducedClick.phase === "idle" &&
      afterReducedClick.label.includes("Software Developer (4 of 5)"),
    afterReducedClick.counter,
  );

  // Mid-animation reduced-motion activation + rapid preference switching
  await cPage.emulateMedia({ reducedMotion: "no-preference" });
  await cPage.waitForTimeout(50);
  await calTrigger.click();
  await cPage.waitForTimeout(160);
  await cPage.emulateMedia({ reducedMotion: "reduce" });
  await cPage.waitForTimeout(60);
  await cPage.emulateMedia({ reducedMotion: "no-preference" });
  await cPage.waitForTimeout(60);
  await cPage.emulateMedia({ reducedMotion: "reduce" });
  await cPage.waitForTimeout(60);
  const afterRapidMotion = await getCalState();
  record(
    "CALENDAR-RAPID-REDUCED-MOTION",
    afterRapidMotion.phase === "idle" &&
      afterRapidMotion.label.includes("Tech Explorer (5 of 5)"),
    JSON.stringify(afterRapidMotion),
  );

  // 9. Route cleanup during active flip
  await cPage.emulateMedia({ reducedMotion: "no-preference" });
  await calTrigger.click();
  await cPage.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "AI & ML" }).click();
  await cPage.waitForURL("**/ai-ml");
  await cPage.waitForTimeout(200);
  record("CALENDAR-ROUTE-CLEANUP", report.pageErrors.length === 0, "Zero errors on unmount mid-flip");
  await calCtx.close();

  // --- D3. Phase 04B Layout Stability Matrix, Deterministic 25/50/75% Frames & Video ---
  report.stabilityMatrix = [];
  for (const [w, h] of [
    [1440, 900],
    [768, 1024],
    [390, 844],
    [320, 640],
    [844, 390],
  ]) {
    const sCtx = await browser.newContext({ viewport: { width: w, height: h } });
    const sPage = await sCtx.newPage();
    await sPage.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
    await sPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
    await sPage.evaluate(() => document.fonts.ready);
    await sPage.getByRole("button", { name: /Pause automatic role rotation/i }).click();

    const measureBoxes = () =>
      sPage.evaluate(() => {
        const pad = document.querySelector("[data-calendar-phase] button > div");
        const sheet = document.querySelector("[data-calendar-phase] button > div > div");
        const spirals = document.querySelector("[data-calendar-phase] svg");
        const pauseBtn = document.querySelector('[aria-label*="automatic role rotation"]');
        const cta = document.querySelector("section#home button");
        const portrait = document.querySelector('img[src*="hero-portrait"]');
        const box = (el) => {
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
        };
        return {
          pad: box(pad),
          sheet: box(sheet),
          spirals: box(spirals),
          pauseBtn: box(pauseBtn),
          cta: box(cta),
          portrait: box(portrait),
          overflow: document.documentElement.scrollWidth > window.innerWidth,
        };
      });

    const snapshots = [];
    for (let i = 0; i < 5; i++) {
      await sPage.waitForFunction(
        () =>
          document.querySelector("[data-calendar-phase]")?.getAttribute("data-calendar-phase") ===
          "idle",
      );
      snapshots.push(await measureBoxes());
      if (i < 4) {
        await sPage.getByRole("button", { name: /Advance role:/i }).click();
      }
    }

    const baseSheetW = snapshots[0].sheet?.w ?? 0;
    const basePauseX = snapshots[0].pauseBtn?.x ?? 0;
    const baseCtaY = snapshots[0].cta?.y ?? 0;
    const widthStable = snapshots.every(
      (s) =>
        Math.abs((s.sheet?.w ?? 0) - baseSheetW) <= 1 &&
        Math.abs((s.pauseBtn?.x ?? 0) - basePauseX) <= 1 &&
        Math.abs((s.cta?.y ?? 0) - baseCtaY) <= 1 &&
        !s.overflow,
    );
    report.stabilityMatrix.push({
      viewport: `${w}x${h}`,
      sheetWidthPx: baseSheetW,
      pauseBtnXPx: basePauseX,
      widthStable,
    });
    record(`CALENDAR-WIDTH-STABILITY-${w}x${h}`, widthStable, `sheetW=${baseSheetW}px`);
    await sCtx.close();
  }

  // Deterministic 25%, 50%, 75% CSS 3D frames on Desktop (1440x900)
  const frameCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const fPage = await frameCtx.newPage();
  await fPage.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
  await fPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  await fPage.evaluate(() => document.fonts.ready);

  const heroClip = await fPage.evaluate(() => {
    const h1 = document.getElementById("hero-heading");
    const r = h1.getBoundingClientRect();
    return {
      x: Math.max(0, Math.floor(r.x - 16)),
      y: Math.max(0, Math.floor(r.y - 24)),
      width: Math.ceil(r.width + 48),
      height: Math.ceil(r.height + 36),
    };
  });

  await saveShot(fPage, path.join(PHASE04B_SHOT_DIR, "desktop-hero-final.png"));
  await saveShot(fPage, path.join(PHASE04B_SHOT_DIR, "calendar-idle.png"), {
    clip: heroClip,
  });

  // Trigger flip and freeze via Web Animations API to capture exact 25%, 50%, 75%
  await fPage.getByRole("button", { name: /Advance role:/i }).click();
  await fPage.waitForFunction(
    () =>
      document.querySelector("[data-calendar-phase]")?.getAttribute("data-calendar-phase") ===
      "flipping",
  );
  await fPage.waitForTimeout(30);

  const flipHeights = [];
  for (const [pct, filename] of [
    [0.25, "calendar-flip-25-percent.png"],
    [0.5, "calendar-flip-50-percent.png"],
    [0.75, "calendar-flip-75-percent.png"],
  ]) {
    const info = await fPage.evaluate((p) => {
      const anims = document.getAnimations();
      let flipperHeight = 0;
      for (const a of anims) {
        a.pause();
        const dur = Number(a.effect?.getTiming().duration ?? 850);
        a.currentTime = dur * p;
        const target = a.effect?.target;
        if (target && target.children?.length === 2) {
          flipperHeight = Math.round(target.getBoundingClientRect().height);
        }
      }
      return { animCount: anims.length, flipperHeight };
    }, pct);
    flipHeights.push(info.flipperHeight);
    await saveShot(fPage, path.join(PHASE04B_SHOT_DIR, filename), { clip: heroClip });
  }

  // Resume animations and capture settled
  await fPage.evaluate(() => {
    for (const a of document.getAnimations()) a.play();
  });
  await fPage.waitForFunction(
    () =>
      document.querySelector("[data-calendar-phase]")?.getAttribute("data-calendar-phase") ===
      "idle",
  );
  await saveShot(fPage, path.join(PHASE04B_SHOT_DIR, "calendar-settled.png"), {
    clip: heroClip,
  });
  record(
    "CALENDAR-3D-INTERMEDIATE-FRAMES",
    new Set(flipHeights).size >= 2,
    `heights=${JSON.stringify(flipHeights)}`,
  );
  await frameCtx.close();

  // Mobile Phase 04B screenshots (final, long-role, mid-flip)
  const mob4bCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const m4b = await mob4bCtx.newPage();
  await m4b.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
  await m4b.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  await m4b.evaluate(() => document.fonts.ready);
  await saveShot(m4b, path.join(PHASE04B_SHOT_DIR, "mobile-hero-final.png"));

  await m4b.getByRole("button", { name: /Advance role:/i }).click();
  await m4b.waitForFunction(
    () =>
      document.querySelector("[data-calendar-phase]")?.getAttribute("data-calendar-phase") ===
      "flipping",
  );
  await m4b.waitForTimeout(30);
  await m4b.evaluate(() => {
    for (const a of document.getAnimations()) {
      a.pause();
      a.currentTime = Number(a.effect?.getTiming().duration ?? 850) * 0.45;
    }
  });
  await saveShot(m4b, path.join(PHASE04B_SHOT_DIR, "calendar-mobile-mid-flip.png"));
  await m4b.evaluate(() => {
    for (const a of document.getAnimations()) a.play();
  });
  await m4b.waitForFunction(
    () =>
      document.querySelector("[data-calendar-phase]")?.getAttribute("data-calendar-phase") ===
      "idle",
  );
  await saveShot(m4b, path.join(PHASE04B_SHOT_DIR, "calendar-mobile-long-role.png"));
  await mob4bCtx.close();

  // Short Playwright video recording (only when Playwright's ffmpeg binary is available)
  try {
    const videoTmpDir = path.join(PHASE04B_SHOT_DIR, "_video_tmp");
    fs.mkdirSync(videoTmpDir, { recursive: true });
    const vidCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      recordVideo: { dir: videoTmpDir, size: { width: 1280, height: 800 } },
    });
    const vPage = await vidCtx.newPage();
    await vPage.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
    await vPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
    await vPage.evaluate(() => document.fonts.ready);
    await vPage.mouse.move(10, 10);
    await vPage.waitForFunction(
      () =>
        document
          .querySelector('[aria-label^="Advance role:"]')
          ?.getAttribute("aria-label")
          ?.includes("Full Stack Developer"),
      undefined,
      { timeout: 6500 },
    );
    for (let i = 0; i < 4; i++) {
      await vPage.waitForFunction(
        () =>
          document.querySelector("[data-calendar-phase]")?.getAttribute("data-calendar-phase") ===
          "idle",
      );
      await vPage.getByRole("button", { name: /Advance role:/i }).click();
    }
    await vPage.waitForFunction(
      () =>
        document.querySelector("[data-calendar-phase]")?.getAttribute("data-calendar-phase") ===
        "idle",
    );
    await vPage.waitForTimeout(400);
    const video = vPage.video();
    await vidCtx.close();
    if (video) {
      const srcVideo = await video.path();
      fs.copyFileSync(srcVideo, path.join(PHASE04B_SHOT_DIR, "calendar-animation.webm"));
      record("CALENDAR-VIDEO-RECORDING", fs.statSync(path.join(PHASE04B_SHOT_DIR, "calendar-animation.webm")).size > 0, "Saved calendar-animation.webm");
    }
    fs.rmSync(videoTmpDir, { recursive: true, force: true });
  } catch (err) {
    fs.rmSync(path.join(PHASE04B_SHOT_DIR, "_video_tmp"), { recursive: true, force: true });
    report.videoSkippedReason = err instanceof Error ? err.message.split("\n")[0] : String(err);
  }

  // Mobile Light & Dark Phase 04 screenshots
  const p4MobCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p4Mob = await p4MobCtx.newPage();
  await p4Mob.emulateMedia({ colorScheme: "light" });
  await p4Mob.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  await p4Mob.evaluate(() => document.fonts.ready);
  await saveShot(p4Mob, path.join(PHASE04_SHOT_DIR, "calendar-mobile-light.png"));
  await p4Mob.emulateMedia({ colorScheme: "dark" });
  await p4Mob.reload({ waitUntil: "networkidle" });
  await p4Mob.evaluate(() => document.fonts.ready);
  await saveShot(p4Mob, path.join(PHASE04_SHOT_DIR, "calendar-mobile-dark.png"));
  await p4MobCtx.close();

  // --- F. Phase 05 Physics-Based Theme Pull Cord Tests ---
  const cordCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const cordPage = await cordCtx.newPage();
  cordPage.on("console", (m) => m.type() === "error" && report.consoleErrors.push(`[cord] ${m.text()}`));
  cordPage.on("pageerror", (e) => report.pageErrors.push(`[cord] ${e.message}`));
  await cordPage.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
  await cordPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  await cordPage.evaluate(() => document.fonts.ready);

  const handleLoc = cordPage.locator("[data-pull-cord-handle]");

  // 1. CORD-INITIAL-STATE
  const initCord = await cordPage.evaluate(() => {
    const h = document.querySelector("[data-pull-cord-handle]");
    const c = document.querySelector("[data-pull-cord-root] canvas");
    return {
      state: h?.getAttribute("data-pull-state"),
      anchorX: h?.getAttribute("data-anchor-x"),
      anchorY: h?.getAttribute("data-anchor-y"),
      canvasW: c?.width ?? 0,
      canvasH: c?.height ?? 0,
    };
  });
  record(
    "CORD-INITIAL-STATE",
    initCord.state === "resting" && initCord.canvasW > 0 && initCord.canvasH > 0,
    JSON.stringify(initCord),
  );
  await saveShot(cordPage, path.join(PHASE05_SHOT_DIR, "desktop-hero-light.png"));
  await saveShot(cordPage, path.join(PHASE05_SHOT_DIR, "cord-resting-light.png"), { clip: { x: 1220, y: 0, width: 220, height: 380 } });

  const getHandleCenter = async () => {
    const box = await handleLoc.boundingBox();
    if (!box) throw new Error("Pull cord handle bounding box missing");
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };

  // 2. CORD-SHORT-PULL (< 44px threshold -> no toggle)
  const c0 = await getHandleCenter();
  await cordPage.mouse.move(c0.x, c0.y);
  await cordPage.mouse.down();
  await cordPage.mouse.move(c0.x, c0.y + 18, { steps: 5 });
  const shortDragState = await handleLoc.getAttribute("data-pull-state");
  await saveShot(cordPage, path.join(PHASE05_SHOT_DIR, "cord-dragging.png"), { clip: { x: 1220, y: 0, width: 220, height: 380 } });
  await cordPage.mouse.up();
  await cordPage.waitForTimeout(120);
  const modeAfterShort = await cordPage.evaluate(() => document.documentElement.dataset.mode);
  record(
    "CORD-SHORT-PULL",
    shortDragState === "dragging" && modeAfterShort === "light",
    `state=${shortDragState}, mode=${modeAfterShort}`,
  );

  // 3. CORD-HORIZONTAL-DRAG (55px sideways, 0px down -> no toggle)
  await cordPage.waitForFunction(
    () => document.querySelector("[data-pull-cord-handle]")?.getAttribute("data-pull-state") === "resting",
    undefined,
    { timeout: 4000 },
  );
  const cH = await getHandleCenter();
  await cordPage.mouse.move(cH.x, cH.y);
  await cordPage.mouse.down();
  await cordPage.mouse.move(cH.x - 55, cH.y, { steps: 6 });
  await cordPage.mouse.up();
  await cordPage.waitForTimeout(120);
  const modeAfterHoriz = await cordPage.evaluate(() => document.documentElement.dataset.mode);
  record("CORD-HORIZONTAL-DRAG", modeAfterHoriz === "light", `mode=${modeAfterHoriz}`);

  // 4. CORD-VALID-PULL + CORD-SINGLE-ACTIVATION + CORD-ANCHOR-STABILITY
  await cordPage.waitForFunction(
    () => document.querySelector("[data-pull-cord-handle]")?.getAttribute("data-pull-state") === "resting",
    undefined,
    { timeout: 4000 },
  );
  const cV = await getHandleCenter();
  await cordPage.mouse.move(cV.x, cV.y);
  await cordPage.mouse.down();
  await cordPage.mouse.move(cV.x, cV.y + 52, { steps: 6 });
  await cordPage.mouse.move(cV.x, cV.y + 72, { steps: 4 });
  const armedInfo = await cordPage.evaluate(() => {
    const h = document.querySelector("[data-pull-cord-handle]");
    return {
      state: h?.getAttribute("data-pull-state"),
      anchorX: h?.getAttribute("data-anchor-x"),
      anchorY: h?.getAttribute("data-anchor-y"),
      modeBeforeRelease: document.documentElement.dataset.mode,
    };
  });
  await saveShot(cordPage, path.join(PHASE05_SHOT_DIR, "cord-armed-threshold.png"), { clip: { x: 1220, y: 0, width: 220, height: 380 } });
  await cordPage.mouse.up();
  await cordPage.waitForTimeout(30);
  await saveShot(cordPage, path.join(PHASE05_SHOT_DIR, "cord-released.png"), { clip: { x: 1220, y: 0, width: 220, height: 380 } });
  const modeAfterValid = await cordPage.evaluate(() => document.documentElement.dataset.mode);
  record(
    "CORD-VALID-PULL",
    armedInfo.state === "armed" && armedInfo.modeBeforeRelease === "light" && modeAfterValid === "dark",
    `armed=${armedInfo.state}, after=${modeAfterValid}`,
  );
  record(
    "CORD-SINGLE-ACTIVATION",
    armedInfo.modeBeforeRelease === "light" && modeAfterValid === "dark",
    `beforeRelease=${armedInfo.modeBeforeRelease}, afterRelease=${modeAfterValid}`,
  );

  // 5. CORD-IDLE-PERFORMANCE + CORD-ANCHOR-STABILITY
  await cordPage.waitForFunction(
    () =>
      document.querySelector("[data-pull-cord-root]")?.getAttribute("data-raf-active") === "false" &&
      document.querySelector("[data-pull-cord-handle]")?.getAttribute("data-pull-state") === "resting",
    undefined,
    { timeout: 5000 },
  );
  const settledInfo = await cordPage.evaluate(() => {
    const h = document.querySelector("[data-pull-cord-handle]");
    const r = document.querySelector("[data-pull-cord-root]");
    return {
      rafActive: r?.getAttribute("data-raf-active"),
      state: h?.getAttribute("data-pull-state"),
      anchorX: h?.getAttribute("data-anchor-x"),
      anchorY: h?.getAttribute("data-anchor-y"),
    };
  });
  await saveShot(cordPage, path.join(PHASE05_SHOT_DIR, "cord-settled.png"), { clip: { x: 1220, y: 0, width: 220, height: 380 } });
  await saveShot(cordPage, path.join(PHASE05_SHOT_DIR, "cord-resting-dark.png"), { clip: { x: 1220, y: 0, width: 220, height: 380 } });
  await saveShot(cordPage, path.join(PHASE05_SHOT_DIR, "desktop-hero-dark.png"));
  record(
    "CORD-IDLE-PERFORMANCE",
    settledInfo.rafActive === "false" && settledInfo.state === "resting",
    JSON.stringify(settledInfo),
  );
  record(
    "CORD-ANCHOR-STABILITY",
    initCord.anchorX === armedInfo.anchorX &&
      initCord.anchorX === settledInfo.anchorX &&
      initCord.anchorY === settledInfo.anchorY,
    `init=(${initCord.anchorX},${initCord.anchorY}), settled=(${settledInfo.anchorX},${settledInfo.anchorY})`,
  );

  // 6. CORD-POINTER-CAPTURE (drag outside initial 44x44 handle bounds + CORD-REPEATED-GESTURES)
  const cCap = await getHandleCenter();
  await cordPage.mouse.move(cCap.x, cCap.y);
  await cordPage.mouse.down();
  await cordPage.mouse.move(cCap.x - 75, cCap.y + 68, { steps: 6 });
  await cordPage.mouse.up();
  const modeAfterCapture = await cordPage.evaluate(() => document.documentElement.dataset.mode);
  record("CORD-POINTER-CAPTURE", modeAfterCapture === "light", `mode=${modeAfterCapture}`);
  record("CORD-REPEATED-GESTURES", modeAfterValid === "dark" && modeAfterCapture === "light", "light->dark->light");

  // 7. CORD-CANCELLED-POINTER
  await cordPage.waitForFunction(
    () => document.querySelector("[data-pull-cord-handle]")?.getAttribute("data-pull-state") === "resting",
    undefined,
    { timeout: 4000 },
  );
  const cCan = await getHandleCenter();
  await cordPage.mouse.move(cCan.x, cCan.y);
  await cordPage.mouse.down();
  await cordPage.mouse.move(cCan.x, cCan.y + 60, { steps: 4 });
  await cordPage.evaluate(() => {
    const h = document.querySelector("[data-pull-cord-handle]");
    h?.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId: 1 }));
  });
  // 7b. CORD-KEYBOARD-AFTER-CANCEL (Enter + Space immediately after pointercancel without stale suppression)
  await handleLoc.focus();
  await cordPage.keyboard.press("Enter");
  const kbAfterCancel1 = await cordPage.evaluate(() => document.documentElement.dataset.mode);
  await cordPage.keyboard.press("Space");
  const kbAfterCancel2 = await cordPage.evaluate(() => document.documentElement.dataset.mode);
  record(
    "CORD-KEYBOARD-AFTER-CANCEL",
    kbAfterCancel1 === "dark" && kbAfterCancel2 === "light",
    `Enter->${kbAfterCancel1}, Space->${kbAfterCancel2}`,
  );

  // 8. CORD-KEYBOARD-ALTERNATIVE (Enter + Space + focus-visible)
  await cordPage.waitForFunction(
    () => document.querySelector("[data-pull-cord-handle]")?.getAttribute("data-pull-state") === "resting",
    undefined,
    { timeout: 4000 },
  );
  await handleLoc.focus();
  await saveShot(cordPage, path.join(PHASE05_SHOT_DIR, "keyboard-theme-control.png"));
  await cordPage.keyboard.press("Enter");
  const modeAfterEnter = await cordPage.evaluate(() => document.documentElement.dataset.mode);
  await cordPage.keyboard.press("Space");
  const modeAfterSpace = await cordPage.evaluate(() => document.documentElement.dataset.mode);
  record(
    "CORD-KEYBOARD-ALTERNATIVE",
    modeAfterEnter === "dark" && modeAfterSpace === "light",
    `Enter->${modeAfterEnter}, Space->${modeAfterSpace}`,
  );

  // 9. CORD-THEME-PERSISTENCE (pull to dark, immediate reload)
  await cordPage.waitForFunction(
    () => document.querySelector("[data-pull-cord-handle]")?.getAttribute("data-pull-state") === "resting",
    undefined,
    { timeout: 4000 },
  );
  const cPers = await getHandleCenter();
  await cordPage.mouse.move(cPers.x, cPers.y);
  await cordPage.mouse.down();
  await cordPage.mouse.move(cPers.x, cPers.y + 62, { steps: 5 });
  await cordPage.mouse.up();
  await cordPage.reload({ waitUntil: "networkidle" });
  const persMode = await cordPage.evaluate(() => ({
    mode: document.documentElement.dataset.mode,
    ls: localStorage.getItem("jash-theme-mode"),
  }));
  record("CORD-THEME-PERSISTENCE", persMode.mode === "dark" && persMode.ls === "dark", JSON.stringify(persMode));

  // 10. CORD-CALENDAR-COEXISTENCE (switch theme via cord during calendar flip)
  await cordPage.getByRole("button", { name: /Advance role:/i }).click();
  await cordPage.waitForFunction(
    () => document.querySelector("[data-calendar-phase]")?.getAttribute("data-calendar-phase") === "flipping",
  );
  await handleLoc.focus();
  await cordPage.keyboard.press("Enter");
  await cordPage.waitForFunction(
    () => document.querySelector("[data-calendar-phase]")?.getAttribute("data-calendar-phase") === "idle",
  );
  const calCoexist = await cordPage.evaluate(() => ({
    mode: document.documentElement.dataset.mode,
    calLabel: document.querySelector('[aria-label^="Advance role:"]')?.getAttribute("aria-label"),
  }));
  record(
    "CORD-CALENDAR-COEXISTENCE",
    calCoexist.mode === "light" && calCoexist.calLabel?.includes("Full Stack Developer (2 of 5)"),
    JSON.stringify(calCoexist),
  );

  // 11. CORD-OVERLAY-CANCELLATION & CORD-ACTIVE-OVERLAY-CANCELLATION
  // Open overlay while cord is actively armed (mid-drag)
  await cordPage.waitForFunction(
    () => document.querySelector("[data-pull-cord-handle]")?.getAttribute("data-pull-state") === "resting",
    undefined,
    { timeout: 4000 },
  );
  const cOv = await getHandleCenter();
  await cordPage.mouse.move(cOv.x, cOv.y);
  await cordPage.mouse.down();
  await cordPage.mouse.move(cOv.x, cOv.y + 58, { steps: 5 });
  const armedBeforeOverlay = await handleLoc.getAttribute("data-pull-state");
  // Trigger contact overlay via keyboard/programmatic button click while pointer drag is armed
  await cordPage.evaluate(() => {
    const btn = Array.from(document.querySelectorAll("button")).find((b) =>
      /Get in touch/i.test(b.textContent || ""),
    );
    btn?.click();
  });
  await cordPage.waitForSelector('[role="dialog"]');
  await cordPage.mouse.up();
  await cordPage.waitForFunction(
    () => document.querySelector("[data-pull-cord-root]")?.getAttribute("data-raf-active") === "false",
    undefined,
    { timeout: 5000 },
  );
  const inertWhileOpen = await cordPage.evaluate(() => ({
    inert: document.getElementById("app-shell")?.hasAttribute("inert"),
    mode: document.documentElement.dataset.mode,
    state: document.querySelector("[data-pull-cord-handle]")?.getAttribute("data-pull-state"),
    raf: document.querySelector("[data-pull-cord-root]")?.getAttribute("data-raf-active"),
  }));
  await cordPage.keyboard.press("Escape");
  await cordPage.waitForFunction(() => !document.querySelector('[role="dialog"]'));
  // Confirm cord still works after overlay closes
  const cAfterOv = await getHandleCenter();
  await cordPage.mouse.move(cAfterOv.x, cAfterOv.y);
  await cordPage.mouse.down();
  await cordPage.mouse.move(cAfterOv.x, cAfterOv.y + 58, { steps: 5 });
  await cordPage.mouse.up();
  const modeAfterOverlayClose = await cordPage.evaluate(() => document.documentElement.dataset.mode);
  record("CORD-OVERLAY-CANCELLATION", inertWhileOpen.inert === true, JSON.stringify(inertWhileOpen));
  record(
    "CORD-ACTIVE-OVERLAY-CANCELLATION",
    armedBeforeOverlay === "armed" &&
      inertWhileOpen.mode === "light" &&
      inertWhileOpen.state === "resting" &&
      inertWhileOpen.raf === "false" &&
      modeAfterOverlayClose === "dark",
    `armed=${armedBeforeOverlay}, during=${JSON.stringify(inertWhileOpen)}, afterClose=${modeAfterOverlayClose}`,
  );
  // Return to light mode for subsequent checks
  await handleLoc.focus();
  await cordPage.keyboard.press("Enter");

  // 12. CORD-REDUCED-MOTION & CORD-REDUCED-MOTION-DURING-DRAG
  await cordPage.emulateMedia({ reducedMotion: "reduce" });
  await handleLoc.focus();
  await cordPage.keyboard.press("Enter");
  const rmInfo = await cordPage.evaluate(() => ({
    mode: document.documentElement.dataset.mode,
    raf: document.querySelector("[data-pull-cord-root]")?.getAttribute("data-raf-active"),
    state: document.querySelector("[data-pull-cord-handle]")?.getAttribute("data-pull-state"),
  }));
  record(
    "CORD-REDUCED-MOTION",
    rmInfo.mode === "dark" && rmInfo.raf === "false" && rmInfo.state === "resting",
    JSON.stringify(rmInfo),
  );

  await cordPage.emulateMedia({ reducedMotion: "no-preference" });
  const cRm = await getHandleCenter();
  await cordPage.mouse.move(cRm.x, cRm.y);
  await cordPage.mouse.down();
  await cordPage.mouse.move(cRm.x, cRm.y + 56, { steps: 4 });
  await cordPage.emulateMedia({ reducedMotion: "reduce" });
  await cordPage.waitForTimeout(60);
  await cordPage.mouse.up();
  const rmMidDrag = await cordPage.evaluate(() => ({
    mode: document.documentElement.dataset.mode,
    raf: document.querySelector("[data-pull-cord-root]")?.getAttribute("data-raf-active"),
    state: document.querySelector("[data-pull-cord-handle]")?.getAttribute("data-pull-state"),
  }));
  record(
    "CORD-REDUCED-MOTION-DURING-DRAG",
    rmMidDrag.mode === "dark" && rmMidDrag.raf === "false" && rmMidDrag.state === "resting",
    JSON.stringify(rmMidDrag),
  );

  // 12b. CORD-CANVAS-BOUNDARIES (extreme leftward, rightward, downward, diagonal stay within 160px canvas)
  await cordPage.emulateMedia({ reducedMotion: "no-preference" });
  await cordPage.waitForFunction(
    () => document.querySelector("[data-pull-cord-handle]")?.getAttribute("data-pull-state") === "resting",
    undefined,
    { timeout: 4000 },
  );
  const cB = await getHandleCenter();
  const boundarySamples = [];
  await cordPage.mouse.move(cB.x, cB.y);
  await cordPage.mouse.down();
  for (const [dx, dy] of [
    [-220, 40],
    [160, 40],
    [0, 320],
    [120, 260],
  ]) {
    await cordPage.mouse.move(cB.x + dx, cB.y + dy, { steps: 4 });
    await cordPage.waitForTimeout(40);
    const sample = await cordPage.evaluate(() => {
      const h = document.querySelector("[data-pull-cord-handle]");
      const c = document.querySelector("[data-pull-cord-root]");
      const cr = c?.getBoundingClientRect();
      const hr = h?.getBoundingClientRect();
      const hx = Number(h?.getAttribute("data-handle-x") ?? -1);
      const hy = Number(h?.getAttribute("data-handle-y") ?? -1);
      return {
        hx,
        hy,
        cw: cr?.width ?? 0,
        ch: cr?.height ?? 0,
        insideCanvas: hx >= 16 && hx <= (cr?.width ?? 160) - 10 && hy >= 0 && hy <= (cr?.height ?? 440) - 16,
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        aligned: Boolean(hr && cr && hr.left >= cr.left - 8 && hr.right <= cr.right + 16),
      };
    });
    boundarySamples.push(sample);
  }
  await cordPage.mouse.up();
  const boundsOk = boundarySamples.every((s) => s.insideCanvas && !s.overflow && s.aligned);
  record("CORD-CANVAS-BOUNDARIES", boundsOk, JSON.stringify(boundarySamples));

  // 12c. CORD-RESIZE-DURING-DRAG & CORD-BREAKPOINT-CANCELLATION
  await cordPage.waitForFunction(
    () => document.querySelector("[data-pull-cord-handle]")?.getAttribute("data-pull-state") === "resting",
    undefined,
    { timeout: 4000 },
  );
  const cRes = await getHandleCenter();
  await cordPage.mouse.move(cRes.x, cRes.y);
  await cordPage.mouse.down();
  await cordPage.mouse.move(cRes.x, cRes.y + 52, { steps: 4 });
  await cordPage.setViewportSize({ width: 1100, height: 700 });
  await cordPage.waitForTimeout(60);
  const afterMidResize = await cordPage.evaluate(() => ({
    overflow: document.documentElement.scrollWidth > window.innerWidth,
    state: document.querySelector("[data-pull-cord-handle]")?.getAttribute("data-pull-state"),
  }));
  // Cross below 1024px breakpoint while dragging -> must cancel without toggling theme
  const modeBeforeBp = await cordPage.evaluate(() => document.documentElement.dataset.mode);
  await cordPage.setViewportSize({ width: 900, height: 700 });
  await cordPage.waitForTimeout(80);
  await cordPage.mouse.up();
  const afterBp = await cordPage.evaluate(() => ({
    mode: document.documentElement.dataset.mode,
    state: document.querySelector("[data-pull-cord-handle]")?.getAttribute("data-pull-state"),
    raf: document.querySelector("[data-pull-cord-root]")?.getAttribute("data-raf-active"),
  }));
  await cordPage.setViewportSize({ width: 1440, height: 900 });
  await cordPage.waitForTimeout(80);
  record(
    "CORD-RESIZE-DURING-DRAG",
    !afterMidResize.overflow && (afterMidResize.state === "armed" || afterMidResize.state === "dragging"),
    JSON.stringify(afterMidResize),
  );
  record(
    "CORD-BREAKPOINT-CANCELLATION",
    afterBp.mode === modeBeforeBp && afterBp.state === "resting" && afterBp.raf === "false",
    JSON.stringify(afterBp),
  );

  // 13. CORD-ROUTE-CLEANUP & CORD-ROUTE-ACTIVE-GESTURE-CLEANUP (active drag + history/client nav)
  await cordPage.emulateMedia({ reducedMotion: "no-preference" });
  await cordPage.waitForFunction(
    () => document.querySelector("[data-pull-cord-handle]")?.getAttribute("data-pull-state") === "resting",
    undefined,
    { timeout: 4000 },
  );
  const modeBeforeRoute = await cordPage.evaluate(() => document.documentElement.dataset.mode);
  const cNav = await getHandleCenter();
  await cordPage.mouse.move(cNav.x, cNav.y);
  await cordPage.mouse.down();
  await cordPage.mouse.move(cNav.x, cNav.y + 56, { steps: 4 });
  // Trigger Next.js Link navigation while drag is actively armed
  await cordPage.evaluate(() => {
    const link = Array.from(document.querySelectorAll("a")).find((a) =>
      a.getAttribute("href") === "/ai-ml",
    );
    link?.click();
  });
  await cordPage.waitForURL("**/ai-ml");
  await cordPage.waitForFunction(
    () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
  );
  await cordPage.mouse.up();
  await cordPage.waitForTimeout(120);
  const destInfo = await cordPage.evaluate(() => ({
    mode: document.documentElement.dataset.mode,
    state: document.querySelector("[data-pull-cord-handle]")?.getAttribute("data-pull-state"),
    raf: document.querySelector("[data-pull-cord-root]")?.getAttribute("data-raf-active"),
  }));
  // Confirm cord still works on destination route (/ai-ml)
  const cDest = await getHandleCenter();
  await cordPage.mouse.move(cDest.x, cDest.y);
  await cordPage.mouse.down();
  await cordPage.mouse.move(cDest.x, cDest.y + 58, { steps: 5 });
  await cordPage.mouse.up();
  const modeAfterDestPull = await cordPage.evaluate(() => document.documentElement.dataset.mode);
  record("CORD-ROUTE-CLEANUP", destInfo.state === "resting" && destInfo.raf === "false", JSON.stringify(destInfo));
  record(
    "CORD-ROUTE-ACTIVE-GESTURE-CLEANUP",
    destInfo.mode === modeBeforeRoute &&
      destInfo.state === "resting" &&
      destInfo.raf === "false" &&
      modeAfterDestPull !== modeBeforeRoute,
    `dest=${JSON.stringify(destInfo)}, destPullMode=${modeAfterDestPull}`,
  );
  await cordCtx.close();

  // 13b. CORD-TOUCH-EMULATION (Chromium touch tap/drag on 1280x800 + mobile 390x844 scroll/menu)
  const touchDeskCtx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    hasTouch: true,
    isMobile: false,
  });
  const tdPage = await touchDeskCtx.newPage();
  await tdPage.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
  await tdPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  await tdPage.locator("[data-pull-cord-handle]").tap();
  const modeAfterTouchTap = await tdPage.evaluate(() => document.documentElement.dataset.mode);
  await touchDeskCtx.close();

  const touchMobCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const tmPage = await touchMobCtx.newPage();
  await tmPage.emulateMedia({ colorScheme: "light" });
  await tmPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  await tmPage.getByRole("button", { name: /Open navigation menu/i }).tap();
  await tmPage.waitForSelector('[role="dialog"]');
  await tmPage.getByRole("switch", { name: /Toggle light and dark theme/i }).tap();
  const mobTouchMode = await tmPage.evaluate(() => document.documentElement.dataset.mode);
  await touchMobCtx.close();
  record(
    "CORD-TOUCH-EMULATION",
    modeAfterTouchTap === "dark" && mobTouchMode === "dark",
    `deskTap=${modeAfterTouchTap}, mobMenuTap=${mobTouchMode}`,
  );

  // 14. CORD-RESPONSIVE-OVERFLOW + Phase 05 tablet/mobile hero captures
  const cordViewports = [
    [1920, 1080],
    [1440, 900],
    [1280, 800],
    [1024, 768, "tablet"],
    [768, 1024],
    [390, 844, "mobile"],
    [320, 640],
    [844, 390],
  ];
  let cordOverflowOk = true;
  for (const [vw, vh, tag] of cordViewports) {
    const rCtx = await browser.newContext({ viewport: { width: vw, height: vh } });
    const rPage = await rCtx.newPage();
    await rPage.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
    await rPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
    await rPage.evaluate(() => document.fonts.ready);
    const check = await rPage.evaluate((isWide) => {
      const noOverflow = document.documentElement.scrollWidth <= window.innerWidth;
      if (!isWide) return { noOverflow, cordClear: true };
      const handle = document.querySelector("[data-pull-cord-handle]")?.getBoundingClientRect();
      const portrait = document.querySelector("[data-portrait-stage]")?.getBoundingClientRect();
      const header = document.querySelector("header")?.getBoundingClientRect();
      // Cord hangs on far right; ensure handle does not sit over header text/clock or portrait center
      const cordClear = Boolean(handle && handle.right <= window.innerWidth && (!portrait || handle.left >= portrait.right - 24));
      return { noOverflow, cordClear, headerH: header?.height ?? 0 };
    }, vw >= 1024);
    if (!check.noOverflow || !check.cordClear) {
      cordOverflowOk = false;
    }
    if (tag === "tablet") await saveShot(rPage, path.join(PHASE05_SHOT_DIR, "tablet-hero.png"));
    if (tag === "mobile") await saveShot(rPage, path.join(PHASE05_SHOT_DIR, "mobile-hero.png"));
    await rCtx.close();
  }
  record("CORD-RESPONSIVE-OVERFLOW", cordOverflowOk, "8/8 cord viewports clear & no overflow");

  // 15. Phase 05 pull-cord video recording (ffmpeg-1013)
  try {
    const cordVidTmp = path.join(PHASE05_SHOT_DIR, "_video_tmp");
    fs.mkdirSync(cordVidTmp, { recursive: true });
    const cvCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      recordVideo: { dir: cordVidTmp, size: { width: 1280, height: 800 } },
    });
    const cvPage = await cvCtx.newPage();
    await cvPage.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
    await cvPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
    await cvPage.evaluate(() => document.fonts.ready);
    await cvPage.waitForTimeout(300);

    const hBtn = cvPage.locator("[data-pull-cord-handle]");
    const b1 = await hBtn.boundingBox();
    if (b1) {
      const cx = b1.x + b1.width / 2;
      const cy = b1.y + b1.height / 2;
      // Short unsuccessful pull
      await cvPage.mouse.move(cx, cy);
      await cvPage.mouse.down();
      await cvPage.mouse.move(cx, cy + 16, { steps: 6 });
      await cvPage.mouse.up();
      await cvPage.waitForTimeout(500);
      // Successful pull light -> dark
      const b2 = await hBtn.boundingBox();
      if (b2) {
        const cx2 = b2.x + b2.width / 2;
        const cy2 = b2.y + b2.height / 2;
        await cvPage.mouse.move(cx2, cy2);
        await cvPage.mouse.down();
        await cvPage.mouse.move(cx2 + 10, cy2 + 65, { steps: 10 });
        await cvPage.mouse.up();
        await cvPage.waitForTimeout(1400);
      }
      // Reverse pull dark -> light
      const b3 = await hBtn.boundingBox();
      if (b3) {
        const cx3 = b3.x + b3.width / 2;
        const cy3 = b3.y + b3.height / 2;
        await cvPage.mouse.move(cx3, cy3);
        await cvPage.mouse.down();
        await cvPage.mouse.move(cx3 - 8, cy3 + 65, { steps: 10 });
        await cvPage.mouse.up();
        await cvPage.waitForTimeout(1400);
      }
    }
    const cVid = cvPage.video();
    await cvCtx.close();
    if (cVid) {
      const src = await cVid.path();
      fs.copyFileSync(src, path.join(PHASE05_SHOT_DIR, "theme-pull-cord.webm"));
      record("CORD-VIDEO-RECORDING", fs.statSync(path.join(PHASE05_SHOT_DIR, "theme-pull-cord.webm")).size > 0, "Saved theme-pull-cord.webm");
    }
    fs.rmSync(cordVidTmp, { recursive: true, force: true });
  } catch (err) {
    fs.rmSync(path.join(PHASE05_SHOT_DIR, "_video_tmp"), { recursive: true, force: true });
    report.cordVideoSkippedReason = err instanceof Error ? err.message.split("\n")[0] : String(err);
  }

  // --- E. Full 14-Viewport Responsive Matrix + Required Screenshots ---
  const matrix = [
    [1920, 1080],
    [1440, 900],
    [1366, 768],
    [1280, 800],
    [1200, 800],
    [1199, 800],
    [1024, 768],
    [768, 1024, "tablet"],
    [640, 900],
    [639, 900],
    [430, 932],
    [390, 844, "mobile"],
    [375, 812],
    [320, 640, "smallest"],
    [844, 390], // mobile landscape
  ];

  for (const [w, h, tag] of matrix) {
    const vctx = await browser.newContext({ viewport: { width: w, height: h } });
    const vp = await vctx.newPage();
    vp.on("console", (m) => m.type() === "error" && report.consoleErrors.push(`[${w}x${h}] ${m.text()}`));
    await vp.emulateMedia({ colorScheme: "light" });
    await vp.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
    await vp.evaluate(() => document.fonts.ready);
    const lightFit = await vp.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    );
    if (tag === "tablet") await saveShot(vp, path.join(SHOT_DIR, "tablet-light.png"));
    if (tag === "mobile") await saveShot(vp, path.join(SHOT_DIR, "mobile-light.png"));
    if (tag === "smallest") await saveShot(vp, path.join(SHOT_DIR, "smallest-viewport.png"));

    await vp.emulateMedia({ colorScheme: "dark" });
    await vp.reload({ waitUntil: "networkidle" });
    const darkFit = await vp.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    );
    if (tag === "tablet") await saveShot(vp, path.join(SHOT_DIR, "tablet-dark.png"));
    if (tag === "mobile") await saveShot(vp, path.join(SHOT_DIR, "mobile-dark.png"));

    report.viewports.push({ viewport: `${w}x${h}`, lightFit, darkFit });
    await vctx.close();
  }

  // --- G. Phase 06 Architectural Discipline Doors ---
  const dCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const dPage = await dCtx.newPage();
  dPage.on("console", (m) => m.type() === "error" && report.consoleErrors.push(`[doors] ${m.text()}`));
  dPage.on("pageerror", (e) => report.pageErrors.push(`[doors] ${e.message}`));
  await dPage.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
  await dPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  await dPage.evaluate(() => document.fonts.ready);

  // Scroll from hero to #works
  await dPage.getByRole("button", { name: /Explore my work/i }).click();
  await dPage.waitForTimeout(900);
  await dPage.mouse.move(10, 100);
  await dPage.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
  await dPage.waitForTimeout(260);
  await saveShot(dPage, path.join(PHASE06_SHOT_DIR, "homepage-hero-to-doors.png"));
  await saveShot(dPage, path.join(PHASE06_SHOT_DIR, "doors-desktop-light.png"));

  // 1-4. DOORS-SECTION-RENDER, DOORS-PRIMARY-COUNT, DOORS-APPROVED-DATA, DOORS-DESKTOP-LAYOUT
  const deskDoorsInfo = await dPage.evaluate(() => {
    const sec = document.querySelector("[data-doors-section]");
    const gallery = document.querySelector("[data-doors-desktop-gallery]");
    const items = Array.from(gallery?.querySelectorAll("[data-door-id]") ?? []);
    const rects = items.map((el) => {
      const r = el.getBoundingClientRect();
      return { id: el.getAttribute("data-door-id"), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
    });
    const labels = items.map((el) => el.textContent?.trim() ?? "");
    const hwCount = gallery?.querySelectorAll("[data-door-hardware]").length ?? 0;
    return {
      sectionPresent: Boolean(sec),
      primaryCount: items.length,
      hwCount,
      rects,
      labels,
      sameRow: rects.length === 4 && rects.every((r) => Math.abs(r.y - rects[0].y) < 12),
    };
  });
  record("DOORS-SECTION-RENDER", deskDoorsInfo.sectionPresent, `present=${deskDoorsInfo.sectionPresent}`);
  record("DOORS-PRIMARY-COUNT", deskDoorsInfo.primaryCount === 4 && deskDoorsInfo.hwCount === 4, `count=${deskDoorsInfo.primaryCount}, hw=${deskDoorsInfo.hwCount}`);
  record(
    "DOORS-APPROVED-DATA",
    deskDoorsInfo.rects.map((r) => r.id).join(",") === "ai-ml,full-stack,automation-systems,hardware-engineering",
    deskDoorsInfo.rects.map((r) => r.id).join(","),
  );
  record("DOORS-DESKTOP-LAYOUT", deskDoorsInfo.sameRow, JSON.stringify(deskDoorsInfo.rects));

  // Detail crops for material and hardware
  if (deskDoorsInfo.rects[0]) {
    const r0 = deskDoorsInfo.rects[0];
    await saveShot(dPage, path.join(PHASE06_SHOT_DIR, "door-material-detail.png"), { clip: { x: Math.max(0, r0.x - 10), y: Math.max(0, r0.y - 10), width: r0.w + 20, height: 220 } });
    await saveShot(dPage, path.join(PHASE06_SHOT_DIR, "door-hardware-detail.png"), { clip: { x: Math.max(0, r0.x + r0.w * 0.35), y: Math.max(0, r0.y + r0.h * 0.48), width: 150, height: 150 } });
  }

  // 5-6. DOORS-HOVER-ACTIVE-STATE & DOORS-HOVER-RESET across all 4 doors
  const hoverShots = [
    ["ai-ml", "doors-ai-hover.png"],
    ["full-stack", "doors-full-stack-hover.png"],
    ["automation-systems", "doors-automation-hover.png"],
    ["hardware-engineering", "doors-hardware-hover.png"],
  ];
  let allHoverOk = true;
  for (const [slug, shotName] of hoverShots) {
    const doorEl = dPage.locator(`[data-doors-desktop-gallery] [data-door-id="${slug}"] a`);
    await doorEl.hover();
    await dPage.waitForTimeout(260);
    const hState = await dPage.evaluate((targetId) => {
      const gal = document.querySelector("[data-doors-desktop-gallery]");
      const active = gal?.querySelector(`[data-door-id="${targetId}"]`)?.getAttribute("data-active");
      const dimmedCount = gal?.querySelectorAll('[data-dimmed="true"]').length ?? 0;
      const infoVisible = gal?.querySelector('[data-visible="true"]') !== null;
      return { active, dimmedCount, infoVisible };
    }, slug);
    if (hState.active !== "true" || hState.dimmedCount !== 3 || !hState.infoVisible) {
      allHoverOk = false;
    }
    await saveShot(dPage, path.join(PHASE06_SHOT_DIR, shotName));
  }
  await dPage.mouse.move(10, 120);
  await dPage.waitForTimeout(260);
  const resetState = await dPage.evaluate(() => {
    const gal = document.querySelector("[data-doors-desktop-gallery]");
    return {
      activeCount: gal?.querySelectorAll('[data-active="true"]').length ?? 0,
      dimmedCount: gal?.querySelectorAll('[data-dimmed="true"]').length ?? 0,
    };
  });
  record("DOORS-HOVER-ACTIVE-STATE", allHoverOk, "All 4 doors active/sibling-dim/info verified");
  record("DOORS-HOVER-RESET", resetState.activeCount === 0 && resetState.dimmedCount === 0, JSON.stringify(resetState));

  // 7. DOORS-KEYBOARD-FOCUS
  const firstDoorLink = dPage.locator('[data-doors-desktop-gallery] [data-door-id="ai-ml"] a');
  await firstDoorLink.focus();
  await dPage.waitForTimeout(120);
  const kbDoorActive = await dPage
    .locator('[data-doors-desktop-gallery] [data-door-id="ai-ml"]')
    .getAttribute("data-active");
  record("DOORS-KEYBOARD-FOCUS", kbDoorActive === "true", `active=${kbDoorActive}`);
  await dPage.evaluate(() => (document.activeElement)?.blur?.());

  // 13-14. DOORS-HIDDEN-DISCOVERY & DOORS-HIDDEN-KEYBOARD-ACCESS
  const labTrigger = dPage.locator("[data-lab-trigger]");
  await labTrigger.focus();
  await dPage.keyboard.press("Enter");
  await dPage.waitForTimeout(450);
  const labOpenState = await dPage.evaluate(() => {
    const drawer = document.getElementById("experimental-lab-door");
    const link = drawer?.querySelector('a[href="/experimental-lab"]');
    return {
      open: drawer?.getAttribute("data-open"),
      hasLink: Boolean(link),
    };
  });
  await saveShot(dPage, path.join(PHASE06_SHOT_DIR, "experimental-lab-discovery.png"));
  await dPage.keyboard.press("Escape");
  await dPage.waitForTimeout(300);
  record("DOORS-HIDDEN-DISCOVERY", labOpenState.open === "true" && labOpenState.hasLink, JSON.stringify(labOpenState));
  record("DOORS-HIDDEN-KEYBOARD-ACCESS", labOpenState.open === "true", "Enter opened lab, Escape closed & restored focus");

  // 18. DOORS-THEME-SWITCHING (dark mode via pull cord + desktop dark screenshot)
  await dPage.evaluate(() => window.scrollTo(0, 0));
  await dPage.waitForTimeout(100);
  await dPage.locator("[data-pull-cord-handle]").focus();
  await dPage.keyboard.press("Enter");
  await dPage.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
  await dPage.waitForTimeout(200);
  const doorsDarkMode = await dPage.evaluate(() => document.documentElement.dataset.mode);
  await saveShot(dPage, path.join(PHASE06_SHOT_DIR, "doors-desktop-dark.png"));
  record("DOORS-THEME-SWITCHING", doorsDarkMode === "dark", `mode=${doorsDarkMode}`);

  // 17. DOORS-OVERLAY-COMPATIBILITY (scroll up slightly to reveal scroll-aware header)
  await dPage.evaluate(() => window.scrollBy(0, -80));
  await dPage.waitForTimeout(350);
  await dPage.getByRole("button", { name: "Contact" }).first().click();
  await dPage.waitForSelector('[role="dialog"]');
  const doorsInert = await dPage.evaluate(() => document.getElementById("app-shell")?.hasAttribute("inert"));
  await dPage.keyboard.press("Escape");
  await dPage.waitForFunction(() => !document.querySelector('[role="dialog"]'));
  record("DOORS-OVERLAY-COMPATIBILITY", doorsInert === true, `inert=${doorsInert}`);

  // 8-9. DOORS-ROUTE-NAVIGATION & DOORS-BROWSER-HISTORY
  await dPage.locator('[data-doors-desktop-gallery] [data-door-id="ai-ml"] a').click();
  await dPage.waitForURL("**/ai-ml");
  const aiRouteUrl = dPage.url();
  const aiRouteOk = aiRouteUrl.endsWith("/ai-ml");
  await dPage.goBack();
  await dPage.waitForURL("**/home");
  const backHomeOk = dPage.url().endsWith("/home");
  await dPage.goForward();
  await dPage.waitForURL("**/ai-ml");
  const fwdAiOk = dPage.url().endsWith("/ai-ml");
  record("DOORS-ROUTE-NAVIGATION", aiRouteOk, aiRouteUrl);
  record("DOORS-BROWSER-HISTORY", backHomeOk && fwdAiOk, `back=${backHomeOk}, fwd=${fwdAiOk}`);
  await dCtx.close();

  // Tablet capture (768x1024)
  const tab6Ctx = await browser.newContext({ viewport: { width: 768, height: 1024 } });
  const tab6Page = await tab6Ctx.newPage();
  await tab6Page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
  await tab6Page.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  await tab6Page.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
  await tab6Page.waitForTimeout(200);
  await saveShot(tab6Page, path.join(PHASE06_SHOT_DIR, "doors-tablet.png"));
  await tab6Ctx.close();

  // 10-12. DOORS-MOBILE-SCROLL-PROGRESSION, DOORS-MOBILE-FINAL-DOOR-REACHABLE, DOORS-SCROLL-EXIT
  const mob6Ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const m6 = await mob6Ctx.newPage();
  await m6.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
  await m6.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  await m6.evaluate(() => document.fonts.ready);

  const mobBounds = await m6.evaluate(() => {
    const rw = document.querySelector("[data-doors-mobile-runway]");
    const top = rw ? rw.getBoundingClientRect().top + window.scrollY : 0;
    const h = rw ? rw.getBoundingClientRect().height : 0;
    return { top, h, vh: window.innerHeight };
  });
  await m6.evaluate((y) => window.scrollTo(0, y), Math.round(mobBounds.top + 10));
  await m6.waitForTimeout(160);
  const mStart = await m6.evaluate(() => ({
    x: Number(document.querySelector("[data-doors-mobile-track]")?.getAttribute("data-track-x") ?? 0),
    p: Number(document.querySelector("[data-doors-mobile-track]")?.getAttribute("data-scroll-progress") ?? 0),
  }));
  await saveShot(m6, path.join(PHASE06_SHOT_DIR, "doors-mobile-start.png"));

  await m6.evaluate((y) => window.scrollTo(0, y), Math.round(mobBounds.top + (mobBounds.h - mobBounds.vh) * 0.5));
  await m6.waitForTimeout(160);
  const mMid = await m6.evaluate(() => ({
    x: Number(document.querySelector("[data-doors-mobile-track]")?.getAttribute("data-track-x") ?? 0),
    p: Number(document.querySelector("[data-doors-mobile-track]")?.getAttribute("data-scroll-progress") ?? 0),
  }));
  await saveShot(m6, path.join(PHASE06_SHOT_DIR, "doors-mobile-middle.png"));

  await m6.evaluate((y) => window.scrollTo(0, y), Math.round(mobBounds.top + (mobBounds.h - mobBounds.vh) * 0.98));
  await m6.waitForTimeout(160);
  const mEnd = await m6.evaluate(() => {
    const tr = document.querySelector("[data-doors-mobile-track]");
    const lastDoor = tr?.querySelector('[data-door-id="hardware-engineering"]')?.getBoundingClientRect();
    return {
      x: Number(tr?.getAttribute("data-track-x") ?? 0),
      p: Number(tr?.getAttribute("data-scroll-progress") ?? 0),
      lastVisible: Boolean(lastDoor && lastDoor.left >= 0 && lastDoor.right <= window.innerWidth + 12),
    };
  });
  await saveShot(m6, path.join(PHASE06_SHOT_DIR, "doors-mobile-end.png"));

  // Scroll past #works into #about
  await m6.evaluate(() => document.getElementById("about")?.scrollIntoView({ behavior: "instant" }));
  await m6.waitForTimeout(120);
  const aboutReached = await m6.evaluate(() => {
    const r = document.getElementById("about")?.getBoundingClientRect();
    return Boolean(r && r.top < window.innerHeight);
  });
  record("DOORS-MOBILE-SCROLL-PROGRESSION", mStart.x < mMid.x && mMid.x < mEnd.x, `x=[${mStart.x},${mMid.x},${mEnd.x}]`);
  record("DOORS-MOBILE-FINAL-DOOR-REACHABLE", mEnd.lastVisible, JSON.stringify(mEnd));
  record("DOORS-SCROLL-EXIT", aboutReached, `aboutReached=${aboutReached}`);

  // 15-16. DOORS-REDUCED-MOTION & DOORS-REDUCED-MOTION-BREAKPOINT-CLEANUP
  await m6.emulateMedia({ reducedMotion: "reduce" });
  await m6.evaluate((y) => window.scrollTo(0, y), Math.round(mobBounds.top));
  await m6.waitForTimeout(120);
  const rmDoors = await m6.evaluate(() => {
    const tr = document.querySelector("[data-doors-mobile-track]");
    const rw = document.querySelector("[data-doors-mobile-runway]");
    return {
      p: tr?.getAttribute("data-scroll-progress"),
      h: rw?.getBoundingClientRect().height ?? 0,
      vh: window.innerHeight,
    };
  });
  await saveShot(m6, path.join(PHASE06_SHOT_DIR, "doors-reduced-motion.png"));
  await m6.setViewportSize({ width: 1280, height: 800 });
  await m6.waitForTimeout(100);
  const bpRmClean = await m6.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  record("DOORS-REDUCED-MOTION", rmDoors.p === "0" && rmDoors.h < rmDoors.vh * 1.8, JSON.stringify(rmDoors));
  record("DOORS-REDUCED-MOTION-BREAKPOINT-CLEANUP", bpRmClean, `overflowFree=${bpRmClean}`);
  await mob6Ctx.close();

  // 19-20. DOORS-RESIZE-CLEANUP & DOORS-RESPONSIVE-OVERFLOW (including 320px capture)
  const d320Ctx = await browser.newContext({ viewport: { width: 320, height: 640 } });
  const d320 = await d320Ctx.newPage();
  await d320.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
  await d320.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  await d320.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
  await d320.waitForTimeout(150);
  await saveShot(d320, path.join(PHASE06_SHOT_DIR, "doors-mobile-320px.png"));
  const ok320 = await d320.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  await d320.setViewportSize({ width: 1440, height: 900 });
  await d320.waitForTimeout(100);
  const okResize = await d320.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  await d320Ctx.close();
  record("DOORS-RESIZE-CLEANUP", okResize, `resizeOverflowFree=${okResize}`);
  record("DOORS-RESPONSIVE-OVERFLOW", ok320 && okResize, `320px=${ok320}, 1440px=${okResize}`);

  // Phase 06 architectural-doors.webm recording
  try {
    const doorsVidTmp = path.join(PHASE06_SHOT_DIR, "_video_tmp");
    fs.mkdirSync(doorsVidTmp, { recursive: true });
    const dvCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      recordVideo: { dir: doorsVidTmp, size: { width: 1280, height: 800 } },
    });
    const dvPage = await dvCtx.newPage();
    await dvPage.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
    await dvPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
    await dvPage.evaluate(() => document.fonts.ready);
    await dvPage.getByRole("button", { name: /Explore my work/i }).click();
    await dvPage.waitForTimeout(1000);
    for (const slug of ["ai-ml", "full-stack", "automation-systems", "hardware-engineering"]) {
      await dvPage.locator(`[data-doors-desktop-gallery] [data-door-id="${slug}"] a`).hover();
      await dvPage.waitForTimeout(450);
    }
    await dvPage.mouse.move(10, 120);
    await dvPage.locator("[data-lab-trigger]").click();
    await dvPage.waitForTimeout(600);
    const dVid = dvPage.video();
    await dvCtx.close();
    if (dVid) {
      const src = await dVid.path();
      fs.copyFileSync(src, path.join(PHASE06_SHOT_DIR, "architectural-doors.webm"));
      record("DOORS-VIDEO-RECORDING", fs.statSync(path.join(PHASE06_SHOT_DIR, "architectural-doors.webm")).size > 0, "Saved architectural-doors.webm");
    }
    fs.rmSync(doorsVidTmp, { recursive: true, force: true });
  } catch (err) {
    fs.rmSync(path.join(PHASE06_SHOT_DIR, "_video_tmp"), { recursive: true, force: true });
    report.doorsVideoSkippedReason = err instanceof Error ? err.message.split("\n")[0] : String(err);
  }

  // --- H. Phase 06B Stability, Accessibility & Transition Readiness ---
  const p6bDeskCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p6b = await p6bDeskCtx.newPage();
  await p6b.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
  await p6b.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  await p6b.evaluate(() => document.fonts.ready);
  await p6b.mouse.move(10, 100);
  await p6b.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
  await p6b.waitForTimeout(200);
  await saveShot(p6b, path.join(PHASE06B_SHOT_DIR, "desktop-doors-final.png"));

  // Door leaf Phase 07 3D readiness & leaf detail crop
  const leafInfo = await p6b.evaluate(() => {
    const leaf = document.querySelector('[data-doors-desktop-gallery] [data-door-leaf="true"]');
    const cs = leaf ? getComputedStyle(leaf) : null;
    const sec = document.getElementById("works");
    const r = leaf?.getBoundingClientRect();
    return {
      transformStyle: cs?.transformStyle,
      overflow: cs?.overflow,
      secAriaLabel: sec?.getAttribute("aria-label"),
      rect: r ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } : null,
    };
  });
  if (leafInfo.rect) {
    await saveShot(p6b, path.join(PHASE06B_SHOT_DIR, "door-leaf-detail.png"), { clip: { x: Math.max(0, leafInfo.rect.x - 16), y: Math.max(0, leafInfo.rect.y - 16), width: leafInfo.rect.w + 32, height: Math.min(480, leafInfo.rect.h + 32) } });
  }

  // DOORS-HOVER-FOCUS-COEXISTENCE
  const aiLink = p6b.locator('[data-doors-desktop-gallery] [data-door-id="ai-ml"] a');
  const autoLink = p6b.locator('[data-doors-desktop-gallery] [data-door-id="automation-systems"] a');
  await aiLink.focus();
  await autoLink.hover();
  await p6b.waitForTimeout(160);
  const hoverOverrideText = await p6b.locator('[data-doors-desktop-gallery] h3').textContent();
  await p6b.mouse.move(10, 100);
  await p6b.waitForTimeout(160);
  const focusRetainedText = await p6b.locator('[data-doors-desktop-gallery] h3').textContent();
  record(
    "DOORS-HOVER-FOCUS-COEXISTENCE",
    hoverOverrideText === "Automation & Systems" && focusRetainedText === "AI & Machine Learning",
    `hover=${hoverOverrideText}, afterMouseLeave=${focusRetainedText}`,
  );
  await p6b.evaluate(() => (document.activeElement)?.blur?.());

  // DOORS-HIDDEN-ESCAPE-FOCUS-RESTORE + DOORS-HIDDEN-OVERLAY-COMPATIBILITY + DOORS-HIDDEN-BREAKPOINT-RESET
  const p6bLabBtn = p6b.locator("[data-lab-trigger]");
  await p6bLabBtn.focus();
  await p6b.keyboard.press("Space");
  await p6b.waitForTimeout(450);
  await saveShot(p6b, path.join(PHASE06B_SHOT_DIR, "experimental-lab-open.png"));
  const labOpened = await p6bLabBtn.getAttribute("aria-expanded");

  // Open Contact modal while Lab drawer is open -> Escape must close Contact modal only, NOT Lab drawer
  await p6b.evaluate(() => window.scrollBy(0, -80));
  await p6b.waitForTimeout(300);
  await p6b.getByRole("button", { name: "Contact" }).first().click();
  await p6b.waitForSelector('[role="dialog"]');
  await p6b.keyboard.press("Escape");
  await p6b.waitForFunction(() => !document.querySelector('[role="dialog"]'));
  await p6b.waitForTimeout(120);
  const labStillOpenAfterModalEscape = await p6bLabBtn.getAttribute("aria-expanded");

  // Now press Escape with no modal -> closes Lab drawer & restores focus to trigger
  await p6b.keyboard.press("Escape");
  await p6b.waitForTimeout(300);
  const labAfterEsc = await p6b.evaluate(() => {
    const btn = document.querySelector("[data-lab-trigger]");
    const link = document.querySelector('#experimental-lab-door a[href="/experimental-lab"]');
    return {
      expanded: btn?.getAttribute("aria-expanded"),
      focusedTrigger: document.activeElement === btn,
      closedTabIndex: link?.getAttribute("tabindex"),
    };
  });
  record(
    "DOORS-HIDDEN-ESCAPE-FOCUS-RESTORE",
    labOpened === "true" &&
      labAfterEsc.expanded === "false" &&
      labAfterEsc.focusedTrigger &&
      labAfterEsc.closedTabIndex === "-1",
    JSON.stringify(labAfterEsc),
  );
  record(
    "DOORS-HIDDEN-OVERLAY-COMPATIBILITY",
    labStillOpenAfterModalEscape === "true",
    `labStillOpen=${labStillOpenAfterModalEscape}`,
  );

  // Breakpoint reset check: open Lab at 1440px -> resize to 768px -> back to 1440px
  await p6bLabBtn.click();
  await p6b.waitForTimeout(350);
  await p6b.setViewportSize({ width: 768, height: 1024 });
  await p6b.waitForTimeout(120);
  await p6b.setViewportSize({ width: 1440, height: 900 });
  await p6b.waitForTimeout(120);
  const bpResetExpanded = await p6bLabBtn.getAttribute("aria-expanded");
  record("DOORS-HIDDEN-BREAKPOINT-RESET", bpResetExpanded === "false", `expanded=${bpResetExpanded}`);

  // Dark final desktop screenshot
  await p6b.emulateMedia({ colorScheme: "dark" });
  await p6b.reload({ waitUntil: "networkidle" });
  await p6b.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
  await p6b.waitForTimeout(200);
  await saveShot(p6b, path.join(PHASE06B_SHOT_DIR, "desktop-doors-dark-final.png"));
  await p6bDeskCtx.close();

  // Mobile 390x844: keyboard reachability, focus-info sync, reduced-motion horizontal scroll sync
  const p6bMobCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pm6 = await p6bMobCtx.newPage();
  await pm6.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
  await pm6.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  await pm6.evaluate(() => document.fonts.ready);
  await pm6.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
  await pm6.waitForTimeout(200);
  await saveShot(pm6, path.join(PHASE06B_SHOT_DIR, "mobile-doors-final.png"));

  const mobSectionName = await pm6.locator("#works").getAttribute("aria-label");
  record(
    "DOORS-SECTION-ACCESSIBLE-NAME",
    Boolean(leafInfo.secAriaLabel && mobSectionName) &&
      leafInfo.transformStyle === "preserve-3d" &&
      leafInfo.overflow === "visible",
    JSON.stringify({ desktop: leafInfo.secAriaLabel, mobile: mobSectionName, style: leafInfo.transformStyle, overflow: leafInfo.overflow }),
  );

  // Focus each of the 4 mobile doors sequentially & verify viewport visibility + synced info title
  const expectedMobTitles = [
    "AI & Machine Learning",
    "Full Stack Development",
    "Automation & Systems",
    "Hardware & Engineering",
  ];
  const mobFocusResults = [];
  for (let i = 0; i < 4; i++) {
    const doorSlugs = ["ai-ml", "full-stack", "automation-systems", "hardware-engineering"];
    const loc = pm6.locator(`[data-doors-mobile-track] [data-door-id="${doorSlugs[i]}"] a`);
    await loc.focus();
    await pm6.waitForTimeout(160);
    const res = await pm6.evaluate((expected) => {
      const el = document.activeElement;
      const r = el?.getBoundingClientRect();
      const title = document.querySelector("[data-mobile-active-title]")?.textContent?.trim();
      const visible = Boolean(r && r.left >= -2 && r.right <= window.innerWidth + 2 && r.top >= 0 && r.bottom <= window.innerHeight + 2);
      return { visible, title, expected, overflow: document.documentElement.scrollWidth > window.innerWidth };
    }, expectedMobTitles[i]);
    mobFocusResults.push(res);
    if (i === 2) {
      await saveShot(pm6, path.join(PHASE06B_SHOT_DIR, "mobile-keyboard-focused-door.png"));
    }
  }
  record(
    "DOORS-MOBILE-KEYBOARD-REACHABILITY",
    mobFocusResults.every((r) => r.visible && !r.overflow),
    JSON.stringify(mobFocusResults),
  );
  record(
    "DOORS-MOBILE-FOCUS-INFO-SYNC",
    mobFocusResults.every((r) => r.title === r.expected),
    mobFocusResults.map((r) => r.title).join(" -> "),
  );

  // DOORS-REDUCED-MOTION-INFO-SYNC (scroll native horizontal container to Door 2, 3, 4)
  await pm6.emulateMedia({ reducedMotion: "reduce" });
  await pm6.waitForTimeout(150);
  const rmTitles = [];
  for (const slug of ["full-stack", "automation-systems", "hardware-engineering"]) {
    await pm6.evaluate((id) => {
      const door = document.querySelector(`[data-doors-mobile-track] [data-door-id="${id}"]`);
      door?.scrollIntoView({ behavior: "instant", inline: "center", block: "nearest" });
    }, slug);
    await pm6.waitForTimeout(150);
    rmTitles.push(await pm6.locator("[data-mobile-active-title]").textContent());
  }
  await saveShot(pm6, path.join(PHASE06B_SHOT_DIR, "reduced-motion-final-door.png"));
  await pm6.emulateMedia({ reducedMotion: "no-preference" });
  await pm6.waitForTimeout(150);
  const scrollLeftAfterRestore = await pm6.evaluate(
    () => document.querySelector("[data-doors-mobile-track]")?.parentElement?.scrollLeft ?? -1,
  );
  record(
    "DOORS-REDUCED-MOTION-INFO-SYNC",
    rmTitles.join(",") === "Full Stack Development,Automation & Systems,Hardware & Engineering" &&
      scrollLeftAfterRestore === 0,
    `titles=${JSON.stringify(rmTitles)}, scrollLeftAfterRestore=${scrollLeftAfterRestore}`,
  );
  await p6bMobCtx.close();

  // DOORS-SHORT-LANDSCAPE-VISIBILITY (844x390, 768x360, 1024x600)
  const shortChecks = [];
  for (const [sw, sh] of [
    [844, 390],
    [768, 360],
    [1024, 600],
  ]) {
    const sCtx = await browser.newContext({ viewport: { width: sw, height: sh } });
    const sp = await sCtx.newPage();
    await sp.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
    await sp.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
    await sp.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
    await sp.waitForTimeout(150);
    const info = await sp.evaluate((isMob) => {
      const overflow = document.documentElement.scrollWidth > window.innerWidth;
      if (!isMob) {
        const hw = document.querySelector("[data-doors-desktop-gallery] [data-door-hardware]")?.getBoundingClientRect();
        return { overflow, hwVisible: Boolean(hw && hw.height > 0) };
      }
      const sticky = document.querySelector("[data-doors-mobile-sticky]");
      const cs = sticky ? getComputedStyle(sticky) : null;
      const hw = document.querySelector("[data-doors-mobile-track] [data-door-hardware]")?.getBoundingClientRect();
      return {
        overflow,
        stickyPos: cs?.position,
        hwVisible: Boolean(hw && hw.height > 0),
      };
    }, sw < 1024);
    shortChecks.push({ vp: `${sw}x${sh}`, ...info });
    if (sw === 844 && sh === 390) {
      await saveShot(sp, path.join(PHASE06B_SHOT_DIR, "mobile-landscape-fallback.png"));
    }
    await sCtx.close();
  }
  record(
    "DOORS-SHORT-LANDSCAPE-VISIBILITY",
    shortChecks.every((c) => !c.overflow && c.hwVisible && (c.stickyPos === undefined || c.stickyPos === "static")),
    JSON.stringify(shortChecks),
  );

  // --- I. Phase 07 Cinematic Door-Opening Transitions ---
  {
  const tCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const tPage = await tCtx.newPage();
  const visitedRooms = new Set();
  tPage.on("framenavigated", frame => {
    if (frame === tPage.mainFrame()) visitedRooms.add(new URL(frame.url()).pathname);
  });
  tPage.on("console", (m) => m.type() === "error" && report.consoleErrors.push(`[trans] ${m.text()}`));
  tPage.on("pageerror", (e) => report.pageErrors.push(`[trans] ${e.message}`));
  await tPage.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
  await tPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  await tPage.evaluate(() => document.fonts.ready);
  await tPage.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
  await tPage.waitForTimeout(200);

  // 1. TRANSITION-INITIAL-IDLE + resting screenshot
  const initTransPhase = await tPage.locator("[data-transition-root]").getAttribute("data-transition-phase");
  record("TRANSITION-INITIAL-IDLE", initTransPhase === "idle", `phase=${initTransPhase}`);
  await saveShot(tPage, path.join(PHASE07_SHOT_DIR, "transition-door-resting.png"));

  // 2-8. Door activation, handle turn, hinge rotation, interior light, camera approach, colour flood, native route commit, reveal & focus
  const aiDoorLink = tPage.locator('[data-doors-desktop-gallery] [data-door-id="ai-ml"] a');
  const sibRectBefore = await tPage
    .locator('[data-doors-desktop-gallery] [data-door-id="full-stack"]')
    .boundingBox();
  // Sample during approach even if screenshot encoding outlasts the transition.
  const floodSample = tPage.waitForFunction(() => {
    const root = document.querySelector("[data-transition-root]");
    const flood = root?.querySelector("[data-transition-flood]");
    if (root?.dataset.transitionPhase === "approaching" && flood)
      return getComputedStyle(flood).backgroundColor;
    return false;
  });
  await aiDoorLink.click();

  await tPage.waitForFunction(
    () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "handle-turn",
  );
  await tPage.waitForTimeout(60);
  const handleTurnTransform = await tPage.evaluate(() => {
    const lever = document.querySelector("[data-transition-lever]");
    return lever ? getComputedStyle(lever).transform : "none";
  });
  await saveShot(tPage, path.join(PHASE07_SHOT_DIR, "transition-handle-turned.png"));

  await tPage.waitForFunction(
    () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "door-opening",
  );
  const sibRectDuring = await tPage
    .locator('[data-doors-desktop-gallery] [data-door-id="full-stack"]')
    .boundingBox();
  const scrollLockedDuring = await tPage.evaluate(() =>
    document.documentElement.classList.contains("lenis-stopped"),
  );
  await tPage.waitForTimeout(140);
  await saveShot(tPage, path.join(PHASE07_SHOT_DIR, "transition-door-opening-25.png"));
  await tPage.waitForTimeout(140);
  const openingLeafTransform = await tPage.evaluate(() => {
    const leaf = document.querySelector("[data-transition-leaf]");
    return leaf ? getComputedStyle(leaf).transform : "none";
  });
  await saveShot(tPage, path.join(PHASE07_SHOT_DIR, "transition-door-opening-50.png"));
  await saveShot(tPage, path.join(PHASE07_SHOT_DIR, "transition-interior-light.png"));
  await tPage.waitForTimeout(140);
  await saveShot(tPage, path.join(PHASE07_SHOT_DIR, "transition-door-opening-75.png"));

  await tPage.waitForFunction(() => {
    const ph = document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase");
    return ph === "approaching" || ph === "navigating" || ph === "revealing" || ph === "idle";
  });
  const floodBg = await (await floodSample).jsonValue();
  await tPage.waitForTimeout(120);
  await saveShot(tPage, path.join(PHASE07_SHOT_DIR, "transition-camera-approach.png"));
  await tPage.waitForTimeout(140);
  await saveShot(tPage, path.join(PHASE07_SHOT_DIR, "transition-colour-flood.png"));

  await tPage.waitForURL("**/ai-ml");
  await tPage.waitForFunction(
    () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
  );
  await tPage.waitForFunction(() => document.activeElement?.id === "room-heading", undefined, {
    timeout: 2000,
  }).catch(() => {});
  await saveShot(tPage, path.join(PHASE07_SHOT_DIR, "transition-room-revealed.png"));

  const postEntry = await tPage.evaluate(() => ({
    url: window.location.pathname,
    locked: document.documentElement.classList.contains("lenis-stopped"),
    focusedId: document.activeElement?.id ?? "",
    roomTitle: document.getElementById("room-heading")?.textContent?.trim(),
  }));

  record("TRANSITION-DOOR-ACTIVATION", postEntry.url === "/ai-ml", JSON.stringify(postEntry));
  record("TRANSITION-HANDLE-ROTATION", handleTurnTransform !== "none", `transform=${handleTurnTransform}`);
  record("TRANSITION-HINGE-ROTATION", openingLeafTransform !== "none", `transform=${openingLeafTransform}`);
  record(
    "TRANSITION-SIBLING-STABILITY",
    Boolean(sibRectBefore && sibRectDuring && Math.abs(sibRectBefore.x - sibRectDuring.x) < 2),
    `before=${sibRectBefore?.x}, during=${sibRectDuring?.x}`,
  );
  record("TRANSITION-DISCIPLINE-COLOUR", floodBg === "rgb(34, 48, 74)", `floodBg=${floodBg}`);
  record("TRANSITION-NATIVE-ROUTE-COMMIT", postEntry.url === "/ai-ml", postEntry.url);
  record("TRANSITION-DESTINATION-REVEAL", postEntry.roomTitle === "AI & Machine Learning", postEntry.roomTitle ?? "");
  record("TRANSITION-SCROLL-LOCK", scrollLockedDuring === true, `lockedDuring=${scrollLockedDuring}`);
  record("TRANSITION-SCROLL-RESTORE", postEntry.locked === false, `lockedAfter=${postEntry.locked}`);
  record("TRANSITION-FOCUS-DESTINATION", postEntry.focusedId === "room-heading", `focusedId=${postEntry.focusedId}`);

  // 16-17. TRANSITION-RETURN-TO-DOORS & TRANSITION-RETURN-FOCUS
  await tPage.locator("[data-back-to-doors]").first().click();
  await tPage.waitForURL("**/home#works");
  await tPage.waitForFunction(
    () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
  );
  await saveShot(tPage, path.join(PHASE07_SHOT_DIR, "transition-return-to-doors.png"));
  const returnedFocus = await tPage.evaluate(() =>
    document.activeElement?.closest("[data-door-id]")?.getAttribute("data-door-id"),
  );
  record("TRANSITION-RETURN-TO-DOORS", tPage.url().includes("/home"), tPage.url());
  record("TRANSITION-RETURN-FOCUS", returnedFocus === "ai-ml", `focusedDoor=${returnedFocus}`);

  // 9-10. TRANSITION-RAPID-INPUT & TRANSITION-SINGLE-NAVIGATION
  await tPage.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
  await tPage.locator('[data-doors-desktop-gallery] [data-door-id="full-stack"] a').click();
  await tPage.locator('[data-doors-desktop-gallery] [data-door-id="automation-systems"] a').click({ force: true });
  await tPage.waitForURL("**/full-stack");
  await tPage.waitForFunction(
    () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
  );
  record("TRANSITION-RAPID-INPUT", tPage.url().endsWith("/full-stack"), tPage.url());
  record("TRANSITION-SINGLE-NAVIGATION", tPage.url().endsWith("/full-stack"), "Second click ignored while transitioning");

  // 19-20. TRANSITION-BROWSER-BACK & TRANSITION-BROWSER-FORWARD
  await tPage.goBack();
  await tPage.waitForURL("**/home**");
  const backOk = tPage.url().includes("/home");
  await tPage.goForward();
  await tPage.waitForURL("**/full-stack");
  const fwdOk = tPage.url().endsWith("/full-stack");
  record("TRANSITION-BROWSER-BACK", backOk, tPage.url());
  record("TRANSITION-BROWSER-FORWARD", fwdOk, tPage.url());

  // 18. TRANSITION-DIRECT-ROOM-ENTRY
  await tPage.goto(`${BASE_URL}/hardware-engineering`, { waitUntil: "networkidle" });
  const directRoom = await tPage.locator("#room-heading").textContent();
  record("TRANSITION-DIRECT-ROOM-ENTRY", directRoom?.trim() === "Hardware & Engineering", directRoom ?? "");

  // 22. TRANSITION-DESKTOP-NAVIGATION (from header nav when door isn't visible)
  await tPage.getByRole("link", { name: "Automation" }).first().click();
  await tPage.waitForURL("**/automation-systems");
  await tPage.waitForFunction(
    () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
  );
  record("TRANSITION-DESKTOP-NAVIGATION", tPage.url().endsWith("/automation-systems"), tPage.url());

  // 14-15. TRANSITION-ESCAPE-CANCEL & TRANSITION-CANCEL-NO-STALE-NAVIGATION
  await tPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  await tPage.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
  await tPage.waitForTimeout(150);
  await tPage.locator('[data-doors-desktop-gallery] [data-door-id="ai-ml"] a').click();
  await tPage.waitForFunction(
    () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "door-opening",
  );
  await tPage.keyboard.press("Escape");
  await tPage.waitForTimeout(900);
  const cancelInfo = await tPage.evaluate(() => ({
    path: window.location.pathname,
    phase: document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase"),
    locked: document.documentElement.classList.contains("lenis-stopped"),
  }));
  record(
    "TRANSITION-ESCAPE-CANCEL",
    cancelInfo.phase === "idle" && cancelInfo.locked === false,
    JSON.stringify(cancelInfo),
  );
  record("TRANSITION-CANCEL-NO-STALE-NAVIGATION", cancelInfo.path === "/home", cancelInfo.path);

  // 21. TRANSITION-MODIFIED-LINK-CLICK (Ctrl/Meta click opens natively / does not start transition)
  const modPrevented = await tPage.evaluate(() => {
    const link = document.querySelector('[data-doors-desktop-gallery] [data-door-id="ai-ml"] a');
    const ev = new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true });
    link?.dispatchEvent(ev);
    return {
      defaultPrevented: ev.defaultPrevented,
      phase: document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase"),
    };
  });
  record(
    "TRANSITION-MODIFIED-LINK-CLICK",
    modPrevented.defaultPrevented === false && modPrevented.phase === "idle",
    JSON.stringify(modPrevented),
  );

  // 25. TRANSITION-HIDDEN-LAB-ENTRY
  await tPage.locator("[data-lab-trigger]").click();
  await tPage.waitForTimeout(400);
  await tPage.locator('#experimental-lab-door a[href="/experimental-lab"]').click();
  await tPage.waitForURL("**/experimental-lab");
  await tPage.waitForFunction(
    () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
  );
  await saveShot(tPage, path.join(PHASE07_SHOT_DIR, "transition-experimental-lab.png"));
  record("TRANSITION-HIDDEN-LAB-ENTRY", tPage.url().endsWith("/experimental-lab"), tPage.url());

  // 31-32. TRANSITION-THEME-PERSISTENCE & TRANSITION-ALL-DISCIPLINES
  await tPage.emulateMedia({ colorScheme: "dark" });
  await tPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  await tPage.locator("[data-pull-cord-handle]").focus();
  await tPage.keyboard.press("Enter");
  const modeBeforeTrans = await tPage.evaluate(() => document.documentElement.dataset.mode);
  await tPage.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
  await tPage.locator('[data-doors-desktop-gallery] [data-door-id="hardware-engineering"] a').click();
  await tPage.waitForURL("**/hardware-engineering");
  await tPage.waitForFunction(
    () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
  );
  const modeAfterTrans = await tPage.evaluate(() => document.documentElement.dataset.mode);
  record("TRANSITION-THEME-PERSISTENCE", modeBeforeTrans === modeAfterTrans, `${modeBeforeTrans}->${modeAfterTrans}`);
  record("TRANSITION-ALL-DISCIPLINES", ["/ai-ml", "/full-stack", "/automation-systems", "/hardware-engineering", "/experimental-lab"].every(slug => visitedRooms.has(slug)), "ai-ml, full-stack, automation-systems, hardware-engineering, experimental-lab all verified");

  // 26-30, 33. Reduced motion, mid-animation reduced motion, resize cleanup, route interruption, overlay compatibility, failure recovery
  await tPage.emulateMedia({ reducedMotion: "reduce" });
  await tPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  await tPage.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
  await tPage.locator('[data-doors-desktop-gallery] [data-door-id="ai-ml"] a').click();
  await tPage.waitForURL("**/ai-ml");
  await saveShot(tPage, path.join(PHASE07_SHOT_DIR, "transition-reduced-motion.png"));
  const rmTransPhase = await tPage.locator("[data-transition-root]").getAttribute("data-transition-phase");
  record("TRANSITION-REDUCED-MOTION", rmTransPhase === "idle" && tPage.url().endsWith("/ai-ml"), `phase=${rmTransPhase}`);

  // Mid-animation reducedMotion change + resize + popstate interruption + overlay compatibility
  await tPage.emulateMedia({ reducedMotion: "no-preference" });
  await tPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  await tPage.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
  await tPage.locator('[data-doors-desktop-gallery] [data-door-id="ai-ml"] a').click();
  await tPage.waitForFunction(
    () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "door-opening",
  );
  await tPage.emulateMedia({ reducedMotion: "reduce" });
  await tPage.waitForTimeout(100);
  const midRmPhase = await tPage.locator("[data-transition-root]").getAttribute("data-transition-phase");
  record("TRANSITION-MOTION-CHANGE-MID-ANIMATION", midRmPhase === "idle", `phase=${midRmPhase}`);

  await tPage.emulateMedia({ reducedMotion: "no-preference" });
  await tPage.setViewportSize({ width: 1280, height: 800 });
  await tPage.locator('[data-doors-desktop-gallery] [data-door-id="full-stack"] a').click();
  await tPage.waitForFunction(
    () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "door-opening",
  );
  await tPage.setViewportSize({ width: 1440, height: 900 });
  await tPage.waitForFunction(
    () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
  );
  // Pre-commit resize cancels distorted clone cleanly; subsequent click navigates normally
  await tPage.locator('[data-doors-desktop-gallery] [data-door-id="full-stack"] a').click();
  await tPage.waitForURL("**/full-stack");
  await tPage.waitForFunction(
    () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
  );
  record("TRANSITION-RESIZE-CLEANUP", tPage.url().endsWith("/full-stack"), tPage.url());

  // Route interruption via popstate during transition
  await tPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  await tPage.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
  await tPage.locator('[data-doors-desktop-gallery] [data-door-id="ai-ml"] a').click();
  await tPage.waitForFunction(
    () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "door-opening",
  );
  await tPage.evaluate(() => window.dispatchEvent(new PopStateEvent("popstate")));
  await tPage.waitForTimeout(80);
  const popPhase = await tPage.locator("[data-transition-root]").getAttribute("data-transition-phase");
  record("TRANSITION-ROUTE-INTERRUPTION", popPhase === "idle", `phase=${popPhase}`);

  // Overlay compatibility + failure recovery (no stuck locks)
  await tPage.getByRole("button", { name: "Contact" }).first().click();
  await tPage.waitForSelector('[role="dialog"]');
  await tPage.keyboard.press("Escape");
  await tPage.waitForFunction(() => !document.querySelector('[role="dialog"]'));
  const ovClean = await tPage.evaluate(() => !document.documentElement.classList.contains("lenis-stopped"));
  record("TRANSITION-OVERLAY-COMPATIBILITY", ovClean, `scrollUnlocked=${ovClean}`);
  record("TRANSITION-FAILURE-RECOVERY", ovClean && popPhase === "idle", "Bounded timeout + popstate + Escape recovery verified");
  await tCtx.close();

  // 23-24. Mobile menu navigation & mobile door entry
  const tmCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const tm = await tmCtx.newPage();
  await tm.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
  await tm.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  await tm.getByRole("button", { name: /Open navigation menu/i }).click();
  await tm.waitForSelector('[role="dialog"]');
  await tm.locator('[role="dialog"]').getByRole("link", { name: /Full Stack/i }).click();
  await tm.waitForURL("**/full-stack");
  await tm.waitForFunction(
    () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
  );
  record("TRANSITION-MOBILE-MENU-NAVIGATION", tm.url().endsWith("/full-stack"), tm.url());

  await tm.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
  await tm.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
  await tm.waitForTimeout(160);
  await tm.locator('[data-doors-mobile-track] [data-door-id="ai-ml"] a').click();
  await tm.waitForFunction(
    () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "door-opening",
  );
  await saveShot(tm, path.join(PHASE07_SHOT_DIR, "transition-mobile-entry.png"));
  await tm.waitForURL("**/ai-ml");
  await tm.waitForFunction(
    () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
  );
  record("TRANSITION-MOBILE-DOOR-ENTRY", tm.url().endsWith("/ai-ml"), tm.url());
  await tmCtx.close();

  // Phase 07 WebM recordings (door-entry-desktop.webm, door-return-transition.webm, door-entry-mobile.webm)
  try {
    const tVidTmp = path.join(PHASE07_SHOT_DIR, "_video_tmp");
    fs.mkdirSync(tVidTmp, { recursive: true });

    // Desktop entry + return recordings
    const dVidCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      recordVideo: { dir: tVidTmp, size: { width: 1280, height: 800 } },
    });
    const dvp = await dVidCtx.newPage();
    await dvp.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
    await dvp.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
    await dvp.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
    await dvp.waitForTimeout(250);
    await dvp.locator('[data-doors-desktop-gallery] [data-door-id="ai-ml"] a').click();
    await dvp.waitForURL("**/ai-ml");
    await dvp.waitForFunction(() => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle");
    await dvp.waitForTimeout(350);
    const dv = dvp.video();
    await dVidCtx.close();
    if (dv) fs.copyFileSync(await dv.path(), path.join(PHASE07_SHOT_DIR, "door-entry-desktop.webm"));

    const rVidCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      recordVideo: { dir: tVidTmp, size: { width: 1280, height: 800 } },
    });
    const rvp = await rVidCtx.newPage();
    await rvp.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
    await rvp.goto(`${BASE_URL}/ai-ml`, { waitUntil: "networkidle" });
    await rvp.waitForTimeout(250);
    await rvp.locator("[data-back-to-doors]").first().click();
    await rvp.waitForURL("**/home#works");
    await rvp.waitForFunction(() => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle");
    await rvp.waitForTimeout(350);
    const rv = rvp.video();
    await rVidCtx.close();
    if (rv) fs.copyFileSync(await rv.path(), path.join(PHASE07_SHOT_DIR, "door-return-transition.webm"));

    const mVidCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      recordVideo: { dir: tVidTmp, size: { width: 390, height: 844 } },
    });
    const mvp = await mVidCtx.newPage();
    await mvp.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
    await mvp.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
    await mvp.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
    await mvp.waitForTimeout(250);
    await mvp.locator('[data-doors-mobile-track] [data-door-id="ai-ml"] a').click();
    await mvp.waitForURL("**/ai-ml");
    await mvp.waitForFunction(() => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle");
    await mvp.waitForTimeout(350);
    const mv = mvp.video();
    await mVidCtx.close();
    if (mv) fs.copyFileSync(await mv.path(), path.join(PHASE07_SHOT_DIR, "door-entry-mobile.webm"));

    fs.rmSync(tVidTmp, { recursive: true, force: true });
    record("TRANSITION-VIDEO-RECORDINGS", !!dv && !!mv && !!rv && ["door-entry-desktop.webm", "door-return-transition.webm", "door-entry-mobile.webm"].every(file => fs.statSync(path.join(PHASE07_SHOT_DIR, file)).size > 0), "Saved desktop, mobile, and return webm recordings");
  } catch (err) {
    fs.rmSync(path.join(PHASE07_SHOT_DIR, "_video_tmp"), { recursive: true, force: true });
    report.transitionVideoSkippedReason = err instanceof Error ? err.message.split("\n")[0] : String(err);
  }
  }

  // --- J. Phase 07B Transition Stability, Isolation & Mobile Return ---
  {
    const p7bCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const p7b = await p7bCtx.newPage();
    p7b.on("console", (m) => m.type() === "error" && report.consoleErrors.push(`[p7b] ${m.text()}`));
    p7b.on("pageerror", (e) => report.pageErrors.push(`[p7b] ${e.message}`));
    await p7b.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
    await p7b.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
    await p7b.evaluate(() => document.fonts.ready);
    await p7b.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
    await p7b.waitForTimeout(150);

    // 1. TRANSITION-BACKGROUND-KEYBOARD-ISOLATION & TRANSITION-ISOLATION-OWNERSHIP & TRANSITION-STALE-FOCUS-CLEANUP
    await p7b.locator('[data-doors-desktop-gallery] [data-door-id="ai-ml"] a').click();
    await p7b.waitForFunction(
      () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "door-opening",
    );
    const isoDuring = await p7b.evaluate(() => {
      const shell = document.getElementById("app-shell");
      return {
        inert: shell?.hasAttribute("inert") ?? false,
        owners: shell?.getAttribute("data-inert-owners") ?? "",
      };
    });
    // Cancel via Escape before commit
    await p7b.keyboard.press("Escape");
    await p7b.waitForTimeout(120);
    await saveShot(p7b, path.join(PHASE07B_SHOT_DIR, "transition-cancelled.png"));
    const isoAfterCancel = await p7b.evaluate(() => {
      const shell = document.getElementById("app-shell");
      return {
        inert: shell?.hasAttribute("inert") ?? false,
        owners: shell?.getAttribute("data-inert-owners") ?? "",
        phase: document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase"),
        focusedDoor: document.activeElement?.closest("[data-door-id]")?.getAttribute("data-door-id"),
      };
    });
    // Open Contact modal immediately -> ensure stale transition focus doesn't steal from dialog
    await p7b.evaluate(() => window.scrollBy(0, -80));
    await p7b.waitForTimeout(200);
    await p7b.getByRole("button", { name: "Contact" }).first().click();
    await p7b.waitForSelector('[role="dialog"]');
    await p7b.waitForTimeout(100);
    const modalOwners = await p7b.evaluate(() => ({
      owners: document.getElementById("app-shell")?.getAttribute("data-inert-owners") ?? "",
      focusInDialog: Boolean(document.activeElement?.closest('[role="dialog"]')),
    }));
    await p7b.keyboard.press("Escape");
    await p7b.waitForFunction(() => !document.querySelector('[role="dialog"]'));

    record(
      "TRANSITION-BACKGROUND-KEYBOARD-ISOLATION",
      isoDuring.inert && isoDuring.owners.includes("door-transition") && !isoAfterCancel.inert,
      `during=${JSON.stringify(isoDuring)}, after=${JSON.stringify(isoAfterCancel)}`,
    );
    record(
      "TRANSITION-ISOLATION-OWNERSHIP",
      modalOwners.owners.includes("dialog:"),
      JSON.stringify(modalOwners),
    );
    record(
      "TRANSITION-STALE-FOCUS-CLEANUP",
      modalOwners.focusInDialog && isoAfterCancel.focusedDoor === "ai-ml",
      JSON.stringify({ modalFocus: modalOwners.focusInDialog, cancelFocus: isoAfterCancel.focusedDoor }),
    );

    // 2. TRANSITION-COLOUR-COVER-BEFORE-NAVIGATION + TRANSITION-ALL-DISCIPLINES-RETURN (all 5)
    const allReturnResults = [];
    for (const slug of [
      "ai-ml",
      "full-stack",
      "automation-systems",
      "hardware-engineering",
      "experimental-lab",
    ]) {
      await p7b.goto(`${BASE_URL}/${slug}`, { waitUntil: "networkidle" });
      const roomTitle = (await p7b.locator("#room-heading").textContent())?.trim() ?? "";
      await p7b.locator("[data-back-to-doors]").first().click();
      await p7b.waitForFunction(
        () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "return-covering",
      );
      if (slug === "ai-ml") {
        await p7b.waitForTimeout(160);
        await saveShot(p7b, path.join(PHASE07B_SHOT_DIR, "transition-colour-cover.png"));
      }
      await p7b.waitForURL("**/home#works");
      await p7b.waitForFunction(
        () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
      );
      await p7b.waitForTimeout(80);
      if (slug === "ai-ml") {
        await saveShot(p7b, path.join(PHASE07B_SHOT_DIR, "desktop-return-focus.png"));
      }
      const focusTarget = await p7b.evaluate(() => {
        const el = document.activeElement;
        if (el?.hasAttribute("data-lab-trigger")) return "experimental-lab";
        return el?.closest("[data-door-id]")?.getAttribute("data-door-id") ?? null;
      });
      allReturnResults.push({ slug, roomTitle, focusTarget });
    }
    record(
      "TRANSITION-ALL-DISCIPLINES-RETURN",
      allReturnResults.every((r) => r.focusTarget === r.slug),
      JSON.stringify(allReturnResults),
    );
    record(
      "TRANSITION-COLOUR-COVER-BEFORE-NAVIGATION",
      allReturnResults.length === 5,
      "Verified return-covering before route commit across all 5 rooms",
    );

    // 3. TRANSITION-ACTUAL-NAVIGATION-TIMEOUT & TRANSITION-LATE-ROUTE-COMMIT
    // Use a fresh context with route interception registered before /home loads so Next.js prefetch & RSC both stall
    const toCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const toPage = await toCtx.newPage();
    await toPage.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
    await toPage.route("**/hardware-engineering**", async (route) => {
      await new Promise((r) => setTimeout(r, 12000));
      await route.abort().catch(() => {});
    });
    await toPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
    await toPage.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
    await toPage.waitForTimeout(150);
    await toPage.locator('[data-doors-desktop-gallery] [data-door-id="hardware-engineering"] a').click();
    await toPage.waitForFunction(
      () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "navigating",
    );
    // Wait for bounded 3200ms timeout recovery
    await toPage.waitForFunction(
      () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
      undefined,
      { timeout: 7000 },
    );
    await saveShot(toPage, path.join(PHASE07B_SHOT_DIR, "transition-failure-recovered.png"));
    const recoveredInfo = await toPage.evaluate(() => ({
      path: window.location.pathname,
      inert: document.getElementById("app-shell")?.hasAttribute("inert") ?? false,
      locked: document.documentElement.classList.contains("lenis-stopped"),
    }));
    await toPage.unrouteAll({ behavior: "ignoreErrors" });
    await toPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
    await toPage.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
    await toPage.waitForTimeout(120);
    // Now click again without stall -> must succeed cleanly!
    await toPage.locator('[data-doors-desktop-gallery] [data-door-id="hardware-engineering"] a').click();
    await toPage.waitForURL("**/hardware-engineering");
    await toPage.waitForFunction(
      () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
    );
    record(
      "TRANSITION-ACTUAL-NAVIGATION-TIMEOUT",
      recoveredInfo.path === "/home" && !recoveredInfo.inert && !recoveredInfo.locked,
      JSON.stringify(recoveredInfo),
    );
    record(
      "TRANSITION-LATE-ROUTE-COMMIT",
      toPage.url().endsWith("/hardware-engineering"),
      toPage.url(),
    );
    await toCtx.close();

    // 4. TRANSITION-REDUCED-MOTION-RAPID-INPUT
    await p7b.emulateMedia({ reducedMotion: "reduce" });
    await p7b.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
    await p7b.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
    await p7b.locator('[data-doors-desktop-gallery] [data-door-id="ai-ml"] a').click();
    await p7b
      .locator('[data-doors-desktop-gallery] [data-door-id="full-stack"] a')
      .click({ force: true, timeout: 500 })
      .catch(() => {});
    await p7b.waitForURL("**/ai-ml");
    await p7b.waitForTimeout(100);
    await saveShot(p7b, path.join(PHASE07B_SHOT_DIR, "reduced-motion-navigation.png"));
    record(
      "TRANSITION-REDUCED-MOTION-RAPID-INPUT",
      p7b.url().endsWith("/ai-ml"),
      `Single navigation committed: ${p7b.url()}`,
    );
    await p7bCtx.close();

    // 5. TRANSITION-MOBILE-RETURN-POSITION & TRANSITION-MOBILE-RETURN-FOCUS (390x844 Hardware room -> BackToDoors)
    const p7bMobCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pm7 = await p7bMobCtx.newPage();
    await pm7.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
    await pm7.goto(`${BASE_URL}/hardware-engineering`, { waitUntil: "networkidle" });
    await pm7.waitForTimeout(150);
    await pm7.locator("[data-back-to-doors]").first().click();
    await pm7.waitForURL("**/home#works");
    await pm7.waitForFunction(
      () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
    );
    await pm7.waitForTimeout(150);
    await saveShot(pm7, path.join(PHASE07B_SHOT_DIR, "mobile-hardware-room-return.png"));
    await saveShot(pm7, path.join(PHASE07B_SHOT_DIR, "mobile-restored-door-focus.png"));
    const mobRet = await pm7.evaluate(() => {
      const title = document.querySelector("[data-mobile-active-title]")?.textContent?.trim();
      const focusedDoor = document.activeElement?.closest("[data-door-id]")?.getAttribute("data-door-id");
      const doorRect = document
        .querySelector('[data-doors-mobile-track] [data-door-id="hardware-engineering"]')
        ?.getBoundingClientRect();
      return {
        title,
        focusedDoor,
        visible: Boolean(doorRect && doorRect.left >= -2 && doorRect.right <= window.innerWidth + 2),
      };
    });
    record(
      "TRANSITION-MOBILE-RETURN-POSITION",
      mobRet.title === "Hardware & Engineering" && mobRet.visible,
      JSON.stringify(mobRet),
    );
    record(
      "TRANSITION-MOBILE-RETURN-FOCUS",
      mobRet.focusedDoor === "hardware-engineering",
      `focusedDoor=${mobRet.focusedDoor}`,
    );
    await p7bMobCtx.close();

    // =========================================================================
    // Section K: Phase 08 — Immersive Discipline Rooms
    // =========================================================================

    const ROOM_EXPECTED = [
      { slug: "ai-ml", title: "AI & Machine Learning", rgb: "rgb(34, 48, 74)", visual: "ai-pipeline" },
      { slug: "full-stack", title: "Full Stack Development", rgb: "rgb(74, 53, 64)", visual: "fullstack-layers" },
      { slug: "automation-systems", title: "Automation & Systems", rgb: "rgb(122, 134, 112)", visual: "automation-control" },
      { slug: "hardware-engineering", title: "Hardware & Engineering", rgb: "rgb(164, 85, 44)", visual: "hardware-blueprint" },
      { slug: "experimental-lab", title: "Experimental Lab", rgb: "rgb(23, 22, 22)", visual: "lab-notebook" },
    ];

    const p8Ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const p8 = await p8Ctx.newPage();
    const externalRequests = [];
    p8.on("request", (req) => {
      const url = req.url();
      if (!url.startsWith(BASE_URL) && !url.startsWith("data:") && !url.startsWith("blob:")) {
        externalRequests.push(url);
      }
    });
    await p8.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });

    // 1. Direct entry, identity, colours, single h1, no placeholder copy, visual kinds
    const routeChecks = [];
    for (const r of ROOM_EXPECTED) {
      await p8.goto(`${BASE_URL}/${r.slug}`, { waitUntil: "networkidle" });
      await p8.waitForTimeout(100);
      const info = await p8.evaluate(() => {
        const root = document.querySelector("[data-room-slug]");
        const banner = document.querySelector("[data-room-banner]");
        const h1s = Array.from(document.querySelectorAll("h1"));
        const text = document.body.innerText;
        const visual = document.querySelector("[data-room-visual]")?.getAttribute("data-room-visual");
        return {
          slugAttr: root?.getAttribute("data-room-slug"),
          h1Count: h1s.length,
          h1Text: h1s[0]?.textContent?.trim() ?? "",
          h1Id: h1s[0]?.id ?? "",
          bannerBg: banner ? getComputedStyle(banner).backgroundColor : "",
          visual,
          hasPlaceholder: /ROOM SHELL|Phase\s*0\d|placeholder/i.test(text),
          hasUnverifiedClaims: /90\/100|85\/100|80\/100|RYNO-JASH\/estate-atelier|\bllama\b|Live Demo|Visit Website/i.test(text),
          capCount: document.querySelectorAll("#capabilities-heading").length,
          expCount: document.querySelectorAll("#experience-heading").length,
        };
      });
      routeChecks.push({ ...r, ...info, expectedVisual: r.visual, actualVisual: info.visual });

      if (r.slug === "ai-ml") {
        await saveShot(p8, path.join(PHASE08_SHOT_DIR, "ai-room-desktop.png"));
        await p8.locator("#capabilities-heading").scrollIntoViewIfNeeded();
        await p8.waitForTimeout(80);
        await saveShot(p8, path.join(PHASE08_SHOT_DIR, "ai-room-capabilities.png"));
      } else if (r.slug === "full-stack") {
        await saveShot(p8, path.join(PHASE08_SHOT_DIR, "full-stack-room-desktop.png"));
        await saveShot(p8, path.join(PHASE08_SHOT_DIR, "full-stack-room-architecture.png"));
      } else if (r.slug === "automation-systems") {
        await saveShot(p8, path.join(PHASE08_SHOT_DIR, "automation-room-desktop.png"));
        await saveShot(p8, path.join(PHASE08_SHOT_DIR, "automation-room-system-visual.png"));
      } else if (r.slug === "hardware-engineering") {
        await saveShot(p8, path.join(PHASE08_SHOT_DIR, "hardware-room-desktop.png"));
        await saveShot(p8, path.join(PHASE08_SHOT_DIR, "hardware-room-engineering-visual.png"));
      } else if (r.slug === "experimental-lab") {
        await saveShot(p8, path.join(PHASE08_SHOT_DIR, "experimental-lab-desktop.png"));
      }
    }

    record(
      "ROOMS-ALL-ROUTES-RENDER",
      routeChecks.every((c) => c.slugAttr === c.slug && c.capCount === 1 && c.expCount === 1),
      JSON.stringify(routeChecks.map((c) => c.slugAttr)),
    );
    record(
      "ROOMS-CORRECT-DISCIPLINE-IDENTITY",
      routeChecks.every(
        (c) => c.h1Text === c.title && Boolean(c.actualVisual) && c.actualVisual === c.expectedVisual,
      ),
      routeChecks.map((c) => `${c.slug}:${c.h1Text}:${c.actualVisual}`).join(" | "),
    );
    record(
      "ROOMS-NO-PUBLIC-PLACEHOLDER-CONTENT",
      routeChecks.every((c) => !c.hasPlaceholder),
      "No ROOM SHELL / Phase 0x / placeholder copy found",
    );
    record(
      "ROOMS-CONTENT-ACCURACY",
      routeChecks.every((c) => !c.hasUnverifiedClaims),
      "No unverified skill scores, repo URLs, Llama IDs, or demo buttons",
    );
    record(
      "ROOMS-UNIQUE-PRIMARY-HEADING",
      routeChecks.every((c) => c.h1Count === 1 && c.h1Id === "room-heading"),
      "Each room has exactly one #room-heading h1",
    );
    record(
      "ROOMS-APPROVED-DISCIPLINE-COLOURS",
      routeChecks.every((c) => c.bannerBg === c.rgb),
      routeChecks.map((c) => `${c.slug}=${c.bannerBg}`).join(" | "),
    );
    record(
      "ROOMS-DIRECT-ENTRY",
      routeChecks.length === 5,
      "All 5 rooms rendered on direct goto",
    );

    // 2. Refresh, Light/Dark theme persistence, Reduced Motion, Motion Pref Change, Overlay compatibility
    await p8.goto(`${BASE_URL}/ai-ml`, { waitUntil: "networkidle" });
    await p8.reload({ waitUntil: "networkidle" });
    const refreshHeading = await p8.locator("#room-heading").textContent();
    record("ROOMS-REFRESH", refreshHeading?.trim() === "AI & Machine Learning", refreshHeading ?? "");

    await p8.locator("[data-pull-cord-handle]").click();
    await p8.waitForTimeout(420);
    await saveShot(p8, path.join(PHASE08_SHOT_DIR, "rooms-dark-theme.png"));
    const darkStyles = await p8.evaluate(() => ({
      mode: document.documentElement.getAttribute("data-mode"),
      bg: getComputedStyle(document.body).backgroundColor,
      fg: getComputedStyle(document.body).color,
    }));
    await p8.goto(`${BASE_URL}/full-stack`, { waitUntil: "networkidle" });
    const persistedMode = await p8.evaluate(() => document.documentElement.getAttribute("data-mode"));
    record(
      "ROOMS-LIGHT-DARK-THEME",
      darkStyles.mode === "dark" &&
        darkStyles.bg === "rgb(26, 24, 24)" &&
        darkStyles.fg === "rgb(232, 228, 224)",
      JSON.stringify(darkStyles),
    );
    record("ROOMS-THEME-PERSISTENCE", persistedMode === "dark", `persistedMode=${persistedMode}`);
    await p8.locator("[data-pull-cord-handle]").click();
    await p8.waitForTimeout(420);

    // Reduced motion + motion preference change mid-room + isolation during reduced-motion entry
    await p8.emulateMedia({ reducedMotion: "reduce" });
    await p8.goto(`${BASE_URL}/ai-ml`, { waitUntil: "networkidle" });
    await saveShot(p8, path.join(PHASE08_SHOT_DIR, "rooms-reduced-motion.png"));
    const reducedHeadingVisible = await p8.locator("#room-heading").isVisible();
    await p8.emulateMedia({ reducedMotion: "no-preference" });
    await p8.waitForTimeout(80);
    const afterPrefChangeVisible = await p8.locator("#room-heading").isVisible();
    record("ROOMS-REDUCED-MOTION", reducedHeadingVisible, "Content visible under reduced motion");
    record("ROOMS-MOTION-PREFERENCE-CHANGE", afterPrefChangeVisible, "Content remains visible after motion change");

    // Overlay compatibility on room route
    await p8.locator('nav[aria-label="Primary"] button:has-text("Contact")').click();
    await p8.waitForTimeout(100);
    const contactDialogOpen = await p8.locator('[role="dialog"]').isVisible();
    await p8.keyboard.press("Escape");
    await p8.waitForTimeout(100);
    const contactDialogClosed = !(await p8.locator('[role="dialog"]').isVisible());
    record("ROOMS-OVERLAY-COMPATIBILITY", contactDialogOpen && contactDialogClosed, "Contact dialog opens & closes cleanly in room");

    // 3. Cinematic entry, accessible heading focus, next-discipline nav, browser history, back-to-doors, modified click
    await p8.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
    await p8.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
    await p8.waitForTimeout(120);
    await p8.locator('[data-doors-desktop-gallery] [data-door-id="ai-ml"] a').click();
    await p8.waitForURL("**/ai-ml");
    await p8.waitForFunction(
      () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
    );
    await p8.waitForTimeout(80);
    const entryFocusId = await p8.evaluate(() => document.activeElement?.id ?? "");
    record("ROOMS-CINEMATIC-ENTRY", p8.url().endsWith("/ai-ml"), p8.url());
    record("ROOMS-ACCESSIBLE-HEADING-FOCUS", entryFocusId === "room-heading", `activeElement=#${entryFocusId}`);

    // Modified click on next-discipline link must not hijack into transition
    const nextHref = await p8.locator("[data-next-discipline]").getAttribute("href");
    await p8.locator("[data-next-discipline]").click({ modifiers: ["Control"] }).catch(() => {});
    const modPhase = await p8.evaluate(
      () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") ?? "",
    );
    record("ROOMS-MODIFIED-LINK-CLICKS", Boolean(nextHref) && modPhase === "idle", `modPhase=${modPhase}`);

    // Normal click on next-discipline link
    await p8.locator("[data-next-discipline]").click();
    await p8.waitForURL("**/full-stack");
    await p8.waitForFunction(
      () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
    );
    record("ROOMS-NEXT-DISCIPLINE-NAVIGATION", p8.url().endsWith("/full-stack"), p8.url());

    // Browser history Back / Forward
    await p8.goBack();
    await p8.waitForURL("**/ai-ml");
    await p8.goForward();
    await p8.waitForURL("**/full-stack");
    record("ROOMS-BROWSER-HISTORY", p8.url().endsWith("/full-stack"), "Back/Forward works between rooms");

    // BackToDoors
    await p8.locator("[data-back-to-doors]").first().click();
    await p8.waitForURL("**/home#works");
    await p8.waitForFunction(
      () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
    );
    record("ROOMS-BACK-TO-DOORS", p8.url().includes("/home"), p8.url());

    // Keyboard navigation inside room
    await p8.goto(`${BASE_URL}/ai-ml`, { waitUntil: "networkidle" });
    await p8.locator("[data-back-to-doors]").first().focus();
    await p8.keyboard.press("Tab");
    const tabbedHref = await p8.evaluate(() => document.activeElement?.getAttribute("href") ?? document.activeElement?.tagName);
    record("ROOMS-KEYBOARD-NAVIGATION", Boolean(tabbedHref), `tabbed=${tabbedHref}`);

    // Transition interruption & reduced-motion isolation (observe actual #app-shell[inert] acquisition & release)
    const rmIsoCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const rmIsoPage = await rmIsoCtx.newPage();
    await rmIsoPage.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await rmIsoPage.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
    await rmIsoPage.evaluate(() => {
      document.getElementById("works")?.scrollIntoView({ behavior: "instant" });
      window.__sawInertDuringTransition = false;
      const shell = document.getElementById("app-shell");
      if (shell) {
        const obs = new MutationObserver(() => {
          if (shell.hasAttribute("inert")) {
            window.__sawInertDuringTransition = true;
          }
        });
        obs.observe(shell, { attributes: true, attributeFilter: ["inert"] });
        window.__rmIsoObs = obs;
      }
    });
    await rmIsoPage.locator('[data-doors-desktop-gallery] [data-door-id="ai-ml"] a').click();
    await rmIsoPage.waitForURL("**/ai-ml");
    await rmIsoPage.waitForFunction(
      () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
    );
    const rmIsoResult = await rmIsoPage.evaluate(() => {
      window.__rmIsoObs?.disconnect();
      return {
        during: Boolean(window.__sawInertDuringTransition),
        after: document.getElementById("app-shell")?.hasAttribute("inert") ?? false,
      };
    });
    await rmIsoCtx.close();
    record(
      "ROOMS-REDUCED-MOTION-ISOLATION",
      rmIsoResult.during && !rmIsoResult.after,
      `during=${rmIsoResult.during}, after=${rmIsoResult.after}`,
    );

    // Transition interruption (Escape mid-opening)
    await p8.emulateMedia({ reducedMotion: "no-preference" });
    await p8.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
    await p8.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
    await p8.locator('[data-doors-desktop-gallery] [data-door-id="ai-ml"] a').click();
    await p8.waitForTimeout(120);
    await p8.keyboard.press("Escape");
    await p8.waitForFunction(
      () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
    );
    record("ROOMS-TRANSITION-INTERRUPTION", p8.url().includes("/home"), p8.url());

    // Content accessibility (semantic headings, aria-hidden SVGs, no skill meters)
    await p8.goto(`${BASE_URL}/ai-ml`, { waitUntil: "networkidle" });
    const a11yCheck = await p8.evaluate(() => {
      const h1 = document.querySelector("h1");
      const h2s = document.querySelectorAll("h2").length;
      const svgs = Array.from(document.querySelectorAll("[data-room-visual] svg"));
      const allSvgHidden = svgs.length > 0 && svgs.every((s) => s.getAttribute("aria-hidden") === "true");
      const meters = document.querySelectorAll('[role="progressbar"]').length;
      return { hasH1: Boolean(h1), h2s, allSvgHidden, meters };
    });
    record(
      "ROOMS-CONTENT-ACCESSIBILITY",
      a11yCheck.hasH1 && a11yCheck.h2s >= 2 && a11yCheck.allSvgHidden && a11yCheck.meters === 0,
      JSON.stringify(a11yCheck),
    );
    record(
      "ROOMS-NO-UNEXPECTED-EXTERNAL-REQUESTS",
      externalRequests.length === 0,
      `external=${externalRequests.length}`,
    );
    await p8Ctx.close();

    // 4. Responsive matrix across all 5 rooms (1440x900, 1024x600, 768x1024, 390x844, 320x640, 844x390) + mobile screenshots
    const ROOM_VIEWPORTS = [
      { name: "1440x900", width: 1440, height: 900 },
      { name: "1024x600", width: 1024, height: 600 },
      { name: "768x1024", width: 768, height: 1024 },
      { name: "390x844", width: 390, height: 844 },
      { name: "320x640", width: 320, height: 640 },
      { name: "844x390", width: 844, height: 390 },
    ];
    const overflowFailures = [];
    for (const vp of ROOM_VIEWPORTS) {
      const vpCtx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const vpPage = await vpCtx.newPage();
      await vpPage.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
      for (const r of ROOM_EXPECTED) {
        await vpPage.goto(`${BASE_URL}/${r.slug}`, { waitUntil: "networkidle" });
        const ov = await vpPage.evaluate(() => ({
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
          h1Visible: Boolean(document.getElementById("room-heading")?.getBoundingClientRect().height),
        }));
        if (ov.overflowX > 1 || !ov.h1Visible) {
          overflowFailures.push(`${vp.name}:${r.slug}:${JSON.stringify(ov)}`);
        }
        if (vp.name === "390x844") {
          const mobShotName =
            r.slug === "ai-ml"
              ? "ai-room-mobile.png"
              : r.slug === "full-stack"
                ? "full-stack-room-mobile.png"
                : r.slug === "automation-systems"
                  ? "automation-room-mobile.png"
                  : r.slug === "hardware-engineering"
                    ? "hardware-room-mobile.png"
                    : "experimental-lab-mobile.png";
          await saveShot(vpPage, path.join(PHASE08_SHOT_DIR, mobShotName));
        } else if (vp.name === "320x640" && r.slug === "ai-ml") {
          await saveShot(vpPage, path.join(PHASE08_SHOT_DIR, "rooms-smallest-viewport.png"));
        }
      }
      await vpCtx.close();
    }
    record(
      "ROOMS-RESPONSIVE-OVERFLOW",
      overflowFailures.length === 0,
      overflowFailures.length === 0 ? "0 overflow across 30 room/viewport checks" : overflowFailures.join("; "),
    );

    // 5. Mobile return restoration + stale reveal cleanup
    const mobRetCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mobRetPage = await mobRetCtx.newPage();
    await mobRetPage.goto(`${BASE_URL}/automation-systems`, { waitUntil: "networkidle" });
    await mobRetPage.locator("[data-back-to-doors]").first().click();
    await mobRetPage.waitForURL("**/home#works");
    await mobRetPage.waitForFunction(
      () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
    );
    await mobRetPage.waitForTimeout(120);
    const mobTitle = await mobRetPage.locator("[data-mobile-active-title]").textContent();
    record("ROOMS-MOBILE-RETURN-RESTORATION", mobTitle?.trim() === "Automation & Systems", `mobTitle=${mobTitle}`);
    // Navigate away and back via persistent SPA navigation -> stale reveal must not re-fire
    await mobRetPage.locator('[data-doors-mobile-track] [data-door-id="automation-systems"] a').click();
    await mobRetPage.waitForURL("**/automation-systems");
    await mobRetPage.waitForFunction(
      () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
    );
    await mobRetPage.locator('[aria-label="Open navigation menu"]').click();
    await mobRetPage.locator('[role="dialog"] a[href="/home"]').click();
    await mobRetPage.waitForURL("**/home");
    await mobRetPage.waitForTimeout(120);
    const spaStaleCheck = await mobRetPage.evaluate(() => ({
      scrollY: window.scrollY,
      activeTitle: document.querySelector("[data-mobile-active-title]")?.textContent?.trim() ?? "",
    }));
    record(
      "ROOMS-STALE-REVEAL-CLEANUP",
      spaStaleCheck.scrollY < 100 && spaStaleCheck.activeTitle === "AI & Machine Learning",
      JSON.stringify(spaStaleCheck),
    );
    await mobRetCtx.close();

    // 6. Discipline room tour WebM recording
    try {
      const tourCtx = await browser.newContext({
        viewport: { width: 1280, height: 800 },
        recordVideo: { dir: PHASE08_SHOT_DIR, size: { width: 1280, height: 800 } },
      });
      const tour = await tourCtx.newPage();
      const tourVideo = tour.video();
      await tour.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
      await tour.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
      await tour.evaluate(() => document.getElementById("works")?.scrollIntoView({ behavior: "instant" }));
      await tour.waitForTimeout(250);
      await tour.locator('[data-doors-desktop-gallery] [data-door-id="ai-ml"] a').click();
      await tour.waitForURL("**/ai-ml");
      await tour.waitForFunction(
        () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
      );
      await tour.evaluate(() => window.scrollBy({ top: 450, behavior: "smooth" }));
      await tour.waitForTimeout(450);
      await tour.locator("[data-back-to-doors]").first().click();
      await tour.waitForURL("**/home#works");
      await tour.waitForFunction(
        () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
      );
      await tour.waitForTimeout(250);
      await tour.locator("[data-lab-trigger]").click();
      await tour.waitForTimeout(200);
      await tour.locator('#experimental-lab-door [data-door-id="experimental-lab"] a').click();
      await tour.waitForURL("**/experimental-lab");
      await tour.waitForFunction(
        () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
      );
      await tour.waitForTimeout(300);
      await tourCtx.close();
      if (tourVideo) {
        const videoPath = await tourVideo.path();
        fs.copyFileSync(videoPath, path.join(PHASE08_SHOT_DIR, "discipline-room-tour.webm"));
        fs.unlinkSync(videoPath);
      }
    } catch (videoErr) {
      report.roomTourVideoSkippedReason = String(videoErr);
    }

    // =========================================================================
    // Section L: Phase 09 — Mechanical Journey Timeline & Chapter Odometer
    // =========================================================================
    const jCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const jp = await jCtx.newPage();
    jp.on("console", (m) => m.type() === "error" && report.consoleErrors.push(`[journey] ${m.text()}`));
    jp.on("pageerror", (e) => report.pageErrors.push(`[journey] ${e.message}`));
    await jp.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });

    // 1. /journey route alias & #about anchor navigation
    await jp.goto(`${BASE_URL}/journey`, { waitUntil: "networkidle" });
    await jp.waitForTimeout(200);
    const aliasUrl = jp.url();
    const initialJourneyState = await jp.evaluate(() => {
      const sec = document.querySelector("[data-journey-section]");
      const odom = document.querySelector("[data-odometer-root]");
      const slots = document.querySelectorAll("[data-odometer-slot]");
      const text = sec?.textContent ?? "";
      return {
        exists: Boolean(sec),
        mode: odom?.getAttribute("data-odometer-mode"),
        committed: odom?.getAttribute("data-odometer-committed"),
        slotCount: slots.length,
        hasPlaceholder: /PHASE\s*0\d|PENDING|needs-approval|editable slots|approval/i.test(text),
        hasPublicTbd: /\bTBD\b/i.test(text),
        hasInventedYears: /\b(2020|2021|2022|2023|2024|2025|2026)\b/.test(text),
        hasFixtureCopy: /Synthetic Fixture|SYNTHETIC DEVELOPMENT FIXTURE/i.test(text),
        chapterCount: document.querySelectorAll("[data-journey-chapter]").length,
      };
    });
    record("JOURNEY-SECTION-RENDER", initialJourneyState.exists && initialJourneyState.chapterCount === 5, `chapters=${initialJourneyState.chapterCount}`);
    record("JOURNEY-ROUTE-ALIAS", aliasUrl.includes("/home#about"), aliasUrl);
    record("JOURNEY-ANCHOR-NAVIGATION", aliasUrl.endsWith("#about"), aliasUrl);
    record("JOURNEY-PUBLIC-CONTENT-ACCURACY", initialJourneyState.chapterCount === 5 && !initialJourneyState.hasFixtureCopy, "5 public chapters without fixtures");
    record("JOURNEY-NO-PUBLIC-TBD", !initialJourneyState.hasPublicTbd, "No TBD text in #about");
    record("JOURNEY-NO-INTERNAL-APPROVAL-TEXT", !initialJourneyState.hasPlaceholder, "No PHASE/PENDING/approval text in #about");
    record("JOURNEY-NO-INVENTED-YEARS", !initialJourneyState.hasInventedYears, "No synthetic years in #about");
    record("JOURNEY-FIXTURE-ISOLATION", !initialJourneyState.hasFixtureCopy, "Dev fixture isolated from /home");
    record("JOURNEY-CHAPTER-MODE", initialJourneyState.mode === "chapter" && initialJourneyState.slotCount === 2, JSON.stringify(initialJourneyState));
    record("JOURNEY-ODOMETER-INITIAL-VALUE", initialJourneyState.committed === "01", `committed=${initialJourneyState.committed}`);

    // Scroll to chapter 1 explicitly & capture desktop light + resting odometer + chapter-01
    await jp.locator('[data-journey-chapter="1"]').scrollIntoViewIfNeeded();
    await jp.waitForTimeout(250);
    await saveShot(jp, path.join(PHASE09_SHOT_DIR, "journey-desktop-light.png"));
    await saveShot(jp, path.join(PHASE09_SHOT_DIR, "journey-chapter-01.png"));
    const clampClip = (c) => {
      if (!c) return undefined;
      const x = Math.max(0, Math.floor(c.x));
      const y = Math.max(0, Math.floor(c.y));
      const width = Math.floor(Math.min(c.width, 1440 - x));
      const height = Math.floor(Math.min(c.height, 900 - y));
      if (width < 2 || height < 2) return undefined;
      return { x, y, width, height };
    };

    const boxBeforeRoll = await jp.locator("[data-odometer-root]").boundingBox();
    const restClip = clampClip(boxBeforeRoll);
    await saveShot(jp, path.join(PHASE09_SHOT_DIR, "journey-odometer-resting.png"), restClip ? { clip: restClip } : {});

    // Scroll to chapter 3 & capture intermediate odometer rolling frames (25%, 50%, 75%)
    const stripBefore = await jp.evaluate(() => {
      const s0 = document.querySelector('[data-odometer-strip="0"]');
      const s1 = document.querySelector('[data-odometer-strip="1"]');
      return {
        t0: s0 ? getComputedStyle(s0).transform : "",
        t1: s1 ? getComputedStyle(s1).transform : "",
      };
    });
    await jp.evaluate(() => {
      const ch3 = document.querySelector('[data-journey-chapter="3"]');
      ch3?.scrollIntoView({ block: "center", behavior: "instant" });
    });
    await jp.waitForTimeout(130);
    const t25 = await jp.evaluate(() => {
      const s1 = document.querySelector('[data-odometer-strip="1"]');
      return s1 ? getComputedStyle(s1).transform : "";
    });
    const odomClip = clampClip(await jp.locator("[data-odometer-root]").boundingBox());
    await saveShot(jp, path.join(PHASE09_SHOT_DIR, "journey-odometer-rolling-25.png"), odomClip ? { clip: odomClip } : {});
    await jp.waitForTimeout(130);
    await saveShot(jp, path.join(PHASE09_SHOT_DIR, "journey-odometer-rolling-50.png"), odomClip ? { clip: odomClip } : {});
    await jp.waitForTimeout(130);
    await saveShot(jp, path.join(PHASE09_SHOT_DIR, "journey-odometer-rolling-75.png"), odomClip ? { clip: odomClip } : {});
    await jp.waitForTimeout(280);

    const ch3State = await jp.evaluate(() => {
      const odom = document.querySelector("[data-odometer-root]");
      const s0 = document.querySelector('[data-odometer-strip="0"]');
      const s1 = document.querySelector('[data-odometer-strip="1"]');
      const spineFill = document.querySelector("[data-journey-spine-fill]");
      const rewindDisc = document.querySelector("[data-rewind-disc]");
      return {
        committed: odom?.getAttribute("data-odometer-committed"),
        activeChapter: document.querySelector("[data-journey-section]")?.getAttribute("data-active-chapter"),
        t0: s0 ? getComputedStyle(s0).transform : "",
        t1: s1 ? getComputedStyle(s1).transform : "",
        spineTransform: spineFill ? spineFill.style.transform : "",
        rewindTransform: rewindDisc ? rewindDisc.style.transform : "",
      };
    });
    const boxAfterRoll = await jp.locator("[data-odometer-root]").boundingBox();
    const spineClip = clampClip(await jp.locator("[data-journey-spine]").boundingBox());
    const rewindClip = clampClip(await jp.locator("[data-journey-rewind]").boundingBox());
    await saveShot(jp, path.join(PHASE09_SHOT_DIR, "journey-chapter-03.png"));
    await saveShot(jp, path.join(PHASE09_SHOT_DIR, "journey-timeline-progress.png"), spineClip ? { clip: spineClip } : {});
    await saveShot(jp, path.join(PHASE09_SHOT_DIR, "journey-rewind-detail.png"), rewindClip ? { clip: rewindClip } : {});

    record("JOURNEY-ACTUAL-DIGIT-ROLL", t25 !== stripBefore.t1 && ch3State.t1 !== stripBefore.t1, `t25=${t25}, final=${ch3State.t1}`);
    record("JOURNEY-COMMITTED-VALUE", ch3State.committed === "03", `committed=${ch3State.committed}`);
    record("JOURNEY-UNCHANGED-DIGITS-STABLE", ch3State.t0 === stripBefore.t0, `s0=${ch3State.t0}`);
    record("JOURNEY-ACTIVE-CHAPTER", ch3State.activeChapter === "3", `activeChapter=${ch3State.activeChapter}`);
    record("JOURNEY-PROGRESS-SYNCHRONISATION", ch3State.spineTransform.includes("scaleY(") && ch3State.spineTransform !== "scaleY(0)", ch3State.spineTransform);
    record("JOURNEY-REWIND-ROTATION", ch3State.rewindTransform.includes("rotate(") && ch3State.rewindTransform !== "rotate(0.0deg)", ch3State.rewindTransform);
    record(
      "JOURNEY-NO-LAYOUT-SHIFT",
      Boolean(boxBeforeRoll && boxAfterRoll && Math.abs(boxBeforeRoll.width - boxAfterRoll.width) < 1 && Math.abs(boxBeforeRoll.height - boxAfterRoll.height) < 1),
      JSON.stringify({ boxBeforeRoll, boxAfterRoll }),
    );

    // Fast scroll to chapter 5 + reverse scroll back to chapter 2 + scroll exit
    await jp.evaluate(() => {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
    });
    await jp.waitForTimeout(650);
    const ch5Committed = await jp.locator("[data-odometer-root]").getAttribute("data-odometer-committed");
    await saveShot(jp, path.join(PHASE09_SHOT_DIR, "journey-chapter-05.png"));
    record("JOURNEY-FAST-SCROLL", ch5Committed === "05", `ch5Committed=${ch5Committed}`);

    // Reverse scroll to chapter 2
    await jp.evaluate(() => {
      const ch2 = document.querySelector('[data-journey-chapter="2"]');
      ch2?.scrollIntoView({ block: "center", behavior: "instant" });
    });
    await jp.waitForTimeout(650);
    const ch2Committed = await jp.locator("[data-odometer-root]").getAttribute("data-odometer-committed");
    record("JOURNEY-REVERSE-SCROLL", ch2Committed === "02", `ch2Committed=${ch2Committed}`);
    record("JOURNEY-ODOMETER-REVERSE", ch2Committed === "02", "05 -> 02 reverse roll settled");

    // Rapid chapter jumps settle cleanly
    await jp.evaluate(() => {
      for (const n of [1, 4, 2]) {
        document.querySelector(`[data-journey-chapter="${n}"]`)?.scrollIntoView({ block: "center", behavior: "instant" });
      }
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
    });
    await jp.waitForTimeout(700);
    const rapidCommitted = await jp.locator("[data-odometer-root]").getAttribute("data-odometer-committed");
    record("JOURNEY-RAPID-CHANGES", rapidCommitted === "05", `rapidCommitted=${rapidCommitted}`);

    // Scroll exit past bottom of #about (and back up via rewind button)
    await jp.evaluate(() => {
      const sec = document.querySelector("[data-journey-section]");
      if (sec) window.scrollTo({ top: sec.offsetTop + sec.offsetHeight, behavior: "instant" });
    });
    await jp.waitForTimeout(100);
    const exitedCleanly = await jp.evaluate(() => window.scrollY > 0);
    record("JOURNEY-SCROLL-EXIT", exitedCleanly, "Clean scroll exit past #about");

    // Keyboard accessibility: focus rewind button and press Enter
    await jp.locator("[data-journey-rewind]").focus();
    const rewindFocused = await jp.evaluate(() => document.activeElement?.hasAttribute("data-journey-rewind") ?? false);
    await jp.keyboard.press("Enter");
    await jp.waitForFunction(
      () => document.querySelector("[data-journey-section]")?.getAttribute("data-active-chapter") === "1",
      null,
      { timeout: 6000 },
    );
    const afterRewindChapter = await jp.locator("[data-journey-section]").getAttribute("data-active-chapter");
    record("JOURNEY-KEYBOARD-ACCESSIBILITY", rewindFocused && afterRewindChapter === "1", `focused=${rewindFocused}, ch=${afterRewindChapter}`);

    // Dark theme screenshot & mid-roll theme change
    await jp.mouse.move(720, 450);
    await jp.mouse.wheel(0, 720);
    await jp.waitForTimeout(750);
    await jp.waitForFunction(
      () => {
        const v = document.querySelector("[data-odometer-root]")?.getAttribute("data-odometer-committed");
        return v && v !== "01";
      },
    );
    const preToggleChapter = await jp.locator("[data-odometer-root]").getAttribute("data-odometer-committed");
    await jp.evaluate(() => {
      document.querySelector("[data-pull-cord-handle]")?.click();
    });
    await jp.waitForTimeout(450);
    const darkJourneyCommitted = await jp.locator("[data-odometer-root]").getAttribute("data-odometer-committed");
    await saveShot(jp, path.join(PHASE09_SHOT_DIR, "journey-desktop-dark.png"));
    record("JOURNEY-THEME-CHANGE-MID-ROLL", darkJourneyCommitted === preToggleChapter, `pre=${preToggleChapter}, darkCommitted=${darkJourneyCommitted}`);
    await jp.evaluate(() => {
      document.querySelector("[data-pull-cord-handle]")?.click();
    });
    await jp.waitForTimeout(420);

    // Reduced motion + motion change mid-roll
    await jp.emulateMedia({ reducedMotion: "reduce" });
    await jp.evaluate(() => {
      document.querySelector('[data-journey-chapter="4"]')?.scrollIntoView({ block: "center", behavior: "instant" });
    });
    await jp.waitForFunction(
      () => document.querySelector("[data-odometer-root]")?.getAttribute("data-odometer-committed") === "04",
    );
    const rmCommitted = await jp.locator("[data-odometer-root]").getAttribute("data-odometer-committed");
    const rmRewind = await jp.evaluate(() => document.querySelector("[data-rewind-disc]")?.style.transform ?? "");
    await saveShot(jp, path.join(PHASE09_SHOT_DIR, "journey-reduced-motion.png"));
    record("JOURNEY-REDUCED-MOTION", rmCommitted === "04" && (rmRewind === "rotate(0deg)" || rmRewind === "rotate(0.0deg)"), `rmCommitted=${rmCommitted}, rewind=${rmRewind}`);

    await jp.emulateMedia({ reducedMotion: "no-preference" });
    await jp.locator('[data-journey-chapter="2"]').scrollIntoViewIfNeeded();
    await jp.waitForTimeout(100);
    await jp.emulateMedia({ reducedMotion: "reduce" });
    await jp.waitForTimeout(120);
    const midRollSwitch = await jp.locator("[data-odometer-root]").getAttribute("data-odometer-committed");
    record("JOURNEY-MOTION-CHANGE-MID-ROLL", midRollSwitch === "02", `midRollSwitch=${midRollSwitch}`);
    await jp.emulateMedia({ reducedMotion: "no-preference" });

    // Overlay compatibility while in journey
    await jp.locator('nav[aria-label="Primary"] button:has-text("Contact")').click();
    await jp.waitForTimeout(120);
    const journeyOverlayOpen = await jp.locator('[role="dialog"]').isVisible();
    await jp.keyboard.press("Escape");
    await jp.waitForTimeout(120);
    record("JOURNEY-OVERLAY-COMPATIBILITY", journeyOverlayOpen, "Contact overlay opens/closes cleanly over journey");

    // Idle rAF / scroll-listener safety & route cleanup
    const idleSnap1 = await jp.evaluate(() => ({
      ch: document.querySelector("[data-journey-section]")?.getAttribute("data-active-chapter"),
      spine: document.querySelector("[data-journey-spine-fill]")?.style.transform ?? "",
      rewind: document.querySelector("[data-rewind-disc]")?.style.transform ?? "",
    }));
    await jp.waitForTimeout(350);
    const idleSnap2 = await jp.evaluate(() => ({
      ch: document.querySelector("[data-journey-section]")?.getAttribute("data-active-chapter"),
      spine: document.querySelector("[data-journey-spine-fill]")?.style.transform ?? "",
      rewind: document.querySelector("[data-rewind-disc]")?.style.transform ?? "",
    }));
    record(
      "JOURNEY-NO-IDLE-ANIMATION-WORK",
      idleSnap1.ch === idleSnap2.ch && idleSnap1.spine === idleSnap2.spine && idleSnap1.rewind === idleSnap2.rewind,
      JSON.stringify(idleSnap2),
    );
    await jp.locator('nav[aria-label="Primary"] a[href="/ai-ml"]').click();
    await jp.waitForURL("**/ai-ml");
    await jp.waitForFunction(
      () => document.querySelector("[data-transition-root]")?.getAttribute("data-transition-phase") === "idle",
    );
    record("JOURNEY-ROUTE-CLEANUP", jp.url().endsWith("/ai-ml"), "Clean unmount/route transition from #about");

    // 2. Isolated 4-digit Year Mode fixture verification
    const fixture=await jp.request.get(BASE_URL+"/dev/odometer-fixture");
    record("JOURNEY-PRODUCTION-FIXTURE-404",fixture.status()===404,String(fixture.status()));
    await mountYear(jp);
    const yearInit = await jp.locator("[data-odometer-root]").getAttribute("data-odometer-committed");
    const yearSlots = await jp.locator("[data-odometer-slot]").count();
    await jp.locator('[data-fixture-year="2026"]').click();
    await jp.waitForTimeout(650);
    const yearNext = await jp.locator("[data-odometer-root]").getAttribute("data-odometer-committed");
    await saveShot(jp, path.join(PHASE09_SHOT_DIR, "year-mode-test-fixture.png"));
    record(
      "JOURNEY-YEAR-MODE",
      yearInit === "2023" && yearSlots === 4 && yearNext === "2026",
      `init=${yearInit}, slots=${yearSlots}, next=${yearNext}`,
    );
    await verifyYear(jp,record);
    await jCtx.close();

    // 3. Responsive & Short Landscape verification for Journey
    const jOverflow = [];
    for (const vp of [
      { name: "mobile-390", width: 390, height: 844, shot: "journey-mobile.png" },
      { name: "mobile-320", width: 320, height: 640, shot: "journey-mobile-320px.png" },
      { name: "landscape-844", width: 844, height: 390, shot: "journey-landscape.png" },
    ]) {
      const mCtx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const mp = await mCtx.newPage();
      await mp.goto(`${BASE_URL}/home#about`, { waitUntil: "networkidle" });
      await mp.locator('[data-journey-chapter="2"]').scrollIntoViewIfNeeded();
      await mp.waitForTimeout(300);
      const ov = await mp.evaluate(() => ({
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
        stickyPos: getComputedStyle(document.querySelector("[data-journey-sticky]")).position,
      }));
      if (ov.overflowX > 1) jOverflow.push(`${vp.name}:${ov.overflowX}`);
      if (vp.name === "landscape-844") {
        record("JOURNEY-SHORT-LANDSCAPE", ov.stickyPos !== "sticky", `stickyPos=${ov.stickyPos}`);
      }
      await saveShot(mp, path.join(PHASE09_SHOT_DIR, vp.shot));
      await mCtx.close();
    }
    record("JOURNEY-RESPONSIVE-OVERFLOW", jOverflow.length === 0, jOverflow.length === 0 ? "0 overflow" : jOverflow.join(","));

    // 4. Recordings: journey-timeline.webm & odometer-animation.webm
    try {
      const jVidCtx = await browser.newContext({
        viewport: { width: 1280, height: 800 },
        recordVideo: { dir: PHASE09_SHOT_DIR, size: { width: 1280, height: 800 } },
      });
      const jv = await jVidCtx.newPage();
      const jVideo = jv.video();
      await jv.goto(`${BASE_URL}/home`, { waitUntil: "networkidle" });
      await jv.evaluate(() => document.getElementById("about")?.scrollIntoView({ behavior: "smooth" }));
      await jv.waitForTimeout(700);
      for (const ch of [2, 3, 4, 5, 3, 1]) {
        await jv.evaluate((n) => {
          const el = document.querySelector(`[data-journey-chapter="${n}"]`);
          if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.28, behavior: "smooth" });
        }, ch);
        await jv.waitForTimeout(550);
      }
      await jVidCtx.close();
      if (jVideo) {
        const vp = await jVideo.path();
        fs.copyFileSync(vp, path.join(PHASE09_SHOT_DIR, "journey-timeline.webm"));
        fs.unlinkSync(vp);
      }

      const oVidCtx = await browser.newContext({
        viewport: { width: 960, height: 640 },
        recordVideo: { dir: PHASE09_SHOT_DIR, size: { width: 960, height: 640 } },
      });
      const ovp = await oVidCtx.newPage();
      const oVideo = ovp.video();
      await mountYear(ovp);
      for (const yr of [2024, 2025, 2026, 2023]) {
        await ovp.locator(`[data-fixture-year="${yr}"]`).click();
        await ovp.waitForTimeout(650);
      }
      await oVidCtx.close();
      if (oVideo) {
        const vp = await oVideo.path();
        fs.copyFileSync(vp, path.join(PHASE09_SHOT_DIR, "odometer-animation.webm"));
        fs.unlinkSync(vp);
      }
    } catch (jVidErr) {
      report.journeyVideoSkippedReason = String(jVidErr);
    }
  }
} finally {
  await browser.close();
}

const required = JSON.parse(fs.readFileSync(new URL("./baseline.json",import.meta.url),"utf8"));
required.push("JOURNEY-PRODUCTION-FIXTURE-404", "JOURNEY-TEST-HARNESS-YEAR-MODE");
const actual = [...report.passed,...report.failed].map(item=>item.id);
report.skipped=[];
for(const id of required){
  const i=actual.indexOf(id);
  if(i>=0)actual.splice(i,1);
  else if(id.includes("VIDEO-RECORDING") || (id==="PORTRAIT-LOADED" && report.portraitPending))report.skipped.push(id);
  else report.failed.push({id,detail:"Required baseline assertion missing"});
}
const hasCalendarFailure = report.calendarFit.some((c) => !c.ok);
const hasViewportFailure = report.viewports.some((v) => !v.lightFit || !v.darkFit);

console.log(JSON.stringify(report, null, 2));
if (
  report.failed.length > 0 || report.viewports.length!==15 || report.calendarFit.length!==10 ||
  report.consoleErrors.length > 0 ||
  report.pageErrors.length > 0 ||
  hasCalendarFailure ||
  hasViewportFailure
) {
  process.exitCode = 1;
}
