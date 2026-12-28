import duckdb,json,re
from math import comb
from collections import defaultdict
c=duckdb.connect(); c.execute("create view d as select source.* from '/tmp/obis/d.parquet'")
rows=c.sql("""select eventID,occurrenceID,locationID,cast(decimalLatitude as double),cast(decimalLongitude as double),substr(eventDate,1,10),class,scientificName,scientificNameID,cast(organismQuantity as double),occurrenceStatus,taxonRank from d order by eventDate""").fetchall()
fix={'Clupeidae':'Menhaden or river herring','Scombridae':'Little tunny or skipjack tuna','Leucoraja':'Winter skate or little skate','Pleuronectidae':'Winter or yellowtail flounder','Sciaenidae':'Black drum or spot','Urophycis':'Red, white or spotted hake','Thunnus':'Tuna (kind not certain)','Ictalurus':'Catfish (kind not certain)','Hemiramphus':'Halfbeak (kind not certain)','Psenopsis':'Unknown fish (Psenopsis)','Acipenser oxyrinchus':'Atlantic sturgeon','Gadus morhua':'Atlantic cod','Micropogonias undulatus':'Atlantic croaker','Astroscopus guttatus':'Northern stargazer','Trichiurus lepturus':'Cutlassfish','Trachurus trachurus':'Scad','Auxis thazard':'Frigate or bullet tuna','Ammodytes americanus':'American or northern sand lance','Etrumeus teres':'Red-eye round herring','Anchoa hepsetus':'Broad-striped anchovy','Ophidion marginatum':'Striped cusk-eel','Prionotus carolinus':'Northern sea robin','Hypleurochilus geminatus':'Crested blenny','Raja eglanteria':'Clearnose skate','Anchoa lyolepis':'Shortfinger anchovy','Anchoa mitchilli':'Bay anchovy','Conger oceanicus':'American conger','Bairdiella chrysoura':'Silver perch','Gymnura altavela':'Spiny butterfly ray','Tautogolabrus adspersus':'Cunner','Tautoga onitis':'Tautog'}
grp={'Teleostei':'Bony fish','Elasmobranchii':'Sharks, skates and rays','Chondrostei':'Sturgeon','Petromyzonti':'Lamprey'}
taxa={};ev={};det=defaultdict(float);sites=defaultdict(set)
for e,o,l,la,lo,dt,cl,sn,sid,q,st,rk in rows:
    if sn not in taxa:
        v=o.split('|')[-1]; v=re.sub(r'^>?1\.0\d_','',v)
        words=[]
        for w in v.split('_'):
            if w.lower()[:4]==sn.lower()[:4] or w[0]=='(': break
            words.append(re.sub(r'\d+$','',w))
        cn=fix.get(sn) or ' '.join(words).capitalize()
        taxa[sn]=dict(s=sn,c=cn,g=grp[cl],w=int(sid.split(':')[-1]),r=rk)
    m=re.search(r'CODE:(\d+)_STA:\d+_(NJT\d+[SB])',e); sid2='NJ%s-%s'%(dt[2:7].replace('-',''),m.group(2))
    k='S%s-B%s'%re.match(r'Stratum:(\d+)\|Block:(\d+)',l).groups()
    ev[e]=(sid2,k,dt,la,lo); sites[k].add((la,lo))
    if st=='present': det[(e,sn)]+=q
assert len({v[0] for v in ev.values()})==len(ev)==68
tl=sorted(taxa); 
S=[dict(id=k,n='Stratum %s, Block %s'%tuple(re.findall(r'\d+',k)),la=round(sum(a for a,_ in v)/len(v),4),lo=round(sum(b for _,b in v)/len(v),4)) for k,v in sorted(sites.items(),key=lambda x:[int(t) for t in re.findall(r'\d+',x[0])])]
out=dict(taxa=[taxa[t] for t in tl],sites=S,samples=[list(v) for v in ev.values()],
 rec=[[ev[e][0],tl.index(sn),int(q)] for (e,sn),q in det.items()])
print(len(out['taxa']),len(S),len(out['samples']),len(out['rec']),[t['c'] for t in out['taxa']])
json.dump(out,open('src/data.json','w'),separators=(',',':'))
# finding
trips=defaultdict(lambda:defaultdict(set))
N=defaultdict(int)
for e,v in ev.items(): N[v[2][:7]]+=1
for (e,sn) in det: trips[ev[e][2][:7]][sn].add(e)
n=min(N.values())
for t in N:
    fr=[len(x) for x in trips[t].values()]
    print(t,'samples',N[t],'kinds',len(fr),'at n=%d'%n,round(sum(1-comb(N[t]-f,n)/comb(N[t],n) for f in fr),1))
# single sample mean kinds
for t in N: print(t, sum(len(x) for x in trips[t].values())/N[t])
