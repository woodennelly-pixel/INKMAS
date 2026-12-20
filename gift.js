// Hand interaction, using the same camera and render pass as the snowglobe.
function palmPoint(p,side){
 const joint=k=>p.vrm.humanoid.getNormalizedBoneNode(side+k)?.getWorldPosition(new K)
 const wrist=joint('Hand'),tip=joint('MiddleProximal')||joint('IndexProximal')
 return tip?wrist.lerp(tip,.73):wrist
}
function handHit(world,x,y){
 if(!world.poses||world.photoMode)return
 const rect=world.canvas.getBoundingClientRect()
 let best=Infinity,hit
 for(const side of ['left','right']){
  const center=palmPoint(world.poses,side)
  if(!center)continue
  const z=center.distanceTo(world.camera.position),pt=center.project(world.camera)
  const d=Math.hypot((pt.x+1)*rect.width*.5+rect.x-x,(1-pt.y)*rect.height*.5+rect.y-y)
  const radius=Math.max(14,rect.height*.12/(2*z*Math.tan(world.camera.fov*Math.PI/360)))
  if(d<=radius&&d<best){best=d;hit=side}
 }
 return hit
}
// Match the visible box in 3D, including its bow, through camera rotation and zoom.
function greenGiftHit(w,x,y){
 if(!w.poses?.navigation||w.photoMode||w.mist?.active)return false
 const {group,layout,giftItems}=w.miniature
 const prop=layout.stops.giftRight?.face
 const item=prop&&giftItems[layout.gifts.indexOf(prop)]
 if(!item?.visible)return false
 const r=w.canvas.getBoundingClientRect()
 const point=group.localToWorld(new K(prop.x,.16+prop.height*.55,prop.z))
 const radius=r.height*w.camera.projectionMatrix.elements[5]*.15/point.distanceTo(w.camera.position)
 point.project(w.camera)
 const distance=Math.hypot(r.left+(1+point.x)*r.width*.5-x,r.top+(1-point.y)*r.height*.5-y)
 if(distance>Math.max(radius,18))return false
 function nearest(nx,ny){
  w.ray.setFromCamera(new W(nx,ny),w.camera)
  for(const hit of w.ray.intersectObjects([group,w.placement],true)){
   let node=hit.object,target=null
   for(;node&&node.visible;node=node.parent){
    if(node===item)target=item
    else if(!target&&(node===w.placement||node===w.miniature.giftMeshes||node===w.miniature.cabin||node===w.miniature.fir))target=node
   }
   if(!node)return target
  }
 }
 const hit=nearest((x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height)
 // Let a fingertip land slightly on the surrounding snow, never through the house.
 return hit===item||(!hit&&distance<=18&&nearest(point.x,point.y)===item)
}
function giftProps(world){
 const root=new En,box=new En,hinge=new En,bow=new En
 root.add(box);box.add(hinge);hinge.add(bow);world.scene.add(root)
 const red=l1('#cb203b',.35,.15),inside=l1('#72142c'),gold=l1('#ffcc60',.24,.35)
 red.emissive.set('#4d0510');gold.emissive.set('#7f4210')
 const shine=new Hr({color:0xffed98}),w=.25,h=.185
 f1(box,inside,0,.008,0,w,.016,w)
 for(const j of [-1,1]){
  f1(box,red,j*.119,h/2,0,.012,h,.25)
  f1(box,red,0,h/2,j*.119,.226,h,.012)
  f1(box,gold,j*.126,h/2,0,.004,h,.045)
  f1(box,gold,0,h/2,j*.126,.045,h,.004)
  f1(box,gold,0,h-.006,j*.125,.252,.012,.004)
  f1(box,gold,j*.125,h-.006,0,.004,.012,.252)
 }
 const core=f1(box,shine,0,.161,0,.218,.004,.218)
 hinge.position.set(0,h+.001,-.134)
 f1(hinge,red,0,.023,.134,.27,.046,.268)
 f1(hinge,gold,0,.025,.134,.272,.05,.045)
 f1(hinge,gold,0,.025,.134,.045,.05,.271)
 bow.position.set(0,.061,.134)
 for(const j of [-1,1]){
  const loop=d1(bow,new ko(.041,.009,8,22),gold,j*.04,.014,0)
  loop.scale.set(1.19,.56,1);loop.rotation.z=j*.44
 }
 p1(bow,gold,0,0,0,.022,.02,.024)
 const light=new Ws('#ffd071',0,.78);box.add(light);light.position.y=.23
 const halo=c1(128,128,ctx=>{
  const g=ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [n,c] of [[0,'#fffbe6'],[.16,'#ffe19bbb'],[.48,'#ffc34242'],[1,'#ffab2300']])g.addColorStop(n,c)
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 })
 const glow=d1(root,new To(.69,.69),new Hr({map:halo,transparent:true,depthWrite:false}),0,0,0)
 let greeting=''
 function paintTitle(ctx){
  ctx.clearRect(0,0,1600,920)
  ctx.save();ctx.translate(800,460);ctx.rotate(-.065)
  ctx.lineCap='round';ctx.lineJoin='round'
  function star(x,y,r){
   ctx.beginPath()
   for(let i=0;i<8;i++){const a=i*Math.PI/4,d=i%2?r*.26:r;ctx.lineTo(x+d*Math.cos(a),y+d*Math.sin(a))}
   ctx.closePath();ctx.fillStyle='#ffde83';ctx.fill()
  }
  ctx.textAlign='center'
  ctx.shadowColor='#ffb234';ctx.shadowBlur=22
  const lines=greetingLines(greeting)
  const ornaments=lines.length===1?[[-588,-277,39],[571,-282,38],[638,-210,18],[-520,-324,16]]:[[-620,-179,39],[601,-235,38],[674,-145,18],[-550,-298,16]]
  for(const args of ornaments)star(...args)
  function line(str,y,w,h,x=0){
   ctx.save();ctx.font='330px WinterScript, "Hiragino Maru Gothic ProN", "Yu Gothic", "Noto Sans CJK JP", sans-serif'
   const m=ctx.measureText(str),f=Math.min(2,w/Math.max(1,m.actualBoundingBoxLeft+m.actualBoundingBoxRight),h/Math.max(1,m.actualBoundingBoxAscent+m.actualBoundingBoxDescent))
   ctx.translate(x+(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)*f/2,y);ctx.scale(f,f)
   const base=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
   ctx.fillStyle='#fffed0';ctx.lineWidth=8/f;ctx.strokeStyle='#ffde7e'
   for(const blur of [58,30,13]){
    ctx.shadowBlur=blur;ctx.strokeText(str,0,base)
   }
   ctx.shadowColor='#fff4ab';ctx.shadowBlur=8;ctx.fillText(str,0,base)
   ctx.restore()
  }
  if(lines.length===1)line(lines[0],28,1280,510)
  if(lines.length===2){line(lines[0],-205,990,352);if(/^splatoonの[MS]$/.test(greeting)){
    line('の',166,166,164,-293);line(lines[1].slice(-1),180,575,360,94)
   }else line(lines[1],180,1390,354)}
  if(lines.length===3)lines.forEach((str,i)=>line(str,(i-1)*248,i?1360:990,215))
  ctx.restore()
 }
 const txt=c1(1600,920,paintTitle)
 const label=d1(root,new To(2.36,1.357),new Hr({map:txt,transparent:true,depthWrite:false,depthTest:false}),0,0,0)
 label.renderOrder=15
 // Sample bright pixels only, so the final positions follow the actual glyphs.
 const dustGeo=new Dr(),uniforms={rare:{value:0},fade:{value:1},launch:{value:new K()},time:{value:0},density:{value:1}}
 const dust=new Xi(dustGeo,new zo({
  uniforms,transparent:true,depthWrite:false,depthTest:false,
  vertexShader:`uniform vec3 launch; uniform float time,density;
  attribute vec3 seed; varying float strength,hue;
  void main(){
   hue=seed.y+time*.16;float age=time-2.54-seed.x*.88;
   float f=clamp(age/(1.0+seed.y*.43),0.,1.);
   float u=f*f*(3.-2.*f);
   vec3 p=mix(launch,position,u);
   float side=seed.z<.5?-1.:1.;
   float arc=sin(3.14159*f);
   p.x+=arc*(side*(.39+.35*seed.y)+.16*sin(seed.z*58.+f*7.));
   p.y+=arc*(.23+.29*seed.z);
   p.z+=arc*.15;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   gl_PointSize=clamp(density*(3.2+3.*seed.z+1.5*u),1.4,22.);
   strength=smoothstep(0.,.22,age)*(.39+.61*u)*(.82+.18*sin(time*10.+seed.y*70.))*(1.-smoothstep(4.57,5.42,time));
  }`,
  fragmentShader:`uniform float fade,rare; varying float strength,hue;
  void main(){
    float r=length(gl_PointCoord-.5);
    float a=(1.-smoothstep(.03,.5,r))*strength*fade;
    vec3 tint=mix(vec3(1.,.64,.08),.57+.43*cos(6.283*(hue+vec3(0.,.333,.667))),rare);
    gl_FragColor=vec4(mix(tint,vec3(1.,1.,.78),1.-smoothstep(.01,.23,r)),a);
  }`
 }))
 dust.frustumCulled=false;dust.renderOrder=16;root.add(dust)
 function sample(){
  const ctx=txt.image.getContext('2d'),pixels=ctx.getImageData(0,0,1600,920).data
  const pts=[],seeds=[]
  let rand=38247
  const random=()=>((rand=Math.imul(rand,1664525)+1013904223>>>0)/4294967296)
  for(let y=4;y<920;y+=10)for(let x=4;x<1600;x+=10){
   const i=4*(x+y*1600)
   if(pixels[i]<205||pixels[i+1]<218||pixels[i+3]<190)continue
   pts.push((x-800)*2.36/1600,(460-y)*1.357/920,0)
   seeds.push(.49*random()+.29*x/1600+.22*y/920,random(),random())
  }
  dustGeo.setAttribute('position',new X(new Float32Array(pts),3))
  dustGeo.setAttribute('seed',new X(new Float32Array(seeds),3))
 }
 function redraw(){
  paintTitle(txt.image.getContext('2d'));txt.needsUpdate=true
  dustGeo.dispose();sample()
 }
 function setGreeting({line,rare}){
  uniforms.rare.value=Number(rare)
  sparkMats.forEach((m,i)=>m.color.set((rare?[0xff85bd,0x6dffec,0xc59bff]:[0xfff5d4,0xffc95e,0xfffc93])[i]))
  if(greeting!==line){greeting=line;redraw()}
 }
 if(!document.fonts.check('330px WinterScript'))document.fonts.load('330px WinterScript').then(redraw,()=>{})
 const sparkGeo=new Eo(m1(4,1,.26)),sparkMats=[0xfff5d4,0xffc95e,0xfffc93].map(color=>new Hr({color,side:2}))
 const sparks=Array.from({length:52},(_,i)=>d1(root,sparkGeo,sparkMats[i%3],0,0,0))
 root.visible=false
 return {setGreeting,red,gold,root,box,hinge,bow,light,glow,label,sparks,core,dust}
}
function cameraDustSize(world,dust){
 const distance=world.camera.position.distanceTo(world.orbit.target)
 dust.material.uniforms.density.value=world.renderer.domElement.height/(distance*118)
}
function clearGiftFade(world){
 if(!world.giftFade)return
 const {root,light,dust}=world.giftObjects
 root.visible=false;light.intensity=0
 dust.material.uniforms.fade.value=1
 world.giftFade=null
}
function cancelGift(world,fade=false){
 const evt=world.parcel
 if(!evt)return
 for(const [bone,q] of evt.bones)bone.quaternion.copy(q)
 world.placement.position.copy(evt.origin);world.placement.quaternion.copy(evt.rot)
 if(evt.pickup)restoreFloorGift(world,evt)
 world.parcel=null
 if(evt.launched&&world.fireworks?.material.uniforms.giftShow.value)world.fireworks.visible=false
 const {root,box,glow,label,sparks,light}=world.giftObjects
 if(fade&&root.visible&&!world.snow.reduced){
  world.giftFade={age:0,scale:box.scale.x,glow:glow.material.opacity,label:label.material.opacity,sparks:sparks.map(s=>s.scale.x)}
 }else root.visible=false
 light.intensity=0
 world.onActionChange?.()
 evt.p.vrm.update(0);setFace(evt.p,0,true)
}
function ankleLevel(p){
 const y=side=>p.bones.get(side+'Foot')?.node.getWorldPosition(new K()).y
 return Math.min(y('left'),y('right'))
}
function startGift(world,side){
 if(!world.poses||world.parcel)return
 const p=world.poses,holder=world.placement,bones=new Map()
 for(const {node} of p.bones.values())bones.set(node,node.quaternion.clone())
 for(const side of ['left','right']){
  const hand=p.vrm.humanoid.getNormalizedBoneNode(side+'Hand')
  hand?.traverse(node=>bones.set(node,node.quaternion.clone()))
 }
 if(!world.giftObjects)world.giftObjects=giftProps(world)
 const greeting=greetingUI(world)
 world.giftObjects.setGreeting(greeting)
 world.parcel={greeting,side,p,bones,ankle:ankleLevel(p),origin:holder.position.clone(),rot:holder.quaternion.clone(),time:0,action:p.action,elapsed:p.elapsed}
 world.onActionChange?.()
}
// Measure the skinned hand once when the arm reaches its stationary pose.
function surfaceHeight(p,side,palm,size){
 const raw=p.vrm.humanoid.getRawBoneNode(side+'Hand')
 const hands=new Set()
 raw.traverse(b=>hands.add(b))
 const point=new K()
 let highest=-Infinity
 p.vrm.scene.updateMatrixWorld(true)
 p.vrm.scene.traverse(m=>{
  if(!m.isSkinnedMesh||!m.visible)return
  const attr=m.geometry.attributes,idx=attr.skinIndex,weights=attr.skinWeight
  if(!idx||!weights)return
  const mask=m.skeleton.bones.map(b=>hands.has(b))
  if(!mask.includes(true))return
  for(let i=0;i<idx.count;i++){
   if(!mask[idx.getX(i)]&&!mask[idx.getY(i)]&&!mask[idx.getZ(i)]&&!mask[idx.getW(i)])continue
   m.getVertexPosition(i,point).applyMatrix4(m.matrixWorld)
   const dx=point.x-palm.x,dz=point.z-palm.z
   if(Math.abs(dz)>.138*size||Math.abs(dx)>.138*size)continue
   if(Math.abs(point.y-palm.y)<.105*size)highest=Math.max(highest,point.y-palm.y)
  }
 })
 return Math.max(.022*size,highest)+.0006
}
// Approach and look before choosing whether to lift the actual box.
function floorGiftVisit(p,s,age){
 const v=s.visit,world=v.world,layout=p.navigation.layout
 const prop=layout.stops[v.id].face
 const head=p.bones.get('head')?.node
 const pickup=v.kind==='pickup'
 if(v.pitch==null){
  const eye=head?.getWorldPosition(p.footPoint).y??1.2
  v.pitch=U.clamp(Math.atan2(eye-.16-prop.height,Math.hypot(prop.x-s.X,prop.z-s.Z))*.56,.22,.55)
 }
 const look=Ud(age/.68)*Ud(((pickup?1.55:3.45)-age)/.72)
 head?.rotateY(v.headYaw*look)
 head?.rotateX(v.pitch*look)
 head?.rotateZ(.16*look*Ud((age-.53)/.74)*(v.yaw>0?1:-1))
 p.bones.get('spine')?.node.rotateX(.12*look)
 if(!pickup){
  if(age>=3.45)v.returnAt=age
  return
 }
 if(age<1.55)return
 const hips=p.vrm.humanoid.getNormalizedBoneNode('hips')
 if(!hips||!['left','right'].every(k=>['UpperArm','LowerArm','Hand'].every(b=>p.bones.has(k+b)))){
  v.returnAt=age
  return
 }
 // Transfer animation ownership to giftStep with a neutral body snapshot.
 p.stroll=null
 clearGiftFade(world)
 startGift(world,v.yaw<0?'right':'left')
 const evt=world.parcel
 evt.bones.set(hips,hips.quaternion.clone())
 const item=world.miniature.giftItems[layout.gifts.indexOf(prop)]
 evt.pickup={age:0,direct:s.direct,prop,item,hips,yaw:v.yaw,legs:s.legs,mittens:!p.vrm.humanoid.getNormalizedBoneNode('leftIndexProximal')}
 p.pickupWorld=world
 const {red,gold}=world.giftObjects
 red.color.set(prop.style==='cream'?'#e4cf9e':'#41685c')
 red.emissive.set(prop.style==='cream'?'#301d08':'#03251e')
 gold.color.set(prop.style==='cream'?'#923d42':'#ffcc60')
 gold.emissive.set(prop.style==='cream'?'#370410':'#7f4210')
}
function restoreFloorGift(world,evt){
 const {item}=evt.pickup
 item.visible=true;item.scale.setScalar(1)
 evt.p.pickupWorld=null
 const {red,gold}=world.giftObjects
 red.color.set('#cb203b');red.emissive.set('#4d0510')
 gold.color.set('#ffcc60');gold.emissive.set('#7f4210')
}
function stopPickup(world){
 if(world?.parcel?.pickup)cancelGift(world)
}

