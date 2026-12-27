# python3 mean.py cmu_2020.h5 OUT.json: the mean stride of many, both sides laid over each other: where ankles, hips, trunk and arms are over 100 moments from one landing of a foot to the next (../steer/means.ts)
import sys, json
from rig import *
import rig
F=h5py.File(sys.argv[1],"r"); b=BONES.index; N=100
SETS={"walk":["035_02","035_04","035_06","035_08","035_10","035_12","035_13","035_14","035_16","016_15","016_58"],"brisk":["016_21","016_22","016_25"],"jog":["035_17","035_18","035_20","035_21","035_22","035_24","035_25","035_26"],"run":["016_45","016_46","016_55","016_56"]}
def ang(v,h,z): return np.degrees(np.arctan2((v*h).sum(-1),-v[...,1])), np.degrees(np.arctan2((v*z).sum(-1),-v[...,1]))
out={}
for g,L in SETS.items():
    acc=[]; meta=[]
    for n in L:
        c,ev=step(tidy(clip(F,"CMU_"+n)),g in("walk","brisk")); R,H,dt=c["R"],c["hips"],c["dt"]; T=len(H)
        for f in (0,1):
            E=[e for e in ev if e[0]==f and e[1]>0]; s=1-2*f
            for a,z in zip(E,E[1:]):
                D=z[1]-a[1]; d=(H[z[1]]-H[a[1]])[[0,2]]; v=np.hypot(*d)/(D*dt); hd=np.arctan2(d[1],d[0]); 
                if D*dt>1.6 or v<.8: continue
                t=np.linspace(a[1],z[1],N,endpoint=False); I=lambda x: np.stack([np.interp(t,np.arange(T),x.reshape(T,-1)[:,k]) for k in range(x.reshape(T,-1).shape[1])],1)
                h=np.array([np.cos(hd),0,np.sin(hd)]); zz=np.array([-np.sin(hd),0,np.cos(hd)]); u=np.linspace(0,1,N,endpoint=False)
                hp=I(H); fwd=(hp-hp[0])@h-u*np.hypot(*d); lat=(hp-hp[0])@zz*s; lat-=lat.mean(); o={"y":hp[:,1],"fwd":fwd-fwd.mean(),"lat":lat}
                for e,k in ((f,"A"),(1-f,"B")): 
                    A=I(c["feet"][:,e]); o[k+"x"]=(A-hp)@h; o[k+"y"]=A[:,1]; o[k+"z"]=((A-hp)@zz)*s; q=I(R[:,b(f"foot{e}"),:,0]); o[k+"p"]=np.degrees(np.arctan2(q[:,1],q@h)); o[k+"yaw"]=np.degrees(np.arctan2(q@zz,q@h))*s; q=I(R[:,b(f"toe{e}"),:,0]); o[k+"t"]=np.degrees(np.arctan2(q[:,1],q@h))
                    th=I(-R[:,b(f"thigh{e}"),:,1]); sh=I(-R[:,b(f"shin{e}"),:,1]); o[k+"th"],o[k+"tz"]=ang(th,h,zz*s); o[k+"kn"]=o[k+"th"]-ang(sh,h,zz)[0]
                    up=I(-R[:,b(f"upper{e}"),:,1]); fo=I(-R[:,b(f"fore{e}"),:,1]); o[k+"ua"],o[k+"uo"]=ang(up,h,zz*s); o[k+"el"]=np.degrees(np.arccos((up*fo).sum(1).clip(-1,1))); o[k+"fa"],o[k+"fo"]=ang(fo,h,zz*s)
                for k in ("pelvis","waist","chest","head"):
                    X,Y=I(R[:,b(k),:,0]),I(R[:,b(k),:,1]); Z=np.cross(X,Y); o[k+"yaw"]=np.degrees(np.arctan2(X@zz,X@h))*s; o[k+"lean"]=np.degrees(np.arctan2(Y@h,Y[:,1])); o[k+"roll"]=np.degrees(np.arctan2(Y@zz,Y[:,1]))*s
                acc.append(o); meta.append((v,D*dt,(a[2]-a[1])/D,n))
    M=np.array([m[:3] for m in meta]); med=np.median(M,0); keep=[i for i,m in enumerate(M) if abs(m[0]/med[0]-1)<.18 and abs(m[1]/med[1]-1)<.12]
    r={k:np.mean([acc[i][k] for i in keep],0) for k in acc[0]}; sd={k:np.std([acc[i][k] for i in keep],0).mean() for k in acc[0]}
    out[g]={"v":M[keep,0].mean(),"T":M[keep,1].mean(),"duty":M[keep,2].mean(),"n":len(keep),**{k:v.round(4).tolist() for k,v in r.items()}}
    print(g,"strides",len(keep),"v %.2f T %.2f duty %.2f"%tuple(M[keep].mean(0)))
    for k in ("y","fwd","lat","Ax","Ay","Az","Ap","At","Akn","Ath","Aua","Ael","Auo","pelvisyaw","pelvisroll","pelvislean","chestyaw","chestlean","chestroll","headlean"): print("  %-10s"%k," ".join(("%.2f" if k in("y","fwd","lat","Ax","Ay","Az") else "%.0f")%x for x in r[k][::5]),"  sd %.2f"%sd[k])
json.dump(out,open(sys.argv[2],"w"))
