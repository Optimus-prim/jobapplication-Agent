const fetch = require("node-fetch");

const DEFAULT_HEADERS = {
  "User-Agent": "JobCopilot/1.0 (+https://local.mcp)"
};

async function getJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...DEFAULT_HEADERS,
      ...(options.headers || {})
    }
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`GET ${url} failed (${response.status}): ${body.slice(0, 300)}`);
  }

  return response.json();
}

async function getText(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...DEFAULT_HEADERS,
      ...(options.headers || {})
    }
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`GET ${url} failed (${response.status}): ${body.slice(0, 300)}`);
  }

  return response.text();
}

module.exports = {
  getJson,
  getText
};
