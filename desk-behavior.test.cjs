const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const s=readFileSync(require('node:path').join(__dirname,'extras.js'),'utf8')
const api={
 document:{hidden:false},
 selectMove:(w,key)=>{w.poses.action=key},
 planActivity:(w,settings)=>{w.plan=settings;return true}
}
require('node:vm').runInNewContext(s.slice(s.indexOf('const deskRates='),s.indexOf('function installCompanion(')),api)
assert.equal(api.deskPreferences({rate:'invalid'}).rate,'normal')
for(const [rate,min,max] of [['quiet',60,120],['normal',20,45],['lively',8,20]]){
 const d={behavior:api.deskPreferences({rate})}
 assert.equal(api.deskInterval(d,()=>0),min)
 assert.equal(api.deskInterval(d,()=>1),max)
 d.session='focus';assert(api.deskInterval(d,()=>0)>min)
 d.session='rest';assert(api.deskInterval(d,()=>1)<max)
}
for(let mask=0;mask<8;mask++){
 const walk=!!(mask&1),motion=!!(mask&2),scene=!!(mask&4)
 const d={remaining:0,behavior:api.deskPreferences({walk,motion,scene})}
 const w={poses:{action:'idle'},companion:d}
 api.companionStep(w,.05)
 assert.equal(!!w.plan,walk||scene)
 if(w.plan){assert.equal(w.plan.walk,walk);assert.equal(w.plan.scene,scene)}
 if(!walk&&!scene)assert.equal(w.poses.action!=='idle',motion)
 if(motion){
  d.remaining=0;d.session='focus';w.poses.action='idle';w.plan=null
  api.companionStep(w,.05)
  assert(!w.plan&&['look','sit'].includes(w.poses.action))
 }
}
console.log('Desk settings passed for all eight switch combinations and three rates')
