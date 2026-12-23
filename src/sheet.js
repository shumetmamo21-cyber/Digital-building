// Reads a table file that a shop owner has: .csv, .tsv or .xlsx. Only the words and numbers in the cells, never a formula.
import { inflateRawSync } from 'node:zlib';

const MOST = { bytes: 2e6, part: 20e6, rows: 2000, columns: 30 };
export class SheetError extends Error {}

// Which sign stands between the columns: the one that splits the first lines into the most columns.
function signOf(s) {
  const head = s.split(/\r?\n/).filter((l) => l.trim()).slice(0, 5);
  return ['\t', ';', ','].map((c) => [c, Math.min(...head.map((l) => l.replace(/"[^"]*"/g, '').split(c).length))]).reduce((a, b) => (b[1] > a[1] ? b : a))[0];
}
export function readCsv(s) {
  const text = s.replace(/^\ufeff/, ''), by = signOf(text), rows = [[]];
  let cell = '', quoted = false;
  const end = () => { rows.at(-1).push(cell.trim()); cell = ''; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c; }
    else if (c === '"' && !cell.trim()) { quoted = true; cell = ''; }
    else if (c === by) end();
    else if (c === '\n') { end(); rows.push([]); if (rows.length > MOST.rows + 1) break; }
    else if (c !== '\r') cell += c;
  }
  end();
  return rows;
}

// An .xlsx file is a zip of small text files. This finds one of them by its name.
function unzip(buf) {
  let at = buf.length - 22;
  while (at >= 0 && buf.readUInt32LE(at) !== 0x06054b50) at--;
  if (at < 0) throw new SheetError('damaged');
  const files = new Map();
  let p = buf.readUInt32LE(at + 16);
  for (let i = 0, n = buf.readUInt16LE(at + 10); i < n && i < 2000; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new SheetError('damaged');
    const long = buf.readUInt16LE(p + 28);
    files.set(buf.toString('utf8', p + 46, p + 46 + long), { how: buf.readUInt16LE(p + 10), size: buf.readUInt32LE(p + 20), from: buf.readUInt32LE(p + 42) });
    p += 46 + long + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
  }
  return (name) => {
    const f = files.get(name);
    if (!f) return '';
    const start = f.from + 30 + buf.readUInt16LE(f.from + 26) + buf.readUInt16LE(f.from + 28), data = buf.subarray(start, start + f.size);
    if (f.how === 0) return data.toString('utf8');
    if (f.how !== 8) throw new SheetError('damaged');
    // A tiny file can unpack to something huge, so it stops at a limit.
    return inflateRawSync(data, { maxOutputLength: MOST.part }).toString('utf8');
  };
}
const SIGNS = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const plain = (s) => s.replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|(\w+));/gi, (all, hex, dec, name) => { const n = hex ? parseInt(hex, 16) : Number(dec); return name ? SIGNS[name] ?? all : n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ''; });
// The text of a cell, without the small print that says how a word is read.
const words = (xml) => plain([...xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join(''));
export function readXlsx(buf) {
  let open;
  try {
    open = unzip(buf);
    const book = open('xl/workbook.xml'), id = /<sheet\b[^>]*\br:id="([^"]+)"/.exec(book)?.[1], links = open('xl/_rels/workbook.xml.rels');
    const target = id && [...links.matchAll(/<Relationship\b[^>]*>/g)].map((m) => m[0]).find((r) => r.includes(`Id="${id}"`))?.match(/Target="([^"]+)"/)?.[1];
    const sheet = open(target ? (target.startsWith('/') ? target.slice(1) : `xl/${target}`) : 'xl/worksheets/sheet1.xml');
    if (!sheet) throw new SheetError('damaged');
    const shared = [...open('xl/sharedStrings.xml').matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map((m) => words(m[1])), rows = [];
    for (const r of sheet.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
      const row = [];
      for (const c of r[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const col = [...(/\br="([A-Z]{1,3})\d+"/.exec(c[1])?.[1] || '')].reduce((n, x) => n * 26 + x.charCodeAt(0) - 64, 0) - 1, at = col < 0 ? row.length : col;
        if (at >= MOST.columns) continue;
        const type = /\bt="(\w+)"/.exec(c[1])?.[1], v = /<v>([\s\S]*?)<\/v>/.exec(c[2] || '')?.[1] ?? '';
        while (row.length < at) row.push('');
        // Excel keeps 19.9 as 19.899999999999999.
        row[at] = (type === 's' ? shared[Number(v)] ?? '' : type === 'inlineStr' ? words(c[2] || '') : type === 'b' ? (v === '1' ? 'yes' : 'no') : type === 'str' ? plain(v) : v && Number.isFinite(Number(v)) ? String(Number(Number(v).toPrecision(12))) : '').trim();
      }
      rows.push(row);
      if (rows.length > MOST.rows) break;
    }
    return rows;
  } catch (e) { throw e instanceof SheetError ? e : new SheetError('damaged'); }
}
// Returns rows of cells. Throws a SheetError with 'big', 'damaged', 'old' or 'empty'.
export function readSheet(buf) {
  if (buf.length > MOST.bytes) throw new SheetError('big');
  // The Excel format from before 2007 is something else.
  if (buf.length > 8 && buf.readUInt32BE(0) === 0xd0cf11e0) throw new SheetError('old');
  const zip = buf.length > 4 && buf.readUInt32LE(0) === 0x04034b50;
  let text = '';
  if (!zip) {
    text = buf[0] === 0xff && buf[1] === 0xfe ? buf.toString('utf16le') : buf.toString('utf8');
    if (/\u0000/.test(text)) throw new SheetError('damaged');
    // An older Excel writes accents in another way. Then the UTF-8 reading has holes in it.
    if (text.includes('\ufffd')) text = new TextDecoder('windows-1252').decode(buf);
  }
  const rows = (zip ? readXlsx(buf) : readCsv(text)).map((r) => r.slice(0, MOST.columns)).filter((r) => r.some(Boolean));
  if (!rows.length) throw new SheetError('empty');
  return rows;
}
