function safeJobFileBase(jobId) {
  return String(jobId || "job").replace(/[^a-zA-Z0-9._-]/g, "_");
}

module.exports = {
  safeJobFileBase
};
