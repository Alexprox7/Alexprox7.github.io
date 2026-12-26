// Draws the games of game.js and shows.js on a canvas, on the same cardboard stage, and plays them with the pad the page reads.
/** [label] gives the letter of a button as the page shows it: A, or a cross on PlayStation. */
function Stage(c,label){
const X=c.getContext('2d'),K='#111',TAU=Math.PI*2;
const lim=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,p)=>a+(b-a)*p;
const P={mint:'#7be0a4',coral:'#ff7a5c',sky:'#5fc9f3',pink:'#ff9ed2',sun:'#ffe45c',navy:'#1d2b4f'},KEYC={A:P.mint,B:P.coral,X:P.sky,Y:P.pink};
const G=new Game(),SHOWS={road:G,band:new Band(),flock:new Flock()};let cur=G;
const CALM=matchMedia('(prefers-reduced-motion:reduce)');let T=0,W={};

/* Drawing: flat colour, one black line */
const at=(x,y,f,r=0,sx=1,sy=sx)=>{X.save();X.translate(x,y);if(r)X.rotate(r);if(sx!==1||sy!==1)X.scale(sx,sy);f();X.restore()};
const ink=(f,w=3,s=K)=>{if(f){X.fillStyle=f;X.fill()}if(w){X.lineWidth=w;X.strokeStyle=s;X.stroke()}};
const box=(x,y,w,h,f,r=0,lw=3)=>{X.beginPath();r?X.roundRect(x,y,w,h,r):X.rect(x,y,w,h);ink(f,lw)};
const dot=(x,y,r,f,lw=3,ry=r)=>{X.beginPath();X.ellipse(x,y,r,ry,0,0,TAU);ink(f,lw)};
const path=(d,f,w=3,s=K)=>{const p=new Path2D(d);if(f){X.fillStyle=f;X.fill(p)}if(w){X.lineWidth=w;X.strokeStyle=s;X.stroke(p)}};
const text=(t,x,y,s,f=K,al='center')=>{X.font=`900 ${s}px Archivo,sans-serif`;X.textAlign=al;X.textBaseline='middle';X.fillStyle=f;X.fillText(t,x,y+s*.05)};

/* Nub drives: he stays in his socket and the car does the rest */
function nub(x,y,s,lean,down,mood){at(x,y,()=>{X.translate(-60,-114);X.lineCap='round';dot(60,106,34,P.navy,0,11);dot(60,103,25,'#0f1830',0,7);
 X.translate(60,100);X.rotate(lean*Math.PI/180);X.translate(-60,-100+down*32);X.scale(1,1-down*.12);
 path('M51 60h18v36q0 7-9 7t-9-7z',P.navy,0);path('M20 55c0-23 17-35 40-35s40 12 40 35c0 11-8 16-15 17H35c-7-1-15-6-15-17z','#ff7a3d',0);path('M20 55c0 11 8 16 15 17h50c7-1 15-6 15-17 0 6-8 9-15 9H35c-7 0-15-3-15-9z','#d9622b',0);dot(60,31,23,'#ffa379',0,6.5);
 const L=d=>path(d,0,4,P.navy);if(mood==='happy'){L('M39 54q7-9 13 0M68 54q7-9 13 0');path('M52 61h16q-1 9-8 9t-8-9z',P.navy,0)}else if(mood==='sorry')L('m41 47 10 10M51 47 41 57M69 47l10 10M79 47 69 57M53 66q7-5 14 0');
 else{dot(46,52,5.5,P.navy,0);dot(74,52,5.5,P.navy,0);mood==='wow'?dot(60,65,7,P.navy,0,7.5):L('M53 63q7 6 14 0')}},0,s)}

/* What the actors share: a pose read from the player */
const A={sq:1,ph:0,rot:0,hx:0};
function pose(dt){const p=G.p;A.ph+=p.vx*dt/22;const g=p.ground;
 let sq=1,rot=0;if(p.slam)sq=1.16;else if(p.dash){sq=.86;rot=.5}else if(!g&&!p.wire)sq=1+lim(Math.abs(p.vy)/4200,0,.14);if(p.wire)rot=lim(p.vx/1400,-.3,.3)*p.face;if(p.stun)rot=-.4;
 if(g&&A.air)A.sq=.74;A.air=!g;A.sq+=(sq-A.sq)*Math.min(1,dt*13);A.rot+=(rot-A.rot)*Math.min(1,dt*20)}
const canopy=()=>{path('M-40-104q4-34 40-34t40 34q-10-8-20 0-10-8-20 0-10-8-20 0-10-8-20 0z','#fff');path('M-20-104q2-24 20-34 18 10 20 34M0-104v52',0,3)};
const ball=(x,y,r,big)=>{dot(x,y,r,big?P.pink:'#fff');X.lineCap='round';if(big)path(`M${x-8} ${y-4}q8 6 16 0M${x-6} ${y+6}q6-5 12 0`,0,2.5);else path(`M${x-3} ${y-2}l5 3`,0,2)};

function car(p){const s=A.ph,air=!p.ground&&!p.wire,w=x=>at(x,-10+(air?6:0),()=>{dot(0,0,11,'#fff',4);path('M-6 0H6M0-6V6',0,3)},s*1.5);X.lineCap='round';
 if(p.wire){path(`M-26-30V${-p.h-4}`,0,5);path(`M-26 ${-p.h-4}q0-9 8-9t8 9`,0,5)}
 if(air){path('M-22-20l-5 4 10 4-5 4M24-20l-5 4 10 4-5 4',0,3)}
 if(p.cool>.06){const[a,b]=p.aim;at(20,-30,()=>box(0,-6,26,12,'#fff',3),Math.atan2(b,a*p.face))}
 nub(0,-27,.56,p.dash?34:p.slam?0:lim(p.vx*p.face/270,-1,1)*22+(p.wire?Math.sin(T*8)*8:0),p.low?1.15:p.slam?.9:0,p.stun?'sorry':p.dash||p.glide||G.state==='end'?'happy':p.slam?'wow':'ok');
 box(-41,-36,82,25,P.pink,11);path('M-29-29h5v4h4v5h-4v4h-5v-4h-4v-5h4z',K,0);dot(20,-22,3.5,K,0);dot(29,-27,3.5,K,0);w(-23);w(23)}

function hero(){const p=G.p;if(p.gone)return;if(p.safe&&!p.stun&&p.safe<1.35&&T*14%2<1&&G.time>1)return;
 const draw=()=>{if(p.glide)canopy();car(p)};
 if(p.dash)for(const k of[2,1]){X.globalAlpha=.16*(3-k);at(p.x-p.face*k*26,p.y,()=>car(p),0,p.face,1)}X.globalAlpha=1;
 at(p.x,p.y,()=>{const px=p.wire?-18:0,py=p.wire?-p.h-8:-p.h/2;X.translate(px,py);X.rotate(A.rot);X.translate(-px,-py);draw()},0,p.face*(2-A.sq),A.sq)}

