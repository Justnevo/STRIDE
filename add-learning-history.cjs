require("dotenv").config();

const { Client } = require("pg");

async function main() {
  const db = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });

  await db.connect();

  await db.query(`
    CREATE TABLE IF NOT EXISTS "LearningHistory" (
      id TEXT PRIMARY KEY,
      "userId" TEXT NOT NULL,
      category TEXT NOT NULL,
      topic TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      score INTEGER NOT NULL DEFAULT 0,
      "weakConcept" TEXT,
      strength TEXT,
      "lessonTitle" TEXT,
      "lessonId" TEXT,
      "completedAt" TIMESTAMP DEFAULT NOW(),
      "createdAt" TIMESTAMP DEFAULT NOW()
    );
  `);

  await db.query(`
    CREATE INDEX IF NOT EXISTS "LearningHistory_userId_idx"
    ON "LearningHistory" ("userId");
  `);

  await db.query(`
    CREATE INDEX IF NOT EXISTS "LearningHistory_topic_idx"
    ON "LearningHistory" (topic);
  `);

  console.log("LearningHistory table created successfully.");

  await db.end();
}

main().catch(async (error) => {
  console.error("Failed to update database:", error);
  process.exit(1);
});
