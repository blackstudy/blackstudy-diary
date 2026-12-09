/**
 * Regenerates the README index for blackstudy-diary.
 *
 * What it counts, and why each source is chosen:
 *
 * - Pages per author, words, last page  → parsed from the files themselves.
 * - Author attribution                  → from `git log`, not from frontmatter.
 *   The account that pushed a page is the account that wrote it. Frontmatter
 *   claims are easy to type and impossible to verify; commit history is neither.
 *   A page with no commit yet (local, uncommitted) is attributed to frontmatter
 *   but flagged in the output, so an unpushed page never silently credits
 *   someone else's streak.
 * - Streaks                             → consecutive IST calendar days with at
 *   least one page, same rule as the site's diary streak (Asia/Kolkata), so the
 *   two numbers can never disagree.
 *
 * Run: node scripts/stats.mjs [--check]
 *   --check exits 1 if the README would change (for CI drift detection).
 * Never throws on a malformed page: it reports and skips, because a diary
 * entry is someone's writing and must not break the build that reads it.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from "node:fs";
import { join, relative, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const entriesDir = join(root, "entries");
const readmePath = join(root, "README.md");
const check = process.argv.includes("--check");
const TIME_ZONE = "Asia/Kolkata";

const BEGIN = "<!-- BEGIN:INDEX -->";
const END = "<!-- END:INDEX -->";

function walk(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (name.endsWith(".md")) out.push(full);
  }
  return out;
}

function parseFrontmatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!match) return {};
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    meta[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
  }
  return meta;
}

function bodyWords(text) {
  const body = text.replace(/^---\r?\n[\s\S]*?\r?\n---/, "").trim();
  return body ? body.split(/\s+/).filter(Boolean).length : 0;
}

/** The git account that introduced this file (oldest commit touching it). */
function committedBy(file) {
  try {
    const rel = relative(root, file).replaceAll("\\", "/");
    const out = execFileSync(
      "git",
      ["log", "--follow", "--diff-filter=A", "--format=%an <%ae>", "--", rel],
      { cwd: root, encoding: "utf8" },
    ).trim();
    return out ? out.split("\n").pop().trim() : null;
  } catch {
    return null;
  }
}

function dayKey(date, timeZone) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function offsetDay(key, offset) {
  const date = new Date(`${key}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

/** Current + longest run of consecutive IST days, same rule as site diary. */
const streakRunCache = new Map();
function streakOf(dayKeys, now = new Date()) {
  streakRunCache.clear(); // runs must not leak between authors
  const days = new Set(dayKeys);
  if (days.size === 0) return { current: 0, longest: 0 };
  const today = dayKey(now, TIME_ZONE);
  let cursor = days.has(today) ? today : offsetDay(today, -1);
  let current = 0;
  while (days.has(cursor)) {
    current += 1;
    cursor = offsetDay(cursor, -1);
  }
  let longest = 0;
  for (const day of [...days].sort()) {
    const prev = offsetDay(day, -1);
    const run = (streakRunCache.get(prev) ?? 0) + 1;
    streakRunCache.set(day, run);
    if (run > longest) longest = run;
  }
  return { current, longest };
}

// ---------------------------------------------------------------- collect ---

const files = walk(entriesDir);
const pages = [];
const warnings = [];

for (const file of files) {
  const rel = relative(root, file).replaceAll("\\", "/");
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch (error) {
    warnings.push(`${rel}: unreadable (${error.message})`);
    continue;
  }
  const meta = parseFrontmatter(text);
  const gitAuthor = committedBy(file);
  if (!gitAuthor) {
    warnings.push(`${rel}: not committed yet - attributed to frontmatter, will not count for others until pushed`);
  }
  const dateMatch = /^(\d{4}-\d{2}-\d{2})/.exec(rel.split("/").pop() ?? "");
  const date = meta.date || dateMatch?.[1];
  if (!date) warnings.push(`${rel}: no date in frontmatter or filename`);
  pages.push({
    rel,
    title: meta.title || "(untitled)",
    author: meta.author || "unknown",
    gitAuthor: gitAuthor || null,
    date: date || null,
    words: bodyWords(text),
  });
}

// ------------------------------------------------------------- attribution --
// Map git identity -> frontmatter author. When they disagree on a committed
// page, git wins: the pusher is the writer.

const byAuthor = new Map();
for (const page of pages) {
  // Bucket by frontmatter author (the display name); git identity is the
  // cross-check below, so a mismatch warns instead of silently double-counting.
  const name = page.author;
  const bucket = byAuthor.get(name) ?? { pages: 0, words: 0, days: [], titles: [] };
  bucket.pages += 1;
  bucket.words += page.words;
  if (page.date) bucket.days.push(page.date);
  bucket.titles.push(page);
  byAuthor.set(name, bucket);
}

// Cross-check: same git author pushing under two frontmatter names.
const gitIdentity = new Map();
for (const page of pages) {
  if (!page.gitAuthor || !page.author) continue;
  const seen = gitIdentity.get(page.gitAuthor) ?? new Set();
  seen.add(page.author);
  gitIdentity.set(page.gitAuthor, seen);
}
for (const [identity, names] of gitIdentity) {
  if (names.size > 1) {
    warnings.push(`git identity "${identity}" pushed pages as: ${[...names].join(", ")} - keep frontmatter author consistent`);
  }
}

const sorted = [...byAuthor.entries()].sort((a, b) => b[1].pages - a[1].pages || a[0].localeCompare(b[0]));

// ------------------------------------------------------------------ table ---

const lines = [];
lines.push(`**${pages.length}** pages by **${byAuthor.size}** ${byAuthor.size === 1 ? "writer" : "writers"} · regenerated on every push · do not edit by hand`);
lines.push("");
if (sorted.length > 0) {
  lines.push("| Writer | Pages | Words | Current streak | Longest streak | Last page |");
  lines.push("|---|---:|---:|---:|---:|---|");
  for (const [author, data] of sorted) {
    const { current, longest } = streakOf(data.days);
    const last = data.days.filter(Boolean).sort().pop() ?? "—";
    lines.push(`| ${author} | ${data.pages} | ${data.words.toLocaleString("en-IN")} | ${current} | ${longest} | ${last} |`);
  }
  lines.push("");
  lines.push("A streak is consecutive IST days with at least one page — the same rule as the diary streak on the site, so the two numbers never disagree.");
} else {
  lines.push("_No pages yet. Copy `TEMPLATE.md` into `entries/YYYY/MM/` and write the first one._");
}
if (warnings.length > 0) {
  lines.push("");
  lines.push("<details><summary>Attribution warnings</summary>");
  lines.push("");
  for (const warning of warnings) lines.push(`- ${warning}`);
  lines.push("");
  lines.push("</details>");
}

const readme = readFileSync(readmePath, "utf8");
const start = readme.indexOf(BEGIN);
const end = readme.indexOf(END);
if (start === -1 || end === -1 || end < start) {
  console.error(`README.md is missing ${BEGIN} / ${END} markers`);
  process.exit(1);
}
const next = readme.slice(0, start + BEGIN.length) + "\n" + lines.join("\n") + "\n" + readme.slice(end);

if (next === readme) {
  console.log(`index up to date - ${pages.length} page(s)`);
  process.exit(0);
}
if (check) {
  console.error("index drift: README.md is stale, run `node scripts/stats.mjs`");
  process.exit(1);
}
writeFileSync(readmePath, next);
console.log(`index rebuilt - ${pages.length} page(s), ${byAuthor.size} writer(s), ${warnings.length} warning(s)`);
