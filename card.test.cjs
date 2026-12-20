const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const code=readFileSync(require('node:path').join(__dirname,'card.js'),'utf8')
const api={TextEncoder,TextDecoder,btoa,atob}
require('node:vm').runInNewContext(code.slice(0,code.indexOf('function cardLetter')),api)
const card={to:'小鱼',from:'INKMAS',message:'愿你喜欢的事，都有好消息。❄️',move:'wave',bg:1}
for(const move of ['wave','greet','wish','look','embrace','cheer'])for(let bg=0;bg<5;bg++){
 const data={...card,move,bg}
 const url=new URL(api.cardURL(data))
 assert.equal(url.origin,'https://woodennelly-pixel.github.io')
 assert.equal(url.search,'')
 assert.deepEqual({...api.readCard(url.hash)},data)
}
for(const changes of [{to:'a'.repeat(13)},{message:' '},{from:'a'.repeat(13)},{message:'a'.repeat(61)},{move:'constructor'},{move:'idle'},{bg:5},{bg:'1'}]){
 assert.equal(api.readCard(new URL(api.cardURL({...card,...changes})).hash),null)
}
assert.equal(api.readCard('#card1=invalid'),null)
console.log('Card links passed all 30 presets and malformed input checks')
