function randomReaction(world){
 if(!world?.poses)return
 const moves=['cheer','greet','embrace','wave','tilt','jump','nod','touch']
 const choices=moves.filter(k=>k!==world.lastReaction&&k!==world.poses.action)
 const key=choices[Math.floor(Math.random()*choices.length)]
 world.lastReaction=key
 selectMove(world,key)
}

let backdrop=null,cardBackground
function photoSurface(world){
 return backdrop?'url("'+backdrop.url+'") center / cover no-repeat':world?.photoBackground()||''
}
function drawBackground(world,ctx,w,h){
 if(!backdrop){ctx.fillStyle=world.photoBackground();ctx.fillRect(0,0,w,h);return}
 const source=backdrop.image
 const scale=Math.max(w/source.width,h/source.height)
 const x=source.width*scale,y=source.height*scale
 ctx.drawImage(source,(w-x)/2,(h-y)/2,x,y)
}
function installBackdrops(){
 const el=id=>document.getElementById(id)
 const dialog=el('backdrop-panel'),grid=el('backdrop-grid'),input=el('wall-file')
 const choices=[
  ['原始松绿','Evergreen',null],
  ['极光雪原','Aurora',['#07112a','#17756e','#082434']],
  ['莓果烛光','Cranberry',['#280e24','#812f43','#270e1b']],
  ['蓝调星夜','Midnight',['#070f2c','#34458a','#100f2f']],
  ['暮色雪松','Dusk',['#22172f','#995561','#261e38']],
  ['本地图片','My photo',null]
 ]
 const tr=(a,b)=>L1==='zh'?a:b
 let selected=0,local=null,request=0
 function art(index){
  const image=document.createElement('canvas'),ctx=image.getContext('2d')
  image.width=1200;image.height=1600
  const sky=ctx.createLinearGradient(0,0,0,1600)
  choices[index][2].forEach((c,i)=>sky.addColorStop([0,.54,1][i],c))
  ctx.fillStyle=sky;ctx.fillRect(0,0,1200,1600)
  let seed=3412
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  if(index===1){
   ctx.globalCompositeOperation='screen'
   for(let i=0;i<1200;i+=2){
    const y=530+117*Math.sin(i/200)+.13*i
    const g=ctx.createLinearGradient(0,y-335,0,y+50)
    g.addColorStop(0,'#8278ff00');g.addColorStop(.8,'#51ffc16a');g.addColorStop(1,'#50ffd500')
    ctx.globalAlpha=.45+.35*rand();ctx.fillStyle=g;ctx.fillRect(i,y-335,2,385)
   }
   ctx.globalCompositeOperation='source-over'
  }
  for(let i=0;i<350;i++){
   const x=1200*rand(),y=1600*rand(),r=rand()
   ctx.globalAlpha=.2+.6*rand()
   ctx.fillStyle='#ffe9c0'
   if(index===2&&i<70){
    const l=20+rand()*75,g=ctx.createRadialGradient(x,y,0,x,y,l)
    g.addColorStop(0,'#ffdd8c70');g.addColorStop(.78,'#ff9e4e3b');g.addColorStop(1,'#ff8b4500')
    ctx.fillStyle=g;ctx.fillRect(x-l,y-l,l*2,l*2)
   }else{
    ctx.beginPath();ctx.arc(x,y,r*2+.4,0,Math.PI*2);ctx.fill()
    if(index===3&&r>.95){ctx.fillRect(x-8,y-1,16,2);ctx.fillRect(x-1,y-11,2,22)}
   }
  }
  if(index===4||index===1){
   for(let j=0;j<3;j++){
    ctx.globalAlpha=.35+j*.2;ctx.fillStyle='#0b1424'
    for(let x=-40;x<1260;x+=27+rand()*40){
     const h=110+rand()*210+140*Math.abs(x/600-1),y=1220+j*160+70*Math.sin(x/170+j)
     for(let k=0;k<5;k++){
      const w=h*(.08+k*.026),t=y-h+k*h*.14
      ctx.beginPath();ctx.moveTo(x,t);ctx.lineTo(x-w,t+h*.45);ctx.lineTo(x+w,t+h*.45);ctx.fill()
     }
     ctx.fillRect(x-32,y,66,600)
    }
   }
  }
  return {image,url:image.toDataURL('image/jpeg',.94)}
 }
 cardBackground=i=>i?art(i).image:null
 function sync(){
  const title=tr('更换背景','Background')
  dialog.querySelector('h2').textContent=el('backdrop-open').querySelector('span').textContent=title
  el('backdrop-close').ariaLabel=tr('关闭','Close')
  el('wall-load').textContent=tr('选择本地图片','Choose image')
  el('backdrop-info').textContent=tr('图片仅在本次使用，支持 JPG、PNG、WebP。','JPG, PNG or WebP. Local images last for this session only.')
  Array.from(grid.children).forEach((btn,i)=>{
   btn.lastChild.textContent=tr(...choices[i])
   btn.setAttribute('aria-pressed',String(selected===i))
   if(i===5&&local)btn.firstChild.style.background= 'url("'+local.url+'") center/cover'
  })
 }
 function apply(i){
  if(i===5&&!local){input.click();return}
  request++
  selected=i;backdrop=i===5?local:i?art(i):null
  document.body.classList.toggle('has-scene',!!backdrop)
  const style=document.body.style
  if(backdrop){
   style.setProperty('--wall','linear-gradient(#09141c91,transparent 34%,transparent 65%,#081614ca) center/cover no-repeat,url("'+backdrop.url+'")')
   style.setProperty('--swatch','url("'+backdrop.url+'")')
  }else{style.removeProperty('--wall');style.removeProperty('--swatch')}
  if(i!==5)try{localStorage.setItem('inkmas.wall',String(i))}catch{}
  sync();if(dialog.open)dialog.close()
 }
 choices.forEach(([zh,en,colors],i)=>{
  const b=document.createElement('button'),sample=document.createElement('i')
  sample.style.background=colors?'linear-gradient(155deg,'+colors.join(',')+')':'linear-gradient(150deg,#39644e,#10211d)'
  if(i===5)sample.textContent='＋'
  b.append(sample,document.createElement('span'));b.onclick=()=>apply(i);grid.append(b)
 })
 input.onchange=async()=>{
  const file=input.files[0];input.value=''
  if(!file)return
  const token=++request,url=URL.createObjectURL(file)
  try{
   const src=new Image();src.src=url;await src.decode()
   if(token!==request||!dialog.open)return
   const image=document.createElement('canvas'),scale=Math.min(1,2048/Math.max(src.naturalWidth,src.naturalHeight))
   image.width=Math.max(1,Math.round(src.naturalWidth*scale));image.height=Math.max(1,Math.round(src.naturalHeight*scale))
   const ctx=image.getContext('2d');ctx.fillStyle='#132823';ctx.fillRect(0,0,image.width,image.height);ctx.drawImage(src,0,0,image.width,image.height)
   local={image,url:image.toDataURL('image/jpeg',.94)};apply(5)
  }catch{el('backdrop-info').textContent=tr('图片读取失败，请换一张。','Could not read this image.')}
  finally{URL.revokeObjectURL(url)}
 }
 el('backdrop-open').onclick=()=>{sync();dialog.showModal()}
 el('backdrop-close').onclick=()=>dialog.close()
 el('wall-load').onclick=()=>input.click()
 el('language').addEventListener('click',sync)
 let saved=0
 try{saved=Number(localStorage.getItem('inkmas.wall'))}catch{}
 apply([1,2,3,4].includes(saved)?saved:0)
}
installBackdrops()

// Keep photo framing local to the dialog. OrbitControls handles pinch and wheel.
function photoZoom(world){
 const orbit=world.orbit,initial=orbit.getDistance(),oldMax=orbit.maxDistance
 const bar=document.getElementById('photo-zoom'),[minus,slider,plus,reset]=bar.children
 const zh=L1==='zh'
 orbit.maxDistance=Math.max(oldMax,initial*2,C1*10)
 slider.min=initial/orbit.maxDistance
 slider.max=initial/orbit.minDistance
 ;[zh?'缩小':'Zoom out',zh?'取景缩放':'Photo zoom',zh?'放大':'Zoom in',zh?'恢复初始倍率':'Reset zoom'].forEach((name,i)=>bar.children[i].setAttribute('aria-label',name))
 function sync(){
  const scale=initial/orbit.getDistance()
  slider.value=scale
  reset.textContent=scale.toFixed(2)+'×'
  minus.disabled=scale<=+slider.min+.0001
  plus.disabled=scale>=+slider.max-.0001
 }
 function set(scale){
  const distance=U.clamp(initial/scale,orbit.minDistance,orbit.maxDistance)
  world.camera.position.sub(orbit.target).setLength(distance).add(orbit.target)
  orbit.update();sync()
 }
 slider.oninput=()=>set(+slider.value)
 minus.onclick=()=>set(+slider.value/1.15)
 plus.onclick=()=>set(+slider.value*1.15)
 reset.onclick=()=>set(1)
 const previous=world.camera.position.clone(),target=orbit.target.clone()
 function changed(){
  sync()
  if(previous.distanceToSquared(world.camera.position)+target.distanceToSquared(orbit.target)<1e-8)return
  previous.copy(world.camera.position);target.copy(orbit.target)
  document.getElementById('photo-sheet').dispatchEvent(new Event('framingchange'))
 }
 orbit.addEventListener('change',changed)
 sync()
 return ()=>{
  orbit.removeEventListener('change',changed)
  orbit.maxDistance=oldMax
  slider.oninput=minus.onclick=plus.onclick=reset.onclick=null
 }
}

