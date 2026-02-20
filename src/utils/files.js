const fs = require("fs");

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function exists(filePath) {
  return fs.existsSync(filePath);
}

module.exports = {
  ensureDir,
  exists
};
