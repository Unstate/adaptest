import { readUser } from "@/lib/auth";
export async function GET() {
  return Response.json({ user: await readUser() });
}