// The star shares the tree's single tap. Only defer taps on the star.
function starHit(w,x,y){
 const r=w.canvas.getBoundingClientRect()
 const tip=w.miniature.group.localToWorld(new K(...w.miniature.layout.star))
 const dist=tip.distanceTo(w.camera.position)
 tip.project(w.camera)
 return tip.z<1&&Math.hypot(x-r.left-r.width*(1+tip.x)/2,y-r.top-r.height*(1-tip.y)/2)<Math.max(21,.17*r.height*w.camera.projectionMatrix.elements[5]/(2*dist))
}
function tapStar(w,sound){
 if(!w.starTimer){
  w.starTimer=setTimeout(()=>{
   w.starTimer=null
   if(!w.photoMode&&!w.mist?.active&&!document.hidden)toggleGarland(w)
  },370)
  return
 }
 clearTimeout(w.starTimer);w.starTimer=null
 launchFireworks(w)
 selectMove(w,'look')
 sound.chime('tap')
}
function launchFireworks(w,gift=false){
 const show=w.fireworks??=buildFireworks(w)
 show.visible=true
 const u=show.material.uniforms
 u.giftShow.value=Number(gift)
 u.age.value=0
 u.calm.value=w.snow.reduced?1:0
 u.ink.value.copy(hairTint(w.poses?.vrm))
}
const inkTints=new WeakMap()
function hairTint(vrm){
 if(!vrm)return new K(.25,.8,1)
 if(inkTints.has(vrm))return inkTints.get(vrm)
 const tint=new K(.25,.8,1)
 let best=0
 const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
 vrm.scene.traverse(node=>{
  if(!node.isMesh)return
  for(const m of [].concat(node.material||[])){
   if(!/hair|teamcolor|髪|发型/i.test(node.name+' '+m.name))continue
   const img=m.map?.image
   let data
   if(img?.width){
    try{ctx.clearRect(0,0,32,32);ctx.drawImage(img,0,0,32,32);data=ctx.getImageData(0,0,32,32).data}catch{}
   }
   data??=[255,255,255,255]
   let r=0,g=0,b=0,sum=0
   for(let i=0;i<data.length;i+=4){
    const a=data[i]*(m.color?.r??1),c=data[i+1]*(m.color?.g??1),d=data[i+2]*(m.color?.b??1)
    const weight=(Math.max(a,c,d)-Math.min(a,c,d))*data[i+3]/255
    r+=a*weight;g+=c*weight;b+=d*weight;sum+=weight
   }
   const score=sum/data.length
   if(score>best){best=score;tint.set(r,g,b).multiplyScalar(1/Math.max(r,g,b))}
  }
 })
 tint.x**=3;tint.y**=3;tint.z**=3
 inkTints.set(vrm,tint)
 return tint
}
function buildFireworks(w){
 const geo=new Dr(),pos=[],params=[],tones=[]
 // Timed volleys, each with a rising comet and tapered trails.
 for(const [x,y,z,delay,hue] of [[.39,2.53,.08,.2,0],[-.54,2.74,.24,1.32,1],[.84,2.29,.15,2.38,1],[-.18,2.62,.4,3.24,0],[.5,2.63,.13,3.73,1]]){
  for(let i=-1;i<48;i++){
   const angle=i*2.39996,span=i<0?-1:i%3===0?.56:.29+Math.random()*.23
   for(let j=0;j<9;j++){
    pos.push(x,y,z)
    params.push(delay,angle,span,j)
    tones.push(hue)
   }
  }
 }
 geo.setAttribute('position',new X(new Float32Array(pos),3))
 geo.setAttribute('flight',new X(new Float32Array(params),4))
 geo.setAttribute('tone',new X(new Float32Array(tones),1))
 const points=new Xi(geo,new zo({
  transparent:true,depthWrite:false,blending:2,premultipliedAlpha:true,
  uniforms:{starOrigin:{value:new K(...w.miniature.layout.star)},giftShow:{value:0},age:{value:0},pixels:{value:1},calm:{value:0},ink:{value:new K()}},
  vertexShader:`
   attribute vec4 flight;
   attribute float tone;
   uniform float age,pixels,calm,giftShow;
   uniform vec3 ink,starOrigin;
   varying vec3 glow;
   void main(){
    float j=flight.w, a=flight.y, span=flight.z;
    float t=age-flight.x-j*.019;
    float f=exp(-j*.27);
    vec3 p=position;
    if(giftShow>.5){
     p.x=sign(p.x)*1.18;
     p.y=2.14+.14*sin(flight.x*4.);
    }
    if(span<0.){
     if(t<0.||t>.63||calm>.5)f=0.;
     p=mix(mix(starOrigin,vec3(0.,1.18,.8),giftShow),p,clamp(t/.63,0.,1.));
     p.y+=.34*sin(clamp(t/.63,0.,1.)*3.14159);
    }else{
     t-=.63;
     if(t<0.||t>1.65)f=0.;
     t=clamp(t,0.,1.65);
     float radius=span*(1.-exp(-3.5*t));
     if(calm>.5){radius=span*.78;f*=j<.5?smoothstep(0.,.45,t):0.;}
     radius*=(1.-j*.048)*(1.-.29*giftShow);
     p+=radius*vec3(cos(a),sin(a),.42*sin(a*4.));
     p.y-=.29*t*t*(1.-calm);
     f*=(1.-smoothstep(.63,1.65,t))*(.81+.19*cos(a*7.+t*13.*(1.-calm)));
    }
    vec4 v=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*v;
    gl_PointSize=clamp((.026+.095*f)*pixels*projectionMatrix[1][1]/(-2.*v.z),2.,96.);
    glow=mix(vec3(1.,.64,.18),ink,tone)*f;
   }`,
  fragmentShader:`
   varying vec3 glow;
   void main(){
    float r=length(gl_PointCoord-.5)*2.;
    float k=exp(-4.8*r)*(1.-smoothstep(.72,1.,r));
    gl_FragColor=vec4(glow*(k*1.25+.9*(1.-smoothstep(.055,.20,r))),0.);
   }`
 }))
 points.frustumCulled=false;points.raycast=()=>{};points.renderOrder=4
 w.scene.add(points)
 return points
}
function stepFireworks(w,dt){
 const show=w.fireworks
 if(!show?.visible||w.photoFrozen)return
 const u=show.material.uniforms
 u.age.value+=dt
 if(u.age.value>6.2)show.visible=false
}

// Advance only during visible animation frames, never catch up after a hidden tab.
// Give a scheduled visit a clear approach; ordinary walks fill the gaps.
function planActivity(w,options){
 const p=w.poses,nav=p?.navigation
 if(!nav||p.stroll||p.manualPose||p.blend||p.queued||p.action!=='idle')return false
 const {offsetX,offsetZ}=nav
 nav.walksBeforeVisit??=Math.random()<.7?0:1
 const {walk=true,scene=true}=options||{}
 if(scene&&(!walk||!nav.walksBeforeVisit)&&!w.snow.reduced&&!w.starTimer&&!p.egg){
  nav.azimuth=w.orbit.getAzimuthalAngle()
  const stop=chooseVisitTarget(nav,p.initialX-offsetX,p.initialZ-offsetZ,w.garlandOn)
  if(stop&&planVisit(w,stop))return true
 }
 if(!walk||!planStroll(p))return false
 nav.walksBeforeVisit=Math.max(0,nav.walksBeforeVisit-1)
 return true
}

function planVisit(w,stop,direct=false){
 const p=w.poses,nav=p.navigation
 if(!planStroll(p,{x:stop.x+nav.offsetX,z:stop.z+nav.offsetZ}))return false
 const yaw=stop.yaw*(stop.kind==='pickup'||stop.id==='front'?1:.83)
 const s=p.stroll,delta=yaw-s.yaw
 const angle=Math.atan2(Math.sin(delta),Math.cos(delta))
 s.direct=direct
 s.visit={world:w,id:stop.id,kind:stop.kind,yaw,headYaw:stop.yaw-yaw,angle,arrival:.3*Math.ceil(Math.abs(angle)/.72)}
 nav.walksBeforeVisit=1+Math.floor(Math.random()*2)
 return true
}
// Both menus share the same choices. These visits own the walk and the return.
function frontMoves(){return ['meet','peer','hello','highFive']}
function selectableMoves(){return [...Bd,'unwrap',...frontMoves()]}
function appendMoveButton(button,key){
 const list=document.getElementById('action-list')
 if(!frontMoves().includes(key))return list.append(button)
 let group=list.querySelector('.front-moves')
 if(!group){
  group=document.createElement('div')
  group.className='front-moves'
  list.append(group)
 }
 group.append(button)
}
function frontAction(p){
 const visit=p?.stroll?.visit
 return p?.pendingFront||(visit?.id==='front'?visit.kind:null)
}
function requestFront(w,kind,replay=false){
 const p=w.poses
 if(!p?.navigation||w.photoFrozen||w.mist?.active||(!replay&&frontAction(p)))return
 // Stand up and finish the pose transition before starting the approach.
 selectMove(w,'idle',false,'left',true)
 p.pendingFront=kind
 if(!w.companion){
  p.roam??={wait:10,first:false}
  p.roam.away=true
 }
 w.onActionChange?.()
}
function approachFront(w){
 const p=w.poses
 if(p.blend||w.photoFrozen||document.hidden)return
 const kind=p.pendingFront
 p.pendingFront=null
 const {layout,offsetX,offsetZ}=p.navigation
 const x=p.initialX-offsetX,z=p.initialZ-offsetZ
 const stop=frontStop(layout,x,z,w.orbit.getAzimuthalAngle())
 if(stop&&planVisit(w,{...stop,id:'front',kind},true)){
  const s=p.stroll
  s.visit.fromPhoto=w.photoMode
  // Replaying at the glass should not make the character march in place.
  if(Math.hypot(x-stop.x,z-stop.z)<.025)s.time=s.turns*.30+s.steps*.39
 }
 w.onActionChange?.()
}
function requestGreenGift(w){
 const p=w.poses
 if(!p?.navigation||p.pendingGift||p.stroll?.direct||w.parcel||w.photoMode||w.mist?.active)return
 selectMove(w,'idle',false,'left',true)
 p.pendingGift=true
 if(!w.companion){
  p.roam??={wait:10,first:false}
  p.roam.away=true
 }
}
function approachGreenGift(w){
 const p=w.poses
 if(p.blend||p.stroll)return
 p.pendingGift=false
 const {layout,home,offsetX,offsetZ}=p.navigation
 const stop=sceneStop(layout,'giftRight')
 if(!stop)return
 const x=p.initialX-offsetX,z=p.initialZ-offsetZ
 if(scenePathClear(layout.floor,x,z,stop.x,stop.z)){
  planVisit(w,{...stop,id:'giftRight',kind:'pickup'},true)
 }else if(scenePathClear(layout.floor,x,z,layout.spawn.x,layout.spawn.z)&&planStroll(p,home)){
  p.pendingGift=p.stroll.direct=true
 }
}
// The seat uses the normal sit animation, including its one-second rise.
// Estimate the thickness beneath the thigh from hip spacing, then tilt the
// extended legs to keep the heels on the sloping snow.
function groundSnowSeat(p,s,w){
 const v=s.visit
 if(!v.support){
  const joint=k=>p.bones.get(k).node.getWorldPosition(new K())
  const left=joint('leftUpperLeg'),right=joint('rightUpperLeg')
  const hips=p.vrm.humanoid.getNormalizedBoneNode('hips')?.getWorldPosition(new K())
  const width=left.distanceTo(right)
  const drop=hips?Math.max(0,hips.y-left.y):0
  const lift=U.clamp(width*.61-drop*.55,.015,s.length*.34)
  const heel=U.clamp(.039*s.length+.25*drop,.012,.047)
  v.support={lift,tilt:Math.asin(U.clamp((lift-heel)/s.length,-.3,.4))}
 }
 const {lift,tilt}=v.support
 p.placement.position.y+=lift*w
 for(const side of ['left','right']){
  p.bones.get(side+'UpperLeg').node.rotateX(tilt*w)
  p.bones.get(side+'Foot').node.rotateX(-tilt*w)
 }
}
// The three hand effects share one texture but have independent opacity.
function makePalmSnowflake(w,size){
 if(!w.palmFlakeMap){
  w.palmFlakeMap=c1(96,96,c=>{
   c.translate(48,48)
   c.strokeStyle='#fff';c.lineCap='round';c.lineWidth=6
   c.shadowBlur=8;c.shadowColor='#adf0ff'
   c.beginPath()
   for(let i=0;i<6;i++){
    c.moveTo(0,0);c.lineTo(0,37)
    c.moveTo(-10,27);c.lineTo(0,18);c.lineTo(10,27)
    c.rotate(Math.PI/3)
   }
   c.stroke()
  })
 }
 return d1(w.scene,new To(size,size),new Hr({map:w.palmFlakeMap,transparent:true,depthWrite:false}),0,0,0)
}

