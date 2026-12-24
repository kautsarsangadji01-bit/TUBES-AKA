/**
 * Parser CSV sederhana sesuai RFC-4180 (mendukung field dalam tanda kutip
 * dan baris baru di dalam deskripsi) untuk upload opsional file CSV lokal.
 */

/**
 * Mengurai teks CSV menjadi array objek berbasis header baris pertama.
 * @param {string} csvText
 * @param {number} [maxRows=5000]
 * @returns {Array<Record<string, string>>}
 */
export function parseCsvRecords(csvText, maxRows = 5000) {
  const rows = [];
  let currentField = "";
  let currentRow = [];
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];

    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < csvText.length && csvText[i + 1] === '"') {
          currentField += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      currentRow.push(currentField);
      currentField = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && i + 1 < csvText.length && csvText[i + 1] === "\n") {
        i++;
      }
      currentRow.push(currentField);
      currentField = "";
      if (currentRow.length > 1 || (currentRow.length === 1 && currentRow[0] !== "")) {
        rows.push(currentRow);
        if (rows.length > maxRows) {
          break;
        }
      }
      currentRow = [];
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  if (rows.length < 2) {
    return [];
  }

  const headers = rows[0].map((h) => h.trim());
  const records = [];

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const obj = {};
    for (let c = 0; c < headers.length; c++) {
      obj[headers[c]] = c < row.length ? row[c] : "";
    }
    records.push(obj);
  }

  return records;
}
