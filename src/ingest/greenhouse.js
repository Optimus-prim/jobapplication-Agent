const { getJson } = require("../utils/http");

async function ingestGreenhouse(boardToken) {
  const url = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(
    boardToken
  )}/jobs?content=true`;

  const payload = await getJson(url);
  const jobs = Array.isArray(payload.jobs) ? payload.jobs : [];

  return jobs.map((job) => ({
    id: `greenhouse:${job.id}`,
    company: boardToken,
    title: job.title || "Untitled Role",
    location: job.location?.name || "",
    url: job.absolute_url,
    source: "greenhouse",
    description: job.content || "",
    first_seen: new Date().toISOString()
  }));
}

module.exports = {
  ingestGreenhouse
};
