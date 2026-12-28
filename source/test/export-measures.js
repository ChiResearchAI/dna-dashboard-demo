// Writes the dashboard's own measures and the raw counts, so test/check-measures.R can compare them with vegan.
const fs=require('fs'),d=require('../src/data.json'),S=require('../src/stats.js');
const recs=d.rec.map(([sm,sp,reads])=>({sm,sp,reads})),trip=x=>x[2].slice(0,7);
const run=key=>{const g=new Map();d.samples.forEach(x=>{const k=key(x);if(!g.has(k))g.set(k,{key:k,samples:[],recs:[]});g.get(k).samples.push(x[0])});const at=new Map(d.samples.map(x=>[x[0],key(x)]));recs.forEach(r=>g.get(at.get(r.sm)).recs.push(r));return {groups:[...g.values()].map(x=>({key:x.key,samples:x.samples})),out:S.measure([...g.values()])}};
fs.writeFileSync(process.argv[2],JSON.stringify({recs,trip:run(trip),site:run(x=>x[1])}));
