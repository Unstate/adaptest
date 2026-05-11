import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { authError, requireUser } from "@/lib/auth";
import { permissions } from "@/lib/rbac";
import { parseImportFile, validateRow } from "@/lib/import";
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser(permissions.import);
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File))
      return Response.json({ error: "Файл не передан" }, { status: 400 });
    const rows = await parseImportFile(file);
    const report = [];
    let ok = 0;
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const valid = validateRow(row, i + 2);
      if (!valid.ok) {
        report.push(valid);
        continue;
      }
      const company = await prisma.company.upsert({
        where: { name: row.company_name },
        create: { name: row.company_name },
        update: {},
      });
      const level = (
        String(row.level).toUpperCase().includes("SEN")
          ? "SENIOR"
          : String(row.level).toUpperCase().includes("MID")
            ? "MIDDLE"
            : "JUNIOR"
      ) as never;
      const vacancy = await prisma.vacancy
        .upsert({
          where: {
            companyId_title: {
              companyId: company.id,
              title: row.vacancy_title,
            },
          } as never,
          create: {
            companyId: company.id,
            title: row.vacancy_title,
            specialization: row.specialization,
            level,
            requirements: "Импортировано",
          },
          update: { specialization: row.specialization, level },
        })
        .catch(() =>
          prisma.vacancy.create({
            data: {
              companyId: company.id,
              title: row.vacancy_title,
              specialization: row.specialization,
              level,
              requirements: "Импортировано",
            },
          }),
        );
      await prisma.candidate.create({
        data: {
          fullName: row.candidate_full_name,
          email: row.candidate_email,
          phone: row.candidate_phone || null,
          resumeText: row.resume || null,
          specialization: row.specialization,
          desiredLevel: level,
          status: "NEW",
          vacancyId: vacancy.id,
        },
      });
      ok++;
      report.push({ index: i + 2, ok: true });
    }
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "IMPORT",
        entityType: "Candidate",
        metadata: { file: file.name, ok, total: rows.length },
      },
    });
    return Response.json({
      total: rows.length,
      success: ok,
      errors: report.filter((r) => !r.ok),
      preview: rows.slice(0, 5),
    });
  } catch (e) {
    return authError(e);
  }
}
