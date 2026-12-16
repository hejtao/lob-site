/**
 * Seam check: App Icon component external behavior (vector mark in navbar;
 * blink + reduced-motion contract). Run after `yarn build`.
 */
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const dist = join(root, "dist");
const appIconSrc = join(root, "src/components/app-icon.astro");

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

  // Favicon stays static raster webp.
  if (!/rel="icon"[^>]*type="image\/webp"/i.test(html) && !/type="image\/webp"[^>]*rel="icon"/i.test(html)) {
    // Astro may reorder attributes; also accept href to hashed icon.webp
    if (!/rel="icon"[\s\S]{0,120}icon\.[^"]+\.webp/i.test(html)) {
      fail(`${label}: favicon static icon.webp missing`);
    } else {
      ok(`${label}: favicon still webp`);
    }
  } else {
    ok(`${label}: favicon still webp`);
  }

  // Cherry Bomb face on the mark + a font preload (EN and ZH).
  if (!/Cherry Bomb One/i.test(html)) {
    fail(`${label}: Cherry Bomb One font-family missing on mark`);
  } else {
    ok(`${label}: Cherry Bomb One on mark`);
  }
  const fontPreloadCount = (html.match(/rel="preload"[^>]*as="font"|as="font"[^>]*rel="preload"/gi) || [])
    .length;
  // EN: Bricolage + Inter + Cherry Bomb; ZH: Inter + Cherry Bomb (no Bricolage).
  const minPreloads = label.startsWith("zh") ? 2 : 3;
  if (fontPreloadCount < minPreloads) {
    fail(`${label}: expected ≥${minPreloads} font preloads, got ${fontPreloadCount}`);
  } else {
    ok(`${label}: font preloads (${fontPreloadCount})`);
  }

  // Adjacent title still present (navbar text Lob outside the SVG mark).
  if (!/tracking-tight text-black">Lob</.test(html) && !/>Lob<\/span>/.test(html)) {
    fail(`${label}: adjacent Lob title missing`);
  } else {
    ok(`${label}: adjacent Lob title present`);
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

  const glossary = join(root, "GLOSSARY.md");
  if (!existsSync(glossary)) {
    fail("GLOSSARY.md missing");
  } else {
    const g = readFileSync(glossary, "utf8");
    if (!/\*\*App Icon\*\*/.test(g)) {
      fail("GLOSSARY.md lacks **App Icon** term");
    } else {
      ok("GLOSSARY.md has App Icon term");
    }
  }

  const woff2 = join(root, "src/assets/fonts/cherry-bomb-one-lob.woff2");
  const ofl = join(root, "src/assets/fonts/OFL.txt");
  if (!existsSync(woff2)) fail("subset woff2 missing at src/assets/fonts/cherry-bomb-one-lob.woff2");
  else ok("subset woff2 present");
  if (!existsSync(ofl)) fail("OFL.txt missing beside font");
  else ok("OFL.txt present beside font");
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