function palmSnowflake(p,v,t,active){
 const w=v.world
 const opacity=Ud((t-1.35)/.55)*Ud((6.95-t)/.85)*active
 if(!opacity){
  if(w.palmSnow)w.palmSnow.visible=false
  return
 }
 w.palmSnow??=makePalmSnowflake(w,.097)
 const flake=w.palmSnow,hand=v.side>0?'left':'right'
 const point=palmPoint(p,hand)
 if(!point){flake.visible=false;return}
 const fall=U.clamp((t-1.35)/4.28,0,1),drift=1-fall
 const target=Ud((t-2.6)/1.65)
 const pos=flake.position
 pos.set(p.initialX+.35*v.side,.52,p.initialZ+.34).lerp(point,target)
 pos.x+=v.side*.21*drift*Math.sin(t*2.34)
 pos.y+=.046+1.06*drift
 pos.z+=.12*drift
 flake.visible=true
 flake.quaternion.copy(w.camera.quaternion)
 flake.rotateZ(2.8*fall)
 flake.scale.setScalar(.25+.75*opacity)
 flake.material.opacity=opacity
}
// Plant the wrist outside the hip. A forward-pointing palm can run
// all the way into the boots on avatars with long fingers.
function seatedArm(p,k,j,weight,catching,stretch){
 if(!weight)return
 const shoulder=p.bones.get(k+'UpperArm')?.node
 const elbow=p.bones.get(k+'LowerArm')?.node
 const wrist=p.bones.get(k+'Hand')?.node
 if(!shoulder||!elbow||!wrist)return
 const a=shoulder.getWorldPosition(new K()),b=elbow.getWorldPosition(new K())
 const length=a.distanceTo(b)+b.distanceTo(wrist.getWorldPosition(new K()))
 if(length<.02)return
 const mitten=!p.vrm.humanoid.getNormalizedBoneNode(k+'MiddleProximal')
 const surface=.028+.143*Math.sqrt(Math.max(0,1-(a.x*a.x+a.z*a.z)/1.83**2))
 const wristHeight=surface+length*(mitten?.166:.196)
 const drop=U.clamp((a.y-wristHeight)/length,.68,.885)
 const spread=Math.sqrt(1-drop*drop)
 const upper=new K(j*spread*.95,-drop,-.2).normalize()
 const lower=new K(j*spread,-drop,.13).normalize()
 const tip=new K(j*.78,-.09,.6).normalize()
 const back=new K(0,1,0)
 const reach=catching||stretch
 if(!reach){
  aimArm(p,k,upper.toArray(),lower.toArray(),tip.toArray(),weight,-Math.PI/2)
  return
 }
 // Lift clear of the snow before turning through thumb-up. Keep the elbow
 // out to the side while the fingers move past the knee.
 const arch=4*reach*(1-reach)
 if(catching){
  upper.lerp(new K(j*.57,-.32,.77),reach)
  upper.x+=j*.24*arch
  upper.y+=.21*arch
  lower.lerp(new K(j*.02,.39,.92),reach)
  lower.z+=.30*arch
  lower.y+=.21*arch
  lower.x+=j*.19*arch
  tip.lerp(new K(-j*.095,.13,.99),reach)
  tip.y+=.055*arch
 }else{
  upper.lerp(new K(j*.62,.8,.15),reach)
  lower.lerp(new K(j*.19,.96,.22),reach)
  tip.lerp(new K(j*.3,.91,.15),reach)
  upper.x+=j*.46*arch
  lower.x+=j*.52*arch
  tip.x+=j*.51*arch
  back.lerp(new K(0,0,-1),reach)
 }
 upper.normalize();lower.normalize();tip.normalize()
 const axis=new K(j,0,0),x=tip.clone().multiplyScalar(j)
 const z=new K().crossVectors(x,back).normalize()
 const handQ=new G().setFromRotationMatrix(new J().makeBasis(x,new K().crossVectors(z,x),z))
 const localX=new K(1,0,0)
 const roll=catching?-Math.PI*U.clamp((reach-.08)/.91,0,1):0
 handQ.multiply(new G().setFromAxisAngle(localX,roll))
 // Transport the hand frame back up the arm. Share axial rotation across
 // the shoulder and forearm, leaving the wrist free to bend without winding up.
 const upperQ=new G().setFromUnitVectors(axis,upper)
 const foreQ=new G().setFromUnitVectors(axis,lower)
 const neutral=new G().setFromUnitVectors(lower,tip).multiply(foreQ)
 const relative=neutral.invert().multiply(handQ)
 // Unwrap about the intended roll, not zero. The two hands have mirrored
 // X axes, so both follow the same local rotation through the half-turn.
 const offset=2*Math.atan2(relative.x,relative.w)-roll
 const turn=(roll+Math.atan2(Math.sin(offset),Math.cos(offset)))*Ud(reach/.32)
 upperQ.multiply(new G().setFromAxisAngle(localX,turn*.38))
 foreQ.multiply(new G().setFromAxisAngle(localX,turn*.92))
 for(const [node,q] of [[shoulder,upperQ],[elbow,foreQ],[wrist,handQ]]){
  const parent=node.parent.getWorldQuaternion(new G())
  node.quaternion.copy(parent.invert().multiply(q))
 }
 fingers(p,k,catching?.7*reach:reach,false,true)
}
function snowSeatPose(p,s,age){
 const v=s.visit
 if(!v.seated){
  if(age<.32)return
  v.seated=true
  v.until=v.kind==='sitQuiet'?15+15*Math.random():v.kind==='snowWatch'?13:17
  v.side=Math.random()<.5?1:-1
  v.catch=v.kind==='snowWatch'&&Math.random()<.72
  p.play('sit')
  v.world.onActionChange?.()
  return
 }
 if(p.action!=='sit'){
  endStroll(p)
  v.world.onActionChange?.()
  return
 }
 const elapsed=v.time=Math.max(0,age-1.32)
 if(v.wake&&v.fadeAt==null){
  v.fadeAt=elapsed
  // Let a raised palm unwind before rising, even if tapped mid-turn.
  v.fadeDuration=.48+.97*(v.armReach||0)
 }
 const t=v.fadeAt??elapsed
 const fade=v.wake?1-Ud((elapsed-v.fadeAt)/v.fadeDuration):1
 const sit=Ud(p.elapsed)*Ud(Hd.sit-p.elapsed)
 groundSnowSeat(p,s,sit)
 const active=sit*fade
 const sigh=Math.sin(t*1.55)
 const head=p.bones.get('head')?.node,spine=p.bones.get('spine')?.node
 const cue=(a,b,c,d)=>Ud((t-a)/(b-a))*Ud((d-t)/(d-c))*active
 const watching=v.kind==='snowWatch',rest=v.kind==='snowRest'
 const lift=watching?cue(.45,2,7.2,9.6):0
 const palm=v.catch?cue(2.55,4.15,7,8.65):0
 const sleep=rest?cue(.7,2.5,11,12.55):0
 const stretch=rest?cue(12.3,13.75,15,16.65):0
 v.armReach=palm||stretch
 const drift=lift*Math.sin((t-1.7)*1.14)
 const glance=.26*cue(1,2,3.2,4.4)-.32*cue(6,7.3,9,10.5)+.2*cue(11.75,12.7,13.3,14.5)
 const gaze=rest?0:v.side*(watching?.14*lift+.15*palm+.08*drift:glance)
 const nod=rest?(.11*Wd(t,4,5.85)+.16*Wd(t,8.65,10.9))*sleep:0
 v.close=watching?cue(8.3,9.8,11.1,12.4):sleep+stretch
 v.smile=watching?cue(6.7,9,11.4,12.75):stretch
 spine?.rotateX(.018*sigh*active+.22*sleep-.065*stretch)
 spine?.rotateY(gaze*.25)
 head?.rotateX(-.41*lift+.18*palm+.045*drift+.25*sleep+nod-.18*stretch)
 head?.rotateY(gaze)
 head?.rotateZ(-.055*lift+.075*sleep+.012*sigh*active)
 // Keep the palms beside the thighs, even on short-legged avatars.
 for(const j of [-1,1]){
  const k=j>0?'left':'right'
  seatedArm(p,k,j,sit*Ud(sit/.9),j===v.side?palm:0,stretch)
 }
 if(watching){
  if(v.catch)palmSnowflake(p,v,t,active)
  const eyes=faceCache.get(p.vrm.scene)?.eyes
  if(eyes&&!v.world.finger?.following){
   const follow=Ud((t-2.3)/3.35)
   eyes.gaze.value.set(-v.side*(.027*lift+.018*drift),lift*(-.026+.054*follow))
  }
 }
 if(!p.queued&&(t>=v.until||v.wake&&fade===0))p.play('idle')
}
function snowSeatHit(w,x,y){
 if(!w.poses?.stroll?.visit?.seated||w.photoMode||w.mist?.active)return false
 return visibleAvatarAt(w,x,y)
}
function visibleAvatarAt(w,x,y){
 const r=w.canvas.getBoundingClientRect()
 w.ray.setFromCamera(new W(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height),w.camera)
 const hit=w.ray.intersectObjects([w.miniature.group,w.placement],true).find(h=>h.object.visible)
 for(let node=hit?.object;node;node=node.parent)if(node===w.placement)return true
 return false
}

