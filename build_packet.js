const { initDb, getJobById, updateStatus } = require("./src/db");
const { buildResumePacket } = require("./src/resume/tailor");
const { getArgValue } = require("./src/utils/cli");

async function main() {
  initDb();
  const jobId = getArgValue("job");
  if (!jobId) {
    throw new Error("Usage: node build_packet.js --job=<JOB_ID>");
  }

  const job = getJobById.get(jobId);
  if (!job) {
    throw new Error(`Job not found: ${jobId}`);
  }

  const output = await buildResumePacket(job);
  updateStatus.run({ id: job.id, status: "PACKET_READY" });

  console.log("Packet built:");
  console.log(`- Resume PDF: ${output.resumePdfPath}`);
  console.log(`- Resume MD: ${output.resumeMdPath}`);
  console.log(`- Mapping MD: ${output.mappingPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
