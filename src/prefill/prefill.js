const path = require("path");
const { chromium } = require("playwright");
const config = require("../config");
const { ensureDir, exists } = require("../utils/files");
const { safeJobFileBase } = require("../utils/jobFiles");

const APPLY_SELECTORS = [
  "text=Apply",
  "text=Apply Now",
  "button:has-text('Apply')",
  "a:has-text('Apply')"
];

const RESUME_UPLOAD_SELECTORS = [
  "input[type='file'][name*='resume' i]",
  "input[type='file'][id*='resume' i]",
  "input[type='file'][accept*='pdf' i]",
  "input[type='file']"
];

const FIELD_SELECTORS = {
  firstName: [
    "input[name='first_name']",
    "input[name='firstname']",
    "input[id*='first' i]"
  ],
  lastName: [
    "input[name='last_name']",
    "input[name='lastname']",
    "input[id*='last' i]"
  ],
  email: ["input[type='email']", "input[name*='email' i]"],
  phone: ["input[type='tel']", "input[name*='phone' i]"],
  coverLetter: [
    "textarea[name*='cover' i]",
    "textarea[id*='cover' i]",
    "textarea"
  ]
};

async function fillFirstAvailable(page, selectors, value) {
  if (!value) return false;
  for (const selector of selectors) {
    const el = page.locator(selector).first();
    if (await el.count()) {
      await el.fill(value, { timeout: 1500 }).catch(() => null);
      return true;
    }
  }
  return false;
}

async function clickApplyIfPresent(page) {
  for (const selector of APPLY_SELECTORS) {
    const el = page.locator(selector).first();
    if (await el.count()) {
      await el.click({ timeout: 1500 }).catch(() => null);
      await page.waitForTimeout(1000);
      return true;
    }
  }
  return false;
}

async function uploadResumeIfPresent(page, resumePath) {
  for (const selector of RESUME_UPLOAD_SELECTORS) {
    const el = page.locator(selector).first();
    if (await el.count()) {
      await el.setInputFiles(resumePath).catch(() => null);
      return true;
    }
  }
  return false;
}

async function prefillApplication(job) {
  const fileBase = safeJobFileBase(job.id);
  const resumePdfPath = path.resolve(config.resumesDir, `${fileBase}.pdf`);
  if (!exists(resumePdfPath)) {
    throw new Error(`Tailored resume PDF not found: ${resumePdfPath}`);
  }

  ensureDir(config.screenshotsDir);
  const screenshotPath = path.resolve(config.screenshotsDir, `${fileBase}.png`);

  const browser = await chromium.launch({ headless: config.headless });
  const page = await browser.newPage();
  await page.goto(job.url, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(1200);

  await clickApplyIfPresent(page);
  await uploadResumeIfPresent(page, resumePdfPath);

  await fillFirstAvailable(page, FIELD_SELECTORS.firstName, config.profile.firstName);
  await fillFirstAvailable(page, FIELD_SELECTORS.lastName, config.profile.lastName);
  await fillFirstAvailable(page, FIELD_SELECTORS.email, config.profile.email);
  await fillFirstAvailable(page, FIELD_SELECTORS.phone, config.profile.phone);

  const coverText = [
    "Hi hiring team,",
    "",
    "I am interested in this role and attached a tailored resume aligned to the job requirements.",
    "I would value the chance to discuss how I can contribute to your data platform and AI initiatives.",
    "",
    "Thank you."
  ].join("\n");
  await fillFirstAvailable(page, FIELD_SELECTORS.coverLetter, coverText);

  // Guardrail: stop before final submit.
  await page.screenshot({ path: screenshotPath, fullPage: true });
  await browser.close();

  return {
    screenshotPath
  };
}

module.exports = {
  prefillApplication,
  APPLY_SELECTORS,
  RESUME_UPLOAD_SELECTORS,
  FIELD_SELECTORS
};
