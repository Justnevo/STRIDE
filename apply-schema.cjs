require("dotenv").config();

const { Client } = require("pg");
const fs = require("fs");

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing");
  }

  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: {
      rejectUnauthorized: false,
    },
  });

  await client.connect();

  const schema = fs.readFileSync("db/schema.sql", "utf8");

  await client.query(schema);

  console.log("Database schema applied successfully.");

  await client.end();
}

main().catch((error) => {
  console.error("Database schema error:");
  console.error(error);
  process.exit(1);
});
