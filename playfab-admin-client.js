/* CHIMPS RUNNERS — PlayFab browser authentication + CloudScript client.
   The browser only receives a player session ticket. Title Secret Keys stay in PlayFab. */
(function(){
'use strict';
const CFG=window.CHIMPS_CONFIG||{};
const TITLE=String(CFG.playFabTitleId||'').trim();
const STORAGE='chimps.playfab.customid.v1';
let sessionTicket='',playFabId='',ready=null;
function b64url(bytes){let s='';bytes.forEach(v=>s+=String.fromCharCode(v));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function getCustomId(){
 let id='';try{id=localStorage.getItem(STORAGE)||''}catch(e){}
 if(!/^[A-Za-z0-9_-]{40,60}$/.test(id)){
  const bytes=crypto.getRandomValues(new Uint8Array(32));id=b64url(bytes);
  try{localStorage.setItem(STORAGE,id)}catch(e){throw Error('This browser cannot store the secure game identity.')}
 }
 return id;
}
async function post(path,body,auth){
 const headers={'Content-Type':'application/json'};
 if(auth)headers['X-Authorization']=auth;
 const res=await fetch('https://'+TITLE+'.playfabapi.com/Client/'+path,{method:'POST',headers,body:JSON.stringify(body)});
 const json=await res.json().catch(()=>({}));
 if(!res.ok||json.error)throw Error((json.errorMessage||json.error||('PlayFab HTTP '+res.status))+'');
 return json.data||{};
}
async function login(){
 if(ready)return ready;
 ready=(async()=>{
  if(!TITLE||TITLE==='SET_PLAYFAB_TITLE_ID')throw Error('Set playFabTitleId in chimps-config.js first.');
  if(!crypto||!crypto.getRandomValues)throw Error('Secure browser crypto is required.');
  const data=await post('LoginWithCustomID',{TitleId:TITLE,CustomId:getCustomId(),CreateAccount:true});
  if(!data.SessionTicket||!data.PlayFabId)throw Error('PlayFab did not return a valid player session.');
  sessionTicket=data.SessionTicket;playFabId=data.PlayFabId;
  const boot=await call('GetForestRunnersAdminBootstrap',{});
  return boot;
 })().catch(e=>{ready=null;throw e});
 return ready;
}
async function call(functionName,params){
 if(!sessionTicket)throw Error('Not signed in to the game backend.');
 const headers={'Content-Type':'application/json','X-Authorization':sessionTicket};
 const res=await fetch('https://'+TITLE+'.playfabapi.com/Client/ExecuteCloudScript',{
  method:'POST',headers,body:JSON.stringify({FunctionName:functionName,FunctionParameter:params||{},GeneratePlayStreamEvent:true,RevisionSelection:'Live'})
 });
 const json=await res.json().catch(()=>({}));
 if(!res.ok||json.error)throw Error(json.errorMessage||json.error||('CloudScript HTTP '+res.status));
 const data=json.data||{};
 if(data.Error)throw Error(data.Error.Message||data.Error.Error||'CloudScript execution failed.');
 if(data.ExecutionErrors&&data.ExecutionErrors.length)throw Error(data.ExecutionErrors[0].Message||'CloudScript execution failed.');
 return data.FunctionResult;
}
async function command(commandName,params){return call('ExecuteForestRunnersAdminCommand',Object.assign({command:commandName},params||{}));}
window.ChimpsAdminBackend={
 login,call,command,
 get playFabId(){return playFabId},
 get signedIn(){return !!sessionTicket},
 logout(){sessionTicket='';ready=null},
 get titleId(){return TITLE}
};
})();
