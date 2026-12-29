import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import { emiContracts, emiInstallments, customers, devices } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  try {
    const [contract] = await db.select({
      contract: emiContracts,
      customerName: customers.fullName,
      customerMobile: customers.mobile,
      customerId: customers.customerId,
    }).from(emiContracts)
      .innerJoin(customers, eq(emiContracts.customerId, customers.id))
      .where(eq(emiContracts.id, id)).limit(1);

    if (!contract) return NextResponse.json({ error: "Contract not found" }, { status: 404 });

    const installments = await db.select().from(emiInstallments)
      .where(eq(emiInstallments.contractId, id))
      .orderBy(emiInstallments.installmentNumber);

    return NextResponse.json({ ...contract, installments });
  } catch (error) {
    console.error("Contract detail error:", error);
    return NextResponse.json({ error: "Failed to fetch contract" }, { status: 500 });
  }
}
