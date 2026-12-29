import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import { promiseToPay, customers, users } from "@/db/schema";
import { eq, desc, count } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const status = url.searchParams.get("status") || "";
  const page = parseInt(url.searchParams.get("page") || "1");
  const limit = parseInt(url.searchParams.get("limit") || "20");
  const offset = (page - 1) * limit;

  try {
    const whereClause = status ? eq(promiseToPay.status, status as any) : undefined;

    const results = await db.select({
      promise: promiseToPay,
      customerName: customers.fullName,
      customerId: customers.customerId,
    }).from(promiseToPay)
      .innerJoin(customers, eq(promiseToPay.customerId, customers.id))
      .where(whereClause)
      .orderBy(desc(promiseToPay.createdAt))
      .limit(limit).offset(offset);

    const [total] = await db.select({ count: count() }).from(promiseToPay).where(whereClause);

    return NextResponse.json({
      promises: results,
      pagination: { page, limit, total: total.count, pages: Math.ceil(total.count / limit) },
    });
  } catch (error) {
    console.error("PTP error:", error);
    return NextResponse.json({ error: "Failed to fetch promises" }, { status: 500 });
  }
}