function centreVisitPose(p,s,age){
 const v=s.visit
 v.pitch=0
 p.placement.rotation.y=0
 if(v.kind!=='stretch'){
  if(age>=.25){
   endStroll(p)
   p.play(v.kind,false)
   v.world.onActionChange?.()
  }
  return
 }
 if(age>=4.5){endStroll(p);return}
 const w=v.stretch=Ud((age-.25)/1.12)*Ud((4.5-age)/1.1)
 const reach=Ud((age-.7)/.96)*Ud((4.06-age)/.76)
 const sway=Math.sin((age-1.45)*2.7)*reach
 p.bones.get('spine')?.node.rotateX(-.14*w)
 p.bones.get('spine')?.node.rotateZ(.08*sway)
 p.bones.get('head')?.node.rotateX(-.12*w)
 for(const j of [-1,1]){
  const k=j>0?'left':'right'
  aimArm(p,k,[j*(.96-.44*reach),.08+.79*reach,.21],[j*(.64-.52*reach),.75,.18],[j*.22,.95,.17],w)
  fingers(p,k,w,false,true)
 }
}

// Only the front pane gets brighter. The room switch, roof bulbs and other
// windows use a shared material and must retain their current lighting.
function cabinGlow(w,amount){
 const m=w.miniature
 if(!m.windowGlow&&amount>0){
  const {cabin,windowPoint}=m.layout
  const g=new En()
  g.position.set(windowPoint.x,windowPoint.y,windowPoint.z)
  g.rotation.y=cabin.yaw
  const pane=d1(g,new To(.278,.508),new Hr({color:'#ffbe59',transparent:true,depthWrite:false}),0,0,.009)
  const map=c1(128,128,ctx=>{
   const gradient=ctx.createRadialGradient(64,64,0,64,64,64)
   for(const [r,c] of [[0,'#fff9cc'],[.27,'#ffce6ed9'],[.58,'#ff933451'],[1,'#ff771400']])gradient.addColorStop(r,c)
   ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
  })
  const halo=d1(g,new To(.96,1.18),new Hr({map,transparent:true,blending:2,depthWrite:false}),0,0,.046)
  const reflection=d1(g,new To(.83,1.02),new Hr({map,transparent:true,blending:2,depthWrite:false}),0,m.layout.spawn.y-windowPoint.y+.003,.34)
  reflection.rotation.x=-Math.PI/2
  for(const mesh of [pane,halo,reflection])mesh.raycast=()=>{}
  m.group.add(g)
  m.windowGlow={g,pane,halo,reflection}
 }
 if(!m.windowGlow)return
 const {g,pane,halo,reflection}=m.windowGlow
 g.visible=amount>0
 pane.material.opacity=amount*.87
 halo.material.opacity=amount*.74
 reflection.material.opacity=amount*.48
}
function windowVisitPose(p,s,age){
 const v=s.visit,w=v.world,head=p.bones.get('head')?.node
 const {layout,offsetX,offsetZ}=p.navigation
 const target=layout.windowPoint,bright=v.kind==='warmWindow'
 if(v.pitch==null){
  const height=head?.getWorldPosition(p.footPoint).y??1.3
  const distance=Math.hypot(target.x-s.X+offsetX,target.z-s.Z+offsetZ)
  v.pitch=U.clamp(Math.atan2(height-target.y,distance)*.57,.16,.45)
  v.tilt=Math.random()<.5?-.15:.15
 }
 const leaveAt=bright?5.35:4.35
 const gaze=Ud(age/.76)*Ud((leaveAt-age)/.85)
 const curious=Ud((age-.56)/.78)*Ud((leaveAt-age-.48)/1.05)
 const lift=bright?Ud((age-1.72)/.52)*Ud((3.4-age)/.84):0
 head?.rotateY(v.headYaw*gaze+.045*curious*Math.sin((age-1)*2.25))
 head?.rotateX(v.pitch*gaze-.11*lift)
 head?.rotateZ(v.tilt*curious)
 p.bones.get('spine')?.node.rotateX(.095*curious-.035*lift)
 if(bright) cabinGlow(w,Ud((age-1.45)/.86)*Ud((leaveAt-age)/1.18))
 if(age>=leaveAt)v.returnAt=age
}

