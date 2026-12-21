// A card fragment is intentionally limited to three text fields and two preset IDs.
const cardMotions={wave:['挥手','Wave'],greet:['招手','Say hello'],wish:['许愿','Make a wish'],look:['看雪','Watch snow'],embrace:['张开双臂','Open arms'],cheer:['跃起欢呼','Cheer']}
const cardSkies=[['原始松绿','Evergreen'],['极光雪原','Aurora'],['莓果烛光','Cranberry'],['蓝调星夜','Midnight'],['暮色雪松','Dusk']]
function cardURL(c){
 const bytes=new TextEncoder().encode(JSON.stringify([c.to,c.from,c.message,c.move,c.bg]))
 const data=btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
 return 'https://woodennelly-pixel.github.io/INKMAS/#card1='+data
}
function readCard(hash){
 if(!/^#card1=[A-Za-z0-9_-]{1,1100}$/.test(hash))return null
 try{
  const raw=atob(hash.slice(7).replaceAll('-','+').replaceAll('_','/'))
  const fields=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(raw,ch=>ch.charCodeAt(0))))
  if(!Array.isArray(fields)||fields.length!==5)return null
  const [to,from,message,move,bg]=fields
  if(![to,from,message].every((v,i)=>typeof v==='string'&&v.length<=(i===2?60:12))||!message.trim())return null
  if(typeof move!=='string'||!Object.hasOwn(cardMotions,move)||!Number.isInteger(bg)||!cardSkies[bg])return null
  return {to,from,message,move,bg}
 }catch{return null}
}
function cardLetter(data,sky,opened){
 const layer=document.createElement('canvas')
 layer.width=1080;layer.height=1440
 const g=layer.getContext('2d')
 const grad=g.createLinearGradient(0,0,0,1440)
 grad.addColorStop(0,'#0b2220');grad.addColorStop(.53,'#426455');grad.addColorStop(1,'#0d241f')
 g.fillStyle=grad;g.fillRect(0,0,1080,1440)
 if(sky)g.drawImage(sky,0,0,1080,1440)
 const shade=g.createLinearGradient(0,0,0,1440)
 shade.addColorStop(0,'#06121766');shade.addColorStop(.53,'#06121700');shade.addColorStop(.80,'#071b20bc');shade.addColorStop(1,'#071719f5')
 g.fillStyle=shade;g.fillRect(0,0,1080,1440)
 const gold='#f7d693'
 g.strokeStyle='#ffdc948a';g.lineWidth=2;g.beginPath();g.roundRect(25,25,1030,1390,28);g.stroke()
 function star(x,y,r){
  g.beginPath();g.moveTo(x,y-r)
  g.quadraticCurveTo(x+r*.12,y-r*.1,x+r*.74,y)
  g.quadraticCurveTo(x+r*.12,y+r*.1,x,y+r)
  g.quadraticCurveTo(x-r*.12,y+r*.1,x-r*.74,y)
  g.quadraticCurveTo(x-r*.12,y-r*.1,x,y-r);g.fill()
 }
 g.fillStyle=gold
 for(const x of [65,1015])for(const y of [65,1375])star(x,y,18)
 g.textAlign='center';g.textBaseline='middle';g.font='25px Georgia,serif'
 g.fillText('I N K M A S',540,72)
 g.shadowColor='#fac0698a';g.shadowBlur=11
 g.font='106px WinterScript,Georgia,serif';g.fillStyle='#ffe6aa'
 g.fillText('Merry Christmas',540,164,880)
 g.shadowBlur=0
 const divider=1012
 g.fillStyle=gold
 star(540,divider,18);star(501,divider,7);star(579,divider,7)
 g.fillRect(161,divider,302,1.5);g.fillRect(617,divider,302,1.5)
 g.font='500 41px system-ui,sans-serif'
 const recipient=data.to?'To  '+data.to:'For you'
 g.fillText(recipient,540,1073,850)
 if(!opened)return layer
 const text=data.message.replace(/\s+/gu,' ').trim()
 let lines=[]
 const tokens=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text)].map(s=>s.segment):Array.from(text)
 for(let size=47;size>=30;size--){
  g.font='500 '+size+'px system-ui,sans-serif'
  lines=['']
  for(const token of tokens){
   let line=lines.at(-1)
   if(g.measureText(line+token).width>880){
    const start=line.lastIndexOf(' ')
    if(start>line.length*.6&&/[a-z]/i.test(token)){
     lines[lines.length-1]=line.slice(0,start)
     lines.push(line.slice(start+1)+token)
    }else lines.push(token.trimStart())
   }else lines[lines.length-1]+=token
  }
  if(lines.length<=3)break
 }
 // Share the space between lines instead of leaving a lone word or punctuation.
 if(lines.length>1){
  const balanced=[]
  let rest=tokens.slice()
  for(let n=lines.length;n>1;n--){
   const total=g.measureText(rest.join('')).width
   let score=Infinity,split=0
   for(let i=1;i<rest.length;i++){
    const width=g.measureText(rest.slice(0,i).join('')).width
    if(width>895)break
    if(total-width>895*(n-1)||/^[，。！、？；：,.!?]/.test(rest[i]))continue
    const penalty=/[a-z0-9]$/i.test(rest[i-1])&&/^[a-z0-9]/i.test(rest[i])?200:0
    const loss=Math.abs(width-total/n)+penalty-(/[，。！？,!?]/.test(rest[i-1])?80:0)
    if(loss<score){score=loss;split=i}
   }
   if(!split)break
   balanced.push(rest.splice(0,split).join('').trim())
  }
  if(balanced.length===lines.length-1)lines=[...balanced,rest.join('').trim()]
 }
 g.fillStyle='#fff8ec'
 lines.forEach((line,i)=>g.fillText(line,540,1201+(i-(lines.length-1)/2)*63,898))
 g.fillStyle=gold;g.font='38px Georgia,system-ui,sans-serif'
 if(data.from)g.fillText('—  '+data.from,540,1344,844)
 else star(540,1345,12)
 return layer
}
function startCardScene(w,draw){
 const p=w.poses,cam=w.camera,orbit=w.orbit
 const manual=p.manualPose,wasSitting=p.action==='sit',end=w.beginPhoto()
 finishWish(w,false)
 const stored={light:w.light,room:w.roomOff,tree:w.garlandOn,progress:w.garlandProgress,enabled:orbit.enabled,max:orbit.maxDistance}
 selectMove(w,'idle')
 clearGiftFade(w)
 if(p.navigation)returnToSpawn(p)
 p.blend=null;p.reset();p.step(0,w.snow.reduced)
 w.cardDraw=draw
 w.roomOff=false;w.garlandOn=true;w.garlandProgress=1;w.setLight('night',true)
 orbit.enabled=false;orbit.maxDistance=20
 w.renderer.setPixelRatio(1);w.renderer.setSize(760,760,false)
 w.snow.points.material.uniforms.pixelScale.value=760*1.58
 cam.aspect=1;cam.updateProjectionMatrix()
 orbit.target.set(0,1.18,0);cam.position.set(.53,2.57,8.30);orbit.update();w.render()
 return ()=>{
  w.cardDraw=null
  selectMove(w,wasSitting?'sit':'idle')
  if(manual){
   p.blend=null;p.manualPose=manual
   const r=manual.root
   p.placement.position.set(p.initialX+r[0],p.initialY+r[1],p.initialZ+r[2])
   p.placement.quaternion.fromArray(r,3).normalize()
   applyJointAngles(p,manual.angles)
   w.refreshPoseEditor?.();w.onActionChange?.()
  }
  orbit.enabled=stored.enabled;orbit.maxDistance=stored.max
  w.roomOff=stored.room;w.garlandOn=stored.tree;w.garlandProgress=stored.progress
  w.setLight(stored.light,true);syncLamps();end()
 }
}
function installCards(w){
 const el=k=>document.getElementById('card-'+k)
 const editor=el('edit'),stage=el('stage'),paper=el('paper'),ctx=paper.getContext('2d')
 const tr=(zh,en)=>L1==='zh'?zh:en
 const say=value=>el('status').textContent=value
 let data,sky,letter,opened=false,restore=null,recipient=false,resultURL,version=0
 function labels(){
  const words={open:['贺卡','Card'],title:['制作圣诞贺卡','Christmas card'],'to-label':['收件人','To'],'from-label':['署名','From'],'message-label':['祝福语','Message'],'move-label':['打开时的动作','On opening'],'bg-label':['贺卡背景','Background'],preview:['预览贺卡','Preview card'],replay:['重播','Replay'],save:['存图片','Save PNG'],copy:['复制链接','Copy link'],'unseal-label':['点礼盒打开贺卡','Tap to open']}
  for(const [k,word] of Object.entries(words))el(k).textContent=tr(...word)
  el('to').placeholder=tr('给谁','Recipient');el('from').placeholder=tr('你的名字','Your name')
  el('message-label').textContent=tr('祝福语 · 最多 60 字','Message · Up to 60 characters')
  el('help').textContent=tr('存图片保留当前角色。分享链接用小白熊，持有链接的人能读到祝福和署名。','Save a picture with your character. Anyone with the link sees the bear and your message and names.')
  el('cancel').ariaLabel=tr('关闭','Close')
  stage.ariaLabel=tr('圣诞贺卡','Christmas card')
  const move=el('move').value,bg=el('bg').value
  el('move').replaceChildren(...Object.entries(cardMotions).map(([id,n])=>new Option(tr(...n),id)))
  el('bg').replaceChildren(...cardSkies.map((n,i)=>new Option(tr(...n),i)))
  el('move').value=move||'wave';el('bg').value=bg||'1'
 }
 labels()
 document.getElementById('language').addEventListener('click',()=>queueMicrotask(labels))
 el('open').onclick=()=>{
  if(w?.duo||w?.mist?.active||w?.companion||w?.photoMode)return
  editor.showModal()
 }
 el('cancel').onclick=()=>editor.close()
 function paint(){
  if(!letter)return
  ctx.drawImage(letter,0,0)
  if(w?.cardDraw)ctx.drawImage(w.canvas,100,159,880,880)
  else{
   ctx.fillStyle='#ffdcab';ctx.font='200px serif';ctx.textAlign='center';ctx.fillText('❄',540,680)
  }
 }
 function refresh(){
  letter=cardLetter(data,sky,opened)
  if(w?.cardDraw)w.render();else paint()
 }
 function resetResult(){
  el('result').hidden=true;el('link').hidden=true
  if(resultURL)URL.revokeObjectURL(resultURL)
  resultURL=null
 }
 function reveal(){
  version++;resetResult()
  opened=true;el('unseal').hidden=true;el('replay').hidden=false;el('save').hidden=false
  paper.ariaLabel=[data.to,data.message,data.from].join(' ')
  if(restore){
   selectMove(w,'idle')
   selectMove(w,data.move,data.move==='wave'||data.move==='greet')
   if(w.wishLights)w.wishLights.automatic=true
  }
  refresh()
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)paper.animate([{opacity:.6,transform:'scale(.98)'},{opacity:1,transform:'scale(1)'}],{duration:430,easing:'ease-out'})
  say(recipient?'':tr('保存当前画面，或复制小白熊贺卡链接','Save this frame or copy a bear card link'))
 }
 function show(info,received){
  if(stage.open)return
  version++;data=info;recipient=received;opened=false
  sky=cardBackground(data.bg)
  el('back').textContent=received?tr('进水晶球','Explore'):tr('编辑','Edit')
  el('replay').hidden=el('save').hidden=true;el('unseal').hidden=false
  el('copy').hidden=received
  paper.ariaLabel=tr('送给 ','For ')+(info.to||tr('你','you'))
  resetResult();say(received?'':tr('预览使用当前角色，链接使用小白熊','Preview uses your character. Links use the bear.'))
  letter=cardLetter(info,sky,false)
  if(w?.poses)restore=startCardScene(w,paint)
  else paint()
  stage.showModal();stage.scrollTop=0
  document.fonts.load('106px WinterScript').then(()=>{if(stage.open)refresh()}).catch(()=>{})
 }
 el('form').onsubmit=e=>{
  e.preventDefault()
  const message=el('message').value.trim()
  if(!message){el('message').value='';el('message').reportValidity();return}
  if(w&&!w.poses&&B1==='loading'){el('help').textContent=tr('正在载入角色，稍后再点预览','Loading the character. Try again shortly.');return}
  show({message,to:el('to').value.trim(),from:el('from').value.trim(),move:el('move').value,bg:+el('bg').value},false)
 }
 el('unseal').onclick=el('replay').onclick=reveal
 el('back').onclick=()=>stage.close()
 stage.onclose=()=>{
  version++
  restore?.();restore=null;sky=letter=null;resetResult()
  if(recipient&&location.hash.startsWith('#card1=')){
   try{history.replaceState(null,'',location.pathname+location.search)}catch{}
  }
 }
 el('copy').onclick=async()=>{
  const link=cardURL(data)
  try{
   await navigator.clipboard.writeText(link)
   say(tr('链接已复制，朋友点开就能收卡','Link copied'))
  }catch{
   el('link').value=link;el('link').hidden=false;el('link').select()
   say(tr('长按下方链接复制','Press and hold the link to copy'))
   el('link').scrollIntoView({block:'nearest'})
  }
 }
 el('save').onclick=()=>{
  const id=++version
  paper.toBlob(blob=>{
   if(id!==version||!stage.open)return
   if(!blob){say(tr('保存失败，请重试','Could not save. Try again.'));return}
   resetResult();resultURL=URL.createObjectURL(blob)
   const a=document.createElement('a');a.href=resultURL;a.download='INKMAS-Christmas.png'
   document.body.append(a);a.click();a.remove()
   el('result').src=resultURL;el('result').hidden=false
   say(tr('如未下载，可长按下方图片保存','If the download did not start, hold the image below'))
  },'image/png')
 }
 function receive(){
  if(!location.hash.startsWith('#card1=')||w?.duo||w?.companion||w?.photoMode||w?.mist?.active)return
  const card=readCard(location.hash)
  if(card)show(card,true)
  else{el('help').textContent=tr('贺卡链接不完整，请重新复制链接。','Incomplete link. Please copy the whole link.');editor.showModal()}
 }
 return ()=>{receive();window.addEventListener('hashchange',receive)}
}
