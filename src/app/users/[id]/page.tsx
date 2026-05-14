import { notFound } from "next/navigation";
import { EntityEditForm } from "@/components/domain/entity-edit-form";
import { AppShell } from "@/components/layout/app-shell";
import { readUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function UserCard({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await readUser();
  const { id } = await params;
  const item = await prisma.user.findUnique({ where: { id } });
  if (!item) notFound();

  return (
    <AppShell>
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">{item.fullName}</h1>
        <EntityEditForm
          title="Редактирование пользователя"
          endpoint={`/api/users/${id}`}
          canWrite={user?.role === "ADMIN"}
          initialValues={{
            fullName: item.fullName,
            email: item.email,
            role: item.role,
            isActive: item.isActive,
            password: "",
          }}
          fields={[
            { name: "fullName", label: "ФИО" },
            { name: "email", label: "Email", type: "email" },
            {
              name: "role",
              label: "Роль",
              options: [
                "ADMIN",
                "SUPERUSER",
                "RESOURCE_HEAD",
                "RESOURCE_MANAGER",
                "JUNIOR_MANAGER",
                "RESOURCE_ADMIN",
                "EXPERT",
              ],
            },
            { name: "isActive", label: "Активен", type: "checkbox" },
            {
              name: "password",
              label: "Новый пароль",
              type: "password",
              required: false,
            },
          ]}
        />
      </div>
    </AppShell>
  );
}