// Motion is evaluated facing forward, then rotated as a unit. This also
// keeps the two palms aligned when the avatar bows towards the tree.
function treeVisitPose(p,s,age){
 const v=s.visit,w=v.world
 const {star}=p.navigation.layout
 const head=p.bones.get('head')?.node
 if(v.pitch==null){
  const y=head?.getWorldPosition(p.footPoint).y??1.3
  v.pitch=U.clamp(Math.atan2(star[1]-y,Math.hypot(star[0]-s.X,star[2]-s.Z))*.66,.24,.53)
 }
 if(!v.started&&age>=1.45){
  v.started=true
  if(v.kind==='wish'){
   p.play('wish')
   beginWishLights(w)
   w.wishLights.automatic=true
  }else if(v.kind==='light'&&!w.garlandOn){
   w.garlandOn=true
   syncLamps()
  }
 }
 const wishing=v.kind==='wish'
 const leaveAt=wishing?1.45+Hd.wish+1.5:v.kind==='light'?5.3:3.9
 const rise=Ud(age/.75)*Ud((leaveAt-age)/.8)
 const gaze=wishing?rise*(1-Ud((age-.88)/.57)+Ud((age-1.45-Hd.wish)/.7)):rise
 head?.rotateY(v.headYaw*gaze)
 head?.rotateX(-v.pitch*gaze)
 head?.rotateZ(.055*Math.sin(age*1.7)*gaze)
 p.bones.get('spine')?.node.rotateX(-.055*gaze)
 if(v.kind==='light'){
  const reach=Ud((age-.55)/.9)*Ud((2.85-age)/1.05)
  if(reach>0){
   aimArm(p,'left',[.32,-.39,.86],[-.18,.57,.81],[-.08,.66,.75],reach)
   fingers(p,'left',reach,false,true)
  }
 }
 // The wish animation can advance more slowly than the running clock.
 if(age>=leaveAt&&p.action==='idle')v.returnAt=age
}
// Visits at the rim use the same curved snow surface as the sitting poses.
function frontSnowDrop(p){
 const n=p.navigation,r=Math.hypot(p.initialX-n.offsetX,p.initialZ-n.offsetZ)
 return .059*Ud((r-n.layout.floor.walkRadius)/(n.layout.stops.front.z-n.layout.floor.walkRadius))
}
// Only classify short taps. Keep the original pick result for gaze, petting and drawing.
function tapTarget(w,x,y){
 const hit=w.pick(x,y),p=w.poses
 if((hit!=='avatar'&&hit!=='desk')||!p?.navigation||p.manualPose||w.parcel||w.photoMode||w.mist?.active)return hit
 const bone=name=>p.vrm.humanoid.getNormalizedBoneNode(name)?.getWorldPosition(new K())
 const chest=bone('spine'),head=bone('head')
 if(!chest||!head)return hit
 chest.lerp(head,.34)
 const r=w.canvas.getBoundingClientRect(),cam=w.camera
 const radius=Math.max(12,.075*r.height*cam.projectionMatrix.elements[5]/chest.distanceTo(cam.position))
 chest.project(cam)
 if(Math.hypot(x-r.left-(1+chest.x)*r.width/2,y-r.top-(1-chest.y)*r.height/2)>radius)return hit
 if(hit==='desk'&&(!visibleAvatarAt(w,x,y)||handHit(w,x,y)))return hit
 return 'inviteFront'
}
function palmInteractive(w,v){
 return !w.photoFrozen&&(!w.photoMode||v.fromPhoto)&&!w.mist?.active
}
function frontPalmHit(w,x,y){
 const p=w.poses,v=p?.stroll?.visit
 if(!v?.atGlass||v.stage!=='highFive'||v.returnAt!=null||!palmInteractive(w,v))return false
 const pt=palmPoint(p,v.hand)
 if(!pt)return false
 const rect=w.canvas.getBoundingClientRect()
 const radius=Math.max(23,rect.height*w.camera.projectionMatrix.elements[5]*.078/pt.distanceTo(w.camera.position))
 pt.project(w.camera)
 return pt.z<1&&Math.hypot(x-rect.left-(1+pt.x)*rect.width/2,y-rect.top-(1-pt.y)*rect.height/2)<=radius
}
function tapFrontPalm(w){
 const v=w.poses?.stroll?.visit
 if(!v?.ready||v.hitAt!=null||!palmInteractive(w,v))return
 v.hitAt=v.age
 v.ready=false
}
function makePalmLight(w){
 const map=c1(256,256,c=>{
  c.translate(128,128)
  c.strokeStyle='#fff6b4';c.lineWidth=6
  c.shadowColor='#ffc248';c.shadowBlur=22
  c.beginPath();c.arc(0,0,96,0,Math.PI*2);c.stroke();c.stroke()
 })
 const twinkle=c1(96,96,c=>{
  c.translate(48,48);c.fillStyle='#fff8ca';c.shadowColor='#ffae2c';c.shadowBlur=11
  c.beginPath();c.moveTo(0,-44)
  for(let i=0;i<4;i++){c.quadraticCurveTo(5,-5,44,0);c.rotate(Math.PI/2)}
  c.closePath();c.fill();c.fill()
 })
 const root=new En;w.scene.add(root)
 const sprite=(texture,size)=>{
  const m=d1(root,new To(size,size),new Hr({map:texture,transparent:true,depthWrite:false}),0,0,0)
  m.renderOrder=14
  return m
 }
 return {root,ring:sprite(map,.35),stars:Array.from({length:12},()=>sprite(twinkle,.088))}
}
function hidePalmLight(w){if(w.palmLight)w.palmLight.root.visible=false}
function frontSparkle(w,p,v,impact){
 if(!v.ready&&(impact<0||impact>1.08)){hidePalmLight(w);return}
 const point=palmPoint(p,v.hand)
 if(!point)return
 const {root,ring,stars}=w.palmLight??=makePalmLight(w)
 root.visible=true
 root.position.copy(point)
 root.quaternion.copy(w.camera.quaternion)
 root.translateZ(.10)
 const pulse=Math.sin(v.age*4.6)
 ring.material.opacity=v.ready?.78+.19*pulse:1-Ud(impact/.48)
 ring.scale.setScalar(v.ready?1+.075*pulse:1+1.4*Ud(impact/.48))
 for(let i=0;i<stars.length;i++){
  const m=stars[i]
  m.visible=!v.ready||i<2
  if(!m.visible)continue
  const a=v.ready?v.age*1.5+i*Math.PI:i*2.4+.2
  const t=U.clamp((impact-i*.009)/.96,0,1)
  const r=v.ready?.132+.009*pulse:.05+(.25+.067*(i%4))*(1-(1-t)**3)
  m.position.set(Math.cos(a)*r,Math.sin(a)*r-(v.ready?0:.12*t*t),0)
  m.rotation.z=a*.3+t
  m.scale.setScalar(v.ready?.8:1.42-.76*t)
  m.material.opacity=v.ready?1:1-Ud((t-.32)/.68)
 }
}
function frontVisitPose(p,s,age,dt){
 const v=s.visit,w=v.world,cam=w.camera.position
 const sequence=v.kind==='meet',peer=v.kind==='peer',five=v.kind==='highFive'||sequence
 // Shift the high-five timing, keeping one continuous pose and one hand throughout.
 const helloAt=sequence?2.15:0,reachAt=sequence?4.35:0
 v.stage=sequence?(age<helloAt?'peer':age<reachAt?'hello':'highFive'):v.kind
 if(!v.atGlass){
  v.atGlass=true
  v.pitch=0
  v.axis=v.yaw
  const offset=Math.sin(Math.atan2(cam.x-s.X,cam.z-s.Z)-v.axis)
  v.sign=five&&Math.abs(offset)>.19?-Math.sign(offset):(Math.random()<.5?1:-1)
  v.hand=v.sign>0?'left':'right'
  const joint=name=>p.bones.get(v.hand+name)?.node.getWorldPosition(new K())
  const arm=joint('UpperArm'),elbow=joint('LowerArm'),hand=joint('Hand')
  const mitten=!p.vrm.humanoid.getNormalizedBoneNode(v.hand+'MiddleProximal')
  const length=arm&&elbow&&hand?arm.distanceTo(elbow)+elbow.distanceTo(hand):.36
  // A rounded mitten projects farther than an open hand at an oblique angle.
  const room=C1-Math.hypot(s.X,s.Z)-length-(mitten?.085:.018)
  v.lean=U.clamp(room/Math.max(.6,(arm?.y||1.05)-.17),.04,mitten?.255:.295)
 }
 v.age=age
 const j=v.sign
 const impact=v.hitAt==null?-1:age-v.hitAt
 const end=five?(impact<0?reachAt+7.6:v.hitAt+2.45):peer?5.45:4.8
 const ramp=(a,b)=>Ud((age-a)/(b-a))
 const fade=Ud((end-age)/.85),active=ramp(0,.75)*fade
 const reached=impact>=0
 const bounce=reached?Wd(impact,0,.47):0
 const joy=reached?Ud(impact/.23)*Ud((end-age)/1.02):0
 const observe=sequence?1-ramp(helloAt-.3,helloAt+.65):Number(peer)
 const extend=five?ramp(reachAt+.24,reachAt+1.37):0
 const reach=extend*Ud((end-age-.54)/1.03)
 const waveTime=age-helloAt
 const waveEnd=sequence?2.44:3.46
 const wave=Ud((waveTime-.72)/.58)*Ud((waveEnd-waveTime)/.6)*Math.sin((waveTime-1.25)*7.8)
 const lift=Ud((waveTime-.24)/1.13)
 const raise=peer?0:sequence?lift*Ud((end-age-.54)/1.03):five?reach:lift*Ud((end-age-.48)/.9)
 v.ready=five&&!reached&&age>=reachAt+1.37&&age<end-1.57
 const forward=Math.atan2(cam.x-s.X,cam.z-s.Z)
 const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
 const limit=five?.40:1.48
 const goal=v.axis+U.clamp(wrap(forward-v.axis),-limit,limit)
 v.yaw+=U.clamp(wrap(goal-v.yaw),-dt*1.9,dt*1.9)*active
 const gaze=U.clamp(wrap(forward-v.yaw),-.66,.66)
 const elevation=U.clamp(Math.atan2(cam.y-1.26,Math.hypot(cam.x-s.X,cam.z-s.Z)),-.1,.57)
 const turn=sequence?j*(ramp(.28,1.03)-1.72*ramp(1.27,2.08)+.72*ramp(2.16,2.97)):
  peer?j*(ramp(.55,1.5)-1.84*ramp(2.15,3.08)+.84*ramp(3.98,4.83)):0
 const greeting=sequence?1-extend:Number(!five)
 const lean=(.03+.075*observe)*active*greeting+v.lean*(1-.23*bounce)*reach
 const bow=(.025+.145*observe)*active*greeting+.235*reach
 v.smile=active*(1-.2*observe)
 const blink=blinkEnabled?Math.max(Wd(age,1.56,1.78),Wd(age,1.93,2.15)):0
 v.close=sequence?Math.max(blink,Wd(waveTime,1.15,2.24),joy):peer?blink:five?joy:Wd(age,2.69,4.65)
 // Pose in the forward frame first. Tilt from the ankles, keeping the feet level.
 const root=p.placement
 const pivot=p.restingFootY*root.scale.y
 root.rotation.set(lean,0,0)
 root.position.y=p.initialY-frontSnowDrop(p)+pivot*(1-Math.cos(lean))
 root.position.z=p.initialZ-pivot*Math.sin(lean)
 for(const k of ['left','right'])p.turn(k+'Foot',-lean,0,0)
 p.bones.get('spine')?.node.rotateX(bow)
 const head=p.bones.get('head')?.node
 head?.rotateX(-lean-bow-elevation*active+.087*bounce)
 head?.rotateY(gaze*active+turn*.11)
 head?.rotateZ(turn*.24+j*(.095*raise*greeting+.11*joy))
 if(raise){
  const mix=(a,b)=>U.lerp(a,b,1-greeting)
  const upper=[j*mix(.87,.38),mix(-.28,-.18),mix(.48,.95)]
  const lower=[j*mix(.19,.16),mix(.93,.34),mix(.3,.94)]
  const tip=[j*(.09+.42*wave*greeting),.99,mix(.14,.04)]
  aimArm(p,v.hand,upper,lower,tip,raise)
  fingers(p,v.hand,raise*.9,false,true)
 }
 root.rotateOnWorldAxis(v.up??=new K(0,1,0),v.yaw)
 root.position.x=p.initialX-pivot*Math.sin(lean)*Math.sin(v.yaw)
 root.position.z=p.initialZ-pivot*Math.sin(lean)*Math.cos(v.yaw)
 if(five)frontSparkle(w,p,v,impact)
 if(age>=end){
  hidePalmLight(w)
  v.ready=false
  v.returnAt=age
 }
}

