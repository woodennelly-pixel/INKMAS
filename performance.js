function smileEyes(scene){
 const eye=scene.getObjectByName('Eye_Model__M_Eye')
 if(!eye){
  // The bundled bear uses two eye groups, each with a separate highlight.
  const pair=['BearEyeL','BearEyeR'].map(k=>scene.getObjectByName(k))
  if(!pair.every(e=>e?.children.length===2))return
  const rest=pair.map(e=>e.scale.clone())
  let lid=0,blink=0
  function apply(){
   const w=Math.max(lid,blink)
   pair.forEach((eye,i)=>{
    eye.scale.set(rest[i].x*(1+.21*w),rest[i].y*(1-.845*w),rest[i].z)
    eye.children[1].visible=w<.55
   })
  }
  return {gaze:{value:new W()},get value(){return lid},set value(v){lid=v;apply()},
   blink:{get value(){return blink},set value(v){blink=v;apply()}}}
 }
 if(!eye.material||eye.geometry.attributes.position.count!==62)return
 const value={value:0,blink:{value:0},gaze:{value:new W()}},mat=eye.material
 mat.onBeforeCompile=shader=>{
  shader.uniforms.lid=value;shader.uniforms.blinkAmount=value.blink
  shader.uniforms.inkGaze=value.gaze
  shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    #ifdef USE_MAP
     vMapUv += inkGaze;
    #endif`)
  shader.vertexShader='uniform vec2 inkGaze;varying vec2 faceXY;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfaceXY=position.xy;')
  shader.fragmentShader='varying vec2 faceXY;uniform float lid,blinkAmount;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float x=(abs(faceXY.x)-.101)/.066;
    float y=faceXY.y-1.483;
    float arch=.015*(1.-x*x)+.005*x;
    float closure=max(lid,blinkAmount);
    float edge=abs(y-arch*lid+.006*(1.-x*x)*blinkAmount);
    float w=mix(.040,.0050,closure)+.026*(1.-smoothstep(0.,.10,closure));
    float openEye=1.-smoothstep(w-.001,w+.001,edge);
    vec3 ink=vec3(.0006,.0004,.0007);
    vec3 shine=mix(diffuseColor.rgb,vec3(.99,.99,.94),smoothstep(.86,.99,lid));
    openEye*=1.-smoothstep(.99,1.09,abs(x))*smoothstep(.63,.98,closure);
    shine=mix(shine,vec3(.99,.99,.94),smoothstep(.88,1.,blinkAmount));
    diffuseColor.rgb=mix(ink,shine,openEye);
  `)
 }
 mat.needsUpdate=true
 return value
}

const faceMoves=[...Bd,"unwrap"]
const facePlan={
 unwrap:[.022,.022,.015,0,.005,.005,0],
 idle:[.007,.007,.004,0,.004,.004],
 sit:[.015,.015,.012,0,.003,.003],
 cheer:[.020,.020,.061,.32,.004,.004],
 embrace:[.020,.020,.064,.34,.003,.003,.1],
 greet:[.020,.020,.054,.29,.002,.002],
 wave:[.018,.018,.016,.035,.006,.006],
 tilt:[.017,.006,.005,.01,.017,.002],
 wish:[.022,.022,.015,0,.005,.005,.1],
 look:[.008,.008,-.005,.165,.021,.021],
 jump:[.020,.020,.058,.31,.005,.005],
 nod:[.015,.015,.009,.008,.005,.005],
 touch:[.004,.008,-.009,.155,.018,.012]
}
const actionTitles=['站立','跃起欢呼','招手','张开双臂','挥手','歪头','看雪','轻跳','席地坐','点头问好','摸玻璃','许愿','拆礼物']
let noEyeCue=new Set()
let previewFace=null,activeProfile='',savedFaces={}
function loadFaces(hash){
 activeProfile='inkmas.faces.v1.'+hash
 savedFaces={};noEyeCue=new Set();mood='auto'
 try{
  const data=JSON.parse(localStorage.getItem(activeProfile)||'{}')
  for(const name of faceMoves)if(Array.isArray(data[name])&&[6,7,9].includes(data[name].length)&&data[name].every(n=>Number.isFinite(n)&&Math.abs(n)<=.35))savedFaces[name]=data[name]
  for(const name of faceMoves)if(savedFaces[name]&&data.manualEyes?.includes?.(name))noEyeCue.add(name)
 }catch{}
}
function actionEyes(p){
 const s=p.elapsed,end=Hd[p.action]-s
 switch(p.action){
  case 'look':return Ud((s-4.3)/1.75)*Ud(end/.72)
  case 'wish':return Ud((s-.35)/1.1)*Ud(end/.8)
  case 'embrace':return Ud(s/.48)*Ud(end/.44)*Ud((s-.39)/.53)
  case 'greet':{
   const first=1-Ud((s-.61)/.18)
   const next=p.repeatWave?Wd((s-.8+2.4)%2.4,.11,.65):0
   return Ud(s/.23)*Math.max(first,next)
  }
  default:return 0
 }
}
function autoFace(p){
 const k=p.action,s=p.elapsed,t=p.clock,end=Hd[k]-s
 const user=(p.pairFace?.saved||savedFaces)[k],base=facePlan[k]||facePlan.idle
 if(p.waveJoy!==undefined){
  const smile=p.pairFace.saved.wave||facePlan.wave
  const rest=withEyes(user||base)
  return withEyes(smile).map((v,i)=>U.lerp(rest[i],v,p.waveJoy))
 }
 const visit=p.stroll?.visit
 if(visit?.atGlass||visit?.seated){
  const face=withEyes(user||base).slice()
  if(!user)for(let i=0;i<4;i++)face[i]=U.lerp(face[i],facePlan.wish[i],visit.smile||0)
  if(!noEyeCue.has(k))face[6]=U.lerp(face[6],.1,visit.close||0)
  return face
 }
 const stretch=visit?.stretch
 if(stretch){
  const rest=withEyes(user||base)
  return [.021,.021,.017,0,.006,.006,.1].map((x,i)=>U.lerp(rest[i],x,stretch))
 }
 // Saved mouth and brow settings stay intact. Only deliberate eye cues
 // layer over the saved smile-eye amount, independently of random blinks.
 if(user){
  const face=withEyes(user).slice()
  const cue=(p.pairFace?.eyes||noEyeCue).has(k)?0:actionEyes(p)
  face[6]+=(.1-face[6])*cue
  return face
 }
 let amount=1,from=facePlan.idle
 switch(k){
 case 'idle': amount=.9+.1*Math.sin(t*1.3);from=expressions.natural;break
 case 'sit':amount=.83+.16*Math.sin(t*1.1);break
 case 'cheer':amount=1-.69*Wd(s,.22,.82);break
 case 'embrace':{const w=Ud(s/.48)*Ud(end/.44);return base.map((x,i)=>i===6?x*actionEyes(p):x*w)}
 case 'greet':amount=Ud(s/.36)*(.96+.04*Math.cos(s*Math.PI*2/.6));break
 case 'wave':amount=Ud(s/.36)*(.94+.06*Math.sin(s*5.18-1.42));break
 case 'tilt':amount=Wd(s,0,Hd.tilt);break
 case 'jump':amount=Wd(s,.05,1);break
 case 'wish':return base.map(x=>x*actionEyes(p))
 case 'look':{
  const close=actionEyes(p)
  const gaze=Ud(s/.65)*(1-Ud((s-3.6)/1.65))
  return [...base.map((x,i)=>expressions.happy[i]+(x-expressions.happy[i])*gaze),.1*close]
 }
 case 'touch':from=expressions.happy;amount=Ud(s/.9)*(1-Ud((s-2.3)/2));break
 case 'nod':amount=Wd(s,0,1.55);break
 }
 if(k!=='idle'&&k!=='sit'&&!p.repeatWave)amount*=Ud(end/.24)
 const result=base.map((x,i)=>from[i]+(x-from[i])*amount)
 if(k==='greet')result.push(.1*actionEyes(p))
 return result
}
// Local face axes on the supplied rig: X up, Y forward, Z sideways.
const expressions={
 natural:[0,0,0,0,0,0],
 happy:[.022,.022,.015,0,.005,.005],
 laugh:[.020,.020,.064,.34,.003,.003],
 smirk:[.03,.013,.012,0,.013,.001],
 surprise:[.001,.001,-.023,.295,.026,.026,.055]
}
function withEyes(face){
 if(face.length===9)return face
 return [...face.slice(0,6),face[6]??(.1*Ud((face[2]-.019)/.026)*Ud((face[3]-.04)/.15)),0,0]
}
let mood='auto'
const faceCache=new WeakMap()
const blinkKey='inkmas.autoBlink'
let blinkEnabled=true
try{blinkEnabled=localStorage.getItem(blinkKey)!=='off'}catch{}
function animateBlink(state,dt,snap){
 const eyes=state.eyes
 if(!eyes)return
 eyes.blink.value=0
 if(!blinkEnabled||snap||eyes.value>.08){
  state.blinkTime=null
  return
 }
 // Short closing stroke, a brief hold, then a slower reopening.
 let t=(state.blinkTime??-(2.4+Math.random()*3.6))+Math.min(dt,.06)
 if(t>=.235)t=-(2.4+Math.random()*3.6)
 state.blinkTime=t
 if(t>0)eyes.blink.value=Ud(t/.078)*Ud((.235-t)/.119)
}
function setFace(p,dt,snap=false){
 const scene=p.vrm.scene
 let state=faceCache.get(scene)
 if(!state){
  if(p.standardRig){
   if(p.pairFace)standardPairFace(p,p===U1.poses?mood:p.pairFace.mood)
   return
  }
  const names=['Mouth_Corner_L','Mouth_Corner_R','Mouth_Joe','Head_Eyeblow_L','Head_Eyeblow_R','Head_Eyeblow_L_1','Head_Eyeblow_R_1','Head_Cheek_L','Head_Cheek_R']
  const nodes=names.map(n=>scene.getObjectByName(n))
  if(!nodes[0]||!nodes[1]||!nodes[2]||nodes[0].parent!==p.vrm.humanoid.getRawBoneNode('head')){p.standardRig=true;return}
  state={eyes:smileEyes(scene),nodes,base:nodes.map(n=>n&&[n.position.clone(),n.quaternion.clone()]),v:withEyes(expressions.natural),scale:nodes[0].position.distanceTo(nodes[1].position)/.146}
  const brows=scene.getObjectByName('Eyeblow01_Model__M_TeamColor')?.geometry?.attributes.position
  if(brows)state.browMesh={pos:brows,rest:brows.array.slice(),last:0}
  faceCache.set(scene,state)
 }
 let {nodes,base,v,scale}=state
 const selected=p===U1?.poses
 const choice=selected?mood:(p.pairFace?.mood||'auto')
 let target=withEyes(p.pairFace?.restore||(selected&&previewFace)||(choice==='auto'?eggFace(p,autoFace(p)):expressions[choice]))
 if(p.pairCue&&!p.pairFace?.restore&&!(selected&&previewFace)){
  const {joy,close}=p.pairCue
  const smile=withEyes(facePlan.wish)
  const weight=choice==='auto'?joy:close
  target=target.map((x,i)=>U.lerp(x,smile[i],i===6?close:weight))
 }
 for(let i=0;i<v.length;i++)v[i]+=(target[i]-v[i])*(snap?1:1-Math.exp(-14*dt))
 const joy=Ud((v[2]-.018)/.032)*Ud((v[3]-.04)/.18)
 const flat=Ud((-v[2]-.006)/.016)*Ud((v[3]-.04)/.12)
 const brow=state.browMesh
 if(brow&&Math.abs(flat-brow.last)>.0001){
  const {pos,rest}=brow
  for(let n=0;n<pos.count;n++){
   const dx=Math.abs(rest[n*3])-.09
   pos.setY(n,rest[n*3+1]-.35*flat*dx)
   pos.setZ(n,rest[n*3+2]+flat*.004)
  }
  pos.needsUpdate=true;brow.last=flat
 }
 if(state.eyes)state.eyes.value=U.clamp(v[6]*10,0,1)
 animateBlink(state,dt,snap)
 nodes.forEach((b,i)=>{
  if(!b)return
  b.position.copy(base[i][0]);b.quaternion.copy(base[i][1])
  if(i<2){b.position.x+=scale*v[i];b.position.z+=scale*(i?-1:1)*v[2];b.position.y-=scale*Math.max(0,v[2])*.27}
  else if(i===2){b.rotateZ(v[3]*2.25);b.position.x+=scale*.001*joy}
  else if(i<7){b.position.x+=scale*v[4+(i-3)%2];b.rotateY((i%2?1:-1)*(joy*.08+v[7+(i-3)%2]*Math.PI*1000/180))}
  else b.position.x+=scale*(v[0]+v[1])*(.3+.37*joy)
 })
}
// World-space targets keep the palms facing the viewer as the chest turns.
function aimArm(p,k,upper,fore,tip,weight,roll=0,palm=null){
 const side=k==='left'?1:-1
 for(const [part,vec] of [['UpperArm',upper],['LowerArm',fore],['Hand',tip]]){
  const bone=p.bones.get(k+part)?.node
  if(!bone?.parent)continue
  const direction=new K(...vec).normalize()
  const q=new G().setFromUnitVectors(new K(side,0,0),direction)
  if(part==='Hand'){
   const x=direction.multiplyScalar(side),z=new K().crossVectors(x,palm||new K(0,-Math.sin(roll),-Math.cos(roll))).normalize()
   q.setFromRotationMatrix(new J().makeBasis(x,new K().crossVectors(z,x),z))
  }
  const parent=bone.parent.getWorldQuaternion(new G)
  bone.quaternion.slerp(parent.invert().multiply(q),weight)
 }
}
function fingers(p,k,amount,peace,straight=false){
 const side=k==='left'?1:-1
 for(const [index,f] of ['Index','Middle','Ring','Little'].entries()){
  const fold=index>=2?Number(peace):0
  for(const segment of ['Proximal','Intermediate','Distal']){
   const joint=p.vrm.humanoid.getNormalizedBoneNode(k+f+segment)
   if(!joint)continue
   if(!p.digits.has(joint))p.digits.set(joint,joint.quaternion.clone())
   if(segment==='Proximal')joint.rotateY(-side*amount*(1.5-index)*(.118+.072*Number(peace)))
   if(!straight)joint.rotateZ(-side*amount*(.06+fold*1.20))
  }
 }
}
const trackingKey='inkmas.followTouch'
let trackingOn=true
try{trackingOn=localStorage.getItem(trackingKey)!=='off'}catch{}
function followTouch(p,dt,reduce){
 const head=p.bones.get('head')?.node
 if(!head)return
 const eyes=faceCache.get(p.vrm.scene)?.eyes
 const g=p.tracking??={x:0,y:0,u:0,v:0,point:new K()}
 const world=U1
 const finger=world?.finger
 const ready=trackingOn&&world?.poses===p&&!world.photoMode&&!world.parcel&&!p.blend&&
  (p.action==='idle'||(p.action==='sit'&&p.elapsed>=.8))
 let x=0,y=0
 if(ready&&finger?.following){
  const rect=world.canvas.getBoundingClientRect(),camera=world.camera
  const point=head.getWorldPosition(g.point)
  point.y+=.09
  point.project(camera)
  const dx=(finger.x-rect.left)-(1+point.x)*rect.width*.5
  const dy=(1-point.y)*rect.height*.5-(finger.y-rect.top)
  const range=Math.max(72,Math.min(rect.width,rect.height)*.30)
  const facing=Math.cos(world.orbit.getAzimuthalAngle())
  const weight=(reduce?.52:1)*U.clamp((facing+.1)*1.5,0,1)
  x=weight*Math.tanh(dx/range*1.5)
  y=weight*Math.tanh(dy/range*1.55)
  if(p.glance)p.glance.stopping??=p.elapsed
 }
 const ease=1-Math.exp(-dt*(finger?.following?7:9))
 const fast=1-Math.exp(-dt*19)
 g.u+=(x-g.u)*fast;g.v+=(y-g.v)*fast
 g.x+=(x-g.x)*ease;g.y+=(y-g.y)*ease
 if(eyes)eyes.gaze.value.set(-.067*g.u,.047*g.v)
 if(ready){
  head.rotateY(.29*g.x)
  head.rotateX(-.195*g.y)
  head.rotateZ(-.037*g.x)
 }
}
const glanceKey='inkmas.idleGlance'
let glanceEnabled=true
try{glanceEnabled=localStorage.getItem(glanceKey)!=='off'}catch{}
// The base pose resets the head every frame. Blend the last glance out
// during the first quarter-second of a new move.
function idleGlance(p,reduce){
 const head=p.bones.get('head')?.node
 if(!head)return
 const t=p.elapsed
 let g=p.glance
 if(p.action!=='idle'){
  if(!g)return
  if(t>=.25){p.glance=null;return}
  head.rotateY(g.angle*(1-Ud(t/.25)))
  return
 }
 if(!glanceEnabled||U1?.finger?.following){
  if(!g)return
  g.stopping??=t
  const angle=g.angle*(1-Ud((t-g.stopping)/.36))
  head.rotateY(angle)
  head.rotateZ(-.095*angle)
  if(!angle)p.glance=null
  return
 }
 if(!g||g.stopping!=null||t<g.last){
  g=p.glance={last:t,start:t+1.4+Math.random()*.9,sign:Math.random()<.5?-1:1,angle:0}
 }
 g.last=t
 if(t<g.start)return
 if(!g.duration){
  g.turn=.59+Math.random()*.24
  g.duration=g.turn+.58+Math.random()*.55
  g.peak=g.sign*(.13+Math.random()*.059)
 }
 const age=t-g.start
 const weight=Ud(age/g.turn)*(1-Ud((age-g.duration)/.83))
 g.angle=g.peak*weight*(reduce?.32:1)
 head.rotateY(g.angle)
 head.rotateZ(-.095*g.angle)
 if(age>=g.duration+.83){
  g.start=t+1.6+Math.random()*2.7
  g.sign=-g.sign
  g.duration=0
 }
}
function performExtra(p,reduce){
 if(p.stroll?.visit){
  p.placement.rotation.y=0
  p.glance=null
 }else{
  eggPose(p,reduce)
  idleGlance(p,reduce)
 }
 if(!p.digits)p.digits=new Map
 for(const [b,q] of p.digits)b.quaternion.copy(q)
 const {action:k,elapsed:t}=p
 if(k==='wish'){
  const w=Ud(t/1.12)*Ud((Hd.wish-t)/1.05)
  const bow=Ud((t-.38)/1.25)*Ud((Hd.wish-t)/1.12)
  p.turn('spine',.065*bow,0,0)
  p.turn('head',(.26+.012*Math.sin(t*2))*bow,0,0)
  for(const j of [-1,1]){
   const hand=j===1?'left':'right'
   aimArm(p,hand,[j*.35,-.92,.41],[-j*.498,-.024,.84],[-j*.131,.99,.12],w,0,new K(j,0,0))
   fingers(p,hand,-.84*w,false,true)
   const thumb=p.vrm.humanoid.getNormalizedBoneNode(hand+"ThumbMetacarpal")
   if(thumb){
    if(!p.digits.has(thumb))p.digits.set(thumb,thumb.quaternion.clone())
    thumb.rotateZ(j*.43*w)
   }
  }
  return
 }
 if(k==='embrace'){
  const w=Ud(t/.48)*Ud((Hd[k]-t)/.44)
  const wide=Ud((t-.39)/.53)
  p.turn('spine',.08*w,0,.04*w);p.turn('head',-.11*w,0,(reduce?.05:.13)*w)
  for(let j of [-1,1]){
   const k=j>0?'left':'right'
   aimArm(p,k,[j*(.27+.57*wide),-.73+.96*wide,.49],[j*(-.59+1.18*wide),.6-.56*wide,.67],[j*(-.56+1.4*wide),.51-.24*wide,.25],w)
   fingers(p,k,wide*w,false)
  }
  return
 }
 if(!['cheer','greet'].includes(k))return
 const damp=reduce?.38:1,dt=Hd[k]-t,phase=(t-.33)*Math.PI*2
 const w=Ud(t/.36)*(p.repeatWave?1:Ud(dt/.34))
 const s=Math.sin(phase*1.25),nod=Math.sin(phase*2.5)
 const jump=k==='cheer'
 let height=0,shift=0
 const air=Wd(t,.64,1.30)*damp,prep=Wd(t,.27,.78),land=Wd(t,1.15,1.55),finish=Ud((t-1.25)/.35)
 if(jump){
  p.turn('spine',w*(.34*prep-.17*air+.27*land-.09*finish),-.18*finish*w,.13*finish*w)
  p.turn('head',w*(-.2*prep-.13*air+.11*finish),.12*finish*w,-.23*finish*w)
  height=.265*air
  shift=-.065*finish*w
 }else{
  shift=.016*w*s*damp
  p.turn('spine',w*(-.065+.05*nod*damp),0,.047*w*s*damp)
  p.turn('head',-.075*w,0,-.098*w*s*damp)
 }
 let sole=-Infinity
 for(let j of [-1,1]){
  const a=j>0?'left':'right',leading=j>0
  let bend=0,lift=0,spread=0,toe=0
  if(jump){
   bend=(.68*prep+.43*land+.1*air)*damp
   spread=air*.71+.56*finish*(leading?1:0)
   if(leading){lift=.77*finish;toe=.23*finish}
   const fold=Ud(t/.34)*(1-Ud((t-.58)/.29)),open=Ud((t-.58)/.28)*(1-Ud((t-1.12)/.32))
   const arms=1-fold-open
   aimArm(p,a,[j*(.41*fold+open+.67*arms),-.66*fold+.19*open-.34*arms,.48*fold+.07*open+.74*arms],
     [j*(-.26*fold+open+.15*arms),.72*fold+.24*open+.63*arms,.67*fold+.14*open+.76*arms],
     [j*(.28+.5*open),1-.76*open,.23],w)
   fingers(p,a,w,Ud((finish-.28)/.49))
  }else{
   bend=.10*(1+nod)*damp
   const swing=Math.sin((t-.33)*Math.PI*2/.6)*damp
   aimArm(p,a,[j*.85,.64,.26],[j*(.57-.16*swing),.83,.17],
     [j*(.41+.47*swing),1,.09],w)
   fingers(p,a,w,false)
  }
  const thigh=-bend-.40*lift
  const shin=2*bend+1.98*lift
  const z=(j*spread-shift*2.25)*w
  p.turn(a+'UpperLeg',thigh*w,0,z)
  p.turn(a+'LowerLeg',shin*w,0,0)
  p.turn(a+'Foot',(-thigh-shin+toe)*w,0,-z)
  const foot=p.bones.get(a+'Foot')?.node
  if(foot)sole=Math.max(sole,(p.restingFootY-p.placement.worldToLocal(foot.getWorldPosition(p.footPoint)).y)*p.placement.scale.y)
 }
 p.placement.position.x=p.initialX+shift
 p.placement.position.y=p.initialY+height+(Number.isFinite(sole)?sole:0)
}
// A frozen photo owns its facial values, separate from saved action presets.
let frozenFace=null
function captureFace(state){
 return {values:state.v.slice(),blink:state.eyes?.blink.value||0,time:state.blinkTime}
}
function restoreBlink(state,frame){
 if(state?.eyes){state.eyes.blink.value=frame.blink;state.blinkTime=frame.time}
}
function applyFrozenFace(values){
 frozenFace.values=values.slice()
 frozenFace.keepBlink=values[6]===frozenFace.original[6]&&['auto','custom'].includes(frozenFace.preset)
 previewFace=frozenFace.values
 setFace(U1.poses,0,true)
 if(frozenFace.keepBlink)restoreBlink(faceCache.get(U1.current.scene),frozenFace)
 previewFace=null
 U1.render()
 document.getElementById('photo-sheet').dispatchEvent(new Event('facechange'))
}
function installMood(){
 const picks=[];let direct
 const switches=['drawer','action-list'].flatMap(id=>['track','glance','blink','walk'].map(kind=>{
  const row=document.createElement('label'),input=document.createElement('input')
  input.type='checkbox';input.id=id+'-'+kind;input.setAttribute('role','switch')
  row.append(document.createElement('span'),input)
  input.onchange=()=>{
   if(kind==='walk'){
    roamOn=input.checked
    try{localStorage.setItem(roamKey,roamOn?'on':'off')}catch{}
    if(!roamOn&&!U1?.companion)parkRoam(U1?.poses,true)
    sync();return
   }
   if(kind==='blink')blinkEnabled=input.checked
   else if(kind==='track')trackingOn=input.checked
   else glanceEnabled=input.checked
   try{localStorage.setItem(kind==='blink'?blinkKey:kind==='track'?trackingKey:glanceKey,input.checked?'on':'off')}catch{}
   sync()
  }
  if(id==='drawer')document.getElementById('reduced').parentElement.after(row)
  else document.getElementById(id).after(row)
  return {input,kind}
 }))
 function sync(){
  const available=!!U1?.current?.scene.getObjectByName('Mouth_Joe')
  for(const {input,kind} of switches){
   if(kind==='walk'){
    input.checked=roamOn
    input.parentElement.firstChild.textContent=L1==='zh'?'普通模式自动走动':'Walk in normal view'
    input.parentElement.hidden=!U1?.poses?.bones.has('leftFoot')
    continue
   }
   if(kind==='track'){
    input.checked=trackingOn
    input.parentElement.firstChild.textContent=L1==='zh'?'视线跟随手指':'Follow touch'
    input.parentElement.hidden=!U1?.poses?.bones.has('head')
    continue
   }
   if(kind==='glance'){
    input.checked=glanceEnabled
    input.parentElement.firstChild.textContent=L1==='zh'?'站立时左右张望':'Look around when standing'
    input.parentElement.hidden=!U1?.poses?.bones.has('head')
    continue
   }
   input.checked=blinkEnabled
   input.parentElement.firstChild.textContent=L1==='zh'?'自动眨眼':'Auto blink'
   input.parentElement.hidden=!available
  }
  if(direct){direct.hidden=!available;direct.textContent=L1==='zh'?'编辑表情':'Edit face'}
  for(const pick of picks){
   const photo=pick.id==='photo-mood'&&frozenFace
   pick.parentElement.hidden=!available
   pick.disabled=!!U1?.photoFrozen&&!photo;if(pick.nextSibling)pick.nextSibling.disabled=pick.disabled
   const zh=L1==='zh';if(pick.nextSibling)pick.nextSibling.textContent=zh?'微调':'Edit'
   pick.previousSibling.textContent=zh?'角色表情':'Expression'
   Array.from(pick.options).forEach((v,i)=>v.textContent=(zh?[photo?'原始帧':'跟随动作','自然','微笑','开怀笑','得意','惊喜','自定义']:[photo?'Original frame':'Auto','Neutral','Smile','Grin','Smirk','Surprise','Custom'])[i])
   if(pick.id==='photo-mood')pick.options[pick.options.length-1].hidden=!(photo&&photo.preset==='custom')
   pick.value=photo?photo.preset:mood
  }
 }
 for(const id of ['action-list','photo-moves']){
  const row=document.createElement('label'),pick=document.createElement('select')
  row.style.cssText='margin:8px 0;gap:12px;align-items:center'
  pick.id=id==='action-list'?'mood':'photo-mood'
  for(const key of ['auto',...Object.keys(expressions)])pick.add(new Option(key,key))
  if(id==='photo-moves'){
   const custom=new Option('Custom','custom');custom.hidden=true;pick.add(custom)
  }
  row.append(document.createElement('span'),pick)
  document.getElementById(id).after(row);picks.push(pick)
  pick.onchange=()=>{
   if(frozenFace&&pick.id==='photo-mood'){
    if(pick.value==='custom')return
    frozenFace.preset=pick.value
    applyFrozenFace(withEyes(expressions[pick.value]||frozenFace.original))
    sync();return
   }
   mood=pick.value;sync();if(U1?.poses)setFace(U1.poses,0,true)}
 }
 for(const id of ['camera-open','perform','photo-freeze','photo-close','language'])document.getElementById(id).addEventListener('click',()=>requestAnimationFrame(sync))
 function releaseFrame(){
  if(U1?.duo)releasePairFaces(U1)
  if(frozenFace&&U1?.poses){frozenFace.preset='auto';applyFrozenFace(frozenFace.original)}
  frozenFace=null
  sync()
 }
 document.getElementById('photo-freeze').addEventListener('change',e=>{
  if(!e.target.checked){releaseFrame();return}
  const state=faceCache.get(U1?.current?.scene)
  if(U1?.duo)freezePairFaces(U1)
  if(state)frozenFace={...captureFace(state),original:state.v.slice(),keepBlink:true,preset:'auto'}
  sync()
 })
 document.getElementById('photo-sheet').addEventListener('close',releaseFrame)
 if(U1)U1.refreshMood=sync
 direct=faceEditor(sync)
 new MutationObserver(sync).observe(document.getElementById('status'),{childList:true,subtree:true})
 sync()
}
function faceEditor(sync){
 const box=document.createElement('dialog')
 box.id='face-panel'
 box.innerHTML=`<div class="dialog-head"><h2 id="face-title">编辑表情</h2><button id="face-close" aria-label="关闭">×</button></div>
 <div class="face-body"><div class="face-side"><canvas id="face-preview" width="560" height="352"></canvas>
 <label><span>对应动作</span><select id="face-action"></select></label>
 <label><span>表情起点</span><select id="face-base"></select></label></div>
 <div id="face-controls"><small id="face-sides"></small><div id="face-sliders"></div>
 <label id="face-cues"><span></span><input type="checkbox" id="face-follow"></label></div></div>
 <div class="adjust"><button id="face-reset">恢复默认</button><button id="face-save" class="primary">保存到动作</button></div>
 <small id="face-status" role="status"></small>`
 document.body.append(box)
 const q=id=>box.querySelector('#face-'+id),action=q('action'),preset=q('base'),canvas=q('preview')
 faceMoves.forEach((k,i)=>action.add(new Option(actionTitles[i],k)))
 const keys=['default',...Object.keys(expressions),'custom']
 keys.forEach((k,i)=>preset.add(new Option(['动作默认','自然','微笑','开怀笑','得意','惊喜','自定义'][i],k)))
 preset.options[6].disabled=true
 let frozen=false,pending=0,draft=[],inputs=[],baseline=[],before,changed=false
 function draw(){
  pending=0
  if(!box.open||!U1?.poses)return
  const scene=U1.current.scene,head=U1.current.humanoid.getRawBoneNode('head')
  previewFace=draft
  setFace(U1.poses,0,true)
  const cam=U1.camera.clone(),src=U1.renderer.domElement
  const v=faceCache.get(scene)
  if(!v)return
  if(frozen&&draft[6]===frozenFace.original[6]&&['default','custom'].includes(preset.value))restoreBlink(v,frozenFace)
  const center=v.base[0][0].clone().lerp(v.base[1][0],.5)
  center.x+=.078*v.scale
  const target=head.localToWorld(center.clone())
  cam.position.copy(head.localToWorld(center.clone().add(new K(0,1.03*v.scale,0))))
  cam.up.copy(head.localToWorld(center.clone().add(new K(1,0,0))).sub(target).normalize())
  cam.aspect=canvas.width/canvas.height;cam.fov=28;cam.near=.005;cam.lookAt(target);cam.updateProjectionMatrix()
  const ctx=canvas.getContext('2d')
  try{
   U1.renderer.render(scene,cam)
   ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(src,0,0,canvas.width,canvas.height)
  }finally{U1.render()}
 }
 function queue(){if(!pending)pending=requestAnimationFrame(draw)}
 function show(values,origin){
  draft=withEyes(values).slice();baseline=draft.slice();preset.value=origin
  inputs.forEach(([el,out],i)=>{el.value=Math.round(draft[i]*1000);out.value=el.value})
  queue()
 }
 const tr=(a,b)=>L1==="zh"?a:b
 function load(){
  const k=action.value
  q('follow').checked=!noEyeCue.has(k)
  q('cues').style.display=['look','wish','embrace','greet','unwrap'].includes(k)?'flex':'none'
  show(savedFaces[k]||facePlan[k],savedFaces[k]?'custom':'default')
  q('status').textContent=savedFaces[k]?tr('已保存 · 表情跟随动作','Saved for this move'):tr('默认表情会随动作渐变，预览显示主要表情。','Preview shows the main expression of this move.')
 }
 const labels=['左嘴角','右嘴角','嘴宽','张嘴','左眉','右眉','笑眼','左眉角度','右眉角度']
 labels.forEach((name,i)=>{
  const label=document.createElement('label')
  const [min,max]=[[-8,34],[-8,34],[-23,66],[0,340],[-7,26],[-7,26],[0,100],[-25,25],[-25,25]][i]
  label.innerHTML='<span>'+name+'</span><input type="range" min="'+min+'" max="'+max+'"><output></output>'
  const el=label.children[1],out=label.children[2];inputs.push([el,out])
  const undo=document.createElement('button')
  undo.type='button';undo.textContent='↺';undo.className='face-undo'
  undo.onclick=()=>{el.value=Math.round(baseline[i]*1000);el.oninput()}
  label.append(undo)
  el.oninput=()=>{out.value=el.value;draft[i]=+el.value/1000;preset.value='custom';queue();q('status').textContent=frozen?tr('仅用于当前定格','This frame only'):tr('预览中 · 保存后自动跟随动作','Preview · Save to use with this move')}
  q('sliders').append(label)
 })
 action.onchange=load
 preset.onchange=()=>{show(expressions[preset.value]||(frozen?frozenFace.original:facePlan[action.value]),preset.value);q('status').textContent=frozen?tr('仅用于当前定格','This frame only'):tr('预览中 · 保存后自动跟随动作','Preview · Save to use with this move')}
 function storeFace(reset){
  if(frozen){
   if(reset){show(frozenFace.original,'default');return}
   frozenFace.preset=preset.value==='default'?'auto':preset.value
   applyFrozenFace(draft)
   sync();box.close();return
  }
  const k=action.value
  changed=true
  if(reset){delete savedFaces[k];noEyeCue.delete(k)}
  else{
   savedFaces[k]=draft.slice()
   if(q('follow').checked)noEyeCue.delete(k);else noEyeCue.add(k)
  }
  let persisted=true
  try{localStorage.setItem(activeProfile,JSON.stringify({...savedFaces,manualEyes:[...noEyeCue]}))}catch{persisted=false}
  mood='auto';sync();load()
  q('status').textContent=action.selectedOptions[0].text+' · '+(reset?tr('已恢复默认','Reset'):tr('已保存','Saved'))+(persisted?'':tr('（仅本次有效）',' (session only)'))
 }
 q('save').onclick=()=>storeFace(false)
 q('reset').onclick=()=>storeFace(true)
 q('close').onclick=()=>box.close()
 box.onclose=()=>{
  cancelAnimationFrame(pending);pending=0
  const frame=frozen?frozenFace:changed?null:before
  previewFace=frame?.values||null;U1.photoFrozen=frozen
  if(U1.poses){
   setFace(U1.poses,0,true)
   if(frame&&(!frozen||frame.keepBlink))restoreBlink(faceCache.get(U1.current.scene),frame)
  }
  previewFace=null;sync();U1.render()
 }
 function open(){
  if(!U1?.poses||(U1.photoFrozen&&!frozenFace))return
  q('title').textContent=tr('编辑表情','Edit expression')
  q('reset').textContent=tr('恢复默认','Reset move')
  q('save').textContent=tr('保存到动作','Save to move')
  action.previousSibling.textContent=tr('对应动作','Move')
  preset.previousSibling.textContent=tr('表情起点','Preset')
  Array.from(action.options).forEach((o,i)=>o.textContent=tr(actionTitles[i],['Stand','Cheer','Two-hand wave','Open arms','Wave','Tilt','Watch snow','Jump','Sit','Nod','Glass','Make a wish','Unwrap gift'][i]))
  Array.from(preset.options).forEach((o,i)=>o.textContent=tr(['动作默认','自然','微笑','开怀笑','得意','惊喜','自定义'][i],['Default','Neutral','Smile','Grin','Smirk','Surprise','Custom'][i]))
  inputs.forEach(([el],i)=>el.previousSibling.textContent=tr(labels[i],['Left lip','Right lip','Width','Jaw','L brow','R brow','Smile eyes','L brow tilt','R brow tilt'][i]))
  q('sides').textContent=tr('左右以角色自身为准 · ↺ 还原该项','Character’s left and right · ↺ Reset one')
  q('cues').firstElementChild.textContent=tr('跟随动作自动闭眼','Follow move eye cues')
  q('cues').style.display='none'
  inputs.forEach(([el])=>el.parentElement.lastChild.setAttribute('aria-label',tr('还原','Reset ')+el.previousSibling.textContent))
  const state=faceCache.get(U1.current.scene)
  if(!state)return
  before=captureFace(state);changed=false
  action.value=U1.parcel?'unwrap':U1.poses.queued||U1.poses.action
  frozen=U1.photoFrozen;U1.photoFrozen=true
  action.parentElement.hidden=frozen
  action.parentElement.style.display=frozen?'none':''
  if(frozen){
   q('title').textContent=tr('微调定格表情','Edit frozen face')
   q('reset').textContent=preset.options[0].textContent=tr('原始帧','Original frame')
   q('save').textContent=tr('应用到定格','Apply to frame')
   q('status').textContent=tr('仅用于当前定格','This frame only')
  }
  box.showModal();box.scrollTop=0
  if(frozen)show(frozenFace.values,frozenFace.preset==='auto'?'default':frozenFace.preset)
  else{
   load()
   if(mood!=='auto'){
    show(expressions[mood],mood)
    q('status').textContent=tr('从当前表情开始微调','Editing current preset')
   }
  }
 }
 for(const id of ['mood','photo-mood']){
  const button=document.createElement('button')
  button.textContent='微调';button.onclick=open;button.type='button'
  const pick=document.getElementById(id);pick.after(button)
 }
 const direct=document.createElement('button')
 direct.id='edit-expression';direct.textContent='编辑表情';direct.onclick=open
 document.getElementById('perform').after(direct)
 return direct
}

function wishStar(world){
 const p=world.duo?world.duo.slots.find(a=>a.p.action==='wish')?.p:world.poses,tree=world.miniature
 const t=p?.action==='wish'&&!world.parcel&&!world.wishLights?.manualTree?p.elapsed:0
 const level=Math.max(.49*Ud((world.garlandProgress-.87)/.13),Ud((t-2.8)/1.05)*Ud((Hd.wish-t)/1.45))
 if(!level){if(tree.aura)tree.aura.visible=false;return}
 if(!tree.aura){
  const map=c1(128,128,ctx=>{
   const g=ctx.createRadialGradient(64,64,0,64,64,64)
   for(const [n,c] of [[0,'#ffffdd'],[.26,'#ffde7399'],[.6,'#ffbd402b'],[1,'#ffaf2000']])g.addColorStop(n,c)
   ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
  })
  tree.aura=d1(tree.group,new To(1,1),new Hr({map,transparent:true,depthWrite:false,blending:2}),...tree.layout.star)
 }
 tree.aura.visible=true
 tree.aura.quaternion.copy(world.camera.quaternion)
 tree.aura.material.opacity=level
 tree.treeGold.emissive.set('#ffdc86')
 tree.treeGold.emissiveIntensity=Math.max(tree.treeGold.emissiveIntensity,level*2.3)
}

// Keep the original cable and use its actual bulb centers for one GPU pass.
function recordLamp(branch,material,x,y,z){
 const lamp=p1(branch,material,x,y,z,.027,.03,.027)
 const points=branch.parent.userData.lamps??=[]
 points.push(...lamp.position.clone().multiply(branch.scale).add(branch.position).toArray())
}
function sceneLight(world,key){
 const base=S1[key]
 return world.roomOff?{...base,ambient:base.ambient*.48,intensity:base.intensity*.24,glow:0,power:0}:{...base,power:1}
}
function buildGarland(tree){
 tree.bulb.emissiveIntensity=0
 tree.bulb.color.set('#987e50')
 const geometry=new Dr(),count=tree.lamps.length/3
 geometry.setAttribute('position',new X(new Float32Array(tree.lamps),3))
 geometry.setAttribute('order',new X(Float32Array.from({length:count},(_,i)=>i/(count-1)),1))
 const lights=new Xi(geometry,new zo({
  uniforms:{progress:{value:0},pixels:{value:1},clock:{value:0},motion:{value:1}},
  transparent:true,depthWrite:false,blending:2,premultipliedAlpha:true,
  vertexShader:`
    attribute float order;
    uniform float progress,pixels,clock,motion;
    varying float intensity;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      p.z+=.032;
      gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(.39*pixels*projectionMatrix[1][1]/(-2.*p.z),2.,180.);
      float t=progress*1.14-order;
      intensity=smoothstep(0.,.14,t)*(1.+motion*(.12*sin(clock*2.35+order*40.)+.62*exp(-90.*(t-.16)*(t-.16))));
    }`,
  fragmentShader:`
    varying float intensity;
    void main(){
      float r=length(gl_PointCoord-.5)*2.;
      float core=1.-smoothstep(.09,.16,r);
      float aura=exp(-4.8*r)*(1.-smoothstep(.76,1.,r));
      vec3 color=vec3(1.,.62,.16)*aura*1.35+vec3(1.,.9,.57)*core;
      gl_FragColor=vec4(color*intensity,min(1.,color.r*intensity));
    }`
 }))
 lights.raycast=()=>{}
 lights.renderOrder=3
 tree.fir.add(lights)
 return lights
}
// Fill small gaps between branches without stealing touches from objects in front.
function nearPine(world,hit){
 const ray=world.ray.ray
 const point=new K(),tree=world.miniature.layout.tree
 for(let i=0;i<11;i++){
  point.set(tree.x,.145+(.435+i*.18)*tree.scale,tree.z)
  world.miniature.fir.localToWorld(point)
  const radius=(.59-i*.045)*tree.scale
  if(hit&&ray.origin.distanceTo(point)-radius>hit.distance)continue
  if(ray.distanceSqToPoint(point)<radius*radius)return true
 }
 return false
}
// All user-initiated moves, including camera replay and touch shortcuts.
function selectMove(world,key,loop=false,side='left',keepPosition=false){
 const p=world?.poses
 if(!p||world.photoFrozen)return
 if(world.duo?.interaction)return
 if(world.duo&&(frontMoves().includes(key)||key==='unwrap'))return
 if(frontMoves().includes(key))return requestFront(world,key,true)
 p.pendingFront=null
 p.pendingGift=false
 const leavingSeat=p.stroll?.visit?.seated&&p.action==='sit'
 if(p.stroll)endStroll(p,leavingSeat) // Preserve sitting bones for the crossfade.
 if(!world.duo&&!world.companion&&p.roam){p.roam.first=false;parkRoam(p,!keepPosition)}
 if(p.manualPose){releaseJointPose(p);world.refreshPoseEditor()}
 p.egg=null
 const rising=p.action==='sit'&&!world.parcel&&key!=='unwrap'
 const pose={age:0,duration:rising?.48:.30,ankle:ankleLevel(p),bones:new Map(),position:p.placement.position.clone(),rotation:p.placement.quaternion.clone()}
 for(const {node} of p.bones.values())pose.bones.set(node,node.quaternion.clone())
 for(const node of p.digits?.keys()||[])pose.bones.set(node,node.quaternion.clone())
 const keepSeat=key==='unwrap'&&p.action==='sit'&&!leavingSeat
 finishWish(world,false)
 cancelGift(world,key!=='unwrap')
 p.blend=null
 p.glance=null
 if(!keepSeat){
  p.reset()
  p.step(0,world.snow.reduced)
 }
 if(key==='unwrap'){
  clearGiftFade(world)
  startGift(world,side)
 }else{
  p.play(key,loop)
  if(key==='wish'&&!world.duo)beginWishLights(world)
 }
 p.blend=pose
 blendMove(p,0)
 p.vrm.update(0)
 world.onActionChange?.()
}
// Some idle bones retain their previous transforms. Restore the animation
// target before evaluating another frame so the mix never feeds back.
function restoreMoveTarget(p){
 const target=p.blend?.target
 if(!target)return
 for(const [bone,q] of target.bones)bone.quaternion.copy(q)
 p.placement.position.copy(target.position)
 p.placement.quaternion.copy(target.rotation)
}
function blendMove(p,dt){
 const pose=p.blend
 if(!pose)return
 pose.age+=dt
 const f=1-Ud(pose.age/pose.duration)
 if(!f){p.blend=null;return}
 const height=U.lerp(ankleLevel(p),pose.ankle,f)
 const target=pose.target??={bones:new Map(),position:new K(),rotation:new G()}
 target.position.copy(p.placement.position)
 target.rotation.copy(p.placement.quaternion)
 for(const [bone,q] of pose.bones){
  if(!target.bones.has(bone))target.bones.set(bone,new G())
  target.bones.get(bone).copy(bone.quaternion)
  bone.quaternion.slerp(q,f)
 }
 p.placement.position.lerp(pose.position,f)
 p.placement.quaternion.slerp(pose.rotation,f)
 const lift=height-ankleLevel(p)
 if(Number.isFinite(lift))p.placement.position.y+=lift
}
function finishWish(world,complete){
 const cue=world.wishLights
 if(!cue)return
 world.wishLights=null
 if(!cue.manualRoom){
  world.roomOff=complete&&!cue.automatic?false:cue.roomOff
  world.setLight(world.light,world.snow.reduced)
 }
 if(!cue.manualTree)world.garlandOn=complete||cue.treeOn
 if(complete&&!cue.automatic)rememberLamps(world)
 syncLamps()
}
function beginWishLights(world){
 world.wishLights={time:-1,roomOff:!!world.roomOff,treeOn:!!world.garlandOn}
 world.treeTime=world.windowTime=0
 world.roomOff=true
 world.garlandOn=false
 world.garlandProgress=0
 world.setLight(world.light,true)
 syncLamps()
}
function wishLighting(world){
 if(world.duo)return
 const p=world.poses
 const active=p?.action==='wish'
 const t=active?p.elapsed:0
 if(active&&(!world.wishLights||world.wishLights.time>t))beginWishLights(world)
 const cue=world.wishLights
 if(!cue)return
 if(!active){
  finishWish(world,cue.time>=Hd.wish-.06)
  return
 }
 cue.time=t
 const reduced=world.snow.reduced
 if(!cue.manualRoom){
  const f=reduced?Number(t>=2.1):Ud((t-1.18)/3.08)
  if(f>0&&world.roomOff){world.roomOff=false;syncLamps()}
  const base=S1[world.light]
  world.lampPower=f
  world.hemi.intensity=base.ambient*(.48+.52*f)
  world.sun.intensity=base.intensity*(.24+.76*f)
  world.miniature.window.color.setRGB(.09+.91*f,.07+.57*f,.05+.2*f)
  world.miniature.window.emissiveIntensity=base.glow*f
  world.warm.intensity=base.glow*f*.75
 }
 if(!cue.manualTree){
  const progress=reduced?Number(t>=2.1):U.clamp((t-.74)/2.84,0,1)
  if(progress>0&&!world.garlandOn){world.garlandOn=true;syncLamps()}
  return progress
 }
}
function syncRenderSize(world){
 updatePairSnow(world)
 const height=world.renderer.domElement.height
 if(world.fireworks?.visible)world.fireworks.material.uniforms.pixels.value=height
 const lights=world.miniature?.lights
 if(lights)lights.material.uniforms.pixels.value=height
 const dust=world.giftObjects?.dust
 if(dust?.visible)cameraDustSize(world,dust)
}
function stepGarland(world,dt){
 const scripted=wishLighting(world)
 const tree=world.miniature
 const lights=tree.lights??=buildGarland(tree)
 const reduced=world.snow.reduced
 const goal=world.garlandOn?1:0
 const prev=world.garlandProgress??0
 const next=world.garlandProgress=scripted??(world.photoFrozen?prev:reduced?goal:U.clamp(prev+dt*(goal?1/2.65:-1/.85),0,1))
 lights.visible=next>0
 if(!next)return
 const u=lights.material.uniforms
 u.progress.value=next
 u.motion.value=reduced?0:1
 if(!world.photoFrozen)u.clock.value+=dt
 u.pixels.value=world.renderer.domElement.height
}
// Persist only deliberate changes and completed wishes. During a wish
// the other switch may show a temporary value from the light sequence.
function rememberLamps(world){
 const cue=world.wishLights
 const roomOff=cue&&!cue.manualRoom?cue.roomOff:!!world.roomOff
 const treeOn=cue&&!cue.manualTree?cue.treeOn:!!world.garlandOn
 try{localStorage.setItem('inkmas.lamps',JSON.stringify({roomOff,treeOn,mode:world.light}))}catch{}
}
function toggleRoom(world){
 if(world.wishLights)world.wishLights.manualRoom=true
 world.roomOff=!world.roomOff
 world.setLight(world.light,world.snow.reduced)
 rememberLamps(world)
 syncLamps()
}
function toggleGarland(world){
 if(world.wishLights)world.wishLights.manualTree=true
 world.garlandOn=!world.garlandOn
 rememberLamps(world)
 syncLamps()
}
function syncLamps(){
 if(!U1)return
 for(const [id,zh,en,on] of [['room-lamp','场景灯','Scene lights',!U1.roomOff],['pine-lamp','圣诞树灯串','Tree lights',!!U1.garlandOn]]){
  const b=document.getElementById(id)
  b.textContent=(L1==='zh'?zh:en)+' · '+(L1==='zh'?(on?'开':'关'):(on?'On':'Off'))
  b.setAttribute('aria-pressed',String(on))
 }
}
if(U1){
 document.getElementById('pine-lamp').onclick=()=>toggleGarland(U1)
 document.getElementById('room-lamp').onclick=()=>toggleRoom(U1)
 const modes=Array.from(document.querySelectorAll('[data-mode]'))
 try{
  const prefs=JSON.parse(localStorage.getItem('inkmas.lamps')||'null')
  if(prefs){
   U1.roomOff=prefs.roomOff===true
   U1.garlandOn=prefs.treeOn===true
   U1.garlandProgress=Number(U1.garlandOn)
   modes.find(b=>b.dataset.mode===prefs.mode)?.click()
   U1.setLight(U1.light,true)
  }
 }catch{}
 for(const button of modes)button.addEventListener('click',()=>rememberLamps(U1))
 document.getElementById('language').addEventListener('click',syncLamps)
 syncLamps()
}
