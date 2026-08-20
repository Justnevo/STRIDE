import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import nodemailer from "nodemailer";

function generateCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

async function sendVerificationEmail(
  email: string,
  name: string,
  code: string,
) {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || user;

  if (!host || !user || !pass || !from) {
    return false;
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
  });

  await transporter.sendMail({
    from,
    to: email,
    subject: "Your Stride verification code",
    text: `Hi ${name},

Your Stride verification code is:

${code}

This code expires in 10 minutes.

If you did not request this code, you can ignore this email.

— Stride`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto">
        <h1>stride<span style="color:#22d3ee">.</span></h1>

        <p>Hi ${name},</p>

        <p>Your verification code is:</p>

        <div style="
          font-size:32px;
          font-weight:bold;
          letter-spacing:8px;
          padding:20px;
          background:#f4f4f5;
          border-radius:12px;
          text-align:center;
        ">
          ${code}
        </div>

        <p>This code expires in 10 minutes.</p>

        <p>If you did not request this code, you can ignore this email.</p>

        <p>— Stride</p>
      </div>
    `,
  });

  return true;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get("email")?.trim().toLowerCase();

    if (!email) {
      return NextResponse.json({ user: null });
    }

    const result = await pool.query(
      `SELECT id, name, email, "emailVerified", "createdAt"
       FROM "User"
       WHERE email = $1
       LIMIT 1`,
      [email],
    );

    return NextResponse.json({
      user: result.rows[0] ?? null,
    });
  } catch (error) {
    console.error("Profile GET error:", error);

    return NextResponse.json(
      { error: "Unable to load profile" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();

    if (!name || !email) {
      return NextResponse.json(
        {
          error: "Name and email are required",
        },
        { status: 400 },
      );
    }

    let userResult = await pool.query(
      `SELECT id, name, email, "emailVerified", "createdAt"
       FROM "User"
       WHERE email = $1
       LIMIT 1`,
      [email],
    );

    let user = userResult.rows[0];

    if (!user) {
      const id = crypto.randomUUID();

      userResult = await pool.query(
        `INSERT INTO "User"
          (id, name, email, "emailVerified")
         VALUES ($1, $2, $3, FALSE)
         RETURNING id, name, email, "emailVerified", "createdAt"`,
        [id, name, email],
      );

      user = userResult.rows[0];
    } else if (user.name !== name) {
      userResult = await pool.query(
        `UPDATE "User"
         SET name = $1
         WHERE id = $2
         RETURNING id, name, email, "emailVerified", "createdAt"`,
        [name, user.id],
      );

      user = userResult.rows[0];
    }

    if (user.emailVerified) {
      return NextResponse.json({
        user,
        verified: true,
        message: "Email already verified.",
      });
    }

    const code = generateCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await pool.query(
      `DELETE FROM "EmailVerification"
       WHERE "userId" = $1`,
      [user.id],
    );

    await pool.query(
      `INSERT INTO "EmailVerification"
        (id, "userId", code, "expiresAt")
       VALUES ($1, $2, $3, $4)`,
      [
        crypto.randomUUID(),
        user.id,
        code,
        expiresAt,
      ],
    );

    let emailSent = false;

    try {
      emailSent = await sendVerificationEmail(
        email,
        name,
        code,
      );
    } catch (error) {
      console.error("Email sending failed:", error);
    }

    return NextResponse.json({
      user,
      verified: false,
      message: emailSent
        ? "Verification code sent to your email."
        : "Verification code created. SMTP is not configured yet.",
      ...(emailSent ? {} : { developmentCode: code }),
    });
  } catch (error) {
    console.error("Profile POST error:", error);

    return NextResponse.json(
      {
        error: "Unable to create profile",
      },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();

    const userId = String(body.userId ?? "").trim();
    const code = String(body.code ?? "").trim();

    if (!userId || !code) {
      return NextResponse.json(
        {
          error: "User ID and verification code are required",
        },
        { status: 400 },
      );
    }

    const result = await pool.query(
      `SELECT id
       FROM "EmailVerification"
       WHERE "userId" = $1
         AND code = $2
         AND "expiresAt" > NOW()
       ORDER BY "createdAt" DESC
       LIMIT 1`,
      [userId, code],
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        {
          verified: false,
          error: "Invalid or expired verification code",
        },
        { status: 400 },
      );
    }

    const userResult = await pool.query(
      `UPDATE "User"
       SET "emailVerified" = TRUE
       WHERE id = $1
       RETURNING id, name, email, "emailVerified", "createdAt"`,
      [userId],
    );

    await pool.query(
      `DELETE FROM "EmailVerification"
       WHERE "userId" = $1`,
      [userId],
    );

    return NextResponse.json({
      verified: true,
      user: userResult.rows[0],
      message: "Email verified successfully.",
    });
  } catch (error) {
    console.error("Email verification error:", error);

    return NextResponse.json(
      {
        verified: false,
        error: "Unable to verify email",
      },
      { status: 500 },
    );
  }
}