/* The stage */
let N=0; // night 0..1
const lerpC=(a,b,t)=>{const h=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),x=h(a),y=h(b);return`rgb(${x.map((v,i)=>Math.round(mix(v,y[i],t))).join()})`};
const lit=()=>lerpC('#ffd2c4','#8fa0d8',N);
const face=(x,y)=>{X.lineCap='round';path(`M${x-22} ${y-3}q7 7 14 0M${x+8} ${y-3}q7 7 14 0M${x-9} ${y+15}q9 7 18 0`,0,4)};
/** A painted hint: keys on one board go down together; an arrow means first one, then the other. It plays by itself, over and over. */
const HOLD=new Set(['LT','RT']);let AIM=[.5,-.86],LIVE=rest();
const cross=(x,y,on)=>{box(x-17,y-46,34,96,K,6,0);path(`M${x-15} ${y-19}v-28h30v28h28v30h-28v28h-30v-28h-28v-30z`,K,0);path(`M${x-15} ${y-15}v-29h30v29h29v30h-29v29h-30v-29h-29v-30z`,'#fff');
 [['UP',0,-29,0],['RIGHT',29,0,1],['DOWN',0,29,2],['LEFT',-29,0,3]].forEach(([k,a,b,q])=>{if(on===k){X.fillStyle=P.sun;X.fillRect(x+a-13,y+b-13,26,26)}at(x,y,()=>path('M-6-27l6-8 6 8z',K,0),q*Math.PI/2)})};
const ARM={UP:0,RIGHT:1,DOWN:2,LEFT:3};
function cap(k,x,y,down){const round=/^[ABXY]$|3|S|START/.test(k),w=/^[ABXY]$/.test(k)?42:46,mine=/S$/.test(k)&&k!=='START'?Math.hypot(LIVE[k[0].toLowerCase()+'x'],LIVE[k[0].toLowerCase()+'y'])>.5:LIVE[k]>.5,d=down||mine?4:0;
 box(x-w/2+4,y-17,w,42,K,round?21:10,0);X.save();X.translate(d,d);box(x-w/2,y-21,w,42,mine?K:down&&!/S$/.test(k)?P.sun:KEYC[k]||'#fff',round?21:10);const ink2=mine?'#fff':K;
 if(k==='START')path(`M${x-8} ${y-7}h16M${x-8} ${y}h16M${x-8} ${y+7}h16`,0,3.5,ink2);
 else if(/S$/.test(k)){const q=down||mine?9:0,m=mine?[LIVE[k[0].toLowerCase()+'x'],LIVE[k[0].toLowerCase()+'y']]:AIM;dot(x,y,13,mine?'#444':'#ddd',2);dot(x+m[0]*q,y+m[1]*q,13,q?P.sun:'#fff');text(k[0],x+m[0]*q,y+m[1]*q,14)}
 else if(ARM[k]!==undefined){X.fillStyle=ink2;X.fillRect(x-5,y-15,10,30);X.fillRect(x-15,y-5,30,10);at(x,y,()=>{X.fillStyle=mine?P.sun:P.coral;X.fillRect(-5,-15,10,11)},ARM[k]*Math.PI/2)}
 else if(k==='BACK'){box(x-10,y-10,13,13,0,0,2.5);X.strokeStyle=ink2;X.stroke();box(x-3,y-3,13,13,0,0,2.5);X.strokeStyle=ink2;X.stroke()}else text(label(k),x,y,21,ink2);X.restore()}
/** The right stick going round, and an arrow that says so. */
function turnSign(x,y){const a=T*4,was=AIM;AIM=[Math.cos(a),Math.sin(a)];box(x-44+4,y-44+4,88,88,K,44,0);box(x-44,y-44,88,88,'#fff',44);at(x,y,()=>{X.lineCap='butt';X.beginPath();X.arc(0,0,33,-2.6,1.9);X.lineWidth=5;X.strokeStyle=K;X.stroke();at(33*Math.cos(1.95),33*Math.sin(1.95),()=>path('M-9 0h18L0 13z',K,0),1.95)},a);cap('RS',x,y,1);AIM=was}
const STEP=.55;
function key(t,x,y,under){if(t==='PAD'){const u=T%3;cross(x,y,['LEFT','UP','RIGHT','DOWN'][Math.floor(u/.6)]);return}
 if(t==='TURN'){turnSign(x,y);return}
 const both=t.includes('+'),ks=t.split(/[+>]/),cyc=both?1.5:ks.length*STEP+.75,u=T%cyc,gap=both?28:38,tot=ks.length*46+(ks.length-1)*gap;let q=x-tot/2+23;
 if(both){box(q-31+4,y-30+4,tot+16,60,K,16,0);box(q-31,y-30,tot+16,60,'#fff',16)}
 ks.forEach((k,i)=>{const t0=both?.25:.2+i*STEP,on=u>t0&&(u<t0+(both?.95:.34)||HOLD.has(k)&&!both&&u<cyc-.1);
  if(i){const m=q-23-gap/2;if(both)text('+',m,y,22);else path(`M${m-9} ${y-11}l18 11-18 11z`,N>.5?'#fff':K,0)}
  cap(k,q,y,on);
  if(k==='R3')ball(q,y+46,on||u>t0?15:7,on||u>t0);
  if(under)at(q,y+44,()=>{path('M0-20V-12',0,2.5);dot(0,3,14,under==='sun'?P.sun:'#fff');path('M-6 2q2 3 4 0M2 2q2 3 4 0',0,2)});
  q+=46+gap})}
