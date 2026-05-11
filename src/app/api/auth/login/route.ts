import { NextRequest, NextResponse } from "next/server";
import { createToken, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/db";
export async function POST(req: NextRequest) {
  const { email, password } = await req.json();
  const user = await prisma.user.findUnique({ where: { email } });
  if (
    !user ||
    !user.isActive ||
    !(await verifyPassword(password, user.passwordHash))
  ) {
    await prisma.auditLog.create({
      data: { action: "LOGIN_FAILED", entityType: "User", metadata: { email } },
    });
    return Response.json(
      { error: "Неверный email или пароль" },
      { status: 401 },
    );
  }
  const token = await createToken({
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
  });
  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: "LOGIN",
      entityType: "User",
      entityId: user.id,
    },
  });
  const res = NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    },
  });
  res.cookies.set("adaptest_session", token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  return res;
}
