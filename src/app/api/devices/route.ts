import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { db } from "@/db";
import { devices, customers, auditLogs } from "@/db/schema";
import { eq, desc, count } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const page = parseInt(url.searchParams.get("page") || "1");
  const limit = parseInt(url.searchParams.get("limit") || "20");
  const customerId = url.searchParams.get("customerId") || "";
  const offset = (page - 1) * limit;

  try {
    const whereClause = customerId ? eq(devices.customerId, customerId) : undefined;

    const results = await db.select({
      device: devices,
      customerName: customers.fullName,
    }).from(devices)
      .innerJoin(customers, eq(devices.customerId, customers.id))
      .where(whereClause)
      .orderBy(desc(devices.createdAt))
      .limit(limit).offset(offset);

    const [total] = await db.select({ count: count() }).from(devices).where(whereClause);

    return NextResponse.json({
      devices: results,
      pagination: { page, limit, total: total.count, pages: Math.ceil(total.count / limit) },
    });
  } catch (error) {
    console.error("Devices error:", error);
    return NextResponse.json({ error: "Failed to fetch devices" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();

    const [device] = await db.insert(devices).values({
      customerId: body.customerId,
      brand: body.brand,
      model: body.model,
      variant: body.variant,
      color: body.color,
      imei1: body.imei1,
      imei2: body.imei2,
      serialNumber: body.serialNumber,
      invoiceNumber: body.invoiceNumber,
      purchasePrice: parseFloat(body.purchasePrice).toFixed(2),
      sellingPrice: parseFloat(body.sellingPrice).toFixed(2),
      purchaseDate: body.purchaseDate,
      storeLocation: body.storeLocation,
      warranty: body.warranty,
      status: body.status || "active",
    }).returning();

    await db.insert(auditLogs).values({
      userId: user.id,
      userRole: user.role,
      action: "create",
      entity: "device",
      entityId: device.id,
      newValue: { brand: body.brand, model: body.model, imei1: body.imei1 },
    });

    return NextResponse.json({ device }, { status: 201 });
  } catch (error) {
    console.error("Create device error:", error);
    return NextResponse.json({ error: "Failed to create device" }, { status: 500 });
  }
}
