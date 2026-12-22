/* CHIMPS RUNNERS — secure VR wrist admin console.
   Does not import, edit, or replace the locomotion implementation. */
(function(){
'use strict';
const backend=window.ChimpsAdminBackend,scene=document.querySelector('a-scene');
if(!backend||!scene)return;
const player=document.getElementById('player'),left=document.getElementById('leftController'),right=document.getElementById('rightController');
let boot=null,menu=null,desktop=null,laser=null,open=false,lastHover=null,lastPulse=0;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const device=()=>/Quest|OculusBrowser|Meta Quest/i.test(navigator.userAgent)?'Meta Quest':/Oculus|Vive|OpenVR/i.test(navigator.userAgent)?'PCVR':'Desktop';
function can(permission){return !!boot&&boot.permissions&&boot.permissions.indexOf(permission)!==-1;}
function notify(message){const n=document.getElementById('chimpsAdminNotice');if(n){n.textContent=message;n.style.display='block';setTimeout(()=>n.style.display='none',3500)}}
function haptic(strong){try{const c=right&&right.components['tracked-controls'];const gp=c&&c.controller&&c.controller.gamepad;const h=gp&&(gp.hapticActuators&&gp.hapticActuators[0]||gp.vibrationActuator);if(h&&h.pulse)h.pulse(strong?0.55:0.18,strong?45:18)}catch(e){}}
function panicReset(){
 if(player){player.object3D.scale.set(1,1,1);player.setAttribute('position','0 0 8');}
 if(window.ChimpsVRAdminState){window.ChimpsVRAdminState.flight=false;window.ChimpsVRAdminState.noclip=false;window.ChimpsVRAdminState.gravity=9.8;}
 notify('Panic reset: normal scale and spawn restored.');
}
function setOpen(value){if(value&&(!boot||boot.tier<1)){notify('Server denied admin access.');return}open=!!value;if(menu)menu.setAttribute('visible',open);if(desktop)desktop.style.display=open?'block':'none';}
function makeText(parent,value,pos,width,color,size){
 const e=document.createElement('a-text');e.setAttribute('value',value);e.setAttribute('position',pos);e.setAttribute('width',width);e.setAttribute('align','center');e.setAttribute('color',color);e.setAttribute('wrap-count','28');if(size)e.setAttribute('scale',size);parent.appendChild(e);return e;
}
function makeButton(parent,label,pos,action){
 const b=document.createElement('a-box');b.setAttribute('position',pos);b.setAttribute('width','0.29');b.setAttribute('height','0.075');b.setAttribute('depth','0.025');b.setAttribute('color','#174c46');b.setAttribute('class','admin3d-button');b.dataset.action=action;
 makeText(b,label,'0 0 0.018',0.42,'#ffffff','0.55 0.55 0.55');
 b.addEventListener('mouseenter',()=>{b.setAttribute('color','#267c6d');haptic(false)});
 b.addEventListener('mouseleave',()=>b.setAttribute('color','#174c46'));
 b.addEventListener('click',()=>runAction(action));
 parent.appendChild(b);return b;
}
function buildWrist(){
 if(!left||document.getElementById('chimpsAdminWrist'))return;
 const root=document.createElement('a-entity');root.id='chimpsAdminWrist';root.setAttribute('position','0.10 0.04 -0.12');root.setAttribute('rotation','-25 0 0');root.setAttribute('visible','false');left.appendChild(root);menu=root;
 const plate=document.createElement('a-plane');plate.setAttribute('width','0.43');plate.setAttribute('height','0.62');plate.setAttribute('color','#071c22');plate.setAttribute('material','shader:flat; opacity:0.97');root.appendChild(plate);
 makeText(root,'CHIMPS ADMIN','0 0.27 0.012',0.48,'#9effdc','0.7 0.7 0.7');
 makeButton(root,'PANIC RESET','0 0.19 0.025','panic');
 makeButton(root,'PLAYERS / INSPECT','0 0.095 0.025','inspect');
 makeButton(root,'MODERATION','0 0.005 0.025','moderation');
 makeButton(root,'ECONOMY','0 -0.085 0.025','economy');
 makeButton(root,'STAFF RANKS','0 -0.175 0.025','staff');
 makeButton(root,'AUDIT / LOGS','0 -0.265 0.025','logs');
 const watch=document.createElement('a-box');watch.id='chimpsAdminWatchToggle';watch.setAttribute('position','0.02 0.03 -0.035');watch.setAttribute('width','0.13');watch.setAttribute('height','0.055');watch.setAttribute('depth','0.035');watch.setAttribute('color','#28a88d');watch.setAttribute('class','admin3d-button');watch.dataset.action='toggle';makeText(watch,'ADMIN','0 0 0.025',0.22,'#001b16','0.5 0.5 0.5');watch.addEventListener('click',()=>setOpen(!open));left.appendChild(watch);
}
function buildLaser(){
 if(!right||document.getElementById('chimpsAdminLaser'))return;
 laser=document.createElement('a-entity');laser.id='chimpsAdminLaser';laser.setAttribute('raycaster','objects: .admin3d-button; far: 8; interval: 30');laser.setAttribute('line','color: #63ffe0; opacity: 0.85');right.appendChild(laser);
 right.addEventListener('raycaster-intersection',()=>{if(!open)return;const now=Date.now();if(now-lastPulse>180){haptic(false);lastPulse=now}});
 right.addEventListener('buttondown',e=>{
  const id=e.detail&&e.detail.id;
  if(id===0||id==='trigger'){
   const r=laser.components.raycaster,hit=r&&r.intersections&&r.intersections[0];
   if(open&&hit&&hit.object&&hit.object.el){hit.object.el.emit('click');haptic(true)}
  }
 });
 if(left)left.addEventListener('buttondown',e=>{const id=e.detail&&e.detail.id;if(id===4||id===3)setOpen(!open)});
 right.addEventListener('buttondown',e=>{const id=e.detail&&e.detail.id;if(id===5)setOpen(!open)});
}
function buildDesktop(){
 const style=document.createElement('style');style.textContent='#chimpsAdminDesktop{display:none;position:fixed;z-index:10020;right:12px;top:72px;width:min(390px,92vw);max-height:78vh;overflow:auto;background:#071c22f5;border:1px solid #53d9bd;border-radius:14px;padding:14px;color:#eafff9;font:13px system-ui;box-shadow:0 12px 40px #000}#chimpsAdminDesktop input,#chimpsAdminDesktop select{width:100%;padding:9px;margin:5px 0;background:#061217;color:white;border:1px solid #377d70;border-radius:7px}#chimpsAdminDesktop button{margin:4px;padding:8px 10px;background:#174c46;color:white;border:1px solid #53d9bd;border-radius:8px}#chimpsAdminNotice{display:none;position:fixed;z-index:10030;bottom:18px;left:50%;transform:translateX(-50%);background:#06241e;color:#dffff5;border:1px solid #53d9bd;padding:10px 14px;border-radius:10px;max-width:90vw}';document.head.appendChild(style);
 const b=document.createElement('button');b.id='chimpsAdminOpen';b.textContent='ADMIN';b.style.cssText='position:fixed;z-index:10010;right:12px;bottom:75px;display:none';document.body.appendChild(b);b.onclick=()=>setOpen(!open);
 desktop=document.createElement('div');desktop.id='chimpsAdminDesktop';desktop.innerHTML='<h2>🐒 CHIMPS RUNNERS ADMIN</h2><div id="adminStatus">Connecting…</div><div id="adminWho"></div><hr><label>Target PlayFab ID</label><input id="adminTarget" autocomplete="off" placeholder="Paste target PlayFab ID"><label>Amount / Level / Rebirths</label><input id="adminAmount" type="number" min="0" max="1000000" value="100"><label>Temp-ban duration (hours)</label><input id="adminHours" type="number" min="1" max="87600" value="24"><label>Reason</label><input id="adminReason" maxlength="200" value="CHIMPS RUNNERS moderation"><div id="adminActions"></div><p id="adminResult"></p><button id="adminClose">CLOSE</button>';document.body.appendChild(desktop);
 const notice=document.createElement('div');notice.id='chimpsAdminNotice';document.body.appendChild(notice);
 const identity=document.createElement('div');identity.id='chimpsPlayFabIdentity';identity.style.cssText='position:fixed;z-index:10005;left:10px;bottom:10px;max-width:78vw;background:#061b17e8;border:1px solid #3b806f;border-radius:8px;padding:7px 9px;color:#dffff5;font:11px monospace;display:none';document.body.appendChild(identity);
 document.getElementById('adminClose').onclick=()=>setOpen(false);
 b.style.display='block';
}
function val(id){return document.getElementById(id).value.trim()}
function resultText(s){const e=document.getElementById('adminResult');if(e)e.textContent=typeof s==='string'?s:JSON.stringify(s);}
async function send(command,extra){
 if(!boot||!boot.tier){notify('No admin permission on this account.');return}
 const target=val('adminTarget');
 try{const r=await backend.command(command,Object.assign({targetPlayFabId:target},extra||{}));resultText(r);notify(command+' completed.');return r}
 catch(e){resultText(e.message||String(e));notify(e.message||String(e))}
}
function addAction(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;document.getElementById('adminActions').appendChild(b)}
function renderActions(){
 const root=document.getElementById('adminActions');if(!root)return;root.innerHTML='';
 if(boot&&boot.mode==='local'){addAction('PANIC RESET SELF',panicReset);return;}
 addAction('INSPECT PLAYER',()=>send('inspectPlayer',{}));
 if(can('moderation')){addAction('TEMP BAN',()=>send('tempBan',{durationHours:Number(val('adminHours')),reason:val('adminReason')}));addAction('PERMANENT BAN',()=>{if(confirm('Permanently ban this account?'))send('permBan',{reason:val('adminReason')})})}
 if(can('economy')){addAction('ADD CURRENCY',()=>send('addCurrency',{amount:Number(val('adminAmount'))}));addAction('SET CURRENCY',()=>send('setCurrency',{amount:Number(val('adminAmount'))}));addAction('SET LEVEL',()=>send('setLevel',{amount:Number(val('adminAmount'))}));addAction('SET REBIRTHS',()=>send('setRebirths',{amount:Number(val('adminAmount'))}))}
 if(can('staff')){const rank=document.createElement('select');rank.id='adminRank';rank.innerHTML='<option value="moderator">Temp Moderator</option><option value="head_admin">Temp Head Admin</option>';root.appendChild(rank);addAction('GRANT TEMP RANK',()=>send('grantTempRank',{rank:rank.value,durationHours:Number(val('adminHours'))}));addAction('REVOKE TEMP RANK',()=>send('revokeTempRank',{}))}
 if(can('data'))addAction('WIPE PLAYER DATA',()=>{if(confirm('This permanently deletes the target player data. Continue?'))send('wipePlayerData',{})});
 addAction('PANIC RESET SELF',panicReset);
 addAction('PLAYFAB AUDIT: OPEN GAME MANAGER',()=>window.open('https://developer.playfab.com/','_blank','noopener'));
}
function runAction(action){
 if(action==='toggle'){setOpen(!open);return}
 if(action==='panic'){panicReset();return}
 if(!desktop){notify('Open the desktop admin panel to enter target details.');return}
 setOpen(true);
 if(action==='inspect')document.getElementById('adminTarget').focus();
 if(action==='moderation')document.getElementById('adminReason').focus();
 if(action==='economy')document.getElementById('adminAmount').focus();
 if(action==='staff')document.getElementById('adminRank')?.focus();
 if(action==='logs')notify('Audit logs require a trusted server backend.');
}
function setStatus(text){const e=document.getElementById('adminStatus');if(e)e.textContent=text}
async function init(){
 buildDesktop();buildWrist();buildLaser();
 try{
  boot=await backend.login();
  window.ChimpsAdmin=boot;
  const deviceName=device(),id=backend.playerId||backend.playFabId;
  identity.style.display='block';identity.textContent='LOCAL OWNER ACCESS | '+deviceName+' | '+deviceName;
  setStatus('Local Owner access • Tier '+boot.tier+' (not server-secure)');
  document.getElementById('adminWho').textContent='Local Owner access | Device: '+deviceName+' | Server moderation, economy, rank, and data commands are disabled because no trusted backend is connected.';
  if(boot.tier>0){document.getElementById('chimpsAdminOpen').style.display='block';renderActions();notify('Local Owner passcode accepted.')}
  else{document.getElementById('chimpsAdminOpen').style.display='none';setStatus('Connected as Player • No admin permissions');}
  if(boot.role==='owner'){
   const hq=document.getElementById('ownerHQPanel');
   if(hq&&!document.getElementById('ownerHQSecureAdminBtn')){
    const ownerBtn=document.createElement('button');ownerBtn.id='ownerHQSecureAdminBtn';ownerBtn.textContent='OPEN SECURE OWNER MENU';ownerBtn.onclick=()=>setOpen(true);hq.insertBefore(ownerBtn,hq.querySelector('#ownerHQClose')||null);
   }
  }
 }catch(e){setStatus('Backend not configured: '+(e.message||String(e)));notify('Admin backend setup required.')}
}
scene.addEventListener('loaded',()=>{buildWrist();buildLaser()},{once:true});
init();
window.ChimpsAdminUI={open:()=>setOpen(true),close:()=>setOpen(false),panicReset};
})();
