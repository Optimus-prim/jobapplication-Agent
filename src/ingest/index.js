const config = require("../config");
const { ingestGreenhouse } = require("./greenhouse");
const { ingestLever } = require("./lever");
const { ingestWellfound } = require("./wellfound");
const { upsertJob } = require("../db");

async function ingestAll() {
  const collected = [];

  for (const board of config.greenhouseBoards) {
    try {
      const jobs = await ingestGreenhouse(board);
      collected.push(...jobs);
      console.log(`[greenhouse] ${board}: ${jobs.length} jobs`);
    } catch (error) {
      console.warn(`[greenhouse] ${board} failed: ${error.message}`);
    }
  }

  for (const company of config.leverCompanies) {
    try {
      const jobs = await ingestLever(company);
      collected.push(...jobs);
      console.log(`[lever] ${company}: ${jobs.length} jobs`);
    } catch (error) {
      console.warn(`[lever] ${company} failed: ${error.message}`);
    }
  }

  try {
    const wellfoundJobs = await ingestWellfound(config.wellfoundQuery, config.wellfoundFeedUrl);
    collected.push(...wellfoundJobs);
    console.log(`[wellfound] ${wellfoundJobs.length} jobs`);
  } catch (error) {
    console.warn(`[wellfound] failed: ${error.message}`);
  }

  for (const job of collected) {
    if (!job.id || !job.url || !job.title) continue;
    upsertJob.run(job);
  }

  return collected.length;
}

module.exports = {
  ingestAll
};
