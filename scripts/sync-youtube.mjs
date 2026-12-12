/* Keep data/videos.json in step with the channel.
   Reads YouTube's public uploads feed (no key, no quota, updated by YouTube),
   merges it into the file we already have so older videos are never dropped,
   and keeps the fields the site already shows (views, type, big thumbnails).
   Run it on a schedule; it is safe to run as often as you like. */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const channelId = process.env.YOUTUBE_CHANNEL_ID || "UCbkBJHqhKCcBPc6uUTTG1fA";
const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
const file = new URL("../data/videos.json", import.meta.url);

const decode = (s) => String(s || "")
  .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));

function gameFor(text) {
  const s = String(text || "").toLowerCase();
  if (/gta|grand theft/.test(s)) return "GTA VI";
  if (/fortnite/.test(s)) return "Fortnite";
  if (/minecraft/.test(s)) return "Minecraft";
  if (/\bai\b|generated|cinematic/.test(s)) return "AI Video";
  return "Other";
}

let existing = { videos: [] };
try {
  existing = JSON.parse(await readFile(file, "utf8"));
} catch (e) { /* first run: no file yet */ }
const previous = new Map((existing.videos || []).map((v) => [v.videoId, v]));

const res = await fetch(feedUrl, { headers: { "user-agent": "ZayroClipsFeedBot/1.0 (+https://zayroclips.github.io/)" } });
const xml = await res.text();
if (!res.ok || !xml.includes("<feed") || !xml.includes("youtube.com")) {
  throw new Error(`YouTube feed was not valid (status ${res.status}); keeping the existing file.`);
}

const fresh = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, entry]) => {
  const tag = (name) => {
    const m = entry.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
    return m ? decode(m[1]) : "";
  };
  const videoId = (entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1] || "";
  const title = tag("title");
  const description = tag("media:description");
  const publishedAt = tag("published") || null;
  const old = previous.get(videoId) || {};
  return {
    videoId,
    title,
    game: old.game || gameFor(`${title} ${description}`),
    publishedAt,
    thumbnail: `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
    type: old.type || "SHORTS",
    views: typeof old.views === "number" ? old.views : null
  };
}).filter((v) => v.videoId);

if (!fresh.length) throw new Error("The feed parsed but held no videos; keeping the existing file.");

const merged = [...fresh];
for (const old of existing.videos || []) {
  if (!merged.some((v) => v.videoId === old.videoId)) merged.push(old);
}
merged.sort((a, b) => String(b.publishedAt || "").localeCompare(String(a.publishedAt || "")));

const before = (existing.videos || []).map((v) => v.videoId).join(",");
const after = merged.map((v) => v.videoId).join(",");
if (before === after && existing.updatedAt) {
  console.log(`No change: ${merged.length} videos already current.`);
  process.exit(0);
}

await mkdir(new URL("../data/", import.meta.url), { recursive: true });
await writeFile(file, JSON.stringify({
  updatedAt: new Date().toISOString(),
  source: "youtube-rss+merge",
  channelId,
  videos: merged
}, null, 1) + "\n");
console.log(`Synced ${merged.length} videos (${fresh.length} from the feed) for ${channelId}`);

// The hosted workflow commits the staged files. Its checkout is shallow and
// does not use the local publish hook, so stage the sitemap here as well.
if (process.env.GITHUB_ACTIONS === 'true') {
  const cwd = fileURLToPath(new URL('../', import.meta.url));
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  if (git('rev-parse', '--is-shallow-repository') === 'true') git('fetch', '--unshallow', 'origin');
  git('add', '--', 'data/videos.json');
  execFileSync(process.execPath, ['scripts/update-sitemap.mjs', '--staged'], { cwd, stdio: 'inherit' });
  git('add', '--', 'sitemap.xml');
}
