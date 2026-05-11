import Papa from "papaparse";
import * as XLSX from "xlsx";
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
  ].filter((k) => !String(row[k as keyof ImportRow] || "").trim());
  return missing.length
    ? { index, ok: false, error: `Missing: ${missing.join(", ")}` }
    : { index, ok: true };
}
