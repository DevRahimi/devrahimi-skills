#!/usr/bin/env node
// Validates every skill in skills/: frontmatter, naming, sizes and relative links.
// No dependencies. Run: node scripts/validate-skills.mjs
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, dirname, relative, resolve, basename } from "node:path";

const root = resolve(dirname(new URL(import.meta.url).pathname), "..");
const skillsDir = join(root, "skills");
const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MAX_LINES = 500;
const errors = [];
const warnings = [];
const names = new Map();

function walk(dir, depth = 0) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (!statSync(p).isDirectory()) continue;
    if (existsSync(join(p, "SKILL.md"))) out.push(p);
    else if (depth < 2) out.push(...walk(p, depth + 1));
  }
  return out;
}

// Minimal frontmatter reader: top-level `key: value` pairs and one nested map (metadata).
function frontmatter(text, file) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) {
    errors.push(`${file}: missing frontmatter block`);
    return null;
  }
  const data = {};
  let parent = null;
  for (const line of m[1].split("\n")) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const nested = line.match(/^\s{2,}([\w-]+):\s*(.*)$/);
    const top = line.match(/^([\w-]+):\s*(.*)$/);
    if (top) {
      const [, key, raw] = top;
      checkScalar(raw, `${file}: ${key}`);
      data[key] = raw === "" ? {} : unquote(raw);
      parent = raw === "" ? key : null;
    } else if (nested && parent) {
      const [, key, raw] = nested;
      checkScalar(raw, `${file}: ${parent}.${key}`);
      data[parent][key] = unquote(raw);
    } else {
      errors.push(`${file}: unreadable frontmatter line: ${line}`);
    }
  }
  return data;
}

function unquote(v) {
  const t = v.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) return t.slice(1, -1);
  return t;
}

// Plain (unquoted) YAML scalars break on ": " and " #", and can't start with some characters.
function checkScalar(raw, where) {
  const t = raw.trim();
  if (!t || t.startsWith('"') || t.startsWith("'")) return;
  if (t.includes(": ")) errors.push(`${where}: unquoted value contains ": " (quote it or rephrase)`);
  if (t.includes(" #")) errors.push(`${where}: unquoted value contains " #" (starts a YAML comment)`);
  if (/^[\[\]{}>|*&!%@`,?:-]\s?/.test(t)) errors.push(`${where}: unquoted value starts with a YAML indicator character`);
}

for (const dir of walk(skillsDir)) {
  const file = relative(root, join(dir, "SKILL.md"));
  const text = readFileSync(join(dir, "SKILL.md"), "utf8");
  const fm = frontmatter(text, file);
  if (!fm) continue;
  const folder = basename(dir);

  if (!fm.name) errors.push(`${file}: missing name`);
  else {
    if (!NAME.test(fm.name) || fm.name.length > 64) errors.push(`${file}: invalid name "${fm.name}"`);
    if (fm.name !== folder) errors.push(`${file}: name "${fm.name}" does not match folder "${folder}"`);
    if (names.has(fm.name)) errors.push(`${file}: name "${fm.name}" also used by ${names.get(fm.name)}`);
    names.set(fm.name, file);
  }
  if (!fm.description) errors.push(`${file}: missing description`);
  else if (fm.description.length > 1024) errors.push(`${file}: description is ${fm.description.length} chars (max 1024)`);
  if (fm.compatibility && fm.compatibility.length > 500) errors.push(`${file}: compatibility over 500 chars`);
  if (!fm.license) warnings.push(`${file}: no license`);

  const lines = text.split("\n").length;
  if (lines > MAX_LINES) errors.push(`${file}: ${lines} lines (max ${MAX_LINES})`);

  // Relative links in every markdown file of the skill must resolve.
  const mdFiles = [join(dir, "SKILL.md")];
  for (const sub of ["references", "assets"]) {
    const p = join(dir, sub);
    if (existsSync(p)) for (const f of readdirSync(p)) if (f.endsWith(".md")) mdFiles.push(join(p, f));
  }
  for (const md of mdFiles) {
    const body = readFileSync(md, "utf8").replace(/```[\s\S]*?```/g, "");
    for (const [, target] of body.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^(https?:|mailto:|#)/.test(target)) continue;
      const path = target.split("#")[0];
      if (!existsSync(resolve(dirname(md), path))) errors.push(`${relative(root, md)}: broken link ${target}`);
    }
  }
}

for (const w of warnings) console.warn(`warn  ${w}`);
for (const e of errors) console.error(`error ${e}`);
console.log(`${names.size} skills checked, ${errors.length} errors, ${warnings.length} warnings`);
process.exit(errors.length ? 1 : 0);
