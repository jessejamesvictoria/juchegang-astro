// @ts-check
import { readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { defineConfig, fontProviders } from 'astro/config';

import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Every character the site can show in Korean type: printable ASCII plus each
 * non-ASCII character found anywhere in src/.
 *
 * Noto Serif KR holds about 20,000 glyphs. Served the usual way, in slices, the
 * homepage downloaded twenty of them (870 KB) to draw the roughly 370 Korean
 * characters this site uses. Listing the characters lets the font be built with
 * those glyphs alone. The scan runs on every build, so new Korean copy is picked
 * up without anyone maintaining a list. Text that only arrives at runtime would
 * not be seen by it and would fall back to the system Korean font.
 */
function charactersInSource(dir = 'src') {
  const found = new Set();
  for (let code = 0x20; code < 0x7f; code++) found.add(String.fromCharCode(code));
  const walk = (folder) => {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const path = join(folder, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (/^\.(astro|tsx?|jsx?|mdx?|json|css|html)$/.test(extname(entry.name))) {
        for (const char of readFileSync(path, 'utf8')) {
          if (char.codePointAt(0) > 0x7f) found.add(char);
        }
      }
    }
  };
  walk(dir);
  return [...found].sort();
}

const google = fontProviders.google();

// https://astro.build/config
export default defineConfig({
  // The address every canonical link, Open Graph URL and sitemap entry is built
  // from. It must be a domain that serves this site. kim.juche.org is attached
  // to the Vercel project but still waits on its DNS verification record and
  // answers 404, so this points at the domain that works. Switch it back to
  // https://kim.juche.org once that domain loads.
  site: 'https://kim.han-minjok.org',
  integrations: [react()],

  // Fonts are downloaded at build time and served from this site: no request to
  // Google from a visitor's browser, and no render-blocking stylesheet on
  // another host. Weights are ranges because all four are variable fonts, so one
  // file covers every weight in use.
  fonts: [
    {
      provider: google,
      name: 'Playfair Display',
      cssVariable: '--font-playfair',
      weights: ['400 900'],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['Georgia', 'serif'],
    },
    {
      provider: google,
      name: 'Source Sans 3',
      cssVariable: '--font-source-sans',
      weights: ['300 600'],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['system-ui', 'sans-serif'],
    },
    {
      provider: google,
      name: 'JetBrains Mono',
      cssVariable: '--font-jetbrains',
      weights: ['400 500'],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['ui-monospace', 'monospace'],
    },
    {
      provider: google,
      name: 'Noto Serif KR',
      cssVariable: '--font-noto-serif-kr',
      weights: ['400 700'],
      styles: ['normal'],
      fallbacks: ['Apple SD Gothic Neo', 'serif'],
      options: { experimental: { glyphs: charactersInSource() } },
    },
  ],

  vite: {
    plugins: [tailwindcss()],
    build: {
      // Vite 8 minifies CSS with Lightning CSS, which drops vendor prefixes the
      // target browsers do not need. Without a target it assumes the newest
      // browsers and removes -webkit-backdrop-filter, which Safari needed until
      // version 18. These are Vite's own default targets.
      cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4'],
      rollupOptions: {
        onwarn(warning, warn) {
          // Suppress benign Vite warning from Astro internals about unused remote pattern helpers
          // (imported but not used inside node_modules/astro/dist/assets/utils/remotePattern.js)
          if (
            warning.code === 'UNUSED_EXTERNAL_IMPORT' &&
            warning.id?.includes('remotePattern.js')
          ) {
            return;
          }
          warn(warning);
        }
      }
    }
  }
});
