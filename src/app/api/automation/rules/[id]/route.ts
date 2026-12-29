import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { db } from "@/db";
import { automationRules, auditLogs } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(user.role, "automation", "update")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const body = await req.json();

    const [updated] = await db.update(automationRules).set({
      ...body,
      updatedAt: new Date(),
    }).where(eq(automationRules.id, id)).returning();

    if (!updated) return NextResponse.json({ error: "Rule not found" }, { status: 404 });

    await db.insert(auditLogs).values({
      userId: user.id,
      userRole: user.role,
      action: "update",
      entity: "automation_rule",
      entityId: id,
      newValue: body,
    });

    return NextResponse.json({ rule: updated });
  } catch (error) {
    console.error("Update rule error:", error);
    return NextResponse.json({ error: "Failed to update rule" }, { status: 500 });
  }
}
