'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const readText = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const readBytes = (rel) => fs.readFileSync(path.join(ROOT, rel));

function matchesMagic(relPath) {
  const ext = path.extname(relPath).toLowerCase();
  const buf = readBytes(relPath);
  if (ext === '.png') {
    return buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  if (ext === '.jpg' || ext === '.jpeg') {
    return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === '.webp') {
    return (
      buf.length >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (ext === '.ico') {
    return buf.length >= 4 && buf[0] === 0x00 && buf[1] === 0x00 && buf[2] === 0x01 && buf[3] === 0x00;
  }
  if (ext === '.woff2') {
    return buf.length >= 4 && buf.subarray(0, 4).toString('ascii') === 'wOF2';
  }
  if (ext === '.svg') {
    return buf.toString('utf8').includes('<svg');
  }
  return true;
}

test('no external runtime CDNs or Google Fonts', () => {
  for (const page of ['index.html', 'privacy.html']) {
    const html = readText(page);
    for (const forbidden of ['cdn.tailwindcss.com', 'fonts.googleapis.com', 'fonts.gstatic.com']) {
      assert.equal(html.includes(forbidden), false, `${page} must not load ${forbidden}`);
    }
    for (const required of ['tailwind.min.css', 'style.css', 'script.js']) {
      assert.equal(html.includes(required), true, `${page} must link ${required}`);
    }
  }
});

test('all local asset references exist and match their file formats', () => {
  const indexHtml = readText('index.html');
  const privacyHtml = readText('privacy.html');
  const css = readText('style.css');
  const refs = new Set();

  for (const doc of [indexHtml, privacyHtml]) {
    for (const match of doc.matchAll(/(?:href|src)="([^"]+)"/g)) {
      refs.add(match[1]);
    }
  }
  for (const match of css.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) {
    refs.add(match[1]);
  }

  const localRefs = [...refs]
    .filter((ref) => !/^(?:https?:|mailto:|#|data:)/.test(ref))
    .map((ref) => ref.split('?')[0].split('#')[0].replace(/^\/+/, ''))
    .filter(Boolean);

  assert.ok(localRefs.length > 0, 'Expected local asset references');
  for (const rel of new Set(localRefs)) {
    const abs = path.join(ROOT, rel);
    assert.equal(fs.existsSync(abs), true, `Missing referenced asset: ${rel}`);
    assert.equal(matchesMagic(rel), true, `File magic bytes do not match extension: ${rel}`);
  }

  const heroSize = fs.statSync(path.join(ROOT, 'hero-bg.webp')).size;
  assert.ok(heroSize < 153600, `hero-bg.webp should stay under 150 KB (got ${heroSize} bytes)`);
});

test('SEO, Open Graph, JSON-LD, and webmanifest are valid and consistent', () => {
  const html = readText('index.html');
  const ldBlocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.ok(ldBlocks.length > 0, 'Expected JSON-LD block in index.html');

  const ld = JSON.parse(ldBlocks[0][1]);
  assert.equal(ld.logo, 'https://gotalent.agency/icon-512.png');
  assert.equal(ld.image, 'https://gotalent.agency/og-preview.jpg');
  assert.equal('review' in ld, false, 'JSON-LD must not include hidden review ratings');
  assert.ok(Array.isArray(ld.sameAs));
  assert.ok(ld.sameAs.includes('https://www.linkedin.com/company/gotalent-agency/'));
  assert.ok(ld.sameAs.includes('https://www.threads.com/@gotalent_agency'));
  assert.match(html, /<meta property="og:image:type" content="image\/jpeg">/);

  const manifest = JSON.parse(readText('site.webmanifest'));
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0);
  for (const icon of manifest.icons) {
    const rel = icon.src.replace(/^\/+/, '');
    assert.equal(fs.existsSync(path.join(ROOT, rel)), true, `Missing manifest icon: ${rel}`);
    assert.equal(matchesMagic(rel), true, `Invalid manifest icon format: ${rel}`);
  }
});

test('security, accessibility, and unified button tokens hold', () => {
  const indexHtml = readText('index.html');
  const privacyHtml = readText('privacy.html');
  const js = readText('script.js');

  assert.match(indexHtml, /id="osm-iframe"[^>]*referrerpolicy="no-referrer"/);
  assert.match(indexHtml, /id="osm-iframe"[^>]*sandbox="[^"]*allow-scripts[^"]*"/);
  assert.match(indexHtml, /id="serviceModal"[^>]*role="dialog"[^>]*aria-modal="true"/);
  assert.match(indexHtml, /class="[^"]*max-h-\[90vh\][^"]*overflow-y-auto[^"]*"[^>]*id="modalContainer"/);

  for (const [name, doc] of [['index.html', indexHtml], ['privacy.html', privacyHtml]]) {
    assert.equal(doc.includes('text-gray-500'), false, `${name} should not use low-contrast text-gray-500`);
    for (const m of doc.matchAll(/class="([^"]*)"/g)) {
      const cls = m[1].split(/\s+/);
      if (cls.includes('focus:outline-none')) {
        const hasFocusReplacement = cls.some((c) => /^focus(?:-visible)?:ring-/.test(c));
        assert.equal(hasFocusReplacement, true, `${name} strips focus outline without ring replacement: ${m[1]}`);
      }
    }
    assert.equal(doc.includes('aria-controls="mobile-menu"'), true, `${name} mobile toggle needs aria-controls`);

    for (const m of doc.matchAll(/<button\b[^>]*class="([^"]+)"[^>]*>/g)) {
      const cls = m[1].split(/\s+/);
      assert.equal(cls.includes('rounded-lg'), true, `${name} button missing rounded-lg: ${m[1]}`);
      assert.equal(cls.includes('rounded-full') || cls.includes('rounded'), false, `${name} button wrong radius: ${m[1]}`);
      for (const bad of ['text-xs', 'text-lg', 'sm:text-base', 'font-extrabold', 'font-black']) {
        assert.equal(cls.includes(bad), false, `${name} button should not use ${bad}: ${m[1]}`);
      }
    }

    for (const m of doc.matchAll(/<a\b[^>]*class="([^"]*(?:bg-gold|bg-dark-700)[^"]*)"[^>]*>/g)) {
      const cls = m[1].split(/\s+/);
      for (const req of ['rounded-lg', 'font-sans', 'text-sm', 'font-bold']) {
        assert.equal(cls.includes(req), true, `${name} CTA missing ${req}: ${m[1]}`);
      }
      for (const bad of ['rounded-full', 'text-xs', 'text-lg', 'sm:text-base', 'font-extrabold', 'font-black']) {
        assert.equal(cls.includes(bad), false, `${name} CTA should not use ${bad}: ${m[1]}`);
      }
    }
  }

  assert.equal(js.includes('innerHTML'), false, 'script.js must avoid innerHTML');
  assert.equal(js.includes('.catch(() => {})'), false, 'script.js must not silently swallow errors');
});

test('compiled tailwind.min.css contains dynamic script.js classes', () => {
  const tw = readText('tailwind.min.css');
  for (const token of [
    'scale-100',
    'opacity-100',
    'bg-gold',
    '\\!text-black',
    'border-emerald-500\\/40',
    'border-red-500\\/40',
  ]) {
    assert.equal(tw.includes(token), true, `tailwind.min.css missing required token: ${token}`);
  }
});
