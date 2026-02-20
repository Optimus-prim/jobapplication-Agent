const path = require("path");
const { initDb, getJobById, updateTelegramFiles, updateStatus } = require("./src/db");
const { getArgValue } = require("./src/utils/cli");
const config = require("./src/config");
const { sendDocument, sendPhoto, sendMessage } = require("./src/telegram/client");
const { safeJobFileBase } = require("./src/utils/jobFiles");

async function main() {
  initDb();
  const jobId = getArgValue("job");
  if (!jobId) {
    throw new Error("Usage: node notify.js --job=<JOB_ID>");
  }

  const job = getJobById.get(jobId);
  if (!job) throw new Error(`Job not found: ${jobId}`);

  const fileBase = safeJobFileBase(job.id);
  const resumePath = path.resolve(config.resumesDir, `${fileBase}.pdf`);
  const mappingPath = path.resolve(config.mappingsDir, `${fileBase}.mapping.md`);
  const screenshotPath = path.resolve(config.screenshotsDir, `${fileBase}.png`);

  const resumeFileId = await sendDocument(resumePath, `Resume: ${job.title}`);
  const mappingFileId = await sendDocument(mappingPath, `Mapping: ${job.title}`);
  const screenshotFileId = await sendPhoto(screenshotPath, `Application preview: ${job.title}`);

  updateTelegramFiles.run({
    id: job.id,
    resume_file_id: resumeFileId,
    mapping_file_id: mappingFileId,
    screenshot_file_id: screenshotFileId
  });
  updateStatus.run({ id: job.id, status: "REVIEWED" });

  const message = [
    `*JobCopilot Packet Ready*`,
    `*Title:* ${job.title}`,
    `*Company:* ${job.company}`,
    `*Score:* ${job.score ?? "N/A"}`,
    `*Location:* ${job.location || "Unknown"}`
  ].join("\n");

  await sendMessage(message, "Open Application", job.url);
  console.log("Telegram packet sent and file_ids stored in SQLite.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
