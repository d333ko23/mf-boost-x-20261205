// Boost X entry: publishes the quoted posts for the house to score.
// The house reads POSTS.json from the repository; this program validates
// the list and mirrors it into the output directory, so a sandbox run
// leaves exactly the bytes the repository carries.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";

const raw = readFileSync(join(botDir, "POSTS.json"));
const parsed = JSON.parse(raw.toString("utf8")) as { posts: string[] };

if (!Array.isArray(parsed.posts) || parsed.posts.length < 1 || parsed.posts.length > 4) {
  throw new Error("POSTS.json must list between one and four posts");
}

const seen = new Set<string>();
for (const url of parsed.posts) {
  if (!/^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/\d+$/.test(url)) {
    throw new Error(`not an X post URL: ${url}`);
  }
  if (seen.has(url)) {
    throw new Error(`duplicate post: ${url}`);
  }
  seen.add(url);
}

mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "POSTS.json");
writeFileSync(outPath, raw);

// Read the published copy back and prove it carries the same bytes, so a
// truncated or re-encoded write can never pass silently.
const published = readFileSync(outPath);
if (!published.equals(raw)) {
  throw new Error("published POSTS.json differs from the repository copy");
}
const digest = createHash("sha256").update(published).digest("hex");
console.log(`published ${parsed.posts.length} posts, sha256 ${digest}`);
