/* Counts and diversity measures. Pure functions. */
(function (root, make) { if (typeof module === 'object') module.exports = make(); else root.Stats = make(); })(this, function () {
  /* groups: [{key, samples:[id], recs:[record]}] ; a kind counts as found when its reads are above zero */
  function measure(groups) {
    const ns = groups.map(g => g.samples.length).filter(Boolean), n = ns.length ? Math.min(...ns) : 0;
    return groups.map(g => {
      const N = g.samples.length, by = new Map(); let total = 0;
      g.recs.forEach(r => { if (r.reads > 0) { const e = by.get(r.sp) || { f: 0, q: 0 }; e.f++; e.q += r.reads; by.set(r.sp, e); total += r.reads; } });
      let eq = 0, sh = 0, sum = 0;
      by.forEach(e => { let miss = 1; for (let i = 0; i < n; i++) miss *= Math.max(0, N - e.f - i) / (N - i); eq += 1 - miss; const p = e.q / total; sh -= p * Math.log(p); sum += e.f; });
      return { key: g.key, n: N, kinds: by.size, average: N ? sum / N : 0, equal: eq, equalN: n, shannon: sh };
    });
  }
  return { measure };
});