// Two-bone reach in the character's forward frame. Keep the elbows outside
// the knees and adapt to the palm and arm lengths of each imported avatar.
function reachForBox(p,k,j,goal,weight){
 const [a,b,c]=['UpperArm','LowerArm','Hand'].map(name=>p.bones.get(k+name).node.getWorldPosition(new K()))
 const u=a.distanceTo(b),l=b.distanceTo(c)
 if(Math.min(u,l)<.001)return
 const tip=new K(-j*.15,-.28,1).normalize()
 goal.addScaledVector(tip,-c.distanceTo(palmPoint(p,k)))
 const dir=goal.clone().sub(a)
 const d=U.clamp(dir.length(),Math.abs(u-l)+.0001,u+l-.0001)
 dir.normalize()
 const along=(u*u-l*l+d*d)/(2*d)
 const pole=new K(j*.65,-.8,-1)
 pole.addScaledVector(dir,-dir.dot(pole)).normalize()
 const upper=dir.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-along*along)))
 const lower=dir.multiplyScalar(d).sub(upper)
 aimArm(p,k,upper.toArray(),lower.toArray(),tip.toArray(),weight,0,new K(j,.18,0))
}

function bendForPickup(evt,frame){
 const {hips,legs}=evt.pickup,{p,origin}=evt
 const {bend,turn}=frame
 const hinge=(evt.pickup.mittens?.94:1.04)*bend
 hips.rotateX(hinge)
 p.bones.get('spine')?.node.rotateX(.09*bend)
 p.bones.get('head')?.node.rotateX(-.32*bend)
 // The feet stay planted through the squat. March in place while turning.
 let dz=0,drop=0
 for(const [i,{side,a,b}] of legs.entries()){
  const lift=Math.max(0,(i?-1:1)*Math.sin(turn*Math.PI*4))
  const knee=2.42*bend+.68*lift
  const thigh=-1.53*bend-.34*lift
  p.turn(side+'UpperLeg',thigh-hinge,0,0)
  p.turn(side+'LowerLeg',knee,0,0)
  p.turn(side+'Foot',-thigh-knee,0,0)
  dz+=.5*(a*Math.sin(thigh)+b*Math.sin(thigh+knee))
  drop+=.5*(a*(1-Math.cos(1.53*bend))+b*(1-Math.cos(.89*bend)))
 }
 p.placement.position.set(origin.x,origin.y-drop,origin.z+dz)
 frame.dz=dz
}
function pickupTiming(evt,dt){
 const a=evt.pickup.age+=dt
 const lower=Ud(a/1.12),lift=Ud((a-1.32)/1.13),turn=U.clamp((a-2.36)/1.17,0,1)
 const bend=lower*(1-lift)
 evt.time=.15+.84*lower+.94*lift+Math.max(0,a-3.53)
 return {a,bend,lift,turn,yaw:evt.pickup.yaw*(1-Ud(turn)),grip:Ud((a-.14)/.96)*(1-Ud((a-1.39)/.84))}
}

