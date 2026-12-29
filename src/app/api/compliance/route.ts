import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { db } from "@/db";
import { complianceSettings, auditLogs } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const settings = await db.select().from(complianceSettings);
    const settingsMap: Record<string, any> = {};
    settings.forEach(s => { settingsMap[s.settingKey] = s.settingValue; });
    return NextResponse.json({ settings: settingsMap });
  } catch (error) {
    console.error("Compliance error:", error);
    return NextResponse.json({ error: "Failed to fetch compliance settings" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(user.role, "compliance", "update") && user.role !== "super_admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();

    for (const [key, value] of Object.entries(body)) {
      const existing = await db.select().from(complianceSettings)
        .where(eq(complianceSettings.settingKey, key)).limit(1);

      if (existing.length > 0) {
        await db.update(complianceSettings).set({
          settingValue: value as any,
          updatedBy: user.id,
          updatedAt: new Date(),
        }).where(eq(complianceSettings.settingKey, key));
      } else {
        await db.insert(complianceSettings).values({
          settingKey: key,
          settingValue: value as any,
          updatedBy: user.id,
        });
      }
    }

    await db.insert(auditLogs).values({
      userId: user.id,
      userRole: user.role,
      action: "update",
      entity: "compliance_settings",
      entityId: "global",
      newValue: body,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Update compliance error:", error);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
