import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import { collectionTasks, customers, emiContracts, users } from "@/db/schema";
import { eq, desc, count, and } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const page = parseInt(url.searchParams.get("page") || "1");
  const limit = parseInt(url.searchParams.get("limit") || "20");
  const status = url.searchParams.get("status") || "";
  const offset = (page - 1) * limit;

  try {
    let whereClause = user.role === "collection_agent"
      ? eq(collectionTasks.agentId, user.id)
      : undefined;

    if (status) {
      const statusFilter = eq(collectionTasks.status, status as any);
      whereClause = whereClause ? and(whereClause, statusFilter) : statusFilter;
    }

    const results = await db.select({
      task: collectionTasks,
      customerName: customers.fullName,
      customerMobile: customers.mobile,
      customerId: customers.customerId,
    }).from(collectionTasks)
      .innerJoin(customers, eq(collectionTasks.customerId, customers.id))
      .where(whereClause)
      .orderBy(desc(collectionTasks.createdAt))
      .limit(limit).offset(offset);

    const [total] = await db.select({ count: count() }).from(collectionTasks).where(whereClause);

    return NextResponse.json({
      tasks: results,
      pagination: { page, limit, total: total.count, pages: Math.ceil(total.count / limit) },
    });
  } catch (error) {
    console.error("Collections error:", error);
    return NextResponse.json({ error: "Failed to fetch tasks" }, { status: 500 });
  }
}
