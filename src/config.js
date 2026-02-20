const path = require("path");
const dotenv = require("dotenv");

dotenv.config();

const asBool = (value, fallback = false) => {
  if (value === undefined || value === null || value === "") return fallback;
  return String(value).toLowerCase() === "true";
};

const asList = (value, fallback = []) => {
  if (!value) return fallback;
  return value
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
};

module.exports = {
  dbPath: path.resolve(process.cwd(), "jobs.sqlite"),
  artifactsDir: path.resolve(process.cwd(), "artifacts"),
  resumesDir: path.resolve(process.cwd(), "artifacts", "resumes"),
  mappingsDir: path.resolve(process.cwd(), "artifacts", "mappings"),
  screenshotsDir: path.resolve(process.cwd(), "artifacts", "screenshots"),
  masterResumePath: path.resolve(process.cwd(), "master_resume.md"),
  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN || "",
  telegramChatId: process.env.TELEGRAM_CHAT_ID || "",
  headless: asBool(process.env.HEADLESS, true),
  profile: {
    firstName: process.env.FIRST_NAME || "",
    lastName: process.env.LAST_NAME || "",
    email: process.env.EMAIL || "",
    phone: process.env.PHONE || ""
  },
  greenhouseBoards: asList(process.env.GREENHOUSE_BOARDS, []),
  leverCompanies: asList(process.env.LEVER_COMPANIES, []),
  wellfoundQuery: process.env.WELLFOUND_QUERY || "data+engineer",
  wellfoundFeedUrl: process.env.WELLFOUND_FEED_URL || ""
};