function planStroll(p,destination){
 if(!p.navigation||p.stroll||p.manualPose||p.blend||p.queued||p.action!=='idle')return false
 const target=destination||chooseWalkTarget(p)
 if(!target)return false
 const x=p.initialX,z=p.initialZ
 const legs=[]
 for(const side of ['left','right']){
  const nodes=['UpperLeg','LowerLeg','Foot'].map(k=>p.bones.get(side+k)?.node)
  if(nodes.some(n=>!n))return false
  const [hip,knee,foot]=nodes.map(n=>n.getWorldPosition(new K()))
  const a=hip.distanceTo(knee),b=knee.distanceTo(foot)
  if(Math.min(a,b)<.045)return false
  legs.push({side,a,b})
 }
 const length=Math.min(...legs.map(l=>l.a+l.b))
 const {x:X,z:Z}=target
 const distance=Math.hypot(X-x,Z-z)
 const yaw=Math.atan2(X-x,Z-z),steps=Math.max(3,Math.ceil(distance/(length*.34))+1)
 const turns=Math.ceil(Math.abs(yaw)/.72)
 p.stroll={x,z,X,Z,legs,length,yaw,steps,turns,time:0}
 return true
}
function endStroll(p,keepSeat=false){
 if(!p?.stroll)return
 const v=p.stroll.visit
 p.stroll=null
 if(v?.id==='front'){
  hidePalmLight(v.world)
  v.world.onActionChange?.()
  p.placement.rotation.set(0,0,0)
  p.placement.position.set(p.initialX,p.initialY,p.initialZ)
 }
 if(v?.id==='window')cabinGlow(v.world,0)
 if(v?.seated&&v.world.palmSnow)v.world.palmSnow.visible=false
 if(v?.seated&&keepSeat)return
 if(v?.seated&&p.action==='sit'){
  p.reset()
  v.world.onActionChange?.()
 }
 if(v&&p.action==='wish'){
  finishWish(v.world,false)
  p.reset()
  v.world.onActionChange?.()
 }
 p.placement.rotation.y=0
 for(const side of ['left','right'])for(const k of ['UpperLeg','LowerLeg','Foot'])p.turn(side+k,0,0,0)
}
function animateStroll(p,dt){
 const s=p.stroll
 if(!s)return
 const v=s.visit
 if(!v?.seated&&p.action!=='idle'&&!(v?.started&&v.kind==='wish'&&p.action==='wish')){endStroll(p);return}
 const {legs,length,x,z,X,Z,yaw,steps,turns}=s
 const turnTime=turns*.30,walkTime=steps*.39
 const t=s.time+=Math.min(.09,dt)
 const clamp=v=>Math.min(1,Math.max(0,v)),ease=v=>v*v*(3-2*v)
 const progress=clamp((t-turnTime)/walkTime)
 const after=t-turnTime-walkTime
 let turn=yaw*(turnTime?ease(clamp(t/turnTime)):1)
 let finish=turnTime
 if(v&&after>=0){
  const age=after-v.arrival
  if(age<0)turn+=v.angle*ease(clamp(after/v.arrival))
  else if(v.returnAt==null){
   if(v.pitch==null){
    p.navigation.lastStop=v.id
    p.navigation.lastVisit=v.kind
    if(v.id==='tree')p.navigation.lastTreeAction=v.kind
    if(v.id==='snow')p.navigation.lastSnowAction=v.kind
    if(v.id==='front')p.navigation.lastFrontAction=v.kind
   }
   if(v.id==='snow'){v.pitch=0;snowSeatPose(p,s,age);return}
   if(v.id==='front'){frontVisitPose(p,s,age,dt);return}
   if(v.id==='centre'){centreVisitPose(p,s,age);return}
   if(v.id==='window')windowVisitPose(p,s,age)
   else if(v.id.startsWith('gift'))floorGiftVisit(p,s,age)
   else treeVisitPose(p,s,age)
   p.placement.rotation.y=v.yaw
   return
  }else{
   const duration=.30*Math.max(1,Math.ceil(Math.abs(v.yaw)/.72))
   finish=v.arrival+v.returnAt+duration
   turn=v.yaw*(1-ease(clamp((age-v.returnAt)/duration)))
  }
 }else if(after>=0&&turnTime)turn-=yaw*ease(clamp(after/turnTime))
 p.placement.rotation.y=turn
 const u=progress*steps,step=Math.min(steps-1,Math.floor(u)),f=u-step
 // Start and finish with half strides. The support foot stays at its landing point.
 const stride=Math.hypot(X-x,Z-z)/(steps-1)
 const center=step===0?.5*f*f:step===steps-1?step-.5+f-.5*f*f:u-.5
 const ratio=center/(steps-1)
 p.placement.position.x=p.initialX=progress===1?X:x+(X-x)*ratio
 p.placement.position.z=p.initialZ=progress===1?Z:z+(Z-z)*ratio
 p.placement.position.y-=frontSnowDrop(p)
 const walking=t>=turnTime&&t<turnTime+walkTime
 const beat=walking?u:t<turnTime?t/.30:(after-(v?.returnAt!=null?v.arrival+v.returnAt:0))/.30+steps
 const wave=Math.sin(Math.PI*beat)
 const drop=walking?length*(.009*Math.sin(Math.PI*progress)+.022*Math.cos(Math.PI*f)**2*Math.min(1,u,steps-u)):0
 p.placement.position.y-=drop
 legs.forEach(({side,a,b},i)=>{
  const swing=(i? -1:1)*wave
  const landing=step%2===i?Math.max(0,step-1)+(step===0||step===steps-1?1:2)*ease(f):step
  const forward=walking?(landing-center)*stride:0
  const down=a+b-drop-length*(walking?.128:.076)*Math.max(0,swing)**2
  const knee=Math.acos(Math.max(-1,Math.min(1,(down*down+forward*forward-a*a-b*b)/(2*a*b))))
  const thigh=-Math.atan2(forward,down)-Math.atan2(b*Math.sin(knee),a+b*Math.cos(knee))
  p.turn(side+'UpperLeg',thigh,0,0)
  p.turn(side+'LowerLeg',knee,0,0)
  p.turn(side+'Foot',-thigh-knee,0,0)
  const arm=p.bones.get(side+'UpperArm')?.node
  if(arm)arm.quaternion.premultiply(p.rotation.setFromAxisAngle(s.axis??=new K(1,0,0),walking?forward/length*.94:0))
 })
 if(after>=finish&&(!v||v.returnAt!=null)){
  endStroll(p)
  if(v?.id==='window'||v?.id==='front'||v?.kind==='inspect'){
   const {layout,home,offsetX,offsetZ}=p.navigation
   if(scenePathClear(layout.floor,X-offsetX,Z-offsetZ,layout.spawn.x,layout.spawn.z)&&planStroll(p,home))p.stroll.direct=s.direct
  }
 }
}
// Both modes return to the same model-specific origin before editing.
function returnToSpawn(p){
 p.pendingFront=null
 p.pendingGift=false
 endStroll(p)
 const {x,z}=p.navigation.home
 p.placement.position.x=p.initialX=x
 p.placement.position.z=p.initialZ=z
}
const roamKey='inkmas.autoWalk'
let roamOn=true
try{roamOn=localStorage.getItem(roamKey)!=='off'}catch{}
function parkRoam(p,home=false){
 if(!home&&(p?.stroll?.visit?.seated||p?.stroll?.visit?.atGlass))return
 if(p){p.pendingGift=false;p.pendingFront=null}
 stopPickup(p?.pickupWorld)
 const d=p?.roam
 if(!d)return
 d.wait=10
 if(d.away){
  if(home){returnToSpawn(p);d.away=false}
  else endStroll(p)
 }
}
function roamStep(w,dt){
 const p=w.poses
 if(!p||document.hidden)return
 if(w.photoMode&&p.stroll?.direct)return
 const d=p.roam??={wait:6,first:p.action==='sit'}
 if((!p.stroll?.direct&&(!roamOn||w.snow.reduced||w.finger))||w.photoMode||p.manualPose||w.parcel||w.mist?.active||p.egg||document.querySelector('dialog[open]')){
  if(p.stroll)parkRoam(p)
  return
 }
 if(p.stroll||p.blend||p.queued||!(p.action==='idle'||(d.first&&p.action==='sit')))return
 d.wait-=Math.min(.2,dt)
 if(d.wait>0)return
 if(p.action==='sit'){
  d.first=false
  selectMove(w,'idle')
  d.wait=1
  return
 }
 d.first=false
 if(planActivity(w))d.away=true
 d.wait=10+Math.random()*12
}
if(U1){
 document.addEventListener('click',e=>{
  const v=U1.poses?.stroll?.visit
  if((v?.seated||v?.atGlass)&&e.target.closest?.('#camera-open'))return
  if(!U1.companion&&!U1.duo&&e.target.closest?.('#camera-open,#desk-open,#pose-open,#reset,#draw-full'))parkRoam(U1.poses,true)
 },true)
 window.addEventListener('pointerdown',e=>{
  const p=U1.poses
  if((e.target===U1.canvas||U1.photoMode)&&(p?.pendingFront||p?.pendingGift||p?.stroll?.direct||U1.parcel?.pickup?.direct))return
  if(!U1.companion&&!U1.duo)parkRoam(p)
 },true)
}
// The desk owns a separate schedule. Explicit invitations always go first.
const deskRates={quiet:[60,120],normal:[20,45],lively:[8,20]}
function deskPreferences(raw){
 const out={rate:Object.hasOwn(deskRates,raw?.rate)?raw.rate:'normal'}
 for(const key of ['walk','motion','scene'])out[key]=raw?.[key]!==false
 return out
}
function deskInterval(d,random=Math.random){
 const [low,high]=deskRates[d.behavior.rate]
 const scale=d.session==='focus'?1.75:d.session==='rest'?.65:1
 return (low+(high-low)*random())*scale
}
function rescheduleDesk(d,session){
 if(d.session===session)return
 d.session=session
 d.remaining=deskInterval(d)
}
function deskActivity(w,d){
 const {walk,motion,scene}=d.behavior
 const p=w.poses
 if(!walk&&!motion&&!scene)return
 const focus=d.session==='focus'
 if(p.action==='sit'){
  // Rising is preparation for the next activity, not an extra random action.
  selectMove(w,'idle')
  d.remaining=1.15
  return
 }
 if(p.action!=='idle')return
 const gesture=motion&&(focus||d.afterWalk||(!walk&&!scene))
 if(!gesture&&(scene||walk)&&planActivity(w,d.behavior)){
  d.afterWalk=true
  return
 }
 if(!motion)return
 d.afterWalk=false
 const choices=(focus?['look','sit']:['look','wave','tilt','nod','sit']).filter(m=>m!==d.last)
 const move=choices[Math.floor(Math.random()*choices.length)]
 d.last=move
 selectMove(w,move)
}
function companionStep(w,dt){
 if(w.duo)return
 if(w.poses?.pendingFront)return approachFront(w)
 if(w.poses?.pendingGift&&!document.hidden){
  if(w.photoMode||w.mist?.active||w.parcel||document.querySelector('dialog[open]'))w.poses.pendingGift=false
  else return approachGreenGift(w)
 }
 if(!w.companion)return roamStep(w,dt)
 const d=w.companion,p=w.poses
 if(document.hidden||!p||w.parcel||p.stroll||p.blend||p.queued||d.editing)return
 d.remaining-=Math.min(.25,dt)
 if(d.remaining>0||!['sit','idle'].includes(p.action))return
 d.remaining=deskInterval(d)
 deskActivity(w,d)
}
function installCompanion(w){
 const el=id=>document.getElementById(id)
 const open=el('desk-open'),bar=el('desk-tools'),power=el('desk-power'),exit=el('desk-exit')
 const page=document.documentElement
 const awake=el('desk-awake')
 const canWake=!!navigator.wakeLock?.request
 awake.hidden=!canWake
 bar.classList.toggle('awake-capable',canWake)
 async function syncWake(d){
  if(!d||d!==w.companion||!d.wantWake||d.lock||d.pending||document.hidden)return
  d.pending=true
  try{
   const lock=await navigator.wakeLock.request('screen')
   if(d!==w.companion||!d.wantWake){await lock.release();return}
   d.lock=lock
   lock.addEventListener('release',()=>{
    if(d.lock!==lock)return
    d.lock=null
    if(!document.hidden)d.wantWake=false
    labels()
   })
  }catch{
   d.wantWake=false
   if(w.companion===d){d.denied=true;reveal()}
  }finally{d.pending=false;labels()}
 }
 function releaseWake(d){
  d.wantWake=false
  d.lock?.release().catch(()=>{})
  d.lock=null
 }
 awake.onclick=()=>{
  const d=w.companion
  if(!d)return
  if(d.wantWake)releaseWake(d)
  else{d.denied=false;d.wantWake=true;syncWake(d)}
  labels();reveal()
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncWake(w.companion)})
 const btn=id=>el('desk-'+id), tr=(zh,en)=>L1==='zh'?zh:en
 const settings=btn('settings'),panel=btn('panel')
 let prefs={}
 try{prefs=JSON.parse(localStorage.getItem('inkmas.desk.v1'))||{}}catch{}
 const behavior=deskPreferences(prefs.behavior)
 const behaviorPanel=btn('behavior-panel')
 function syncBehavior(){
  const names={quiet:tr('安静','Quiet'),normal:tr('正常','Normal'),lively:tr('活泼','Lively')}
  const allOff=!behavior.walk&&!behavior.motion&&!behavior.scene
  btn('behavior').textContent=tr('陪伴行为','Behavior')+' · '+(allOff?tr('仅手动','Manual'):names[behavior.rate])
  btn('behavior-title').textContent=tr('陪伴行为','Companion behavior')
  btn('behavior-done').textContent=tr('完成','Done')
  btn('rate-title').textContent=tr('活跃程度','Activity level')
  for(const key of Object.keys(names)){
   const control=btn('rate-'+key)
   control.textContent=names[key]
   control.setAttribute('aria-pressed',String(behavior.rate===key))
   control.disabled=allOff
  }
  const [lo,hi]=deskRates[behavior.rate]
  btn('rate-note').textContent=allOff?tr('只保留手动互动和待机小动作','Manual interactions and idle motion only'):tr('通常每隔 '+lo+'～'+hi+' 秒活动一次','Usually every '+lo+'–'+hi+' seconds')
  const rows={
   walk:[tr('自由走动','Free roaming'),tr('在雪地上随意散步','Wander in the snow')],
   motion:[tr('随机动作','Random poses'),tr('原地挥手、看雪或坐下','Wave, watch snow or sit in place')],
   scene:[tr('场景互动','Scene visits'),tr('主动走到树旁、礼盒或玻璃前','Walk over to the tree, gifts or glass')]
  }
  for(const [key,[name,hint]] of Object.entries(rows)){
   btn(key).checked=behavior[key]
   btn(key+'-title').textContent=name
   btn(key+'-hint').textContent=hint
  }
  btn('behavior-note').textContent=volatile?tr('浏览器未允许保存，本次有效','Storage unavailable · session only'):tr('自动保存 · 专注时减少活动，休息时更活跃','Auto-saved · Less active during focus, livelier on breaks')
 }
 function changeBehavior(key,value){
  behavior[key]=value
  persist()
  const d=w.companion
  if(d)d.remaining=deskInterval(d)
  syncBehavior()
 }
 for(const key of ['walk','motion','scene'])btn(key).onchange=e=>changeBehavior(key,e.target.checked)
 for(const key of Object.keys(deskRates))btn('rate-'+key).onclick=()=>changeBehavior('rate',key)
 btn('behavior').onclick=()=>{
  clearTimeout(hideTimer)
  w.companion.editing=true
  syncBehavior()
  behaviorPanel.showModal()
 }
 btn('behavior-done').onclick=()=>behaviorPanel.close()
 behaviorPanel.onclose=()=>{
  if(!w.companion)return
  w.companion.editing=false
  reveal()
 }
 const valid=n=>Number.isInteger(n)&&n>=1&&n<=180
 const durations=[valid(prefs.focus)?prefs.focus:25,valid(prefs.rest)?prefs.rest:5]
 let last=prefs.last,count=Number.isInteger(prefs.count)?prefs.count:0,volatile=false
 function persist(){
  try{localStorage.setItem('inkmas.desk.v1',JSON.stringify({focus:durations[0],rest:durations[1],last,count,behavior}))}catch{volatile=true}
 }
 function day(date){return Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000}
 let phase=0,left=durations[0]*60000,end=0,ticker,notice='',timer=false
 const pad=n=>String(n).padStart(2,'0')
 const landscape=matchMedia('(orientation: landscape)')
 landscape.addEventListener('change',draw)
 function draw(){
  if(!w.companion)return
  const now=new Date(),today=day(now)
  if(end&&!document.hidden){
   left=Math.max(0,end-Date.now())
   if(!left){
    end=0
    if(!phase){
     stopPickup(w)
     if(w.poses&&!w.parcel){endStroll(w.poses);selectMove(w,'cheer');w.companion.remaining=12}
     if(!w.garlandOn)toggleGarland(w)
    }
    notice=phase?tr('休息结束','Break complete'):tr('专注完成','Focus complete')
    phase=1-phase;left=durations[phase]*60000
    timer=true;reveal()
   }
  }
  rescheduleDesk(w.companion,end?(phase?'rest':'focus'):null)
  const sec=Math.ceil(left/1000),mode=phase?tr('休息','Break'):tr('专注','Focus')
  function label(id,value){if(btn(id).textContent!==value)btn(id).textContent=value}
  const wide=landscape.matches
  const countdown=pad(Math.floor(sec/60))+':'+pad(sec%60)
  const state=(notice?notice+' · ':'')+mode+(end?tr('中',' in progress'):left<durations[phase]*60000?tr('已暂停',' paused'):tr('待开始',' ready'))
  label('digits',timer&&!wide?countdown:pad(now.getHours())+':'+pad(now.getMinutes()))
  label('date',timer&&!wide?state:now.toLocaleDateString(tr('zh-CN','en-US'),{month:'short',day:'numeric',weekday:'long'}))
  label('countdown',countdown)
  label('status',state)
  btn('mode').hidden=wide
  label('mode',timer?tr('时钟','Clock'):tr('番茄钟','Timer'))
  label('run',end?tr('暂停','Pause'):left<durations[phase]*60000?tr('继续','Resume'):tr('开始','Start ')+mode)
  label('reset',tr('重置','Reset'))
  label('edit',tr('自定义时长','Duration'))
  label('hide',tr('沉浸','Hide'))
  label('check',(last===today?tr('已打卡','Checked in'):tr('打卡','Check in'))+' · '+(last===today||last===today-1?count:0)+tr(' 天','d')+(volatile?' *':''))
  btn('check').disabled=last===today
  panel.hidden=!timer&&!wide
  btn('mode').setAttribute('aria-pressed',timer)
  btn('edit').disabled=!!end
  label('focus-label',tr('专注（1–180 分钟）','Focus (1–180 min)'))
  label('rest-label',tr('休息（1–180 分钟）','Break (1–180 min)'))
  label('confirm',tr('保存并重置','Save & reset'))
  label('cancel',tr('取消','Cancel'))
  if(volatile)label('hint',tr('浏览器禁止保存，打卡仅本次有效','Storage unavailable · session only'))
 }
 btn('check').onclick=()=>{
  const today=day(new Date())
  if(last!==today){count=last===today-1?count+1:1;last=today;persist()}
  draw();reveal()
 }
 btn('mode').onclick=()=>{timer=!timer;settings.hidden=true;draw();reveal()}
 btn('hide').onclick=()=>{bar.hidden=true;settings.hidden=true}
 btn('run').onclick=()=>{
  timer=true
  if(end){draw();end=0}
  else{notice='';end=Date.now()+left}
  draw();reveal()
 }
 function reset(){phase=0;end=0;left=durations[0]*60000;notice='';settings.hidden=true;draw();reveal()}
 btn('reset').onclick=reset
 btn('edit').onclick=()=>{
  timer=true;draw()
  btn('focus').value=durations[0];btn('rest').value=durations[1]
  settings.hidden=false;clearTimeout(hideTimer)
 }
 btn('cancel').onclick=()=>{settings.hidden=true;reveal()}
 settings.onsubmit=e=>{
  e.preventDefault()
  durations[0]=btn('focus').valueAsNumber;durations[1]=btn('rest').valueAsNumber
  persist();reset()
 }
 document.addEventListener('visibilitychange',draw)
 let hideTimer,eco=true
 try{eco=localStorage.getItem('inkmas.desk.eco')!=='off'}catch{}
 function labels(){
  syncBehavior()
  const zh=L1==='zh'
  open.textContent=zh?'陪伴':'Companion'
  power.textContent=zh?'省电 · '+(eco?'开':'关'):'Eco · '+(eco?'On':'Off')
  power.setAttribute('aria-pressed',String(eco))
  const on=!!w.companion?.lock
  awake.textContent=zh?'常亮 · '+(on?'开':'关'):'Awake · '+(on?'On':'Off')
  awake.setAttribute('aria-pressed',String(on))
  exit.textContent=zh?'退出陪伴':'Exit'
  el('desk-hint').textContent=w.companion?.denied?(zh?'浏览器未允许常亮':'Screen wake lock unavailable'):zh?'轻点画面显示工具栏':'Tap to show controls'
 }
 labels()
 el('language').addEventListener('click',()=>queueMicrotask(labels))
 function reveal(){
  clearTimeout(hideTimer)
  bar.hidden=false
  hideTimer=setTimeout(()=>{if(!behaviorPanel.open&&settings.hidden&&(!bar.matches(':focus-within')||!bar.querySelector(':focus-visible')))bar.hidden=true},4200)
 }
 function applyPower(){
  w.companion.eco=eco
  w.quality(eco?1:w.companion.quality)
  labels()
 }
 power.onclick=()=>{
  eco=!eco
  try{localStorage.setItem('inkmas.desk.eco',eco?'on':'off')}catch{}
  applyPower();reveal()
 }
 open.onclick=()=>{
  if(w.companion||w.photoMode||w.mist?.active)return
  const p=w.poses,o=w.orbit
  clearTimeout(w.starTimer);w.starTimer=null
  w.companion={quality:w.pixelCap,position:w.camera.position.clone(),target:o.target.clone(),max:o.maxDistance,
   auto:w.framing,scroll:scrollY,resting:p?.action==='sit',behavior,session:null,reveal,owns:false}
  w.companion.remaining=deskInterval(w.companion)
  if(p?.repeatWave&&!w.parcel)selectMove(w,'idle')
  page.classList.add('desk')
  w.framing=true;applyPower();w.reset();draw();ticker=setInterval(draw,500);reveal()
  if(document.fullscreenEnabled&&!document.fullscreenElement&&page.requestFullscreen)
   page.requestFullscreen({navigationUI:'hide'}).catch(()=>{})
 }
 function leave(){
  const d=w.companion
  if(!d)return
  if(behaviorPanel.open)behaviorPanel.close()
  releaseWake(d)
  stopPickup(w)
  if(w.poses?.navigation&&!w.poses.manualPose&&!w.parcel){
   const p=w.poses
   returnToSpawn(p)
   p.blend=null;p.placement.position.y=p.initialY
  }
  if(end)left=Math.max(1,end-Date.now())
  end=0;settings.hidden=true;clearInterval(ticker)
  w.companion=null
  clearTimeout(hideTimer);bar.hidden=true
  page.classList.remove('desk')
  if(d.owns&&document.fullscreenElement===page)document.exitFullscreen().catch(()=>{})
  w.framing=false
  w.quality(d.quality)
  w.orbit.maxDistance=d.max;w.orbit.target.copy(d.target)
  w.camera.position.copy(d.position);w.orbit.update();w.framing=d.auto
  if(w.poses&&!w.parcel&&w.poses.action!==(d.resting?'sit':'idle'))selectMove(w,d.resting?'sit':'idle')
  window.scrollTo(0,d.scroll)
  open.focus({preventScroll:true})
 }
 exit.onclick=leave
 document.addEventListener('fullscreenchange',()=>{
  const d=w.companion
  if(!d)return
  if(document.fullscreenElement===page)d.owns=true
  else if(d.owns)leave()
 })
 window.addEventListener('keydown',e=>{
  if(!w.companion)return
  if(behaviorPanel.open)return
  if(e.key==='Escape'){e.preventDefault();leave()}
  else if(e.key==='Tab'||e.key==='Enter')reveal()
 })
}
if(U1)installCompanion(U1)

