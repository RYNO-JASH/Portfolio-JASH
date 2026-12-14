import { build } from "esbuild";

let bundle;
export async function mountYear(page) {
  bundle ??= await build({
    entryPoints: ["tests/YearHarness.tsx"],
    bundle: true,
    write: false,
    outdir: "out",
    define: { "process.env.NODE_ENV": '"production"' },
    loader: { ".module.css": "local-css" },
  });
  // This document exists only in the Playwright context, without a listening server.
  const url = "http://year.test/";
  await page.route(url, (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<!doctype html><div id="root"></div>',
    }),
  );
  await page.goto(url);
  for (const file of bundle.outputFiles) {
    if (file.path.endsWith(".css"))
      await page.addStyleTag({ content: file.text });
    else await page.addScriptTag({ content: file.text });
  }
  await page.waitForSelector("[data-odometer-root]");
}

export async function verifyYear(page, record) {
  const change = (y) => page.locator('[data-fixture-year="' + y + '"]').click();
  const rolling = page.locator("[data-digit-rolling=true]");
  const last = page.locator('[data-odometer-strip="3"]');
  const position = () => last.evaluate((el) => getComputedStyle(el).transform);
  const before = await position();
  await change(2023);
  await rolling.first().waitFor();
  const stable =
    (await rolling.count()) === 1 &&
    (await rolling.first().getAttribute("data-odometer-slot")) === "3";
  await page.waitForTimeout(120);
  const during = await position();
  await rolling.waitFor({ state: "hidden" });
  const after = await position();
  await change(2025);
  await change(2024);
  await change(2026);
  await rolling.first().waitFor();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await rolling.waitFor({ state: "hidden" });
  await change(2024);
  const instant =
    (await rolling.count()) === 0 &&
    (await last.evaluate((el) => el.getAnimations().length === 0));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.waitForFunction(
    () => document.documentElement.dataset.reducedMotion === "false",
  );
  await change(2025);
  await rolling.first().waitFor();
  await rolling.waitFor({ state: "hidden" });
  const final = await page
    .locator("[data-odometer-root]")
    .getAttribute("data-odometer-committed");
  record(
    "JOURNEY-TEST-HARNESS-YEAR-MODE",
    stable &&
      before !== during &&
      during !== after &&
      before !== after &&
      instant &&
      final === "2025",
    JSON.stringify({ stable, before, during, after, instant, final }),
  );
}
