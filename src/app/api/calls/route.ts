import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { db } from "@/db";
import { callLogs, customers, users, auditLogs } from "@/db/schema";
import { eq, desc, count, and, ilike, or } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const page = parseInt(url.searchParams.get("page") || "1");
  const limit = parseInt(url.searchParams.get("limit") || "20");
  const status = url.searchParams.get("status") || "";
  const customerId = url.searchParams.get("customerId") || "";
  const offset = (page - 1) * limit;

  try {
    let whereClause = user.role === "collection_agent"
      ? eq(callLogs.agentId, user.id)
      : undefined;

    if (customerId) {
      whereClause = whereClause
        ? and(whereClause, eq(callLogs.customerId, customerId))
        : eq(callLogs.customerId, customerId);
    }

    if (status) {
      const statusFilter = eq(callLogs.status, status as any);
      whereClause = whereClause ? and(whereClause, statusFilter) : statusFilter;
    }

    const results = await db.select({
      call: callLogs,
      customerName: customers.fullName,
      customerMobile: customers.mobile,
    }).from(callLogs)
      .innerJoin(customers, eq(callLogs.customerId, customers.id))
      .where(whereClause)
      .orderBy(desc(callLogs.createdAt))
      .limit(limit).offset(offset);

    const [total] = await db.select({ count: count() }).from(callLogs).where(whereClause);

    return NextResponse.json({
      calls: results,
      pagination: { page, limit, total: total.count, pages: Math.ceil(total.count / limit) },
    });
  } catch (error) {
    console.error("Calls error:", error);
    return NextResponse.json({ error: "Failed to fetch calls" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(user.role, "calls", "create")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();

    // Check customer communication preferences
    const [customer] = await db.select().from(customers)
      .where(eq(customers.id, body.customerId)).limit(1);

    if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 });

    if (customer.dndEnabled || !customer.callsAllowed || customer.status === "do_not_contact" || customer.status === "blocked") {
      return NextResponse.json({
        error: "Cannot contact this customer. Customer has opted out or is blocked.",
        code: "CONTACT_BLOCKED"
      }, { status: 403 });
    }

    const [call] = await db.insert(callLogs).values({
      customerId: body.customerId,
      agentId: user.id,
      contractId: body.contractId,
      callType: body.callType || "EMI Reminder",
      phoneNumber: customer.mobile,
      status: "scheduled",
      priority: body.priority || "medium",
      scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : new Date(),
      notes: body.notes,
    }).returning();

    await db.insert(auditLogs).values({
      userId: user.id,
      userRole: user.role,
      action: "create",
      entity: "call",
      entityId: call.id,
      newValue: { customerId: body.customerId, callType: body.callType },
    });

    return NextResponse.json({ call }, { status: 201 });
  } catch (error) {
    console.error("Create call error:", error);
    return NextResponse.json({ error: "Failed to create call" }, { status: 500 });
  }
}
