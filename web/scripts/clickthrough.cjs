/*
 * End to end click through of every Bling step, at laptop and phone size.
 * Run against a server in demo mode:  BLING_DEMO=1 npm run dev   then
 *   node scripts/clickthrough.cjs http://localhost:3000 ./shots
 * Fails on any page error, console error or horizontal scroll.
 */
const { chromium } = require("playwright");
const fs = require("fs");

const BASE = process.argv[2] || "http://localhost:3000";
const OUT = process.argv[3] || "shots";
const PROMPT =
  process.env.PROMPT ||
  "We are Kavi Precision, a CNC machining shop in Pune making parts for EV and aerospace companies. We want RFQs from engineering managers.";

async function idle(page, ms = 120000) {
  // Wait until Bling is not working (no spinner) for a moment.
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const busy = await page.locator(".thinking").count();
    if (!busy) {
      await page.waitForTimeout(400);
      if (!(await page.locator(".thinking").count())) return;
    }
    await page.waitForTimeout(250);
  }
  throw new Error("Timed out waiting for Bling");
}

async function noOverflow(page, label) {
  const o = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (o > 1) throw new Error(`${label}: horizontal scroll of ${o}px`);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const errors = [];
  for (const [name, viewport] of [
    ["desk", { width: 1440, height: 900 }],
    ["phone", { width: 390, height: 844 }],
  ]) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 2 });
    page.on("pageerror", (e) => errors.push(`${name} pageerror: ${e.message}`));
    page.on("console", (m) => {
      if (m.type() === "error" && !/fonts\.(googleapis|gstatic)/.test(m.text()) && !/Failed to load resource/.test(m.text())) errors.push(`${name} console: ${m.text()}`);
    });
    const shot = async (n) => {
      await noOverflow(page, `${name} ${n}`);
      await page.screenshot({ path: `${OUT}/${name}-${n}.png`, fullPage: false });
    };

    await page.goto(BASE);
    await page.fill("#prompt", PROMPT);
    await shot("01-start");
    await page.click("text=Start my site");
    await page.waitForURL(/\/p\//);
    await idle(page);

    // Interview: answer every question by tapping the first option, until competitors.
    for (let i = 0; i < 20; i++) {
      await idle(page);
      if (i === 1) await shot("02-interview");
      const opt = page.locator(".opts .opt").first();
      if (!(await opt.count())) break;
      await opt.click();
    }
    await idle(page);
    await page.waitForSelector(".ccard");
    await shot("03-competitors");
    await page.click("text=/Yes, use these/");
    await idle(page);
    await page.waitForSelector("#sl-type");
    await page.locator("#sl-colour").fill("80");
    await page.waitForTimeout(600);
    await shot("04-rulebook");
    await page.getByRole("button", { name: "Approve rulebook" }).click();
    await idle(page);
    await page.waitForSelector("text=Looks good, review the page", { timeout: 120000 });
    // Pick option B on the hero.
    await page.locator(".slist button").first().click();
    const b = page.locator(".optrow .opt").nth(1);
    if (await b.count()) await b.click();
    await idle(page);
    await page.waitForTimeout(800);
    await shot("05-build");
    const frame = page.frameLocator("iframe[title='Site preview']");
    await page.getByRole("button", { name: "Looks good, review the page" }).click();
    await idle(page);
    // Upload two brand photos and check Claude places them on the page.
    const photos = [];
    for (const [i, c] of [["1", "#8a6a4f"], ["2", "#3f5a6b"]]) {
      const pg = await browser.newPage({ viewport: { width: 1200, height: 800 } });
      await pg.setContent(`<body style="margin:0;background:linear-gradient(135deg,${c},#eee)"></body>`);
      photos.push({ name: `brand-${i}.jpg`, mimeType: "image/jpeg", buffer: await pg.screenshot({ type: "jpeg" }) });
      await pg.close();
    }
    await page.locator("input[data-upload]").setInputFiles(photos);
    await page.waitForTimeout(500);
    await idle(page, 120000);
    await page.waitForTimeout(800);
    const placed = await frame.locator("img.has-photo").count();
    if (placed < 1) errors.push(`${name}: uploaded photos were not placed on the page`);
    const spots = await frame.locator(".bl-img").count();
    console.log(`${name}: ${placed} of ${spots} photo spots filled`);
    if (process.env.EXPECT_ALL_PHOTOS && placed < spots) errors.push(`${name}: ${spots - placed} photo spots still empty`);
    await shot("055-photos");
    // Click inside the preview to comment.
    await frame.locator("section[data-section]").first().click({ position: { x: 40, y: 40 } });
    await page.waitForSelector("text=Commenting on");
    await page.fill("textarea", "Make the headline bigger");
    await page.keyboard.press("Enter");
    await page.waitForSelector(".comments li");
    await page.click("text=/Apply 1 comments/");
    await idle(page);
    await page.getByRole("button", { name: "Run the Critic" }).click();
    await page.waitForTimeout(500);
    await idle(page, 180000);
    await page.waitForSelector(".score");
    await shot("06-review");
    await page.getByRole("button", { name: "Send to launch" }).click();
    await idle(page);
    await page.waitForSelector("text=Launch checklist");
    await page.getByRole("button", { name: "Approve", exact: true }).click();
    await idle(page);
    await page.waitForSelector("text=You're approved.");
    await shot("07-launch");
    const last = await page.locator(".tag.g, .tag.o").allTextContents();
    if (!last.some((t) => /^R\d/.test(t)) && !(await page.locator("text=Critic").count())) errors.push(`${name}: critic did not run`);
    const dl = await page.request.get(page.url().replace(/\/p\/(\w+).*/, "/api/projects/$1/export"));
    if (dl.status() !== 200 || (await dl.body()).length < 1000) errors.push(`${name} export failed ${dl.status()}`);
    else {
      const zip = await require("jszip").loadAsync(await dl.body());
      const imgs = Object.keys(zip.files).filter((f) => f.startsWith("img/"));
      if (!imgs.length) errors.push(`${name}: export has no img/ photos`);
      else if (!(await zip.file("index.html").async("string")).includes(imgs[0])) errors.push(`${name}: export html does not use img/ paths`);
    }
    await page.close();
  }
  await browser.close();
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exit(1);
  }
  console.log("Click through passed at 1440 and 390.");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
