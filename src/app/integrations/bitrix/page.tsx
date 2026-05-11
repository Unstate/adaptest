import { AppShell } from "@/components/layout/app-shell";
import BitrixClient from "@/components/domain/bitrix-client";
export default function Page() {
  return (
    <AppShell>
      <BitrixClient />
    </AppShell>
  );
}