const SOLID={
 floor(s){},
 block(s){box(s.x,s.y,s.w,s.h,P.mint);path(`M${s.x} ${s.y}l${s.w} ${s.h}M${s.x+s.w} ${s.y}l${-s.w} ${s.h}`)},
 crate(s){box(s.x,s.y,s.w,s.h,P.pink);path(`M${s.x+10} ${s.y+10}h${s.w-20}v${s.h-20}h${20-s.w}z`)},
 wall(s){box(s.x,s.y,s.w,s.h,'#fff');X.beginPath();for(let y=s.y+30,i=0;y<s.y+s.h;y+=30,i++){X.moveTo(s.x,y);X.lineTo(s.x+s.w,y);X.moveTo(s.x+s.w*(i%2?.35:.65),y);X.lineTo(s.x+s.w*(i%2?.35:.65),y-30)}ink(0)},
 slab(s){path(`M${s.x+24} 0V${s.y}M${s.x+s.w-24} 0V${s.y}`);box(s.x,s.y,s.w,s.h,P.sky);X.beginPath();for(let i=0;i<4;i++){X.moveTo(s.x+i*48,s.y+s.h);X.lineTo(s.x+i*48+24,s.y+s.h-22);X.lineTo(s.x+i*48+48>s.x+s.w?s.x+s.w:s.x+i*48+48,s.y+s.h)}ink('#fff')},
 paper(s){box(s.x,s.y,s.w,s.h,'#fff')},
 gate(s){box(s.x,s.y,s.w,s.h,P.pink);X.beginPath();for(let y=s.y+s.h-36;y>s.y;y-=36){X.moveTo(s.x,y);X.lineTo(s.x+s.w,y)}ink(0)},
 spring(s){const k=s.t0!==undefined?Math.max(0,1-(G.time-s.t0)*5):0,h=s.h*(1+Math.sin(k*9)*k*.9);path(`M${s.x+12} ${GY}l14 ${-h*.4} -14 ${-h*.3}M${s.x+s.w-12} ${GY}l-14 ${-h*.4} 14 ${-h*.3}M${s.x+37} ${GY}v${-h*.7}`,0,4);box(s.x,GY-h,s.w,9,P.sun,4)},
 door(s){const x=s.x+s.w/2,w=s.x-78;path(`M${x} 0V60`,0,5);path(`M${w} 262V${GY}`,0,9);path(`M${w} 236V76H${s.x}`,0,3);
  X.save();X.beginPath();X.rect(s.x-4,88,s.w+8,GY);X.clip();const b=s.y+s.h;box(s.x,60,s.w,b-60,P.mint);X.beginPath();for(let y=b-26;y>80;y-=26){X.moveTo(s.x,y);X.lineTo(s.x+s.w,y)}ink(0);box(s.x-3,b-12,s.w+6,12,P.sun);X.restore();
  box(s.x-14,56,s.w+28,36,'#fff',8);
  at(w,250,()=>{dot(0,0,34,s.open?P.mint:P.sun);dot(0,0,24,'#fff');path('M0-24V24M-24 0H24',0,4);path('M0 0H42',0,8);dot(42,0,9,P.coral);dot(0,0,6,K,0)},s.turn)},
 lift(){}, // drawn over the floor it rests in
 sun(s){thin(s,P.sun,1-N)},moon(s){thin(s,'#fff',N)}};
const thin=(s,f,on)=>{if(on>.5||G.p.under===s){path(`M${s.x+14} 0V${s.y}M${s.x+s.w-14} 0V${s.y}`);box(s.x,s.y,s.w,s.h,f,8)}else{X.setLineDash([8,8]);X.beginPath();X.roundRect(s.x,s.y,s.w,s.h,8);ink(0,3,N>.5?'#8fa0d8':K);X.setLineDash([])}};
const GAPS=G.solids.filter(s=>s.t==='floor').map((s,i,a)=>a[i+1]?[s.x+s.w,a[i+1].x]:null).filter(Boolean);
/** The lift hangs from a trolley that runs on a rail; the trolley starts late, so the ropes lean. */
let trolley=null;
function lift(s,dt,plate){if(plate){box(s.x,s.y,s.w,s.h,P.sky,5);dot(s.x+10,s.y+3,4,'#fff',2.5);dot(s.x+s.w-10,s.y+3,4,'#fff',2.5);return}
 const m=s.x+s.w/2,[a,b]=s.box;trolley=trolley===null||Math.abs(trolley-m)>200?m:trolley+(m-trolley)*Math.min(1,dt*9);const c=trolley,y=56;
 path(`M${a-6} 0V42M${b+6} 0V42M${(a+b)/2} 0V42`,0,4);path(`M${a-6} 42H${b+6}`,0,7);
 path(`M${c-20} ${y}L${s.x+10} ${s.y+3}M${c+20} ${y}L${s.x+s.w-10} ${s.y+3}`,0,3);
 for(const d of[-15,15])at(c+d,42,()=>{dot(0,0,7,'#fff');path('M-4 0H4',0,2)},c/7);
 box(c-27,y-7,54,16,P.sky,5);at(c,y+1,()=>{dot(0,0,9,P.sun);path('M0-6V6M-6 0H6',0,2.5)},s.y/14)}
/** A pair of scissors out for a walk: the rings are its eyes, the points its feet. */
function snip(f){const dead=f.dead,a=dead?.5:.3+.24*Math.sin(T*9+f.a),y=-23*Math.cos(a);
 for(const d of[-1,1])at(dead*d*70,y+(dead?-150*dead+560*dead*dead:0),()=>{path('M-4-4L-3 6 1 25 5 5 4-6z','#fff');path('M0-5v-7',0,7);dot(0,-20,10,P.pink,3.5);dot(0,-20,5.5,'#fff',2.5);if(dead)path('M-3-23l6 6m0-6l-6 6',0,2.5);else dot(1.8,-19.5,2.6,K,0)},d*a+dead*d*9);
 if(!dead){dot(0,y,3.5,P.sun,2.5);path(`M${-Math.sin(a)*20-9} ${y-33}l12 6M${Math.sin(a)*20+9} ${y-33}l-12 6`,0,4)}}
/** The cloud. It puffs up before it strikes, folds when it is hit, and darkens as it gets worse. */
function cloud(b){const m=b.hp<7,k=b.hurt/.18,up=!b.won&&b.next<.4?1-b.next/.4:0,big='M-84 34q-34-4-32-32 2-26 30-28 4-34 40-34 22 0 32 16 14-18 36-14 28 4 28 32 32 2 32 32 0 26-32 28z';
 path('M-62-300V-20M62-300V-20');X.save();X.scale(1+.1*k+.05*up,1-.13*k+.07*up);X.lineCap='round';
 path(big,k>.05?'#fff':m?'#aeb9e6':'#fff',0);X.save();X.clip(new Path2D(big));path('M-130 8q18 16 36 4 18 16 38 4 18 16 38 4 18 16 38 4 18 16 38 4 18 16 40 0v60h-228z',m?'#7d8cc9':'#c9e6f7',0);X.restore();path(big,0,4);
 dot(-46,14,9,P.pink,0,6);dot(46,14,9,P.pink,0,6);
 if(b.won)path('M-34-12l14 14m0-14l-14 14M20-12l14 14m0-14l-14 14M-14 22q14-10 28 0',0,5);
 else if(k>.05)path('M-34-10l12 7-12 7M34-10l-12 7 12 7M-12 20q6-7 12 0t12 0',0,5);
 else{const q=lim((G.p.x-b.x)/90,-1,1)*4;path(m?'M-44-26l28 14M44-26l-28 14':'M-42-22l26 8M42-22l-26 8',0,6);dot(-24,0,9,'#fff',3,11);dot(24,0,9,'#fff',3,11);dot(-24+q,4,4.5,K,0,6);dot(24+q,4,4.5,K,0,6);up?dot(0,23,6+up*4,K,0,6+up*5):path('M-13 23q13-9 26 0',0,5)}
 X.restore()}
