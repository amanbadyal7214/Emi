import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import { callLogs, promiseToPay, collectionTasks, auditLogs } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  try {
    const body = await req.json();

    const [call] = await db.update(callLogs).set({
      status: "completed",
      outcome: body.outcome,
      duration: body.duration,
      startTime: body.startTime ? new Date(body.startTime) : undefined,
      endTime: body.endTime ? new Date(body.endTime) : undefined,
      notes: body.notes,
      updatedAt: new Date(),
    }).where(eq(callLogs.id, id)).returning();

    if (!call) return NextResponse.json({ error: "Call not found" }, { status: 404 });

    // Create PTP if promise_to_pay
    if (body.outcome === "promise_to_pay" && body.promiseDate && body.promiseAmount) {
      await db.insert(promiseToPay).values({
        customerId: call.customerId,
        contractId: call.contractId,
        callId: call.id,
        agentId: user.id,
        promisedAmount: parseFloat(body.promiseAmount).toFixed(2),
        promiseDate: body.promiseDate,
        notes: body.notes,
      });

      // Create follow-up task
      await db.insert(collectionTasks).values({
        customerId: call.customerId,
        contractId: call.contractId,
        agentId: user.id,
        taskType: "ptp_follow_up",
        priority: "high",
        dueDate: body.promiseDate,
        notes: `Follow up on promise to pay ₹${body.promiseAmount} on ${body.promiseDate}`,
      });
    }

    if (body.outcome === "callback_requested" && body.callbackDate) {
      await db.insert(collectionTasks).values({
        customerId: call.customerId,
        contractId: call.contractId,
        agentId: user.id,
        taskType: "callback",
        priority: "medium",
        dueDate: body.callbackDate,
        notes: `Customer requested callback on ${body.callbackDate}`,
      });
    }

    await db.insert(auditLogs).values({
      userId: user.id,
      userRole: user.role,
      action: "update",
      entity: "call_outcome",
      entityId: id,
      newValue: { outcome: body.outcome },
    });

    return NextResponse.json({ call });
  } catch (error) {
    console.error("Call outcome error:", error);
    return NextResponse.json({ error: "Failed to record outcome" }, { status: 500 });
  }
}
