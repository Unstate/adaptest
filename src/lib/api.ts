import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
export function json(data: unknown, status = 200) {
  return Response.json(data, { status });
}
export async function body(req: NextRequest) {
  const ct = req.headers.get("content-type") || "";
  if (ct.includes("multipart/form-data")) return req.formData();
  return req.json().catch(() => ({}));
}
export function idParam(
  ctx: { params: Promise<{ id: string }> } | { params: { id: string } },
) {
  return Promise.resolve(ctx.params).then((p) => p.id);
}
export function tokenParam(
  ctx: { params: Promise<{ token: string }> } | { params: { token: string } },
) {
  return Promise.resolve(ctx.params).then((p) => p.token);
}
export function textFilter(
  q: string | null,
  fields: string[],
): Prisma.StringFilter[] {
  return q
    ? fields.map(() => ({ contains: q, mode: "insensitive" as const }))
    : [];
}
