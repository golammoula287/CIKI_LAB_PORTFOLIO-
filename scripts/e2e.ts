import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdir, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { chromium, expect, type Browser } from "@playwright/test";
import sharp from "sharp";
import { freePort, testDatabase } from "../tests/helpers/database";
import { seedCatalog } from "../src/server/services/seed-core";

// Each run uses a new in-memory database; cached public pages from an earlier
// run must not be served against that database.
await rm(path.join(process.cwd(), ".next", "cache", "fetch-cache"), {
  recursive: true,
  force: true,
});
const fixture = await testDatabase();
await seedCatalog(fixture.db);
const port = await freePort();
const origin = `http://127.0.0.1:${port}`;
const app = spawn(
  process.execPath,
  [
    path.join(process.cwd(), "node_modules/next/dist/bin/next"),
    "start",
    "--hostname",
    "127.0.0.1",
    "--port",
    String(port),
  ],
  {
    cwd: process.cwd(),
    env: {
      ...process.env,
      DATABASE_URL: fixture.url,
      DIRECT_URL: fixture.url,
      BETTER_AUTH_URL: origin,
      NEXT_PUBLIC_APP_URL: origin,
      BETTER_AUTH_SECRET: randomBytes(48).toString("hex"),
      STORAGE_DRIVER: "local",
      NODE_ENV: "production",
      NEXT_TELEMETRY_DISABLED: "1",
    },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  },
);
let serverLog = "";
app.stdout?.on("data", (chunk) => {
  serverLog = (serverLog + String(chunk)).slice(-12000);
});
app.stderr?.on("data", (chunk) => {
  serverLog = (serverLog + String(chunk)).slice(-12000);
});
let browser: Browser | undefined;
const generatedKeys: string[] = [];
try {
  let ready = false;
  for (let i = 0; i < 90; i++) {
    try {
      if ((await fetch(`${origin}/api/health`)).ok) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  if (!ready) throw new Error(`Test server failed to start: ${serverLog}`);
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  browser = await chromium.launch({
    headless: true,
    ...(process.platform === "win32" && existsSync(edge)
      ? { executablePath: edge }
      : {}),
  });
  const ownerContext = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  const visitorContext = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  const page = await ownerContext.newPage();
  const visitor = await visitorContext.newPage();
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  visitor.on("pageerror", (error) => pageErrors.push(error.message));
  const loginResponse = await visitor.request.get(`${origin}/login`);
  expect(loginResponse.headers()["x-frame-options"]).toBe("DENY");
  expect(loginResponse.headers()["x-content-type-options"]).toBe("nosniff");
  expect(loginResponse.headers()["content-security-policy"]).toContain(
    "frame-ancestors 'none'",
  );
  const anonymousUpload = await visitor.request.post(`${origin}/api/uploads`, {
    headers: { origin },
  });
  expect(anonymousUpload.status()).toBe(401);
  await page.goto(`${origin}/login`);
  await page.getByLabel("Email", { exact: true }).fill("owner@example.test");
  await page.getByLabel("Password", { exact: true }).fill(fixture.password);
  await page.getByRole("button", { name: "Sign in →" }).click();
  await page.waitForURL(`${origin}/admin`, { timeout: 30000 });
  await expect(
    page.getByRole("heading", { name: "Hello, Test." }),
  ).toBeVisible();
  await mkdir("test-results", { recursive: true });
  await page.screenshot({
    path: "test-results/admin-desktop.png",
    fullPage: true,
  });
  console.log("PASS real staff sign-in and dashboard");
  const crossOriginUpload = await page.request.post(`${origin}/api/uploads`, {
    headers: { origin: "https://untrusted.example" },
  });
  expect(crossOriginUpload.status()).toBe(403);
  console.log("PASS browser security headers and upload access boundaries");
  for (const width of [390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of [
      "/admin",
      "/admin/pages",
      "/admin/settings",
      "/admin/media",
      "/admin/activity",
    ]) {
      await page.goto(`${origin}${route}`);
      await expect(
        page.locator('.admin-sidebar a[aria-current="page"]'),
      ).toHaveCount(1);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth + 1,
        ),
        `${route} must fit at ${width}px`,
      ).toBe(true);
    }
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  console.log("PASS admin navigation and responsive workspace layouts");
  await visitor.goto(`${origin}/`);
  await visitor
    .locator(".home-sections")
    .getByRole("link", { name: "Research", exact: true })
    .click();
  await expect(visitor).toHaveURL(`${origin}/#research-areas`);
  await expect(
    visitor.getByRole("heading", { name: "Research areas", exact: true }),
  ).toBeVisible();
  await visitor.emulateMedia({ reducedMotion: "reduce" });
  expect(
    await visitor.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior,
    ),
  ).toBe("auto");
  await visitor.emulateMedia({ reducedMotion: "no-preference" });
  console.log("PASS homepage section links and reduced-motion browsing");
  const peopleMenu = visitor.locator(".nav-trigger");
  await peopleMenu.focus();
  await visitor.keyboard.press("Enter");
  await expect(peopleMenu).toHaveAttribute("aria-expanded", "true");
  await expect(
    visitor
      .locator(".people-dropdown")
      .getByRole("link", { name: /Advisory panel/ }),
  ).toBeVisible();
  await visitor.keyboard.press("Escape");
  await expect(peopleMenu).toHaveAttribute("aria-expanded", "false");
  await expect(peopleMenu).toBeFocused();
  await peopleMenu.click();
  await visitor
    .locator(".people-dropdown")
    .getByRole("link", { name: /Members/ })
    .click();
  await visitor.waitForURL(`${origin}/members`);
  await expect(visitor.locator(".nav-trigger")).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  console.log(
    "PASS keyboard community dropdown, escape focus, and members navigation",
  );

  const about = await fixture.db.contentRecord.findUniqueOrThrow({
    where: { kind_slug: { kind: "PAGE", slug: "about" } },
  });
  await page.goto(`${origin}/admin/pages/${about.id}`);
  await page
    .getByLabel("Title", { exact: true })
    .fill("Browser-verified laboratory");
  await page
    .getByLabel("Main content", { exact: true })
    .fill("Published through the real administrative form.");
  await page.getByRole("button", { name: "Save private draft" }).click();
  await page.waitForURL(/\?saved=1$/);
  await expect
    .poll(
      async () =>
        (
          await fixture.db.contentRecord.findUniqueOrThrow({
            where: { id: about.id },
          })
        ).version,
    )
    .toBe(2);
  await visitor.goto(`${origin}/about`);
  await expect(
    visitor.getByRole("heading", { name: "Browser-verified laboratory" }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Publish saved revision", exact: true })
    .click();
  await expect(page.locator(".admin-toast.success").last()).toContainText(
    "Publication state updated",
  );
  await expect
    .poll(
      async () =>
        (
          await fixture.db.contentRecord.findUniqueOrThrow({
            where: { id: about.id },
          })
        ).version,
    )
    .toBe(3);
  await visitor.reload();
  await expect(
    visitor.getByRole("heading", { name: "Browser-verified laboratory" }),
  ).toBeVisible();
  await page
    .getByLabel("Title", { exact: true })
    .fill("Private unpublished revision");
  await page.getByRole("button", { name: "Save private draft" }).click();
  await page.waitForURL(/\?saved=1$/);
  await expect
    .poll(
      async () =>
        (
          await fixture.db.contentRecord.findUniqueOrThrow({
            where: { id: about.id },
          })
        ).version,
    )
    .toBe(4);
  await visitor.reload();
  await expect(
    visitor.getByRole("heading", { name: "Browser-verified laboratory" }),
  ).toBeVisible();
  console.log("PASS page editing, publishing, and private revisions");
  await page.goto(`${origin}/admin/media`);
  const png = await sharp({
    create: { width: 500, height: 320, channels: 3, background: "#477b55" },
  })
    .png()
    .toBuffer();
  const mediaFileChooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Browse images" }).click();
  await (
    await mediaFileChooser
  ).setFiles({
    name: "browser-test.png",
    mimeType: "image/png",
    buffer: png,
  });
  await expect(page.getByText("1 image selected")).toBeVisible();
  const uploaded = page.waitForResponse(
    (r) => r.url().endsWith("/api/uploads") && r.request().method() === "POST",
  );
  await page
    .getByRole("button", { name: "Upload 1 image", exact: true })
    .click();
  const uploadResponse = await uploaded;
  if (uploadResponse.status() !== 201)
    throw new Error(await uploadResponse.text());
  const { id: assetId } = await uploadResponse.json();
  const asset = await fixture.db.mediaAsset.findUniqueOrThrow({
    where: { id: assetId },
  });
  generatedKeys.push(asset.storageKey);
  expect(
    (
      await visitorContext.request.get(`${origin}/api/media/${assetId}`)
    ).status(),
  ).toBe(404);
  await page.goto(`${origin}/admin/gallery/new`);
  await page.getByLabel("Title", { exact: true }).fill("Browser Album");
  await page.getByLabel("URL slug", { exact: true }).fill("browser-album");
  await page.getByRole("button", { name: "Add photo +", exact: true }).click();
  await page.getByLabel("Image", { exact: true }).selectOption(assetId);
  await page.getByLabel("Alt text", { exact: true }).fill("A green test image");
  await page
    .getByLabel("Caption", { exact: true })
    .fill("A browser-tested upload");
  await page.getByRole("button", { name: "Save private draft" }).click();
  await page.waitForURL(/\/admin\/gallery\/[^/]+\?saved=1/);
  await visitor.goto(`${origin}/`);
  await expect(
    visitor.locator(`.banner-gallery img[src="/api/media/${assetId}"]`),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Publish saved revision", exact: true })
    .click();
  await expect
    .poll(async () =>
      (
        await visitorContext.request.get(`${origin}/api/media/${assetId}`)
      ).status(),
    )
    .toBe(200);
  await visitor.goto(`${origin}/gallery/browser-album`);
  await expect(
    visitor.getByRole("img", { name: "A green test image" }),
  ).toBeVisible();
  await visitor.goto(`${origin}/`);
  await expect(visitor.locator(".banner-photo-stage")).toHaveCount(0);
  await expect(visitor.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Archive", exact: true }).click();
  await expect
    .poll(async () =>
      (
        await visitorContext.request.get(`${origin}/api/media/${assetId}`)
      ).status(),
    )
    .toBe(404);
  await visitor.goto(`${origin}/`);
  await expect(
    visitor.locator(`.banner-gallery img[src="/api/media/${assetId}"]`),
  ).toHaveCount(0);
  console.log(
    "PASS gallery publication does not add photos to the homepage banner",
  );
  console.log(
    "PASS image upload, album publication, and media privacy after archive",
  );
  await page.goto(`${origin}/admin/media/home-banner`);
  const bannerSlots = page.locator(".home-banner-slot");
  await expect(bannerSlots).toHaveCount(3);
  for (let index = 0; index < 3; index++) {
    const bannerFileChooser = page.waitForEvent("filechooser");
    await bannerSlots
      .nth(index)
      .getByRole("button", { name: "Choose image" })
      .click();
    await (
      await bannerFileChooser
    ).setFiles({
      name: `banner-${index + 1}.png`,
      mimeType: "image/png",
      buffer: png,
    });
    await expect(
      page.getByRole("dialog", { name: "Preview banner image" }),
    ).toBeVisible();
    const uploadedBanner = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/uploads") &&
        response.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Use this image" }).click();
    const bannerResponse = await uploadedBanner;
    expect(bannerResponse.status()).toBe(201);
    const { id } = await bannerResponse.json();
    const row = await fixture.db.mediaAsset.findUniqueOrThrow({
      where: { id },
    });
    generatedKeys.push(row.storageKey);
    await bannerSlots
      .nth(index)
      .getByLabel(`Banner title for slide ${index + 1}`)
      .fill(`Research at CIKI ${index + 1}`);
    await bannerSlots
      .nth(index)
      .getByLabel(`Alt text for slide ${index + 1}`)
      .fill(`Banner research photo ${index + 1}`);
  }
  await page.getByRole("button", { name: "Publish selected images" }).click();
  await expect(page.locator(".admin-toast.success").last()).toContainText(
    "Home banner updated.",
  );
  await visitor.goto(`${origin}/`);
  const banner = visitor.locator(".banner-gallery");
  const controls = banner
    .getByRole("group", { name: "Choose a banner image" })
    .getByRole("button");
  await expect(controls).toHaveCount(3);
  for (let index = 0; index < 3; index++) {
    await controls.nth(index).click();
    await expect(banner.locator(".banner-photo-stage")).toHaveAttribute(
      "aria-label",
      `Banner research photo ${index + 1}`,
    );
    await expect(controls.nth(index)).toHaveAttribute("aria-pressed", "true");
    await expect(
      banner.getByRole("heading", { name: `Research at CIKI ${index + 1}` }),
    ).toBeVisible();
  }
  console.log("PASS selecting, publishing, and switching three banner images");
  await page.goto(`${origin}/admin/recruitment/new`);
  await page
    .getByLabel("Title", { exact: true })
    .fill("Expired browser position");
  await page
    .getByLabel("URL slug", { exact: true })
    .fill("expired-browser-position");
  await page
    .getByLabel("Application deadline (UTC)", { exact: true })
    .fill("2000-01-01T00:00");
  await page.getByRole("button", { name: "Save private draft" }).click();
  await page.waitForURL(/\/admin\/recruitment\/[^/]+\?saved=1/);
  await page
    .getByRole("button", { name: "Publish saved revision", exact: true })
    .click();
  await expect(page.locator(".admin-toast.success").last()).toContainText(
    "Publication state updated",
  );
  await visitor.goto(`${origin}/recruitment`);
  await expect(
    visitor.getByRole("heading", { name: "Expired browser position" }),
  ).toHaveCount(0);
  await visitor.goto(`${origin}/recruitment?status=all`);
  await expect(
    visitor.getByRole("heading", { name: "Expired browser position" }),
  ).toBeVisible();
  console.log("PASS recruitment deadline filtering");
  await page.goto(`${origin}/admin/achievements/new`);
  await page
    .getByLabel("Title", { exact: true })
    .fill("Browser-tested research paper");
  await page.getByLabel("URL slug", { exact: true }).fill("browser-paper");
  await page
    .getByLabel("Research status", { exact: true })
    .selectOption("ACCEPTED");
  await page.getByLabel("Author name", { exact: true }).fill("Test Author");
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await page.waitForURL(/\/admin\/achievements\/[^/]+\?saved=1/);
  await page.getByRole("button", { name: /Publish saved revision/ }).click();
  await expect(page.locator(".admin-toast.success").last()).toContainText(
    "Publication state updated",
  );
  await visitor.goto(`${origin}/achievements/browser-paper`);
  await expect(
    visitor.getByRole("heading", { name: "Browser-tested research paper" }),
  ).toBeVisible();
  await visitor.goto(`${origin}/achievements`);
  const achievementResults = visitor.getByRole("region", {
    name: "Publication results",
  });
  const achievementsFilterToggle = visitor.getByRole("button", {
    name: "Filters",
    exact: true,
  });
  const publicationStatusFilter = visitor.getByRole("combobox", {
    name: "Research status",
    exact: true,
  });
  await expect(
    achievementResults.getByRole("heading", {
      name: "Browser-tested research paper",
    }),
  ).toBeVisible();
  await expect(publicationStatusFilter).toBeHidden();
  await achievementsFilterToggle.click();
  await publicationStatusFilter.selectOption("ACCEPTED");
  await visitor
    .getByRole("button", { name: "Apply filters", exact: true })
    .click();
  await visitor.waitForURL(
    (url) => url.searchParams.get("status") === "ACCEPTED",
  );
  await expect(
    visitor.getByRole("button", { name: "Filters (1)", exact: true }),
  ).toBeVisible();
  await expect(
    achievementResults.getByRole("heading", {
      name: "Browser-tested research paper",
    }),
  ).toBeVisible();
  await visitor.getByRole("link", { name: "Clear search and filters" }).click();
  await visitor.waitForURL(`${origin}/achievements`);
  console.log("PASS achievement author editor and publication");
  await visitor.goto(`${origin}/research`);
  const researchAreas = visitor.getByRole("region", { name: "Research areas" });
  const latestPublications = visitor.getByRole("region", {
    name: "Latest publications",
  });
  await expect(
    researchAreas.getByRole("link", {
      name: "Computer Vision & Image Processing",
    }),
  ).toBeVisible();
  await expect(
    latestPublications.getByRole("link", {
      name: "Browser-tested research paper",
    }),
  ).toBeVisible();
  await researchAreas.getByRole("link", { name: "All departments" }).click();
  await visitor
    .getByRole("searchbox", { name: "Search departments" })
    .fill("computer vision");
  await visitor.getByRole("button", { name: "Search", exact: true }).click();
  const departmentDirectory = visitor.getByRole("region", {
    name: "Department directory",
  });
  await expect(departmentDirectory.locator(".research-area-row")).toHaveCount(
    1,
  );
  await departmentDirectory
    .getByRole("link", { name: "Computer Vision & Image Processing" })
    .click();
  await expect(
    visitor.getByRole("heading", { name: "Researchers" }),
  ).toBeVisible();
  await expect(
    visitor
      .getByRole("region", { name: "Latest publications" })
      .getByText("No publications are linked to this department yet."),
  ).toBeVisible();
  console.log(
    "PASS research overview, department search, and scoped publications",
  );
  await page.goto(`${origin}/admin/settings`);
  await page
    .getByLabel("Official lab name", { exact: true })
    .fill("Browser Verified Lab");
  await page
    .getByLabel("Office address", { exact: true })
    .fill("Test office, isolated database");
  await page
    .getByLabel("Public phone", { exact: true })
    .fill("+880 1234 567890");
  await page
    .getByLabel("Public email", { exact: true })
    .fill("lab@example.test");
  const socialFields = page.getByRole("group", { name: "Social links" });
  await socialFields.getByRole("button", { name: "Add social link +" }).click();
  await socialFields.getByLabel("Label", { exact: true }).fill("Lab news");
  await socialFields
    .getByLabel("URL", { exact: true })
    .fill("https://example.test/news");
  await page.getByRole("button", { name: "Save and publish settings" }).click();
  await expect(page.locator(".admin-toast.success").last()).toContainText(
    "Settings published.",
  );
  await expect
    .poll(
      async () =>
        (
          await fixture.db.siteSettings.findUniqueOrThrow({
            where: { id: "site" },
          })
        ).version,
    )
    .toBe(1);
  await visitor.goto(`${origin}/contact`);
  const contactPage = visitor.getByRole("main");
  await expect(
    contactPage.getByRole("button", { name: "Send message", exact: true }),
  ).toBeVisible();
  await expect(
    contactPage.getByText("Test office, isolated database"),
  ).toHaveCount(0);
  await expect(
    contactPage.locator('a[href^="tel:"], a[href^="mailto:"]'),
  ).toHaveCount(0);
  await expect(contactPage.getByRole("link", { name: "Lab news" })).toHaveCount(
    0,
  );
  const footer = visitor.getByRole("contentinfo");
  await expect(
    footer.getByText("Test office, isolated database"),
  ).toBeVisible();
  await expect(
    footer.getByRole("link", { name: "+880 1234 567890" }),
  ).toHaveAttribute("href", "tel:+8801234567890");
  await expect(
    footer.getByRole("link", { name: "lab@example.test" }),
  ).toHaveAttribute("href", "mailto:lab@example.test");
  await expect(footer.getByRole("link", { name: "Lab news" })).toHaveAttribute(
    "href",
    "https://example.test/news",
  );
  console.log(
    "PASS contact form page and published details in the shared footer",
  );
  await page.goto(`${origin}/admin/users`);
  await page
    .getByLabel("Recipient name", { exact: true })
    .fill("Browser Editor");
  await page
    .getByLabel("Recipient email", { exact: true })
    .fill("browser-editor@example.test");
  await page.getByRole("button", { name: "Create private link" }).click();
  const privateLink = page.getByLabel("Private single-use link", {
    exact: true,
  });
  await expect(privateLink).toBeVisible();
  const invitation = await privateLink.inputValue();
  const invitedPassword = `Invite-${randomBytes(12).toString("hex")}`;
  await visitor.goto(invitation);
  await visitor
    .getByLabel("New password (12–128 characters)", { exact: true })
    .fill(invitedPassword);
  await visitor
    .getByLabel("Confirm password", { exact: true })
    .fill(invitedPassword);
  await visitor
    .getByRole("button", { name: "Set password", exact: true })
    .click();
  await visitor.waitForURL(/\/login\?setup=complete/);
  await visitor
    .getByLabel("Email", { exact: true })
    .fill("browser-editor@example.test");
  await visitor.getByLabel("Password", { exact: true }).fill(invitedPassword);
  await visitor.getByRole("button", { name: "Sign in →" }).click();
  await visitor.waitForURL(`${origin}/admin`);
  await visitor.goto(`${origin}/admin/pages/${about.id}`);
  await expect(
    visitor.getByRole("button", {
      name: "Publish saved revision",
      exact: true,
    }),
  ).toHaveCount(0);
  await visitor.goto(`${origin}/admin/settings`);
  await expect(
    visitor.getByText("Only administrators can change global settings."),
  ).toBeVisible();
  console.log("PASS invitation acceptance and editor restrictions");
  const ownForm = page.locator("form").filter({
    has: page.getByRole("heading", { name: "Test Owner", exact: true }),
  });
  await ownForm.getByLabel("Active staff access").uncheck();
  await ownForm.getByRole("button", { name: "Update access" }).click();
  await expect(ownForm.getByRole("alert")).toContainText("last active owner");
  console.log("PASS last-owner protection in the dashboard");
  await visitorContext.clearCookies();
  await visitor.goto(`${origin}/`);
  await mkdir("test-results", { recursive: true });
  await visitor.screenshot({
    path: "test-results/home-desktop.png",
    fullPage: true,
  });
  await visitor.setViewportSize({ width: 390, height: 844 });
  await visitor.goto(`${origin}/`);
  const mobileDock = visitor.getByRole("navigation", {
    name: "Mobile quick navigation",
  });
  await expect(mobileDock).toBeVisible();
  await expect(
    mobileDock.getByRole("link", { name: "Home", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await visitor.screenshot({
    path: "test-results/home-mobile.png",
    fullPage: true,
  });
  await mobileDock.getByRole("link", { name: "Research", exact: true }).click();
  await expect(visitor).toHaveURL(`${origin}/research`);
  await expect(
    mobileDock.getByRole("link", { name: "Research", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await visitor.goto(`${origin}/`);
  await expect(visitor.getByRole("heading", { level: 1 })).toBeVisible();
  expect(
    await visitor.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBe(true);
  await visitor.screenshot({
    path: "test-results/home-mobile.png",
    fullPage: true,
  });
  await visitor.getByText("Menu", { exact: true }).click();
  await expect(
    visitor.getByRole("navigation", { name: "Mobile navigation" }),
  ).toBeVisible();
  await expect(
    visitor.getByRole("button", { name: "Close menu", exact: true }),
  ).toBeFocused();
  await visitor.screenshot({ path: "test-results/mobile-menu.png" });
  expect(pageErrors).toEqual([]);
  await visitor
    .getByRole("navigation", { name: "Mobile navigation" })
    .getByRole("link", { name: /Advisory panel/ })
    .click();
  await visitor.waitForURL(`${origin}/advisory-panel`);
  await expect(visitor.locator(".mobile-toggle")).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  await visitor.getByRole("button", { name: "Menu", exact: true }).click();
  await expect(visitor.locator("body")).toHaveCSS("overflow", "hidden");
  await visitor.keyboard.press("Escape");
  await expect(visitor.getByRole("dialog")).not.toBeVisible();
  await expect(visitor.locator(".mobile-toggle")).toBeFocused();
  await visitor.getByRole("button", { name: "Menu", exact: true }).click();
  await visitor
    .getByRole("button", { name: "Close menu", exact: true })
    .click();
  await expect(visitor.getByRole("dialog")).not.toBeVisible();
  expect(
    await visitor.locator("body").evaluate((body) => body.style.overflow),
  ).not.toBe("hidden");
  console.log(
    "PASS mobile layout, navigation, screenshots, and no browser runtime errors",
  );
  const sitemap = await visitorContext.request.get(`${origin}/sitemap.xml`);
  expect(await sitemap.text()).toContain("browser-paper");
  expect(await sitemap.text()).not.toContain("browser-album");
  console.log("PASS sitemap excludes archived content");
  for (const width of [390, 768, 1280]) {
    await visitor.setViewportSize({ width, height: 900 });
    for (const route of [
      "/research",
      "/members",
      "/advisory-panel",
      "/achievements",
      "/login",
    ]) {
      await visitor.goto(`${origin}${route}`);
      expect(
        await visitor.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth + 1,
        ),
        `${route} must fit at ${width}px`,
      ).toBe(true);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${origin}/admin`);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/admin-mobile.png",
    fullPage: true,
  });
  expect(pageErrors).toEqual([]);
  console.log(
    "PASS research, people, achievements, login, and admin responsive layouts",
  );
} catch (error) {
  console.error("Browser verification failed.");
  console.error(serverLog.slice(-6000));
  throw error;
} finally {
  await browser?.close();
  app.kill();
  await new Promise((resolve) => {
    if (app.exitCode !== null) resolve(null);
    else {
      app.once("exit", resolve);
      setTimeout(resolve, 3000);
    }
  });
  await fixture.close();
  const { unlink } = await import("node:fs/promises");
  for (const key of generatedKeys) {
    if (/^[a-f0-9-]+\.webp$/.test(key))
      await unlink(path.join(process.cwd(), ".storage", key)).catch(
        () => undefined,
      );
  }
}
