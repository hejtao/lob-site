/**
 * Seam check: App Icon component external behavior (vector mark in navbar;
 * sequential letter flip + reduced-motion contract). Run after `yarn build`.
 */
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const dist = join(root, "dist");
const appIconSrc = join(root, "src/components/app-icon.astro");
const navbarSrc = join(root, "src/components/navbar/navbar.astro");

function fail(msg) {
  console.error(`FAIL: ${msg}`);
  process.exitCode = 1;
}

function ok(msg) {
  console.log(`OK: ${msg}`);
}

function readPage(rel) {
  const path = join(dist, rel);
  if (!existsSync(path)) {
    fail(`missing ${rel}`);
    return null;
  }
  return readFileSync(path, "utf8");
}

function assertAppIconInPage(html, label) {
  if (!html) return;

  if (!/data-app-icon/.test(html)) {
    fail(`${label}: navbar App Icon mark (data-app-icon) missing`);
  } else {
    ok(`${label}: App Icon present`);
  }

  if (!/#FFC147|#ffc147/i.test(html)) {
    fail(`${label}: yellow plate #FFC147 missing`);
  } else {
    ok(`${label}: yellow plate color present`);
  }

  // Vector SVG mark glyphs L + o + b.
  const hasSvgLob =
    /<svg[\s\S]*?<text[\s\S]*?>Lob<\/text>[\s\S]*?<\/svg>/i.test(html) ||
    (/<svg[\s\S]*?<\/svg>/i.test(html) &&
      /<text[\s\S]*?>L<\/text>/i.test(html) &&
      /<text[\s\S]*?>o<\/text>/i.test(html) &&
      /<text[\s\S]*?>b<\/text>/i.test(html));
  if (!hasSvgLob) {
    fail(`${label}: SVG Lob mark glyphs missing`);
  } else {
    ok(`${label}: SVG Lob mark glyphs present`);
  }

  const glyphCount = (html.match(/data-app-icon-glyph/g) || []).length;
  if (glyphCount < 3) {
    fail(`${label}: expected ≥3 data-app-icon-glyph nodes, got ${glyphCount}`);
  } else {
    ok(`${label}: flip glyphs marked (${glyphCount})`);
  }

  if (!/rounded-\[22\.37%\]/.test(html)) {
    fail(`${label}: 22.37% corner radius class missing`);
  } else {
    ok(`${label}: 22.37% radius present`);
  }
}

function assertFlipContract(src) {
  if (!/@keyframes\s+app-icon-flip/i.test(src)) {
    fail("app-icon.astro: @keyframes app-icon-flip missing");
  } else {
    ok("app-icon.astro: flip @keyframes present");
  }

  if (!/rotateY\s*\(\s*360deg\s*\)/i.test(src)) {
    fail("app-icon.astro: rotateY(360deg) horizontal flip missing");
  } else {
    ok("app-icon.astro: rotateY horizontal flip present");
  }

  // L at 0s, o at 0.4s, b at 0.8s within an 8s cycle; flip finishes in 0.8s.
  if (
    !/animation:\s*app-icon-flip\s+8s/i.test(src) ||
    !/delay:\s*"0\.4s"/i.test(src) ||
    !/delay:\s*"0\.8s"/i.test(src) ||
    !/(^|[^\d])10%/.test(src)
  ) {
    fail("app-icon.astro: 8s cycle with 0.4s delays / 0.8s flip missing");
  } else {
    ok("app-icon.astro: 8s round with 0.4s switch / 0.8s flip present");
  }

  if (
    !/@media\s*\(\s*prefers-reduced-motion:\s*reduce\s*\)\s*\{[\s\S]*?animation:\s*none/i.test(
      src,
    )
  ) {
    fail("app-icon.astro: prefers-reduced-motion must set animation: none");
  } else {
    ok("app-icon.astro: reduced-motion disables flip");
  }

  if (/setTimeout|setInterval|requestAnimationFrame/.test(src)) {
    fail("app-icon.astro: JS timers not allowed for flip (pure CSS)");
  } else {
    ok("app-icon.astro: no JS flip timers");
  }
}

if (!existsSync(dist)) {
  fail("dist/ missing — run yarn build first");
} else {
  assertAppIconInPage(readPage("index.html"), "en");
  assertAppIconInPage(readPage("zh/index.html"), "zh");
}

if (!existsSync(navbarSrc)) {
  fail("src/components/navbar/navbar.astro missing");
} else {
  const navbar = readFileSync(navbarSrc, "utf8");
  if (!/app-icon\.astro/.test(navbar) && !/AppIcon/.test(navbar)) {
    fail("navbar does not host App Icon component");
  } else {
    ok("navbar hosts App Icon component");
  }
}

if (!existsSync(appIconSrc)) {
  fail("src/components/app-icon.astro missing");
} else {
  assertFlipContract(readFileSync(appIconSrc, "utf8"));
}

if (process.exitCode) {
  console.error("\nApp Icon seam check failed.");
  process.exit(1);
}
console.log("\nApp Icon seam check passed.");
