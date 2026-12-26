/* Lightweight CPU-projected 3D schematic, driven by MIT-derived TalktoFit joint trajectories. */
'use strict';
const $=id=>document.getElementById(id),canvas=$('stage'),ctx=canvas.getContext('2d',{alpha:false});
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,t)=>a.map(x=>x*t),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1)),mix=(a,b,t)=>add(a,mul(sub(b,a),t)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const colors={skin:[191,200,205],top:[221,238,55],shorts:[46,51,61],shoe:[218,223,219],sole:[65,72,80],pad:[70,79,89],metal:[116,130,144],steel:[174,185,196],plate:[54,65,75],joint:[171,183,190]};
let data=null,angle=.8,frame=0,playing=false,form='good',speed=1,equipment=true,last=0,raf=0,drag=null,faces=[],viewW=0,viewH=0,dpr=1;
const light=unit([-.6,1,.65]),center=[0,.72,.055];let camera,right,up,scale;
function face(points,color){if(points.length<3)return;let normal=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));const shade=.6+.39*Math.max(0,dot(normal,light))+.09*Math.max(0,dot(normal,camera));let depth=points.reduce((s,p)=>s+dot(sub(p,center),camera),0)/points.length;faces.push({points,color:color.map(x=>Math.round(clamp(x*shade,0,255))),depth});}
function basis(a,b){const axis=unit(sub(b,a));let e=unit(sub([1,0,0],mul(axis,dot([1,0,0],axis))));if(Math.hypot(...e)<.1)e=unit(sub([0,1,0],mul(axis,dot([0,1,0],axis))));return [axis,e,cross(axis,e)]}
function tube(a,b,profile,color,n=12){const [axis,e,f]=basis(a,b);const rings=profile.map(([t,rx,ry])=>{const mid=mix(a,b,t);return Array.from({length:n},(_,i)=>{const w=i*2*Math.PI/n;return add(mid,add(mul(e,rx*Math.cos(w)),mul(f,ry*Math.sin(w))))})});for(let k=0;k<rings.length-1;k++)for(let i=0;i<n;i++)face([rings[k][i],rings[k][(i+1)%n],rings[k+1][(i+1)%n],rings[k+1][i]],color);face([...rings[0]].reverse(),color);face(rings.at(-1),color)}
function limb(a,b,rx,ry,color){tube(a,b,[[0,rx*.63,ry*.63],[.18,rx,ry],[.48,rx*.96,ry*.98],[.84,rx*.64,ry*.64],[1,rx*.45,ry*.45]],color)}
function ball(p,rx,ry,rz,color){tube(add(p,[0,-ry,0]),add(p,[0,ry,0]),[[0,.001,.001],[.12,rx*.65,rz*.65],[.32,rx*.94,rz*.94],[.5,rx,rz],[.68,rx*.94,rz*.94],[.88,rx*.65,rz*.65],[1,.001,.001]],color)}
function cylinder(a,b,r,color){tube(a,b,[[0,r,r],[1,r,r]],color,18)}
function box(a,b,w,h,color){const [axis,e,f]=basis(a,b);const points=[];for(const p of [a,b])for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]])points.push(add(p,add(mul(e,w/2*i),mul(f,h/2*j))));face([points[3],points[2],points[1],points[0]],color);face([points[4],points[5],points[6],points[7]],color);for(let i=0;i<4;i++)face([points[i],points[(i+1)%4],points[(i+1)%4+4],points[i+4]],color)}
function point(p){const d=sub(p,center);return [viewW/2+dot(d,right)*scale,viewH*.49-dot(d,up)*scale]}
function line3(a,b,color,w=1){const p=point(a),q=point(b);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.stroke()}
function rigAt(){const paths=data.poses[form];const f=clamp(frame,0,data.depth.length-1),i=Math.floor(f),j=Math.min(i+1,data.depth.length-1);const depth=data.depth[i]+(data.depth[j]-data.depth[i])*(f-i),p=depth*(paths.length-1),lo=Math.floor(p),hi=Math.min(lo+1,paths.length-1),t=p-lo;const a=paths[lo],b=paths[hi];return Object.fromEntries(data.joints.map((name,k)=>[name,[0,1,2].map(d=>a[k*3+d]+(b[k*3+d]-a[k*3+d])*t)]))}
function model(p){
 const c=colors;
 // Simple equipment geometry only; no third-party machine mesh.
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
 // Bar trajectory from clip; weights follow the same rigid bar.
 const b=p.bar;const ends=[add(b,[-1.08,0,0]),add(b,[1.08,0,0])];cylinder(...ends,.015,c.steel);
 if(equipment)for(const s of [-1,1]){for(const x of [.78,.84])cylinder(add(b,[s*x-.025,0,0]),add(b,[s*x+.025,0,0]),.195,c.plate);cylinder(add(b,[s*.90-.02,0,0]),add(b,[s*.90+.02,0,0]),.044,c.metal)}
}
function size(){const r=canvas.getBoundingClientRect();dpr=Math.min(window.devicePixelRatio||1,1.7);viewW=Math.max(1,r.width);viewH=Math.max(1,r.height);const w=Math.round(viewW*dpr),h=Math.round(viewH*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}}
function render(){if(!ctx||!data)return;size();ctx.setTransform(dpr,0,0,dpr,0,0);camera=unit([Math.sin(angle),.27,Math.cos(angle)]);right=[Math.cos(angle),0,-Math.sin(angle)];up=unit(cross(camera,right));scale=Math.min(viewW/2.50,viewH/1.82);
 ctx.fillStyle='#1d222a';ctx.fillRect(0,0,viewW,viewH);
 for(let i=-5;i<=5;i++){let a=i*.24;line3([a,0,-1.25],[a,0,1.25],'#2b333d');line3([-1.25,0,a],[1.25,0,a],'#2b333d')}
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
$('form').addEventListener('change',e=>{pause();form=e.target.value;frame=0;const notes={good:'Controlled example: lower under control, forearms beneath the bar, then press without bouncing.',flare:'Elbow flare example: an exaggerated elbow position. Use a comfortable grip and controlled shoulder position; no universal elbow angle is required.',half:'Shortened range example: partial reps illustrate a different range. For your planned incline press, use the deepest controlled, comfortable range instead of chasing extra load.'};$('form-note').textContent=notes[form];render()});
$('equipment').addEventListener('click',()=>{equipment=!equipment;$('equipment').setAttribute('aria-pressed',String(equipment));render()});
$('rotate').addEventListener('input',e=>setAngle(Number(e.target.value)*Math.PI/180));document.querySelectorAll('[data-angle]').forEach(b=>b.addEventListener('click',()=>setAngle(Number(b.dataset.angle))));
canvas.addEventListener('pointerdown',e=>{drag={id:e.pointerId,x:e.clientX,angle};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)setAngle(drag.angle+(e.clientX-drag.x)*.012)});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>drag=null);
addEventListener('pagehide',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});new ResizeObserver(()=>render()).observe(canvas);
async function load(){try{if(!ctx)throw Error('Canvas unavailable');const response=await fetch('./poses.json',{cache:'force-cache'});if(!response.ok)throw Error('Motion data unavailable');const x=await response.json();if(x.version!==1||!x.poses.good||x.depth.length<2)throw Error('Invalid motion data');data=x;$('time').max=String(data.depth.length-1);$('time').disabled=false;$('play').disabled=false;$('status').textContent='Ready · press Play or scrub a frame.';render();canvas.dataset.ready='true'}catch(e){$('status').textContent='3D guide could not load. Return to the comic animation or try again online.';$('status').dataset.error='true';console.error(e)}}load();