// Hidden interactions are layered on the current idle or seated pose.
function eggsReady(w){
 return !w.duo&&w.poses&&!w.poses.stroll?.visit&&!w.poses.manualPose&&!w.photoMode&&!w.parcel&&!w.companion&&!w.mist?.active&&
  !document.hidden&&!document.querySelector('dialog[open]')&&['idle','sit'].includes(w.poses.action)
}
function eggHit(w,x,y){
 const hit=w.pick(x,y)
 if(!['avatar','left','right'].includes(hit))return
 const r=w.canvas.getBoundingClientRect(),cam=w.camera,p=w.poses
 const project=v=>{
  v.project(cam)
  return [r.left+r.width*(1+v.x)/2-x,r.top+r.height*(1-v.y)/2-y]
 }
 const bone=k=>p.vrm.humanoid.getNormalizedBoneNode(k)?.getWorldPosition(new K())
 const head=bone('head')
 if(!head)return
 const unit=r.height*cam.projectionMatrix.elements[5]/(2*head.distanceTo(cam.position))
 if(hit==='avatar'&&project(head)[1]>=-.046*unit)return 'head'
 let closest=Infinity
 for(const side of ['left','right']){
  for(const key of ['Foot','Toes']){
   const point=bone(side+key)
   if(point)closest=Math.min(closest,Math.hypot(...project(point)))
  }
 }
 if(closest>Math.max(10,.135*unit))return
 if(hit!=='avatar'&&Math.hypot(...project(palmPoint(p,hit)))<=closest+1)return
 return 'foot'
}
const eggTimes={pet:2.45,nods:1.85,spin:2.65,nap:7.5}
function startEgg(w,kind,sign=1){
 if(!eggsReady(w))return
 const p=w.poses
 if(kind==='foot'){
  selectMove(w,'jump')
  return
 }
 p.egg={kind,sign,start:p.clock,duration:eggTimes[kind],weight:0}
}
function eggPose(p,reduce){
 const a=p.egg
 if(!a)return
 const s=p.clock-a.start,end=a.duration-s
 if(end<=0||!['idle','sit'].includes(p.action)){p.egg=null;return}
 const nap=a.kind==='nap',w=a.weight=Ud(s/(nap?1.55:.36))*Ud(end/(nap?1.12:.48))
 const amp=w*(reduce?.38:1),head=p.bones.get('head')?.node,spine=p.bones.get('spine')?.node
 if(!head)return
 switch(a.kind){
  case 'pet':
   head.rotateZ(amp*(.23+.055*Math.sin(s*4)))
   head.rotateX(-.11*amp)
   spine?.rotateZ(.055*amp)
   break
  case 'nods':
   head.rotateX(amp*(.10-.235*Math.cos((s-.25)*8.25)))
   spine?.rotateX(.06*amp)
   break
  case 'spin':{
   const sway=a.sign*amp*Math.sin(s*7.3)*Math.exp(-.47*s)
   spine?.rotateZ(.26*sway);head.rotateZ(.46*sway);head.rotateY(-.35*sway)
   break
  }
  case 'nap':
   head.rotateX(amp*(.32+.035*Math.sin(s*2.5)))
   head.rotateZ(.14*amp);spine?.rotateX(.09*amp)
 }
}
function eggFace(p,face){
 const a=p.egg
 if(!a?.weight)return face
 const target={pet:facePlan.wish,nods:facePlan.cheer,spin:[.002,.002,-.014,.16,.016,.016,.04],nap:[.005,.005,.002,0,.002,.002,.1]}[a.kind]
 const from=withEyes(face),to=withEyes(target)
 return from.map((v,i)=>v+(to[i]-v)*a.weight)
}
function installEggs(w){
 const c=w.canvas,ids=new Set()
 let down,headTimer,hold,rest,spin=[],locked=false
 function resetIdle(){
  clearTimeout(rest)
  rest=setTimeout(()=>{
   if(!ids.size&&eggsReady(w))startEgg(w,'nap')
   else resetIdle()
  },60000)
 }
 function wake(){
  const p=w.poses
  if(p?.egg?.kind==='nap')p.egg.start=Math.min(p.egg.start,p.clock-p.egg.duration+.55)
  resetIdle()
 }
 function cancel(){
  clearTimeout(hold);clearTimeout(headTimer);headTimer=null;down=null;spin=[]
 }
 window.addEventListener('pointerdown',e=>{
  wake()
  ids.add(e.pointerId)
  if(ids.size!==1||e.target!==c||e.button!==0||!eggsReady(w)){cancel();return}
  const part=eggHit(w,e.clientX,e.clientY)
  if(part!=='head')cancel()
  const second=!!headTimer
  clearTimeout(headTimer);headTimer=null
  down={id:e.pointerId,x:e.clientX,y:e.clientY,part,second,time:e.timeStamp}
  locked=false
  spin=[{t:e.timeStamp,angle:w.orbit.getAzimuthalAngle()}]
  if(part==='head')hold=setTimeout(()=>{
   if(!down||down.drag||!eggsReady(w))return
   down.pet=true;w.finger=null;startEgg(w,'pet')
  },480)
 },true)
 window.addEventListener('pointermove',e=>{
  if(down?.id!==e.pointerId)return
  down.time=e.timeStamp
  if(down.pet){e.stopImmediatePropagation();return}
  if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>7){down.drag=true;clearTimeout(hold)}
 },true)
 w.orbit.addEventListener('change',()=>{
  if(!down?.drag||locked||!spin.length||!eggsReady(w))return
  const t=down.time,angle=w.orbit.getAzimuthalAngle()
  spin=spin.filter(item=>t-item.t<480)
  spin.push({t,angle})
  const delta=angle-spin[0].angle
  const angleMoved=Math.atan2(Math.sin(delta),Math.cos(delta))
  if(Math.abs(angleMoved)>1.72){locked=true;startEgg(w,'spin',Math.sign(angleMoved))}
 })
 function up(e){
  ids.delete(e.pointerId)
  if(!ids.size)resetIdle()
  if(down?.id!==e.pointerId)return
  const d=down
  down=null;clearTimeout(hold);spin=[]
  if(e.type!=='pointerup'||!d.part||d.drag||Math.hypot(e.clientX-d.x,e.clientY-d.y)>8)return
  e.inkWriting=true
  if(d.pet||!eggsReady(w))return
  if(d.part==='foot')startEgg(w,'foot')
  else if(d.second)startEgg(w,'nods')
  else headTimer=setTimeout(()=>{headTimer=null;if(eggsReady(w))randomReaction(w)},340)
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(name,up,true)
 for(const name of ['wheel','keydown'])window.addEventListener(name,wake,{passive:true})
 function clear(){ids.clear();cancel();clearTimeout(rest);if(w.poses)w.poses.egg=null}
 window.addEventListener('blur',clear)
 window.addEventListener('focus',resetIdle)
 document.addEventListener('visibilitychange',()=>document.hidden?clear():resetIdle())
 resetIdle()
}
if(U1)installEggs(U1)

