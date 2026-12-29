import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import { customers, emiContracts, emiInstallments, payments, callLogs, promiseToPay } from "@/db/schema";
import { eq, sql, and, gte, lte, count, sum } from "drizzle-orm";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const today = new Date().toISOString().split("T")[0];
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split("T")[0];
    const weekEnd = new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0];
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0];

    const [totalCustomers] = await db.select({ count: count() }).from(customers);
    const [activeContracts] = await db.select({ count: count() }).from(emiContracts).where(eq(emiContracts.status, "active"));
    const [dueToday] = await db.select({ count: count() }).from(emiInstallments).where(and(eq(emiInstallments.dueDate, today), eq(emiInstallments.status, "upcoming")));
    const [dueTomorrow] = await db.select({ count: count() }).from(emiInstallments).where(and(eq(emiInstallments.dueDate, tomorrow), eq(emiInstallments.status, "upcoming")));
    const [dueThisWeek] = await db.select({ count: count() }).from(emiInstallments).where(and(gte(emiInstallments.dueDate, today), lte(emiInstallments.dueDate, weekEnd), eq(emiInstallments.status, "upcoming")));
    const [overdueAccounts] = await db.select({ count: count() }).from(emiInstallments).where(eq(emiInstallments.status, "overdue"));

    const [totalOutstanding] = await db.select({ total: sum(emiInstallments.remainingAmount) }).from(emiInstallments).where(sql`${emiInstallments.status} IN ('upcoming', 'overdue', 'partially_paid', 'due_today', 'due_tomorrow')`);

    const [todayCollection] = await db.select({ total: sum(payments.amount) }).from(payments).where(and(eq(payments.status, "paid"), gte(payments.paidAt, new Date(today))));

    const [monthCollection] = await db.select({ total: sum(payments.amount) }).from(payments).where(and(eq(payments.status, "paid"), gte(payments.paidAt, new Date(monthStart))));

    const [activePtp] = await db.select({ count: count() }).from(promiseToPay).where(eq(promiseToPay.status, "active"));
    const [failedPayments] = await db.select({ count: count() }).from(payments).where(eq(payments.status, "failed"));
    const [scheduledCalls] = await db.select({ count: count() }).from(callLogs).where(eq(callLogs.status, "scheduled"));

    // Collection by day (last 7 days)
    const collectionByDay = await db.select({
      date: sql<string>`DATE(${payments.paidAt})`,
      total: sum(payments.amount),
    }).from(payments)
      .where(and(eq(payments.status, "paid"), gte(payments.paidAt, new Date(Date.now() - 7 * 86400000))))
      .groupBy(sql`DATE(${payments.paidAt})`)
      .orderBy(sql`DATE(${payments.paidAt})`);

    // EMI status breakdown
    const emiBreakdown = await db.select({
      status: emiInstallments.status,
      count: count(),
    }).from(emiInstallments).groupBy(emiInstallments.status);

    return NextResponse.json({
      stats: {
        totalCustomers: totalCustomers.count,
        activeContracts: activeContracts.count,
        dueToday: dueToday.count,
        dueTomorrow: dueTomorrow.count,
        dueThisWeek: dueThisWeek.count,
        overdueAccounts: overdueAccounts.count,
        totalOutstanding: totalOutstanding.total || "0",
        todayCollection: todayCollection.total || "0",
        monthCollection: monthCollection.total || "0",
        activePtp: activePtp.count,
        failedPayments: failedPayments.count,
        scheduledCalls: scheduledCalls.count,
      },
      charts: {
        collectionByDay,
        emiBreakdown,
      },
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    return NextResponse.json({ error: "Failed to load dashboard" }, { status: 500 });
  }
}
