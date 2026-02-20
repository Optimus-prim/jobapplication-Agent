const { getJson } = require("../utils/http");

async function ingestLever(companyHandle) {
  const url = `https://api.lever.co/v0/postings/${encodeURIComponent(companyHandle)}?mode=json`;
  const payload = await getJson(url);
  const jobs = Array.isArray(payload) ? payload : [];

  return jobs.map((job) => ({
    id: `lever:${job.id}`,
    company: companyHandle,
    title: job.text || "Untitled Role",
    location: job.categories?.location || "",
    url: job.hostedUrl,
    source: "lever",
    description: job.descriptionPlain || job.description || "",
    first_seen: new Date().toISOString()
  }));
}

module.exports = {
  ingestLever
};
