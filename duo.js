// Position a performer in a parent frame so editing a local pose never moves
// its partner, and a pose saved in the library stays usable in solo mode.
function pairStart(index){
 return index?{x:.57,z:.9,yaw:-7}:{x:-.57,z:1.16,yaw:7}
}
function pairCanPlace(layout,other,x,z){
 return scenePathClear(layout.floor,x,z,x,z)&&Math.hypot(x-other.x,z-other.z)>=.79
}
function placePairActor(a){
 const {x,z,yaw,frame,shadow}=a
 const drop=.059*Ud((Math.hypot(x,z)-1.26)/.24)
 frame.position.set(x,-drop,z)
 frame.rotation.y=yaw*Math.PI/180
 shadow.position.set(x,shadow.position.y,z)
 frame.updateMatrixWorld(true)
}
function pairActor(w,p,meta,index){
 const frame=new En,origin=new En,shadow=w.miniature.avatarShadow.clone()
 const spawn=w.miniature.layout.spawn
 origin.position.set(-spawn.x,0,-spawn.z)
 frame.add(origin);origin.add(p.placement)
 shadow.visible=true
 w.scene.add(frame);w.miniature.avatarShadow.parent.add(shadow)
 const slot={p,meta,frame,shadow,...pairStart(index)}
 placePairActor(slot)
 return slot
}
function pairProfile(){
 return {saved:savedFaces,eyes:noEyeCue,key:activeProfile,mood}
}
function usePairProfile(f){
 savedFaces=f.saved;noEyeCue=f.eyes;activeProfile=f.key;mood=f.mood
}
function pairSelect(w,i){
 const d=w.duo
 const old=d.slots[d.active]
 old.p.pairFace=pairProfile()
 if(w.photoFrozen)old.frozen=frozenFace
 pairActivate(w,i)
}
function pairActivate(w,i){
 const d=w.duo,next=d.slots[i]
 d.active=i
 w.poses=next.p;w.placement=next.p.placement;w.current=next.p.vrm
 usePairProfile(next.p.pairFace)
 frozenFace=w.photoFrozen?next.frozen:null
 w.onActionChange?.();w.refreshMood?.();w.refreshPoseEditor?.()
 d.sync()
}
function freezePairFaces(w){
 for(const a of w.duo.slots){
  const state=faceCache.get(a.p.vrm.scene)
  a.frozen=state?{...captureFace(state),original:state.v.slice(),keepBlink:true,preset:'auto'}:null
 }
}
function releasePairFaces(w){
 for(const a of w.duo.slots){
  if(a.frozen&&a.p!==w.poses){
   const state=faceCache.get(a.p.vrm.scene)
   a.p.pairFace.restore=a.frozen.original
   setFace(a.p,0,true);delete a.p.pairFace.restore
   restoreBlink(state,a.frozen)
  }
  a.frozen=null
 }
}
// Compute how far a palm can travel along the actor's own forward axis.
// The glass has radius 2.2. Keep a small margin around the palm centre.
function pairGlassLimit(point,yaw,radius=2.10){
 const forward=point.x*Math.sin(yaw)+point.z*Math.cos(yaw)
 const side=point.x*Math.cos(yaw)-point.z*Math.sin(yaw)
 return Math.sqrt(Math.max(0,radius**2-side**2-(point.y-1.27)**2))-forward
}
function limitGlassReach(p,yaw){
 const travel=p.placement.position.z-p.initialZ
 if(travel<=0)return
 let correction=0
 for(const side of ['left','right']){
  const pt=palmPoint(p,side)
  if(pt)correction=Math.min(correction,pairGlassLimit(pt,yaw))
  for(const joint of ['Foot','MiddleDistal','IndexDistal','RingDistal']){
   const bone=p.vrm.humanoid.getNormalizedBoneNode(side+joint)
   if(bone)correction=Math.min(correction,pairGlassLimit(bone.getWorldPosition(new K),yaw,joint==='Foot'?2.075:2.16))
  }
 }
 p.placement.position.z+=Math.max(-travel,correction)
}
// Keep the original animation clocks, manual joints and expressions intact.
// Only the two temporary skeleton poses advance during a shared gesture.
const pairWaveDuration=5.8
function pairWavePlan(a,b,camera,reply){
 const start=a.yaw*Math.PI/180
 const bearing=Math.atan2(b.x-a.x,b.z-a.z)
 const view=Math.atan2(camera.x-a.x,camera.z-a.z)
 const near=Math.sin(bearing-view)
 const side=near>=0?1:-1
 const distance=Math.hypot(b.x-a.x,b.z-a.z)
 const space=Ud((distance-.79)/.39)
 const neck=side*Math.min(Math.abs(near)*.91,.31+.46*space)
 const delta=bearing-neck-start
 return {start,turn:Math.atan2(Math.sin(delta),Math.cos(delta)),neck,side,space,reply}
}
function pairWaveBeats(t,reply){
 const delay=reply?.69:0
 const f=t-delay
 return {
  stand:Ud(t/.67)*Ud((pairWaveDuration-t)/.65),
  pivot:Ud((t-.47-delay*.48)/.99)*Ud((5.36-t+delay*.12)/.92),
  gaze:Ud((t-.25-delay*.44)/.74)*Ud((5.39-t)/.79),
  lift:Ud((f-1.04)/.72)*Ud((3.96-f)/.65),
  wave:Math.sin((f-1.67)*2*Math.PI*1.32)*Ud((f-1.45)/.4)*Ud((3.63-f)/.47),
  nod:Wd(f,.85,1.46)+.68*Wd(f,3.35,3.98),
  joy:Ud((f-.61)/.96)*Ud((4.58-f)/.68)
 }
}
const pairSnowDuration=10.8
function pairSnowBeats(t,reply){
 const f=t-(reply?.32:0)
 const span=(a,b,c,d)=>Ud((f-a)/(b-a))*Ud((d-f)/(d-c))
 return {
  stand:Ud(t/.72)*Ud((pairSnowDuration-t)/.69),
  pivot:span(.42,1.37,2.16,3.48),gaze:span(.21,1.12,1.91,3.23),
  sky:span(1.98,3.48,4.41,6.08),lift:span(3.46,5.03,8.92,10.02),
  follow:span(4.4,6.09,6.94,8.08),land:Wd(f,5.72,6.49),
  joy:span(.57,1.78,9.25,10.28),close:span(7.05,8.05,9.15,10.08),
  fall:U.clamp((f-3.14)/2.94,0,1),opacity:span(3.14,3.88,8.59,9.14),
  settle:span(2.16,3.61,9.01,10.35),nod:Wd(f,1.22,1.92)
 }
}
function pairSnowPlan(a,other,plan){
 const dx=other.x-a.x
 // Use the inside hands when there is room, otherwise open away from one another.
 const inner=Math.abs(dx)>1.01
 const toward=dx>=0?1:-1
 const sign=inner?toward:-toward
 const front=sign*(inner?.11:.06)
 const facing=plan.start+plan.turn
 const target=front+Math.round((facing-front)/(2*Math.PI))*2*Math.PI
 return {sign,hand:sign>0?'left':'right',inner,target}
}
function pairSnowArm(s,b){
 const {a:{p},snow:{hand,sign:j,inner}}=s
 const {lift,land,follow}=b
 const spread=inner?.55:.65
 const cradle=.56+.13*follow-.10*land
 aimArm(p,hand,[j*spread,-.69+.14*follow-.08*land,.72],
  [j*(inner?.38:.46),cradle,.91],[j*.075,.065+.055*follow,.99],lift,Math.PI/2)
 p.digits??=new Map()
 fingers(p,hand,-.64*lift,false,true)
}
function pairFlakePosition(s,b,reduced){
 const {p}=s.a,{hand,sign,mitten}=s.snow
 const palm=palmPoint(p,hand)
 if(!palm)return null
 if(mitten){
  const wrist=p.joints.get(hand+'Hand').node
  palm.add(new K(sign*.053,0,0).applyQuaternion(wrist.getWorldQuaternion(new G())))
 }
 const drift=1-b.fall
 // Drift from above instead of riding the hand up as the elbow unfolds.
 const join=Ud((b.fall-.54)/.36)
 const swing=sign*drift*(reduced?.015:.089)
 palm.x=U.lerp(s.a.x+sign*.34,palm.x,join)+swing*Math.sin(b.fall*9.6)
 palm.y=U.lerp(s.plan.height-.1,palm.y,join)+(mitten?.105:.079)+1.24*drift
 palm.z=U.lerp(s.a.z+.25,palm.z,join)
 // Shorten only the airborne path near the curve of the glass.
 const limit=Math.sqrt(Math.max(0,2.11**2-palm.x**2-palm.z**2))
 palm.y=Math.min(palm.y,1.27+limit)
 return palm
}
function updatePairSnow(w){
 const g=w.duo?.interaction
 if(g?.kind!=='snow')return
 for(const s of g.actors){
  const b=s.cue
  if(!b?.opacity){if(s.flake)s.flake.visible=false;continue}
  const pt=pairFlakePosition(s,b,w.snow.reduced)
  if(!pt)continue
  const flake=s.flake??=makePalmSnowflake(w,.154)
  flake.visible=true
  flake.position.copy(pt)
  flake.quaternion.copy(w.camera.quaternion)
  flake.rotateZ(s.snow.sign*(w.snow.reduced?.36:2.57)*b.fall)
  flake.scale.setScalar(.54+.46*b.opacity+.14*b.land)
  flake.material.opacity=b.opacity
 }
}
// Both actors use one clock and one approach path. Keep the edited slot
// coordinates intact, moving only their scene frames and contact shadows.
const pairHugDuration=8.8
function pairHugBeats(t,reply){
 const span=(a,b,c,d)=>Ud((t-a)/(b-a))*Ud((d-t)/(d-c))
 const lag=reply?.22:0
 const travel=span(1.25,3.24,5.67,7.56)
 return {
  stand:span(0,.66,8.12,pairHugDuration),
  pivot:span(.26+lag,1.24+lag,7.54-lag,8.47-lag),
  gaze:span(.2+lag,1.12+lag,7.46,8.5),travel,
  lift:span(1.16+lag,2.17+lag,6.55-lag*.25,7.49-lag*.25),
  wrap:span(2.15+lag,3.52+lag,5.34-lag,6.52-lag),
  lean:span(2,3.21,5.7,6.91),
  squeeze:span(3.41,4.01,4.77,5.43),
  close:span(2.84+lag,3.68+lag,5.34-lag,6.17-lag),
  joy:span(.45+lag,1.47+lag,7.38,8.3),
  nod:Wd(t,.69+lag,1.33+lag)
 }
}
function pairHugPath(actors,layout){
 const [a,b]=actors.map(s=>s.a)
 const dir=b.x>=a.x?1:-1
 const dx=b.x-a.x,dz=b.z-a.z
 const tilt=Math.atan2(-dir*dz,dir*dx)
 const gap=U.clamp(.302+(actors[0].plan.width+actors[1].plan.width-.16)*.74,.29,.47)
 const midX=U.clamp((a.x+b.x)/2,-.18,.2)
 const midZ=U.clamp((a.z+b.z)/2,.87,1.2)
 // Reject an approach crossing the presents or the cabin, including a
 // backwards step on the way home. Try several clear meeting points.
 for(const [x,z] of [[midX,midZ],[0,1.11],[0,1.22],[0,.92],[.09,1.18],[-.07,1.2]]){
  const paths=actors.map(({a,plan},i)=>{
   const sign=i?-dir:dir
   const X=x-sign*gap*.5*Math.cos(tilt),Z=z+sign*gap*.5*Math.sin(tilt)
   const facing=tilt+sign*Math.PI/2
   const end=facing-sign*.52
   const diff=end-plan.start
   const turn=Math.atan2(Math.sin(diff),Math.cos(diff))
   return {x:X,z:Z,turn,sign,facing,distance:Math.hypot(a.x-X,a.z-Z)}
  })
  if(paths.every((v,i)=>scenePathClear(layout.floor,actors[i].a.x,actors[i].a.z,v.x,v.z)))return paths
 }
 return null
}
function placeHugActor(s,progress){
 const {a,hug:h}=s
 const x=U.lerp(a.x,h.x,progress),z=U.lerp(a.z,h.z,progress)
 a.frame.position.set(x,-.059*Ud((Math.hypot(x,z)-1.26)/.24),z)
 a.shadow.position.set(x,a.shadow.position.y,z)
}
function posePairHug(s,b,joint,yaw,energy){
 const {a,hug:h}=s,p=a.p
 const {pivot,gaze,travel,lift,lean,wrap,close,squeeze,nod}=b
 const j=h.sign
 placeHugActor(s,travel)
 const spine=joint('spine'),head=joint('head')
 const phase=travel*h.steps
 const sway=Math.sin(phase*Math.PI)*energy
 const breath=squeeze*.021
 spine?.rotateY(j*.22*pivot)
 spine?.rotateX(.056*nod-.202*lean+breath)
 spine?.rotateZ(.037*sway)
 joint('neck')?.rotateX(-.123*lean)
 head?.rotateY(j*(.27*gaze-.74*lean))
 head?.rotateX(s.pitch*gaze+.12*nod+.225*lean+.04*close)
 head?.rotateZ(j*.076*close-.037*sway)
 const axis=new K(0,1,0)
 const orient=v=>new K(...v).applyAxisAngle(axis,h.facing-yaw).toArray()
 p.digits??=new Map()
 for(const side of [-1,1]){
  const k=side>0?'left':'right'
  const stepping=(side*j>0?1:-1)
  // Advance one foot at a time. Subtract root travel so the other
  // ankle stays planted during its supporting half of each stride.
  let planted=0,up=0
  for(let n=0;n<h.steps;n++){
   if((n%2===0?1:-1)!==stepping)continue
   const from=n<2?0:n-.5,to=n>=h.steps-2?h.steps:n+1.5
   planted+=(to-from)*Ud(phase-n)/h.steps
   up+=Wd(phase,n,n+1)
  }
  const angle=yaw-j*.43*pivot
  const dx=(h.x-a.x)*(planted-travel),dz=(h.z-a.z)*(planted-travel)
  const across=U.clamp((dx*Math.cos(angle)-dz*Math.sin(angle))/h.leg,-.35,.35)
  const stride=U.clamp((dx*Math.sin(angle)+dz*Math.cos(angle))/h.leg,-.35,.35)
  const turnStep=Wd(pivot,stepping>0?0:.5,stepping>0?.5:1)
  const bend=(.53*up+.27*turnStep)*energy+.095*travel
  const stance=.185*travel
  const roll=across-j*.075*travel
  joint(k+'UpperLeg')?.rotateY(-j*.43*pivot)
  joint(k+'UpperLeg')?.rotateZ(roll)
  joint(k+'UpperLeg')?.rotateX(-bend*.55-stride+stance)
  joint(k+'LowerLeg')?.rotateX(bend)
  joint(k+'Foot')?.rotateX(-bend*.45+stride-stance)
  joint(k+'Foot')?.rotateZ(-roll)
  joint(k+'Foot')?.rotateY(-j*.34*pivot)
  joint(k+'UpperArm')?.rotateZ(side*.105)
  joint(k+'LowerArm')?.rotateY(-side*.19)
  if(!lift)continue
  // The two arms on a given side pass at different heights. Curl the
  // fingertips only when the partner is close, leaving room for the back.
  const high=Math.abs(h.level)>.12?h.level<0:side>0
  const elevation=(high?-.18:-1.21)+U.clamp(h.level,-.22,.22)
  const spread=U.lerp(1.12,high?.81:1.08,wrap)
  const mitten=h.shortHand
  const upper=orient([side*spread,elevation,U.lerp(.43,.91,wrap)])
  const lower=orient([side*U.lerp(.69,mitten?-.18:.20,wrap),high?-.021:-.31,1])
  const tip=orient([side*U.lerp(.23,-.49,wrap),high?-.19+.22*(1-wrap):-.07,1])
  const back=new K(...orient([side,0,.61*wrap]))
  aimArm(p,k,upper,lower,tip,lift,0,back)
  fingers(p,k,-.47*lift,false,true)
  for(const digit of ['Index','Middle','Ring','Little']){
   for(const part of ['Intermediate','Distal'])joint(k+digit+part)?.rotateZ(-side*.31*wrap)
  }
 }
}
function pairGestureSnapshot(a,other,w,reply){
 const p=a.p,root=p.placement
 const eyes=faceCache.get(p.vrm.scene)?.eyes
 const pose=Array.from(p.joints.values(),({node,base})=>({node,base,prior:node.quaternion.clone()}))
 const plan=pairWavePlan(a,other,w.camera.position,reply)
 return {a,pose,plan,position:root.position.clone(),rotation:root.quaternion.clone(),
  eyes,gaze:eyes?.gaze.value.clone(),ankle:ankleLevel(p)}
}
function finishPairGesture(w){
 const d=w.duo
 if(!d?.interaction)return
 for(const snap of d.interaction.actors){
  const {a,pose,plan,position,rotation,eyes,gaze}=snap,p=a.p
  if(snap.hug)placeHugActor(snap,0)
  a.frame.rotation.y=plan.start
  for(const {node,prior} of pose)node.quaternion.copy(prior)
  p.placement.position.copy(position);p.placement.quaternion.copy(rotation)
  if(eyes)eyes.gaze.value.copy(gaze)
  if(snap.flake){
   snap.flake.removeFromParent()
   snap.flake.geometry.dispose();snap.flake.material.dispose()
  }
  if(snap.blinkPreset){
   for(const [key,value] of snap.blinkPreset)p.vrm.expressionManager.setValue(key,value)
   delete p.pairBlink
  }
  delete p.pairCue
  delete p.waveJoy
  p.vrm.update(0);setFace(p,0,true)
  a.frame.updateMatrixWorld(true)
 }
 d.interaction=null;d.sync()
}
function togglePairGesture(w,kind){
 const d=w.duo
 if(!d||d.loading||w.photoFrozen)return
 if(d.interaction){
  const stop=d.interaction.kind===kind
  if(stop&&kind==='hug'){
   // Mirror the approach into the release, so the feet return naturally.
   const g=d.interaction
   if(g.time<5.03)g.time=Math.max(5.03,pairHugDuration-g.time)
   return
  }
  finishPairGesture(w)
  if(stop)return
 }
 const actors=d.slots.map((a,i)=>pairGestureSnapshot(a,d.slots[1-i],w,i!==d.active))
 for(const {a,plan,pose} of actors){
  const p=a.p,head=p.joints.get('head')?.node
  // Use standing height even if one character starts in a seated pose.
  const root=p.placement,base=root.quaternion.clone()
  for(const {node,base} of pose)node.quaternion.copy(base)
  root.quaternion.identity()
  if(kind==='hug'){
   const upper=p.joints.get('leftUpperArm').node.getWorldPosition(new K())
   plan.width=upper.distanceTo(p.joints.get('rightUpperArm').node.getWorldPosition(new K()))/2
   plan.shoulder=upper.y-root.position.y+p.initialY
   plan.floor=ankleLevel(p)-root.position.y+p.initialY-a.frame.position.y
   plan.leg=Math.max(.2,p.joints.get('leftFoot').node.getWorldPosition(new K()).distanceTo(p.joints.get('leftUpperLeg').node.getWorldPosition(new K())))
  }
  plan.height=(head?.getWorldPosition(new K()).y??1.35)-root.position.y+p.initialY
  root.quaternion.copy(base)
  for(const {node,prior} of pose)node.quaternion.copy(prior)
 }
 const paths=kind==='hug'?pairHugPath(actors,w.miniature.layout):null
 if(kind==='hug'&&!paths){d.blocked();return}
 for(const [i,s] of actors.entries()){
  const other=actors[1-i]
  if(paths){
   s.hug=paths[i]
   s.hug.leg=s.plan.leg
   s.hug.steps=U.clamp(Math.ceil(s.hug.distance/.13),3,6)
   s.hug.shortHand=!s.a.p.joints.has('leftMiddleProximal')
   s.hug.level=(other.plan.shoulder-s.plan.shoulder)*1.8
  }
  if(kind==='snow'||paths){
   if(!paths)s.snow=pairSnowPlan(s.a,other.a,s.plan)
   const p=s.a.p,manager=p.vrm.expressionManager
   if(s.snow)s.snow.mitten=!!p.vrm.scene.getObjectByName('BearEyeL')
   if(p.standardRig&&manager){
    const names=manager.getExpression('blink')?['blink']:['blinkLeft','blinkRight']
    s.blinkPreset=p.pairBlink=names.filter(k=>manager.getExpression(k)).map(k=>[k,manager.getValue(k)??0])
   }
  }
  s.pitch=U.clamp(Math.atan2(s.plan.height-other.plan.height,Math.hypot(s.a.x-other.a.x,s.a.z-other.a.z)),-.2,.2)
 }
 d.interaction={actors,time:0,leader:d.active,kind,duration:paths?pairHugDuration:kind==='snow'?pairSnowDuration:pairWaveDuration}
 d.sync()
}
function animatePairGesture(s,t,dt,reduced){
 const {a,pose,position,rotation,plan,eyes,gaze}=s,p=a.p,root=p.placement
 const {side:j,space,reply,turn,start,neck}=plan
 const b=s.cue=s.hug?pairHugBeats(t,reply):s.snow?pairSnowBeats(t,reply):pairWaveBeats(t,reply)
 const {stand,pivot,lift,wave=0,nod,joy,gaze:look}=b
 const energy=reduced?.32:1
 const hand=j>0?'left':'right'
 const sweep=wave*energy
 let yaw=start+(s.hug?.turn??turn)*pivot
 if(s.snow){
  // Turn to the shared snowfall by the shorter route, even across ±180°.
  const facing=start+turn
  const sky=s.snow.target
  const home=start+2*Math.PI*Math.round((sky-start)/(2*Math.PI))
  const clock=t-(reply?.32:0)
  if(clock>2.16)yaw=U.lerp(sky,facing,pivot)
  if(clock>9.01)yaw=U.lerp(home,sky,b.settle)
 }
 // Build arms in the performer's forward frame, then turn the whole body.
 a.frame.rotation.y=0
 root.position.set(p.initialX,p.initialY,p.initialZ);root.quaternion.identity()
 for(const {node,base} of pose)node.quaternion.copy(base)
 const joint=name=>p.joints.get(name)?.node
 if(s.hug)posePairHug(s,b,joint,yaw,energy)
 else{
  const spine=joint('spine'),head=joint('head')
  const twist=neck*.29*look
  spine?.rotateY(twist)
  spine?.rotateX(.036*nod)
  spine?.rotateZ(-j*.035*lift*energy)
  head?.rotateY(neck*.62*look-twist)
  head?.rotateX(s.pitch*look+.122*nod-.034*lift)
  head?.rotateZ(j*(.061+.025*sweep)*lift*energy)
  if(s.snow){
   const j=s.snow.sign
   spine?.rotateX(-.073*b.sky+.048*b.follow)
   head?.rotateX(-.43*b.sky+.24*b.follow-.095*b.close)
   head?.rotateY(j*(.31*b.follow+.08*b.sky))
   head?.rotateZ(-j*(.11*b.close+.035*b.sky))
  }
  // Two small steps shift weight when pivoting, with the support foot grounded.
  for(const sign of [-1,1]){
   const k=sign>0?'left':'right'
   const step=Wd(pivot,sign*j>0?0:.5,sign*j>0?.5:1)*Math.min(1,Math.abs(turn))*energy
   joint(k+'UpperLeg')?.rotateX(-.25*step)
   joint(k+'LowerLeg')?.rotateX(.49*step)
   joint(k+'Foot')?.rotateX(-.24*step)
  }
  for(const sign of [-1,1]){
   const arm=sign>0?'left':'right'
   joint(arm+'UpperArm')?.rotateZ(sign*.105)
   joint(arm+'LowerArm')?.rotateY(-sign*.19)
  }
  if(s.snow&&lift>0)pairSnowArm(s,b)
  else if(lift>0){
   const reach=.13+space*(.66+.085*sweep)
   aimArm(p,hand,[j*.86,-.035,reach],[j*(.45+.17*sweep),.99,reach*.7],
    [j*(.16+.46*sweep),1,.095+.15*sweep],lift)
   p.digits??=new Map()
   fingers(p,hand,lift*.82,false,true)
  }
 }
 if(s.hug){
  // Bending the knees shortens the supporting leg; keep its sole on the snow.
  const lift=s.plan.floor+a.frame.position.y-ankleLevel(p)
  if(Number.isFinite(lift))root.position.y+=lift
 }
 const floor=ankleLevel(p)
 root.position.lerp(position,1-stand)
 root.quaternion.slerp(rotation,1-stand)
 for(const {node,prior} of pose)node.quaternion.slerp(prior,1-stand)
 const liftY=U.lerp(s.ankle,floor,stand)-ankleLevel(p)
 if(Number.isFinite(liftY))root.position.y+=liftY
 a.frame.rotation.y=yaw
 if(eyes)eyes.gaze.value.set(U.lerp(gaze.x,-j*.026,look),U.lerp(gaze.y,-s.pitch*.13,look))
 if(s.snow||s.hug){
  if(eyes&&s.snow)eyes.gaze.value.set(-j*.026*look-s.snow.sign*.036*b.follow,-s.pitch*.13*look-.034*b.sky+.036*b.follow)
  p.pairCue=b
 }else p.waveJoy=joy
 p.vrm.update(dt);setFace(p,dt)
}
function stepPairGesture(w,dt){
 const g=w.duo.interaction
 g.time+=dt
 if(g.time>=g.duration){finishPairGesture(w);return}
 for(const s of g.actors)animatePairGesture(s,g.time,dt,w.snow.reduced)
}
function stepDuo(w,dt){
 const d=w.duo
 if(!d)return false
 if(d.interaction){stepPairGesture(w,dt);return true}
 for(const a of d.slots){
  // The built-in gestures solve the arms relative to a forward-facing body.
  // Temporarily take the user-selected turn out of the solver's coordinates.
  const yaw=a.frame.rotation.y
  a.frame.rotation.y=0
  try{
   if(!stepJointPose(a.p,dt))a.p.step(dt,w.snow.reduced)
  }finally{a.frame.rotation.y=yaw}
  if(a.p.action==='touch'&&!a.p.manualPose)limitGlassReach(a.p,yaw)
 }
 return true
}
async function readDuoFile(w,file){
 if(!file){
  const r=await fetch('./model.vrm')
  if(!r.ok)throw Error('bear')
  file=new File([await r.blob()],'Mallow.vrm')
 }
 if(file.size>26214400)throw Error('large')
 const bytes=await file.arrayBuffer()
 A1(bytes)
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
 const avatar=await a1(bytes)
 const previous=pairProfile()
 try{
  // Use the same scale, joint setup and ground contact as the main importer.
  const target={placement:new En,snow:w.snow,miniature:{layout:w.miniature.layout,avatarShadow:{}},clear(){},render(){}}
  loadFaces(hash)
  E1.prototype.set.call(target,avatar,hash)
  const p=target.poses
  p.pairFace=pairProfile()
  p.reset();p.step(0,w.snow.reduced)
  return {p,meta:{file:file.name,hash,ms:0}}
 }catch(e){o1(avatar);throw e}
 finally{usePairProfile(previous)}
}
function installDuo(w){
 const id=k=>document.getElementById(k),ui=k=>id('duo-'+k),zh=(a,b)=>L1==='zh'?a:b
 const slots=Array.from(document.querySelectorAll('[data-person]'))
 const photoAction=id('photo-action'),play=ui('motion'),face=ui('mood'),file=ui('file')
 const presetOptions=Array.from(photoAction.options).filter(o=>frontMoves().includes(o.value)||o.value==='unwrap')
 const info=(s,error=false)=>{ui('status').textContent=s;ui('status').dataset.warning=String(error)}
 let opening=false,request=0
 function labels(){
  const names={open:['双人同框','Duo'],title:['双人同框','Duo studio'],exit:['返回单人','Exit duo'],play:['动作与表情','Performance'],place:['调整站位','Position'],reset:['站位复位','Reset both'],camera:['双人合影','Take photo'],replay:['重播','Replay'],pose:['编辑姿势','Edit pose'],face:['微调','Edit'],'motion-label':['动作','Move'],'mood-label':['表情','Face'],'x-label':['左右','Side'],'z-label':['前后','Depth'],'yaw-label':['朝向','Turn']}
  for(const [k,pair] of Object.entries(names))ui(k).textContent=zh(...pair)
  gestureLabels()
  for(const b of slots)b.textContent=zh('角色 ','Actor ')+(b.dataset.person==='0'?'A':'B')
 }
 function gestureTitle(kind){
  if(kind==='hug')return zh('拥抱','Hug')
  return kind==='snow'?zh('一起看雪','Snow'):zh('互相挥手','Wave')
 }
 function gestureLabels(){
  for(const kind of ['wave','snow','hug']){
   const active=w.duo?.interaction?.kind===kind
   const title=gestureTitle(kind)
   for(const suffix of ['','-photo']){
    const button=ui(kind+suffix)
    button.textContent=active?zh(kind==='hug'?'松开':kind==='snow'?'结束看雪':'结束挥手','Stop'):title
    button.setAttribute('aria-pressed',String(active))
   }
  }
 }
 function selectTab(position){
  ui('play').setAttribute('aria-pressed',String(!position));ui('place').setAttribute('aria-pressed',String(position))
  ui('play-panel').hidden=position;ui('place-panel').hidden=!position
 }
 function sync(){
  const d=w.duo
  if(!d)return
  const a=d.slots[d.active],p=a.p
  const rig=!!faceCache.get(p.vrm.scene)
  for(const b of slots)b.setAttribute('aria-pressed',String(+b.dataset.person===d.active))
  ui('import').textContent=zh('更换 ','Replace ')+(d.active?'B':'A')
  const gesture=d.interaction?.kind
  id('photo-moves').classList.toggle('duo-playing',!!gesture)
  play.querySelector('option[value="duet"]')?.remove()
  if(gesture)play.add(new Option(gestureTitle(gesture),'duet'))
  play.value=gesture?'duet':p.manualPose?'custom':p.action
  face.value=mood
  ui('pose').disabled=!p.joints.size
  ui('face').disabled=!rig
  face.disabled=!rig&&!pairExpressionNames(p).length
  for(const o of face.options)o.disabled=!rig&&!['auto','natural',...pairExpressionNames(p)].includes(o.value)
  ui('replay').disabled=!!p.manualPose
  for(const key of ['x','z','yaw']){
   const input=ui(key)
   input.value=Math.round(a[key]*(key==='yaw'?1:100))
   input.nextElementSibling.textContent=input.value+(key==='yaw'?'°':'')
  }
  if(w.photoMode){
   photoAction.value=p.manualPose?'':p.action
   id('photo-replay').hidden=!photoAction.value
   if(w.photoFrozen)id('pose-frozen').hidden=!p.joints.size
  }
  if(!d.loading){
   gestureLabels()
   for(const key of ['import','motion','reset','x','z','yaw'])ui(key).disabled=!!d.interaction
   for(const key of ['pose','face','replay'])if(d.interaction)ui(key).disabled=true
   photoAction.disabled=id('photo-replay').disabled=!!d.interaction||!!w.photoFrozen
   ui('wave-photo').disabled=ui('snow-photo').disabled=ui('hug-photo').disabled=!!w.photoFrozen
   if(d.interaction){
    if(d.interaction.kind==='hug'){
     info(zh('拥抱时可拍照定格，结束后回到原位。','Freeze the hug in photo mode. Both return afterwards.'))
     return
    }
    if(d.interaction.kind==='snow'){
     info(zh('雪花落在掌心时，可在合影中定格。','Freeze a snowflake in photo mode.'))
     return
    }
    const first=d.interaction.leader?'B':'A',last=d.interaction.leader?'A':'B'
    info(zh(first+' 先挥手，'+last+' 回应。可在合影中定格。',first+' waves first, '+last+' replies. Freeze in photo mode.'))
    return
   }
  }
  if(!d.loading)info(zh('退出保留 A，移除 B。','Exit keeps A and removes B.')+(rig?'':zh(' 表情取决于模型绑定。',' Faces depend on the rig.')))
 }
 function act(){
  if(!w.duo||w.photoFrozen||!Bd.includes(play.value))return
  const move=play.value
  selectMove(w,move,['wave','greet'].includes(move))
  sync()
 }
 function place(key){
  const d=w.duo,a=d.slots[d.active],other=d.slots[1-d.active]
  const q=ui(key),requested=Number(q.value)
  if(key==='yaw')a.yaw=requested
  else{
   // Sweep to the desired position so a fast slider drag cannot tunnel
   // past a gift, the globe edge or the other character.
   let n=Math.round(a[key]*100)
   const step=Math.sign(requested-n)
   while(n!==requested){
    const x=key==='x'?(n+step)/100:a.x,z=key==='z'?(n+step)/100:a.z
    if(!pairCanPlace(w.miniature.layout,other,x,z))break
    n+=step
   }
   a[key]=n/100
  }
  placePairActor(a);sync()
  if(+q.value!==requested)info(zh('已到站位边界，试着先调整前后距离。','Position limit. Try adjusting depth first.'),true)
 }
 function busy(on){
  w.duo.loading=on
  for(const b of ui('controls').querySelectorAll('button,select,input'))b.disabled=on
  if(on)info(zh('正在载入角色…','Loading character…'))
  else sync()
 }
 async function replace(selected){
  if(!selected||!w.duo||w.duo.loading)return
  const token=++request,d=w.duo,index=d.active
  busy(true)
  try{
   const result=await readDuoFile(w,selected)
   if(request!==token||d!==w.duo){o1(result.p.vrm);return}
   const old=d.slots[index]
   const next=pairActor(w,result.p,result.meta,index)
   Object.assign(next,{x:old.x,z:old.z,yaw:old.yaw})
   placePairActor(next)
   old.frame.removeFromParent();old.shadow.removeFromParent()
   d.slots[index]=next
   pairActivate(w,index)
   o1(old.p.vrm)
   busy(false)
   info(zh('已载入 ','Loaded ')+selected.name)
  }catch(e){
   if(d!==w.duo)return
   busy(false)
   info(selected.size>26214400?zh('请选 25 MiB 以内的文件。','Choose a file up to 25 MiB.'):zh('载入失败，请选自包含的 VRM 1.0 文件。','Choose a self-contained VRM 1.0 file.'),true)
  }
 }
 async function enter(){
  if(opening||w.duo||w.companion||w.mist?.active||w.photoMode)return
  if(!w.poses||B1==='loading'){ui('open').textContent=zh('请先载入角色','Load avatar');setTimeout(labels,1700);return}
  const p=w.poses
  opening=true;ui('open').disabled=true;ui('open').textContent=zh('载入中…','Loading…')
  try{
   const second=await readDuoFile(w)
   if(p!==w.poses||w.companion||w.mist?.active||w.photoMode||document.querySelector('dialog[open]')||B1==='loading'){
    o1(second.p.vrm);labels();return
   }
   const manual=p.manualPose
   if(!manual)selectMove(w,'idle')
   clearGiftFade(w)
   if(p.navigation&&!manual)returnToSpawn(p)
   p.blend=null
   if(!manual){p.reset();p.step(0,w.snow.reduced)}
   p.pairFace=pairProfile()
   const d=w.duo={sync,blocked:()=>info(zh('前方有障碍，请先复位站位。','Path blocked. Reset positions first.'),true),active:0,slots:[pairActor(w,p,W1,0),pairActor(w,second.p,second.meta,1)],
    previous:{pos:w.camera.position.clone(),target:w.orbit.target.clone(),framing:w.framing,max:w.orbit.maxDistance,cap:w.pixelCap,scroll:scrollY}}
   w.miniature.avatarShadow.visible=false
   presetOptions.forEach(o=>o.remove())
   play.replaceChildren(...Bd.map(k=>new Option(Array.from(photoAction.options).find(o=>o.value===k)?.text||k,k)))
   const custom=new Option(zh('自定义姿势','Custom pose'),'custom');custom.disabled=true;play.add(custom)
   face.replaceChildren(...Array.from(id('mood').options,o=>new Option(o.text,o.value)))
   ui('panel').hidden=false;ui('photo').hidden=false
   document.documentElement.classList.add('duet')
   w.quality(Math.min(1.25,d.previous.cap));w.resize();w.reset()
   selectTab(false);busy(false)
   ui('panel').scrollTop=0
   ui('exit').focus({preventScroll:true})
  }catch(e){
   console.warn('Duo unavailable',e)
   ui('open').textContent=zh('载入失败，重试','Retry');setTimeout(labels,2200)
  }finally{
   opening=false;ui('open').disabled=false
   if(w.duo)labels()
  }
 }
 function leave(){
  const d=w.duo
  if(!d||w.photoMode||document.querySelector('dialog[open]'))return
  ++request
  finishPairGesture(w)
  pairSelect(w,0)
  const [a,b]=d.slots
  for(const slot of d.slots){slot.frame.removeFromParent();slot.shadow.removeFromParent()}
  o1(b.p.vrm)
  if(!faceCache.has(a.p.vrm.scene))standardPairFace(a.p,'natural')
  w.scene.add(a.p.placement);delete a.p.pairFace
  w.miniature.avatarShadow.visible=true
  W1=a.meta
  w.duo=null
  if(a.p.roam){a.p.roam.wait=10;a.p.roam.away=false}
  for(const option of presetOptions)photoAction.add(option)
  ui('panel').hidden=ui('photo').hidden=true
  document.documentElement.classList.remove('duet')
  const old=d.previous
  w.quality(old.cap);w.resize();w.orbit.maxDistance=old.max
  w.camera.position.copy(old.pos);w.orbit.target.copy(old.target);w.orbit.update();w.framing=old.framing
  w.onActionChange?.();w.refreshMood?.();X1()
  window.scrollTo(0,old.scroll);ui('open').focus({preventScroll:true})
 }
 labels()
 for(const k of ['wave','snow','hug'])ui(k).onclick=ui(k+'-photo').onclick=()=>togglePairGesture(w,k)
 id('photo-freeze').addEventListener('change',sync)
 id('camera-open').addEventListener('click',sync)
 ui('open').onclick=enter;ui('exit').onclick=leave
 ui('play').onclick=()=>selectTab(false);ui('place').onclick=()=>selectTab(true)
 ui('import').onclick=()=>file.click()
 file.onchange=()=>{const f=file.files[0];file.value='';replace(f)}
 for(const b of slots)b.onclick=()=>{if(w.duo&&!w.duo.loading)pairSelect(w,+b.dataset.person)}
 for(const key of ['x','z','yaw'])ui(key).oninput=()=>place(key)
 ui('reset').onclick=()=>{
  w.duo.slots.forEach((a,i)=>{Object.assign(a,pairStart(i));placePairActor(a)})
  w.reset();sync()
 }
 ui('replay').onclick=play.onchange=act
 face.onchange=()=>{
  mood=face.value
  setFace(w.poses,0,true);w.refreshMood()
 }
 ui('pose').onclick=()=>id('pose-open').click()
 ui('face').onclick=()=>id('edit-expression').click()
 ui('camera').onclick=()=>id('camera-open').click()
 id('language').addEventListener('click',()=>queueMicrotask(labels))
 for(const key of ['photo-sheet','pose-panel','face-panel'])id(key).addEventListener('close',sync)
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&w.duo&&!document.querySelector('dialog[open]'))leave()})
}
function pairExpressionNames(p){
 const manager=p.vrm.expressionManager
 return manager?['happy','surprise','laugh'].filter(k=>manager.getExpression(k==='surprise'?'surprised':'happy')):[]
}
function standardPairFace(p,choice){
 const manager=p.vrm.expressionManager
 if(!manager)return
 const happy=choice==='laugh'?1:choice==='happy'?.58:0
 const close=p.pairCue?.close??0
 const joy=choice==='auto'?(p.pairCue?.joy??0):close
 if(manager.getExpression('happy'))manager.setValue('happy',U.lerp(happy,.63,joy))
 if(manager.getExpression('surprised'))manager.setValue('surprised',choice==='surprise'?1-close:0)
 if(p.pairBlink)for(const [key,base] of p.pairBlink)manager.setValue(key,U.lerp(base,1,close))
 manager.update()
}
if(U1)installDuo(U1)
