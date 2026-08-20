require("dotenv").config();

const { Client } = require("pg");

(async () => {
  const db = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });

  await db.connect();

  await db.query(`
    ALTER TABLE "Progress"
    ADD COLUMN IF NOT EXISTS "category" TEXT;

    ALTER TABLE "Progress"
    ADD COLUMN IF NOT EXISTS "weakConcept" TEXT;

    ALTER TABLE "Progress"
    ADD COLUMN IF NOT EXISTS "score" INTEGER DEFAULT 0;

    ALTER TABLE "Progress"
    ADD COLUMN IF NOT EXISTS "lastLessonId" TEXT;
  `);

  console.log("Adaptive progress fields added successfully.");

  await db.end();
})();
