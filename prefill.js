const { initDb, getJobById } = require("./src/db");
const { getArgValue } = require("./src/utils/cli");
const { prefillApplication } = require("./src/prefill/prefill");

async function main() {
  initDb();
  const jobId = getArgValue("job");
  if (!jobId) {
    throw new Error("Usage: node prefill.js --job=<JOB_ID>");
  }

  const job = getJobById.get(jobId);
  if (!job) {
    throw new Error(`Job not found: ${jobId}`);
  }

  const { screenshotPath } = await prefillApplication(job);
  console.log(`Prefill complete. Review screenshot: ${screenshotPath}`);
  console.log("Guardrail active: flow stops before final submit.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
