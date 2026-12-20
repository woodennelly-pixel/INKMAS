// Run with node seated-arm.test.cjs. Check the normalized arm chain without a renderer.
const {readFileSync}=require('node:fs')
const vm=require('node:vm')
const assert=require('node:assert/strict')
const {Object3D,Vector3:K,Quaternion:G,Matrix4:J,MathUtils:U}=require('three')
const rig={K,G,J,U,Ud:x=>U.smoothstep(x,0,1),fingers(){}}
for(const [file,start,end] of [['performance.js','aimArm','fingers'],['extras.js','seatedArm','snowSeatPose']]){
 const src=readFileSync(require('node:path').join(__dirname,file),'utf8')
 vm.runInNewContext(src.slice(src.indexOf('function '+start+'('),src.indexOf('function '+end+'(')),rig)
}
for(const side of [-1,1]){
 const key=side===1?'left':'right'
 const bones=new Map(),base=new Object3D()
 const chain=['UpperArm','LowerArm','Hand'].map(part=>{
  const joint=new Object3D()
  bones.set(key+part,{node:joint})
  return joint
 })
 const [arm,forearm,hand]=chain
 base.add(arm);arm.add(forearm);forearm.add(hand)
 arm.position.set(side*.08,.52,1.03)
 forearm.position.x=side*.18
 hand.position.x=side*.18
 const pose={bones,vrm:{humanoid:{getNormalizedBoneNode:()=>true}}}
 for(const move of ['catch','stretch']){
  let previous
  for(let i=0;i<=240;i++){
   const reach=U.smoothstep(1-Math.abs(i-120)/120,0,1)
   rig.seatedArm(pose,key,side,1,move==='catch'?reach:0,move==='stretch'?reach:0)
   const world=hand.getWorldQuaternion(new G())
   const palm=new K(0,-1,0).applyQuaternion(world)
   if(i===0||i===240)assert(palm.y<-.98,'brace palm-down')
   if(move==='catch'){
    if(i===60||i===180)assert(palm.x*side<-.7,'turn inward, thumb up')
    if(i===120)assert(palm.y>.98,'catch palm-up')
   }
   assert(hand.quaternion.angleTo(new G())<1.24,'avoid over-rotating the wrist')
   const rotations=[world,...chain.map(joint=>joint.quaternion.clone())]
   if(previous)rotations.forEach((q,n)=>assert(q.angleTo(previous[n])<.09,'continuous arm and wrist rotation'))
   previous=rotations
  }
 }
}
console.log('Both hands passed seated arm rotation checks')
