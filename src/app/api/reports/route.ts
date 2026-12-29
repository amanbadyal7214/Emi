import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import { payments, emiInstallments, emiContracts, customers, callLogs, promiseToPay } from "@/db/schema";
import { eq, sql, and, gte, lte, count, sum, desc } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const type = url.searchParams.get("type") || "collection";
  const from = url.searchParams.get("from") || new Date(Date.now() - 30 * 86400000).toISOString().split("T")[0];
  const to = url.searchParams.get("to") || new Date().toISOString().split("T")[0];

  try {
    if (type === "collection") {
      const [totalDue] = await db.select({ total: sum(emiInstallments.amount) }).from(emiInstallments)
        .where(and(gte(emiInstallments.dueDate, from), lte(emiInstallments.dueDate, to)));

      const [totalCollected] = await db.select({ total: sum(payments.amount) }).from(payments)
        .where(and(eq(payments.status, "paid"), gte(payments.paidAt, new Date(from)), lte(payments.paidAt, new Date(to))));

      const [totalOutstanding] = await db.select({ total: sum(emiInstallments.remainingAmount) }).from(emiInstallments)
        .where(eq(emiInstallments.status, "overdue"));

      return NextResponse.json({
        report: {
          totalDue: totalDue.total || "0",
          totalCollected: totalCollected.total || "0",
          totalOutstanding: totalOutstanding.total || "0",
          collectionPercentage: totalDue.total && parseFloat(totalDue.total as string) > 0
            ? ((parseFloat(totalCollected.total as string || "0") / parseFloat(totalDue.total as string)) * 100).toFixed(1)
            : "0",
        },
      });
    }

    if (type === "overdue") {
      const overdueList = await db.select({
        installment: emiInstallments,
        contractId: emiContracts.contractId,
        customerName: customers.fullName,
        customerId: customers.customerId,
        customerMobile: customers.mobile,
      }).from(emiInstallments)
        .innerJoin(emiContracts, eq(emiInstallments.contractId, emiContracts.id))
        .innerJoin(customers, eq(emiContracts.customerId, customers.id))
        .where(eq(emiInstallments.status, "overdue"))
        .orderBy(emiInstallments.dueDate)
        .limit(100);

      return NextResponse.json({ report: overdueList });
    }

    if (type === "agent") {
      const agentStats = await db.select({
        agentId: callLogs.agentId,
        totalCalls: count(),
        connected: sql<number>`COUNT(CASE WHEN ${callLogs.status} = 'completed' THEN 1 END)`,
      }).from(callLogs)
        .where(and(gte(callLogs.createdAt, new Date(from)), lte(callLogs.createdAt, new Date(to))))
        .groupBy(callLogs.agentId);

      return NextResponse.json({ report: agentStats });
    }

    return NextResponse.json({ report: {} });
  } catch (error) {
    console.error("Reports error:", error);
    return NextResponse.json({ error: "Failed to generate report" }, { status: 500 });
  }
}
