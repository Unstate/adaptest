import Papa from "papaparse";
import * as XLSX from "xlsx";
import { formatRussianPhone, isRussianPhone } from "@/lib/phone";
export type ImportRow = {
  company_name: string;
  vacancy_title: string;
  specialization: string;
  level: string;
  candidate_full_name: string;
  candidate_email: string;
  candidate_phone?: string;
  resume?: string;
  status?: string;
};
export async function parseImportFile(file: File) {
  const buf = Buffer.from(await file.arrayBuffer());
  if (file.name.toLowerCase().endsWith(".xlsx")) {
    const wb = XLSX.read(buf);
    const ws = wb.Sheets[wb.SheetNames[0]];
    return XLSX.utils.sheet_to_json<ImportRow>(ws, { defval: "" });
  }
  const text = buf.toString("utf8");
  const parsed = Papa.parse<ImportRow>(text, {
    header: true,
    skipEmptyLines: true,
  });
  return parsed.data;
}

export function validateRow(row: ImportRow, index: number) {
  const missing = [
    "company_name",
    "vacancy_title",
    "specialization",
    "level",
    "candidate_full_name",
    "candidate_email",
    "candidate_phone",
  ].filter((k) => !String(row[k as keyof ImportRow] || "").trim());
  if (missing.length) {
    return { index, ok: false, error: `Missing: ${missing.join(", ")}` };
  }
  row.candidate_phone = formatRussianPhone(row.candidate_phone);
  if (!isRussianPhone(row.candidate_phone)) {
    return {
      index,
      ok: false,
      error: "Invalid phone format. Use +7 910 692 56 70",
    };
  }
  return { index, ok: true };
}
