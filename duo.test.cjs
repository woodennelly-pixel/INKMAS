const fs=require('node:fs')
const vm=require('node:vm')
const assert=require('node:assert/strict')
const api={U1:null}
for(const name of ['scene-layout.js','duo.js']){
 vm.runInNewContext(fs.readFileSync(__dirname+'/'+name,'utf8'),api)
}
const layout=api.christmasLayout()
const a=api.pairStart(0),b=api.pairStart(1)
assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>1.1)
for(const [actor,other] of [[a,b],[b,a]]){
 const allowed=(x,z)=>api.pairCanPlace(layout,other,x,z)
 assert.ok(allowed(actor.x,actor.z))
 assert.ok(!allowed(other.x,other.z))
 assert.ok(!allowed(other.x*.9,other.z))
 assert.ok(!allowed(actor.x,1.52))
 assert.ok(!allowed(actor.x,.3))
 for(const gift of layout.gifts)assert.ok(!allowed(gift.x,gift.z))
 for(const yaw of [0,actor.yaw*Math.PI/180,Math.PI/2,-Math.PI/2,Math.PI]){
  const p={x:actor.x,z:actor.z,y:1.63}
  const t=api.pairGlassLimit(p,yaw)
  assert.ok(t>0)
  assert.ok(Math.abs(Math.hypot(p.x+Math.sin(yaw)*t,p.y-1.27,p.z+Math.cos(yaw)*t)-2.10)<1e-7)
 }
}
console.log('Duo placement, spacing, obstacles and glass reach passed.')

// The greeting uses the current spacing and the shorter turn, even at ±180°.
api.Ud=t=>{const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x)}
api.Wd=(t,l,r)=>Math.sin(Math.PI*Math.max(0,Math.min(1,(t-l)/(r-l))))**2
for(const [first,second] of [[a,b],[b,a]]){
 for(const yaw of [-180,-45,0,137,180]){
  const plan=api.pairWavePlan({...first,yaw},second,{x:0,z:8},false)
  assert.ok(Math.abs(plan.turn)<=Math.PI)
  const facing=plan.start+plan.turn+plan.neck
  const expected=Math.atan2(second.x-first.x,second.z-first.z)
  assert.ok(Math.cos(facing-expected)>.99999)
 }
}
assert.ok(api.pairWaveBeats(1.63,false).lift>.85)
assert.equal(api.pairWaveBeats(1.63,true).lift,0)
for(const reply of [false,true]){
 for(const t of [0,5.8]){
  const sample=api.pairWaveBeats(t,reply)
  for(const v of Object.values(sample))assert.ok(Math.abs(v)<1e-9)
 }
 const both=api.pairWaveBeats(2.75,reply)
 assert.equal(both.lift,1)
 assert.equal(both.pivot,1)
}
console.log('Wave timing, shortest turn and return passed.')

api.U={clamp:(x,a,b)=>Math.min(b,Math.max(a,x)),lerp:(a,b,t)=>a+(b-a)*t}
const start=api.pairSnowBeats(0,false)
const end=api.pairSnowBeats(10.8,true)
for(const k of ['stand','pivot','gaze','sky','lift','follow','joy','close','opacity']){
 assert.equal(start[k],0)
 assert.equal(end[k],0)
}
assert.ok(api.pairSnowBeats(1.8,true).gaze>.99)
assert.equal(api.pairSnowBeats(3.88,false).sky,1)
assert.equal(api.pairSnowBeats(6.16,false).fall,1)
assert.ok(api.pairSnowBeats(6.16,true).fall<1)
for(const reply of [false,true]){
 const hold=api.pairSnowBeats(8.48,reply)
 for(const k of ['lift','fall','opacity','close','joy'])assert.equal(hold[k],1)
 for(let frame=0;frame<270;frame++){
  const b=api.pairSnowBeats(frame*.04,reply)
  if(b.fall===1&&b.opacity>.5)assert.ok(b.lift>.98)
 }
}
for(const [first,second] of [[a,b],[b,a]]){
 const plan=api.pairWavePlan(first,second,{x:0,z:8},false)
 const inward=api.pairSnowPlan(first,second,plan)
 assert.ok(inward.sign*(second.x-first.x)>0)
 const near=api.pairSnowPlan(first,{x:first.x+inward.sign*.84},plan)
 assert.equal(near.sign,-inward.sign)
 assert.ok(Math.abs(inward.target-plan.start-plan.turn)<=Math.PI)
}
const values={blink:.16,happy:0,surprised:0}
const standard={pairBlink:[['blink',.16]],pairCue:{joy:1,close:1},vrm:{expressionManager:{
 getExpression:k=>k in values,setValue:(k,v)=>values[k]=v,update(){}
}}}
api.standardPairFace(standard,'surprise')
assert.equal(values.blink,1)
assert.ok(values.happy>.5)
assert.equal(values.surprised,0)
console.log('Paired snowfall, staggered landings, hand choice and smile passed.')

// Hug travel must stay synchronized, even though the selected actor opens
// their arms first. At rest none of the temporary pose offsets should remain.
for(const t of [0,8.8]){
 for(const reply of [false,true]){
  for(const v of Object.values(api.pairHugBeats(t,reply)))assert.ok(Math.abs(v)<1e-8)
 }
}
for(let frame=0;frame<=220;frame++){
 const t=frame/25
 const left=api.pairHugBeats(t,false),right=api.pairHugBeats(t,true)
 assert.equal(left.travel,right.travel)
 if(left.close===1&&right.close===1){
  assert.equal(left.travel,1)
  assert.equal(left.wrap,1)
  assert.equal(right.wrap,1)
 }
}
assert.ok(api.pairHugBeats(1.47,false).lift>api.pairHugBeats(1.47,true).lift)
const plan=(a,width=.081)=>({a,plan:{start:a.yaw*Math.PI/180,width}})
for(const actors of [[plan(a),plan(b)],[plan(b),plan(a,.15)],[plan({x:0,z:.52,yaw:180}),plan({x:0,z:1.4,yaw:0})]]){
 const path=api.pairHugPath(actors,layout)
 assert.ok(path)
 const [l,r]=path
 const gap=Math.hypot(l.x-r.x,l.z-r.z)
 assert.ok(gap>=.29&&gap<=.47)
 for(const [i,h] of path.entries()){
  const {a}=actors[i]
  assert.ok(api.scenePathClear(layout.floor,a.x,a.z,h.x,h.z))
  assert.ok(Math.abs(h.turn)<=Math.PI)
  assert.ok(Math.abs(Math.sin(h.facing)-(path[1-i].x-h.x)/gap)<1e-8)
 }
}
assert.equal(api.pairHugPath([plan(a),plan(b)],{floor:{...layout.floor,radius:.1}}),null)
console.log('Hug timing, approach paths, reversed slots and blocked routes passed.')
