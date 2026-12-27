(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const canvas = $('#battlefield');
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const operators = [
    {id:'luna',name:'Luna',title:'Moon Ranger',role:'RANGER',cost:100,damage:20,range:112,rate:0.72,icon:'✦',portrait:'portrait-mint',color:'#9cf0c9',rarity:4,level:12},
    {id:'mira',name:'Mira',title:'Aether Mage',role:'CASTER',cost:125,damage:35,range:90,rate:1.05,icon:'✧',portrait:'portrait-violet',color:'#d0a6fa',rarity:4,level:10},
    {id:'sol',name:'Sol',title:'Dawn Knight',role:'VANGUARD',cost:80,damage:13,range:72,rate:0.48,icon:'⚔',portrait:'portrait-gold',color:'#ffd28c',rarity:3,level:11},
    {id:'rei',name:'Rei',title:'Frost Archer',role:'SNIPER',cost:110,damage:28,range:126,rate:1.1,icon:'❖',portrait:'portrait-blue',color:'#a6d7ff',rarity:4,level:9},
    {id:'lyra',name:'Lyra',title:'Starseer',role:'STARSEER',cost:150,damage:52,range:108,rate:1.25,icon:'☄',portrait:'portrait-violet',color:'#edb5ff',rarity:5,level:15},
    {id:'kael',name:'Kael',title:'Riftblade',role:'ASSAULT',cost:95,damage:25,range:65,rate:0.55,icon:'⚔',portrait:'portrait-gold',color:'#ffbc8a',rarity:4,level:10},
    {id:'nix',name:'Nix',title:'Tide Oracle',role:'SUPPORT',cost:120,damage:18,range:100,rate:0.9,icon:'❋',portrait:'portrait-blue',color:'#8be5ed',rarity:4,level:9},
    {id:'yuna',name:'Yuna',title:'Petal Guard',role:'GUARDIAN',cost:85,damage:16,range:76,rate:0.6,icon:'❀',portrait:'portrait-mint',color:'#ffd1df',rarity:3,level:8}
  ];
  const stages = [
    {chapter:'CHAPTER 01',region:'THE VERDANT VEIL',title:'01-03 · Moonlit Causeway',name:'Moonlit Causeway',copy:'Scouts report a cluster of Riftlings moving through the old pilgrim road. Keep them away from the relay shrine.',weather:'☾  Clear night',threat:2,first:120,waves:5,enemyHp:54},
    {chapter:'CHAPTER 01',region:'THE VERDANT VEIL',title:'01-04 · Shrine of Whispers',name:'Shrine of Whispers',copy:'An ancient shrine hums with unstable aether. The riftlings are drawn to its light—hold the shrine until dawn.',weather:'✧  Aether bloom',threat:3,first:150,waves:6,enemyHp:72},
    {chapter:'CHAPTER 02',region:'THE GLASSWIND DESERT',title:'02-01 · Dune of Echoes',name:'Dune of Echoes',copy:'Beyond the veil, a glass desert sings beneath the twin moons. A much larger presence stirs in the dunes.',weather:'☼  Sandstorm',threat:4,first:200,waves:7,enemyHp:90}
  ];
  const path = [{x:-15,y:135},{x:86,y:135},{x:86,y:66},{x:196,y:66},{x:196,y:191},{x:315,y:191},{x:315,y:111},{x:421,y:111},{x:495,y:151}];
  const slots = [{x:53,y:91},{x:132,y:112},{x:155,y:39},{x:237,y:93},{x:256,y:215},{x:354,y:154},{x:372,y:74},{x:418,y:154}];
  const initial = {crystals:1240,coins:2850,owned:['luna','mira','sol','rei'],stage:0,unlocked:0,cleared:[],firstClear:[],squad:['luna','mira','sol','rei']};
  let saved={}; try{saved=JSON.parse(localStorage.getItem('starlight-save')||'{}')||{}}catch{}
  const data={...initial,...saved};
  data.owned=[...new Set(data.owned.filter(id=>operators.some(o=>o.id===id)))];
  data.squad=data.squad.filter(id=>data.owned.includes(id)).slice(0,4);
  if(!data.squad.length)data.squad=data.owned.slice(0,4);
  let selectedId=null, deployed=[], enemies=[], shots=[], particles=[], running=false, paused=false, speed=1, wave=0, waveSpawn=0, spawnTimer=0, waveGap=0, credits=450, lives=20, tick=0, stageComplete=false, gameOver=false, toastTimer;
  const persist=()=>{localStorage.setItem('starlight-save',JSON.stringify(data));renderResources()};
  const operator=id=>operators.find(o=>o.id===id);
  function renderResources(){ $('#crystal-count').textContent=data.crystals.toLocaleString();$('#coin-count').textContent=data.coins.toLocaleString();$('#roster-count').textContent=String(data.owned.length).padStart(2,'0'); }
  function renderSquad(){ $('#squad-list').innerHTML=data.squad.map(id=>{const o=operator(id);return `<div class="squad-member"><div class="mini-portrait ${o.portrait}">${o.icon}</div><div><span class="squad-name">${o.name}</span><span class="squad-role">${o.role}</span></div><span class="squad-stars">${'★'.repeat(o.rarity)}</span></div>`}).join(''); }
  function renderRoster(){
    const list=data.squad.map(id=>operator(id));
    $('#operator-cards').innerHTML=list.map(o=>{const count=deployed.filter(d=>d.id===o.id).length;return `<div class="operator-card ${selectedId===o.id?'selected ':''}${count?'deployed':''}" data-op="${o.id}" title="Select ${o.name} to deploy"><div class="operator-portrait ${o.portrait}" style="color:${o.color}">${o.icon}</div><div class="operator-info"><div class="operator-name">${o.name}</div><div class="operator-class"><span class="role-icon">✧</span>${o.role}</div><div class="operator-cost">◈ ${o.cost}</div></div><span class="operator-level">LV.${o.level}</span></div>`}).join('');
    $('#deployed-label').textContent=`${deployed.length} / 4 deployed`;
    document.querySelectorAll('.operator-card').forEach(card=>card.onclick=()=>{selectedId=selectedId===card.dataset.op?null:card.dataset.op;renderRoster();$('#battle-hint').textContent=selectedId?'CLICK A GLOWING TILE TO DEPLOY':'CLICK A TILE TO DEPLOY'});
  }
  function renderStage(){const s=stages[data.stage];$('#stage-region').textContent=s.region;$('#stage-title').textContent=s.title;$('#brief-title').innerHTML=s.name.replace(' ','<br>');$('#brief-copy').textContent=s.copy;$('#threat-rating').textContent=s.threat;$('#stage-weather').textContent=s.weather;$('.chapter-tag').textContent=s.chapter;$('#wave-count').textContent=wave;$('.wave-total').textContent=`/ ${s.waves}`;$('#battle-credits').textContent=credits;$('#lives').textContent=lives;$('#enemy-count').textContent=enemies.length;$('#battle-overlay').classList.remove('visible');stageComplete=false;gameOver=false;}
  function renderAll(){renderResources();renderSquad();renderRoster();renderStage()}
  function notify(message){const el=$('#toast');el.textContent=message;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),2300)}
  function drawPixel(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
  function hash(x,y){const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)}
  function background(){
    const night=ctx.createLinearGradient(0,0,0,H);night.addColorStop(0,'#182538');night.addColorStop(.57,'#293b45');night.addColorStop(1,'#384a3e');ctx.fillStyle=night;ctx.fillRect(0,0,W,H);
    // blocky moon and pixel stars
    ctx.fillStyle='#f2ddab';ctx.fillRect(377,31,20,20);ctx.fillRect(373,35,28,12);ctx.fillStyle='#d9c997';ctx.fillRect(382,34,5,4);ctx.fillRect(390,42,4,4);
    for(let i=0;i<58;i++){const x=Math.floor(hash(i,5)*W),y=Math.floor(hash(i,8)*91);drawPixel(x,y,hash(i,3)>.8?2:1,1,hash(i,7)>.5?'#d9dfc77a':'#abbfcb66')}
    // distant mountains
    for(let x=-8;x<W;x+=30){const peak=125+Math.floor(hash(x,2)*42);ctx.fillStyle=hash(x,3)>.5?'#273945':'#263641';ctx.beginPath();ctx.moveTo(x,160);ctx.lineTo(x+17,peak);ctx.lineTo(x+38,160);ctx.fill();drawPixel(x+14,peak+9,6,2,'#83939a33')}
    // deep woods
    for(let i=0;i<28;i++){const x=i*19-5,y=125+Math.floor(hash(i,6)*36),h=22+Math.floor(hash(i,11)*27);ctx.fillStyle=i%2?'#233b38':'#1e3434';ctx.beginPath();ctx.moveTo(x+9,y-h);ctx.lineTo(x-2,y+11);ctx.lineTo(x+19,y+11);ctx.fill();drawPixel(x+7,y+4,4,11,'#342f30')}
    // grass base and pixel flowers
    ctx.fillStyle='#3b4d3f';ctx.fillRect(0,161,W,109);ctx.fillStyle='#43533e';ctx.fillRect(0,228,W,42);
    for(let i=0;i<175;i++){let x=Math.floor(hash(i,14)*W),y=166+Math.floor(hash(i,15)*99);drawPixel(x,y,1+(i%5===0?2:0),1,hash(i,2)>.6?'#80905a45':'#a8a56835')}
    // firefly glow
    for(let i=0;i<12;i++){let x=Math.floor(hash(i,33)*W),y=155+Math.floor(hash(i,39)*98);drawPixel(x,y,2,2,i%2?'#e4d17a88':'#a7e4ac88')}
  }
  function drawPath(){
    ctx.lineCap='square';ctx.lineJoin='miter';ctx.strokeStyle='#574d47';ctx.lineWidth=35;ctx.beginPath();path.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();ctx.strokeStyle='#746754';ctx.lineWidth=29;ctx.stroke();ctx.strokeStyle='#89775a';ctx.lineWidth=23;ctx.stroke();
    ctx.setLineDash([2,8]);ctx.lineWidth=1;ctx.strokeStyle='#bcaa7977';ctx.beginPath();path.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();ctx.setLineDash([]);
    // shrine
    ctx.fillStyle='#18262b';ctx.fillRect(414,74,35,42);ctx.fillStyle='#a1d7c2';ctx.fillRect(425,67,13,3);ctx.fillRect(429,61,5,6);ctx.fillStyle='#3c7372';ctx.fillRect(421,82,21,25);ctx.fillStyle='#8edfc0';ctx.fillRect(428,88,7,12);ctx.fillStyle='#e9db9d';ctx.fillRect(430,91,3,5);
    ctx.fillStyle='#ccb984';ctx.fillRect(419,107,25,3);ctx.fillStyle='#496665';ctx.fillRect(423,78,17,3);
  }
  function drawTrees(){for(let i=0;i<15;i++){const x=Math.floor(hash(i,70)*W),y=194+Math.floor(hash(i,71)*62);if(path.some(p=>Math.abs(p.x-x)<22&&Math.abs(p.y-y)<25))continue;ctx.fillStyle='#1d3030';ctx.fillRect(x+4,y+8,4,9);ctx.fillStyle=i%3?'#294a3d':'#35533d';ctx.fillRect(x,y,12,11);ctx.fillRect(x+2,y-4,8,6);ctx.fillStyle='#577052';ctx.fillRect(x+2,y+1,3,2)}}
  function drawSlots(){for(let i=0;i<slots.length;i++){const p=slots[i],open=selectedId&&!gameOver&&!stageComplete;ctx.fillStyle=open?'#8fe0bc66':'#18201f88';ctx.fillRect(p.x-10,p.y-8,20,16);ctx.strokeStyle=open?'#a1f0c4':'#a9c3a846';ctx.lineWidth=1;ctx.setLineDash(open?[2,2]:[]);ctx.strokeRect(p.x-10.5,p.y-8.5,21,17);ctx.setLineDash([]);if(open){ctx.fillStyle='#c4f1d5';ctx.fillRect(p.x-1,p.y-4,2,8);ctx.fillRect(p.x-4,p.y-1,8,2)}}}
  function drawOperator(unit){const p=slots[unit.slot],o=operator(unit.id);if(!p||!o)return;const bob=Math.sin(tick*.006+unit.slot)*1.3;const x=p.x,y=p.y+bob;
    // shadow + colored base
    ctx.fillStyle='#101a20aa';ctx.fillRect(x-9,y+10,18,4);ctx.fillStyle='#233b3d';ctx.fillRect(x-8,y+4,16,7);ctx.fillStyle=o.color;ctx.fillRect(x-7,y+3,14,2);ctx.fillRect(x-8,y+6,2,4);ctx.fillRect(x+6,y+6,2,4);
    // pixel hero body
    ctx.fillStyle='#252331';ctx.fillRect(x-5,y-9,10,13);ctx.fillStyle=o.color;ctx.fillRect(x-4,y-8,8,7);ctx.fillStyle='#f2d9c7';ctx.fillRect(x-3,y-12,6,5);ctx.fillStyle='#372f42';ctx.fillRect(x-4,y-14,8,3);ctx.fillStyle='#e8e6df';ctx.fillRect(x-2,y-10,1,1);ctx.fillRect(x+2,y-10,1,1);ctx.fillStyle=o.color;ctx.fillRect(x-3,y-2,2,4);ctx.fillRect(x+2,y-2,2,4);
    if(unit.level>1){ctx.fillStyle='#f5d885';ctx.fillRect(x+6,y-10,3,2)}
    if(unit.attackFlash>0){ctx.globalAlpha=.2;ctx.fillStyle=o.color;ctx.beginPath();ctx.arc(x,y,unit.range,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1}
  }
  function drawEnemy(e){const p=pointOnPath(e.progress);if(!p)return;const x=p.x,y=p.y+Math.sin(tick*.01+e.seed)*1.5;const boss=e.boss;
    ctx.fillStyle='#10151aaa';ctx.fillRect(x-7,y+6,boss?18:13,3);
    ctx.fillStyle=boss?'#633a61':'#563d54';ctx.fillRect(x-5,y-5,boss?13:10,10);ctx.fillStyle=boss?'#a95c95':'#bd718d';ctx.fillRect(x-4,y-7,boss?11:8,7);ctx.fillStyle='#f1c4a3';ctx.fillRect(x-2,y-5,2,2);ctx.fillRect(x+2,y-5,2,2);ctx.fillStyle='#e8a996';ctx.fillRect(x-6,y-9,3,3);ctx.fillRect(x+4,y-9,3,3);
    if(boss){ctx.fillStyle='#f0c77e';ctx.fillRect(x-5,y-14,11,2);ctx.fillRect(x-2,y-16,5,2)}
    const bw=boss?19:14;ctx.fillStyle='#20232a';ctx.fillRect(x-bw/2,y-(boss?20:15),bw,2);ctx.fillStyle='#f28b90';ctx.fillRect(x-bw/2,y-(boss?20:15),Math.max(1,bw*e.hp/e.maxHp),2);
  }
  function pointOnPath(progress){let dist=progress,total=0;for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],len=Math.hypot(b.x-a.x,b.y-a.y);if(dist<=total+len){const t=(dist-total)/len;return{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}}total+=len}return path.at(-1)}
  function drawShots(){shots.forEach(s=>{ctx.fillStyle=s.color;ctx.fillRect(s.x-2,s.y-2,4,4);ctx.fillStyle='#fff5d6';ctx.fillRect(s.x-1,s.y-1,2,2)})}
  function drawParticles(){particles.forEach(p=>{ctx.globalAlpha=Math.max(0,p.life/24);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,2,2)});ctx.globalAlpha=1}
  function render(){ctx.clearRect(0,0,W,H);background();drawPath();drawTrees();drawSlots();deployed.forEach(drawOperator);enemies.forEach(drawEnemy);drawShots();drawParticles();}
  function totalPath(){let n=0;for(let i=1;i<path.length;i++)n+=Math.hypot(path[i].x-path[i-1].x,path[i].y-path[i-1].y);return n}
  function spawnEnemy(){const s=stages[data.stage],boss=wave===s.waves&&waveSpawn===Math.max(0,Math.ceil((5+wave*2)*.62)-1);const hp=s.enemyHp*(1+(wave-1)*.28)*(boss?5:1);enemies.push({progress:0,hp,maxHp:hp,speed:boss?18:24+Math.random()*7,boss,seed:Math.random()*8,leak:boss?3:1})}
  function startOperation(){if(gameOver||stageComplete)return;if(!running){running=true;paused=false;$('#pause-btn').textContent='Ⅱ';$('#launch-label').textContent='OPERATION IN PROGRESS';$('#launch-btn').disabled=true;$('#canvas-alert').textContent='HOSTILES INBOUND';wave=0;waveSpawn=0;spawnTimer=.5;waveGap=0;$('#battle-hint').textContent='CLICK A DEPLOYED OPERATOR TO UPGRADE';notify('Operation started — hold the line, Commander.')}else if(paused){paused=false;$('#pause-btn').textContent='Ⅱ'}}
  function update(dt){if(!running||paused||gameOver||stageComplete)return;const s=stages[data.stage];dt*=speed;tick+=dt*60;
    if(wave===0){wave=1;waveSpawn=0;spawnTimer=.25;renderStage()}
    const amount=5+wave*2;
    if(waveSpawn<amount){spawnTimer-=dt;if(spawnTimer<=0){spawnEnemy();waveSpawn++;spawnTimer=(wave===s.waves&&waveSpawn===amount?1.1:Math.max(.48,1.05-wave*.07))}}
    enemies.forEach(e=>{e.progress+=e.speed*dt;if(e.progress>=totalPath()){e.hp=0;lives-=e.leak;$('#lives').textContent=lives;for(let i=0;i<10;i++)particles.push({x:428+Math.random()*14,y:103+Math.random()*17,life:20,color:'#ff8e91'});if(lives<=0)finish(false)}});
    deployed.forEach(unit=>{unit.cooldown-=dt;unit.attackFlash=Math.max(0,unit.attackFlash-dt);const o=operator(unit.id),p=slots[unit.slot];if(unit.cooldown<=0){let target=null,best=-1;for(const e of enemies){const ep=pointOnPath(e.progress),dist=Math.hypot(ep.x-p.x,ep.y-p.y);if(dist<o.range&&e.progress>best&&e.hp>0){target=e;best=e.progress}}if(target){const ep=pointOnPath(target.progress);shots.push({x:p.x,y:p.y-6,target,color:o.color,damage:o.damage*(1+(unit.level-1)*.32),speed:230});unit.cooldown=o.rate;unit.attackFlash=.12}}});
    shots.forEach(sh=>{if(sh.target.hp<=0){sh.dead=true;return}const p=pointOnPath(sh.target.progress),dx=p.x-sh.x,dy=p.y-sh.y,d=Math.hypot(dx,dy),step=sh.speed*dt;if(d<step+3){sh.target.hp-=sh.damage;sh.dead=true;if(sh.target.hp<=0){credits+=sh.target.boss?55:10;for(let j=0;j<(sh.target.boss?16:5);j++)particles.push({x:p.x,y:p.y,life:18+Math.random()*12,color:sh.color});$('#battle-credits').textContent=credits}}else{sh.x+=dx/d*step;sh.y+=dy/d*step}});
    enemies=enemies.filter(e=>e.hp>0&&e.progress<totalPath());shots=shots.filter(sh=>!sh.dead);particles.forEach(p=>{p.life-=dt*24;p.x+=Math.sin(p.life)*.4;p.y-=dt*8});particles=particles.filter(p=>p.life>0);$('#enemy-count').textContent=enemies.length;
    if(lives<=0){finish(false);return}
    if(waveSpawn>=amount&&enemies.length===0){if(waveGap<=0){waveGap=2;credits+=35;$('#battle-credits').textContent=credits;notify(`Wave ${wave} cleared · +35 field credits`)}else{waveGap-=dt;if(waveGap<=0){if(wave>=s.waves){finish(true);return}wave++;waveSpawn=0;spawnTimer=.5;$('#wave-count').textContent=wave;$('#canvas-alert').textContent=`WAVE ${wave} · HOSTILES APPROACHING`;setTimeout(()=>{if(running&&!gameOver&&!stageComplete)$('#canvas-alert').textContent='HOSTILES INBOUND'},1200)}}}
  }
  function finish(win){running=false;if(win){stageComplete=true;const s=stages[data.stage];$('#canvas-alert').textContent='OPERATION COMPLETE';$('#battle-overlay').classList.add('visible');$('#battle-overlay strong').textContent='FIELD CLEAR';$('#battle-overlay>span').textContent='Every star finds its way home.';$('#next-stage').textContent=data.stage<stages.length-1?'CONTINUE →':'CLAIM REWARD';if(!data.cleared.includes(data.stage)){data.cleared.push(data.stage);data.unlocked=Math.max(data.unlocked,Math.min(stages.length-1,data.stage+1));data.coins+=s.first;data.crystals+=40;notify(`First clear! +${s.first} credits · +40 crystals`);persist()}else{data.coins+=60;notify('Operation clear! +60 credits');persist()}$('#launch-btn').disabled=true;$('#launch-label').textContent='OPERATION CLEARED'}else{gameOver=true;$('#canvas-alert').textContent='CORE BREACHED';$('#battle-overlay').classList.add('visible');$('#battle-overlay strong').textContent='SIGNAL LOST';$('#battle-overlay>span').textContent='Regroup, strengthen your formation, and try again.';$('#next-stage').textContent='REDEPLOY';$('#launch-btn').disabled=false;$('#launch-label').textContent='REDEPLOY';notify('The core has fallen — try a new formation.')}}
  function resetBattle(){running=false;paused=false;wave=0;waveSpawn=0;spawnTimer=0;waveGap=0;credits=450;lives=20;deployed=[];shots=[];particles=[];selectedId=null;stageComplete=false;gameOver=false;$('#launch-btn').disabled=false;$('#launch-label').textContent='BEGIN OPERATION';$('#canvas-alert').textContent='SELECT AN OPERATOR TO DEPLOY';$('#pause-btn').textContent='Ⅱ';$('#battle-hint').textContent='CLICK A TILE TO DEPLOY';renderAll()}
  function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
  function canvasClick(event){const r=canvas.getBoundingClientRect(),x=(event.clientX-r.left)/r.width*W,y=(event.clientY-r.top)/r.height*H;if(gameOver||stageComplete)return;
    const tower=deployed.find(u=>distance({x,y},slots[u.slot])<15);if(tower){const o=operator(tower.id),price=75+tower.level*35;if(credits<price){notify(`Upgrade costs ${price} field credits.`);return}credits-=price;tower.level++;o.level=Math.max(o.level,tower.level+8);$('#battle-credits').textContent=credits;renderRoster();notify(`${o.name} upgraded to rank ${tower.level} · damage increased`);return}
    const slot=slots.findIndex(p=>distance({x,y},p)<15);if(slot<0)return;
    if(deployed.some(u=>u.slot===slot)){notify('That deployment tile is occupied.');return}
    if(!selectedId){notify('Select an operator from your deployment roster first.');return}
    const o=operator(selectedId);if(deployed.length>=4){notify('Your field team is full. Upgrade an existing operator instead.');return}if(!o||credits<o.cost){notify(`Not enough field credits — ${o?.cost||0} required.`);return}
    credits-=o.cost;deployed.push({id:o.id,slot,cooldown:.15,level:1,attackFlash:0});$('#battle-credits').textContent=credits;selectedId=null;$('#canvas-alert').textContent='OPERATOR DEPLOYED · HOLD THE LINE';$('#battle-hint').textContent='CLICK A DEPLOYED OPERATOR TO UPGRADE';renderRoster();notify(`${o.name} deployed — tap them on the field to upgrade.`);
  }
  function chapterModal(){const list=$('#chapter-list');list.innerHTML=stages.map((s,i)=>{const unlocked=i<=data.unlocked,done=data.cleared.includes(i);return `<button class="chapter-choice ${i===data.stage?'current':''}" data-stage="${i}" ${unlocked?'':'disabled'}><span class="chapter-number">${unlocked?'✦':'▣'}</span><span class="chapter-info"><strong>${s.title}</strong><small>${s.region} · ${s.waves} waves · Threat ${s.threat}</small></span><span class="chapter-state">${done?'✓ CLEARED':unlocked?(i===data.stage?'CURRENT':'READY'):'LOCKED'}</span></button>`}).join('');list.querySelectorAll('.chapter-choice:not(:disabled)').forEach(b=>b.onclick=()=>{const n=Number(b.dataset.stage);if(n!==data.stage){data.stage=n;resetBattle();persist()}$('#modal-backdrop').classList.remove('open')});$('#modal-backdrop').classList.add('open')}
  function showScreen(name){document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));const target=$(`#${name}-screen`);if(target)target.classList.add('active');document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===name));$('#breadcrumb-current').textContent=({battle:'BATTLEFRONT',operators:'PERSONNEL FILES',recruit:'ASTRAL GATE',archive:'STORY ARCHIVE'})[name]||'BATTLEFRONT';if(name==='operators')renderArchive();if(name==='archive')renderStories();window.scrollTo(0,0)}
  function renderArchive(){$('#archive-grid').innerHTML=data.owned.map(id=>{const o=operator(id),inSquad=data.squad.includes(id);return `<article class="archive-operator"><div class="archive-portrait ${o.portrait}" style="color:${o.color}">${o.icon}</div><div class="archive-info"><h3>${o.name}</h3><p>${o.title} · ${o.role}</p><span class="archive-stars">${'★'.repeat(o.rarity)}</span><button class="squad-toggle ${inSquad?'in-squad':''}" data-op="${id}">${inSquad?'REMOVE FROM SQUAD':data.squad.length<4?'ADD TO SQUAD':'SQUAD FULL'}</button></div><span class="archive-level">LV.${o.level}</span></article>`}).join('');document.querySelectorAll('.squad-toggle').forEach(b=>b.onclick=()=>{const id=b.dataset.op;if(data.squad.includes(id))data.squad=data.squad.filter(x=>x!==id);else if(data.squad.length<4)data.squad.push(id);else{notify('Squad full — remove an operator before adding another.');return}persist();renderSquad();renderRoster();renderArchive()})}
  function renderStories(){$('#story-list').innerHTML=stages.map((s,i)=>{const unlocked=i<=data.unlocked,done=data.cleared.includes(i);return `<article class="story-chapter ${unlocked?'':'locked'}"><div class="chapter-symbol">${done?'✓':unlocked?'✦':'▣'}</div><div><h3>${s.chapter} · ${s.name}</h3><p>${unlocked?s.copy:'A signal from beyond the veil…'}</p></div><div class="chapter-progress">${done?'CLEARED':unlocked?'AVAILABLE':'LOCKED'}<small>${s.waves} WAVES</small></div></article>`}).join('')}
  function pull(count){const cost=count*160;if(data.crystals<cost){notify(`Not enough crystals — ${cost} required.`);return}data.crystals-=cost;const found=[];for(let i=0;i<count;i++){const roll=Math.random(),rarity=count===10&&i===9?Math.max(roll<.05?5:4,4):roll<.05?5:roll<.30?4:3;const pool=operators.filter(o=>o.rarity===rarity);const picked=pool[Math.floor(Math.random()*pool.length)];found.push(picked);if(!data.owned.includes(picked.id))data.owned.push(picked.id);else data.crystals+=rarity===5?80:rarity===4?30:10}persist();renderSquad();renderArchive();const names=[...new Set(found.map(o=>o.name))];notify(`${count===10?'10 signals received':'Signal received'} · ${names.join(', ')}${found.some(o=>o.rarity===5)?' ✦ LEGENDARY':''}`);if(count===10){const legendary=found.find(o=>o.rarity===5);if(legendary)notify(`✦ LEGENDARY SIGNAL — ${legendary.name} has joined your archive!`)} }
  document.querySelectorAll('.nav-item').forEach(b=>b.addEventListener('click',()=>showScreen(b.dataset.view)));
  document.querySelectorAll('[data-view]').forEach(b=>{if(!b.classList.contains('nav-item'))b.addEventListener('click',()=>showScreen(b.dataset.view))});
  $('#chapter-select').addEventListener('click',chapterModal);$('#modal-close').addEventListener('click',()=>$('#modal-backdrop').classList.remove('open'));$('#modal-backdrop').addEventListener('click',e=>{if(e.target.id==='modal-backdrop')e.currentTarget.classList.remove('open')});
  $('#battlefield').addEventListener('click',canvasClick);$('#launch-btn').addEventListener('click',()=>{if(gameOver)resetBattle();startOperation()});$('#pause-btn').addEventListener('click',()=>{if(!running)return;paused=!paused;$('#pause-btn').textContent=paused?'▶':'Ⅱ';$('#canvas-alert').textContent=paused?'OPERATION PAUSED':'HOSTILES INBOUND'});
  document.querySelectorAll('.speed-control').forEach(b=>b.addEventListener('click',()=>{speed=Number(b.dataset.speed);document.querySelectorAll('.speed-control').forEach(x=>x.classList.toggle('active',x===b))}));
  $('#single-pull').addEventListener('click',()=>pull(1));$('#ten-pull').addEventListener('click',()=>pull(10));$('#coin-plus').addEventListener('click',()=>{data.coins+=100;persist();notify('Daily supply received · +100 credits')});
  $('#next-stage').addEventListener('click',()=>{if(gameOver){resetBattle();return}if(data.stage<stages.length-1&&data.unlocked>data.stage){data.stage++;persist()}resetBattle()});
  window.addEventListener('keydown',e=>{if(e.key==='Escape')$('#modal-backdrop').classList.remove('open');if(e.key==='Enter'&&$('#battle-screen').classList.contains('active')&&!running)startOperation();if((e.key==='1'||e.key==='2')&&$('#battle-screen').classList.contains('active')){speed=Number(e.key);document.querySelectorAll('.speed-control').forEach(b=>b.classList.toggle('active',Number(b.dataset.speed)===speed))}});
  renderAll();let last=performance.now();function frame(now){const dt=Math.min(.06,(now-last)/1000);last=now;update(dt);render();requestAnimationFrame(frame)}requestAnimationFrame(frame);
})();
