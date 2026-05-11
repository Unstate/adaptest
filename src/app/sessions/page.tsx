import { AppShell } from "@/components/layout/app-shell";
import SessionsClient from "@/components/domain/sessions-client";
export default function Page() {
  return (
    <AppShell>
      <SessionsClient />
    </AppShell>
  );
}
