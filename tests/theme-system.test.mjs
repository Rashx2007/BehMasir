import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { preferences } from "../backend/core.mjs";

const root = new URL("../public/", import.meta.url);
const FAMILIES = [
  "corporate-blue",
  "teal",
  "navy-slate",
  "turquoise",
  "olive-sage",
  "muted-indigo",
  "charcoal-silver",
  "multicolor",
];

let themeCss;
async function css() {
  if (themeCss === undefined)
    themeCss = await readFile(new URL("theme.css", root), "utf8");
  return themeCss;
}
function block(source, selector) {
  const start = source.indexOf(selector);
  assert.ok(start >= 0, `missing selector ${selector}`);
  const open = source.indexOf("{", start);
  const end = source.indexOf("}", open);
  return source.slice(open + 1, end);
}
function vars(source) {
  const out = {};
  for (const [, name, value] of source.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi))
    out[name] = value.trim();
  return out;
}
function luminance(hex) {
  const channels = hex
    .slice(1)
    .match(/../g)
    .map((part) => parseInt(part, 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return (
    0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
  );
}
function contrast(a, b) {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

test("all eight color families define full light and dark palettes", async () => {
  const source = await css();
  for (const family of FAMILIES) {
    const light = vars(block(source, `[data-color-theme="${family}"] {`));
    const dark = vars(
      block(source, `[data-theme="dark"][data-color-theme="${family}"] {`),
    );
    for (const [mode, tokens] of [
      ["light", light],
      ["dark", dark],
    ]) {
      for (const key of [
        "--p-primary",
        "--p-primary-hover",
        "--p-primary-active",
        "--p-primary-foreground",
        "--p-accent",
        "--p-accent-foreground",
        "--p-bg",
        "--p-card",
        "--p-border",
        "--p-text",
        "--p-text-muted",
        "--p-gradient-start",
        "--p-gradient-end",
      ])
        assert.match(tokens[key] || "", /^#[0-9a-f]{6}$/i, `${family} ${mode} ${key}`);
    }
  }
});

test("semantic UI tokens exist centrally", async () => {
  const source = await css();
  const derived = {
    ...vars(block(source, ":root {")),
    ...vars(block(source, ":root,\n[data-color-theme] {")),
  };
  for (const token of [
    "--primary",
    "--primary-hover",
    "--primary-active",
    "--primary-foreground",
    "--secondary",
    "--secondary-foreground",
    "--accent",
    "--accent-foreground",
    "--background",
    "--foreground",
    "--surface",
    "--surface-elevated",
    "--card",
    "--card-foreground",
    "--popover",
    "--popover-foreground",
    "--muted",
    "--muted-foreground",
    "--border",
    "--input",
    "--ring",
    "--sidebar",
    "--sidebar-foreground",
    "--sidebar-active",
    "--navigation",
    "--navigation-active",
    "--table-header",
    "--table-row",
    "--table-row-hover",
    "--table-selected-row",
    "--tab-active",
    "--tab-inactive",
    "--success",
    "--success-background",
    "--warning",
    "--warning-background",
    "--error",
    "--error-background",
    "--info",
    "--info-background",
  ])
    assert.ok(token in derived, `missing token ${token}`);
});

test("all palettes and status colors meet WCAG AA contrast", async () => {
  const source = await css();
  for (const family of FAMILIES) {
    const light = vars(block(source, `[data-color-theme="${family}"] {`));
    const dark = vars(
      block(source, `[data-theme="dark"][data-color-theme="${family}"] {`),
    );
    for (const [mode, tokens] of [
      ["light", light],
      ["dark", dark],
    ]) {
      assert.ok(
        contrast(tokens["--p-primary-foreground"], tokens["--p-primary"]) >= 4.5,
        `${family} ${mode} primary foreground`,
      );
      assert.ok(
        contrast(tokens["--p-primary"], tokens["--p-card"]) >= 4.5,
        `${family} ${mode} primary on card`,
      );
      assert.ok(
        contrast(tokens["--p-accent-foreground"], tokens["--p-accent"]) >= 4.5,
        `${family} ${mode} accent foreground`,
      );
      assert.ok(
        contrast(tokens["--p-text"], tokens["--p-bg"]) >= 4.5,
        `${family} ${mode} text on background`,
      );
      assert.ok(
        contrast(tokens["--p-text"], tokens["--p-card"]) >= 4.5,
        `${family} ${mode} text on card`,
      );
      assert.ok(
        contrast(tokens["--p-text-muted"], tokens["--p-bg"]) >= 4.5,
        `${family} ${mode} muted text on background`,
      );
      assert.ok(
        contrast(tokens["--p-text-muted"], tokens["--p-card"]) >= 4.5,
        `${family} ${mode} muted text on card`,
      );
    }
  }
  const rootTokens = vars(block(source, ":root {"));
  const darkTokens = vars(block(source, '[data-theme="dark"] {'));
  for (const [mode, tokens] of [
    ["light", rootTokens],
    ["dark", darkTokens],
  ]) {
    for (const [fg, bg] of [
      ["--success", "--success-background"],
      ["--warning", "--warning-background"],
      ["--danger", "--danger-background"],
      ["--info", "--info-background"],
      ["--status-draft", "--status-draft-background"],
      ["--status-pending", "--status-pending-background"],
      ["--status-approved", "--status-approved-background"],
      ["--status-returned", "--status-returned-background"],
      ["--status-rejected", "--status-rejected-background"],
      ["--status-cancelled", "--status-cancelled-background"],
      ["--status-running", "--status-running-background"],
      ["--status-completed", "--status-completed-background"],
    ])
      assert.ok(
        contrast(tokens[fg], tokens[bg]) >= 4.5,
        `${mode} ${fg} on ${bg}`,
      );
  }
});

test("components consume the centralized tokens without hard-coded colors", async () => {
  const files = [
    "style.css",
    "dashboard-soft.css",
    "header-nav.css",
    "workflow-view.css",
    "guide-tour.css",
    "page-banner.css",
    "app.js",
    "workflow.js",
    "pickers.js",
    "guide-tour.js",
    "xlsx-lite.js",
    "index.html",
  ];
  for (const file of files) {
    const source = await readFile(new URL(file, root), "utf8");
    assert.equal(
      source.match(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/g),
      null,
      `${file} still contains hard-coded colors`,
    );
  }
});

test("appearance mode and color family are wired independently in UI and backend", async () => {
  const index = await readFile(new URL("index.html", root), "utf8");
  const app = await readFile(new URL("app.js", root), "utf8");
  assert.ok(index.includes('href="theme.css'));
  assert.ok(index.includes('id="loginTheme"'));
  assert.ok(index.includes('id="loginColorTheme"'));
  assert.ok(app.includes("data-appearance-choice"));
  assert.ok(app.includes("data-color-choice"));
  assert.ok(app.includes("themeLivePreview"));
  assert.ok(app.includes("setAppearance("));
  assert.ok(app.includes("setColorTheme("));
  for (const family of FAMILIES) assert.ok(app.includes(`"${family}"`), family);
  assert.ok(app.includes("prefers-color-scheme: dark"));
});

test("preferences accept appearance and colorTheme while keeping legacy theme", () => {
  const saved = preferences({
    appearance: "dark",
    colorTheme: "olive-sage",
    theme: "dark",
  });
  assert.equal(saved.appearance, "dark");
  assert.equal(saved.colorTheme, "olive-sage");
  assert.equal(saved.theme, "dark");
  assert.equal(preferences({ theme: "colorful" }).theme, "colorful");
  assert.equal(
    preferences({ appearance: null, colorTheme: null }).appearance,
    null,
  );
  assert.equal(preferences({ banner: "organization" }).banner, "organization");
  assert.equal(preferences({ banner: "off" }).banner, "off");
  assert.equal(preferences({ banner: null }).banner, null);
  assert.throws(() => preferences({ appearance: "colorful" }), /گزینه معتبر/);
  assert.throws(() => preferences({ colorTheme: "neon" }), /گزینه معتبر/);
  assert.throws(() => preferences({ banner: "huge" }), /گزینه معتبر/);
});

test("optional page-top banner is theme-aware, configurable and lightweight", async () => {
  const index = await readFile(new URL("index.html", root), "utf8");
  const app = await readFile(new URL("app.js", root), "utf8");
  const bannerCss = await readFile(new URL("page-banner.css", root), "utf8");
  assert.ok(index.includes('href="page-banner.css'));
  assert.ok(index.includes('id="pageBanner"'));
  assert.ok(index.includes('class="page-banner-art"'));
  assert.ok(app.includes("data-banner-choice"));
  assert.ok(app.includes("setBanner("));
  assert.ok(app.includes("applyBanner("));
  assert.ok(app.includes("BANNER_VALUES"));
  for (const name of ["fleet", "organization", "geometric"])
    assert.ok(
      bannerCss.includes(`banners/${name}.svg`),
      `missing mask for ${name}`,
    );
  for (const name of ["fleet", "organization", "geometric"]) {
    const svg = await readFile(
      new URL(`banners/${name}.svg`, root),
      "utf8",
    );
    assert.ok(svg.trim().startsWith("<svg"), `${name} is not SVG`);
    assert.ok(svg.length < 6000, `${name} banner stays lightweight`);
  }
});
