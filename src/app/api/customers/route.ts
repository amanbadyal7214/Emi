import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { db } from "@/db";
import { customers, auditLogs } from "@/db/schema";
import { eq, ilike, or, sql, count, desc, and, isNull } from "drizzle-orm";
import { generateId } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const page = parseInt(url.searchParams.get("page") || "1");
  const limit = parseInt(url.searchParams.get("limit") || "20");
  const search = url.searchParams.get("search") || "";
  const status = url.searchParams.get("status") || "";
  const offset = (page - 1) * limit;

  try {
    let whereConditions = isNull(customers.deletedAt);

    if (user.role === "collection_agent") {
      whereConditions = and(whereConditions, eq(customers.assignedAgentId, user.id))!;
    }

    if (status) {
      whereConditions = and(whereConditions, eq(customers.status, status as any))!;
    }

    if (search) {
      whereConditions = and(whereConditions, or(
        ilike(customers.fullName, `%${search}%`),
        ilike(customers.mobile, `%${search}%`),
        ilike(customers.customerId, `%${search}%`),
        ilike(customers.email, `%${search}%`)
      ))!;
    }

    const [total] = await db.select({ count: count() }).from(customers).where(whereConditions);

    const results = await db.select().from(customers)
      .where(whereConditions)
      .orderBy(desc(customers.createdAt))
      .limit(limit)
      .offset(offset);

    return NextResponse.json({
      customers: results,
      pagination: { page, limit, total: total.count, pages: Math.ceil(total.count / limit) },
    });
  } catch (error) {
    console.error("Customers error:", error);
    return NextResponse.json({ error: "Failed to fetch customers" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(user.role, "customers", "create")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const customerId = generateId("CUS");

    const [customer] = await db.insert(customers).values({
      customerId,
      fullName: body.fullName,
      guardianName: body.guardianName,
      mobile: body.mobile,
      alternateMobile: body.alternateMobile,
      email: body.email,
      dateOfBirth: body.dateOfBirth,
      address: body.address,
      city: body.city,
      state: body.state,
      pincode: body.pincode,
      customerType: body.customerType || "individual",
      kycStatus: body.kycStatus || "pending",
      kycReference: body.kycReference,
      status: body.status || "active",
      notes: body.notes,
      smsAllowed: body.smsAllowed ?? true,
      whatsappAllowed: body.whatsappAllowed ?? true,
      callsAllowed: body.callsAllowed ?? true,
      emailAllowed: body.emailAllowed ?? true,
      assignedAgentId: body.assignedAgentId,
    }).returning();

    await db.insert(auditLogs).values({
      userId: user.id,
      userRole: user.role,
      action: "create",
      entity: "customer",
      entityId: customer.id,
      newValue: { customerId, fullName: body.fullName },
    });

    return NextResponse.json({ customer }, { status: 201 });
  } catch (error: any) {
    console.error("Create customer error:", error);
    if (error?.code === "23505") {
      return NextResponse.json({ error: "Customer with this mobile already exists" }, { status: 409 });
    }
    return NextResponse.json({ error: "Failed to create customer" }, { status: 500 });
  }
}