const bolt=()=>{path('M5-28L-15 5H-3L-8 28 15-7H3L13-28z',P.sun)};
/** Where the ball will go, while you aim. */
function sight(p){const[a,b]=p.aim;if(!b||p.gone)return;const v=p.big?480:660,g=p.big?900:180;let x=p.x+a*26,y=p.y-p.h*.55+b*26;for(let i=1;i<9;i++){const t=i*.055;dot(x+a*v*t,y+(b*v-(p.big?120:0))*t+g*t*t/2,3.6-i*.25,'#fff',1.5)}}
/** What Nub thinks of while he fights: the stick in it leans towards the cloud. */
let talk=0,said='';
function thought(p,dt){const t=advice(G.boss);if(t)said=t;talk+=((t&&!p.gone?1:0)-talk)*Math.min(1,dt*8);if(talk<.05||!G.boss)return;const b=G.boss,x=lim(p.x,G.cam+110,G.cam+VW-110),y=p.y-p.h-78,was=AIM;{const q=Math.abs(b.x-p.x)<60?0:Math.sign(b.x-p.x);AIM=q?[q*.7,-.7]:[0,-1]}
 at(x,y,()=>{dot(-8+(p.x-x),64,5,'#fff');dot(-2,48,8,'#fff');const h=said==='R3>X'?72:60;box(-80+4,-42+4,160,h+18,K,24,0);box(-80,-42,160,h+18,'#fff',24);at(0,-4,()=>key(said,0,0),0,.86)},0,talk);AIM=was}
