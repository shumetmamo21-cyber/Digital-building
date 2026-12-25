// Writes a small .xlsx table that opens in Excel, Google Sheets and LibreOffice. Every text is stored as text and shown
// as text, so what a customer typed can never run as a formula, and a phone number keeps its zero or its plus.
import { crc32, deflateRawSync } from 'node:zlib';

export const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
// Signs that a table file can't hold are left out. Excel reads _x0041_ as a letter, so its first _ is written as such a sign itself.
const safe = (s) => String(s).toWellFormed().replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f\ufffe\uffff]/g, '').replace(/_(?=x[0-9a-f]{4}_)/gi, '_x005F_').slice(0, 32000).replace(/[&<>"]/g, (c) => ESC[c]);
const column = (i) => (i >= 26 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + (i % 26));
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = 'http://schemas.openxmlformats.org/', MAIN = `${NS}spreadsheetml/2006/main`, REL = `${NS}officeDocument/2006/relationships`;
const REPORT = `${NS}package/2006/relationships`, KIND = 'application/vnd.openxmlformats-officedocument.spreadsheetml';

// A cell is a number, a text, or nothing. head: the names of the columns. wide: how wide each one is, in letters.
export function tableFile({ name, head, rows, wide = [] }) {
  const cell = (v, r, c, style) => {
    if (v === null || v === undefined || v === '') return '';
    const at = `r="${column(c)}${r}"`;
    return typeof v === 'number' && Number.isFinite(v) ? `<c ${at}><v>${v}</v></c>` : `<c ${at} s="${style}" t="inlineStr"><is><t xml:space="preserve">${safe(v)}</t></is></c>`;
  };
  const line = (list, r, style) => `<row r="${r}">${list.map((v, c) => cell(v, r, c, style)).join('')}</row>`;
  const sheet = `${HEAD}<worksheet xmlns="${MAIN}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${head.map((_, i) => `<col min="${i + 1}" max="${i + 1}" width="${wide[i] || 14}" customWidth="1"/>`).join('')}</cols><sheetData>${line(head, 1, 2)}${rows.map((r, i) => line(r, i + 2, 1)).join('')}</sheetData></worksheet>`;
  // Style 1 is "text": also when somebody edits such a cell, Excel keeps it as text. Style 2 is the same in bold, for the first line.
  const styles = `${HEAD}<styleSheet xmlns="${MAIN}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="49" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  // The name of the sheet may not hold some signs, and has at most 31 letters.
  const title = safe(String(name).replace(/[\\/?*[\]:']/g, ' ').trim().slice(0, 31) || 'Table');
  return zip([
    ['[Content_Types].xml', `${HEAD}<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${KIND}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${KIND}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${KIND}.styles+xml"/></Types>`],
    ['_rels/.rels', `${HEAD}<Relationships xmlns="${REPORT}"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${HEAD}<workbook xmlns="${MAIN}" xmlns:r="${REL}"><sheets><sheet name="${title}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${HEAD}<Relationships xmlns="${REPORT}"><Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${REL}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', styles], ['xl/worksheets/sheet1.xml', sheet],
  ]);
}
// An .xlsx file is a zip of small text files.
function zip(files) {
  const parts = [], list = [];
  let at = 0;
  for (const [name, text] of files) {
    const id = Buffer.from(name), data = Buffer.from(text), small = deflateRawSync(data), both = Buffer.alloc(26);
    both.writeUInt16LE(20, 0); both.writeUInt16LE(0x0800, 2); both.writeUInt16LE(8, 4); both.writeUInt16LE(0x21, 8);
    both.writeUInt32LE(crc32(data), 10); both.writeUInt32LE(small.length, 14); both.writeUInt32LE(data.length, 18); both.writeUInt16LE(id.length, 22);
    const here = Buffer.concat([Buffer.from('PK\x03\x04', 'latin1'), both, id, small]), end = Buffer.alloc(14);
    end.writeUInt32LE(at, 10);
    list.push(Buffer.concat([Buffer.from('PK\x01\x02\x14\x00', 'latin1'), both, end, id]));
    parts.push(here); at += here.length;
  }
  const dir = Buffer.concat(list), last = Buffer.alloc(22);
  last.write('PK\x05\x06', 'latin1'); last.writeUInt16LE(files.length, 8); last.writeUInt16LE(files.length, 10); last.writeUInt32LE(dir.length, 12); last.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, dir, last]);
}
