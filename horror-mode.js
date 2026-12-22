/* CHIMPS RUNNERS HORROR MODE — separate gameplay layer; does not modify locomotion. */
(function(){
'use strict';
const scene=document.querySelector('a-scene'), player=document.getElementById('player');
if(!scene||!player)return;
const levels=[
 {name:'THE ABANDONED SCHOOL',desc:'Find five classroom keys and unlock the main exit.',goal:5,item:'KEY',color:'#f5d76e',monster:'THE HALL MONITOR',places:['CLASSROOM A','LIBRARY','GYM','OFFICE','CAFETERIA']},
 {name:'THE HOSPITAL',desc:'Restore power by activating three emergency generators.',goal:3,item:'FUSE',color:'#79d7ff',monster:'THE PATIENT',places:['WARD 1','WARD 2','SURGERY']},
 {name:'THE LOST FOREST',desc:'Find four radio parts and call for rescue.',goal:4,item:'RADIO PART',color:'#b7ff83',monster:'THE STALKER',places:['BROKEN CABIN','WATCHTOWER','CAMP','CAVE']},
 {name:'THE LABORATORY',desc:'Collect three access cards, then shut down the experiment.',goal:3,item:'ACCESS CARD',color:'#e29bff',monster:'THE EXPERIMENT',places:['TEST WING','STORAGE','CONTROL ROOM']}
];
let root=null,active=null,count=0,monsterTimer=null,monster=null;
const style=document.createElement('style');style.textContent='#horrorPanel{position:fixed;z-index:30;inset:8% 5%;margin:auto;max-width:520px;max-height:84vh;overflow:auto;background:#080d12f5;color:#f4f7fa;border:1px solid #a44;border-radius:16px;padding:18px;font:14px system-ui;box-shadow:0 0 40px #000}#horrorPanel h2{color:#ff7777;letter-spacing:2px}#horrorPanel button{margin:5px;background:#382027;border:1px solid #a55}#horrorPanel .hrow{padding:10px;border:1px solid #444;border-radius:10px;margin:8px 0}#horrorStatus{position:fixed;z-index:20;top:88px;left:50%;transform:translateX(-50%);background:#130d0ddd;color:white;padding:9px 14px;border:1px solid #b55;border-radius:10px;display:none;text-align:center}';document.head.appendChild(style);
const panel=document.createElement('div');panel.id='horrorPanel';panel.style.display='none';document.body.appendChild(panel);
const status=document.createElement('div');status.id='horrorStatus';document.body.appendChild(status);
function stop(){if(monsterTimer)clearInterval(monsterTimer);monsterTimer=null;if(root){root.parentNode.removeChild(root);root=null}active=null;status.style.display='none';}
function menu(){stop();panel.style.display='block';panel.innerHTML='<h2>CHIMPS RUNNERS: HORROR</h2><p>Choose a level. Every level has a different mission and creature.</p>'+levels.map((l,i)=>'<div class="hrow"><b>LEVEL '+(i+1)+': '+l.name+'</b><p>'+l.desc+'</p><small>THREAT: '+l.monster+'</small><br><button data-level="'+i+'">PLAY LEVEL</button></div>').join('')+'<button id="horrorClose">CLOSE</button>';panel.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>start(Number(b.dataset.level)));document.getElementById('horrorClose').onclick=()=>panel.style.display='none';}
function box(parent,tag,attrs){const e=document.createElement(tag);Object.keys(attrs).forEach(k=>e.setAttribute(k,attrs[k]));parent.appendChild(e);return e}
function start(i){
 stop();active=levels[i];count=0;panel.style.display='none';
 root=box(scene,'a-entity',{id:'horrorLevelRoot',position:'0 0 -28'});
 box(root,'a-plane',{position:'0 0 0',rotation:'-90 0 0',width:34,height:44,color:'#171b1d'});
 box(root,'a-sky',{color:'#080b12'});
 box(root,'a-light',{type:'ambient',color:'#8b91a0',intensity:0.28});
 box(root,'a-light',{type:'point',position:'0 5 -8',color:'#ff5555',intensity:0.8,distance:24});
 // Build an enclosed, low-poly mission space with separate landmark bays.
 for(let x of [-17,17])box(root,'a-box',{position:x+' 3 -12',width:0.5,height:6,depth:36,color:'#292d33'});
 for(let z of [6,-30])box(root,'a-box',{position:'0 3 '+z,width:34,height:6,depth:0.5,color:'#292d33'});
 active.places.forEach((p,j)=>{let x=-11+(j%3)*11,z=-7-Math.floor(j/3)*12;box(root,'a-box',{position:x+' 1.2 '+z,width:5,height:2.4,depth:4,color:i===2?'#263d25':'#34383f'});box(root,'a-text',{value:p,position:x+' 2.7 '+(z-2.2),align:'center',color:'#ffffff',width:7});});
 for(let j=0;j<active.goal;j++){let x=-12+(j%3)*12,z=-5-Math.floor(j/3)*13;let item=box(root,'a-sphere',{position:x+' 1.1 '+z,radius:0.42,color:active.color,class:'clickable', 'data-objective':String(j)});item.addEventListener('click',()=>collect(item));}
 // Exit gate at far end; only opens after objectives are done.
 const gate=box(root,'a-box',{position:'0 2 -27',width:4,height:4,depth:0.5,color:'#7b2424'});gate.setAttribute('id','horrorExitGate');
 monster=box(root,'a-entity',{position:'0 1.2 -19'});
 box(monster,'a-sphere',{radius:0.8,color:'#090909'});
 box(monster,'a-sphere',{position:'-0.3 0.2 0.68,radius:0.12,color:'#ff1717',emissive:'#ff0000'});
 box(monster,'a-sphere',{position:'0.3 0.2 0.68',radius:0.12,color:'#ff1717',emissive:'#ff0000'});
 player.setAttribute('position','0 0 -21');
 status.style.display='block';updateStatus();
 monsterTimer=setInterval(()=>{if(!monster||!player||!active)return;let p=player.object3D.position,m=monster.object3D.position;let dx=p.x-m.x,dz=(p.z-root.object3D.position.z)-m.z,dist=Math.hypot(dx,dz);if(dist>1.7){m.x+=dx/dist*0.035;m.z+=dz/dist*0.035;}else{status.textContent='THE CREATURE FOUND YOU! Keep moving and finish the objective.';}},100);
}
function updateStatus(){status.textContent=active.name+' — '+active.item+'S: '+count+'/'+active.goal;}
function collect(item){if(item.getAttribute('data-taken'))return;item.setAttribute('data-taken','true');item.setAttribute('visible','false');count++;updateStatus();if(count>=active.goal){status.textContent=active.name+' — OBJECTIVE COMPLETE! Reach the red exit gate.';const gate=document.getElementById('horrorExitGate');if(gate){gate.setAttribute('color','#27a85b');gate.setAttribute('class','clickable');gate.addEventListener('click',finish);}}}
function finish(){panel.style.display='block';panel.innerHTML='<h2>LEVEL COMPLETE</h2><p>You escaped '+active.name+'.</p><button id="nextHorror">LEVEL SELECT</button>';document.getElementById('nextHorror').onclick=menu;stop();}
const btn=document.createElement('button');btn.textContent='HORROR MODE';btn.id='horrorModeBtn';document.getElementById('actions')?.appendChild(btn);btn.addEventListener('click',menu);
window.ChimpsHorror={open:menu,stop};
})();