/** How much of the cloud is left; it marks the cloud too, until you have hit it. */
function gauge(b){if(!b||b.won>1.2)return;const n=14,w=17,x0=290;at(x0-26,393,()=>path('M-15 8q-7-1-6-8 1-5 6-5 1-7 8-7 5 0 7 4 3-3 7-2 5 1 5 6 6 1 6 7 0 5-6 5z','#fff'));box(x0,384,n*w+6,18,'#444',5,0);for(let i=0;i<Math.max(0,b.hp);i++)box(x0+4+i*w,387.5,w-3,11,b.hurt?'#fff':b.hp<7?P.coral:P.mint,2,0)}
function mark(b){if(!b||b.won||b.hit>2&&b.idle<5||b.t<.8)return;const q=6+Math.sin(T*7)*5;for(const[a,c]of[[-1,-1],[1,-1],[1,1],[-1,1]])at(b.x+a*(118+q),b.y-10+c*(58+q),()=>path('M0 22V0H22',0,9),0,-a,-c),at(b.x+a*(118+q),b.y-10+c*(58+q),()=>path('M0 22V0H22',0,4,P.sun),0,-a,-c)}
/** The first row, in the dark: it stays put and jumps when something goes well. */
const HEADS=[[30,27],[112,33],[196,25],[290,31],[384,28],[470,34],[566,26],[648,31],[738,29]];
const crowd=()=>HEADS.forEach(([x,r],i)=>{const y=VH+4-Math.abs(Math.sin(T*9+i*1.7))*lim(mood*22,0,14),f=lerpC('#6b2a22','#141c3c',N);X.beginPath();X.arc(x,y,r,Math.PI,0);X.rect(x-r-9,y+r*.5,r*2+18,40);X.fillStyle=f;X.fill();if(i%3===0){X.beginPath();X.arc(x-r*.6,y-r*.75,r*.36,0,TAU);X.arc(x+r*.6,y-r*.75,r*.36,0,TAU);X.fill()}else if(i%3===1)path(`M${x-r*.9} ${y-r*.5}h${r*1.8}M${x-r*.5} ${y-r*.7}v${-r*.5}h${r}v${r*.5}`,f,7,f)});
const HZ=GY-34,FT=GY-12; // horizon, and where the trees stand
function scene(dt){const p=G.p,cam=G.cam,sh=CALM.matches?0:G.shake*G.shake*7;N+=((G.night?1:0)-N)*Math.min(1,dt*9);
 X.fillStyle=lerpC('#ff7a5c','#2b3a70',N);X.fillRect(0,0,VW,VH);X.save();X.translate(Math.sin(T*70)*sh,Math.cos(T*83)*sh);
 // one of the two is always up there
  if(N>.02){X.globalAlpha=N;for(let i=0;i<11;i++){const x=150+i*62+(i*37%29),y=60+i*53%110;path(`M${x} 0V${y-7}`,0,1.5,'#8fa0d8');at(x,y,()=>path('M0-9l2.500 6.500 6.500 2.500-6.500 2.500-2.500 6.500-2.500-6.500-6.500-2.500 6.500-2.500z','#fff',0),0,1+.2*Math.sin(T*3+i))}X.globalAlpha=1}
 const sun=(y,f)=>{path(`M592 0V${y-40}`);dot(592,y,40,f);face(592,y)};sun(100+N*-190,P.sun);sun(100-(1-N)*190,'#fff');
  for(let i=0;i<7;i++){const x=i*330-cam*.16+70,y=84+i*47%60;if(x>-120&&x<VW+120){const f=lerpC('#ffc7b8','#5a6cb4',N);path(`M${x-22} 0V${y}M${x+22} 0V${y}`,0,1.5,f);path(`M${x-46} ${y+16}q-14-2-12-14 2-10 14-10 2-14 18-14 10 0 14 8 8-8 18-5 12 2 12 13 14 0 14 12 0 10-14 10z`,f,0)}}
  for(let i=0;i<13;i++){const x=i*340-cam*.3-60,h=120+(i*37%60);if(x>-300&&x<VW)path(`M${x} ${HZ+4}q115-${h*1.5} 270 0z`,lerpC('#ff9d84','#3d4f92',N))}
  // the land behind: it goes on under the gaps, down to the water
  X.fillStyle=lerpC('#ffab94','#475aa3',N);X.fillRect(-20,HZ,VW+40,VH-HZ+20);path(`M-20 ${HZ}H${VW+20}`)
  for(let i=0;i<20;i++){const x=i*310-cam*.6+120+(i*67%90);if(x>-110&&x<VW+110){const b=lerpC('#ffb7a3','#5467ad',N),d=lerpC('#ff9d84','#3d4f92',N);
   if(i%4===2){path(`M${x+18} ${FT-80}v-48h14v48z`,b);path(`M${x-46} ${FT}v-74l46-38 46 38v74z`,b);path(`M${x-12} ${FT}v-34q12-14 24 0v34z`,d);for(const q of[-32,18])box(x+q,FT-70,15,18,N>.5?P.sun:d,0,2.5)}
   else{const h=.86+i*29%30/100;at(x,FT,()=>{path('M-26 0h52M-20 0L-3-22M20 0L3-22',0,3);path('M-5 0v-50h10v50z',b);path('M0-118l28 42h-12l18 32h-68l18-32h-12z',b);path('M0-104l13 24h-8l12 26',0,2.5,d)},0,h)}}}
 X.translate(-cam,0);const see=(x,w=0)=>x+w>cam-140&&x<cam+VW+140;
 for(const[x,y,t,f]of G.signs)if(see(x,80))key(t,x,y,f);
  mark(G.boss);
 for(const w of G.wires){path(`M${w.x} 0V${w.y}M${w.x2} 0V${w.y2}`);path(`M${w.x} ${w.y}Q${(w.x+w.x2)/2} ${(w.y+w.y2)/2+28} ${w.x2} ${w.y2}`,0,5)}
 for(const f of G.fans){X.setLineDash([14,22]);X.lineDashOffset=T*190;path(`M${f.x+28} ${GY+30}V130M${f.x+60} ${GY+30}V100M${f.x+92} ${GY+30}V130`,0,4,'#fff');X.setLineDash([])}
 for(const s of G.solids)if(!s.gone&&see(s.x,s.w))SOLID[s.t](s);
 for(const s of G.solids)if(s.t==='paper'&&s.gone){path(`M${s.x}-10h16v${GY-130}l-18 16 13 20-11 12z`,'#fff');path(`M${s.x} ${GY}h16v-20l-11-10 5-14-10-6z`,'#fff')}
 for(const t of G.targets){path(`M${t.x} 0V${t.y-t.r}`);dot(t.x,t.y,t.r,t.hit?P.mint:'#fff');dot(t.x,t.y,t.r*.62,t.hit?P.mint:P.coral);dot(t.x,t.y,t.r*.25,'#fff')}
 for(const o of G.coins)if(see(o.x)&&(!o.got||o.got<.3)){const s=o.got?1-o.got*3:1;at(o.x,o.y-(o.got||0)*80,()=>{dot(0,0,13,P.sun);path('M-4-6v12M4-6v12',0,3)},0,s*Math.cos(T*3+o.x)*.35+s*.65,s)}
 // the end of the stage
 path(`M${LEN-160} ${GY}V170`,0,5);path(`M${LEN-158} 172h78l-20 22 20 22h-78z`,P.mint);
 for(const f of G.foes)if(see(f.x)&&f.dead<.8)at(f.x,f.y,()=>snip(f),0,1.22);
  const b=G.boss;if(b&&(!b.won||b.won<1.6))at(b.x,b.y,()=>cloud(b),b.won?Math.sin(b.won*20)*.2:0,b.won?Math.max(0,1-b.won*.6):1);
  thought(p,dt);
  for(const d of G.drops){if(d.t==='tyre'){at(d.x,d.y,()=>{dot(0,0,24,K);dot(0,0,11,'#fff');path('M-8 0H8M0-8V8')},d.x/24);continue}
   if(d.wait>0){const k=1-d.wait/.8;dot(d.x,GY-2,30*k+4,T*12%2<1?P.sun:'#fff',2.5,5);X.setLineDash([6,12]);path(`M${d.x} ${d.y+34}V${GY-10}`,0,2.5,'#fff');X.setLineDash([])}at(d.x,d.y,()=>{path('M4-26V-400',0,2);bolt()},d.wait>0?Math.sin(T*40)*.12:0)}
 for(const q of G.balls)ball(q.x,q.y,q.r,q.big);
  for(const s of G.solids)if(s.t==='lift'&&see(s.x-600,1300))lift(s,dt);
 sight(p);hero();
 X.fillStyle=K;for(const s of G.solids)if(s.t==='floor'&&see(s.x,s.w))X.fillRect(s.x,GY,s.w,VH-GY+20);
  for(const s of G.solids)if(s.t==='floor'&&see(s.x,s.w)){X.fillStyle=lit();X.fillRect(s.x,GY,s.w,13);path(`M${s.x} ${GY}h${s.w}M${s.x} ${GY+13}h${s.w}`)}
  for(const s of G.solids)if(s.t==='lift'&&see(s.x,s.w))lift(s,dt,1);
 for(const[a,q]of GAPS)if(see(a,q-a)){X.beginPath();X.moveTo(a,VH+20);X.lineTo(a,GY+46);const n=Math.round((q-a)/26),w=(q-a)/n;for(let i=0;i<n;i++)X.quadraticCurveTo(a+i*w+w/2,GY+34+Math.sin(T*2.4+i)*4,a+(i+1)*w,GY+46);X.lineTo(q,VH+20);ink(P.sky)}
 for(const f of G.fans)at(f.x+60,GY+44,()=>{box(-46,-6,92,40,'#fff',6);dot(0,-8,38*Math.abs(Math.cos(T*16))+4,P.mint,3,5)});
 for(const q of G.bits){X.globalAlpha=lim(q.t*4);dot(q.x,q.y,q.r,q.c,2)}X.globalAlpha=1;
 X.restore();
  crowd();
 valance();
 // count, top left; the ball in use, top right
 dot(48,56,12,P.sun);text(G.coinsGot+'/'+G.coins.length,68,56,20,N>.5?'#fff':K,'left');
  gauge(G.boss);at(676,60,()=>cap('R3',0,0,0),0,.78);for(const[x,q]of[[716,0],[756,1]]){if(p.big==q)box(x-19,41,38,38,'#fff',9);else X.globalAlpha=.45;ball(x,60,q?13:7,q);X.globalAlpha=1}
 curtain(dt)}
let open=0,SEEN=false;
/** The app's own icon. It goes down with any key, the stick follows yours, the cross lights up; what you press shows beside it. */
const BODY='M14 13h20c4 0 6 3 7 7l3 12c1 6-5 8-8 5l-4-4H16l-4 4c-3 3-9 1-8-5l3-12c1-4 3-7 7-7z';let held='',heldT=0;
function logo(x,y,s,dt){const k=PAD.find(k=>LIVE[k]>.5)||(Math.hypot(LIVE.lx,LIVE.ly)>.5?'LS':Math.hypot(LIVE.rx,LIVE.ry)>.5?'RS':''),on=k?1:0;if(k){held=k;heldT=.7}else heldT-=dt;const[a,b]=Math.hypot(LIVE.rx,LIVE.ry)>.2?[LIVE.rx,LIVE.ry]:[LIVE.lx,LIVE.ly];
 at(x,y,()=>{box(-24+2.4,-24+2.4,48,48,K,10,0);box(-24,-24,48,48,P.sky,10,1.6);X.scale(.86,.86);X.translate(-24.6,-25.6);X.lineJoin='round';at(3,3.5,()=>path(BODY,K,2.6));X.translate(on*1.6,on*2);path(BODY,'#fff',2.6);X.lineCap='butt';path('M14 17v10M9 22h10',0,4,PAD.slice(12).some(k=>LIVE[k]>.5)?P.coral:K);dot(33.5,22,5,K,2.6);dot(33.5+a*2.4,22+b*2.4,4.2,P.sun,0)},0,s);
 if(heldT>0){const was=AIM;AIM=k[1]==='S'?[a,b]:AIM;at(x+104,y,()=>cap(held,0,0,1),0,1.15*lim(heldT*6));AIM=was}}
