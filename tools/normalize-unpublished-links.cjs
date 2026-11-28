#!/usr/bin/env node

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const writeChanges = process.argv.includes('--write');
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

const inlineLinkPattern =
  /(!?)\[([^\]\n]*)\]\(\s*(?:<([^>\n]+)>|([^\s)\n]+))(?:\s+(?:"[^"\n]*"|'[^'\n]*'|\([^)\n]*\)))?\s*\)/g;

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
    // Keep malformed encoding visible in the formatted path.
  }
  return value.replace(/\\/g, '/');
}

function resolveTarget(markdownFile, destination) {
  const normalized = normalizeDestination(destination);
  if (!normalized) {
    return { ok: true, target: '' };
  }

  if (/^[A-Za-z]:\//.test(normalized)) {
    return { ok: false, target: normalized, reason: 'absolute' };
  }

  const target = normalized.startsWith('/')
    ? path.posix.normalize(normalized.slice(1))
    : path.posix.normalize(path.posix.join(path.posix.dirname(markdownFile), normalized));

  if (target === '..' || target.startsWith('../')) {
    return { ok: false, target, reason: 'escapes' };
  }

  if (publishedFiles.has(target) || publishedDirectories.has(target)) {
    return { ok: true, target };
  }

  return { ok: false, target, reason: 'unpublished' };
}

function codePath(value) {
  return String(value || '').replace(/`/g, '\u02cb');
}

function replacementFor(image, label, destination, markdownFile) {
  const result = resolveTarget(markdownFile, destination);
  if (result.ok) {
    return null;
  }

  const shownLabel = label.trim() || (image ? '本地图片' : '本地证据');
  const shownPath = codePath(result.target || normalizeDestination(destination));
  if (image) {
    return `${shownLabel}（本地未公开图片：\`${shownPath}\`）`;
  }
  return `${shownLabel}（本地未公开证据：\`${shownPath}\`）`;
}

function rewriteTextSegment(segment, markdownFile) {
  return segment.replace(
    inlineLinkPattern,
    (match, imageMarker, label, angleDestination, plainDestination) => {
      const destination = angleDestination || plainDestination;
      if (isExternal(destination)) {
        return match;
      }
      return (
        replacementFor(Boolean(imageMarker), label, destination, markdownFile) || match
      );
    }
  );
}

function rewriteOutsideInlineCode(source, markdownFile) {
  const inlineCodePattern = /`+[^`\n]*`+/g;
  let cursor = 0;
  let result = '';
  for (const match of source.matchAll(inlineCodePattern)) {
    result += rewriteTextSegment(source.slice(cursor, match.index), markdownFile);
    result += match[0];
    cursor = match.index + match[0].length;
  }
  result += rewriteTextSegment(source.slice(cursor), markdownFile);
  return result;
}

function rewriteFile(source, markdownFile) {
  const lines = source.split(/(?<=\n)/);
  let inFence = false;
  let fenceCharacter = '';
  let output = '';

  for (const line of lines) {
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!inFence) {
        inFence = true;
        fenceCharacter = marker[0];
      } else if (marker[0] === fenceCharacter) {
        inFence = false;
        fenceCharacter = '';
      }
      output += line;
      continue;
    }
    output += inFence ? line : rewriteOutsideInlineCode(line, markdownFile);
  }

  return output;
}

let changedFiles = 0;
let changedLinks = 0;
for (const markdownFile of markdownFiles) {
  const absolutePath = path.join(root, markdownFile);
  const source = fs.readFileSync(absolutePath, 'utf8');
  const rewritten = rewriteFile(source, markdownFile);
  if (rewritten !== source) {
    changedFiles += 1;
    changedLinks += source
      .split('\n')
      .reduce((count, line) => count + (line.match(inlineLinkPattern) || []).length, 0);
    if (writeChanges) {
      fs.writeFileSync(absolutePath, rewritten, 'utf8');
    }
  }
}

console.log(`Mode: ${writeChanges ? 'write' : 'dry-run'}`);
console.log(`Markdown files scanned: ${markdownFiles.length}`);
console.log(`Files with unpublished links: ${changedFiles}`);
console.log(`Inline links in changed lines: ${changedLinks}`);

if (!writeChanges) {
  console.log('Run with --write to replace unpublished Markdown links with code paths.');
}
