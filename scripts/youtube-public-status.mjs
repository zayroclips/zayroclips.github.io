// The RSS feed is recent-only. Check the full union by ID in batches of 50.
// No partial check may be published as a deletion.
export async function retainPublicUploads(candidates, channelId, lookup) {
  const publicById = new Map();
  for (let start = 0; start < candidates.length; start += 50) {
    const ids = candidates.slice(start, start + 50).map((v) => v.videoId);
    const wanted = new Set(ids);
    const items = await lookup(ids);
    if (!Array.isArray(items) || items.some((item) => !wanted.has(item?.id) || !item.snippet?.channelId || !item.status?.privacyStatus)) {
      throw new Error('Invalid YouTube status response; keeping the existing file.');
    }
    for (const item of items) {
      if (item.snippet.channelId === channelId && item.status.privacyStatus === 'public') publicById.set(item.id, item);
    }
  }
  // The just-fetched RSS advertised public uploads. Zero confirmed across the
  // entire catalog is a contradictory snapshot, not grounds to clear the site.
  if (candidates.length && !publicById.size) throw new Error('No public videos confirmed despite nonempty RSS; keeping the existing file.');
  return candidates.filter((v) => publicById.has(v.videoId)).map((v) => {
    const item = publicById.get(v.videoId);
    const snippet = item.snippet;
    const out = { ...v, title: snippet.title || v.title, publishedAt: snippet.publishedAt || v.publishedAt };
    const duration = item.contentDetails?.duration;
    if (duration) out.duration = duration;
    return out;
  });
}