function curtain(dt){const g=cur,to=g.state==='curtain'?0:g.state==='end'?(g.end>1.3?0:1):1;open+=(to-open)*Math.min(1,dt*(to?4:6));
 const w=mix(406,18,open),side=()=>{path(`M-10-10H${w}V460H-10z`,P.pink);const n=w>150?7:2;for(let i=1;i<n;i++)path(`M${w*i/n}-10q-10 230 0 470`)};side();at(VW,0,side,0,-1,1);
 const card=(h,f)=>{box(400-190+6,225-h/2+6,380,h,K,0,0);box(400-190,225-h/2,380,h,'#fff');f()};
 if(g.state==='curtain'&&open<.4)card(246,()=>{text(W[g===G?'road':g.id],400,136,40);logo(400,226,2,dt);if(SEEN){text(W.now,378,320,21);const k=T%1.1>.6;at(400+X.measureText(W.now).width/2+12,319,()=>cap('START',0,0,k),0,.8)}else text(W.any,400,320,21)});
 if(g.state==='pause')card(100,()=>{text(W.pause,400,212,34);text(W.resume,400,248,18)});
 if(g.state==='end'&&g.end>1.7){const m=Math.floor(g.time/60),s=Math.floor(g.time%60),rows=[['time',m+':'+String(s).padStart(2,'0')],...(g===G?[['coins',G.coinsGot+'/'+G.coins.length],['falls',G.falls],['hits',G.hits]]:g.score())];card(190,()=>{text(W.end,400,166,40);rows.forEach(([a,b],i)=>{const y=198+i*23+(4-rows.length)*10;text(W[a],240,y,18,K,'left');text(b,560,y,18,K,'right')});text(W.again,400,297,17)})}}
const valance=()=>path('M-6-6H806V18'+'q-27 26-54 0'.repeat(15)+'z','#fff');

/* Sounds: a few plain notes, only when asked for */
let ac,vol;const note=(f,t=.12,k='square',v=.12,to=f)=>{if(!ac||ac.state!=='running')return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;o.type=k;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(to,n+t);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+t);o.connect(g);g.connect(vol);o.start();o.stop(n+t)};
const SND={jump:()=>note(260,.14,'square',.09,520),dash:()=>note(700,.16,'sawtooth',.07,180),dive:()=>note(500,.2,'square',.07,120),slam:()=>note(110,.22,'triangle',.4,45),boing:()=>note(180,.35,'square',.12,900),hop:()=>note(180,.18,'square',.08,480),throw:()=>note(620,.05,'square',.05,420),coin:()=>{note(880,.09,'square',.08);setTimeout(()=>note(1320,.16,'square',.08),80)},pop:()=>note(420,.12,'square',.1,120),bonk:()=>note(240,.08,'triangle',.3,160),ouch:()=>note(300,.3,'sawtooth',.1,90),splash:()=>note(200,.3,'triangle',.25,60),rip:()=>note(900,.14,'sawtooth',.08,200),crack:()=>note(150,.2,'sawtooth',.14,60),gate:()=>note(330,.4,'triangle',.25,660),night:()=>note(520,.25,'triangle',.2,260),day:()=>note(260,.25,'triangle',.2,520),grab:()=>note(740,.07,'square',.06),swap:()=>note(400,.07,'square',.07,560),win:()=>[523,659,784,1047].forEach((f,i)=>setTimeout(()=>note(f,.25,'square',.1),i*130)),bossdown:()=>[784,659,523,392].forEach((f,i)=>setTimeout(()=>note(f,.2,'square',.1),i*90))};
/** Sounds are on from the start, but a browser lets them out only after a click, a key or a button of the pad. */
let want=true;const wake=()=>{if(!want||ac?.state==='running')return;if(!ac){ac=new AudioContext();vol=ac.createGain();vol.gain.value=.6;vol.connect(ac.destination)}ac.resume()};
const sound=on=>{want=on;on?wake():ac?.suspend()};

/* The band plays the chord of the moment, so whatever you press fits */
let hiss;const noise=(t,v,f=6000)=>{if(!ac||ac.state!=='running')return;if(!hiss){hiss=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=hiss.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}const b=ac.createBufferSource(),q=ac.createBiquadFilter(),g=ac.createGain(),n=ac.currentTime;b.buffer=hiss;q.type='highpass';q.frequency.value=f;g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+t);b.connect(q);q.connect(g);g.connect(vol);b.start(n,Math.random()*.5,t)};
const CHORD=[[261.6,1.25],[196,1.25],[220,1.2],[174.6,1.25]],chord=()=>CHORD[Math.floor(Math.max(0,cur.beat)/4)%4],tone=i=>{const[f,t]=chord();return f*[1,t,1.5,2][i]};
/** The horn sounds as long as you hold it. */
const HORN={},hush=id=>{const h=HORN[id];if(!h)return;delete HORN[id];const n=ac.currentTime;h.g.gain.setTargetAtTime(0,n,.04);h.o.stop(n+.3)};
function horn(id){if(!ac||ac.state!=='running')return;hush(id);const n=ac.currentTime,o=ac.createOscillator(),g=ac.createGain(),f=ac.createBiquadFilter();o.type='sawtooth';o.frequency.value=chord()[0]*(id==='LT'?.5:.75);f.type='lowpass';f.frequency.value=900;g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(.2,n+.05);g.gain.setTargetAtTime(0,n+2.5,.2);o.connect(f);f.connect(g);g.connect(vol);o.start();o.stop(n+4);HORN[id]={o,g}}
const kick=()=>note(150,.2,'triangle',.5,42);
function voice(id){const i='ABXY'.indexOf(id),d=['DOWN','LEFT','RIGHT','UP'].indexOf(id);if(i>=0)note(tone(i),.34,['triangle','square','sawtooth','sine'][i],[.32,.07,.06,.3][i]);else if(d>=0){note(tone(d)*2,.3,'triangle',.16);note(tone((d+1)%4)*2,.3,'sine',.12)}
 else if(id==='LB')noise(.5,.22,5000);else if(id==='RB')noise(.16,.24,8000);else if(id==='LT'||id==='RT')horn(id);else if(id==='L3'||id==='R3')kick();else if(id==='BACK')note(1568,.7,'sine',.2);else note(tone(0),.4,'sine',.16,tone(3))}
