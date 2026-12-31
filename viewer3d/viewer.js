/* Lightweight CPU-projected 3D schematic, driven by MIT-derived TalktoFit joint trajectories. */
'use strict';
const $=id=>document.getElementById(id),canvas=$('stage'),ctx=canvas.getContext('2d',{alpha:false});
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,t)=>a.map(x=>x*t),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1)),mix=(a,b,t)=>add(a,mul(sub(b,a),t)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const colors={skin:[191,200,205],top:[221,238,55],shorts:[46,51,61],shoe:[218,223,219],sole:[65,72,80],pad:[70,79,89],metal:[116,130,144],steel:[174,185,196],plate:[54,65,75],joint:[171,183,190]};
let data=null,angle=.8,frame=0,playing=false,form='good',speed=1,equipment=true,last=0,raf=0,drag=null,faces=[],viewW=0,viewH=0,dpr=1;
const light=unit([-.6,1,.65]);let center=[0,.72,.055],homeRig=null,bodyFit=null;let camera,right,up,scale;
const selected=new URLSearchParams(location.search).get('exercise');
const VIEWER_VERSION='quad-3d-1';
const allowed=new Set(['incline-leg-press','leg-extension','pull-up','one-arm-db-row','rope-face-pull','incline-db-curl','db-hammer-curl','machine-chest-press','pec-deck','overhead-cable-extension','incline-db-press','hammer-strength-row','t-bar-row','lat-pulldown','cable-lateral','db-lateral','reverse-pec-deck','cable-rear-delt','cable-curl','triceps-pushdown','db-rdl','seated-leg-curl','lying-leg-curl','kneeling-leg-curl','db-reverse-lunge','v-squat','plank','single-leg-calf','hanging-leg-raise','cable-crunch']);
function face(points,color){if(points.length<3)return;let normal=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));const shade=.6+.39*Math.max(0,dot(normal,light))+.09*Math.max(0,dot(normal,camera));let depth=points.reduce((s,p)=>s+dot(sub(p,center),camera),0)/points.length;faces.push({points,color:color.map(x=>Math.round(clamp(x*shade,0,255))),depth});}
function basis(a,b){const axis=unit(sub(b,a));let e=unit(sub([1,0,0],mul(axis,dot([1,0,0],axis))));if(Math.hypot(...e)<.1)e=unit(sub([0,1,0],mul(axis,dot([0,1,0],axis))));return [axis,e,cross(axis,e)]}
function tube(a,b,profile,color,n=12){const [axis,e,f]=basis(a,b);const rings=profile.map(([t,rx,ry])=>{const mid=mix(a,b,t);return Array.from({length:n},(_,i)=>{const w=i*2*Math.PI/n;return add(mid,add(mul(e,rx*Math.cos(w)),mul(f,ry*Math.sin(w))))})});for(let k=0;k<rings.length-1;k++)for(let i=0;i<n;i++)face([rings[k][i],rings[k][(i+1)%n],rings[k+1][(i+1)%n],rings[k+1][i]],color);face([...rings[0]].reverse(),color);face(rings.at(-1),color)}
function limb(a,b,rx,ry,color){tube(a,b,[[0,rx*.63,ry*.63],[.18,rx,ry],[.48,rx*.96,ry*.98],[.84,rx*.64,ry*.64],[1,rx*.45,ry*.45]],color)}
function ball(p,rx,ry,rz,color){tube(add(p,[0,-ry,0]),add(p,[0,ry,0]),[[0,.001,.001],[.12,rx*.65,rz*.65],[.32,rx*.94,rz*.94],[.5,rx,rz],[.68,rx*.94,rz*.94],[.88,rx*.65,rz*.65],[1,.001,.001]],color)}
function cylinder(a,b,r,color){tube(a,b,[[0,r,r],[1,r,r]],color,18)}
function box(a,b,w,h,color){const [axis,e,f]=basis(a,b);const points=[];for(const p of [a,b])for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]])points.push(add(p,add(mul(e,w/2*i),mul(f,h/2*j))));face([points[3],points[2],points[1],points[0]],color);face([points[4],points[5],points[6],points[7]],color);for(let i=0;i<4;i++)face([points[i],points[(i+1)%4],points[(i+1)%4+4],points[i+4]],color)}
function point(p){const d=sub(p,center);return [viewW/2+dot(d,right)*scale,viewH*.49-dot(d,up)*scale]}
function line3(a,b,color,w=1){const p=point(a),q=point(b);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.stroke()}
function jointsAt(a,b=a,t=0){return Object.fromEntries(data.joints.map((name,k)=>[name,[0,1,2].map(d=>a[k*3+d]+(b[k*3+d]-a[k*3+d])*t)]))}
function rigAt(){const paths=data.poses[form];const f=clamp(frame,0,data.depth.length-1),i=Math.floor(f),j=Math.min(i+1,data.depth.length-1);const depth=data.depth[i]+(data.depth[j]-data.depth[i])*(f-i),p=depth*(paths.length-1),lo=Math.floor(p),hi=Math.min(lo+1,paths.length-1),t=p-lo;const a=paths[lo],b=paths[hi],r=jointsAt(a,b,t);const parts=data.partPoses?.[form];if(parts)r.parts=parts[lo].map((x,i)=>x+(parts[hi][i]-x)*t);return r}
function barbellBench(p){
 const c=colors;
 // Existing schematic incline rack and bench.
 box([0,.48,.28],[0,.48,.61],.34,.10,c.pad);
 box([0,.52,.31],[0,.77,-.29],.34,.09,c.pad);
 box([0,.06,.35],[0,.46,.35],.075,.075,c.metal);
 box([0,.08,.59],[0,.45,.43],.075,.075,c.metal);
 box([0,.05,-.33],[0,.66,-.33],.08,.08,c.metal);
 if(equipment)for(const s of [-1,1]){
  box([s*.55,.05,-.38],[s*.55,1.43,-.38],.062,.075,c.metal);
  box([s*.55,1.17,-.38],[s*.55,1.17,-.18],.055,.055,c.steel);
  box([s*.64,.045,-.57],[s*.64,.045,.42],.065,.12,c.metal);
  box([s*.64,.075,-.37],[s*.55,.075,-.37],.08,.06,c.metal);
 }
 box([-.68,.05,.46],[.68,.05,.46],.075,.075,c.metal);
}
function modelBody(p){
 const c=data.setup==='floor-plank'?{...colors,shorts:[91,100,112]}:colors;
 // Lower body and torso: deliberately schematic, coloured like the app.
 ball(p.hips,.16,.10,.12,c.shorts);
 for(const k of ['L','R']){
  const h=p['hip'+k],kn=p['knee'+k],ank=p['ankle'+k],toe=p['toe'+k],heel=p['heel'+k],sh=p['shoulder'+k],el=p['elbow'+k],wr=p['wrist'+k],gr=p['grip'+k];
  const mid=mix(h,kn,.60);limb(h,mid,.093,.090,c.shorts);limb(mid,kn,.075,.071,c.skin);ball(kn,.057,.058,.055,c.skin);limb(kn,ank,.060,.062,c.skin);
  tube(heel,toe,[[0,.052,.034],[.15,.068,.042],[.75,.063,.04],[1,.045,.027]],c.shoe);
  ball(sh,.075,.075,.075,c.skin);limb(sh,el,.064,.063,c.skin);ball(el,.044,.043,.043,c.joint);limb(el,wr,.049,.046,c.skin);limb(wr,gr,.040,.038,c.skin);ball(gr,.04,.041,.039,c.skin);
 }
 tube(p.hips,p.neck,[[0,.123,.082],[.20,.135,.091],[.44,.16,.105],[.69,.203,.108],[.87,.19,.093],[1,.068,.059]],c.top);
 const v=unit(sub(p.head,p.neck));limb(p.neck,add(p.neck,mul(v,.045)),.045,.04,c.skin);tube(add(p.head,mul(v,-.09)),add(p.head,mul(v,.10)),[[0,.046,.047],[.20,.070,.075],[.45,.087,.084],[.7,.084,.078],[.92,.058,.061],[1,.020,.02]],c.skin);
}
function barbell(p){
 const c=colors;
 // Bar trajectory from clip; weights follow the same rigid bar.
 const b=p.bar;const ends=[add(b,[-1.08,0,0]),add(b,[1.08,0,0])];cylinder(...ends,.015,c.steel);
 if(equipment)for(const s of [-1,1]){for(const x of [.78,.84])cylinder(add(b,[s*x-.025,0,0]),add(b,[s*x+.025,0,0]),.195,c.plate);cylinder(add(b,[s*.90-.02,0,0]),add(b,[s*.90+.02,0,0]),.044,c.metal)}
}
function seat(h){
 const c=colors,y=h.hips[1]-.105,z=h.hips[2];box([0,y,z-.19],[0,y,z+.19],.36,.09,c.pad);
 box([0,.06,z],[0,y-.04,z],.085,.085,c.metal);box([-.28,.045,z],[.28,.045,z],.08,.10,c.metal)
}
function chestPad(h){
 const c=colors,axis=unit(sub(h.neck,h.hips)),front=unit([0,-axis[2],axis[1]]),a=add(mix(h.waist,h.neck,.05),mul(front,.14)),b=add(mix(h.waist,h.neck,.83),mul(front,.14));box(a,b,.27,.075,c.pad);
 const mid=mix(a,b,.55),base=[0,.08,mid[2]+.13];box(base,add(mid,mul(front,.06)),.065,.065,c.metal)
}
function standingPlatform(h){
 const c=colors,z=(h.ankleL[2]+h.ankleR[2])/2,y=Math.max(.05,Math.min(h.ankleL[1],h.ankleR[1])-.10);box([0,y,z-.19],[0,y,z+.20],.65,.07,c.pad)
}
function dbBench(h){
 const c=colors,axis=unit(sub(h.neck,h.hips)),front=unit([0,-axis[2],axis[1]]),a=add(h.hips,mul(front,-.13)),b=add(add(h.neck,mul(axis,.07)),mul(front,-.13));box(a,b,.32,.085,c.pad);
 box([0,a[1],a[2]-.02],[0,a[1],a[2]+.29],.32,.09,c.pad);box([0,.06,a[2]+.18],[0,a[1]-.05,a[2]+.18],.07,.075,c.metal);box([0,.07,b[2]],[0,b[1]-.05,b[2]],.075,.075,c.metal);box([-.31,.045,b[2]],[.31,.045,b[2]],.075,.075,c.metal);box([-.31,.045,a[2]+.18],[.31,.045,a[2]+.18],.075,.075,c.metal)
}
function cableTower(x,z,height){
 const c=colors,top=height-.08;box([x,.05,z],[x,top,z],.16,.15,c.metal);
 box([x,.06,z-.23],[x,.06,z+.23],.38,.10,c.metal);box([x-.18,top,z],[x+.18,top,z],.11,.10,c.metal);
 for(let i=0;i<7;i++){let y=.17+i*.052;box([x,y,z-.10],[x,y,z+.10],.22,.039,c.plate)}
}
function movingParts(p){
 if(!p.parts)return;
 const setup=data.setup;let cursor=0;for(const [index,spec] of data.parts.entries()){let a,b;if(spec.length===4){a=p.parts.slice(cursor,cursor+3);b=p.parts.slice(cursor+3,cursor+6);cursor+=6}else{a=spec.slice(4,7);b=spec.slice(7,10)}if(a.length!==3||b.length!==3||Math.hypot(...sub(a,b))<.0001)continue;
 // Internal reeving of the upstream machine is omitted from our simplified frame. Keep the hand-connected parts.
 if((setup==='cable-side'&&index>3)||(setup==='cable-cross'&&![0,1,2,9].includes(index))||(setup==='cable-front'&&index>(data.parts.length===8?1:6))||(setup==='pulldown'&&index>4))continue;
 const [shape,w,h,hex]=spec,thin=w<.012,plate=w>.24&&shape===0;
 let color=thin?[144,155,168]:plate?colors.plate:[(hex>>16)&255,(hex>>8)&255,hex&255];if(!equipment&&plate)continue;
 if(shape===0)cylinder(a,b,Math.max(.0045,w/2),color);
 else if(shape===1)box(a,b,w,h,color);
 else if(shape===2)ball(mix(a,b,.5),w/2,Math.max(w/2,Math.hypot(...sub(a,b))/2),h/2,color)
 }
}
function dumbbells(p){
 for(const k of ['L','R']){if(data.propJoints&&!data.propJoints.includes('grip'+k))continue;const at=p['grip'+k],axis=unit(p['axis'+k]||[1,0,0]);cylinder(add(at,mul(axis,-.13)),add(at,mul(axis,.13)),.014,colors.steel);
 for(const s of [-1,1])cylinder(add(at,mul(axis,s*.075)),add(at,mul(axis,s*.135)),.061,colors.plate)}
}
function lowerMachine(p,h,setup){
 const c=colors;
 const rail=(a,b)=>box(a,b,.065,.075,c.metal);
 const pad=(a,b,w=.34,depth=.095)=>box(a,b,w,depth,c.pad);
 const feet=(y,z,w=.46)=>{pad([0,y,z-.15],[0,y,z+.17],w,.08);rail([0,.04,z],[0,y-.04,z]);rail([-.30,.04,z],[.30,.04,z])};
 const roller=(s,k,offset=.085)=>{const kn=p['knee'+k],ank=p['ankle'+k],q=mix(kn,ank,.82),d=unit(sub(ank,kn)),r=add(q,mul(unit([0,-d[2],d[1]]),offset));cylinder(add(r,[-.115,0,0]),add(r,[.115,0,0]),.065,c.pad);const pivot=add(kn,[s*.205,0,0]);rail(pivot,add(r,[s*.125,0,0]));if(equipment){rail([pivot[0],.06,pivot[2]],pivot);cylinder(add(pivot,[-.04,0,0]),add(pivot,[.04,0,0]),.065,c.steel)}};
 if(setup==='seated-curl'){
  seat(h);const a=add(h.hips,[0,.03,-.13]),b=add(h.neck,[0,.015,-.15]);pad(a,b,.35,.075);pad([0,h.kneeL[1]+.10,h.kneeL[2]-.08],[0,h.kneeL[1]+.10,h.kneeL[2]+.06],.48,.09);
  for(const [sign,k] of [[-1,'L'],[1,'R']]){roller(sign,k);if(equipment)cylinder(add(h['grip'+k],[0,-.075,0]),add(h['grip'+k],[0,.075,0]),.022,c.steel)}
 }else if(setup==='lying-curl'){
  const a=add(h.hips,[0,-.125,0]),b=add(h.neck,[0,-.13,-.08]);pad(a,b,.38,.09);pad(a,[0,h.kneeL[1]-.095,h.kneeL[2]+.06],.36,.09);rail([0,.06,a[2]],a);rail([0,.06,b[2]],b);
  for(const [sign,k] of [[-1,'L'],[1,'R']]){roller(sign,k);if(equipment)cylinder(add(h['grip'+k],[-.07,0,0]),add(h['grip'+k],[.07,0,0]),.021,c.steel)}
 }else if(setup==='kneeling-curl'){
  pad([h.kneeL[0],h.kneeL[1]-.088,-.17],[h.kneeL[0],h.kneeL[1]-.088,.09],.20,.08);
  pad([h.kneeR[0],h.kneeR[1]+.13,.075],[h.kneeR[0],h.hipR[1]-.06,.04],.18,.10);
  pad([0,1.11,.39],[0,1.11,.75],.53,.09);rail([0,.05,.67],[0,1.07,.67]);
  if(equipment){rail([-.13,.05,-.03],[-.13,.44,-.03]);rail([-.38,.05,.04],[.44,.05,.04]);rail([.35,.06,.04],[.35,.76,.04]);rail([.35,.76,.04],[.13,.76,.04]);for(const k of ['L','R'])cylinder(add(h['grip'+k],[0,-.08,0]),add(h['grip'+k],[0,.08,0]),.018,c.steel)}
  roller(1,'R');
 }else if(setup==='true-v-squat'){
  // Fixed rear pivot and rigid padded yoke. Back pad tracks the same rigid body.
  const a=mix(h.heelL,h.heelR,.5),b=mix(h.toeL,h.toeR,.5);
  pad([0,.03,a[2]-.14],[0,.03,b[2]+.11],.68,.05);
  rail([-.54,.035,-.82],[.54,.035,-.82]);rail([-.54,.035,.61],[.54,.035,.61]);
  const trunk=unit(sub(p.neck,p.hips)),rear=unit([0,trunk[2],-trunk[1]]),lo=add(p.hips,mul(rear,.14)),hi=add(p.neck,mul(rear,.14));
  pad(lo,hi,.37,.095);
  for(const [sign,k] of [[-1,'L'],[1,'R']]){
   const sh=p['shoulder'+k],gr=p['grip'+k],pivot=[sign*.48,.25,-.66],brace=add(lo,[sign*.44,0,0]),top=add(hi,[sign*.22,0,0]);
   pad(add(sh,add(mul(trunk,.05),mul(rear,.12))),add(sh,add(mul(trunk,.05),mul(rear,-.06))),.14,.09);
   cylinder(add(gr,[-.055,0,0]),add(gr,[.055,0,0]),.022,c.steel); rail(add(sh,[sign*.11,.055,-.04]),add(gr,[sign*.055,0,0]));
   if(equipment){rail([sign*.48,.035,-.66],pivot);cylinder(add(pivot,[-.04,0,0]),add(pivot,[.04,0,0]),.07,c.steel);
   rail(pivot,brace);rail(brace,top);rail(top,add(sh,[sign*.09,.05,-.04]));
   const axle=add(mix(pivot,brace,.8),[sign*.06,0,0]);cylinder(add(axle,[sign*.01,0,0]),add(axle,[sign*.13,0,0]),.18,c.plate);}
  }
 }else if(setup==='v-squat'){
  const a=mix(h.heelL,h.heelR,.5),b=mix(h.toeL,h.toeR,.5);pad(add(a,[0,-.07,-.09]),add(b,[0,-.07,.10]),.69,.09);rail([0,.07,b[2]],add(a,[0,-.09,0]));const trunk=unit(sub(p.neck,p.hips)),rear=unit([0,trunk[2],-trunk[1]]),lo=add(p.hips,mul(rear,.14)),hi=add(p.neck,mul(rear,.14));pad(lo,hi,.37,.095);
  for(const [sign,k] of [[-1,'L'],[1,'R']]){const sh=p['shoulder'+k],gr=p['grip'+k],pivot=[sign*.54,1.38,-.72];pad(add(sh,[0,.075,-.16]),add(sh,[0,.075,.04]),.14,.09);cylinder(add(gr,[0,0,-.10]),add(gr,[0,0,.10]),.024,c.steel);if(equipment){rail([sign*.54,.05,-.72],pivot);rail(pivot,add(hi,[sign*.39,0,0]));rail(add(hi,[sign*.39,0,0]),add(sh,[sign*.1,.075,-.04]));cylinder(add(hi,[sign*.41,0,0]),add(hi,[sign*.47,0,0]),.17,c.plate)}}
 }else if(setup==='single-calf'){
  // Original source fixes the support hand at right grip; calf platform beneath working forefoot.
  const gr=h.gripR,ft=h.toeR;const y=.075,z=ft[2];pad([ft[0],y,z-.09],[ft[0],y,z+.13],.34,.075);
  if(equipment){rail(add(gr,[0,-gr[1]+.05,0]),gr);rail([gr[0]-.17,.04,gr[2]],[gr[0]+.17,.04,gr[2]])}
 }else if(setup==='hanging'){
  const gr=mix(h.gripL,h.gripR,.5);cylinder(add(gr,[-.62,0,0]),add(gr,[.62,0,0]),.028,c.steel);if(equipment)for(const sign of [-1,1]){rail([sign*.62,.05,gr[2]],[sign*.62,gr[1],gr[2]]);rail([sign*.62,.045,gr[2]-.33],[sign*.62,.045,gr[2]+.33])}
 }else if(setup==='cable-crunch'){
  const an=[0,1.86,.66];if(equipment)cableTower(0,.70,2.0);
  pad([0,.022,h.kneeL[2]-.25],[0,.022,h.kneeL[2]+.19],.45,.04);
  const gr=mix(p.gripL,p.gripR,.5),join=add(gr,[0,.06,.12]);cylinder(an,join,.006,c.steel);for(const k of ['L','R']){cylinder(join,p['grip'+k],.016,c.steel);ball(p['grip'+k],.026,.026,.026,c.plate)}
 }
}
function pushMachine(p,h,setup){
 const c=colors,rail=(a,b)=>box(a,b,.065,.075,c.metal);
 if(setup==='overhead-rope'){
   const towerZ=-.86,anchor=[0,.18,towerZ+.13];
   if(equipment){cableTower(0,towerZ,2.20);rail([0,.18,towerZ],anchor);ball(anchor,.042,.042,.042,c.plate)}
   const mid=mix(p.gripL,p.gripR,.5),join=add(mid,mul(unit(sub(anchor,mid)),.18));
   cylinder(anchor,join,.006,c.steel);ball(join,.024,.024,.024,c.steel);
   for(const k of ['L','R']){let g=p['grip'+k];cylinder(join,g,.014,c.plate);ball(add(g,mul(unit(sub(g,join)),.045)),.023,.023,.023,c.plate)}
   return
 }
 // Seated press and fly use backrests behind the torso, not the reverse-fly chest pad.
 seat(h);
 const axis=unit(sub(h.neck,h.hips)),rear=unit([0,axis[2],-axis[1]]);
 const low=add(h.hips,mul(rear,.13)),high=add(h.neck,mul(rear,.14));box(low,high,.34,.085,c.pad);
 rail([0,.055,low[2]],low);
 if(setup==='chest-press'){
   const y=1.67,z=.35;
   if(equipment){
     cableTower(-.67,-.39,1.73);
     for(const s of [-1,1]){rail([s*.53,.05,-.36],[s*.53,y,-.36]);rail([s*.53,y,-.36],[s*.53,y,z]);rail([s*.53,.055,-.39],[s*.53,.055,.62]);}
     rail([-.53,y,-.36],[.53,y,-.36]);
   }
   for(const [s,k] of [[-1,'L'],[1,'R']]){
     const g=p['grip'+k],pivot=[s*.53,y,z],end=[s*.45,g[1],g[2]];
     box(pivot,end,.055,.065,c.metal);cylinder(end,add(g,[-s*.075,0,0]),.023,c.steel);
     if(equipment)cylinder(add(pivot,[-.036,0,0]),add(pivot,[.036,0,0]),.049,c.plate)
   }
 }else{
   const y=h.shoulderL[1]+.62,z=h.shoulderL[2]-.02;
   if(equipment){cableTower(0,z-.67,1.82);rail([0,.06,z-.58],[0,y+.06,z-.58]);rail([0,y+.06,z-.58],[0,y+.06,z]);rail([-.30,y+.06,z],[.30,y+.06,z]);for(const s of [-1,1])cylinder([s*.15,y-.045,z],[s*.15,y+.05,z],.052,c.plate)}
   movingParts(p);
 }
}
function pressExtensionMachine(p,h,setup){
 const c=colors;
 const P=(x,y,w=0)=>[w,(500-y)/270,(x-224)/270];
 const rail=(a,b)=>box(a,b,.052,.058,c.metal);
 const pad=(a,b,w=.34,d=.068)=>box(a,b,w,d,c.pad);
 if(setup==='incline-leg-press'){
   // Machine frame and seat remain fixed.
   pad(P(127,218),P(218,364),.40,.08);
   pad(P(209,385),P(277,385),.40,.072);
   const ankle=mix(p.ankleL,p.ankleR,.5),toe=mix(p.toeL,p.toeR,.5),heel=mix(p.heelL,p.heelR,.5),axis=unit(sub(toe,heel)),normal=unit([0,-axis[2],axis[1]]);
   // Sole against footboard, translated with fixed foot orientation.
   const plate=add(ankle,mul(normal,.075));
   pad(add(plate,mul(axis,-.22)),add(plate,mul(axis,.26)),.53,.055);
   if(equipment)for(const s of [-1,1]){
     rail(P(322,465,s*.34),P(590,197,s*.34));rail(P(100,480,s*.34),P(625,480,s*.34));rail(P(550,480,s*.34),P(590,197,s*.34));rail(P(144,480,s*.20),P(173,294,s*.20));
     const mount=add(ankle,[s*.34,-32/270,60/270]);rail(add(plate,[s*.26,0,0]),mount);
     cylinder(add(mount,[s*.02,0,0]),add(mount,[s*.10,0,0]),.14,c.plate);
     cylinder(add(mount,[s*.1,0,0]),add(mount,[s*.15,0,0]),.03,c.steel);
   }
 }else{
   pad(P(146,187),P(205,303),.40,.085);pad(P(204,327),P(350,327),.40,.075);
   const knee=mix(h.kneeL,h.kneeR,.5),ankle=mix(p.ankleL,p.ankleR,.5),u=unit(sub(ankle,knee)),front=unit([0,u[2],-u[1]]),r=add(mix(knee,ankle,.862),mul(front,.074));
   cylinder(add(r,[-.26,0,0]),add(r,[.26,0,0]),.056,c.pad);
   if(equipment)for(const s of [-1,1]){
     const pivot=add(knee,[s*.31,0,0]),roller=add(r,[s*.31,0,0]);rail(pivot,roller);rail(add(pivot,[0,-pivot[1]+.05,0]),pivot);
     cylinder(add(pivot,[-.05,0,0]),add(pivot,[.05,0,0]),.065,c.steel);rail(P(105,495,s*.31),P(565,495,s*.31));rail(P(170,495,s*.19),P(174,205,s*.19));
   }
 }
}

