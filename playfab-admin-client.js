/* CHIMPS RUNNERS — local Owner passcode gate.
   IMPORTANT: This is a client-side gate, not secure server authentication.
   Anyone who can inspect the published JavaScript can discover the passcode. */
(function(){
'use strict';
const OWNER_PASSCODE='9869';
let authenticated=false,identity='LOCAL-OWNER';
async function login(){
 if(authenticated)return {authenticated:true,role:'owner',tier:3,permissions:['moderation','economy','staff','data'],mode:'local'};
 const entered=window.prompt('CHIMPS RUNNERS Owner password:');
 if(entered===null)throw Error('Owner login cancelled.');
 if(entered!==OWNER_PASSCODE)throw Error('Incorrect Owner password.');
 authenticated=true;
 return {authenticated:true,role:'owner',tier:3,permissions:['moderation','economy','staff','data'],mode:'local'};
}
async function command(){
 if(!authenticated)throw Error('Owner login required.');
 throw Error('Server commands are disabled: no trusted backend is connected. Local Owner access only supports the Panic Reset tool.');
}
window.ChimpsAdminBackend={
 login,command,
 get playFabId(){return identity},
 get playerId(){return identity},
 get signedIn(){return authenticated},
 logout(){authenticated=false},
 get titleId(){return 'LOCAL-ONLY'}
};
})();