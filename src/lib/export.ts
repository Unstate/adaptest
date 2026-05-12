import ExcelJS from "exceljs";
export function toCsv(rows: Record<string, unknown>[]) {
  if (!rows.length) return "\uFEFF";
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => `"${String(v ?? "").replaceAll('"', '""')}"`;
  return `\uFEFF${[
    headers.join(","),
    ...rows.map((r) => headers.map((h) => esc(r[h])).join(",")),
  ].join("\r\n")}`;
}
export async function toXlsx(rows: Record<string, unknown>[], sheet = "data") {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(sheet);
  ws.columns = Object.keys(rows[0] || { empty: "" }).map((k) => ({
    header: k,
    key: k,
    width: 24,
  }));
  rows.forEach((r) => ws.addRow(r));
  return Buffer.from(await wb.xlsx.writeBuffer());
}