function machine(p){
 const h=homeRig,c=colors,setup=data.setup;if(["incline-leg-press","leg-extension"].includes(setup)){pressExtensionMachine(p,h,setup);return;}
 if(setup==='floor-plank'){box([0,-.025,-1.46],[0,-.025,.57],.70,.04,[79,89,103]);return;}
 if(setup==='one-arm-row'){
  box([-.17,.46,-.80],[-.17,.46,.51],.32,.095,c.pad);
  if(equipment){for(const z of [-.65,.36]){box([-.17,.04,z],[-.17,.41,z],.07,.075,c.metal);box([-.42,.04,z],[.08,.04,z],.075,.075,c.metal)}}
  dumbbells(p);return
 }
 if(setup==='face-pull'){
  const anchor=[0,1.58,.93],gr=mix(p.gripL,p.gripR,.5),join=add(gr,[0,0,.11]);
  if(equipment){cableTower(0,1.04,2.19);box(anchor,[0,1.58,1.04],.065,.065,c.metal)}
  cylinder(anchor,join,.006,c.steel);
  for(const k of ['L','R']){cylinder(join,p['grip'+k],.016,c.plate);ball(p['grip'+k],.029,.029,.029,c.steel)}
  return
 }
 if(['chest-press','pec-fly','overhead-rope'].includes(setup)){pushMachine(p,h,setup);return}if(['seated-curl','lying-curl','kneeling-curl','v-squat','true-v-squat','single-calf','hanging','cable-crunch'].includes(setup)){lowerMachine(p,h,setup);if(data.prop==='dumbbell')dumbbells(p);return}if(setup==='incline-db')dbBench(h);
 if(setup==='iso-row'){
  seat(h);chestPad(h);standingPlatform(h);
  for(const [s,k] of [[-1,'L'],[1,'R']]){
   const grip=p['grip'+k],pivot=[s*.42,.76,.31];if(equipment)box([s*.42,.07,.31],pivot,.075,.075,c.metal);
   box(pivot,grip,.05,.05,c.metal);
   const q=mix(pivot,grip,.48);if(equipment)cylinder(add(q,[s*.18,0,0]),add(q,[s*.22,0,0]),.18,c.plate);cylinder(add(grip,[s*.07,0,0]),add(grip,[-s*.07,0,0]),.022,c.steel)
  }
 }
 if(setup==='tbar-row'){chestPad(h);standingPlatform(h);box([0,.08,-.51],[0,.30,-.51],.08,.08,c.metal)}
 if(setup==='pulldown'){seat(h);const y=(h.kneeL[1]+h.kneeR[1])/2+.10,z=(h.kneeL[2]+h.kneeR[2])/2;box([-.29,y,z],[.29,y,z],.09,.11,c.pad)}
 if(setup==='reverse-pec'){seat(h);chestPad(h)}
 if(equipment&&data.pieces){
  for(const [,x,y,z] of data.pieces)cableTower(x,z,data.bounds[1][1]);
  // Join the visible source cable anchors / pivot points to the schematic machine frame.
  const link=(part,second,tower)=>{if(!p.parts||!data.pieces[tower])return;const off=part*6+(second?3:0),a=p.parts.slice(off,off+3),[,x,,z]=data.pieces[tower];if(a.length!==3)return;box([x,a[1],z],a,.052,.052,c.metal);ball(a,.038,.038,.038,c.metal)};
  if(setup==='cable-side')link(3,false,0);
  if(setup==='cable-cross'){link(2,false,0);link(9,false,1)}
  if(setup==='cable-front')link(data.parts.length===8?1:6,false,0);
  if(setup==='pulldown')link(4,true,0);
  if(setup==='reverse-pec'){link(1,false,0);link(4,false,0)}
 }
 movingParts(p);if(data.prop==='dumbbell')dumbbells(p)
}
function model(p){if(!data.setup){barbellBench(p);modelBody(p);barbell(p);return}machine(p);modelBody(p)}
function size(){const r=canvas.getBoundingClientRect();dpr=Math.min(window.devicePixelRatio||1,1.7);viewW=Math.max(1,r.width);viewH=Math.max(1,r.height);const w=Math.round(viewW*dpr),h=Math.round(viewH*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}}
function render(){if(!ctx||!data)return;size();ctx.setTransform(dpr,0,0,dpr,0,0);camera=unit([Math.sin(angle),.27,Math.cos(angle)]);right=[Math.cos(angle),0,-Math.sin(angle)];up=unit(cross(camera,right));if(data.camera){const fit=equipment?data.camera:bodyFit;center=fit.center;scale=Math.min(viewW/fit.width,viewH/fit.height)}else scale=Math.min(viewW/2.50,viewH/1.82);
 ctx.fillStyle='#1d222a';ctx.fillRect(0,0,viewW,viewH);
 const extent=data.bounds?Math.max(1.25,Math.abs(data.bounds[0][0]),Math.abs(data.bounds[1][0]))+.2:1.25;for(let i=-Math.ceil(extent/.24);i<=Math.ceil(extent/.24);i++){let a=i*.24;line3([a,0,-extent],[a,0,extent],'#2b333d');line3([-extent,0,a],[extent,0,a],'#2b333d')}
 faces=[];model(rigAt());faces.sort((a,b)=>a.depth-b.depth);
 for(const f of faces){const q=f.points.map(point);const col='rgb('+f.color.join(',')+')';ctx.fillStyle=col;ctx.strokeStyle=col;ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(...q[0]);for(let i=1;i<q.length;i++)ctx.lineTo(...q[i]);ctx.closePath();ctx.fill();ctx.stroke()}
 $('time').value=String(Math.floor(frame));$('frame').textContent=(Math.floor(frame)+1)+' / '+data.depth.length;
 canvas.dataset.frame=String(Math.floor(frame));canvas.dataset.form=form;canvas.dataset.angle=angle.toFixed(3)
}
function tick(now){raf=0;if(!playing)return;if(last)frame=(frame+Math.min(100,now-last)*data.fps*speed/1000)%data.depth.length;last=now;render();raf=requestAnimationFrame(tick)}
function pause(){playing=false;last=0;if(raf)cancelAnimationFrame(raf);raf=0;$('play').textContent='▶ Play'}
function start(){if(!data||playing)return;playing=true;last=0;$('play').textContent='Ⅱ Pause';raf=requestAnimationFrame(tick)}
function setAngle(v){angle=((v+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;$('rotate').value=String(Math.round(angle*180/Math.PI));document.querySelectorAll('[data-angle]').forEach(b=>b.setAttribute('aria-pressed',String(Math.abs(Number(b.dataset.angle)-angle)<.035)));render()}
$('play').addEventListener('click',()=>playing?pause():start());
$('speed').addEventListener('change',e=>{speed=Number(e.target.value)});
$('time').addEventListener('input',e=>{pause();frame=Number(e.target.value);render()});
function updateFormNote(){const notes={good:'Controlled example: lower under control, forearms beneath the bar, then press without bouncing.',flare:'Elbow flare example: an exaggerated elbow position. Use a comfortable grip and controlled shoulder position; no universal elbow angle is required.',half:'Shortened range example: partial reps illustrate a different range. For your planned incline press, use the deepest controlled, comfortable range instead of chasing extra load.'};const variant=data?.variants?.[form];$('form-note').textContent=variant?variant[0]+': '+variant[1]:notes[form]}
$('form').addEventListener('change',e=>{if(!data||!data.poses[e.target.value])return;pause();form=e.target.value;frame=0;updateFormNote();render()});
$('equipment').addEventListener('click',()=>{equipment=!equipment;$('equipment').setAttribute('aria-pressed',String(equipment));render()});
$('rotate').addEventListener('input',e=>setAngle(Number(e.target.value)*Math.PI/180));document.querySelectorAll('[data-angle]').forEach(b=>b.addEventListener('click',()=>setAngle(Number(b.dataset.angle))));
// Standalone: native vertical scrolling. Embedded (same origin): a touch
// starting inside an iframe does not reliably chain to its parent dialog.
function embeddedScrollTarget(){
  try{return window.frameElement?.closest('dialog[open]')||null}catch{return null}
}
function pointerY(e,target){return e.clientY+(target?window.frameElement.getBoundingClientRect().top:0)}
canvas.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  const touch=e.pointerType==='touch',target=touch?embeddedScrollTarget():null;
  drag={id:e.pointerId,x:e.clientX,y:pointerY(e,target),angle,axis:touch?null:'x',target,scroll:target?.scrollTop||0};
  if(!touch||target)canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=pointerY(e,drag.target)-drag.y;
  if(!drag.axis){
    if(Math.hypot(dx,dy)<8)return;
    drag.axis=Math.abs(dx)>Math.abs(dy)?'x':'y';
    if(drag.axis==='x'&&!canvas.hasPointerCapture(e.pointerId))canvas.setPointerCapture(e.pointerId)
  }
  if(drag.axis==='x')setAngle(drag.angle+dx*.012);
  else if(drag.target)drag.target.scrollTop=drag.scroll-dy;
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null});
// Fit an embedded viewer to its own controls to avoid a second scrolling
// surface inside the workout dialog. Standalone pages keep their native layout.
function fitEmbeddedFrame(){
  try{
    const frame=window.frameElement;if(!frame?.closest('dialog'))return;
    const panel=document.querySelector('.viewer'),style=getComputedStyle(document.body);
    const height=Math.ceil(panel.getBoundingClientRect().height+parseFloat(style.paddingTop)+parseFloat(style.paddingBottom)+12);
    if(height>0&&Math.abs(frame.getBoundingClientRect().height-height)>1)frame.style.height=height+'px';
  }catch{}
}
new ResizeObserver(fitEmbeddedFrame).observe(document.querySelector('.viewer'));
addEventListener('pagehide',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});new ResizeObserver(()=>render()).observe(canvas);
function fitBody(x){let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const row of x.poses.good)for(let k=0;k<x.joints.length;k++){if(x.joints[k].startsWith('axis')||x.joints[k]==='bar')continue;for(let d=0;d<3;d++){lo[d]=Math.min(lo[d],row[k*3+d]);hi[d]=Math.max(hi[d],row[k*3+d])}}return {center:mix(lo,hi,.5),width:Math.max(1.65,hi[0]-lo[0]+.54,hi[2]-lo[2]+.6),height:Math.max(1.65,hi[1]-lo[1]+.5)}}
function setupExercisePicker(){const picker=$('exercise-picker'),select=$('exercise-select');if(!picker||!select)return;select.value=selected||'';if(!selected||allowed.has(selected))$('exercise-title').textContent=selected?select.selectedOptions[0]?.textContent||'3D form study':'Incline barbell press';picker.hidden=window.self!==window.top;select.addEventListener('change',()=>{const u=new URL(location.href);if(select.value)u.searchParams.set('exercise',select.value);else u.searchParams.delete('exercise');u.searchParams.set('v',VIEWER_VERSION);location.assign(u.href)})}
setupExercisePicker();
async function load(){try{
 if(!ctx)throw Error('Canvas unavailable');if(selected&&!allowed.has(selected))throw Error('Unknown exercise');
 const response=await fetch((selected?'./data/'+selected+'.json':'./poses.json')+'?v='+VIEWER_VERSION,{cache:'default'});if(!response.ok)throw Error('Motion data unavailable');const x=await response.json();if(![1,2].includes(x.version)||!x.poses.good||x.depth.length<2)throw Error('Invalid motion data');
 data=x;homeRig=jointsAt(data.poses.good[0]);bodyFit=fitBody(data);$('time').max=String(data.depth.length-1);$('time').disabled=false;$('play').disabled=false;
 if(x.title){$('exercise-title').textContent=x.title;document.title=x.title+' · 3D form study';canvas.setAttribute('aria-label','Rotatable schematic 3D model: '+x.title);const options=Object.entries(x.variants).map(([value,pair])=>{const opt=document.createElement('option');opt.value=value;opt.textContent=pair[0];return opt});$('form').replaceChildren(...options);$('form').value='good';updateFormNote();$('equipment').textContent='Machine frame';$('equipment').hidden=['incline-db','dumbbell-standing','floor-plank'].includes(x.setup)}
 $('status').textContent='Ready · press Play or scrub a frame.';if(x.camera){const initial=Math.atan2(x.camera.from[0],x.camera.from[2]);document.querySelectorAll('[data-angle]').forEach(b=>{if(b.textContent==='3/4')b.dataset.angle=String(initial)});setAngle(initial)}else render();canvas.dataset.ready='true'
 }catch(e){$('status').textContent='3D guide could not load. Return to the comic animation or try again online.';$('status').dataset.error='true';console.error(e)}}load();
