import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import { auditLogs, users } from "@/db/schema";
import { eq, desc, count, and, ilike } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const page = parseInt(url.searchParams.get("page") || "1");
  const limit = parseInt(url.searchParams.get("limit") || "50");
  const entity = url.searchParams.get("entity") || "";
  const offset = (page - 1) * limit;

  try {
    const whereClause = entity ? eq(auditLogs.entity, entity) : undefined;

    const results = await db.select({
      log: auditLogs,
      userName: users.firstName,
      userEmail: users.email,
    }).from(auditLogs)
      .leftJoin(users, eq(auditLogs.userId, users.id))
      .where(whereClause)
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit).offset(offset);

    const [total] = await db.select({ count: count() }).from(auditLogs).where(whereClause);

    return NextResponse.json({
      logs: results,
      pagination: { page, limit, total: total.count, pages: Math.ceil(total.count / limit) },
    });
  } catch (error) {
    console.error("Audit logs error:", error);
    return NextResponse.json({ error: "Failed to fetch audit logs" }, { status: 500 });
  }
}
