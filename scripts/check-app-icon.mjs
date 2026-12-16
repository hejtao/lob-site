/**
 * Seam check: App Icon component external behavior (vector mark in navbar;
 * blink + reduced-motion contract). Run after `yarn build`.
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

  // Vector SVG mark glyphs L + o + b (counters may be separate <text> nodes).
  const hasSvgLob =
    /<svg[\s\S]*?<text[\s\S]*?>Lob<\/text>[\s\S]*?<\/svg>/i.test(html) ||
    (/<svg[\s\S]*?<\/svg>/i.test(html) &&
      /<text[\s\S]*?>L<\/text>/i.test(html) &&
      /data-app-icon-counter[\s\S]*?>o<\/text>/i.test(html) &&
      /data-app-icon-counter[\s\S]*?>b<\/text>/i.test(html));
  if (!hasSvgLob) {
    fail(`${label}: SVG Lob mark glyphs missing`);
  } else {
    ok(`${label}: SVG Lob mark glyphs present`);
  }

  const counterCount = (html.match(/data-app-icon-counter/g) || []).length;
  if (counterCount < 2) {
    fail(`${label}: expected ≥2 data-app-icon-counter nodes, got ${counterCount}`);
  } else {
    ok(`${label}: o/b counters marked (${counterCount})`);
  }

  if (!/rounded-\[22\.37%\]/.test(html)) {
    fail(`${label}: 22.37% corner radius class missing`);
  } else {
    ok(`${label}: 22.37% radius present`);
  }
}

function assertBlinkContract(src) {
  if (!/@keyframes\s+[\w-]*blink/i.test(src) && !/@keyframes\s+app-icon-blink/i.test(src)) {
    fail("app-icon.astro: @keyframes blink missing");
  } else {
    ok("app-icon.astro: blink @keyframes present");
  }

  if (!/scaleY\s*\(\s*0\.12\s*\)/i.test(src) || !/scaleY\s*\(\s*1\s*\)/i.test(src)) {
    fail("app-icon.astro: vertical squash scaleY(0.12)/scaleY(1) missing");
  } else {
    ok("app-icon.astro: scaleY open/closed present");
  }

  // 3s + 0.3s blink + 6s + 0.3s blink = 9.6s loop (first open 3s, then 6s↔3s).
  if (!/9\.6s/.test(src)) {
    fail("app-icon.astro: 9.6s blink loop duration missing");
  } else {
    ok("app-icon.astro: 9.6s loop duration present");
  }

  if (
    !/@media\s*\(\s*prefers-reduced-motion:\s*reduce\s*\)\s*\{[\s\S]*?animation:\s*none/i.test(
      src,
    )
  ) {
    fail("app-icon.astro: prefers-reduced-motion must set animation: none");
  } else {
    ok("app-icon.astro: reduced-motion disables blink");
  }

  if (/setTimeout|setInterval|requestAnimationFrame/.test(src)) {
    fail("app-icon.astro: JS timers not allowed for blink (pure CSS)");
  } else {
    ok("app-icon.astro: no JS blink timers");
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
  assertBlinkContract(readFileSync(appIconSrc, "utf8"));
}

if (process.exitCode) {
  console.error("\nApp Icon seam check failed.");
  process.exit(1);
}
console.log("\nApp Icon seam check passed.");
