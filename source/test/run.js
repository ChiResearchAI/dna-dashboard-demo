const X=require('exceljs'),C=require('../src/checks.js'),F=require('../src/files.js'),S=require('../src/store.js'),St=require('../src/stats.js');
const data=require('../src/data.json'); const s=S.start(data); s.today='2026-12-28';
let bad=0; const ok=(n,v,x)=>{ if(!v){bad++;console.log('FAIL',n,x??'')} };
const put=async rows=>{const wb=await F.workbook(X,s,rows);const b=new Uint8Array(await wb.xlsx.writeBuffer());return F.read(X,'t.xlsx',b)};
(async()=>{
  let r=C.check((await put(F.practice(s))).rows,s); ok('practice passes',r.ok&&!r.issues.length&&r.good.length===15,r.issues);
  let n=0; for(const c of F.cases(s)){ let msg;
    if(c.file){const q=await F.read(X,c.file.name,Uint8Array.from([...c.file.bytes].map(x=>x.charCodeAt(0)))); msg=q.error||'';}
    else {const q=await put(c.rows); const k=q.error?null:C.check(q.rows,s); msg=q.error||(k.ok?'':k.fixes.map(x=>x.msg).join(' | '));}
    const hit=msg.includes(c.want); if(hit)n++; ok(c.name,hit,msg); }
  console.log('cases caught',n,'of',F.cases(s).length);
  // forgiving inputs that should pass
  const P=F.practice(s); P[1][2]='9/8/2026';P[1][5]='black sea bass';P[1][6]='1,240';P[1][7]='98.5%';P[1][1]='s12-b16'; r=C.check(P,s); ok('friendly inputs pass',r.ok,r.issues); ok('comma',r.good[0].reads===1240);
  // extended dates vs csv
  ok('csv',C.readCsv('a,"b,""c"""\r\n1,2')[0][1]==='b,"c"');
  // low match goes to review
  const L=F.practice(s); L[2][7]=95; r=C.check(L,s); ok('review',r.ok&&r.reviews.length===1&&r.good[1].review.length===1);
  // store: upload, edit, delete, reupload, undo
  const before=S.backup(s).replace(/"made":"[^"]*"/,'');const same=()=>S.backup(s).replace(/"made":"[^"]*"/,'')===before;
  const u=S.saveUpload(s,'t','p.xlsx',C.check(F.practice(s),s).good); ok('saved',Object.keys(s.records).length===1604+15);
  r=C.check(F.practice(s),s); ok('re-upload blocked',!r.ok&&r.fixes.length===15);
  const key='PRACTICE-01|Tautoga onitis'; const e=S.change(s,'t','edit',d=>{d.records[key].reads=5}); ok('edit blocks undo of upload',!!S.canUndo(s,u.id));
  S.undo(s,e.id,'t'); const d2=S.change(s,'t','del',d=>{delete d.records[key]}); ok('deleted',!s.records[key]); S.undo(s,d2.id,'t'); ok('back',s.records[key].reads===351,s.records[key]);
  const un=S.undo(s,u.id,'t'); ok('all back',same()); S.undo(s,un.id,'t'); ok('undo the undo',Object.keys(s.records).length===1619); ok('redo clears',!s.log.find(o=>o.id===u.id).undone); S.undo(s,u.id,'t'); ok('back again',same());
  // restore
  const b=S.backup(s); S.change(s,'t','wipe',d=>{d.records={}}); const rr=S.restore(s,'t',b); ok('restore',same()); S.undo(s,rr.id,'t'); ok('restore reversible',!Object.keys(s.records).length); 
  let threw=0; for(const t of ['x','{}','null','{"kind":"edna-dashboard-backup"}']) try{S.restore(s,'t',t)}catch(e){threw++} ok('bad backups refused',threw===4);
  S.restore(s,'t',b);
  // new variable
  S.change(s,'t','var',d=>{d.vars.temp={id:'temp',name:'Water temperature (C)',min:-2,max:40}}); const V=F.practice(s); V[1][8]=99; r=C.check(V,s); ok('var range',r.fixes.some(x=>x.msg.includes('between -2 and 40')),r.issues); V[1][8]=18.2; r=C.check(V,s); ok('var ok',r.ok&&r.good[0].vars.temp===18.2);
  // stats against prep.py
  const g={}; Object.values(s.samples).forEach(x=>{(g[x.date.slice(0,7)]=g[x.date.slice(0,7)]||{key:x.date.slice(0,7),samples:[],recs:[]}).samples.push(x.id)}); Object.values(s.records).forEach(x=>g[s.samples[x.sample].date.slice(0,7)].recs.push(x));
  const m=St.measure(Object.values(g)); console.log(m.map(x=>[x.key,x.n,x.kinds,x.equal.toFixed(1),x.average.toFixed(1),x.shannon.toFixed(2)].join(' ')).join('\n'));
  ok('stats',m.find(x=>x.key==='2019-08').equal.toFixed(1)==='59.7');
  // marked copy opens
  const w=await F.marked(X,V,r.issues); await w.xlsx.writeBuffer();
  console.log(bad?bad+' failed':'all passed');
})();
