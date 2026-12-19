import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {VRMLoaderPlugin,VRMUtils} from '@pixiv/three-vrm'
const $=s=>document.querySelector(s), V=$('#view'),r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:false}),s=new T.Scene,c=new T.PerspectiveCamera(34,1,.05,100),o=new OrbitControls(c,V)
$('main').prepend(r.domElement)
function home(){c.position.set(0,2.75,9.28);o.target.set(0,1.61,0);o.update()}
home();o.enablePan=false;o.minDistance=3;o.maxDistance=15;o.minPolarAngle=.75;o.maxPolarAngle=1.73
function resize(){
const w=V.clientWidth,h=V.clientHeight
if(!w||!h)return
c.fov=2*Math.atan(Math.tan(17*Math.PI/180)*Math.max(1,h/w*.84))*180/Math.PI
c.aspect=w/h;c.updateProjectionMatrix()
r.setPixelRatio(Math.min(devicePixelRatio,1.7,Math.sqrt(1450000/(w*h))))
r.setSize(w,h)
}
new ResizeObserver(resize).observe(V)
onresize=resize;resize()
const pi=Math.PI,R=Math.random,cream=0xfff7dc,gold=0xffbd4a,red=0xca2439,green=0x076557,ice=0xe4faff
function add(obj,x=0,y=0,z=0,p=s){p.add(obj);obj.position.set(x,y,z);return obj}
function mesh(g,col,...pos){return add(new T.Mesh(g,col.isMaterial?col:new T.MeshLambertMaterial({color:col})),...pos)}
const basic=color=>new T.MeshBasicMaterial({color}),light=basic(0xffdf85),ball=(a,...v)=>mesh(new T.SphereGeometry(a,20,14),...v),cyl=(a,b,h,...v)=>mesh(new T.CylinderGeometry(a,b,h,32),...v),box=(a,b,h,...v)=>mesh(new T.BoxGeometry(a,b,h),...v)
add(new T.HemisphereLight(0xfffafa,0xffd6bf,1.75));add(new T.DirectionalLight(0xffedda,2.15),4,7,5);add(new T.DirectionalLight(0x97eaff,2),-3,4,-3)
function gradient(stops){let el=document.createElement('canvas');el.width=el.height=256;let ctx=el.getContext('2d'),g=ctx.createRadialGradient(128,128,0,128,128,128);for(let [a,b] of stops)g.addColorStop(a,b);ctx.fillStyle=g;ctx.fillRect(0,0,256,256);return new T.CanvasTexture(el)}
let glow=gradient([[0,'#fff'],[.28,'#ffffff70'],[1,'#ffffff00']])
function shine(x,y,z,size,p=s){let a=add(new T.Sprite(new T.SpriteMaterial({map:glow,color:gold,blending:T.AdditiveBlending,depthWrite:false})),x,y,z,p);a.scale.setScalar(size)}
function star(x,y,z,size,p=s){let sh=new T.Shape;for(let i=0;i<10;i++){let a=i*pi/5,d=size*(i%2?.48:1);sh[i?'lineTo':'moveTo'](d*Math.sin(a),d*Math.cos(a))}mesh(new T.ExtrudeGeometry(sh,{depth:size*.16,bevelSize:.01,bevelThickness:.01}),light,x,y,z,p);shine(x,y,z,size*4,p)}
function tree(x,z,h,y=.4,p=s){let a=add(new T.Group,x,y,z,p);a.scale.setScalar(h)
for(let i=0;i<3;i++){let d=.31-.052*i,t=.28+i*.228;cyl(0,d,.47,green,0,t,0,a);cyl(0,d*.93,.36,ice,0,t+.075,0,a)
for(let j=0;j<11;j++){let b=j*2*pi/11+i,u=d*Math.sin(b),v=d*Math.cos(b);ball(.018,j%3?light:red,u,t-.19,v,a);if(j%3)shine(u,t-.19,v,.125,a)}}
star(0,1.04,0,.103,a)}
let decor=add(new T.Group);tree(-1.02,-.52,2.16,.4,decor);tree(1.11,-.61,1.49,.4,decor)
function present(x,z,d,col){let a=add(new T.Group,x,.42+d*.44,z,decor);a.rotation.y=x*.47;box(d,d*.88,d,col,0,0,0,a);box(d*1.07,d*.19,d*1.07,col,0,d*.36,0,a);box(d*.17,d*.94,d*1.09,gold,0,0,0,a);box(d*1.09,d*.94,d*.17,gold,0,0,0,a);for(let j of [-1,1])mesh(new T.TorusGeometry(d*.13,d*.032,6,24),gold,j*d*.12,d*.57,0,a).rotation.z=j*.45}
present(.99,.32,.55,red);present(1.31,.6,.31,green);present(-.96,.64,.39,red);present(-1.34,.26,.27,0x27ac99)
function painted(w,h,draw){
 const a=document.createElement('canvas');a.width=w;a.height=h;draw(a.getContext('2d'))
 const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;return map
}
const walnut=painted(1024,256,ctx=>{
 ctx.fillStyle='#773b27';ctx.fillRect(0,0,1024,256)
 for(let i=0;i<1100;i++){
 let y=R()*264-4;ctx.strokeStyle=R()<.5?'#39180e33':'#ffba7430';ctx.lineWidth=R()*1.7;ctx.beginPath()
 for(let x=0;x<=1024;x+=4)ctx.lineTo(x,y+Math.sin(x*pi/128+y*.03)*2.4+Math.sin(x*pi/32+y)*.5+R())
 ctx.stroke()
 }
})
const profile=[[0,-.14],[1.62,-.14],[1.72,-.11],[1.76,-.06],[1.76,-.025],[1.67,.035],[1.656,.08],[1.67,.25],[1.735,.285],[1.76,.32],[1.75,.355],[1.7,.39],[0,.39]]
mesh(new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),96),new T.MeshStandardMaterial({map:walnut,roughness:.42}))
const brass=new T.MeshStandardMaterial({color:0xe2ab55,metalness:.32,roughness:.31})
for(let [radius,y] of [[1.75,-.02],[1.666,.057],[1.684,.259],[1.746,.358]])
mesh(new T.TorusGeometry(radius,.016,8,96),brass,0,y,0).rotation.x=pi/2
const badge=painted(768,112,ctx=>{
 let g=ctx.createLinearGradient(0,0,768,80)
 ;['#95642c','#ffe6a2','#cea359','#f6dc96','#84572e'].forEach((v,i)=>g.addColorStop(i/4,v))
 ctx.fillStyle=g;ctx.fillRect(0,0,768,112);ctx.strokeStyle=ctx.fillStyle='#52301d';ctx.lineWidth=3;ctx.strokeRect(9,9,750,94)
 ctx.font='bold 63px Georgia,serif';ctx.textAlign='center';ctx.fillText('I N K M A S',384,79)
 for(let x of [42,726]){ctx.beginPath();ctx.arc(x,56,7,0,2*pi);ctx.fill()}
})
mesh(new T.CylinderGeometry(1.686,1.686,.17,32,1,true,-.36,.72),new T.MeshBasicMaterial({map:badge}),0,.16,0)
cyl(1.63,1.68,.05,ice,0,.39,0)
let glass=mesh(new T.SphereGeometry(2.08,96,64,0,2*pi,0,Math.acos(-1.32/2.08)),new T.ShaderMaterial({
 transparent:true,depthWrite:false,
 vertexShader:`varying vec3 N,E;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);E=-p.xyz;N=normalMatrix*normal;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`varying vec3 N,E;
 float glint(vec2 p,vec2 width){p/=width;return exp(-dot(p,p));}
 void main(){
 vec3 n=normalize(N);
 float rim=pow(1.-max(0.,dot(n,normalize(E))),3.6);
 vec2 uv=n.xy;
 float a=glint(uv+vec2(.735+.35*(uv.y-.42),-.42),vec2(.054,.24));
 float b=glint(uv-vec2(.839-.19*uv.y,.23),vec2(.028,.30));
 float d=glint(uv-vec2(-.13,.866-.47*uv.x*uv.x),vec2(.35,.022));
 gl_FragColor=vec4(.87,.98,1.,min(.91,rim*.9+.36*a+.43*b+.34*d+.012));
 }`
}),0,1.72,0);glass.renderOrder=10
let bg=add(new T.Group);for(let i=0;i<24;i++){let a=R()*pi*2,d=10+R()*5,h=2+R()*4;for(let j=0;j<3;j++)cyl(0,h*(.32-j*.055),h*.65,basic(j%2?0x15465a:0x194f62),Math.sin(a)*d,-3+j*h*.23,Math.cos(a)*d,bg)}
let stars=[];for(let i=0;i<450;i++)stars.push((R()-.5)*36,R()*13-3,-9);add(new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(stars,3)),new T.PointsMaterial({size:.035,color:cream})),0,0,0,bg)
const count=matchMedia('(prefers-reduced-motion: reduce)').matches?180:760
let snow=new Float32Array(count*3),seed=Float32Array.from(snow,()=>R())
let flakes=add(new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(snow,3)),new T.PointsMaterial({map:glow,size:.088,transparent:true,opacity:.96,depthWrite:false})))
flakes.frustumCulled=false;flakes.renderOrder=3
let burst=0,travel=1,wind=0
function flurry(dt){
 burst=Math.max(0,burst-dt);wind+=dt*(.06+1.85*(burst/5)**2)
 travel+=dt*(.068-.96*Math.max(0,burst-4.2))
 for(let i=0;i<snow.length;i+=3){
 let y=1.96-3.22*((seed[i]+travel*(.72+.5*seed[i+1])+10)%1)
 let rad=Math.sqrt((4.13-y*y)*seed[i+1]),angle=seed[i+2]*pi*2+wind+Math.sin(y*3+i)*.09
 snow[i]=rad*Math.cos(angle);snow[i+1]=1.72+y;snow[i+2]=rad*Math.sin(angle)}
 flakes.geometry.attributes.position.needsUpdate=true
}
let model,vrm,bones={},rest={},height,tab=0,joint,pose=0,face=0,hat,settings={},timer
function tell(t){clearTimeout(timer);$('#msg').hidden=!t;$('#msg').textContent=t;timer=setTimeout(()=>$('#msg').hidden=true,2800)}
const loader=new GLTFLoader().register(p=>new VRMLoaderPlugin(p))
async function load(data){
let g=await loader.parseAsync(data,''),m=g.scene,v=g.userData.vrm
if(v)VRMUtils.rotateVRM0(v)
let bb=new T.Box3().setFromObject(m,true),h=bb.max.y-bb.min.y;if(!isFinite(h)||h<=0)throw Error()
if(model){s.remove(model);VRMUtils.deepDispose(model)}
model=add(new T.Group);model.add(m);vrm=v;height=h;model.scale.setScalar(2.45/h);model.position.set(-bb.getCenter(new T.Vector3).x*2.45/h,.42-bb.min.y*2.45/h,.21)
bones=Object.create(null);rest=Object.create(null);model.updateMatrixWorld(true)
const mapped=new Set(Object.values(v?.humanoid?.humanBones||{}).map(entry=>entry.node))
m.traverse(b=>{if(b.isBone||mapped.has(b)||/^(Mouth_Joe|Mouth_Corner_[LR]|Head_Eyeblow_[LR])$/.test(b.name)){bones[b.name]=b;rest[b.name]={p:b.position.clone(),q:b.quaternion.clone(),w:b.getWorldQuaternion(new T.Quaternion())}}})
joint=v?.humanoid?.getRawBoneNode('head')?.name|| (bones.Head?'Head':Object.keys(bones)[0]);pose=face=0;settings={};hat=add(new T.Group,0,0,0,model)
let head=bones.Head||v?.humanoid.getRawBoneNode('head')
if(head){hat.position.copy(bb.getCenter(new T.Vector3));hat.position.y=bb.max.y-h*.055;head.attach(hat)}else hat.position.y=bb.max.y
hat.scale.setScalar(h/2.45)
cyl(.05,.35,.53,red,.065,.25,0,hat).rotation.z=-.24
mesh(new T.TorusGeometry(.33,.072,14,44),cream,0,0,0,hat).rotation.x=pi/2;ball(.105,cream,.12,.51,0,hat)
hat.visible=!!bones.Mouth_Joe?.isBone;apply();ui();tell('');home()
}
let faces=['自然','微笑','惊喜','生气','坏笑'],poses=['放松','挥手','欢呼','歪头','原始'],params=['左嘴角','右嘴角','下颌','左眉','右眉','脸颊'],vals=[[0,0,0,0,0,0],[70,70,12,20,20,42],[0,0,85,65,65,5],[-42,-42,10,-38,-38,0],[76,-10,0,60,-15,30]]
function rot(n,x,y,z){let b=bones[n];if(!b)return;let w=rest[n].w;b.quaternion.multiply(w.clone().invert().multiply(new T.Quaternion().setFromEuler(new T.Euler(x,y,z))).multiply(w))}
function shift(n,value){let b=bones[n];if(b)b.position.add(new T.Vector3(0,value*height*.00015,0).applyQuaternion(rest[n].w.clone().invert()).applyQuaternion(rest[n].q))}
function apply(){
for(let [n,b] of Object.entries(bones)){b.position.copy(rest[n].p);b.quaternion.copy(rest[n].q)}
let a=settings.f||vals[face]
for(let [i,k] of ['L','R'].entries()){
let sign=i?-1:1,arm=vrm?.humanoid.getRawBoneNode(i?'rightUpperArm':'leftUpperArm')?.name||'Arm_1_'+k
if(pose!==4)rot(arm,0,0,sign*(pose===2?.96:pose===1&&i?.8:-1.27))
shift('Mouth_Corner_'+k,a[i]);shift('Head_Eyeblow_'+k,a[3+i]);shift('Head_Eyeblow_'+k+'_1',a[3+i]);shift('Head_Cheek_'+k,a[5])}
shift('Mouth_Joe',-a[2]);rot(vrm?.humanoid.getRawBoneNode('head')?.name||'Head',0,0,[0,.14,0,-.32,0][pose])
for(let [n,v] of Object.entries(settings.r||{}))rot(n,...v.map(t=>t*pi/180))
let em=vrm?.expressionManager;if(em){em.resetValues();em.setValue(['neutral','happy','surprised','angry','happy'][face],1);em.update()}
}
let paths=['M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0M8 10h.2M16 10h.2M8 14q4 5 8 0','M10 4a2 2 0 1 1 4 0 2 2 0 1 1-4 0M3 6l9 4 9-4M12 10v5l-6 7m6-7 6 7','M8 4l8 4 3 12H5L8 4ZM7 15h11M6 4a2 2 0 1 1 4 0 2 2 0 1 1-4 0','M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3','M12 16V3m-6 6 6-6 6 6M3 15v6h18v-6','M3 7h5l2-3h4l2 3h5v13H3ZM8 13a4 4 0 1 1 8 0 4 4 0 1 1-8 0','M4 10a8 8 0 1 1 1 7M4 4v6h6']
function btn(p,t,fn,i,active=false){let b=document.createElement('button');b.innerHTML=(paths[i]?'<svg viewBox="0 0 24 24"><path d="'+paths[i]+'"/></svg>':'')+t;b.onclick=fn;b.classList.toggle('active',active);p.append(b);return b}
function download(url,name){let a=document.createElement('a');a.href=url;a.download='INKMAS.'+name;a.click()}
btn($('nav'),'导入角色',()=>{$('#file').accept='.vrm,.glb';$('#file').click()},4)
btn($('nav'),'拍照',()=>{let old=r.getPixelRatio();r.setPixelRatio(Math.min(3,2560/Math.max(V.clientHeight,V.clientWidth)));r.render(s,c);let a=document.createElement('canvas');a.width=V.clientWidth*r.getPixelRatio();a.height=V.clientHeight*r.getPixelRatio();let ctx=a.getContext('2d');ctx.fillStyle='#17495c';ctx.fillRect(0,0,a.width,a.height);ctx.drawImage(r.domElement,0,0);download(a.toDataURL(),'png');r.setPixelRatio(old)},5,true)
btn($('footer'),'复位',home,6);btn($('footer'),'面部特写',()=>{c.position.set(0,2.47,3.45);o.target.set(0,2.19,0);o.update()})
let panel=$('#panel'),el=(tag,t,p=panel)=>{let e=document.createElement(tag);e.textContent=t;p.append(e);return e}
function slider(t,v,min,max,fn){let l=el('label',t),i=el('input','',l),out=el('output',v,l);i.type='range';i.min=min;i.max=max;i.value=v;i.oninput=()=>{out.value=i.value;fn(+i.value);apply()}}
function ui(){$('aside').scrollTop=0;
$('section').replaceChildren();panel.replaceChildren()
;['表情','姿势','配饰','场景'].forEach((n,i)=>btn($('section'),n,()=>{tab=i;ui()},i,i===tab))
let row=()=>el('div','').className='row'
if(tab<2){el('h4',tab?'身体姿势':'表情预设');row();(tab?poses:faces).forEach((n,i)=>btn(panel.lastChild,n,()=>{if(tab){pose=i;delete settings.r}else{face=i;delete settings.f}apply();ui()},-1,i===(tab?pose:face)))}
if(!tab){if(bones.Mouth_Joe){el('h4','面部微调');params.forEach((n,i)=>slider(n,(settings.f||vals[face])[i],i===2?0:-100,100,v=>{settings.f??=[...vals[face]];settings.f[i]=v}))}else el('small','导入角色仅响应模型自带的 VRM 表情。')}
if(tab===1){if(joint){el('h4','骨骼旋转');let select=el('select','');for(let k in bones)el('option',k,select);select.value=joint;select.onchange=()=>{joint=select.value;ui()};let a=(settings.r??={})[joint]??=[0,0,0];['X','Y','Z'].forEach((k,i)=>slider(k,a[i],-180,180,v=>a[i]=v));btn(panel,'重置关节',()=>{delete settings.r[joint];apply();ui()})}else el('small','当前模型不含骨骼')}
if(tab===2){el('h4','圣诞帽');btn(panel,hat.visible?'摘下帽子':'戴上帽子',()=>{hat.visible=!hat.visible;ui()});slider('大小',Math.round(hat.scale.x*245/height),40,200,v=>hat.scale.setScalar(height*v/245));for(let k of ['x','y','z'])slider(k.toUpperCase(),Math.round(hat.position[k]*100/height),-100,150,v=>hat.position[k]=v*height/100)}
if(tab===3){el('h4','布景');for(let [n,a] of [['飘雪',flakes],['玻璃球',glass],['树与礼物',decor],['背景',bg]]){let l=el('label',n),i=el('input','',l);i.type='checkbox';i.checked=a.visible;i.onchange=()=>a.visible=i.checked}slider('主光强度',Math.round(s.children[1].intensity*10),0,60,v=>s.children[1].intensity=v/10);btn(panel,'恢复默认角色',init)}
}
btn($('article'),'导入造型',()=>{$('#file').accept='.json';$('#file').click()})
btn($('article'),'保存造型',()=>download(URL.createObjectURL(new Blob([JSON.stringify({pose,face,settings,hat:{visible:hat.visible,size:hat.scale.x/height,position:hat.position.toArray().map(x=>x/height)}})])),'json'),-1,true)
async function read(f){try{if(f.name.endsWith('.json')){let q=JSON.parse(await f.text());if(!poses[q.pose]||!faces[q.face]||!q.settings||Object.values(q.settings.r||{}).some(a=>!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))||q.settings.f&&(!Array.isArray(q.settings.f)||q.settings.f.length!==6||!q.settings.f.every(Number.isFinite)))throw Error();if(q.hat!==undefined){
 const {visible,size,position}=q.hat
 if(typeof visible!=='boolean'||!Number.isFinite(size)||size<=0||size>2||!Array.isArray(position)||position.length!==3||!position.every(x=>Number.isFinite(x)&&Math.abs(x)<100))throw Error()
 hat.visible=visible;hat.scale.setScalar(size*height);hat.position.fromArray(position).multiplyScalar(height)
}
({pose,face,settings}=q);apply();ui()}else await load(await f.arrayBuffer())}catch(e){console.error(e);tell('文件无法读取，请检查格式')}}
$('#file').onchange=e=>{if(e.target.files.length)read(e.target.files[0]);e.target.value=''}
ondragover=e=>e.preventDefault();ondrop=e=>{e.preventDefault();if(e.dataTransfer.files.length)read(e.dataTransfer.files[0])}
async function init(){await load(await (await fetch('model.vrm')).arrayBuffer())}
init().catch(e=>{console.error(e);tell('角色加载失败')})
let last=0;r.setAnimationLoop(t=>{if(document.hidden||t-last<31)return;let dt=Math.min(.06,(t-last)/1000);last=t;flurry(dt);r.render(s,c)})
btn($('footer'),'扬雪',()=>{flakes.visible=true;burst=5;if(tab===3)ui()},3)
for(let [x,z,d] of [[0,.23,1.12],[-1,-.52,1.3],[1.11,-.61,1],[.99,.32,.9],[-1,.55,.8]]){
let shadow=mesh(new T.PlaneGeometry(d,d),new T.MeshBasicMaterial({color:0x123048,map:glow,transparent:true,opacity:.54,depthWrite:false}),x,.417,z,decor);shadow.rotation.x=-pi/2}
