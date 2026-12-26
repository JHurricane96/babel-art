# every stride of every recording against what is measured on adults who walk
# python3 scan.py cmu_2020.h5 OUT.pkl : every stride (knee, thigh, arms, trunk, 20 moments each) and every flight of all 836, to choose from
import sys, pickle
from rig import *
from concurrent.futures import ProcessPoolExecutor
F=sys.argv[1]; b=BONES.index; N=20
def seg(R,k):  # how far a bone leans from upright, seen from the side, in the pelvis' heading: + with its lower end ahead
    d=-R[:,b(k)][:,:,1]; h=R[:,0][:,:,0]*[1,0,1]; h/=np.linalg.norm(h,axis=1,keepdims=True); return np.degrees(np.arctan2((d*h).sum(1),-d[:,1]))
def one(n):
    try:
        f=h5py.File(F,"r"); c,ev=step(tidy(clip(f,n))); R=c["R"]; dt=c["dt"]; H=c["hips"]; out=[]; leaps=[]
        th=[seg(R,f"thigh{g}") for g in (0,1)]; sh=[seg(R,f"shin{g}") for g in (0,1)]; up=[seg(R,f"upper{g}") for g in (0,1)]; fo=[seg(R,f"fore{g}") for g in (0,1)]; ch=seg(R,"chest"); pe=seg(R,"pelvis")
        for g in (0,1):
            E=[e for e in ev if e[0]==g and e[1]>0]
            for a,z in zip(E,E[1:]):
                L=z[1]-a[1]
                if not 14<=L<=60: continue
                q=np.linspace(a[1],z[1],N,endpoint=False); at=lambda v: np.interp(q,np.arange(len(v)),v); d=H[z[1]]-H[a[1]]; v=np.hypot(d[0],d[2])/(L*dt); O=[e for e in ev if e[0]!=g and a[1]<e[1]<z[1]]
                out.append(dict(n=n,at=a[1],g=g,T=L*dt,v=v,duty=(a[2]-a[1])/L,th=at(th[g]),sh=at(sh[g]),up=at(up[g]),fo=at(fo[g]),ch=at(ch),pe=at(pe),y=at(H[:,1]),turn=float(abs(np.degrees(np.arctan2(R[z[1],0,2,0],R[z[1],0,0,0])-np.arctan2(R[a[1],0,2,0],R[a[1],0,0,0])))),k=c["stretch"]))
        # flights
        T=len(H); down=np.zeros(T,bool)
        for _,on,off in ev: down[on:off+1]=True
        i=0
        while i<T:
            if down[i]: i+=1; continue
            j=i
            while j<T and not down[j]: j+=1
            if 6<=j-i<=24 and i>12 and j<T-8:
                A=[e for e in ev if e[2]==i-1]; Z=[e for e in ev if e[1]==j]
                if A and Z:
                    B=[e for e in ev if e[2]>=i-3 and e[1]<i-3]; Y=[e for e in ev if abs(e[1]-j)<=3]; p=c["feet"]; far=p[Z[0][1]+1,Z[0][0]]-p[A[0][2]-1,A[0][0]]; hd=[]; 
                    for g in (0,1):
                        s=1-2*g; o=H+R[:,0]@np.array([0,.12,0])+R[:,1]@np.array([0,.18,0])+R[:,2]@np.array([-.012,.169,s*.172])-R[:,b(f"upper{g}")][:,:,1]*.29-R[:,b(f"fore{g}")][:,:,1]*.335; hd.append((o-H)[max(0,i-6):j+6])
                    leaps.append(dict(n=n,i=i,j=j,far=float(np.hypot(far[0],far[2])),up=float(far[1]),feet=(len(B),len(Y)),same=A[0][0]==Z[0][0],v=float(np.hypot(*(H[j]-H[i])[[0,2]])/((j-i)*dt)),hand=float(max(x[:,1].max() for x in hd)),wide=float(max(np.abs(x[:,2]).max() for x in hd)),lean=float(np.abs(ch[max(0,i-6):j+6]).max()),turn=float(abs(np.degrees(np.unwrap(np.arctan2(R[max(0,i-8):j+8,0,2,0],R[max(0,i-8):j+8,0,0,0]))).ptp() if hasattr(np.ndarray,'ptp') else 0)),before=float(np.hypot(*(H[i]-H[max(0,i-20)])[[0,2]])/(20*dt)),T=T))
            i=j
        return out,leaps
    except Exception as e: return [],[("ERR",n,str(e))]
if __name__=="__main__":
    with h5py.File(F,"r") as f: names=[k for k in f.keys() if k.startswith("CMU_")]
    with ProcessPoolExecutor(6) as ex: res=list(ex.map(one,names,chunksize=8))
    S=[s for r in res for s in r[0]]; L=[l for r in res for l in r[1]]; err=[l for l in L if isinstance(l,tuple)]; L=[l for l in L if not isinstance(l,tuple)]; pickle.dump((S,L),open(sys.argv[2],"wb")); print(len(names),"recordings",len(S),"strides",len(L),"flights",len(err),"errors",err[:3])
