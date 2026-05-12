import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { Role } from "@prisma/client";
import { prisma } from "./db";
const secret = new TextEncoder().encode(process.env.JWT_SECRET || "dev-secret");
export type SessionUser = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
};
export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}
export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}
export async function createToken(user: SessionUser) {
  return new SignJWT(user)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(secret);
}
export async function readUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("adaptest_session")?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload as SessionUser;
  } catch {
    return null;
  }
}
export async function requireUser(allowed?: readonly string[]) {
  const user = await readUser();
  if (!user) throw Object.assign(new Error("Unauthorized"), { status: 401 });
  if (allowed && !allowed.includes(user.role)) {
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "ACCESS_DENIED",
        entityType: "RBAC",
        metadata: { allowed },
      },
    });
    throw Object.assign(new Error("Недостаточно прав для выполнения действия"), {
      status: 403,
    });
  }
  return user;
}
export function authError(error: unknown) {
  console.error(error);
  const status =
    typeof error === "object" && error && "status" in error
      ? Number((error as { status: number }).status)
      : 500;
  const detail = error instanceof Error ? error.message : undefined;
  return Response.json(
    {
      error:
        status === 401
          ? "Требуется вход в систему"
          : status === 403
            ? "Недостаточно прав для выполнения действия"
            : status === 400
              ? "Ошибка запроса"
              : "Server error",
      detail: status >= 400 ? detail : undefined,
    },
    { status },
  );
}
