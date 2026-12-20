// Run with node scene-layout.test.cjs. The browser build concatenates this
// source into one module, so exercise the same code without requiring WebGL.
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const assert=require('node:assert/strict')
const api={}
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'scene-layout.js'),'utf8'),api)
const {christmasLayout,scenePathClear,sceneStop,chooseWalkTarget,bindSceneFloor}=api
const layout=christmasLayout(),{spawn,floor}=layout
const clear=(a,b)=>scenePathClear(floor,a.x,a.z,b.x,b.z)
assert(clear(spawn,spawn))
for(const id of Object.keys(layout.stops)){
 const stop=sceneStop(layout,id)
 assert(stop&&Number.isFinite(stop.yaw)&&clear(spawn,stop),id)
 const face=layout.stops[id].face
 if(face){
  const dx=face.x-stop.x,dz=face.z-stop.z
  assert(Math.abs(dx*Math.cos(stop.yaw)-dz*Math.sin(stop.yaw))<1e-9,id)
  assert(dx*Math.sin(stop.yaw)+dz*Math.cos(stop.yaw)>0,id)
 }
}
assert.equal(sceneStop(layout,'missing'),null)
assert(!clear(spawn,{x:0,z:floor.radius+.01}))
assert(!clear(spawn,{x:.4,z:.39})) // cabin
for(const o of floor.obstacles)assert(!clear(spawn,o))
const testFloor={minZ:-2,radius:2,walls:[],obstacles:[{x:0,z:0,clearance:.4}]}
assert(!scenePathClear(testFloor,-1,0,1,0))
assert(scenePathClear(testFloor,-1,.41,1,.41))
assert(!scenePathClear(testFloor,0,NaN,0,1))
let seed=12425
const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
for(const [ox,oz] of [[0,0],[.23,-.25],[-.39,.22]]){
 const p={initialX:spawn.x+ox,initialZ:spawn.z+oz}
 bindSceneFloor(p,layout)
 let prev=spawn,walks=0
 for(let i=0;i<1000;i++){
  const target=chooseWalkTarget(p,random)
  if(!target)continue
  const point={x:target.x-ox,z:target.z-oz}
  assert(clear(prev,point))
  assert(Math.hypot(point.x,point.z)<=floor.walkRadius)
  assert(Math.hypot(point.x-prev.x,point.z-prev.z)>=.32-1e-9)
  p.initialX=target.x;p.initialZ=target.z;prev=point;walks++
 }
 assert(walks>990)
 assert.equal(p.navigation.home.x,spawn.x+ox)
 assert.equal(p.navigation.home.z,spawn.z+oz)
 console.log('offset',ox,oz,'walks',walks)
}
const blocked=christmasLayout()
blocked.floor.obstacles.push({...spawn,clearance:2})
const p={initialX:spawn.x,initialZ:spawn.z}
bindSceneFloor(p,blocked)
assert.equal(chooseWalkTarget(p),null)
assert.equal(sceneStop(blocked,'centre'),null)
console.log('Scene layout tests passed')

// When both props are reachable, choose a destination before choosing a pose.
const cabinAndTree=christmasLayout()
delete cabinAndTree.stops.giftLeft
delete cabinAndTree.stops.giftRight
delete cabinAndTree.stops.centre
delete cabinAndTree.stops.snow
delete cabinAndTree.stops.front
const nav={layout:cabinAndTree}
const visit=(t,lit=false)=>api.chooseVisitTarget(nav,spawn.x,spawn.z,lit,()=>t)
assert.equal(visit(0).id,'tree')
assert.equal(visit(.6).kind,'warmWindow')
nav.lastStop='tree'
assert.equal(visit(0).kind,'peek')
nav.lastStop='window'
assert.equal(visit(.5).kind,'light')
assert.notEqual(visit(.5,true).kind,'light')
nav.lastVisit='wish'
assert.equal(visit(.9,true).kind,'watch')
nav.lastTreeAction='wish';nav.lastVisit='peek'
assert.equal(visit(.9,true).kind,'watch')
const near=layout.stops.window
assert.equal(api.chooseVisitTarget(nav,near.x,near.z,false,()=>0),null)
assert.equal(api.chooseVisitTarget({layout:blocked},spawn.x,spawn.z,false,()=>0),null)
const onlyWindow=cabinAndTree
delete onlyWindow.stops.tree
assert.equal(api.chooseVisitTarget({layout:onlyWindow},spawn.x,spawn.z,false,()=>0).id,'window')
console.log('Scene activity tests passed')

