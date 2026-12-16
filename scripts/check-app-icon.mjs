/**
 * Seam check: App Icon component external behavior (vector mark in navbar).
 * Run after `yarn build`. Blink / reduced-motion is ticket #3 — not asserted here.
 */
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const dist = join(root, "dist");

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

  // Vector SVG text "Lob" inside the mark (not only the adjacent title).
  if (!/<svg[\s\S]*?<text[\s\S]*?>Lob<\/text>[\s\S]*?<\/svg>/i.test(html)) {
    fail(`${label}: SVG <text>Lob</text> missing`);
  } else {
    ok(`${label}: SVG text Lob present`);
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

if (process.exitCode) {
  console.error("\nApp Icon seam check failed.");
  process.exit(1);
}
console.log("\nApp Icon seam check passed.");
