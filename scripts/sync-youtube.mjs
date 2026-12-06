/* Pull the channel's public uploads from the YouTube RSS feed into data/videos.json.
   No API key and no quota: the feed is public and updated by YouTube itself.
   Runs in GitHub Actions every six hours. */
import { writeFile, mkdir } from "node:fs/promises";

const channelId = process.env.YOUTUBE_CHANNEL_ID || "UCbkBJHqhKCcBPc6uUTTG1fA";
const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
const output = new URL("../data/videos.json", import.meta.url);

const decode = (s) => String(s || "")
  .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'");

function gameFor(text) {
  const s = String(text || "").toLowerCase();
  if (/gta|grand theft/.test(s)) return "GTA VI";
  if (/fortnite/.test(s)) return "Fortnite";
  if (/minecraft/.test(s)) return "Minecraft";
  if (/\bai\b|generated|cinematic/.test(s)) return "AI Video";
  return "Other";
}

const res = await fetch(feedUrl, { headers: { "user-agent": "ZayroClipsFeedBot/1.0 (+https://zayroclips.github.io/)" } });
const xml = await res.text();
if (!res.ok || !xml.includes("<feed") || !xml.includes("youtube.com")) {
  throw new Error(`YouTube RSS feed response was not valid (status ${res.status}).`);
}

const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, entry]) => {
  const tag = (name) => {
    const m = entry.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
    return m ? decode(m[1]) : "";
  };
  const videoId = (entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1] || "";
  const title = tag("title");
  const description = tag("media:description");
  const publishedAt = tag("published");
  return {
    videoId,
    title,
    publishedAt: publishedAt || null,
    thumbnail: videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : "",
    game: gameFor(`${title} ${description}`)
  };
}).filter((v) => v.videoId).slice(0, 40);

if (!entries.length) throw new Error("The feed parsed but contained no videos; keeping the existing file.");

await mkdir(new URL("../data/", import.meta.url), { recursive: true });
await writeFile(output, JSON.stringify({ updatedAt: new Date().toISOString(), source: "youtube-rss", channelId, videos: entries }, null, 1) + "\n");
console.log(`Synced ${entries.length} videos for ${channelId}`);