/** Behind you, only what you have woken up: a bass on the beat, then a brush between one beat and the next. */
function backing(h){const n=cur.awake.size;if(h%2===0)note(chord()[0]/2,.22,'triangle',n?.26:.12);if(n>2&&h%2)noise(.05,.07);if(n>5&&h%4===0)kick()}
Object.assign(SND,{wave:()=>note(330,.3,'triangle',.16,494),empty:()=>note(170,.12,'triangle',.18,120)});

/* The keyboard, for those without a pad: only while the stage has the focus, so the page still scrolls */
const KEYS={Space:'A',KeyC:'B',KeyX:'X',KeyV:'Y',Digit1:'LB',Digit2:'RB',KeyQ:'LT',KeyE:'RT',Enter:'START',Backspace:'BACK',Delete:'BACK',ShiftLeft:'L3',ShiftRight:'L3',KeyF:'R3',KeyW:'UP',KeyS:'DOWN',KeyA:'LEFT',KeyD:'RIGHT'},AX={ArrowLeft:['lx',-1],ArrowRight:['lx',1],ArrowUp:['ly',-1],ArrowDown:['ly',1],KeyJ:['rx',-1],KeyL:['rx',1],KeyI:['ry',-1],KeyK:['ry',1]};
const down=new Set(),fresh=new Set(); // fresh: a tap shorter than a frame still counts
c.addEventListener('keydown',e=>{if(e.ctrlKey||e.altKey||e.metaKey||!(KEYS[e.code]||AX[e.code]))return;SEEN=true;down.add(e.code);if(!e.repeat)fresh.add(e.code);e.preventDefault()});c.addEventListener('keyup',e=>down.delete(e.code));c.addEventListener('blur',()=>down.clear());
c.onclick=()=>{c.focus();if(cur.state==='curtain')cur.state='play'};
/** What the page read from the pad, plus the keys held. */
function levels(pad){const v=rest();if(pad){SEEN=true;for(const k of PAD)v[k]=pad.v[k]||0;for(const k of['lx','ly','rx','ry'])v[k]=pad[k]}
 for(const k of new Set([...down,...fresh])){if(KEYS[k])v[KEYS[k]]=1;else{const[a,s]=AX[k];v[a]=s}}fresh.clear();return v}

/* ---------- The band ---------- */
const NOTE=[150,112,92]; // where a note is played, its height, pixels a beat
/** A player: a cardboard shape with a face, white and asleep until you play it once. */
const EYES=(up,sing,y=0)=>{X.lineCap='round';if(!up){path(`M-20 ${y}q7 6 14 0M6 ${y}q7 6 14 0`,0,4);return}dot(-13,y,4.5,K,0);dot(13,y,4.5,K,0);sing?dot(0,y+15,7,K,0,8):path(`M-8 ${y+12}q8 7 16 0`,0,4)};
const CAST=[['drum',312,322,P.coral],['horn',386,352,P.sun],['A',458,318,P.mint],['B',524,350,P.coral],['X',590,318,P.sky],['Y',656,350,P.pink],['cymbals',722,318,P.sun]];
function bandScene(g,dt){const beat=g.beat,on=g.state==='play',bob=Math.abs(Math.sin(beat*Math.PI)),HY=GY+6;
 X.fillStyle='#ffd23f';X.fillRect(0,0,VW,VH);X.fillStyle=P.sun;for(let i=0;i<9;i++){X.beginPath();X.moveTo(400,GY);const a=i/9*Math.PI+Math.PI+.04,w=.17;X.lineTo(400+900*Math.cos(a),GY+900*Math.sin(a));X.lineTo(400+900*Math.cos(a+w),GY+900*Math.sin(a+w));X.fill()}
 // steps, and who sits on them
 box(268,HY-52,520,80,P.coral);box(268,HY-26,520,60,'#ff9d84');
 const seat=(k,x,y,f)=>{const up=g.awake.has(k),t=g.time-(g.sung[k]??-9),sing=t<.18,q=up?1+.06*bob:1;at(x,y,()=>{const c=up?f:'#fff';
  if(k==='drum'){dot(0,0,34,c,3.5);dot(0,0,26,up?'#fff':'#eee');EYES(up,sing,-3);if(sing)path('M-46-20l-10-8M46-20l10-8M0-44v-12',0,4)}
  else if(k==='horn'){const w=sing?13:0;path(`M-14-20h28l${12+w}-26h${-52-2*w}z`,c);box(-22,-20,44,48,c,8);EYES(up,sing,-2)}
  else if(k==='cymbals'){const d=sing?0:9;path('M0 34V-4',0,7);dot(0,-8+d*.6,36,c,3.5,8);dot(0,-14-d,36,c,3.5,8);at(0,12,()=>{box(-22,-8,44,32,c,8);EYES(up,sing,2)})}
  else{dot(0,0,31,c,3.5);text(label(k),0,-13,19);EYES(up,sing,3)}
  if(!up&&on)text('z',30,-34-(T*14+x)%14,15)},up&&sing?Math.sin(T*50)*.05:0,q,2-q)};
 for(const[k,x,y,f]of CAST)if(y<340)seat(k,x,y-14+(k==='cymbals'?6:0),f);box(268,HY-14,520,60,'#ffb7a3');for(const[k,x,y,f]of CAST)if(y>340)seat(k,x,y-10,f);
 X.fillStyle=K;X.fillRect(0,HY+14,VW,VH);path(`M0 ${HY+14}H800`);
 // the squeeze box is played by Nub's side, and Nub conducts
 {const k='box',up=g.awake.has(k),t=g.time-(g.sung[k]??-9),s=t<.25?1.35:1+.05*bob;at(222,HY-12,()=>{for(let i=-2;i<3;i++)box(i*9*s-5,-24,10,48,up?(i%2?P.mint:'#fff'):'#fff',0,2.5);box(-26*s-16,-28,18,56,up?P.mint:'#fff',4);box(26*s-2,-28,18,56,up?P.mint:'#fff',4);at(0,-44,()=>{dot(0,0,19,up?P.mint:'#fff');at(0,-2,()=>EYES(up,t<.2,0),0,.72)})})}
 box(52,HY-30,104,46,'#fff');const L=Math.abs(LIVE.lx)>.2?LIVE.lx*26:g.awake.size?Math.sin(beat*Math.PI)*13:0,r=Math.hypot(LIVE.rx,LIVE.ry)>.3?Math.atan2(LIVE.ry,LIVE.rx):-.75+Math.sin(beat*Math.PI)*.45;
 nub(104,HY-28,.95,L,on?bob*.18:0,g.streak>5?'happy':on&&beat%2<.5?'wow':'ok');X.lineCap='round';at(150,HY-86,()=>{path('M0 0H56',0,8);path('M0 0H56',0,3,'#fff');dot(0,0,7,P.navy,0)},r);
 // the paper with the notes
 const[nx,ny,px]=NOTE;box(40+6,46+6,720,132,K,0,0);box(40,46,720,132,'#fff');X.save();X.beginPath();X.rect(42,48,716,128);X.clip();
 for(let b=Math.floor(beat)-2;b<beat+8;b++){const x=nx+(b-beat)*px;X.fillStyle=b%4?'#1111111c':'#11111155';X.fillRect(x-1,48,2,128)}
 dot(nx,ny,33+3*(1-beat%1),P.sun,4);dot(nx,ny,22,'#fff',0);
 for(const n of g.notes){const x=nx+(n.b-beat)*px;if(x<-60||x>820)continue;const two=n.keys.length>1;
  if(n.done){const t=(g.time-n.done)*3;if(t<1)for(let i=0;i<8;i++){const a=i*Math.PI/4;dot(nx+Math.cos(a)*(30+t*34),ny+Math.sin(a)*(30+t*34),6*(1-t),[P.mint,P.coral,P.sky,P.pink][i%4],2)}continue}
  X.globalAlpha=n.miss?.25:1;const hold=n.long&&n.keys[0].got&&!n.miss;if(n.long){const from=hold?Math.max(x,nx):x,to=x+px*LONG;if(to>from)box(from,ny-9,to-from,18,hold?P.mint:P.sun,9)}if(two)path(`M${x} ${ny-28}V${ny+28}`,0,6);
  n.keys.forEach((k,i)=>{if(k.got&&!n.long)return;const was=AIM,live=LIVE;AIM=[k.id==='LS'?-1:1,0];LIVE=rest();const s=/S$/.test(k.id);cap(k.id,hold?nx:x,ny+(two?i*56-28:0),s||hold);AIM=was;LIVE=live});X.globalAlpha=1}
 X.restore();text(g.right+'/'+g.notes.length,744,64,17,K,'right');crowd()}

