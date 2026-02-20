const { getText } = require("../utils/http");

function stripTags(value) {
  return String(value || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function extractJobsFromHtml(html) {
  const jobs = [];
  const cardRegex = /<a[^>]+href="(\/jobs\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let match;

  while ((match = cardRegex.exec(html)) !== null) {
    const href = match[1];
    const block = match[2];
    const title = stripTags((block.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i) || [])[1] || "");
    const company = stripTags((block.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i) || [])[1] || "Wellfound");
    const location = stripTags((block.match(/Remote|Hybrid|On.?site/i) || [])[0] || "");
    if (!title) continue;
    const id = href.split("/").filter(Boolean).pop();
    jobs.push({
      id: `wellfound:${id}`,
      company,
      title,
      location,
      url: `https://wellfound.com${href}`,
      source: "wellfound",
      description: stripTags(block),
      first_seen: new Date().toISOString()
    });
    if (jobs.length >= 50) break;
  }

  return jobs;
}

function parseRssItems(xml) {
  const items = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  let match;
  while ((match = itemRegex.exec(xml)) !== null) {
    const item = match[1];
    const title = (item.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/i) || item.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || "";
    const link = (item.match(/<link>([\s\S]*?)<\/link>/i) || [])[1] || "";
    const description = (item.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/i) || item.match(/<description>([\s\S]*?)<\/description>/i) || [])[1] || "";
    if (!title || !link) continue;
    const idSeed = link.split("/").filter(Boolean).slice(-2).join("_");
    items.push({
      id: `wellfound:${idSeed}`,
      company: "Wellfound",
      title: stripTags(title),
      location: "Remote/Hybrid",
      url: link.trim(),
      source: "wellfound",
      description: stripTags(description),
      first_seen: new Date().toISOString()
    });
    if (items.length >= 50) break;
  }
  return items;
}

async function ingestWellfound(query = "data+engineer", feedUrl = "") {
  if (feedUrl) {
    const xml = await getText(feedUrl);
    return parseRssItems(xml);
  }
  const url = `https://wellfound.com/jobs?query=${encodeURIComponent(query)}&sort=recent&remote=true`;
  const html = await getText(url);
  return extractJobsFromHtml(html);
}

module.exports = {
  ingestWellfound
};