function giftStep(world,dt){
 const fade=world.giftFade
 if(fade){
  const {box,glow,label,dust,sparks}=world.giftObjects
  const f=1-Ud((fade.age+=dt)/.20)
  box.scale.setScalar(fade.scale*f)
  glow.material.opacity=fade.glow*f
  label.material.opacity=fade.label*f
  dust.material.uniforms.fade.value=f
  sparks.forEach((s,i)=>s.scale.setScalar(fade.sparks[i]*f))
  if(!f)clearGiftFade(world)
 }
 const evt=world.parcel
 if(!evt)return false
 const {p,side,bones,origin,rot}=evt
 if(world.poses!==p||evt.action!==p.action||evt.elapsed!==p.elapsed){cancelGift(world);return false}
 const pickup=evt.pickup
 const frame=pickup?pickupTiming(evt,dt):null
 const t=frame?evt.time:(evt.time+=dt)
 if(evt.greeting.rare&&!evt.launched&&t>=2.4){
  evt.launched=true
  launchFireworks(world,true)
 }
 if(t>=7.4){
  cancelGift(world)
  if(pickup&&planStroll(p,p.navigation.home))p.stroll.direct=pickup.direct
  return false
 }
 const {box,root,hinge,bow,light,glow,label,sparks,core,dust}=world.giftObjects
 const j=side==='left'?1:-1,w=Ud(t/.93)*Ud((7.4-t)/.9),reduced=world.snow.reduced
 const mix=(a,b,x)=>a+(b-a)*x
 const place=world.placement
 place.position.copy(origin).lerp(new K(p.initialX,p.initialY,p.initialZ),w)
 place.quaternion.copy(rot).slerp(new G(),w)
 for(const [bone,q] of bones)bone.quaternion.copy(q)
 for(const [bone,q] of p.digits||[])bone.quaternion.slerp(q,w)
 for(const [name,{node,rest}] of p.bones){
  if(/Arm|Hand/.test(name))continue
  const goal=rest.clone()
  node.quaternion.slerp(goal,w)
 }
 if(w<1&&evt.action==='sit'){
  const stand=place.localToWorld(new K(0,p.restingFootY,0)).y+p.initialY-place.position.y
  const lift=mix(evt.ankle,stand,w)-ankleLevel(p)
  if(Number.isFinite(lift))place.position.y+=Math.max(0,lift)
 }
 const up=Ud((t-3)/1.35)
 const head=p.bones.get('head').node
 head.rotateX(w*mix(.135,-.12,up))
 if(frame) bendForPickup(evt,frame)
 const raise=Ud((t-.99)/.94)*Ud((6.38-t)/.71)
 // Bend at the elbow before lifting the parcel. Keep both wrists level.
 const reach=Ud((t-.15)/.84)*Ud((7.25-t)/.84)
 const curl=Ud((t-.36)/.63)*Ud((7.04-t)/.63)
 for(const sign of [-1,1]){
  const side=sign===1?'left':'right'
  aimArm(p,side,[sign*.33,-1,.29+.06*raise],
    [-sign*(pickup?.mittens?.72:.27),-.54+.29*raise,1],[-sign*.08,-.025-.55*(1-curl),.99],reach,Math.PI/2)
  if(frame?.grip){
   const {prop}=pickup
   const distance=Math.hypot(prop.x-origin.x,prop.z-origin.z)
   const target=new K(origin.x+sign*(prop.width*.5+.026),.16+prop.height*.41,origin.z+distance)
   reachForBox(p,side,sign,target,frame.grip)
  }
  if(!p.digits)p.digits=new Map()
  fingers(p,side,-.87*curl,false,true)
  const thumb=p.vrm.humanoid.getNormalizedBoneNode(side+'ThumbMetacarpal')
  if(thumb){
   if(!p.digits.has(thumb))p.digits.set(thumb,thumb.quaternion.clone())
   thumb.rotateZ(sign*.23*curl)
   thumb.rotateY(sign*.21*curl)
  }
 }
 if(frame){
  place.position.set(origin.x+frame.dz*Math.sin(frame.yaw),place.position.y,origin.z+frame.dz*Math.cos(frame.yaw))
  place.rotation.y=frame.yaw
 }
 followTouch(p,dt,reduced)
 blendMove(p,dt)
 p.vrm.update(dt)
 if(pickup){
  pickup.item.visible=frame.a<1.32||t>=6.46
  pickup.item.scale.setScalar(t>=6.46?Ud((t-6.46)/.6):1)
 }
 const pop=(frame?Number(frame.a>=1.32):Ud((t-.99)/.43))*Ud((6.45-t)/.47),open=Ud((t-2.19)/.84)
 const phase=Ud((t-2.86)/.82)
 const old=previewFace
 if(mood==='auto'&&w>.01){
  const a=withEyes(savedFaces.unwrap||expressions.happy),b=a.slice(),from=withEyes(autoFace(p))
  if(!noEyeCue.has('unwrap'))b[6]=.1
  previewFace=a.map((v,i)=>mix(from[i],mix(v,b[i],phase),w))
 }
 setFace(p,dt);previewFace=old
 root.visible=pop>0
 if(!root.visible)return true
 const palm=palmPoint(p,"left").lerp(palmPoint(p,"right"),.5)
 const wrist=p.vrm.humanoid.getNormalizedBoneNode(side+'Hand').getWorldPosition(new K)
 const size=U.clamp(wrist.distanceTo(palmPoint(p,side))/.100,.71,.96)
 box.rotation.z=reduced?0:.034*Math.sin(t*21)*Wd(t,1.45,2.28)
 if(!frame||frame.lift===1)evt.support??=Math.max(surfaceHeight(p,"left",palm,size),surfaceHeight(p,"right",palm,size))
 if(frame)box.rotation.z*=frame.turn
 const support=frame?mix(.038,evt.support??.038,Ud(frame.turn*3)):evt.support
 box.position.copy(palm);box.position.y+=support+.126*Math.abs(Math.sin(box.rotation.z))*size
 box.scale.setScalar(pop*size)
 // The back hinge opens away from the character along the outward palm direction.
 box.rotation.y=-j*1.79

 if(frame){
  const {prop}=pickup
  const blend=Ud(frame.lift/.62),yaw=frame.yaw
  box.position.lerp(new K(prop.x,.16+.20*frame.lift,prop.z),1-blend)
  box.scale.setScalar(pop*mix(prop.width/.25,size,blend))
  const delta=yaw-j*1.79-prop.yaw
  box.rotation.y=frame.lift<.72?prop.yaw+blend*Math.atan2(Math.sin(delta),Math.cos(delta)):yaw-j*1.79
 }
 bow.rotation.y=j*1.79;bow.scale.setScalar(1-Ud((t-1.84)/.64))
 hinge.position.z=-.134-.234*Ud(open/.63)
 hinge.position.y=.186+.056*Ud(open/.4)
 hinge.rotation.x=-Ud((open-.32)/.68)*1.16
 hinge.scale.setScalar(1-.26*open)
 core.visible=open>.02
 const intensity=Ud((t-2.2)/.5)*Ud((6.29-t)/.8)
 light.intensity=intensity*.23
 glow.position.copy(palm);glow.position.y+=.19*size;glow.quaternion.copy(world.camera.quaternion)
 glow.material.opacity=intensity*.57
 for(let i=0;i<sparks.length;i++){
  const s=sparks[i],f=(t-2.31-((i*17)%53)/28)/2.32
  s.visible=f>0&&f<1&&(!reduced||i%3===0)
  if(!s.visible)continue
  const angle=i*2.4+f*2.6,radius=.045+f*(.14+(i%7)*.064)
  s.position.copy(palm);s.position.x+=Math.sin(angle)*radius*.62+(i%2?1:-1)*Ud(f/.4)*.29
  s.position.z+=Math.cos(angle)*radius;s.position.y+=.23*size+f*(.46+.114*(i%6))
  s.quaternion.copy(world.camera.quaternion);s.rotateZ(angle)
  s.scale.setScalar((.014+.006*(i%5))*Math.sin(Math.PI*f))
 }
 label.material.opacity=Ud((t-4.36)/.58)*Ud((6.28-t)/.55)
 label.quaternion.copy(world.camera.quaternion)
 label.position.set(0,2.31+.10*Ud((t-3.35)/1.5),.29)
 const dist=world.camera.position.distanceTo(world.orbit.target)
 label.scale.setScalar(Math.min(1,dist*.23*world.camera.aspect)*(.9+.1*Ud((t-3.35)/.6)))
 dust.visible=!!dust.geometry.attributes.position&&t>2.54&&t<5.43&&!reduced
 if(dust.visible){
  dust.position.copy(label.position);dust.scale.copy(label.scale);dust.quaternion.copy(label.quaternion)
  const u=dust.material.uniforms
  u.launch.value.copy(palm);u.launch.value.y+=.18*size;dust.worldToLocal(u.launch.value)
  u.time.value=t
  cameraDustSize(world,dust)
 }
 return true
}

