// Use Snowglobe's own importer to preserve its sizing, pose and ground contact.
async function loadDefaultAvatar(){
  const request=V1
  try{
    const response=await fetch('./model.vrm')
    if(!response.ok)throw Error('Model unavailable')
    const blob=await response.blob()
    if(request===V1)await n0(new File([blob],'INKMAS.vrm'))
  }catch(error){console.warn(error)}
}
const receiveCard=installCards(U1)
if(U1)loadDefaultAvatar().finally(receiveCard)
else receiveCard()
