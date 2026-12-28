/* Excel files: the template, the practice file, the deliberately broken files, and the marked copy. */
(function (root, make) { if (typeof module === 'object') module.exports = make(require('./checks.js')); else root.Files = make(root.Checks); })(this, function (C) {
  const HEAD = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0E3D7E' } };
  function headings(db) { return C.COLS.map(c => c.h).concat(Object.values(db.vars).map(v => v.name)); }
  async function workbook(X, db, rows, note) {
    const wb = new X.Workbook(), ws = wb.addWorksheet('Results', { views: [{ state: 'frozen', ySplit: 1 }] });
    rows.forEach(r => ws.addRow(r));
    const h = ws.getRow(1); h.eachCell(c => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = HEAD; });
    headings(db).forEach((t, i) => ws.getColumn(i + 1).width = [18, 24, 16, 12, 12, 28, 10, 15][i] || 18);
    ws.getColumn(3).numFmt = 'm/d/yyyy';
    const ls = wb.addWorksheet('Lists'), sites = Object.values(db.sites), taxa = Object.values(db.taxa);
    ls.addRow(['Site', 'Latitude', 'Longitude', '', 'Species', 'Common name']);
    for (let i = 0; i < Math.max(sites.length, taxa.length); i++) ls.addRow([sites[i]?.name, sites[i]?.la, sites[i]?.lo, null, taxa[i]?.s, taxa[i]?.c]);
    ls.getRow(1).font = { bold: true }; [24, 12, 12, 4, 28, 34].forEach((w, i) => ls.getColumn(i + 1).width = w);
    const val = (col, f) => { for (let r = 2; r <= 501; r++) ws.getCell(r, col).dataValidation = f; };
    const stop = (title, error) => ({ allowBlank: true, showErrorMessage: true, errorStyle: 'stop', errorTitle: title, error });
    val(2, { type: 'list', formulae: [`Lists!$A$2:$A$${sites.length + 1}`], ...stop('Site not on the list', 'Choose a site from the drop-down list.') });
    val(6, { type: 'list', formulae: [`Lists!$E$2:$E$${taxa.length + 1}`], ...stop('Species not on the list', 'Choose a species from the drop-down list.') });
    val(7, { type: 'whole', operator: 'greaterThanOrEqual', formulae: [0], ...stop('Reads', 'Type a whole number, zero or more.') });
    val(8, { type: 'decimal', operator: 'between', formulae: [0, 100], ...stop('Percent match', 'Type a number between 0 and 100.') });
    const how = wb.addWorksheet('How to use'); how.getColumn(1).width = 95;
    [note, 'Put one species from one sample on each row of the Results sheet.', 'Choose the site and the species from the drop-down lists. The Lists sheet shows every choice.', 'Write dates like 8/14/2027.', 'West longitudes have a minus sign, for example -73.964.', 'Reads and percent match come from the laboratory file.', 'Save the file as .xlsx, then choose it on the Add results page.'].filter(Boolean).forEach(t => how.addRow([t]).getCell(1).alignment = { wrapText: true });
    if (note) how.getCell('A1').font = { bold: true };
    return wb;
  }
  function practice(db) {
    const S = Object.values(db.sites), pick = [[S[1], 0], [S[4], 1], [S[9], 2]], d = ['2026-09-08', '2026-09-09', '2026-09-09'];
    const sp = ['Centropristis striata', 'Paralichthys dentatus', 'Stenotomus chrysops', 'Tautoga onitis', 'Pomatomus saltatrix', 'Clupea harengus'];
    const rows = [headings(db)];
    pick.forEach(([s, i]) => sp.slice(0, 6 - i).forEach((x, j) => rows.push([`PRACTICE-0${i + 1}`, s.name, new Date(d[i] + 'T00:00:00Z'), s.la, s.lo, x, 240 + 37 * j + 11 * i, +(99.8 - 0.3 * j).toFixed(1)])));
    return rows;
  }
  /* Each case breaks a correct file in one way. want = words the answer must contain. */
  function cases(db) {
    const mk = f => { const r = practice(db).map(x => x.slice()); return f(r) || r; }, set = (r, c, v) => mk(R => { R[r - 1][c] = v; });
    const saved = Object.values(db.records)[0], sm = db.samples[saved.sample], st = db.sites[sm.site], far = Object.values(db.sites).slice(-1)[0];
    return [
      ['Missing details', 'No collection date', set(14, 2, null), 'Row 14 has no collection date'],
      ['Missing details', 'No latitude', set(3, 3, null), 'Row 3 has no latitude'],
      ['Missing details', 'No longitude', set(3, 4, ''), 'Row 3 has no longitude'],
      ['Missing details', 'No sample ID', set(5, 0, null), 'Row 5 has no sample ID'],
      ['Missing details', 'No site', set(5, 1, ' '), 'Row 5 has no site'],
      ['Missing details', 'No species', set(6, 5, null), 'Row 6 has no species'],
      ['Missing details', 'No read count', set(6, 6, null), 'Row 6 has no read count'],
      ['Missing details', 'No percent match', set(6, 7, null), 'Row 6 has no percent match'],
      ['Wrong columns', 'A required column was deleted', mk(R => { R.forEach(r => r.splice(2, 1)); }), 'column “Collection date” is missing'],
      ['Wrong columns', 'A heading is misspelled', set(1, 5, 'Speces'), 'Did you mean “Species”'],
      ['Wrong columns', 'An extra column was added', mk(R => { R.forEach((r, i) => r.push(i ? 'note' : 'Crew')); }), 'column “Crew” is not in the template'],
      ['Wrong columns', 'The same column appears twice', mk(R => { R.forEach((r, i) => r.push(i ? 1 : 'Reads')); }), 'appears twice'],
      ['Wrong columns', 'The heading row was deleted', mk(R => { R.shift(); }), 'is missing'],
      ['Bad dates', 'A day that does not exist', set(4, 2, '2/30/2026'), 'cannot be read'],
      ['Bad dates', 'Words instead of a date', set(4, 2, 'last Tuesday'), 'cannot be read'],
      ['Bad dates', 'A date in the future', set(4, 2, '1/5/2099'), 'in the future'],
      ['Bad dates', 'A month over 12', set(4, 2, '14/8/2026'), 'cannot be read'],
      ['Bad dates', 'One sample with two dates', set(4, 2, '9/12/2026'), 'different date'],
      ['Bad coordinates', 'Latitude and longitude swapped', mk(R => { const r = R[2]; [r[3], r[4]] = [r[4], r[3]]; }), 'wrong way round'],
      ['Bad coordinates', 'Minus sign left off', mk(R => { R[2][4] = -R[2][4]; }), 'without a minus sign'],
      ['Bad coordinates', 'Latitude over 90', set(3, 3, 403.91), 'between -90 and 90'],
      ['Bad coordinates', 'Far from the chosen site', mk(R => { R[2][3] = far.la; R[2][4] = far.lo; }), 'km from'],
      ['Bad coordinates', 'Degrees typed as words', set(3, 3, '40 deg N'), 'not a number'],
      ['Duplicates', 'The same row twice', mk(R => { R.push(R[3].slice()); }), 'repeats row 4'],
      ['Duplicates', 'Already saved in the dashboard', mk(R => { R.push([sm.id, st.name, sm.date, sm.la, sm.lo, saved.sp, 50, 99]); }), 'is already saved'],
      ['Duplicates', 'One sample at two sites', mk(R => { const o = R[8]; R[2][1] = o[1]; R[2][3] = o[3]; R[2][4] = o[4]; }), 'different site'],
      ['Wrong names', 'Site not on the list', set(4, 1, 'Mystery Cove'), 'not on the site list'],
      ['Wrong names', 'Site misspelled', set(4, 1, 'Stratum 12, Blok 16'), 'Did you mean'],
      ['Wrong names', 'Species misspelled', set(4, 5, 'Paralichtys dentatus'), 'Did you mean “Paralichthys dentatus”'],
      ['Wrong numbers', 'Negative reads', set(4, 6, -12), 'zero or more'],
      ['Wrong numbers', 'Reads typed as text', set(4, 6, 'lots'), 'not a number'],
      ['Wrong numbers', 'Percent match over 100', set(4, 7, 987), 'between 0 and 100'],
      ['Wrong numbers', 'Percent match as a fraction', set(4, 7, 0.987), 'Write it as a percent'],
      ['Wrong file', 'Headings but no results', mk(R => [R[0]]), 'no results under them'],
      ['Wrong file', 'An empty workbook', [], 'no column headings'],
      ['Wrong file', 'A PDF', { name: 'results.pdf', bytes: '%PDF-1.7 example' }, 'a PDF'],
      ['Wrong file', 'A Word document', { name: 'results.docx', bytes: 'PK\u0003\u0004 example' }, 'a Word document'],
      ['Wrong file', 'The old Excel format', { name: 'results.xls', bytes: '\u00d0\u00cf\u0011\u00e0' }, 'old Excel format'],
      ['Wrong file', 'A picture renamed to .xlsx', { name: 'results.xlsx', bytes: '\u0089PNG example' }, 'not an Excel workbook'],
      ['Wrong file', 'An empty file', { name: 'results.xlsx', bytes: '' }, 'file is empty']
    ].map(([kind, name, data, want], i) => ({ no: i + 1, kind, name, want, file: Array.isArray(data) ? null : data, rows: Array.isArray(data) ? data : null }));
  }
  const plain = v => { if (v && typeof v === 'object' && !(v instanceof Date)) { if ('result' in v || 'formula' in v || 'sharedFormula' in v) return plain(v.result); if (v.richText) return v.richText.map(t => t.text).join(''); if ('text' in v) return plain(v.text); if (v.error) return v.error; return String(v); } return v; };
  async function read(X, name, bytes) {
    const bad = C.checkFile(name, bytes); if (bad) return { error: bad };
    if (/\.csv$/i.test(name)) return { rows: C.readCsv(new TextDecoder().decode(bytes)) };
    const wb = new X.Workbook();
    try { await wb.xlsx.load(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)); } catch (e) { return { error: 'This Excel file is damaged or protected by a password. Open it in Excel, save a new copy without a password and upload again.' }; }
    const ws = wb.getWorksheet('Results') || wb.worksheets[0]; if (!ws) return { error: 'This workbook has no sheets. Use the template and upload again.' };
    if (ws.rowCount > 20001) return { error: 'This file has more than 20,000 rows. Split it into smaller files and upload each one.' };
    const rows = []; ws.eachRow({ includeEmpty: true }, r => { const a = []; for (let i = 1; i <= Math.min(ws.columnCount, 100); i++) a.push(plain(r.getCell(i).value)); rows.push(a); });
    while (rows.length && !rows[rows.length - 1].some(v => v != null && v !== '')) rows.pop();
    return { rows };
  }
  async function marked(X, rows, issues) {
    const wb = new X.Workbook(), ws = wb.addWorksheet('Results', { views: [{ state: 'frozen', ySplit: 1 }] }), w = Math.max(...rows.map(r => (r || []).length));
    rows.forEach(r => ws.addRow(r || []));
    const by = {}; issues.forEach(x => (by[x.row] = by[x.row] || []).push(x));
    ws.getCell(1, w + 1).value = 'What to fix'; ws.getRow(1).font = { bold: true };
    Object.entries(by).forEach(([r, xs]) => { const c = ws.getCell(+r, w + 1); c.value = (+r === 1 ? 'What to fix: ' : '') + xs.map(x => x.msg).join(' '); c.alignment = { wrapText: true, vertical: 'top' }; xs.forEach(x => { if (x.col != null) ws.getCell(+r, x.col + 1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: x.level === 'fix' ? 'FFF9BEBE' : 'FFF9DCA4' } }; }); });
    ws.columns.forEach(c => c.width = 18); ws.getColumn(w + 1).width = 80;
    return wb;
  }
  return { headings, workbook, practice, cases, read, marked };
});
