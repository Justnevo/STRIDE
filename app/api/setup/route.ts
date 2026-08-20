import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function GET() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS "User" (
        id TEXT PRIMARY KEY,
        name TEXT,
        email TEXT UNIQUE NOT NULL,
        "emailVerified" BOOLEAN NOT NULL DEFAULT FALSE,
        "createdAt" TIMESTAMP DEFAULT NOW()
      );

      ALTER TABLE "User"
      ADD COLUMN IF NOT EXISTS "emailVerified"
      BOOLEAN NOT NULL DEFAULT FALSE;

      CREATE TABLE IF NOT EXISTS "EmailVerification" (
        id TEXT PRIMARY KEY,
        "userId" TEXT NOT NULL,
        code TEXT NOT NULL,
        "expiresAt" TIMESTAMP NOT NULL,
        "createdAt" TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS "Progress" (
        id TEXT PRIMARY KEY,
        "userId" TEXT NOT NULL,
        topic TEXT NOT NULL,
        category TEXT,
        progress INTEGER DEFAULT 0,
        score INTEGER DEFAULT 0,
        "weakConcept" TEXT,
        "lastLessonId" TEXT,
        "updatedAt" TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS "LessonProgress" (
        id TEXT PRIMARY KEY,
        "userId" TEXT NOT NULL,
        topic TEXT NOT NULL,
        "lessonId" TEXT NOT NULL,
        completed BOOLEAN NOT NULL DEFAULT FALSE,
        score INTEGER NOT NULL DEFAULT 0,
        weakConcepts TEXT,
        "completedAt" TIMESTAMP,
        "updatedAt" TIMESTAMP DEFAULT NOW(),
        UNIQUE ("userId", "topic", "lessonId")
      );

      CREATE TABLE IF NOT EXISTS "LearningHistory" (
        id TEXT PRIMARY KEY,
        "userId" TEXT NOT NULL,
        category TEXT NOT NULL,
        topic TEXT NOT NULL,
        difficulty TEXT,
        score INTEGER NOT NULL DEFAULT 0,
        "weakConcept" TEXT,
        strength TEXT,
        "lessonTitle" TEXT,
        "lessonId" TEXT,
        "createdAt" TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS "Challenge" (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        "startDate" TIMESTAMP NOT NULL,
        "endDate" TIMESTAMP NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        "createdAt" TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS "ChallengeParticipant" (
        id TEXT PRIMARY KEY,
        "challengeId" TEXT NOT NULL,
        "userId" TEXT NOT NULL,
        points INTEGER NOT NULL DEFAULT 0,
        "lessonsCompleted" INTEGER NOT NULL DEFAULT 0,
        "quizzesPassed" INTEGER NOT NULL DEFAULT 0,
        "quizScore" INTEGER NOT NULL DEFAULT 0,
        "aiScore" INTEGER NOT NULL DEFAULT 0,
        "joinedAt" TIMESTAMP DEFAULT NOW(),
        "updatedAt" TIMESTAMP DEFAULT NOW(),
        UNIQUE ("challengeId", "userId")
      );

      CREATE TABLE IF NOT EXISTS "ChallengeActivity" (
        id TEXT PRIMARY KEY,
        "challengeId" TEXT NOT NULL,
        "userId" TEXT NOT NULL,
        type TEXT NOT NULL,
        points INTEGER NOT NULL DEFAULT 0,
        metadata TEXT,
        "createdAt" TIMESTAMP DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS "ChallengeParticipant_challengeId_idx"
        ON "ChallengeParticipant" ("challengeId");

      CREATE INDEX IF NOT EXISTS "ChallengeParticipant_userId_idx"
        ON "ChallengeParticipant" ("userId");

      CREATE INDEX IF NOT EXISTS "ChallengeActivity_challengeId_idx"
        ON "ChallengeActivity" ("challengeId");

      CREATE INDEX IF NOT EXISTS "ChallengeActivity_userId_idx"
        ON "ChallengeActivity" ("userId");
    `);

    return NextResponse.json({
      success: true,
      message: "Database ready",
    });
  } catch (error) {
    console.error("Database setup error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Database setup failed",
      },
      { status: 500 },
    );
  }
}
