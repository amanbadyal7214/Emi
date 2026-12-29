import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { db } from "@/db";
import { customers, emiContracts, emiInstallments, payments, callLogs, promiseToPay, devices, auditLogs } from "@/db/schema";
import { eq, desc, count, sum } from "drizzle-orm";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  try {
    const [customer] = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
    if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 });

    const customerDevices = await db.select().from(devices).where(eq(devices.customerId, id));
    const contracts = await db.select().from(emiContracts).where(eq(emiContracts.customerId, id)).orderBy(desc(emiContracts.createdAt));
    const allInstallments = await db.select().from(emiInstallments)
      .innerJoin(emiContracts, eq(emiInstallments.contractId, emiContracts.id))
      .where(eq(emiContracts.customerId, id))
      .orderBy(emiInstallments.dueDate);
    const customerPayments = await db.select().from(payments).where(eq(payments.customerId, id)).orderBy(desc(payments.createdAt));
    const calls = await db.select().from(callLogs).where(eq(callLogs.customerId, id)).orderBy(desc(callLogs.createdAt)).limit(20);
    const promises = await db.select().from(promiseToPay).where(eq(promiseToPay.customerId, id)).orderBy(desc(promiseToPay.createdAt));

    return NextResponse.json({
      customer,
      devices: customerDevices,
      contracts,
      installments: allInstallments.map(r => r.emi_installments),
      payments: customerPayments,
      calls,
      promises,
    });
  } catch (error) {
    console.error("Customer detail error:", error);
    return NextResponse.json({ error: "Failed to fetch customer" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(user.role, "customers", "update")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const [existing] = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
    if (!existing) return NextResponse.json({ error: "Customer not found" }, { status: 404 });

    const [updated] = await db.update(customers).set({
      ...body,
      updatedAt: new Date(),
    }).where(eq(customers.id, id)).returning();

    await db.insert(auditLogs).values({
      userId: user.id,
      userRole: user.role,
      action: "update",
      entity: "customer",
      entityId: id,
      oldValue: { fullName: existing.fullName, status: existing.status },
      newValue: { fullName: updated.fullName, status: updated.status },
    });

    return NextResponse.json({ customer: updated });
  } catch (error) {
    console.error("Update customer error:", error);
    return NextResponse.json({ error: "Failed to update customer" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(user.role, "customers", "delete")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    await db.update(customers).set({ deletedAt: new Date(), updatedAt: new Date() }).where(eq(customers.id, id));

    await db.insert(auditLogs).values({
      userId: user.id,
      userRole: user.role,
      action: "soft_delete",
      entity: "customer",
      entityId: id,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete customer error:", error);
    return NextResponse.json({ error: "Failed to delete customer" }, { status: 500 });
  }
}
