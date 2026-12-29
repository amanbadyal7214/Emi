import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { db } from "@/db";
import { automationRules, auditLogs } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const rules = await db.select().from(automationRules).orderBy(automationRules.priority);
    return NextResponse.json({ rules });
  } catch (error) {
    console.error("Automation rules error:", error);
    return NextResponse.json({ error: "Failed to fetch rules" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(user.role, "automation", "create")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();

    const [rule] = await db.insert(automationRules).values({
      name: body.name,
      description: body.description,
      triggerType: body.triggerType,
      triggerDays: body.triggerDays,
      conditions: body.conditions,
      actions: body.actions,
      channel: body.channel,
      templateId: body.templateId,
      isActive: body.isActive ?? true,
      maxRetries: body.maxRetries || 3,
      priority: body.priority || 0,
      createdBy: user.id,
    }).returning();

    await db.insert(auditLogs).values({
      userId: user.id,
      userRole: user.role,
      action: "create",
      entity: "automation_rule",
      entityId: rule.id,
      newValue: { name: body.name, triggerType: body.triggerType },
    });

    return NextResponse.json({ rule }, { status: 201 });
  } catch (error) {
    console.error("Create rule error:", error);
    return NextResponse.json({ error: "Failed to create rule" }, { status: 500 });
  }
}
