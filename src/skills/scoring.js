const { overlapScore, containsAny } = require("../utils/text");

const TARGET_TITLES = [
  "data engineer",
  "senior data engineer",
  "ai data engineer",
  "machine learning data engineer"
];

const PROFILE_SKILLS = [
  "python",
  "sql",
  "airflow",
  "dbt",
  "spark",
  "snowflake",
  "aws",
  "gcp",
  "etl",
  "data pipeline",
  "kafka",
  "ml",
  "llm"
];

const AI_KEYWORDS = [
  "ai",
  "machine learning",
  "mlops",
  "llm",
  "rag",
  "vector",
  "genai",
  "artificial intelligence"
];

const DEALBREAKERS = [
  "principal architect only",
  "onsite only",
  "security clearance required",
  "unpaid"
];

function computeJobScore(job) {
  const title = `${job.title || ""}`;
  const description = `${job.description || ""}`;
  const location = `${job.location || ""}`;
  let score = 0;

  const skillHits = PROFILE_SKILLS.filter((skill) =>
    containsAny(`${title} ${description}`, [skill])
  ).length;
  score += Math.min(30, skillHits * 3);

  if (TARGET_TITLES.some((target) => containsAny(title, [target]))) {
    score += 20;
  }

  if (containsAny(`${title} ${description}`, AI_KEYWORDS)) {
    score += 15;
  }

  if (containsAny(location, ["remote", "hybrid"]) || containsAny(description, ["remote", "hybrid"])) {
    score += 10;
  }

  if (containsAny(`${title} ${description} ${location}`, DEALBREAKERS)) {
    score -= 20;
  }

  // Small tie-breaker on lexical overlap between desired role names and current title.
  score += Math.min(5, overlapScore(TARGET_TITLES.join(" "), title));

  return score;
}

module.exports = {
  PROFILE_SKILLS,
  computeJobScore
};