/* ---------- The flock ---------- */
/** A folded paper bird that carries the key which scares it away. */
function bird(b,x,y,i){const f=Math.sin(T*(b.out?26:7)+i)*.5,col=[P.mint,P.coral,P.pink,P.sun][i%4],s=b.big?1.75:1;at(x,y,()=>{for(const d of[-1,1])at(d*14,-6,()=>{path('M0-8L50-26 38 12 0 14z',col);path('M0 2L44-7',0,2.5)},d*(f-.1),d,1);
  path('M-20 8L0-40 20 8 0 26z',col);dot(-6,-22,b.out?4.5:3.2,'#fff',2);dot(6,-22,b.out?4.5:3.2,'#fff',2);dot(-6,-21,1.5,K,0);dot(6,-21,1.5,K,0);path('M-5-14h10L0-5z',P.sun,2.5);if(!b.big)path('M-9 22v8M9 22v8',0,3)},0,s,s*(b.hurt?.85:1));
 if(b.out)return;const was=AIM;if(b.big){at(x,y+72,()=>key(b.list[Math.min(b.k,b.list.length-1)],0,0),0,.95)}else{AIM=[1,0];cap(b.key,x,y+15)}AIM=was}
function flockScene(g,dt){const GR=GY+14;X.fillStyle='#7fd4f7';X.fillRect(0,0,VW,VH);
 for(let i=0;i<5;i++){const x=(i*210+T*5)%1000-100,y=66+i*53%130;path(`M${x-46} ${y+16}q-14-2-12-14 2-10 14-10 2-14 18-14 10 0 14 8 8-8 18-5 12 2 12 13 14 0 14 12 0 10-14 10z`,'#c3ecfb',0)}
 for(let i=0;i<4;i++)path(`M${i*250-110} ${GR}q115-${120+i%2*50} 290 0z`,'#a5e8c1');X.fillStyle=P.mint;X.fillRect(0,GR-14,VW,VH);path(`M0 ${GR-14}H800`);
 // the aim, dotted, from his head
 const a=g.aim,sx=NUB.x+Math.sin(a)*52,sy=NUB.y-Math.cos(a)*36,on=g.state==='play';
 if(on)for(let i=1;i<9;i++)dot(sx+Math.sin(a)*i*27,sy-Math.cos(a)*i*27,4.4-i*.3,'#fff',2);
 g.birds.forEach((b,i)=>{if(b.out>1)return;let[x,y]=g.at(b);if(b.out){x+=(i%2?1:-1)*b.out*420;y-=b.out*520-b.out*b.out*180}bird(b,x,y,i)});
 for(const s of g.shots){let x=s.x,y=s.y;if(s.b){const[u,v]=g.at(s.b);x=mix(sx,u,s.p);y=mix(sy,v,s.p)}dot(x,y,11,P.sun)}
 // a console for a socket: Nub is its stick
 path(`M250 ${GR+30}q14-66 96-66h108q82 0 96 66z`,P.coral);path('M290 366h8v8h8v8h-8v8h-8v-8h-8v-8h8z',K,0);dot(504,370,7,K,0);dot(520,384,7,K,0);
 nub(NUB.x,352,1.2,a*50,g.duck?1.1:0,g.duck?'sorry':g.joy?'happy':'ok');
 X.fillStyle=K;X.fillRect(0,GR+24,VW,VH);
 for(let i=0;i<WAVES.length;i++)dot(48+i*20,58,7,i<g.wave?P.sun:'#fff',2.5);crowd()}

const DT=1/120;let V0=rest(),last=0,left=0,mood=0;
function advance(v){cur.step(DT,v);if(cur.events.length)wake();for(const e of cur.events){if(e.name==='note')voice(e.id);else if(e.name==='let')hush(e.id);else if(e.name==='beat')backing(e.id);else SND[e.name]?.();if(/coin|pop|boing|win|bossdown|gate|good|bonk/.test(e.name))mood=.7}cur.events.length=0}
function draw(dt,v){T+=dt;mood-=dt;LIVE=v;const s=c.width/VW;X.setTransform(s,0,0,s,0,0);X.lineJoin='round';
 if(cur===G){if(G.state!=='pause')pose(dt);scene(dt)}else{N+=(0-N)*Math.min(1,dt*9);(cur.id==='band'?bandScene:flockScene)(cur,dt);valance();curtain(dt)}}
/** One frame at time [now] in ms, with the pad as the page reads it, or null. */
function frame(now,pad){const dt=Math.min(.05,(now-last)/1000||0);last=now;left+=dt;if(left<DT){draw(dt,V0);return}const v=V0=levels(pad);while(left>=DT){advance(v);left-=DT}draw(dt,v)}
const pause=()=>{hush('LT');hush('RT');if(cur.state==='play')cur.state='pause';down.clear()};
return{get G(){return cur},frame,advance,draw,sound,wake,pause,words:w=>{W=w},choose:id=>{if(SHOWS[id]!==cur){pause();cur=SHOWS[id];open=0}}}}
