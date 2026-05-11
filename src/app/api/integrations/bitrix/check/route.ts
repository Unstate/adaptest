import { requireUser, authError } from "@/lib/auth";
export async function POST() {
  try {
    await requireUser();
    return Response.json({
      ok: true,
      message: "Mock-соединение с Bitrix успешно проверено",
      checkedAt: new Date().toISOString(),
    });
  } catch (e) {
    return authError(e);
  }
}
