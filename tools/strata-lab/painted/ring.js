// walk.mjs ask --js=tools/strata-lab/painted/ring.js --seed=20261224 --w=960 --h=490     (a minute on a card, ten here)
// Is a meadow as light where its blades are drawn as where there is only its ground? If not, a lighter or darker disc walks along with us (the owner, 2026-12-25: "makes the grass seem a bit brighter (maybe fuller?) in
// a circle as I walk"). By how much (%) it is lighter with its blades than without, by how far off (m), looking toward the sun, across and away, the sun 24 and 50 degrees up; the mean of all places and ways.
// Before 2026-12-25 from 11 to 50 m: 6 to 9, toward the sun 10 to 15; since then no more than a few. How much changes as they grow is another question: `walk.mjs grass`.
const PLACES = [[14.632],[15.9],[17.6],[9.32],[8.2],[11.9],[29.2],[33.0]], YAWS = [0.3,2.4,4.5], ELS = [24,50];
const rest=(n)=>new Promise(f=>setTimeout(f,n)),out=[],dev=P.parts.dev(),R=P.renderer,W=dev.out.width,H=dev.out.height,cam=P.parts.cam,V=cam.position.clone().constructor,GR=P.parts.grids,G=P.parts.grass,Lo=P.low();
P.life.next={stream:1e9,skein:1e9,circle:1e9,feed:1e9};const EDGE=[7,11,15,19,24,30,38,50,65,85,115,160,240];
const T0=Date.now(),acc=new Map(),add=(key,b,m)=>{const a=acc.get(key)??acc.set(key,EDGE.map(()=>[0,0])).get(key);b.forEach((v,i)=>{if(v[1]>30){const w=Math.min(400,v[1]);a[i][0]+=w*Math.log((m[i][0]/m[i][1])/(v[0]/v[1]));a[i][1]+=w;}});};
for(const [km] of PLACES){await P.stand(km*1000);while(P.busy()){P.step(0);await rest(2);}P.herds.on=false;P.herds.clear();P.wood().leaves.mesh.visible=false;P.wood().group.visible=false;Lo.group.visible=false;P.calm(true);const o=P.origin(),x=P.eye.x+o.x,z=P.eye.z+o.z;
 for(const yaw of YAWS)for(const [ln,rel] of [["toward",0],["across",90],["away",180]])for(const el of ELS){P.lit({weather:"noon",time:100,skyAz:yaw,sunAz:yaw*57.29578+rel,sunEl:el});P.eye.up=1.7;
  const y=GR.height(x,z)+1.7,set=()=>P.be({x,y,z,yaw,pitch:-0.02,day:km*1000,going:0,further:2.4});
  const shot=(g)=>{G.group.visible=g;for(let k=0;k<2;k++){set();P.draw(0);}const f=new Uint8Array(W*H*4);R.readRenderTargetPixels(dev.out,0,0,W,H,f);return f;};
  set();P.step(1/30);set();P.draw(1/30);P.draw(1/30);cam.updateMatrixWorld();const q=P.origin(),c=cam.position,pts=[];let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let i=0;i<14000;i++){const d=7*Math.pow(34,rnd()),a=yaw+(rnd()-.5)*1.2,X=c.x+Math.sin(a)*d,Z=-c.z+Math.cos(a)*d,h=GR.height(X+q.x,Z+q.z);let shut=false;for(let t=.1;t<.96&&!shut;t+=.07)shut=GR.height(c.x+q.x+(X-c.x)*t,-c.z+q.z+(Z+c.z)*t)>c.y+(h+.2-c.y)*t+.35;if(shut)continue;const v=new V(X,h+.2,-Z).project(cam);const px=Math.round((v.x+1)/2*W),py=Math.round((v.y+1)/2*H);if(v.z>1||px<2||py<2||px>W-3||py>H-3)continue;const m=EDGE.findLastIndex(e=>e<=d);if(m>=0&&m<EDGE.length-1)pts.push([m,(py*W+px)*4]);}
  const mean=(f)=>{const s=EDGE.map(()=>[0,0]);for(const [m,k] of pts){s[m][0]+=.3*f[k]+.6*f[k+1]+.1*f[k+2];s[m][1]++;}return s;};
  G.again();add(ln,mean(shot(false)),mean(shot(true)));await rest(1);}}
G.group.visible=true;out.push(`at m: ${EDGE.slice(0,-1).map(e=>String(e).padStart(4)).join("")}`);for(const [k,a] of [...acc].sort((p,q)=>p[0]<q[0]?-1:1))out.push(`${k.padEnd(7)}${a.slice(0,-1).map(v=>v[1]>100?(100*(Math.exp(v[0]/v[1])-1)).toFixed(0):"-").map(s=>s.padStart(4)).join("")}`);
out.push(((Date.now()-T0)/1000).toFixed(0)+" s");return out.join("\n");
