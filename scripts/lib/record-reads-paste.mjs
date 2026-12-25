// scripts/lib/record-reads-paste.mjs — THE MEASURED CENSUS'S TABLE, WRITTEN FROM A RUN (B-54e3): a change that is meant to move what the hub asks of a
// disk on its loop moves rows of scripts/lib/record-reads-table.json, a hundred at once where a shared read moves. Nobody types them:
//
//     node scripts/lib/record-reads-paste.mjs <a log of test-record-reads or test-look-reads>…
//
// The two suites print a line for every row that measured otherwise («TABLE ["looks","<row>",{…}]»; a row no longer measured with null; the names the
// rows reached as «TABLE ["names","looks",{…}]»). This writes them into the table and leaves every other line as it stands, byte for byte; a new row
// goes behind the last one of its group. Commit the table with the change, and say in one sentence what moved and why. test-reads-askers holds it.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PARTS = ['names', 'records', 'looks'];
const groupOf = (key) => key.slice(0, key.indexOf(' · ') + 1);
/** the table's one form: a row a line, in the order it has */
export const textOf = (table) => `{\n${PARTS.map((p) => `${JSON.stringify(p)}: {\n${Object.entries(table[p] || {}).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}`).join(',\n')}\n}\n`;
/** a table's text and the lines of a run → { text, written, gone }; a line that is no row of a part of it is thrown, nothing is written by halves */
export function pasted(text, log) {
  const table = JSON.parse(text), out = { written: 0, gone: 0 };
  for (const [, line] of log.matchAll(/^(?:.*[ \t])?TABLE (\[.*\])[ \t]*$/gm)) {
    const [part, key, row] = JSON.parse(line);
    if (!PARTS.includes(part) || typeof key !== 'string') throw new Error(`this line of the log is no row of the table: ${line.slice(0, 120)}`);
    const rows = (table[part] ||= {});
    if (row === null) { delete rows[key]; out.gone++; continue; }
    out.written++;
    if (Object.hasOwn(rows, key) || part === 'names') { rows[key] = row; continue; }
    const all = Object.entries(rows), last = all.findLastIndex(([k]) => groupOf(k) === groupOf(key));
    all.splice(last < 0 ? all.length : last + 1, 0, [key, row]); table[part] = Object.fromEntries(all);
  }
  return { ...out, text: textOf(table) };
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const TABLE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'record-reads-table.json'), logs = process.argv.slice(2);
  if (!logs.length) { console.error('node scripts/lib/record-reads-paste.mjs <a log of test-record-reads or test-look-reads>…'); process.exit(2); }
  const r = pasted(fs.readFileSync(TABLE, 'utf8'), logs.map((f) => fs.readFileSync(f, 'utf8')).join('\n'));
  if (r.written + r.gone) fs.writeFileSync(TABLE, r.text);
  console.log(r.written + r.gone ? `${r.written} lines written, ${r.gone} taken out: scripts/lib/record-reads-table.json` : 'no TABLE line in it: the table stands as it is');
}
