/* Saved data with a full history. Every change is stored with the values before and after, so it can be undone. */
(function (root, make) { if (typeof module === 'object') module.exports = make(); else root.Store = make(); })(this, function () {
  const PARTS = ['sites', 'taxa', 'samples', 'records', 'vars', 'users', 'settings', 'views'];
  const copy = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function start(data) {
    const s = { v: 1, sites: {}, taxa: {}, samples: {}, records: {}, vars: {}, users: {}, settings: { minMatch: 97, minReads: 10, maxKm: 10 }, views: {}, log: [] };
    data.sites.forEach(x => s.sites[x.id] = { id: x.id, name: x.n, la: x.la, lo: x.lo, aliases: [] });
    data.taxa.forEach(t => s.taxa[t.s] = t);
    data.samples.forEach(([id, site, date, la, lo]) => s.samples[id] = { id, site, date, la, lo, vars: {} });
    data.rec.forEach(([sm, t, reads]) => { const sp = data.taxa[t].s; s.records[sm + '|' + sp] = { sample: sm, sp, reads, match: null, status: 'ok' }; });
    [['Example administrator', 'administrator'], ['Example field technician', 'data entry'], ['Example council member', 'view only']].forEach(([n, r]) => s.users[n] = { name: n, role: r });
    return s;
  }
  /* fn gets a draft of the data and edits it. Only what changed is written to the history. */
  function change(s, who, what, fn, extra) {
    const draft = {}; PARTS.forEach(p => draft[p] = copy(s[p])); fn(draft);
    const diff = [];
    PARTS.forEach(p => { new Set([...Object.keys(s[p]), ...Object.keys(draft[p])]).forEach(k => { if (!same(s[p][k], draft[p][k])) diff.push([p, k, copy(s[p][k]) ?? null, draft[p][k] ?? null]); }); });
    if (!diff.length) return null;
    put(s, diff, 3);
    const op = Object.assign({ id: (s.log.length ? s.log[s.log.length - 1].id : 0) + 1, at: new Date().toISOString(), who, what, diff }, extra);
    s.log.push(op); return op;
  }
  const put = (s, diff, side) => diff.forEach(d => { if (d[side] === null) delete s[d[0]][d[1]]; else s[d[0]][d[1]] = copy(d[side]); });
  function canUndo(s, id) {
    const op = s.log.find(o => o.id === id); if (!op) return 'That change was not found.'; if (op.undone) return 'This change was already undone.';
    const later = op.diff.some(([p, k, , after]) => !same(s[p][k] ?? null, after));
    return later ? 'A later change touched the same records. Undo the later change first.' : null;
  }
  function undo(s, id, who) {
    const why = canUndo(s, id); if (why) throw new Error(why);
    const op = s.log.find(o => o.id === id); put(s, op.diff, 2); op.undone = true;
    const back = { id: s.log[s.log.length - 1].id + 1, at: new Date().toISOString(), who, what: 'Undid: ' + op.what, diff: op.diff.map(([p, k, a, b]) => [p, k, b, a]), undoes: op.id };
    if (op.undoes) { const o = s.log.find(x => x.id === op.undoes); if (o) delete o.undone; }
    s.log.push(back); return back;
  }
  function saveUpload(s, who, file, good) {
    return change(s, who, `Added ${good.length} result${good.length === 1 ? '' : 's'} from ${file}`, d => good.forEach(r => {
      const old = d.samples[r.sample]; d.samples[r.sample] = old ? Object.assign(old, { vars: Object.assign(old.vars || {}, r.vars) }) : { id: r.sample, site: r.site, date: r.date, la: r.la, lo: r.lo, vars: r.vars };
      d.records[r.sample + '|' + r.sp] = { sample: r.sample, sp: r.sp, reads: r.reads, match: r.match, status: r.review.length ? 'review' : 'ok', why: r.review.join(' and ') || undefined };
    }), { file });
  }
  const backup = s => { const b = { kind: 'edna-dashboard-backup', made: new Date().toISOString() }; PARTS.forEach(p => b[p] = s[p]); return JSON.stringify(b); };
  function restore(s, who, text) {
    let b; try { b = JSON.parse(text); } catch (e) { throw new Error('This is not a backup file from this dashboard. Choose a file whose name starts with eDNA-backup.'); }
    if (!b || b.kind !== 'edna-dashboard-backup' || PARTS.some(p => !b[p] || typeof b[p] !== 'object')) throw new Error('This is not a complete backup file from this dashboard. Choose a file whose name starts with eDNA-backup.');
    return change(s, who, 'Restored the backup made ' + String(b.made).slice(0, 10), d => PARTS.forEach(p => d[p] = b[p]));
  }
  return { start, change, undo, canUndo, saveUpload, backup, restore, PARTS };
});
