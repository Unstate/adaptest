import { NextRequest } from "next/server";
import { prisma } from "./db";
import { authError, requireUser } from "./auth";
import { idParam } from "./api";
import { deleteEntity } from "./delete-entity";
const db = prisma as any;

function cleanWriteData(data: Record<string, unknown>): Record<string, any> {
  return Object.fromEntries(
    Object.entries(data).filter(([, value]) => value !== ""),
  );
}
export function listRoute(
  model: string,
  include?: unknown,
  allowed?: readonly string[],
  searchFields: string[] = [
    "name",
    "title",
    "fullName",
    "email",
    "specialization",
  ],
) {
  return async (req: NextRequest) => {
    try {
      await requireUser(allowed);
      const q = req.nextUrl.searchParams.get("q") || "";
      const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || 1));
      const pageSize = Math.min(
        100,
        Math.max(1, Number(req.nextUrl.searchParams.get("pageSize") || 20)),
      );
      const shouldPaginate = req.nextUrl.searchParams.has("page");
      const where = q
        ? {
            OR: searchFields.map((field) => ({
              [field]: { contains: q, mode: "insensitive" },
            })),
          }
        : {};
      const [items, total] = await Promise.all([
        db[model].findMany({
          where,
          include,
          orderBy: { createdAt: "desc" },
          ...(shouldPaginate
            ? { skip: (page - 1) * pageSize, take: pageSize }
            : {}),
        }),
        shouldPaginate ? db[model].count({ where }) : Promise.resolve(0),
      ]);
      if (shouldPaginate) {
        return Response.json({ items, total, page, pageSize });
      }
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
      const data = cleanWriteData(await req.json());
      if (model === "user" && data.password) {
        const { hashPassword } = await import("./auth");
        data.passwordHash = await hashPassword(String(data.password));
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
      const data = cleanWriteData(await req.json());
      if (model === "user" && data.password) {
        const { hashPassword } = await import("./auth");
        data.passwordHash = await hashPassword(String(data.password));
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
        : await deleteEntity(model, id);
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
