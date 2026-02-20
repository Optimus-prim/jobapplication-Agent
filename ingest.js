const { initDb } = require("./src/db");
const { ingestAll } = require("./src/ingest");

async function main() {
  initDb();
  const count = await ingestAll();
  console.log(`Ingestion completed. ${count} rows processed.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
