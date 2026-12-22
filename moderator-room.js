/* CHIMPS RUNNERS — separate Owner HQ. Does not touch locomotion. */
(function(){
'use strict';
const room=document.getElementById('modRoom'),ID=window.ChimpsID;
if(!room||!ID)return;
const el=(tag,attrs,parent=room)=>{const n=document.createElement(tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));parent.appendChild(n);return n;};

/* Existing second staff room shell. */
el('a-box',{position:'0 2.5 5.8',width:'12',height:'5',depth:'.25',color:'#172d3d'});
el('a-text',{value:'OWNER HEADQUARTERS',align:'center',position:'0 4.1 5.62',width:'9',color:'#8de7ff'});
el('a-box',{position:'0 2.1 5.55',width:'7',height:'1.7',depth:'.12',color:'#10202d'});
el('a-text',{value:'OWNER ACCESS ONLY\nPASSCODE REQUIRED',align:'center',position:'0 2.2 5.45',width:'6',color:'#b7f5ff'});

/* Physical keypad placed beside the Owner HQ entrance. */
const keypad=el('a-box',{id:'ownerKeypad3D',position:'7 1.45 3.8',width:'1.5',height:'1.8',depth:'.18',color:'#142b3a',class:'clickable'});
el('a-text',{value:'OWNER\nKEYPAD',align:'center',position:'7 1.5 3.69',width:'2.4',color:'#7fffd4'});
keypad.addEventListener('click',showGate);
keypad.addEventListener('mouseenter',()=>keypad.setAttribute('color','#24536a'));
keypad.addEventListener('mouseleave',()=>keypad.setAttribute('color','#142b3a'));

const style=document.createElement('style');
style.textContent='#ownerGatePanel{position:fixed;z-index:9999;inset:0;display:none;align-items:center;justify-content:center;background:#000b;font:15px system-ui;color:#effaff}#ownerGateCard{width:min(360px,88vw);background:#0b1722;border:1px solid #62d9c4;border-radius:16px;padding:20px;box-shadow:0 12px 50px #000}#ownerGateCard input{box-sizing:border-box;width:100%;padding:13px;margin:10px 0;background:#07111a;color:white;border:1px solid #4c7180;border-radius:8px;font-size:20px;letter-spacing:5px}#ownerGateCard button{padding:10px 14px;margin:5px 4px 0 0;border-radius:8px;border:1px solid #62d9c4;background:#12394a;color:white}#ownerGateMsg{min-height:22px;color:#ffbd9e}#ownerHQPanel{position:fixed;z-index:9998;inset:12% 5%;margin:auto;max-width:440px;max-height:75vh;overflow:auto;display:none;background:#0b1722f5;color:#effaff;border:1px solid #62d9c4;border-radius:16px;padding:18px;font:14px system-ui}#ownerHQPanel button{padding:9px 12px;margin:5px;background:#153b52;color:white;border:1px solid #69b9d8;border-radius:8px}';
document.head.appendChild(style);
const gate=document.createElement('div');gate.id='ownerGatePanel';gate.innerHTML='<div id="ownerGateCard"><h2>👑 OWNER ACCESS</h2><p id="ownerGateIntro"></p><input id="ownerGateCode" type="password" inputmode="numeric" autocomplete="off" placeholder="Enter passcode" maxlength="32"><p id="ownerGateMsg"></p><button id="ownerGateSubmit">CONTINUE</button><button id="ownerGateCancel">CANCEL</button></div>';document.body.appendChild(gate);
const hq=document.createElement('div');hq.id='ownerHQPanel';hq.innerHTML='<h2>👑 OWNER HEADQUARTERS</h2><p>Owner identity and passcode verified on this device.</p><p>Private owner area. Owner-only controls can be added here.</p><button id="ownerHQClose">LOCK HQ</button>';document.body.appendChild(hq);
const KEY='chimps.owner.hq.pass.v1';
let setup=false;
function isOwner(){try{return !!ID.me().isOwner&&!!ID.owner.unlocked()}catch(e){return false}}
function showGate(){
 gate.style.display='flex';
 const owner=isOwner(),stored=localStorage.getItem(KEY);
 setup=owner&&!stored;
 document.getElementById('ownerGateIntro').textContent=!owner?'Owner identity not verified. Unlock Owner mode first.':setup?'Create a private passcode for this Owner HQ. Use at least 6 characters.':'Enter your Owner HQ passcode.';
 document.getElementById('ownerGateCode').value='';
 document.getElementById('ownerGateCode').disabled=!owner;
 document.getElementById('ownerGateSubmit').disabled=!owner;
 document.getElementById('ownerGateSubmit').textContent=setup?'SAVE PASSCODE':'UNLOCK';
 document.getElementById('ownerGateMsg').textContent='';
}
async function digest(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,'0')).join('')}
async function submit(){
 const msg=document.getElementById('ownerGateMsg'),code=document.getElementById('ownerGateCode').value;
 if(!isOwner()){msg.textContent='Access denied: Owner identity required.';return}
 if(setup){
  if(code.length<6){msg.textContent='Use at least 6 characters.';return}
  const salt=Array.from(crypto.getRandomValues(new Uint8Array(16))).map(x=>x.toString(16).padStart(2,'0')).join('');
  localStorage.setItem(KEY,salt+':'+await digest(salt+code));
  gate.style.display='none';hq.style.display='block';return;
 }
 const saved=localStorage.getItem(KEY)||'',parts=saved.split(':');
 if(parts.length!==2||await digest(parts[0]+code)!==parts[1]){msg.textContent='Incorrect passcode.';return}
 gate.style.display='none';hq.style.display='block';
}
document.getElementById('ownerGateSubmit').onclick=submit;
document.getElementById('ownerGateCancel').onclick=()=>gate.style.display='none';
document.getElementById('ownerHQClose').onclick=()=>hq.style.display='none';
document.getElementById('ownerGateCode').addEventListener('keydown',e=>{if(e.key==='Enter')submit()});
const btn=document.createElement('button');btn.textContent='OWNER HQ';btn.id='ownerHQBtn';document.getElementById('actions')?.appendChild(btn);btn.onclick=showGate;
window.ChimpsOwnerHQ={open:showGate,lock:()=>{hq.style.display='none';gate.style.display='none'}};
})();
