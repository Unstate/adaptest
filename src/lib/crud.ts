import { NextRequest } from "next/server";
import { prisma } from "./db";
import { authError, requireUser } from "./auth";
import { idParam } from "./api";
const db = prisma as any;
export function listRoute(
  model: string,
  include?: unknown,
  allowed?: readonly string[],
) {
  return async (req: NextRequest) => {
    try {
      await requireUser(allowed);
      const q = req.nextUrl.searchParams.get("q") || "";
      const where = q
        ? {
            OR: [
              "name",
              "title",
              "fullName",
              "email",
              "specialization",
              "role",
              "action",
            ].map((f) => ({ [f]: { contains: q, mode: "insensitive" } })),
          }
        : {};
      const items = await db[model]
        .findMany({ where, include, orderBy: { createdAt: "desc" } })
        .catch(() => db[model].findMany({ include }));
      return Response.json(items);
    } catch (e) {
      return authError(e);
    }
  };
}
export function createRoute(
  model: string,
  entity: string,
  allowed?: readonly string[],
) {
  return async (req: NextRequest) => {
    try {
      const user = await requireUser(allowed);
      const data = await req.json();
      if (model === "user" && data.password) {
        const { hashPassword } = await import("./auth");
        data.passwordHash = await hashPassword(data.password);
        delete data.password;
      }
      const item = await db[model].create({ data });
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: "CREATE",
          entityType: entity,
          entityId: item.id,
        },
      });
      return Response.json(item, { status: 201 });
    } catch (e) {
      return authError(e);
    }
  };
}
export function getRoute(model: string, include?: unknown) {
  return async (_: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
    try {
      await requireUser();
      const id = await idParam(ctx);
      return Response.json(
        await db[model].findUniqueOrThrow({ where: { id }, include }),
      );
    } catch (e) {
      return authError(e);
    }
  };
}
export function patchRoute(
  model: string,
  entity: string,
  allowed?: readonly string[],
) {
  return async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
    try {
      const user = await requireUser(allowed);
      const id = await idParam(ctx);
      const data = await req.json();
      if (model === "user" && data.password) {
        const { hashPassword } = await import("./auth");
        data.passwordHash = await hashPassword(data.password);
        delete data.password;
      }
      const item = await db[model].update({ where: { id }, data });
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: "UPDATE",
          entityType: entity,
          entityId: id,
        },
      });
      return Response.json(item);
    } catch (e) {
      return authError(e);
    }
  };
}
export function deleteRoute(
  model: string,
  entity: string,
  allowed?: readonly string[],
  soft?: Record<string, unknown> | null,
) {
  return async (_: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
    try {
      const user = await requireUser(allowed);
      const id = await idParam(ctx);
      const item = soft
        ? await db[model].update({ where: { id }, data: soft })
        : await db[model].delete({ where: { id } });
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: "DELETE",
          entityType: entity,
          entityId: id,
        },
      });
      return Response.json(item);
    } catch (e) {
      return authError(e);
    }
  };
}
