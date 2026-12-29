import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import { emiInstallments, emiContracts, customers } from "@/db/schema";
import { eq, desc, count, and, gte, lte, sql } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const page = parseInt(url.searchParams.get("page") || "1");
  const limit = parseInt(url.searchParams.get("limit") || "20");
  const status = url.searchParams.get("status") || "";
  const contractId = url.searchParams.get("contractId") || "";
  const fromDate = url.searchParams.get("fromDate") || "";
  const toDate = url.searchParams.get("toDate") || "";
  const offset = (page - 1) * limit;

  try {
    let whereClause;

    if (status) {
      whereClause = eq(emiInstallments.status, status as any);
    }
    if (contractId) {
      const filter = eq(emiInstallments.contractId, contractId);
      whereClause = whereClause ? and(whereClause, filter) : filter;
    }
    if (fromDate) {
      const filter = gte(emiInstallments.dueDate, fromDate);
      whereClause = whereClause ? and(whereClause, filter) : filter;
    }
    if (toDate) {
      const filter = lte(emiInstallments.dueDate, toDate);
      whereClause = whereClause ? and(whereClause, filter) : filter;
    }

    const results = await db.select({
      installment: emiInstallments,
      contractId: emiContracts.contractId,
      customerName: customers.fullName,
      customerId: customers.customerId,
    }).from(emiInstallments)
      .innerJoin(emiContracts, eq(emiInstallments.contractId, emiContracts.id))
      .innerJoin(customers, eq(emiContracts.customerId, customers.id))
      .where(whereClause)
      .orderBy(emiInstallments.dueDate)
      .limit(limit).offset(offset);

    const [total] = await db.select({ count: count() }).from(emiInstallments).where(whereClause);

    return NextResponse.json({
      installments: results,
      pagination: { page, limit, total: total.count, pages: Math.ceil(total.count / limit) },
    });
  } catch (error) {
    console.error("Installments error:", error);
    return NextResponse.json({ error: "Failed to fetch installments" }, { status: 500 });
  }
}
