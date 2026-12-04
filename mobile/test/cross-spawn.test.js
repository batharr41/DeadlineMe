#!/usr/bin/env node
/**
 * Guards GHSA-ghv9-86vm-4v8m (CVE-2026-137199): cross-spawn < 7.1.0 is
 * vulnerable to command injection on Windows when spawning batch files. The
 * fixed version is 7.1.0, and this repository pins that version.
 *
 * This test reads the committed lockfile (the source of truth for installs) and
 * fails if it resolves a vulnerable cross-spawn. It runs with plain Node and no
 * external dependencies, so it works in any environment.
 */
'use strict';

const fs = require('fs');
const path = require('path');

function parseVersion(v) {
  const parts = String(v).split('.').map((p) => parseInt(p, 10));
  while (parts.length < 3) parts.push(0);
  return parts;
}

function isFixedVersion(v) {
  const [major, minor, patch] = parseVersion(v);
  // Vulnerable: < 7.1.0.
  return major > 7 || (major === 7 && (minor > 1 || (minor === 1 && patch >= 0)));
}

function main() {
  const lockfilePath = path.join(__dirname, '..', 'package-lock.json');
  const lockfile = JSON.parse(fs.readFileSync(lockfilePath, 'utf8'));
  const entry = lockfile.packages && lockfile.packages['node_modules/cross-spawn'];

  if (!entry || !entry.version) {
    console.error('FAIL: cross-spawn entry missing from package-lock.json');
    process.exit(1);
  }

  const version = entry.version;
  if (isFixedVersion(version)) {
    console.log(`OK: cross-spawn resolves to ${version} (>= 7.1.0, not vulnerable)`);
    return;
  }

  console.error(
    `FAIL: cross-spawn resolves to ${version}, which is vulnerable to ` +
      'command injection on Windows when spawning batch files ' +
      '(GHSA-ghv9-86vm-4v8m). Bump it to >= 7.1.0.'
  );
  process.exit(1);
}

main();
