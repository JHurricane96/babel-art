# single frames that stand out over their neighbours (the median of four before and four after), in each series
import json,sys,re,statistics as st
for l in open(sys.argv[1]):
    try: q=json.loads(l[l.index('{'):])
    except Exception: continue
    log=(q.get('data') or q).get('log','') ; d={}
    for m in re.finditer(r'STEPDATA (\[.*?\]\])',log,re.S): r=json.loads(re.sub(r'\s*\n\s*','',m.group(1))); d[r[0],r[1]]=r[2]
    for n in dict.fromkeys(k[0] for k in d):
        S={'D':d.get((n,'page less truth')),'page-truth':[a-b for a,b in zip(d[n,'page'],d[n,'truth'])]}
        for w,x in S.items():
            if not x: continue
            y=[x[i]-st.median(x[max(0,i-4):i]+x[i+1:i+5]) for i in range(len(x))]; print(n,w,'stands out by',sorted([(round(v,2),round((i+1)/30,2)) for i,v in enumerate(y)],reverse=True)[:5],'spread',round(st.median(abs(v) for v in y)*1.48,2))