const everydayGreetings=['Merry Christmas','Happy Holidays','Christmas Magic','Make a Wish','Booyah!','Happy','Lucky！']
const specialGreetings=['splatoonのM','You Found Me!','splatoonのS']
const greetingUI=(()=>{
 const byId=id=>document.getElementById(id)
 const mode=byId('gift-mode'),text=byId('gift-text'),photo=byId('photo-greeting')
 const key='inkmas.greeting.v1'
 let previous=''
 try{
  const saved=JSON.parse(localStorage.getItem(key)||'{}')
  text.value=String(saved.text||'').slice(0,48)
  mode.value=saved.custom?'custom':'random'
  previous=(saved.previous||"").replace(/^splatoonの([MS])$/i,"splatoonの$1")
 }catch{}
 function save(){
  try{localStorage.setItem(key,JSON.stringify({custom:mode.value==='custom',text:text.value,previous}))}catch{}
 }
 function custom(){return text.value.trim().replace(/\s+/gu,' ')}
 function refresh(){
  const zh=L1==='zh',last=photo.value
  byId('gift-title').textContent=zh?'拆礼物祝福':'Gift greetings'
  byId('gift-caption').textContent=zh?'拍照祝福':'Gift message'
  mode.options[0].text=zh?'随机祝福':'Random'
  mode.options[1].text=zh?'自定义':'Custom'
  text.hidden=mode.value!=='custom'
  text.placeholder=zh?'输入祝福，留空则随机':'Enter a message or leave blank for random'
  byId('gift-help').textContent=text.hidden?(zh?'随机抽取，不连续重复。5% 概率触发彩蛋。':'No consecutive repeats. 5% chance of a rare greeting.'):(zh?'最多 48 个字符，自动保存在本机。':'Up to 48 characters, saved locally.')
  photo.replaceChildren(new Option(zh?'跟随设置':'Use settings','default'),new Option(zh?'随机祝福':'Random','random'))
  if(custom())photo.add(new Option((zh?'自定义 · ':'Custom · ')+custom(),'custom'))
  for(const [list,name] of [[everydayGreetings,zh?'日常祝福':'Everyday'],[specialGreetings,zh?'特殊彩蛋':'Special']]){
   const group=document.createElement('optgroup');group.label=name
   for(const line of list)group.append(new Option(line,line))
   photo.append(group)
  }
  photo.value=last||'default'
  if(photo.selectedIndex<0)photo.selectedIndex=0
 }
 mode.onchange=text.oninput=()=>{save();refresh()}
 byId('language').addEventListener('click',()=>queueMicrotask(refresh))
 byId('camera-open').addEventListener('click',()=>{photo.value='default';photo.disabled=false;photo.parentElement.hidden=!U1?.poses})
 byId('photo-freeze').addEventListener('change',e=>photo.disabled=e.target.checked)
 photo.onchange=()=>{
  if(U1?.photoFrozen||!U1?.poses)return
  const action=byId('photo-action')
  action.value='unwrap';action.dispatchEvent(new Event('change',{bubbles:true}))
  byId('photo-sheet').scrollTop=0
 }
 refresh()
 return function choose(w){
  let pick=w.photoMode?photo.value:'default'
  if(pick==='default')pick=mode.value
  let line=pick==='custom'?custom():pick==='random'?'':pick
  const fixed=!!line
  if(!line){
   const pool=(Math.random()<.05?specialGreetings:everydayGreetings).filter(x=>x!==previous)
   line=pool[Math.floor(Math.random()*pool.length)]
  }
  previous=line;save()
  return {line,rare:(!fixed||pick!=='custom')&&specialGreetings.includes(line)}
 }
})()
function greetingLines(line){
 if(line==='Make a Wish')return ['Make a','Wish']
 if(line==='You Found Me!')return ['You Found','Me!']
 if(/^splatoonの[MS]$/.test(line))return ['splatoon',line.slice(-2)]
 const chars=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter().segment(line)].map(x=>x.segment):Array.from(line)
 if(chars.length<=10&&!line.includes(' '))return [line]
 const count=chars.length>26?3:2,lines=[]
 for(let n=count;n>1;n--){
  const middle=Math.round(chars.length/n)
  let split=middle
  for(let d=0;d<=middle*.55;d++){
   if(chars[middle-d]===' '){split=middle-d;break}
   if(chars[middle+d]===' '){split=middle+d;break}
  }
  lines.push(chars.splice(0,split).join('').trim())
  if(chars[0]===' ')chars.shift()
 }
 return [...lines,chars.join('').trim()].filter(Boolean)
}
