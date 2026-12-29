import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { db } from "@/db";
import { emiContracts, emiInstallments, customers, devices, auditLogs } from "@/db/schema";
import { eq, desc, count, sql, and, ilike, or } from "drizzle-orm";
import { generateId } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const page = parseInt(url.searchParams.get("page") || "1");
  const limit = parseInt(url.searchParams.get("limit") || "20");
  const status = url.searchParams.get("status") || "";
  const search = url.searchParams.get("search") || "";
  const offset = (page - 1) * limit;

  try {
    const results = await db.select({
      contract: emiContracts,
      customerName: customers.fullName,
      customerId: customers.customerId,
    }).from(emiContracts)
      .innerJoin(customers, eq(emiContracts.customerId, customers.id))
      .where(status ? eq(emiContracts.status, status as any) : undefined)
      .orderBy(desc(emiContracts.createdAt))
      .limit(limit)
      .offset(offset);

    const [total] = await db.select({ count: count() }).from(emiContracts)
      .where(status ? eq(emiContracts.status, status as any) : undefined);

    return NextResponse.json({
      contracts: results,
      pagination: { page, limit, total: total.count, pages: Math.ceil(total.count / limit) },
    });
  } catch (error) {
    console.error("Contracts error:", error);
    return NextResponse.json({ error: "Failed to fetch contracts" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(user.role, "contracts", "create")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const contractId = generateId("CON");

    const principal = parseFloat(body.principalAmount);
    const downPayment = parseFloat(body.downPayment || "0");
    const financed = principal - downPayment;
    const interestRate = parseFloat(body.interestRate || "0");
    const processingFee = parseFloat(body.processingFee || "0");
    const tenure = parseInt(body.numberOfInstallments);
    const interestType = body.interestType || "flat";

    let totalInterest = 0;
    if (interestType === "flat") {
      totalInterest = (financed * interestRate * tenure) / (12 * 100);
    } else if (interestType === "zero") {
      totalInterest = 0;
    }

    const totalPayable = financed + totalInterest + processingFee;
    const emiAmount = Math.ceil(totalPayable / tenure);

    const startDate = new Date(body.startDate);
    const dueDay = parseInt(body.dueDay || "1");

    const endDate = new Date(startDate);
    endDate.setMonth(endDate.getMonth() + tenure);

    const [contract] = await db.insert(emiContracts).values({
      contractId,
      customerId: body.customerId,
      deviceId: body.deviceId || null,
      principalAmount: principal.toFixed(2),
      downPayment: downPayment.toFixed(2),
      financedAmount: financed.toFixed(2),
      interestType: interestType as any,
      interestRate: interestRate.toFixed(2),
      processingFee: processingFee.toFixed(2),
      totalPayable: totalPayable.toFixed(2),
      emiAmount: emiAmount.toFixed(2),
      numberOfInstallments: tenure,
      startDate: startDate.toISOString().split("T")[0],
      endDate: endDate.toISOString().split("T")[0],
      dueDay,
      paymentMethod: body.paymentMethod,
      status: "active",
      createdBy: user.id,
    }).returning();

    // Generate installments
    const installments = [];
    for (let i = 1; i <= tenure; i++) {
      const dueDate = new Date(startDate);
      dueDate.setMonth(dueDate.getMonth() + i);
      dueDate.setDate(dueDay);

      const amount = i === tenure ? (totalPayable - emiAmount * (tenure - 1)) : emiAmount;

      installments.push({
        contractId: contract.id,
        installmentNumber: i,
        dueDate: dueDate.toISOString().split("T")[0],
        amount: amount.toFixed(2),
        principalComponent: (financed / tenure).toFixed(2),
        interestComponent: (totalInterest / tenure).toFixed(2),
        remainingAmount: amount.toFixed(2),
        paidAmount: "0",
        status: "upcoming" as const,
      });
    }

    await db.insert(emiInstallments).values(installments);

    await db.insert(auditLogs).values({
      userId: user.id,
      userRole: user.role,
      action: "create",
      entity: "contract",
      entityId: contract.id,
      newValue: { contractId, totalPayable, tenure },
    });

    return NextResponse.json({ contract }, { status: 201 });
  } catch (error) {
    console.error("Create contract error:", error);
    return NextResponse.json({ error: "Failed to create contract" }, { status: 500 });
  }
}
