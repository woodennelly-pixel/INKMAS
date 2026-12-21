// Project the fog onto the existing glass mesh. A square in camera space
// keeps strokes registered when the photo aspect or export size changes.
function installMist(world){
 const canvas=world.canvas,tools=document.getElementById('mist-tools')
 const clear=document.getElementById('mist-clear'),done=document.getElementById('mist-done')
 const toggle=document.getElementById('mist-mode'),mapping=document.getElementById('mist-map')
 const mapKey='inkmas.glassMapping'
 try{if(localStorage.getItem(mapKey)==='front')mapping.value='front'}catch{}
 let viewing=false,globeMask,brush
 const width=1536,arc=world.shell.geometry.parameters.thetaLength
 const height=Math.round(width*arc/(2*Math.PI))
 const N=768, contacts=new Set(), ray=new hc(),uv=new W()
 let layer,pen,mask,hold,waiting,stroke,last,start=0,rest=0,prev=0,active=false
 const fit=()=>Math.sqrt(world.camera.position.distanceToSquared(world.orbit.target)-C1*C1)/(C1*2.12)
 function setup(){
  // Keep the screen mask and glass UV atlas in parallel. Switching never resamples the handwriting.
  globeMask=c1(width,height,ctx=>{brush=ctx})
  globeMask.generateMipmaps=false;globeMask.minFilter=globeMask.magFilter
  mask=c1(N,N,ctx=>{pen=ctx})
  mask.generateMipmaps=false;mask.minFilter=mask.magFilter
  const noise=c1(512,512,ctx=>{
   const pixels=ctx.createImageData(512,512)
   for(let i=3;i<pixels.data.length;i+=4)pixels.data[i]=Math.random()*255
   ctx.putImageData(pixels,0,0)
  })
  const material=new zo({transparent:true,depthWrite:false,depthTest:false,
   uniforms:{globeWipe:{value:globeMask},onGlass:{value:true},wipe:{value:mask},grain:{value:noise},zoom:{value:1},strength:{value:0},spread:{value:0},origin:{value:new W()}},
   vertexShader:`
    varying vec3 eye,normalView; varying vec2 glassUV;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      eye=p.xyz; glassUV=uv;
      normalView=normalMatrix*normal;
      gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:`
    varying vec3 eye,normalView; varying vec2 glassUV;
    uniform float zoom,strength,spread;
    uniform sampler2D wipe,grain,globeWipe; uniform bool onGlass;
    uniform vec2 origin;
    void main(){
      vec2 st=.5+zoom*eye.xy/(-eye.z);
      float edge=1.-clamp(dot(normalize(normalView),normalize(-eye)),0.,1.);
      float speck=texture2D(grain,st).a;
      float haze=texture2D(grain,st*.043).a*.55+texture2D(grain,st*.011).a*.45;
      float cloud=1.-smoothstep(spread-.29,spread,distance(st,origin)+.08*(haze-.5));
      float ink=onGlass?texture2D(globeWipe,glassUV).a:texture2D(wipe,st).a;
      float rim=4.*ink*(1.-ink);
      float d=clamp(.59+.13*haze+.10*(speck-.5)+.16*edge,.0,.91);
      vec3 ice=mix(vec3(.72,.84,.87),vec3(.97,1.,1.),.22+haze*.35+rim*.38);
      gl_FragColor=vec4(ice,strength*cloud*ink*d);
    }`
  })
  layer=new ei(world.shell.geometry,material)
  layer.renderOrder=21;layer.raycast=()=>{};world.shell.add(layer)
 }
 function coords(x,y){
  const r=canvas.getBoundingClientRect()
  uv.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2)
  ray.setFromCamera(uv,world.camera)
  const hit=ray.intersectObject(world.shell,false)[0]
  if(!hit?.uv)return null
  const m=world.camera.projectionMatrix.elements,z=fit()
  return {u:hit.uv.x*width,v:(1-hit.uv.y)*height,x:N*(.5+uv.x*z/m[0]),y:N*(.5-uv.y*z/m[5])}
 }
 function resetMask(){
  brush.globalCompositeOperation='source-over';brush.fillStyle='#fff';brush.fillRect(0,0,width,height)
  brush.globalCompositeOperation='destination-out';brush.lineCap=brush.lineJoin='round'
  globeMask.needsUpdate=true
  pen.globalCompositeOperation='source-over';pen.fillStyle='#fff';pen.fillRect(0,0,N,N)
  pen.globalCompositeOperation='destination-out';pen.lineCap=pen.lineJoin='round'
  pen.strokeStyle='#000';pen.shadowColor='rgba(0,0,0,.85)';pen.shadowBlur=5
  pen.lineWidth=U.clamp(11*N/Math.max(160,canvas.clientHeight*world.camera.projectionMatrix.elements[5]/(2*fit())),14,36)
  mask.needsUpdate=true;rest=0;last=null
 }
 // Draw short stretches in latitude bands so letters keep their width across
 // the curved surface. Duplicate strokes crossing the longitude seam.
 function glassLine(a,b){
  let delta=b.u-a.u
  if(Math.abs(delta)>width/2)delta-=Math.sign(delta)*width
  const count=Math.max(1,Math.ceil(Math.abs(b.v-a.v)/12))
  const diameter=pen.lineWidth*width/(Math.PI*N)*Math.sqrt((world.orbit.getDistance()-C1)/(world.orbit.getDistance()+C1))*1.06
  for(let j=0;j<count;j++){
   const x=a.u+delta*j/count,y=a.v+(b.v-a.v)*j/count
   const x2=x+delta/count,y2=y+(b.v-a.v)/count
   const cosine=Math.max(.025,Math.sin((y+y2)*.5*arc/height))
   brush.save();brush.scale(1/cosine,1);brush.lineWidth=diameter
   for(const offset of [0,width,-width]){
    const margin=diameter/cosine
    if(Math.max(x,x2)+offset < -margin||Math.min(x,x2)+offset>width+margin)continue
    brush.beginPath();brush.moveTo((x+offset)*cosine,y)
    brush.lineTo((x2+offset)*cosine+.01,y2);brush.stroke()
   }
   brush.restore()
  }
  globeMask.needsUpdate=true
 }
 function paint(e){
  const pt=coords(e.clientX,e.clientY)
  if(!pt){last=null;return}
  glassLine(last||pt,pt)
  pen.beginPath();pen.moveTo(last?.x??pt.x,last?.y??pt.y)
  pen.lineTo(pt.x+.01,pt.y);pen.stroke();mask.needsUpdate=true
  last=pt;rest=0
 }
 function cancelHold(){clearTimeout(hold);waiting=null}
 // Keep the touch coordinate system fixed while the browser chrome moves.
 const stage=document.getElementById('stage'),page=document.documentElement
 const photo=document.getElementById('camera-open'),slot=document.createComment('photo position')
 const compact=matchMedia('(max-width:700px)')
 const full=document.getElementById('draw-full'),heading=document.getElementById('draw-heading'),note=document.getElementById('draw-note')
 let pinned=false,dedicated=false,ownsFullscreen=false,framing=null
 // Keep the same projection relative to the short edge across fullscreen changes.
 function frameGlass(){
  if(!framing||viewing||world.photoMode||!dedicated||!canvas.clientHeight)return
  const ratio=Math.min(1,canvas.clientWidth/canvas.clientHeight)
  const distance=Math.hypot(C1,framing.radius/ratio)
  const {camera,orbit}=world
  orbit.maxDistance=Math.max(framing.max,distance*1.05)
  camera.position.sub(orbit.target).setLength(distance).add(orbit.target)
  orbit.update()
 }
 new ResizeObserver(frameGlass).observe(stage)
 let pending=null
 const label=()=>{
  const zh=L1==='zh'
  toggle.textContent=viewing?(zh?'继续写字':'Write'):(zh?'旋转查看':'Rotate')
  mapping.setAttribute('aria-label',zh?'笔迹位置':'Writing position')
  mapping.options[0].textContent=zh?'跟随球面':'On glass'
  mapping.options[1].textContent=zh?'固定正面':'Fixed'
  full.textContent=L1==='zh'?'全屏写字':'Draw'
  clear.textContent=L1==='zh'?'重写':'Clear marks'
  done.textContent=dedicated?(L1==='zh'?'退出全屏':'Exit fullscreen'):(L1==='zh'?'擦净':'Wipe glass')
  if(dedicated){
   if(viewing)note.textContent=zh?'单指旋转 · 双指缩放':'Drag to rotate · Pinch to zoom'
   else if(document.fullscreenElement===page)note.textContent=L1==='zh'?'在玻璃上写字或画画':'Draw on the glass'
   else pageOnly()
  }
 }
 function mode(rotate){
  viewing=rotate;cancelHold();stroke=null;pending=null;last=null;world.finger=null;rest=0
  world.orbit.enableRotate=rotate&&rotation
  canvas.classList.toggle('writing',!rotate)
  label()
 }
 toggle.onclick=()=>{pinned=true;mode(!viewing)}
 mapping.onchange=()=>{
  pinned=true;rest=0
  try{localStorage.setItem(mapKey,mapping.value)}catch{}
  update();world.render()
 }
 label();full.hidden=false
 document.getElementById('language').addEventListener('click',label)
 function pageOnly(){
  if(dedicated)note.textContent=L1==='zh'?'专注写字 · 浏览器未全屏':'Drawing · In browser'
 }
 full.onclick=()=>{
  if(dedicated||world.photoMode)return
  const {camera,orbit}=world
  const radius=Math.sqrt(camera.position.distanceToSquared(orbit.target)-C1*C1)*Math.min(1,camera.aspect)
  framing={position:camera.position.clone(),max:orbit.maxDistance,auto:world.framing,radius}
  world.framing=false
  dedicated=true
  note.textContent=L1==='zh'?'在玻璃上写字或画画':'Draw on the glass'
  if(page.requestFullscreen&&document.fullscreenEnabled&&!document.fullscreenElement){
   page.requestFullscreen({navigationUI:'hide'}).catch(pageOnly)
  }else pageOnly()
  enter({x:N/2,y:N/2},null)
 }
 document.addEventListener('fullscreenchange',()=>{
  if(!dedicated)return
  if(document.fullscreenElement===page){ownsFullscreen=true;label()}
  else if(ownsFullscreen)leaveFullscreen()
 })
 let lockedWidth=0,scrollTop=0,rotation=true
 function lockLayout(){
  if(lockedWidth){
   page.classList.toggle('draw-screen',dedicated)
   heading.hidden=!dedicated
   return
  }
  if(!compact.matches&&!dedicated)return
  const rect=stage.getBoundingClientRect()
  lockedWidth=innerWidth;scrollTop=window.scrollY
  page.style.setProperty("--mist-scroll",-scrollTop+"px")
  for(const key of ['top','left','width','height'])stage.style.setProperty('--mist-'+key,rect[key]+'px')
  photo.before(slot);tools.append(photo)
  page.classList.add('mist-locked')
  page.classList.toggle('draw-screen',dedicated);heading.hidden=!dedicated
 }
 function unlockLayout(){
  if(!lockedWidth)return
  lockedWidth=0
  page.classList.remove('mist-locked','draw-screen');heading.hidden=true
  page.style.removeProperty('--mist-scroll')
  slot.replaceWith(photo)
  for(const key of ['top','left','width','height'])stage.style.removeProperty('--mist-'+key)
  window.scrollTo(0,scrollTop)
 }
 window.addEventListener('resize',()=>{
  if(!active||dedicated)return
  if(lockedWidth&&innerWidth!==lockedWidth)unlockLayout()
  lockLayout()
 })
 function leaveFullscreen(){
  if(!dedicated)return
  finish(true)
 }
 function exit(){finish(false)}
 function finish(keep){
  world.finger=null
  if(active&&!keep)world.orbit.enableRotate=rotation
  dedicated=false
  if(framing){
   world.orbit.maxDistance=framing.max
   world.camera.position.sub(world.orbit.target).setLength(framing.position.distanceTo(world.orbit.target)).add(world.orbit.target)
   world.framing=framing.auto&&world.camera.position.distanceToSquared(framing.position)<1e-8
   framing=null
   world.orbit.update()
  }
  if(ownsFullscreen&&document.fullscreenElement===page)document.exitFullscreen().catch(()=>{})
  ownsFullscreen=false
  cancelHold();stroke=null;last=null;pending=null
  unlockLayout()
  pinned=keep
  if(keep){
   mode(true)
   rest=0
   done.textContent=L1==='zh'?'擦净':'Wipe glass'
   lockLayout()
   update()
   return
  }
  active=false;viewing=false;tools.hidden=true
  canvas.classList.remove('writing')
  if(layer)layer.visible=false
 }
 function begin(){
  if(!waiting||contacts.size!==1||world.photoMode||document.hidden)return
  const {x,y,id}=waiting,pt=coords(x,y)
  cancelHold()
  if(!pt||world.pick(x,y)!=='glass')return
  enter(pt,id)
  world.finger={id,x,y,following:true}
 }
 function enter(pt,id){
  // Promoting a long press must preserve the wipe texture and original controls.
  if(!active){
   if(!layer)setup()
   rotation=world.orbit.enableRotate
   world.orbit.enableRotate=false
   resetMask();active=layer.visible=true;start=0;prev=performance.now()
   layer.material.uniforms.origin.value.set(pt.x/N,1-pt.y/N)
  }else{
   rest=0;last=null
  }
  mode(false);stroke=id
  lockLayout()
  tools.hidden=false
  update()
 }
 function update(){
  if(!active)return
  const now=performance.now(),dt=Math.min(.2,(now-prev)/1000);prev=now
  if(!world.photoFrozen)start+=dt
  if(world.photoMode||dedicated||pinned)rest=0
  else if(stroke===null&&!document.hidden)rest+=dt
  if(rest>=7.5){exit();return}
  const u=layer.material.uniforms
  u.zoom.value=fit()
  u.onGlass.value=mapping.value==='glass'
  u.strength.value=Ud(start/.35)*(1-Ud((rest-5.5)/2))
  u.spread.value=world.snow.reduced?1.5:1.48*Ud(start/1.12)
 }
 canvas.addEventListener('pointerdown',e=>{
  contacts.add(e.pointerId);cancelHold()
  if(contacts.size>1){
   world.finger=null
   if(active&&!world.photoMode){
    pinned=true;stroke=null;pending=null;last=null;rest=0
   }
   return
  }
  if(e.button!==0||world.photoMode||world.companion||world.duo)return
  if(active&&viewing)return
  if(active){
   // Off-glass pen downs and re-entry are still part of a stroke.
   // paint() clips at the glass without switching back to camera control.
   rest=0
   world.finger={id:e.pointerId,x:e.clientX,y:e.clientY,following:true}
   stroke=e.pointerId;last=null
   pending=e
   return
  }
  const hit=world.pick(e.clientX,e.clientY)
  if(hit==='avatar'&&trackingOn&&!world.parcel&&['idle','sit'].includes(world.poses?.action)){
   world.finger={id:e.pointerId,x:e.clientX,y:e.clientY,following:false}
   return
  }
  if(hit!=='glass')return
  waiting={id:e.pointerId,x:e.clientX,y:e.clientY}
  hold=setTimeout(begin,480)
 },true)
 // OrbitControls listens on document. Intercept before it sees any
 // long-press jitter, including moves delivered outside the canvas.
 window.addEventListener('pointermove',e=>{
  const finger=world.finger
  if(finger?.id===e.pointerId&&!world.photoMode){
   if(finger.following||Math.hypot(e.clientX-finger.x,e.clientY-finger.y)>7){
    finger.following=true;finger.x=e.clientX;finger.y=e.clientY
   }
   if(!active){e.stopImmediatePropagation();return}
  }
  if(waiting?.id===e.pointerId){
   if(Math.hypot(e.clientX-waiting.x,e.clientY-waiting.y)<=8){
    e.stopImmediatePropagation()
    return
   }
   cancelHold()
  }
  if(!active||world.photoMode||e.pointerId!==stroke)return
  e.stopImmediatePropagation()
  if(e.cancelable)e.preventDefault()
  if(pending){
   if(Math.hypot(e.clientX-pending.clientX,e.clientY-pending.clientY)<4)return
   paint(pending);pending=null
  }
  const points=e.getCoalescedEvents?.()
  if(points?.length)for(const point of points)paint(point)
  else paint(e)
 },{capture:true,passive:false})
 function release(e){
  if(world.finger?.id===e.pointerId){
   if(world.finger.following)e.inkWriting=true
   world.finger=null
  }
  if(active&&!world.photoMode)e.inkWriting=true
  contacts.delete(e.pointerId);cancelHold()
  if(e.pointerId===stroke){
   e.inkWriting=true
   if(pending&&e.type==='pointerup')paint(pending)
   pending=null;stroke=null;last=null;rest=0
  }
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,release,true)
 canvas.addEventListener('contextmenu',e=>{if(waiting||active)e.preventDefault()})
 canvas.addEventListener('wheel',e=>{
  if(!active||viewing||world.photoMode)return
  e.preventDefault();e.stopImmediatePropagation()
 },{capture:true,passive:false})
 for(const type of ['touchstart','touchmove']){
  canvas.addEventListener(type,e=>{
   if(!world.photoMode&&(waiting||active)&&e.touches.length===1&&e.cancelable)e.preventDefault()
  },{capture:true,passive:false})
 }
 window.addEventListener('blur',()=>{contacts.clear();world.finger=null;stroke=null;pending=null;cancelHold()})
 document.getElementById('reset').addEventListener('click',exit)
 clear.onclick=()=>{resetMask();mode(false)};done.onclick=()=>dedicated?leaveFullscreen():exit()
 world.mist={update,get active(){return active}}
}
if(U1)installMist(U1)
