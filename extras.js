function randomReaction(world){
 if(!world?.poses)return
 const moves=['cheer','greet','embrace','wave','tilt','jump','nod','touch']
 const choices=moves.filter(k=>k!==world.lastReaction&&k!==world.poses.action)
 const key=choices[Math.floor(Math.random()*choices.length)]
 world.lastReaction=key
 selectMove(world,key)
}

let backdrop=null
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
 const tip=w.miniature.group.localToWorld(new K(-.77,2.395,-.255))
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
  uniforms:{giftShow:{value:0},age:{value:0},pixels:{value:1},calm:{value:0},ink:{value:new K()}},
  vertexShader:`
   attribute vec4 flight;
   attribute float tone;
   uniform float age,pixels,calm,giftShow;
   uniform vec3 ink;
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
     p=mix(mix(vec3(-.77,2.395,-.255),vec3(0.,1.18,.8),giftShow),p,clamp(t/.63,0.,1.));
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
function companionStep(w,dt){
 const d=w.companion
 if(!d||document.hidden||!w.poses||w.parcel)return
 d.remaining-=Math.min(.25,dt)
 if(d.remaining>0)return
 const p=w.poses
 if(p.action==='sit'){
  selectMove(w,'idle')
  d.remaining=6+Math.random()*6
 }else if(p.action==='idle'){
  if(!d.moves.length)d.moves=['look','wave','tilt','nod','sit','look','sit']
  const options=d.moves.filter(m=>m!==d.last)
  const move=options.length?options[Math.floor(Math.random()*options.length)]:d.moves[0]
  d.moves.splice(d.moves.indexOf(move),1)
  d.last=move
  selectMove(w,move)
  d.remaining=move==='sit'?24+Math.random()*22:Hd[move]+9+Math.random()*13
 }else if(p.repeatWave)selectMove(w,'idle')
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
 let hideTimer,eco=true
 try{eco=localStorage.getItem('inkmas.desk.eco')!=='off'}catch{}
 function labels(){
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
  hideTimer=setTimeout(()=>{if(!bar.matches(':focus-within')||!bar.querySelector(':focus-visible'))bar.hidden=true},4200)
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
   auto:w.framing,scroll:scrollY,resting:p?.action==='sit',remaining:5,moves:['look'],reveal,owns:false}
  if(p?.repeatWave&&!w.parcel)selectMove(w,'idle')
  page.classList.add('desk')
  w.framing=true;applyPower();w.reset();reveal()
  if(document.fullscreenEnabled&&!document.fullscreenElement&&page.requestFullscreen)
   page.requestFullscreen({navigationUI:'hide'}).catch(()=>{})
 }
 function leave(){
  const d=w.companion
  if(!d)return
  releaseWake(d)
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
  if(e.key==='Escape'){e.preventDefault();leave()}
  else if(e.key==='Tab'||e.key==='Enter')reveal()
 })
}
if(U1)installCompanion(U1)

// Hidden interactions are layered on the current idle or seated pose.
function eggsReady(w){
 return w.poses&&!w.photoMode&&!w.parcel&&!w.companion&&!w.mist?.active&&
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
