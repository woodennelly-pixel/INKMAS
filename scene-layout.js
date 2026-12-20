// Positions are in miniature coordinates. Clearance includes space for a walking
// character; a stop is a place to stand, not the centre of the object.
function christmasLayout(){
 const spawn={x:-.1,y:.177,z:.72}
 const tree={x:-.77,z:-.26,scale:1,clearance:.94}
 const fir={x:-.18,z:-1.04,scale:.53,clearance:.69}
 const cabin={x:.71,y:.18,z:-.5,yaw:-.27,frontClearance:.95,window:[-.4,.56,.535],pane:[-.33,.49,.508]}
 const gifts=[
  {x:-.97,z:.62,style:'red',width:.34,height:.23,yaw:.24,clearance:.55},
  {x:-1.22,z:.29,style:'mint',width:.26,height:.29,yaw:-.32,clearance:.51},
  {x:-.71,z:.71,style:'cream',width:.20,height:.19,yaw:-.17,clearance:.46},
  {x:.96,z:.51,style:'green',width:.25,height:.19,yaw:.37,clearance:.53}
 ]
 const star=[tree.x,.145+2.25*tree.scale,tree.z+.005*tree.scale]
 const [wx,wy,wz]=cabin.pane
 const windowPoint={y:cabin.y+wy,x:cabin.x+wx*Math.cos(cabin.yaw)+wz*Math.sin(cabin.yaw),
                    z:cabin.z-wx*Math.sin(cabin.yaw)+wz*Math.cos(cabin.yaw)}
 const floor={
  // Safe centre radius inside the glass, with the back reserved for scenery.
  radius:1.51,walkRadius:1.26,minZ:.39,
  sample:{left:-.52,right:.70,back:.4,front:1.24},
  obstacles:[tree,fir,...gifts],walls:[cabin]
 }
 const stops={
  tree:{x:-.16,z:.5,face:tree,activities:['watch','light','wish']},
  window:{x:-.04,z:.412,face:windowPoint,activities:['peek','warmWindow']},
  giftLeft:{x:-.245,z:.81,face:gifts[2],activities:['inspect','pickup']},
  giftRight:{x:.48,z:.75,face:gifts[3],activities:['inspect','pickup']},
  centre:{x:spawn.x,z:spawn.z,yaw:0,activities:['wave','stretch','cheer']},
  snow:{x:-.11,z:1.03,yaw:0,activities:['sitQuiet','snowWatch','snowRest']},
  front:{x:0,z:1.50,yaw:0,activities:['peer','hello','highFive']}
 }
 return {id:'christmas',spawn,floor,stops,tree,fir,cabin,gifts,star,windowPoint}
}

// Convex boundary tests are sufficient at both ends. For round obstacles
// check the closest point along the whole segment, including a zero-length step.
function scenePathClear(floor,x,z,X,Z){
 const dx=X-x,dz=Z-z
 const {radius,minZ,walls,obstacles}=floor
 if(![x,z,X,Z].every(Number.isFinite))return false
 if(Math.max(Math.hypot(x,z),Math.hypot(X,Z))>radius||Math.min(z,Z)<minZ)return false
 for(const wall of walls){
  const nx=Math.sin(wall.yaw),nz=Math.cos(wall.yaw)
  if(Math.min((x-wall.x)*nx+(z-wall.z)*nz,(X-wall.x)*nx+(Z-wall.z)*nz)<wall.frontClearance)return false
 }
 for(const o of obstacles){
  const t=Math.max(0,Math.min(1,((o.x-x)*dx+(o.z-z)*dz)/(dx*dx+dz*dz||1)))
  if(Math.hypot(x+t*dx-o.x,z+t*dz-o.z)<o.clearance)return false
 }
 return true
}
function sceneStop(layout,id){
 const s=layout.stops[id]
 if(!s||!scenePathClear(layout.floor,s.x,s.z,s.x,s.z))return null
 return {x:s.x,z:s.z,yaw:s.face?Math.atan2(s.face.x-s.x,s.face.z-s.z):s.yaw}
}

// Only a glass visit uses the outer strip. Keep clear of the props on
// either side and always leave a path back to the middle.
function frontStop(layout,x,z,azimuth){
 const {floor,spawn}=layout
 const radius=layout.stops.front.z
 const angle=Math.max(-.63,Math.min(.63,azimuth))
 for(let i=0;i<=10;i++){
  const yaw=angle*(1-i/10),X=radius*Math.sin(yaw),Z=radius*Math.cos(yaw)
  if(scenePathClear(floor,x,z,X,Z)&&scenePathClear(floor,X,Z,spawn.x,spawn.z))return {x:X,z:Z,yaw}
 }
 return null
}

// Pick a reachable destination first, so the number of actions at a stop
// does not bias its probability. Prefer a different place on each visit.
function chooseVisitTarget(nav,x,z,lit,random=Math.random){
 const {layout}=nav,options=[]
 for(const [id,entry] of Object.entries(layout.stops)){
  if(!entry.activities?.length)continue
  const stop=id==='front'?frontStop(layout,x,z,nav.azimuth||0):sceneStop(layout,id)
  if(!stop||Math.hypot(stop.x-x,stop.z-z)<=.15||!scenePathClear(layout.floor,x,z,stop.x,stop.z))continue
  if(id.startsWith('gift')&&!scenePathClear(layout.floor,stop.x,stop.z,layout.spawn.x,layout.spawn.z))continue
  const previous=(id==='tree'?nav.lastTreeAction:id==='snow'?nav.lastSnowAction:id==='front'?nav.lastFrontAction:null)??nav.lastVisit
  const actions=entry.activities.filter(a=>a!==previous&&(a!=='light'||!lit))
  if(id==='front'&&Math.abs((nav.azimuth||0)-stop.yaw)>1.18)continue
  if(actions.length)options.push({id,stop,actions})
 }
 if(!options.length)return null
 const other=options.filter(item=>item.id!==nav.lastStop)
 const pick=items=>items[Math.floor(random()*items.length)]
 const {id,stop,actions}=pick(other.length?other:options)
 return {...stop,id,kind:pick(actions)}
}

// The centre of the imported bounding box may not be the VRM's local origin.
// Keep the offset fixed for the entire session, even after many walks.
function bindSceneFloor(p,layout){
 const home={x:p.initialX,z:p.initialZ}
 p.navigation={layout,home,offsetX:home.x-layout.spawn.x,offsetZ:home.z-layout.spawn.z}
}
function chooseWalkTarget(p,random=Math.random){
 const {layout,home,offsetX,offsetZ}=p.navigation
 const {floor}=layout,{left,right,back,front}=floor.sample
 const x=p.initialX-offsetX,z=p.initialZ-offsetZ
 for(let i=0;i<40;i++){
  const returning=i===39||(!i&&random()<.3)
  const X=returning?layout.spawn.x:left+random()*(right-left)
  const Z=returning?layout.spawn.z:back+random()*(front-back)
  if(Math.hypot(X,Z)>floor.walkRadius||Math.hypot(X-x,Z-z)<.32||!scenePathClear(floor,x,z,X,Z))continue
  return returning?home:{x:X+offsetX,z:Z+offsetZ}
 }
 return null
}
