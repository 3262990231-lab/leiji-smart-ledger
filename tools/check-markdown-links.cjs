#!/usr/bin/env node

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const listOutput = execFileSync(
  'git',
  ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
  { cwd: root, encoding: 'utf8' }
);

const publishedFiles = new Set(
  listOutput
    .split('\0')
    .filter(Boolean)
    .map((file) => file.replace(/\\/g, '/'))
);

const publishedDirectories = new Set(['.']);
for (const file of publishedFiles) {
  let current = path.posix.dirname(file);
  while (current !== '.') {
    publishedDirectories.add(current);
    current = path.posix.dirname(current);
  }
}

const markdownFiles = [...publishedFiles]
  .filter((file) => file.toLowerCase().endsWith('.md'))
  .sort();

function stripCodeFences(source) {
  const lines = source.split(/\r?\n/);
  let inFence = false;
  let fenceMarker = '';
  const kept = [];

  for (const line of lines) {
    const match = line.match(/^\s*(```+|~~~+)/);
    if (match) {
      if (!inFence) {
        inFence = true;
        fenceMarker = match[1][0];
      } else if (match[1][0] === fenceMarker) {
        inFence = false;
        fenceMarker = '';
      }
      kept.push('');
      continue;
    }
    kept.push(inFence ? '' : line);
  }

  return kept.join('\n');
}

function collectLinks(source) {
  const withoutFences = stripCodeFences(source);
  const withoutInlineCode = withoutFences.replace(/`+[^`\n]*`+/g, '');
  const links = [];

  const inlinePattern =
    /!?\[[^\]\n]*\]\(\s*(?:<([^>\n]+)>|([^\s)\n]+))(?:\s+(?:"[^"\n]*"|'[^'\n]*'|\([^)\n]*\)))?\s*\)/g;
  for (const match of withoutInlineCode.matchAll(inlinePattern)) {
    links.push(match[1] || match[2]);
  }

  const referencePattern =
    /^\s{0,3}\[[^\]\n]+\]:\s*(?:<([^>\n]+)>|(\S+))/gm;
  for (const match of withoutInlineCode.matchAll(referencePattern)) {
    links.push(match[1] || match[2]);
  }

  return [...new Set(links)];
}

function isExternal(destination) {
  return (
    /^(?:https?:|mailto:|tel:|data:|codex:)/i.test(destination) ||
    destination.startsWith('#') ||
    destination.startsWith('//')
  );
}

function normalizeDestination(destination) {
  let value = destination.trim();
  if (value.startsWith('<') && value.endsWith('>')) {
    value = value.slice(1, -1);
  }
  value = value.split('#', 1)[0].split('?', 1)[0];
  try {
    value = decodeURIComponent(value);
  } catch {
    // Keep the original value so the report exposes malformed encoding.
  }
  return value.replace(/\\/g, '/');
}

function resolvePublishedTarget(markdownFile, destination) {
  const normalized = normalizeDestination(destination);
  if (!normalized) {
    return { ok: true, target: '' };
  }

  if (/^[A-Za-z]:\//.test(normalized) || normalized.startsWith('//')) {
    return { ok: false, target: normalized, reason: 'local absolute path' };
  }

  const target = normalized.startsWith('/')
    ? path.posix.normalize(normalized.slice(1))
    : path.posix.normalize(path.posix.join(path.posix.dirname(markdownFile), normalized));

  if (target === '..' || target.startsWith('../')) {
    return { ok: false, target, reason: 'escapes repository' };
  }

  if (publishedFiles.has(target) || publishedDirectories.has(target)) {
    return { ok: true, target };
  }

  const filesystemTarget = path.join(root, target);
  return {
    ok: false,
    target,
    reason: fs.existsSync(filesystemTarget)
      ? 'exists locally but is not published'
      : 'target not found'
  };
}

const broken = [];
let checked = 0;

for (const markdownFile of markdownFiles) {
  const absolutePath = path.join(root, markdownFile);
  const source = fs.readFileSync(absolutePath, 'utf8');
  for (const destination of collectLinks(source)) {
    if (isExternal(destination)) {
      continue;
    }
    checked += 1;
    const result = resolvePublishedTarget(markdownFile, destination);
    if (!result.ok) {
      broken.push({
        source: markdownFile,
        destination,
        target: result.target,
        reason: result.reason
      });
    }
  }
}

const byReason = new Map();
const byTarget = new Map();
for (const item of broken) {
  byReason.set(item.reason, (byReason.get(item.reason) || 0) + 1);
  byTarget.set(item.target, (byTarget.get(item.target) || 0) + 1);
}

console.log(`Markdown files: ${markdownFiles.length}`);
console.log(`Relative links checked: ${checked}`);
console.log(`Broken links: ${broken.length}`);
if (checked > 0) {
  console.log(`Broken rate: ${((broken.length / checked) * 100).toFixed(1)}%`);
}

if (broken.length > 0) {
  console.log('\nBy reason:');
  for (const [reason, count] of [...byReason].sort((a, b) => b[1] - a[1])) {
    console.log(`- ${reason}: ${count}`);
  }

  console.log('\nTop missing targets:');
  for (const [target, count] of [...byTarget]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)) {
    console.log(`- ${target}: ${count}`);
  }

  console.log('\nFirst broken links:');
  for (const item of broken.slice(0, 80)) {
    console.log(
      `- ${item.source} -> ${item.destination} (${item.reason}; target=${item.target})`
    );
  }
  process.exitCode = 1;
} else {
  console.log('MARKDOWN_LINKS_OK');
}
