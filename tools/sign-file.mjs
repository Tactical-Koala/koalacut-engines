// Sign any file with the same key as manifest.json, e.g. KoalaCut's update feed:
//   node tools/sign-file.mjs updates.json          -> updates.json.sig
//   node tools/sign-file.mjs <file> --key <path>
// Uses KOALACUT_SIGNING_KEY, or %USERPROFILE%\.koalacut\manifest-signing.pem (same as sign.mjs).
// KoalaCut checks the .sig against the public key built into it (server/signatures.ts).
import { createPrivateKey, sign } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { DEFAULT_PRIVATE_KEY, PUBLIC_KEY, args, verifyManifestSignature } from './lib.mjs';

const a = args();
const file = a._[0];
if (!file || !existsSync(file)) {
  console.error('Usage: node tools/sign-file.mjs <file>   (the file must exist)');
  process.exit(1);
}
const privPath = a.key || DEFAULT_PRIVATE_KEY;
if (!existsSync(privPath)) {
  console.error(`No private key at ${privPath}. Set KOALACUT_SIGNING_KEY to where it is (see README).`);
  process.exit(1);
}

const bytes = readFileSync(file);
if (bytes.includes(13)) {
  console.error(`${file} has Windows (CRLF) line endings. Save it with LF (Unix) line endings, then sign again.`);
  process.exit(1);
}

// KoalaCut's update feed: refuse to sign one KoalaCut would refuse to use.
if (basename(file).toLowerCase() === 'updates.json') {
  let feed;
  try {
    feed = JSON.parse(bytes.toString('utf8'));
  } catch {
    console.error('updates.json is not valid JSON.');
    process.exit(1);
  }
  const problems = [];
  if (typeof feed.version !== 'string' || !/^\d+\.\d+\.\d+/.test(feed.version)) problems.push('"version" must look like 0.9.2');
  if (feed.url !== undefined) {
    const bad = typeof feed.url === 'string' ? (feed.url.startsWith('https://') ? null : 'must be https') : 'must be text';
    if (bad) problems.push(`"url" ${bad}`);
    if (typeof feed.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(feed.sha256)) problems.push('"sha256" (64 lowercase hex characters) is required when there is a "url"');
    if (!Number.isInteger(feed.size) || feed.size <= 0) problems.push('"size" (bytes) is required when there is a "url"');
  }
  if (feed.page !== undefined && (typeof feed.page !== 'string' || !feed.page.startsWith('https://'))) problems.push('"page" must be an https link');
  if (feed.notes !== undefined && (typeof feed.notes !== 'string' || feed.notes.length > 300)) problems.push('"notes" must be text, 300 characters at most');
  if (problems.length) {
    console.error('Not signed. Fix these in updates.json first:');
    for (const p of problems) console.error('  - ' + p);
    process.exit(1);
  }
  // The zip may live on any https host: its sha256 (signed here) is what KoalaCut checks.
}

const sigPath = `${file}.sig`;
writeFileSync(sigPath, sign(null, bytes, createPrivateKey(readFileSync(privPath))).toString('base64') + '\n');
const ok = existsSync(PUBLIC_KEY) && verifyManifestSignature(bytes, readFileSync(sigPath, 'utf8'), readFileSync(PUBLIC_KEY, 'utf8'));
if (!ok) {
  console.error(`Signed, but ${sigPath} does NOT match tools/public-key.pem. Wrong key?`);
  process.exit(1);
}
console.log(`Signed ${file} -> ${sigPath} (checked against tools/public-key.pem).`);
