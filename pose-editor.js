// All offsets are local to the VRM normalized joint, relative to a relaxed stand.
function poseRig(p){
 const joints=new Map(),h=p.vrm.humanoid
 for(const name of Object.keys(h.humanBones)){
  const node=h.getNormalizedBoneNode(name)
  if(!node)continue
  const base=node.quaternion.clone()
  if(name.endsWith('UpperArm'))base.setFromAxisAngle(new K(0,0,1),(name.startsWith('left')?1:-1)*p.side*1.28)
  joints.set(name,{node,base})
 }
 return joints
}
function applyJointAngles(p,angles,source){
 const rotation=new G(),e=new cn()
 for(const [name,{node,base}] of p.joints){
  node.quaternion.copy(source?.get(node)||base)
  const v=angles.get(name)
  if(v)node.quaternion.multiply(rotation.setFromEuler(e.set(...v.map(a=>a*Math.PI/180),'XYZ')))
 }
 p.vrm.humanoid.update()
 p.placement.updateMatrixWorld(true)
}
function releaseJointPose(p){
 if(!p?.manualPose)return
 for(const [node,q] of p.manualPose.previous)node.quaternion.copy(q)
 p.placement.position.set(p.initialX,p.initialY,p.initialZ);p.placement.quaternion.identity()
 p.manualPose=null
 p.vrm.humanoid.update()
}
function stepJointPose(p,dt){
 if(!p?.manualPose)return false
 setFace(p,dt)
 return true
}
function installPoseEditor(w){
 const el=id=>document.getElementById('pose-'+id),box=el('panel'),open=el('open'),preview=el('preview')
 const group=el('group'),joint=el('joint'),tr=(zh,en)=>L1==='zh'?zh:en
 const labels={hips:'骨盆',spine:'脊柱',chest:'胸部',upperChest:'上胸',neck:'颈部',head:'头部',jaw:'下颌',Eye:'眼球',Shoulder:'肩膀',UpperArm:'上臂',LowerArm:'前臂',Hand:'手腕',UpperLeg:'大腿',LowerLeg:'小腿',Foot:'脚踝',Toes:'脚趾'}
 const digits={Thumb:'拇指',Index:'食指',Middle:'中指',Ring:'无名指',Little:'小指'}
 const sections=[['头部与躯干','Head & torso'],['左臂','Left arm'],['右臂','Right arm'],['左手指','Left fingers'],['右手指','Right fingers'],['左腿','Left leg'],['右腿','Right leg']]
 let p,draft,before,groups,frame=0,angle=0,applied=false
 function describe(name){
  const side=name.startsWith('left')?'左':name.startsWith('right')?'右':''
  const part=name.replace(/^(left|right)/,''),finger=Object.keys(digits).find(k=>part.startsWith(k))
  const section=!side||part==='Eye'?0:(finger?3:/Leg|Foot|Toes/.test(part)?5:1)+(side==='右'?1:0)
  const segment=part.endsWith('Distal')?3:part.endsWith('Intermediate')||part==='ThumbProximal'?2:1
  return [section,tr(side+(finger?digits[finger]+' '+segment:labels[part]||part),name.replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase()))]
 }
 const snapshot=()=>[...p.joints.values()].map(({node})=>[node,node.quaternion.clone()])
 function restore(){
  for(const [node,q] of before.bones)node.quaternion.copy(q)
  p.placement.position.copy(before.pos);p.placement.quaternion.copy(before.rot)
  p.vrm.humanoid.update();p.placement.updateMatrixWorld(true)
 }
 // Work in the actual contained image rectangle, including phone letterboxing.
 const points=new Map(),home=new K(-.1,.88,.72),center=home.clone()
 let pitch=0,zoom=1,cam=null,drag=null,pinch=null,focus=false,markers=[]
 let frozen=false,photoPose=null,undo=[],redo=[],sliding=null
 const freeze=document.getElementById('photo-freeze'),sheet=document.getElementById('photo-sheet')
 const clone=m=>new Map(Array.from(m,([k,v])=>[k,v.slice()]))
 // A saved pose uses the same normalized stand as the editor, even when
 // captured from an animation. Keep the frame's body offset for seated poses.
 const library=el('library'),nameField=el('name'),picker=el('saved'),file=el('file')
 const key='inkmas.poseLibrary.v1',identity=[0,0,0,0,0,0,1]
 let items=[],root,libraryReady=false
 const rootAt=()=>[p.placement.position.x-p.initialX,p.placement.position.y-p.initialY,p.placement.position.z-p.initialZ,...p.placement.quaternion.toArray()]
 function place(v){
  p.placement.position.set(p.initialX+v[0],p.initialY+v[1],p.initialZ+v[2])
  p.placement.quaternion.fromArray(v,3).normalize()
 }
 const originalRoot=()=>frozen?photoPose.originalRoot:identity
 const rootChanged=()=>root.some((n,i)=>Math.abs(n-originalRoot()[i])>1e-6)
 const message=text=>el('message').textContent=text
 const validName=n=>typeof n==='string'&&n.trim().length>0&&n.length<=40&&!/[\u0000-\u001f]/.test(n)
 function validate(o){
  const numbers=(a,len,max)=>Array.isArray(a)&&a.length===len&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<=max)
  if(o?.format!=='INKMAS-pose'||o.version!==1||!validName(o.name)||!numbers(o.root,7,1.001)||
    Math.abs(Math.hypot(...o.root.slice(3))-1)>.001||!o.joints||Array.isArray(o.joints)||typeof o.joints!=='object')throw Error()
  const entries=Object.entries(o.joints)
  if(!entries.length||entries.length>100||entries.some(([k,v])=>!(/^[a-z][A-Za-z0-9]{0,48}$/.test(k)&&numbers(v,3,180))))throw Error()
  return {format:o.format,version:1,name:o.name.trim(),root:o.root,joints:Object.fromEntries(entries)}
 }
 function relative(q,base){
  const e=new cn().setFromQuaternion(base.clone().invert().multiply(q),'XYZ')
  return [e.x,e.y,e.z].map(t=>Math.round(t*180/Math.PI*1e5)/1e5)
 }
 function capture(name){
  const joints={}
  for(const [id,{base,node}] of p.joints){
   const v=draft.get(id)||[0,0,0]
   if(!frozen)joints[id]=v.slice()
   else{
    const q=photoPose.base.get(node).clone().multiply(new G().setFromEuler(new cn(...v.map(x=>x*Math.PI/180))))
    joints[id]=relative(q,base)
   }
  }
  return validate({format:'INKMAS-pose',version:1,name,root:root.slice(),joints})
 }
 function supported(o){return Object.keys(o.joints).filter(k=>p.joints.has(k))}
 function controls(){
  const o=items[picker.selectedIndex]
  for(const k of ['rename','delete','export','load'])el(k).disabled=!o
  picker.disabled=!o;el('save').disabled=!libraryReady
  if(!libraryReady){message(tr('无法读取本机姿势库，可导出当前姿势。','Storage unavailable. Export your current pose.'));return}
  if(!o){message(tr('还没有姿势，输入名称保存当前姿势。','Name your first pose to save it.'));return}
  const count=supported(o).length,total=Object.keys(o.joints).length
  el('load').disabled=!count
  message(tr('可用关节 '+count+' / '+total+' · 载入后可继续编辑',count+' / '+total+' joints available · Load to edit'))
 }
 function refresh(index=0){
  picker.replaceChildren(...items.map((o,i)=>new Option(o.name,i)))
  picker.selectedIndex=items.length?index:-1
  controls()
 }
 function store(next,index,text){
  try{
   const current=JSON.parse(localStorage.getItem(key)||'[]').map(validate)
   if(JSON.stringify(current)!==JSON.stringify(items)){message(tr('其他页面已更新姿势库，请重新打开。','Library changed. Reopen it.'));return}
   localStorage.setItem(key,JSON.stringify(next))
  }catch{message(tr('保存失败，请检查浏览器存储空间。','Save failed. Check browser storage.'));return}
  items=next;refresh(index);nameField.value='';message(text)
 }
 function add(o){
  const base=o.name
  for(let n=2;items.some(item=>item.name===o.name);n++){
   const suffix=' ('+n+')'
   o.name=base.slice(0,40-suffix.length)+suffix
  }
  store([o,...items],0,tr('已保存「'+o.name+'」','Saved “'+o.name+'”'))
 }
 function named(){
  const n=nameField.value.trim()
  if(validName(n))return n
  message(tr('请先输入姿势名称','Enter a pose name'));nameField.focus()
 }
 picker.onchange=()=>{nameField.value='';controls()}
 el('save').onclick=()=>{const name=named();if(name)add(capture(name))}
 el('rename').onclick=()=>{
  const i=picker.selectedIndex,name=named()
  if(!name)return
  if(items.some((o,j)=>j!==i&&o.name===name)){message(tr('名称已存在','Name already exists'));return}
  const next=items.slice();next[i]={...next[i],name}
  store(next,i,tr('已重命名','Renamed'))
 }
 el('delete').onclick=()=>{
  const i=picker.selectedIndex,o=items[i]
  if(confirm(tr('删除「'+o.name+'」？','Delete “'+o.name+'”?')))store(items.filter((_,j)=>j!==i),0,tr('已删除','Deleted'))
 }
 el('load').onclick=()=>{
  const o=items[picker.selectedIndex],next=new Map()
  for(const [id,{node,base}] of p.joints){
   let v=o.joints[id]
   if(!v)continue
   if(frozen){
    const q=base.clone().multiply(new G().setFromEuler(new cn(...v.map(x=>x*Math.PI/180))))
    v=relative(q,photoPose.base.get(node))
   }
   if(v.some(Boolean))next.set(id,v.slice())
  }
  remember();draft=next;root=o.root.slice();homeView();library.close();sync()
 }
 function downloadPose(o){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(o,null,2)],{type:'application/json'}))
  a.download='INKMAS-'+o.name.replace(/[^\p{L}\p{N}_ -]/gu,'_')+'.json'
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }
 el('export').onclick=()=>downloadPose(items[picker.selectedIndex])
 el('export-now').onclick=()=>downloadPose(capture(nameField.value.trim()||tr('当前姿势','Current pose')))
 el('import').onclick=()=>file.click()
 file.onchange=async()=>{
  const f=file.files[0];file.value=''
  if(!f)return
  try{
   if(f.size>65536)throw Error()
   const o=validate(JSON.parse(await f.text()))
   if(!library.open)return
   if(!supported(o).length)throw Error()
   add(o)
  }catch{message(tr('请选择有效的 INKMAS 姿势 JSON 文件。','Choose a compatible INKMAS pose JSON file.'))}
 }
 el('library-close').onclick=()=>library.close()
 el('manage').onclick=()=>{
  const texts={heading:['我的姿势','My poses'],save:['保存为新姿势','Save new'],load:['载入编辑','Load'],rename:['重命名','Rename'],delete:['删除','Delete'],export:['导出所选','Export selected'],import:['导入 JSON','Import JSON'],'export-now':['导出当前','Export current'],caption:['本机姿势库','On this device'],help:['仅保存骨骼与位置，不含表情和道具。换浏览器前请导出备份。','Bones and placement only. Export before changing browsers.']}
  for(const [id,pair] of Object.entries(texts))el(id).textContent=tr(...pair)
  nameField.value='';nameField.placeholder=tr('输入新名称','New name')
  nameField.setAttribute('aria-label',nameField.placeholder)
  el('library-close').setAttribute('aria-label',tr('关闭','Close'))
  try{items=JSON.parse(localStorage.getItem(key)||'[]').map(validate);libraryReady=true}
  catch{items=[];libraryReady=false}
  refresh();library.showModal()
 }
 const entry=()=>({values:clone(draft),name:joint.value,root:root.slice()})
 function remember(){
  undo.push(entry());if(undo.length>80)undo.shift()
  redo.length=0
 }
 function select(name){
  if(!p.joints.has(name))return
  group.value=describe(name)[0];list();joint.value=name;sync()
 }
 function history(from,to){
  if(!from.length)return
  sliding=null;to.push(entry())
  const item=from.pop();draft=item.values;root=item.root;homeView();select(item.name)
 }
 el('undo').onclick=()=>history(undo,redo)
 el('redo').onclick=()=>history(redo,undo)
 box.addEventListener('keydown',e=>{
  if(library.open||!(e.ctrlKey||e.metaKey))return
  const k=e.key.toLowerCase()
  if(k!=='z'&&k!=='y')return
  e.preventDefault()
  el(k==='y'||e.shiftKey?'redo':'undo').click()
 })
 function rect(){
  const r=preview.getBoundingClientRect(),s=Math.min(r.width/preview.width,r.height/preview.height)
  const width=preview.width*s,height=preview.height*s
  return {width,height,x:r.left+(r.width-width)/2,y:r.top+(r.height-height)/2}
 }
 const bone=name=>p.joints.get(name)?.node.getWorldPosition(new K())
 function target(name){
  const a=bone(name)
  if(name==='head')a.add(new K(0,.16,0).applyQuaternion(p.joints.get(name).node.getWorldQuaternion(new G())))
  return a
 }
 const ends={UpperArm:'LowerArm',LowerArm:'Hand',UpperLeg:'LowerLeg',LowerLeg:'Foot',Foot:'Toes',Hand:'MiddleProximal',Shoulder:'UpperArm',Proximal:'Intermediate',Intermediate:'Distal',Metacarpal:'Proximal'}
 function projectBones(ctx){
  markers=[]
  for(const [name] of p.joints){
   const a=target(name),finger=/Thumb|Index|Middle|Ring|Little/.test(name)
   const suffix=Object.keys(ends).find(k=>name.endsWith(k))
   const b=suffix&&bone(name.slice(0,-suffix.length)+ends[suffix])
   const screen=v=>{
    v.project(cam)
    return {x:(1+v.x)*preview.width/2,y:(1-v.y)*preview.height/2,z:v.z}
   }
   const from=screen(a),to=b?screen(b):from
   markers.push({name,from,to,finger})
   if(name!==joint.value)continue
   ctx.save()
   ctx.beginPath();ctx.arc(from.x,from.y,name==='head'?Math.min(110*zoom,270):12,0,Math.PI*2)
   ctx.lineWidth=7;ctx.strokeStyle='#142c27bb';ctx.stroke()
   ctx.lineWidth=4;ctx.strokeStyle='#ffdc87';ctx.stroke()
   ctx.restore()
  }
 }
 function pick(x,y){
  const r=rect(),scale=r.width/preview.width
  x=(x-r.x)/scale;y=(y-r.y)/scale
  let best=Infinity,selected
  for(const {name,from:a,to:b,finger} of markers){
   const dx=b.x-a.x,dy=b.y-a.y
   const t=U.clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1),0,.84)
   const dist=Math.hypot(x-a.x-t*dx,y-a.y-t*dy)*scale
   const radius=name==='head'?Math.max(24,r.height*.12*zoom):Math.max(16,r.height*.05*zoom)
   if(dist>radius)continue
   const score=dist+(finger&&zoom<2.2?13:0)+t*1.5+(a.z-.995)*1600
   if(score<best){best=score;selected=name}
  }
  if(selected)select(selected)
 }
 function homeView(){
  focus=false;zoom=1;center.copy(home)
  center.add(new K(...root.slice(0,3)))
  if(w.duo)p.placement.parent.localToWorld(center)
 }
 el('focus').onclick=()=>{
  if(focus)homeView()
  else{focus=true;zoom=/Thumb|Index|Middle|Ring|Little/.test(joint.value)?7:joint.value==='head'?2.65:3.5}
  sync()
 }
 el('home').onclick=()=>{angle=pitch=0;homeView();sync()}
 function pair(){
  const [a,b]=points.values()
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(8,Math.hypot(a.x-b.x,a.y-b.y))}
 }
 function magnify(scale,a,b=a){
  if(!cam)return
  const r=rect(),next=U.clamp(zoom*scale,.7,9)
  const span=2*3.7*Math.tan(13*Math.PI/180)/r.height
  const shift=(v,u,m)=>((v-m)/zoom-(u-m)/next)*span
  const offset=new K(shift(a.x,b.x,r.x+r.width/2),-shift(a.y,b.y,r.y+r.height/2),0)
  center.add(offset.applyQuaternion(cam.quaternion))
  zoom=next;focus=false;sync()
 }
 preview.onpointerdown=e=>{
  if(e.button!==0)return
  preview.setPointerCapture(e.pointerId)
  const pt={x:e.clientX,y:e.clientY}
  points.set(e.pointerId,pt)
  drag=points.size===1?{...pt,angle,pitch,moved:false}:null
  pinch=points.size===2?pair():null
 }
 preview.onpointermove=e=>{
  if(!points.has(e.pointerId))return
  points.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(points.size===2&&pinch){
   const next=pair();magnify(next.d/pinch.d,pinch,next);pinch=next
  }else if(points.size===1&&drag){
   const x=e.clientX-drag.x,y=e.clientY-drag.y
   if(!drag.moved&&Math.hypot(x,y)<6)return
   drag.moved=true;angle=drag.angle-x*.014;pitch=U.clamp(drag.pitch+y*.012,-1.35,1.35);sync()
  }
 }
 function endPointer(e){
  if(!points.delete(e.pointerId))return
  if(e.type==='pointerup'&&drag&&!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)pick(e.clientX,e.clientY)
  drag=null;pinch=points.size===2?pair():null
 }
 preview.onpointerup=preview.onpointercancel=preview.onlostpointercapture=endPointer
 preview.addEventListener('wheel',e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.0015),{x:e.clientX,y:e.clientY})},{passive:false})
 const frames=new Map()
 function releasePhotoPose(){
  for(const photoPose of frames.values()){
   for(const [node,q] of photoPose.base)node.quaternion.copy(q)
   const owner=photoPose.owner,v=photoPose.originalRoot
   owner.placement.position.set(owner.initialX+v[0],owner.initialY+v[1],owner.initialZ+v[2])
   owner.placement.quaternion.fromArray(v,3)
   owner.vrm.humanoid.update();owner.placement.updateMatrixWorld(true)
  }
  if(frames.size)w.render()
  frames.clear()
  photoPose=null;el('frozen').hidden=true
 }
 freeze.addEventListener('change',()=>{
  if(!freeze.checked){releasePhotoPose();return}
  el('frozen').textContent=tr('微调定格姿势','Edit frozen pose')
  el('frozen').hidden=!w.poses?.joints.size
 })
 sheet.addEventListener('close',releasePhotoPose)
 function draw(){
  frame=0
  if(!box.open||p!==w.poses)return
  place(root)
  applyJointAngles(p,draft,frozen?photoPose.base:null)
  if(focus)center.copy(target(joint.value))
  cam=w.camera.clone()
  cam.position.copy(center).add(new K(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch)).multiplyScalar(3.7))
  cam.aspect=preview.width/preview.height;cam.fov=26;cam.zoom=zoom;cam.near=.01
  cam.lookAt(center);cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
  const flakes=w.duo?.interaction?.actors.map(actor=>actor.flake)||[]
  const hide=[...flakes,w.duo?.slots.find(a=>a.p!==p)?.frame,w.miniature.group,w.shell,w.snow.points,w.giftObjects?.root,w.fireworks].filter(o=>o?.visible)
  const ctx=preview.getContext('2d')
  try{
   hide.forEach(o=>o.visible=false)
   w.renderer.render(w.scene,cam)
   ctx.clearRect(0,0,preview.width,preview.height)
   ctx.drawImage(w.canvas,0,0,preview.width,preview.height)
   projectBones(ctx)
  }finally{
   hide.forEach(o=>o.visible=true)
   w.render()
  }
 }
 const views=[...el('views').children].slice(0,3)
 views.forEach((v,i)=>v.onclick=()=>{angle=i*Math.PI/2;pitch=0;sync()})
 const axes=['X','Y','Z'].map((axis,i)=>{
  const row=document.createElement('div')
  row.innerHTML='<label for="pose-axis-'+i+'">'+axis+'</label><input id="pose-axis-'+i+'" type="range" min="-180" max="180" step="1"><output></output><button type="button">↺</button>'
  const [,slider,value,reset]=row.children
  slider.onpointerdown=()=>{sliding=null}
  slider.onchange=slider.onblur=slider.onpointercancel=()=>{sliding=null}
  slider.oninput=()=>{
   if(Number(slider.value)===(draft.get(joint.value)?.[i]||0))return
   if(sliding!==slider)remember()
   sliding=slider
   const values=draft.get(joint.value)||[0,0,0]
   values[i]=Number(slider.value)
   if(values.some(Boolean))draft.set(joint.value,values);else draft.delete(joint.value)
   sync()
  }
  reset.onclick=()=>{sliding=null;slider.value=0;slider.oninput();sliding=null}
  el('axes').append(row)
  return {slider,value,reset,axis}
 })
 function sync(){
  const values=draft.get(joint.value)||[0,0,0]
  axes.forEach(({slider,value},i)=>{slider.value=Math.round(values[i]);value.textContent=Math.round(values[i])+'°'})
  views.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(Math.abs(angle-i*Math.PI/2)<.001&&Math.abs(pitch)<.001)))
  el('undo').disabled=!undo.length;el('redo').disabled=!redo.length
  el('focus').textContent=focus?tr('全身','Full'):tr('特写','Detail')
  el('home').textContent=tr('复位','Home')
  el('one').disabled=!draft.has(joint.value)
  el('all').disabled=!draft.size&&!rootChanged()
  el('note').textContent=tr('已调 '+draft.size+' 个关节 · 选择其他动作后退出姿势',draft.size+' edited · Pick a move to exit this pose')
  if(frozen)el('note').textContent=tr('可存入姿势库 · 解除定格后恢复原动作','Save to keep · Unfreeze to restore')
  if(!frame)frame=requestAnimationFrame(draw)
 }
 function list(){
  joint.replaceChildren(...groups[group.value].map(([name,text])=>new Option(text,name)))
  sync()
 }
 group.onchange=()=>{sliding=null;list()};joint.onchange=()=>{sliding=null;sync()}
 el('one').onclick=()=>{remember();draft.delete(joint.value);sync()}
 el('all').onclick=()=>{remember();draft.clear();root=originalRoot().slice();homeView();sync()}
 el('close').onclick=()=>box.close()
 el('apply').onclick=()=>{
  if(p!==w.poses)return
  if(frozen){
   place(root);photoPose.root=root.slice()
   applyJointAngles(p,draft,photoPose.base)
   photoPose.angles=clone(draft);photoPose.last=joint.value
   applied=true;box.close()
   sheet.dispatchEvent(new Event('facechange'))
   return
  }
  restore()
  w.photoFrozen=false
  selectMove(w,'idle')
  clearGiftFade(w)
  p.blend=null;p.reset();p.clock=Math.max(p.clock,1);p.step(0,true)
  if(draft.size||rootChanged()){
   place(root)
   p.manualPose={root:root.slice(),angles:draft,previous:snapshot(),last:joint.value}
   applyJointAngles(p,draft)
  }
  applied=true;box.close();w.onActionChange?.();w.refreshPoseEditor()
 }
 box.onclose=()=>{
  if(library.open)library.close()
  cancelAnimationFrame(frame);frame=0
  if(!applied&&p===w.poses)restore()
  points.clear();drag=pinch=cam=null;markers=[];undo=[];redo=[];sliding=null
  w.photoFrozen=frozen&&freeze.checked&&w.photoMode;w.render()
  p=before=draft=null
 }
 open.onclick=()=>begin(false)
 el('frozen').onclick=()=>begin(true)
 function begin(photo){
  if(!w.poses?.joints.size||w.companion||box.open)return
  if(photo?(!freeze.checked||!w.photoMode||!w.photoFrozen):(w.photoFrozen||w.photoMode))return
  p=w.poses;angle=pitch=0;applied=false;frozen=photo
  before={bones:snapshot(),pos:p.placement.position.clone(),rot:p.placement.quaternion.clone()}
  photoPose=frames.get(p)
  if(frozen&&!photoPose)photoPose={originalRoot:rootAt(),root:rootAt(),base:new Map(before.bones),owner:p,angles:new Map()}
  if(frozen)frames.set(p,photoPose)
  const initial=frozen?photoPose:p.manualPose
  root=initial?.root?.slice()||identity.slice()
  draft=clone(initial?.angles||new Map());homeView()
  w.photoFrozen=true
  if(!frozen){p.placement.position.set(p.initialX,p.initialY,p.initialZ);p.placement.quaternion.identity()}
  groups=sections.map(()=>[])
  for(const name of p.joints.keys()){
   const [idx,text]=describe(name)
   groups[idx].push([name,text])
  }
  group.replaceChildren()
  sections.forEach((pair,i)=>{if(groups[i].length)group.add(new Option(tr(...pair),i))})
  const target=initial?.last||'head'
  if(p.joints.has(target))group.value=describe(target)[0]
  list()
  if(p.joints.has(target))joint.value=target
  el('title').textContent=frozen?tr('定格姿势','Frozen pose'):tr('编辑姿势','Edit pose')
  el('manage').textContent=tr('姿势库','Library')
  el('undo').textContent=tr('撤销','Undo');el('redo').textContent=tr('重做','Redo')
  el('close').setAttribute('aria-label',tr('取消','Cancel'))
  el('one').textContent=tr('重置关节','Reset joint')
  el('all').textContent=tr('全部复位','Reset all')
  el('apply').textContent=frozen?tr('应用定格','Apply'):tr('应用姿势','Apply')
  el('hint').textContent=tr('轻点选关节 · 拖动旋转 · 双指缩放和移动','Tap joint · Drag to orbit · Pinch or pan')
  group.setAttribute('aria-label',tr('身体部位','Body group'));joint.setAttribute('aria-label',tr('关节','Joint'))
  axes.forEach(({reset,axis})=>reset.setAttribute('aria-label',tr('重置 ','Reset ')+axis))
  views.forEach((v,i)=>v.textContent=tr(['正面','侧面','背面'][i],['Front','Side','Back'][i]))
  box.showModal();box.scrollTop=0;sync()
 }
 w.refreshPoseEditor=()=>{
  open.hidden=!w.poses?.joints.size
  open.textContent=tr('编辑姿势','Pose')
  open.setAttribute('aria-pressed',String(!!w.poses?.manualPose))
  if(box.open&&w.poses!==p)box.close()
 }
 document.getElementById('language').addEventListener('click',w.refreshPoseEditor)
 w.refreshPoseEditor()
}
if(U1)installPoseEditor(U1)