// Both floor gifts must be reachable, and the return trip must be clear.
for(const [id,index] of [['giftLeft',2],['giftRight',3]]){
 const stop=layout.stops[id]
 assert.equal(stop.face,layout.gifts[index])
 assert(clear(stop,spawn))
 for(const [t,expected] of [[.05,'inspect'],[.95,'pickup']]){
  let samples=[id==='giftLeft'?.42:.59,t]
  const selected=api.chooseVisitTarget({layout},spawn.x,spawn.z,false,()=>samples.shift())
  assert.equal(selected.id,id)
  assert.equal(selected.kind,expected)
 }
}
console.log('Gift stop tests passed')

const central=christmasLayout()
central.stops={centre:central.stops.centre}
for(const [i,kind] of ['wave','stretch','cheer'].entries()){
 const v=api.chooseVisitTarget({layout:central},.31,.87,false,()=>(i+.5)/3)
 assert.equal(v.kind,kind)
 assert.equal(v.yaw,0)
 assert.equal(v.x,spawn.x)
 assert.equal(v.z,spawn.z)
}
assert.equal(api.chooseVisitTarget({layout:central},spawn.x,spawn.z,false),null)
assert.equal(layout.stops.giftRight.face.style,'green')
for(const [key,stop] of Object.entries(layout.stops)){
 assert(clear(stop,layout.stops.giftRight)||clear(stop,spawn),key)
}
console.log('Centre and green gift routes passed')

const snowOnly=christmasLayout()
snowOnly.stops={snow:snowOnly.stops.snow}
for(const [i,kind] of ['sitQuiet','snowWatch','snowRest'].entries()){
 const nav={layout:snowOnly}
 const v=api.chooseVisitTarget(nav,spawn.x,spawn.z,false,()=>(i+.5)/3)
 assert.equal(v.kind,kind)
 assert.equal(v.yaw,0)
 assert(clear(v,spawn))
 nav.lastSnowAction=kind
 nav.lastVisit='wave'
 for(const t of [.1,.9])assert.notEqual(api.chooseVisitTarget(nav,spawn.x,spawn.z,false,()=>t).kind,kind)
 assert.equal(api.chooseVisitTarget(nav,v.x,v.z,false),null)
}
console.log('Snow seat routes and repeated actions passed')

// Leave room for both planted hands, including the longer fingers. The
// seven cabin stepping stones are placed by the original scene builder.
const seat=layout.stops.snow
for(let i=0;i<7;i++){
 const x=.91-i*.048+Math.sin(i*.65)*.16,z=.09+i*.183
 const dx=Math.max(0,Math.abs(x-seat.x)-.52)
 const dz=Math.max(0,Math.abs(z-seat.z)-.19)
 const rx=Math.hypot(.11*Math.cos(i*.71),.067*Math.sin(i*.71))
 const rz=Math.hypot(.11*Math.sin(i*.71),.067*Math.cos(i*.71))
 assert(dx>rx||dz>rz,'seated hands must clear the path')
}
console.log('Snow seat hand clearance passed')

// Front visits use a camera-facing arc. A house or a gift must never
// force the actor to walk through scenery to reach the glass.
const frontOnly=christmasLayout()
frontOnly.stops={front:frontOnly.stops.front}
for(const azimuth of [-1.3,-.6,0,.45,1.3]){
 const nav={layout:frontOnly,azimuth}
 for(const [i,kind] of ['peer','hello','highFive'].entries()){
  const v=api.chooseVisitTarget(nav,spawn.x,spawn.z,false,()=>(i+.5)/3)
  assert.equal(v.kind,kind)
  assert(clear(spawn,v)&&clear(v,spawn))
  assert(Math.abs(Math.hypot(v.x,v.z)-frontOnly.stops.front.z)<1e-7)
  assert.equal(Math.sign(v.yaw),Math.sign(azimuth))
  assert(Math.abs(v.yaw)<=Math.abs(azimuth))
  const other={...nav,lastFrontAction:kind,lastVisit:'stretch'}
  assert.notEqual(api.chooseVisitTarget(other,spawn.x,spawn.z,false,()=>(i+.5)/3).kind,kind)
 }
}
assert.equal(api.chooseVisitTarget({layout:frontOnly,azimuth:Math.PI},spawn.x,spawn.z,false),null)
assert.equal(api.frontStop(blocked,spawn.x,spawn.z,0),null)
console.log('Camera-facing visits and return routes passed')