// Use the actual brass plate texture for both the settings preview and exported photos.
function installBasePlate(world){
 const texture=world.miniature.basePlate
 if(!texture)return
 const get=id=>document.getElementById('plate-'+id)
 const key='inkmas.baseText',input=get('text'),reset=get('reset')
 const canvas=texture.image,ctx=canvas.getContext('2d')
 const blank=document.createElement('canvas')
 blank.width=canvas.width;blank.height=canvas.height
 blank.getContext('2d').drawImage(canvas,0,0)
 get('preview').append(canvas)
 get('edit').hidden=false
 const segmenter=globalThis.Intl?.Segmenter?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null
 let saved=true,composing=false
 function labels(){
  const zh=L1==='zh'
  get('title').textContent=zh?'底座刻字':'Base engraving'
  reset.textContent=zh?'恢复默认':'Reset'
  get('hint').textContent=saved?(zh?'自动保存在本机，留空恢复默认':'Saved locally. Clear to reset.'):(zh?'当前浏览器仅本次有效':'Available for this session only')
 }
 function update(persist){
  const chars=segmenter?Array.from(segmenter.segment(input.value),part=>part.segment):Array.from(input.value)
  if(chars.length>20)input.value=chars.slice(0,20).join('')
  const value=input.value.trim()
  get('count').textContent=Math.min(chars.length,20)+' / 20'
  ctx.drawImage(blank,0,0)
  ctx.save()
  if(value){
   ctx.font='600 46px Georgia, "Noto Serif CJK SC", serif'
   const size=Math.max(20,Math.min(46,Math.floor(46*436/Math.max(1,ctx.measureText(value).width))))
   ctx.font='600 '+size+'px Georgia, "Noto Serif CJK SC", serif'
   const m=ctx.measureText(value)
   ctx.fillText(value,256,44+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2,436)
  }else{
   ctx.font='36px Georgia'
   ctx.fillText('W I N T E R   2 0 2 6',256,57)
  }
  ctx.restore()
  texture.needsUpdate=true
  if(persist){
   try{if(value)localStorage.setItem(key,value);else localStorage.removeItem(key);saved=true}
   catch{saved=false}
  }
  labels()
 }
 try{input.value=localStorage.getItem(key)||''}catch{saved=false}
 input.oncompositionstart=()=>{composing=true}
 input.oncompositionend=()=>{composing=false;update(true)}
 input.oninput=e=>{if(!composing&&!e.isComposing)update(true)}
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!composing)input.blur()}
 reset.onclick=()=>{input.value='';update(true)}
 document.getElementById('language').addEventListener('click',labels)
 update(false)
}
if(U1)installBasePlate(U1)
