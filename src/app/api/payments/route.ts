import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { db } from "@/db";
import { payments, emiInstallments, emiContracts, customers, auditLogs } from "@/db/schema";
import { eq, desc, count, and } from "drizzle-orm";
import { generateId } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const page = parseInt(url.searchParams.get("page") || "1");
  const limit = parseInt(url.searchParams.get("limit") || "20");
  const status = url.searchParams.get("status") || "";
  const offset = (page - 1) * limit;

  try {
    const results = await db.select({
      payment: payments,
      customerName: customers.fullName,
      customerId: customers.customerId,
    }).from(payments)
      .innerJoin(customers, eq(payments.customerId, customers.id))
      .where(status ? eq(payments.status, status as any) : undefined)
      .orderBy(desc(payments.createdAt))
      .limit(limit).offset(offset);

    const [total] = await db.select({ count: count() }).from(payments)
      .where(status ? eq(payments.status, status as any) : undefined);

    return NextResponse.json({
      payments: results,
      pagination: { page, limit, total: total.count, pages: Math.ceil(total.count / limit) },
    });
  } catch (error) {
    console.error("Payments error:", error);
    return NextResponse.json({ error: "Failed to fetch payments" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(user.role, "payments", "create")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const transactionId = generateId("TXN");
    const amount = parseFloat(body.amount);

    const [payment] = await db.insert(payments).values({
      transactionId,
      customerId: body.customerId,
      contractId: body.contractId,
      installmentId: body.installmentId,
      amount: amount.toFixed(2),
      paymentMethod: body.paymentMethod || "manual",
      gateway: body.gateway || "manual",
      gatewayTransactionId: body.gatewayTransactionId,
      status: "paid",
      reference: body.reference,
      type: body.type || "payment",
      createdBy: user.id,
      paidAt: new Date(),
    }).returning();

    // Update installment
    if (body.installmentId) {
      const [installment] = await db.select().from(emiInstallments)
        .where(eq(emiInstallments.id, body.installmentId)).limit(1);

      if (installment) {
        const newPaid = parseFloat(installment.paidAmount) + amount;
        const remaining = parseFloat(installment.amount) - newPaid;
        const newStatus = remaining <= 0 ? "paid" : "partially_paid";

        await db.update(emiInstallments).set({
          paidAmount: newPaid.toFixed(2),
          remainingAmount: Math.max(0, remaining).toFixed(2),
          status: newStatus as any,
          paidDate: newStatus === "paid" ? new Date().toISOString().split("T")[0] : undefined,
          paymentReference: transactionId,
          updatedAt: new Date(),
        }).where(eq(emiInstallments.id, body.installmentId));

        // Check if all installments are paid
        if (body.contractId) {
          const unpaid = await db.select({ count: count() }).from(emiInstallments)
            .where(and(
              eq(emiInstallments.contractId, body.contractId),
              eq(emiInstallments.status, "upcoming")
            ));

          const overdue = await db.select({ count: count() }).from(emiInstallments)
            .where(and(
              eq(emiInstallments.contractId, body.contractId),
              eq(emiInstallments.status, "overdue")
            ));

          if (unpaid[0].count === 0 && overdue[0].count === 0) {
            await db.update(emiContracts).set({
              status: "completed",
              updatedAt: new Date(),
            }).where(eq(emiContracts.id, body.contractId));
          }
        }
      }
    }

    await db.insert(auditLogs).values({
      userId: user.id,
      userRole: user.role,
      action: "create",
      entity: "payment",
      entityId: payment.id,
      newValue: { transactionId, amount, customerId: body.customerId },
    });

    return NextResponse.json({ payment }, { status: 201 });
  } catch (error) {
    console.error("Create payment error:", error);
    return NextResponse.json({ error: "Failed to create payment" }, { status: 500 });
  }
}
