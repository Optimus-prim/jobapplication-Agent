const { initDb, listRecentJobs, updateScore, topScoredJobs } = require("./src/db");
const { computeJobScore } = require("./src/skills/scoring");

function printTopJobs(jobs) {
  console.log("Top 5 jobs by score:");
  for (const job of jobs) {
    console.log(
      `- [${job.score}] ${job.title} @ ${job.company} (${job.location || "Unknown"}) | ${job.id}`
    );
  }
}

function main() {
  initDb();
  const jobs = listRecentJobs.all(400);

  jobs.forEach((job) => {
    const score = computeJobScore(job);
    updateScore.run({ id: job.id, score });
  });

  const top5 = topScoredJobs.all(5);
  printTopJobs(top5);
}

main();
