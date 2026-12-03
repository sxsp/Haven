'use strict';

// The Dopame renderer parses stylesheets but does not resolve @import, and
// Haven's whole design lives in css/style.css's imports. Serve that one URL
// with its imports inlined, in the same order, so the cascade is unchanged.
// Static files still serve every other .css.
const fs = require('fs');
const path = require('path');

const IMPORT_RE = /@import\s+url\(\s*['"]?\/css\/([^'")?\s]+)(?:\?[^'")]*)?['"]?\s*\)\s*;/g;
const MAX_DEPTH = 4;

module.exports = function styleBundle(webRoot) {
  const cssDir = path.join(webRoot, 'css');
  const cache = new Map(); // absolute path -> { mtimeMs, text }

  function read(file) {
    if (file.includes('/') || file.includes('\\')) throw new Error('bad stylesheet name');
    const filePath = path.join(cssDir, file);
    const stat = fs.statSync(filePath);
    const hit = cache.get(filePath);
    if (hit && hit.mtimeMs === stat.mtimeMs) return hit.text;
    const text = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
    cache.set(filePath, { mtimeMs: stat.mtimeMs, text });
    return text;
  }

  function expand(text, depth) {
    if (depth >= MAX_DEPTH) return text;
    return text.replace(IMPORT_RE, (match, file) => {
      try { return expand(read(file), depth + 1); } catch { return ''; }
    });
  }

  return function serveStyleBundle(req, res) {
    try {
      res.type('text/css').set('Cache-Control', 'no-cache').send(expand(read('style.css'), 0));
    } catch (err) {
      console.warn('[css] style bundle unavailable:', err.message);
      res.status(500).type('text/plain').send('styles unavailable');
    }
  };
};
