import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { db } from "@/db";
import { users, sessions } from "@/db/schema";
import { eq, and, gt } from "drizzle-orm";
import bcrypt from "bcryptjs";

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret && process.env.NODE_ENV === "production") {
  throw new Error("JWT_SECRET is required in production");
}
const JWT_SECRET = new TextEncoder().encode(jwtSecret || "emi-platform-secret-key-change-in-production");

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: "super_admin" | "admin" | "manager" | "collection_agent" | "accountant";
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createToken(user: AuthUser): Promise<string> {
  return new SignJWT({ userId: user.id, email: user.email, role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("24h")
    .setIssuedAt()
    .sign(JWT_SECRET);
}

export async function verifyToken(token: string): Promise<{ userId: string; email: string; role: string } | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as { userId: string; email: string; role: string };
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth_token")?.value;
    if (!token) return null;

    const payload = await verifyToken(token);
    if (!payload) return null;

    const [user] = await db.select({
      id: users.id,
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
      role: users.role,
    }).from(users).where(and(eq(users.id, payload.userId), eq(users.isActive, true))).limit(1);

    return user || null;
  } catch {
    return null;
  }
}

export function hasPermission(role: string, resource: string, action: string): boolean {
  const permissions: Record<string, Record<string, string[]>> = {
    super_admin: {
      "*": ["*"],
    },
    admin: {
      customers: ["read", "create", "update", "delete"],
      contracts: ["read", "create", "update"],
      payments: ["read", "create", "update"],
      calls: ["read", "create", "update"],
      agents: ["read", "create", "update"],
      reports: ["read"],
      automation: ["read", "create", "update"],
      collections: ["read", "create", "update"],
      compliance: ["read", "update"],
      users: ["read", "create", "update"],
    },
    manager: {
      customers: ["read", "create", "update"],
      contracts: ["read", "create", "update"],
      payments: ["read", "create"],
      calls: ["read", "create", "update"],
      agents: ["read", "update"],
      reports: ["read"],
      automation: ["read", "create", "update"],
      collections: ["read", "create", "update"],
    },
    collection_agent: {
      customers: ["read"],
      contracts: ["read"],
      payments: ["read"],
      calls: ["read", "create", "update"],
      collections: ["read", "update"],
      reports: ["read"],
    },
    accountant: {
      customers: ["read"],
      contracts: ["read"],
      payments: ["read", "create", "update"],
      reports: ["read"],
    },
  };

  const rolePerm = permissions[role];
  if (!rolePerm) return false;
  if (rolePerm["*"]?.includes("*")) return true;
  const resourcePerm = rolePerm[resource];
  if (!resourcePerm) return false;
  return resourcePerm.includes(action) || resourcePerm.includes("*");
}
