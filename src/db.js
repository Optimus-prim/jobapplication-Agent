const fs = require("fs");
const { DatabaseSync } = require("node:sqlite");
const config = require("./config");

const ensureDirectory = (filePath) => {
  const dir = require("path").dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
};

ensureDirectory(config.dbPath);

let db;
let statements;

const getDb = () => {
  if (!db) {
    db = new DatabaseSync(config.dbPath);
  }
  return db;
};

const initDb = () => {
  const database = getDb();
  database.exec(`
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      company TEXT NOT NULL,
      title TEXT NOT NULL,
      location TEXT,
      url TEXT NOT NULL,
      source TEXT NOT NULL,
      description TEXT,
      first_seen TEXT NOT NULL,
      score INTEGER,
      resume_file_id TEXT,
      mapping_file_id TEXT,
      screenshot_file_id TEXT,
      status TEXT NOT NULL DEFAULT 'NEW',
      CHECK (status IN ('NEW', 'PACKET_READY', 'REVIEWED', 'APPLIED'))
    );

    CREATE INDEX IF NOT EXISTS idx_jobs_first_seen ON jobs(first_seen);
    CREATE INDEX IF NOT EXISTS idx_jobs_score ON jobs(score);
    CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
  `);
  statements = {
    upsertJob: database.prepare(`
      INSERT INTO jobs (
        id, company, title, location, url, source, description, first_seen, status
      ) VALUES (
        @id, @company, @title, @location, @url, @source, @description, @first_seen, 'NEW'
      )
      ON CONFLICT(id) DO UPDATE SET
        company = excluded.company,
        title = excluded.title,
        location = excluded.location,
        url = excluded.url,
        source = excluded.source,
        description = excluded.description
    `),
    updateScore: database.prepare("UPDATE jobs SET score = @score WHERE id = @id"),
    updateStatus: database.prepare("UPDATE jobs SET status = @status WHERE id = @id"),
    updateTelegramFiles: database.prepare(`
      UPDATE jobs SET
        resume_file_id = @resume_file_id,
        mapping_file_id = @mapping_file_id,
        screenshot_file_id = @screenshot_file_id
      WHERE id = @id
    `),
    getJobById: database.prepare("SELECT * FROM jobs WHERE id = ?"),
    listRecentJobs: database.prepare(`
      SELECT * FROM jobs
      ORDER BY datetime(first_seen) DESC
      LIMIT ?
    `),
    topScoredJobs: database.prepare(`
      SELECT * FROM jobs
      WHERE score IS NOT NULL
      ORDER BY score DESC, datetime(first_seen) DESC
      LIMIT ?
    `)
  };
};

const requireStatements = () => {
  if (!statements) {
    throw new Error("DB not initialized. Call initDb() first.");
  }
  return statements;
};

const upsertJob = {
  run(params) {
    return requireStatements().upsertJob.run(params);
  }
};

const updateScore = {
  run(params) {
    return requireStatements().updateScore.run(params);
  }
};

const updateStatus = {
  run(params) {
    return requireStatements().updateStatus.run(params);
  }
};

const updateTelegramFiles = {
  run(params) {
    return requireStatements().updateTelegramFiles.run(params);
  }
};

const getJobById = {
  get(id) {
    return requireStatements().getJobById.get(id);
  }
};

const listRecentJobs = {
  all(limit) {
    return requireStatements().listRecentJobs.all(limit);
  }
};

const topScoredJobs = {
  all(limit) {
    return requireStatements().topScoredJobs.all(limit);
  }
};

module.exports = {
  db: getDb,
  initDb,
  upsertJob,
  updateScore,
  updateStatus,
  updateTelegramFiles,
  getJobById,
  listRecentJobs,
  topScoredJobs
};
