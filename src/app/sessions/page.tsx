import { AppShell } from "@/components/layout/app-shell";
import SessionsClient from "@/components/domain/sessions-client";
import { readUser } from "@/lib/auth";
import { hasRole, permissions } from "@/lib/rbac";

export default async function Page() {
  const user = await readUser();
  const canWrite = hasRole(user?.role, permissions.sessionsWrite);
  return (
    <AppShell>
      <SessionsClient canWrite={canWrite} />
    </AppShell>
  );
}
