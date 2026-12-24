# Two versions' sets held against each other, stretch by stretch: hold.py DIR_BEFORE DIR_AFTER (folders of fan.sh). GONE: a clear mark with no fellow after; NEW: with none before;
# GROWN: there before too, but by now more than 1.6 times as large (looked at by place and second alone, a mark of 251 cells once passed for an old one of 30).
import json,glob,os,sys
def rd(v):
    o={}
    for f in glob.glob(v+'/*/*.txt'):
        for l in open(f):
            if l.startswith('DATA '): o[os.path.basename(f)[:-4]]=json.JSONDecoder().raw_decode(l[5:])[0]
    return o
a,b=rd(sys.argv[1]),rd(sys.argv[2])
near=lambda p,q: abs(p[1]-q[1])<.6 and abs(p[5]-q[5])<max(15,.15*p[5])
for n in sorted(set(a)|set(b)):
    A=a.get(n);B=b.get(n)
    print(n,'before',A['clear'] if A else '-','after',B['clear'] if B else '-')
    if A and B:
        for p in A['pops'][:A['clear']]:
            if not any(near(p,q) for q in B['pops']): print('   GONE',p[:7])
        for p in B['pops'][:B['clear']]:
            m=[q[2] for q in A['pops'] if near(p,q)]
            if not m: print('   NEW ',p[:7])
            elif p[2]>=12 and p[2]>1.6*max(m): print('   GROWN',p[:7],'from',max(m))
