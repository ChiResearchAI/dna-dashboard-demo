/* Upload checks. Pure functions: no page, no storage. Runs in the browser and in node. */
(function (root, make) { if (typeof module === 'object') module.exports = make(); else root.Checks = make(); })(this, function () {
  const COLS = [
    { k: 'sample', h: 'Sample ID', also: ['sample', 'sampleid', 'samplename', 'sampleno', 'samplenumber'] },
    { k: 'site', h: 'Site', also: ['site', 'sitename', 'station', 'location', 'siteid'] },
    { k: 'date', h: 'Collection date', also: ['collectiondate', 'date', 'datecollected', 'sampledate', 'eventdate'] },
    { k: 'la', h: 'Latitude', also: ['latitude', 'lat', 'decimallatitude'] },
    { k: 'lo', h: 'Longitude', also: ['longitude', 'long', 'lon', 'lng', 'decimallongitude'] },
    { k: 'sp', h: 'Species', also: ['species', 'scientificname', 'taxon', 'taxa'] },
    { k: 'reads', h: 'Reads', also: ['reads', 'readcount', 'sequencereads', 'dnareads'] },
    { k: 'match', h: 'Percent match', also: ['percentmatch', 'match', 'percentidentity', 'pident', 'identity'] }
  ];
  const norm = s => String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]/g, '');
  const blank = v => v == null || String(v).trim() === '';
  const show = v => '“' + String(v).trim().slice(0, 40) + '”';
  function lev(a, b) {
    let p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
    return p[b.length];
  }
  function nearest(v, list, text) {
    const n = norm(v); let best = null, d = Infinity;
    if (n.length < 3) return null;
    for (const o of list) for (const t of text(o)) { const x = lev(n, norm(t)); if (x < d) { d = x; best = o; } }
    return d <= Math.max(1, Math.floor(n.length * 0.25)) ? best : null;
  }
  const iso = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : null; };
  function readDate(v) {
    if (v instanceof Date) return isNaN(v) ? null : v.toISOString().slice(0, 10);
    const s = String(v).trim(); let m;
    if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ].*)?$/))) return iso(+m[1], +m[2], +m[3]);
    if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) return iso(+m[3], +m[1], +m[2]);
    return null;
  }
  const readNum = v => { if (typeof v === 'number') return v; const s = String(v).trim().replace(/^(-?\d{1,3})(,\d{3})+$/, x => x.replace(/,/g, '')); return /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s) ? Number(s) : NaN; };
  function km(a, b, c, d) { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); }

  /* First bytes and name of the file, before it is opened. Returns a message, or null when it can be read. */
  function checkFile(name, bytes) {
    const ext = (String(name).match(/\.([a-z0-9]+)$/i) || [, ''])[1].toLowerCase();
    const say = w => `This is ${w}, not an Excel workbook. Open the template, fill it in, save it as .xlsx and upload again.`;
    if (!bytes.length) return 'This file is empty. Choose the file you filled in and upload again.';
    const zip = bytes[0] === 0x50 && bytes[1] === 0x4b;
    if (ext === 'xls') return 'This is the old Excel format (.xls). In Excel choose File, Save As, Excel Workbook (.xlsx), then upload again.';
    if (ext === 'xlsx') return zip ? null : 'This file ends in .xlsx but is not an Excel workbook. Open it in Excel, save it again as .xlsx and upload again.';
    if (ext === 'csv') return zip || bytes.slice(0, 2000).some(b => b === 0) ? 'This file ends in .csv but is not a CSV file. Save it again from Excel and upload again.' : null;
    const kinds = { pdf: 'a PDF', docx: 'a Word document', doc: 'a Word document', txt: 'a text file', jpg: 'a picture', jpeg: 'a picture', png: 'a picture', zip: 'a zip folder', numbers: 'an Apple Numbers file' };
    return say(kinds[ext] || 'a file type the dashboard does not read');
  }
  function readCsv(text) {
    text = text.replace(/^\uFEFF/, ''); const out = []; let row = [], c = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
      else if (ch === '"') q = true; else if (ch === ',') { row.push(c); c = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(c); out.push(row); row = []; c = ''; }
      else c += ch;
    }
    if (c !== '' || row.length) { row.push(c); out.push(row); }
    return out;
  }

  /* rows: array of arrays, first one is the heading row.
     db: { sites, taxa, samples, records, vars, settings, today } */
  function check(rows, db) {
    const issues = [], good = [], at = {}, set = db.settings;
    const add = (row, col, msg, level) => issues.push({ row, col, msg, level: level || 'fix' });
    const sites = Object.values(db.sites), taxa = Object.values(db.taxa), vars = Object.values(db.vars || {});
    const cols = COLS.concat(vars.map(v => ({ k: 'var:' + v.id, h: v.name, also: [norm(v.name)], v })));
    const bodyRows = rows.slice(1).filter(r => r && r.some(v => !blank(v))).length;
    if (!rows.length || !(rows[0] || []).some(v => !blank(v))) { add(1, null, 'The first row has no column headings. Copy your results into the template and upload again.'); return done(0); }

    rows[0].forEach((h, i) => {
      if (blank(h)) { if (rows.slice(1).some(r => r && !blank(r[i]))) add(1, i, `Column ${letter(i)} has values but no heading. Add a heading or clear the column, then upload again.`); return; }
      const c = cols.find(c => norm(c.h) === norm(h) || c.also.includes(norm(h)));
      if (!c) {
        const n = nearest(h, cols, c => [c.h]);
        add(1, i, n ? `The column heading ${show(h)} is not in the template. Did you mean ${show(n.h)}? Rename it and upload again.` : `The column ${show(h)} is not in the template. Remove it, or ask an administrator to add it, then upload again.`);
      } else if (at[c.k] != null) add(1, i, `The column ${show(c.h)} appears twice. Keep one and upload again.`);
      else at[c.k] = i;
    });
    const missing = COLS.filter(c => at[c.k] == null);
    missing.forEach(c => add(1, null, `The column ${show(c.h)} is missing. Add it from the template and upload again.`));
    if (missing.length) return done(bodyRows);
    if (!bodyRows) { add(2, null, 'The file has headings but no results under them. Add your results and upload again.'); return done(0); }

    const known = new Map(Object.keys(db.samples).map(k => [k.toLowerCase(), k])), seen = new Map(), smp = new Map(); let count = 0;
    rows.forEach((r, i) => {
      if (!i || !r || !r.some(v => !blank(v))) return;
      const n = i + 1, get = k => { const v = r[at[k]]; return typeof v === 'string' ? v.trim() : v; }; let bad = false, review = [];
      const fix = (k, m) => { bad = true; add(n, at[k], `Row ${n} ${m}`); };
      count++;
      const rec = { row: n, vars: {} };

      if (blank(get('sample'))) fix('sample', 'has no sample ID. Add the ID from the sample label and upload again.');
      else { const t = String(get('sample')).replace(/\s+/g, ' '); rec.sample = known.get(t.toLowerCase()) || t; known.set(rec.sample.toLowerCase(), rec.sample); }

      let site = null;
      if (blank(get('site'))) fix('site', 'has no site. Choose a site from the list and upload again.');
      else {
        const v = norm(get('site'));
        site = sites.find(s => norm(s.name) === v || norm(s.id) === v || (s.aliases || []).some(a => norm(a) === v));
        if (site) rec.site = site.id;
        else { const near = nearest(get('site'), sites, s => [s.name].concat(s.aliases || [])); fix('site', `has the site ${show(get('site'))}, which is not on the site list. ${near ? `Did you mean ${show(near.name)}? Correct it` : 'Choose a site from the list, or ask an administrator to add it,'} and upload again.`); }
      }

      if (blank(get('date'))) fix('date', 'has no collection date. Add a date and upload again.');
      else {
        const d = readDate(get('date'));
        if (!d) fix('date', `has the date ${show(get('date'))}, which cannot be read. Write it like 8/14/2027 and upload again.`);
        else if (d > db.today) fix('date', `has a collection date in the future (${us(d)}). Correct the date and upload again.`);
        else if (d < '2000-01-01') fix('date', `has a collection date before 2000 (${us(d)}). Correct the date and upload again.`);
        else rec.date = d;
      }

      let la, lo;
      const co = (k, word) => { if (blank(get(k))) { fix(k, `has no ${word}. Add it and upload again.`); return NaN; } const x = readNum(get(k)); if (isNaN(x)) fix(k, `has the ${word} ${show(get(k))}, which is not a number. Write it like ${k === 'la' ? '41.3493' : '-70.8092'} and upload again.`); return x; };
      la = co('la', 'latitude'); lo = co('lo', 'longitude');
      if (!isNaN(la) && !isNaN(lo)) {
        const swapped = site && km(site.la, site.lo, lo, la) < 50;
        if (swapped) fix('la', 'has latitude and longitude the wrong way round. Swap the two values and upload again.');
        else if (la < -90 || la > 90) fix('la', `has the latitude ${la}. Latitude must be between -90 and 90. Correct it and upload again.`);
        else if (lo < -180 || lo > 180) fix('lo', `has the longitude ${lo}. Longitude must be between -180 and 180. Correct it and upload again.`);
        else if (site && lo > 0 && km(site.la, site.lo, la, -lo) < 50) fix('lo', `has the longitude ${lo} without a minus sign. Write -${lo} and upload again.`);
        else if (site) { const d = km(site.la, site.lo, la, lo); if (d > set.maxKm) fix('la', `has coordinates about ${Math.round(d)} km from ${site.name}. Check the site and the coordinates and upload again.`); }
        rec.la = la; rec.lo = lo;
      }

      if (blank(get('sp'))) fix('sp', 'has no species. Choose one from the list and upload again.');
      else {
        const v = norm(get('sp')), t = taxa.find(t => norm(t.s) === v || norm(t.c) === v);
        if (t) rec.sp = t.s;
        else { const near = nearest(get('sp'), taxa, t => [t.s, t.c]); fix('sp', `has the species ${show(get('sp'))}, which is not on the species list. ${near ? `Did you mean ${show(near.s)} (${near.c})? Correct it` : 'Choose one from the list, or ask an administrator to add it,'} and upload again.`); }
      }

      if (blank(get('reads'))) fix('reads', 'has no read count. Add the number from the laboratory file and upload again.');
      else { const x = readNum(get('reads')); if (isNaN(x)) fix('reads', `has the read count ${show(get('reads'))}, which is not a number. Correct it and upload again.`); else if (x < 0 || x % 1) fix('reads', `has the read count ${x}. It must be a whole number, zero or more. Correct it and upload again.`); else { rec.reads = x; if (x < set.minReads) review.push(`only ${x} reads (the limit is ${set.minReads})`); } }

      if (blank(get('match'))) fix('match', 'has no percent match. Add the number from the laboratory file and upload again.');
      else {
        const x = readNum(String(get('match')).replace(/\s*%$/, ''));
        if (isNaN(x)) fix('match', `has the percent match ${show(get('match'))}, which is not a number. Write it like 98.7 and upload again.`);
        else if (x < 0 || x > 100) fix('match', `has a percent match of ${x}. It must be between 0 and 100. Correct it and upload again.`);
        else if (x > 0 && x <= 1) fix('match', `has a percent match of ${x}. Write it as a percent, for example ${+(x * 100).toFixed(2)}, and upload again.`);
        else { rec.match = x; if (x < set.minMatch) review.push(`a ${x}% match (the limit is ${set.minMatch}%)`); }
      }

      for (const c of cols) if (c.v && at[c.k] != null && !blank(get(c.k))) {
        const x = readNum(get(c.k));
        if (isNaN(x)) fix(c.k, `has ${show(get(c.k))} for ${c.v.name}, which is not a number. Correct it and upload again.`);
        else if (x < c.v.min || x > c.v.max) fix(c.k, `has ${x} for ${c.v.name}. It must be between ${c.v.min} and ${c.v.max}. Correct it and upload again.`);
        else rec.vars[c.v.id] = x;
      }

      if (rec.sample && rec.sp) {
        const key = rec.sample.toLowerCase() + '|' + rec.sp;
        if (seen.has(key)) fix('sp', `repeats row ${seen.get(key)}: the same sample and species. Delete one of them and upload again.`);
        else { seen.set(key, n); if (db.records[rec.sample + '|' + rec.sp]) fix('sp', `is already saved: ${rec.sp} in sample ${rec.sample}. Delete the row, or edit the saved record, then upload again.`); }
      }
      if (rec.sample && rec.site && rec.date) {
        const old = db.samples[rec.sample], first = smp.get(rec.sample) || (old && { site: old.site, date: old.date });
        if (first && first.site !== rec.site) fix('site', `puts sample ${rec.sample} at a different site from ${first.row ? 'row ' + first.row : 'the saved sample'}. One sample has one site. Correct it and upload again.`);
        else if (first && first.date !== rec.date) fix('date', `gives sample ${rec.sample} a different date from ${first.row ? 'row ' + first.row : 'the saved sample'}. One sample has one date. Correct it and upload again.`);
        else if (!first) smp.set(rec.sample, rec);
      }
      if (!bad) { rec.review = review; good.push(rec); if (review.length) add(n, at.match, `Row ${n} has ${review.join(' and ')}. It will be saved for a person to review and left off the map and charts until then.`, 'review'); }
    });
    return done(count);
    function done(total) { const f = issues.filter(x => x.level === 'fix'); return { ok: !f.length && good.length > 0, total, good, issues, fixes: f, reviews: issues.filter(x => x.level === 'review'), cols: at }; }
  }
  const letter = i => i < 26 ? String.fromCharCode(65 + i) : letter(Math.floor(i / 26) - 1) + letter(i % 26);
  const us = d => { const [y, m, x] = d.split('-'); return +m + '/' + +x + '/' + y; };
  return { COLS, check, checkFile, readCsv, readDate, norm, us, km, letter };
});
