const fs = require("fs");
const path = require("path");
const { marked } = require("marked");
const { chromium } = require("playwright");
const config = require("../config");
const { ensureDir } = require("../utils/files");
const { tokenize } = require("../utils/text");
const { safeJobFileBase } = require("../utils/jobFiles");

function parseResumeBullets(markdown) {
  const lines = markdown.split(/\r?\n/);
  const bullets = [];
  let section = "General";
  let index = 0;

  for (const line of lines) {
    if (line.startsWith("## ")) {
      section = line.replace(/^##\s+/, "").trim();
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      const text = line.replace(/^\s*[-*]\s+/, "").trim();
      bullets.push({
        id: `B${index + 1}`,
        section,
        text
      });
      index += 1;
    }
  }

  return bullets;
}

function extractRequirements(jobDescription) {
  const raw = String(jobDescription || "")
    .replace(/\r/g, "\n")
    .split(/\n|[.]/)
    .map((s) => s.trim())
    .filter(Boolean);

  const selected = raw.filter((line) =>
    /(require|responsib|experience|must|qualification|preferred|strong)/i.test(line)
  );

  return (selected.length ? selected : raw).slice(0, 12);
}

function overlap(a, b) {
  const setA = new Set(tokenize(a));
  const setB = new Set(tokenize(b));
  if (!setA.size || !setB.size) return 0;
  let hits = 0;
  for (const token of setA) {
    if (setB.has(token)) hits += 1;
  }
  return hits;
}

function mapRequirementsToBullets(requirements, bullets) {
  const mappings = [];
  const picked = new Set();

  for (const requirement of requirements) {
    let winner = null;
    let winnerScore = -1;
    for (const bullet of bullets) {
      const score = overlap(requirement, bullet.text);
      if (score > winnerScore) {
        winner = bullet;
        winnerScore = score;
      }
    }
    if (!winner) continue;
    mappings.push({
      requirement,
      bulletId: winner.id,
      sourceSection: winner.section,
      sourceBullet: winner.text,
      score: winnerScore
    });
    picked.add(winner.id);
  }

  const prioritizedBullets = [];
  for (const map of mappings) {
    const bullet = bullets.find((b) => b.id === map.bulletId);
    if (bullet && !prioritizedBullets.some((b) => b.id === bullet.id)) {
      prioritizedBullets.push(bullet);
    }
  }
  for (const bullet of bullets) {
    if (!picked.has(bullet.id)) prioritizedBullets.push(bullet);
  }

  return { mappings, prioritizedBullets };
}

function buildTailoredMarkdown(job, prioritizedBullets) {
  const header = [
    "# Tailored Resume",
    "",
    `Target Role: ${job.title}`,
    `Company: ${job.company}`,
    "",
    "## Selected Experience",
    ""
  ];

  const body = prioritizedBullets.map((bullet) => `- ${bullet.text}`);
  return [...header, ...body].join("\n");
}

function buildMappingMarkdown(job, mappings) {
  const lines = [
    `# Requirement Mapping for ${job.title} @ ${job.company}`,
    "",
    "Rules applied:",
    "- Only existing resume bullets were used",
    "- No invented experience",
    "- Bullets are reordered by relevance",
    ""
  ];

  mappings.forEach((item, idx) => {
    lines.push(`## Match ${idx + 1}`);
    lines.push(`- JD Requirement: ${item.requirement}`);
    lines.push(`- Source Bullet ID: ${item.bulletId}`);
    lines.push(`- Source Section: ${item.sourceSection}`);
    lines.push(`- Source Bullet: ${item.sourceBullet}`);
    lines.push("");
  });

  return lines.join("\n");
}

async function markdownToPdf(markdown, outputPdfPath) {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const html = `
    <html>
      <head>
        <meta charset="UTF-8" />
        <style>
          body { font-family: Arial, sans-serif; margin: 32px; line-height: 1.4; font-size: 12px; }
          h1, h2, h3 { margin-bottom: 8px; }
          ul { padding-left: 18px; }
          li { margin-bottom: 6px; }
        </style>
      </head>
      <body>${marked.parse(markdown)}</body>
    </html>
  `;
  await page.setContent(html, { waitUntil: "networkidle" });
  await page.pdf({ path: outputPdfPath, format: "A4", printBackground: true });
  await browser.close();
}

async function buildResumePacket(job) {
  if (!fs.existsSync(config.masterResumePath)) {
    throw new Error(`Missing master resume file: ${config.masterResumePath}`);
  }

  ensureDir(config.resumesDir);
  ensureDir(config.mappingsDir);

  const masterResume = fs.readFileSync(config.masterResumePath, "utf8");
  const bullets = parseResumeBullets(masterResume);
  if (bullets.length === 0) {
    throw new Error("master_resume.md must contain bullet points.");
  }

  const requirements = extractRequirements(job.description);
  const { mappings, prioritizedBullets } = mapRequirementsToBullets(requirements, bullets);

  const tailoredMarkdown = buildTailoredMarkdown(job, prioritizedBullets);
  const mappingMarkdown = buildMappingMarkdown(job, mappings);

  const fileBase = safeJobFileBase(job.id);
  const resumeMdPath = path.resolve(config.resumesDir, `${fileBase}.md`);
  const resumePdfPath = path.resolve(config.resumesDir, `${fileBase}.pdf`);
  const mappingPath = path.resolve(config.mappingsDir, `${fileBase}.mapping.md`);

  fs.writeFileSync(resumeMdPath, tailoredMarkdown, "utf8");
  fs.writeFileSync(mappingPath, mappingMarkdown, "utf8");
  await markdownToPdf(tailoredMarkdown, resumePdfPath);

  return {
    resumeMdPath,
    resumePdfPath,
    mappingPath
  };
}

module.exports = {
  buildResumePacket
};
