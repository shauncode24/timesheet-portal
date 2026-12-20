// Cells starting with these are run as formulas by spreadsheets, so they are quoted as text.
const FORMULA_START = /^[=+\-@\t\r]/;
// Lets Excel recognise the file as UTF-8.
const BOM = '﻿';

export function toCsvRow(values) {
  return values
    .map((value) => {
      let text = String(value ?? '');
      if (typeof value === 'string' && FORMULA_START.test(text)) text = `'${text}`;
      return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
    })
    .join(',');
}

export function sendCsv(res, filename, rows) {
  res.attachment(filename);
  res.type('text/csv; charset=utf-8');
  res.write(BOM);
  for (const row of rows) res.write(`${toCsvRow(row)}\r\n`);
  res.end();
}
