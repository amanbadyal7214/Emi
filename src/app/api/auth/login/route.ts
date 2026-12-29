import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users, loginLogs } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { verifyPassword, createToken } from "@/lib/auth";
import { cookies } from "next/headers";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    const [user] = await db.select().from(users).where(and(eq(users.email, email), eq(users.isActive, true))).limit(1);

    if (!user) {
      await db.insert(loginLogs).values({
        email,
        success: false,
        failureReason: "user_not_found",
        ipAddress: req.headers.get("x-forwarded-for") || "unknown",
        userAgent: req.headers.get("user-agent") || "unknown",
      });
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      await db.insert(loginLogs).values({
        userId: user.id,
        email,
        success: false,
        failureReason: "invalid_password",
        ipAddress: req.headers.get("x-forwarded-for") || "unknown",
        userAgent: req.headers.get("user-agent") || "unknown",
      });
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const authUser = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
    };

    const token = await createToken(authUser);

    await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));

    await db.insert(loginLogs).values({
      userId: user.id,
      email,
      success: true,
      ipAddress: req.headers.get("x-forwarded-for") || "unknown",
      userAgent: req.headers.get("user-agent") || "unknown",
    });

    const cookieStore = await cookies();
    cookieStore.set("auth_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 86400,
      path: "/",
    });

    return NextResponse.json({ user: authUser });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
