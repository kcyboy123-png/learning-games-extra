import {welcomeLetter,momoRequestFilm} from './opening.mjs?v=postcard-20261206';
import {momoRewardVideo} from './reward-video.mjs?v=encore-20261119';
import {createPostSound} from './sound.mjs?v=gifts-math-final-20261119';
import {parcelDimensions,parcelLook,parcelPicture,parcelCustomizer,giftUseScene} from './parcel-life.mjs?v=gifts-math-final-20261119';
import {placePin} from './pin-layout.mjs?v=ui-journey-20261118';
import {STORIES,portrait,itemImage,placeNames} from './story.mjs?v=gifts-math-final-20261119';
import {CONTENT,findActivity} from './math/data/workshops.mjs';
import {createProgress,loadSaved} from './math/lib/progress.mjs';
import {KEY,REQUESTS,postal,sealed,pending,canAccept,deliver} from './post-state.mjs';
import {savedRuns,switchRun} from './restart.mjs';
import {createScene,STOPS,DOCKS} from './scene.mjs?v=tablet-performance-20261202';

const $=id=>document.getElementById(id);let storage=null;try{storage=localStorage;}catch{}
const sound=createPostSound(storage);
function lookFor(id){return {...parcelLook(progress,id),dims:parcelDimensions(id)};}
function soundButton(){const b=button('',async()=>{await sound.toggle();refresh();});const refresh=()=>{b.textContent=sound.enabled?'♪ 소리 끄기':'♪ 소리 켜기';b.setAttribute('aria-pressed',String(sound.enabled));};b.refresh=refresh;refresh();return b;}
const loaded=loadSaved(storage,KEY),progress=createProgress(CONTENT,loaded.data);let state=postal(progress),scene,active=null,lessonReady=false,travelTimer=null,guided=null;
const restored=progress.snapshot();const inconsistent=loaded.data&&(loaded.data.gameId!==CONTENT.id||loaded.data.events.length!==restored.events.length||loaded.data.events.some((e,i)=>e.points!==restored.events[i]?.points));
let protectedSave=loaded.corrupted||!!inconsistent,lastStored=null;try{lastStored=storage?.getItem(KEY);}catch{}
const say=t=>{$('live').textContent=t;};
function save(){if(active&&progress.isComplete(active.id)&&sealed(progress,active.workshop))guided='H';progress.setExtra('postal',state);progress.setExtra('postal-route',guided?{stop:guided,island:state.island}:null);let ok=false;
 try{
  if(storage&&storage.getItem(KEY)!==lastStored)protectedSave=true;
  if(storage&&!protectedSave){
   const raw=JSON.stringify(progress.snapshot());
   if(raw!==lastStored){storage.setItem(KEY,raw);lastStored=raw;}
   ok=true;
  }
 }catch{}
 const status=$('saved');
 const message=ok?'자동 저장됨':protectedSave?'손상 기록 보호 중 · 현재 진행은 저장되지 않아요':'저장할 수 없어요 · 수첩에서 파일로 보관하세요';
 if(status.textContent!==message)status.textContent=message;
 return ok;}
function button(text,fn,primary=false){const b=document.createElement('button');b.textContent=text;b.classList.toggle('primary',primary);b.onclick=fn;return b;}
function modal(title,text,buttons=[]){scene?.stop();$('dialog').classList.remove('post-menu','reward-view');$('dialogBody').replaceChildren();const h=document.createElement('h2');h.textContent=title;const p=document.createElement('p');p.textContent=text;$('dialogBody').append(h,p,...buttons);if(!$('dialog').open)$('dialog').showModal();$('dialog').scrollTop=0;}
$('close').onclick=()=>$('dialog').close();$('dialog').addEventListener('close',()=>render());
function showMap(){active=null;$('packing').hidden=true;scene.pause(false);scene.follow();render();}
function nextRequest(){return progress.current()?.workshop??6;}
function objective(){
 const bag=pending(progress,state),id=nextRequest();
 if(state.island==='mist'){const r=bag[0];return r?{stop:r.destination,title:`${r.name}의 소포를 건네요`,hint:`${placeNames[r.destination]} · ${STORIES[r.id].to}. ${r.destination==='B'?'동도 낮은 길':r.destination==='C'?'서도 연결길 끝':'도착 부두'}의 친구 앞까지 걸어가 ‘소포 건네기’를 눌러요.`}:{stop:'A',title:'마을로 돌아가요',hint:'답장을 챙겼어요. 나무 계단을 따라 도착 부두로 내려가 배를 타요.'};}
 if(sealed(progress,0)&&!state.delivered.includes(0))return{stop:'H',title:'모모의 첫 소포, 독도로!',hint:'첫 부탁을 모두 마쳤어요. 다음 부탁보다 먼저 선착장에서 출항해요.'};
 if(state.delivered.length===7)return{stop:'P',title:'모두의 마음이 도착했어요',hint:'배송수첩에서 일곱 통의 답장을 다시 읽어보세요.'};
 if(progress.current()&&state.accepted.includes(id))return{stop:'P',title:`${REQUESTS[id].name}의 포장 이어하기`,hint:'꽃 편지 우체국에서 하던 포장을 이어가요.'};
 if(bag.length&&([3,6].includes(id)||!progress.current()))return{stop:'H',title:'준비한 소포를 보내요',hint:`${bag.map(r=>r.name).join('·')}의 소포가 가방에 있어요. 개별 배송도 할 수 있어요.`};
 return state.accepted.includes(id)?{stop:'P',title:`${REQUESTS[id].name}의 선물 포장`,hint:'꽃 아치 우체국으로 가요.'}:{stop:id===6?'P':'r'+id,title:`${REQUESTS[id].name}의 부탁`,hint:id===6?'마지막 공동 소포를 준비해요. 우체국 앞에서 마을 친구들의 부탁을 들어요.':REQUESTS[id].name+'에게 가서 부탁을 들어요.'};
}
function go(stop){$('dialog').close();guided=stop;scene.walk(stop);save();render();say('작은 화살표를 따라 걸어요. 가까이 가면 목적지를 눌러요.');}
function accept(id){if(!canAccept(progress,state,id))return;modal(`${REQUESTS[id].name}의 부탁`,STORIES[id].opening,[button('내가 포장할게!',()=>{if(!state.accepted.includes(id))state.accepted.push(id);guided=null;save();$('dialog').close();if(scene.near('P'))pack();else go('P');},true)]);const art=document.createElement('div');art.className='story-art';for(const [src,alt]of [[portrait(id),REQUESTS[id].name],[itemImage(id),REQUESTS[id].item]]){const img=document.createElement('img');img.src=src;img.alt=alt;art.append(img);}const address=document.createElement('div');address.className='request-address';const recipient=document.createElement('strong');recipient.textContent=placeNames[REQUESTS[id].destination]+' · '+STORIES[id].to;const item=document.createElement('span');item.textContent='보낼 물건 · '+REQUESTS[id].item;address.append(recipient,item);art.append(address);const why=document.createElement('details');why.className='request-why';const more=document.createElement('summary');more.textContent='포장 이유';const detail=document.createElement('p');detail.textContent=STORIES[id].why;why.append(more,detail);$('dialogBody').insertBefore(art,$('dialogBody').children[1]);$('dialogBody').insertBefore(why,$('dialogBody').querySelector('button'));if(id===0){art.remove();$('dialogBody').querySelector('p').textContent='이 컵, 안전하게 보내 줄래?';$('dialogBody').insertBefore(momoRequestFilm($('dialog')),$('dialogBody').children[1]);}}
function arrive(stop){if(stop){state.place=stop;save();}render();}
function interact(stop){
 if(!scene.near(stop))return;guided=null;
 if(stop==='H'){if(pending(progress,state).length)voyage('mist');else modal('선착장','봉인한 소포가 아직 없어요. 포장소에서 하던 부탁을 이어가요.');return;}
 if(stop==='P'){const id=nextRequest();if(state.delivered.length===7){book();return;}if(sealed(progress,0)&&!state.delivered.includes(0)){go('H');return;}if(!state.accepted.includes(id)){accept(id);return;}if(progress.current())pack();else book();return;}
 if(stop.startsWith('r')){accept(+stop.slice(1));return;}
 if(['A','B','C'].includes(stop)){if(stop==='A'&&!pending(progress,state).length)voyage('main');else delivery(stop);}
}
function render(){
 if(!scene||active||state.voyage)return;queueMicrotask(schedulePins);scene.reflectDeliveries(state.delivered);const bag=pending(progress,state);scene.world.player.carry.visible=bag.length>0;const carried=bag[0];if(carried)scene.setParcelLook(lookFor(carried.id));const o=objective(),originalStop=o.stop;if(guided)o.stop=guided;scene.walk(o.stop);$('eyebrow').textContent=`${state.island==='mist'?'독도':'도토리마을'} · 받은 답장 ${state.delivered.length}/7 · 소포 ${bag.length}개`;$('eyebrow').replaceChildren(...$('eyebrow').textContent.split(' · ').map((text,i)=>{const span=document.createElement('span');span.textContent=(i?' · ':'')+text;return span;}));$('title').textContent=o.title;let portraitEl=$('task').querySelector('.task-resident');if(!portraitEl){portraitEl=document.createElement('img');portraitEl.className='task-resident';portraitEl.alt='';$('task').prepend(portraitEl);}const sender=o.stop.startsWith('r')?+o.stop.slice(1):(o.stop==='H'||state.island==='mist')?(bag.find(r=>r.destination===o.stop)||bag[0])?.id??nextRequest():nextRequest();const shownSender=state.island==='mist'&&!bag.length&&state.delivered.length?state.delivered.at(-1):sender;portraitEl.src=portrait(shownSender);portraitEl.alt=REQUESTS[shownSender].name;
 const phase=state.delivered.length===7||(state.island==='mist'&&!bag.length)?3:bag.some(r=>r.id===sender)?2:state.accepted.includes(sender)?1:0;
 $('journeyPhase').replaceChildren(...['부탁','포장','배송','답장'].map((t,i)=>{const li=document.createElement('li');li.textContent=t;if(i===phase)li.setAttribute('aria-current','step');return li;}));
 $('mapDestination').textContent='목적지 · '+(o.stop.startsWith('r')?REQUESTS[+o.stop.slice(1)].name:placeNames[o.stop]);$('hint').textContent=o.hint;$('actions').replaceChildren();
 const near=scene.near(o.stop),deliveryHere=state.island==='mist'&&bag.some(r=>r.destination===o.stop);
 $('actions').append(button(near?(o.stop==='H'?'독도로 출항':o.stop==='P'?(state.delivered.length===7?'답장 수첩 보기':!state.accepted.includes(nextRequest())?'부탁 듣기':'포장소 열기'):o.stop.startsWith('r')?'부탁 듣기':o.stop==='A'&&!deliveryHere?'마을로 귀환':deliveryHere?'소포 건네기':'배송 마당 살펴보기'):o.stop==='H'?'선착장으로 걸어가기':o.stop==='P'?'포장소로 걸어가기':o.stop.startsWith('r')?`${REQUESTS[+o.stop.slice(1)].name}에게 걸어가기`:`${placeNames[o.stop]}로 걸어가기`,()=>near?interact(o.stop):go(o.stop),true));
 if(state.island==='main'&&bag.length&&o.stop!=='H')$('actions').append(button(`준비된 소포 배송하기 (${bag.length}개)`,()=>go('H')));
 if(state.island==='main'&&o.stop==='H'&&state.delivered.includes(0)&&progress.current())$('actions').append(button('배송 전에 다음 부탁 보기',()=>{const id=nextRequest();if(state.accepted.includes(id))go('P');else go(id===6?'P':'r'+id);}));
 if(state.island==='mist'&&o.stop!=='A')$('actions').append(button(scene.near('A')?'귀환 안내 (소포 보관)':'부두 길 안내',()=>go('A')));
 
 $('markers').replaceChildren();const pin=button(o.stop.startsWith('r')?REQUESTS[+o.stop.slice(1)].name:o.stop==='P'?'꽃 편지 우체국':o.stop==='H'?'선착장':placeNames[o.stop],()=>{if(scene.near(o.stop))interact(o.stop);else {go(o.stop);scene.travel(o.stop);}});const pinName=pin.textContent;pin.replaceChildren();const seal=document.createElement('span');seal.className='pin-seal';seal.textContent=o.stop==='H'?'⚓':o.stop==='A'&&!deliveryHere?'⌂':o.stop==='P'&&state.accepted.includes(nextRequest())?'📦':'✉';seal.classList.toggle('mail-seal',seal.textContent==='✉');seal.setAttribute('aria-hidden','true');const label=document.createElement('span');label.className='pin-label';label.textContent=pinName;const cue=document.createElement('small');cue.textContent=near?'도착! 눌러서 '+(o.stop.startsWith('r')?'이야기 듣기':o.stop==='P'?(state.delivered.length===7?'답장 읽기':!state.accepted.includes(nextRequest())?'이야기 듣기':'포장하기'):o.stop==='H'?'출항하기':o.stop==='A'&&!deliveryHere?'귀환하기':'소포 건네기'):o.stop==='H'?'바닷바람 부는 선착장으로':o.stop==='P'?'꽃 아치가 있는 집으로':o.stop==='B'?'동도 낮은 길을 따라':o.stop==='C'?'서도 연결길을 따라':o.stop==='A'?'배가 기다리는 도착 부두로':'우편함 앞 친구에게';if(o.stop==='H'&&bag.length>=2){$('actions').firstChild.textContent+=` (${bag.length}개)`;cue.textContent+=` · 소포 ${bag.length}개`;}if(near){cue.textContent=$('actions').firstChild.textContent;if(o.stop==='P'&&progress.current()&&state.accepted.includes(nextRequest())){$('title').textContent=REQUESTS[nextRequest()].name+'의 선물 포장';$('hint').textContent='우체국에 도착했어요.';}};label.append(cue);pin.append(seal,label);pin.className=near?'pin ready':'pin';pin.dataset.stop=o.stop;$('markers').append(pin);if(!near){if(state.island==='mist'&&deliveryHere)$('title').textContent=placeNames[o.stop]+'까지 걸어요';$('actions').firstChild.textContent='지도에서 위치 보기';$('actions').firstChild.onclick=()=>scene.overview();$('hint').textContent=o.hint;if(state.island==='main'&&state.delivered.length===7){$('actions').firstChild.textContent='답장 수첩 보기';$('actions').firstChild.onclick=book;$('hint').textContent=o.hint;}}if(guided){$('title').textContent=pinName+' 안내';$('hint').textContent=state.island==='mist'?(deliveryHere?bag.filter(r=>r.destination===o.stop).map(r=>r.name).join('·')+'의 소포를 이곳에서 건네요.':o.stop==='A'?'부두로 → 마을로 귀환':'이곳에는 지금 전달할 소포가 없어요.'):(o.stop==='H'?'화살표 따라 선착장으로':o.stop==='P'?'화살표 따라 우체국으로':'화살표 따라 친구에게');if(originalStop!==o.stop&&!(o.stop==='H'&&state.delivered.includes(0)&&progress.current())&&!(originalStop==='H'&&state.island==='main'&&bag.length))$('actions').append(button((originalStop.startsWith('r')?REQUESTS[+originalStop.slice(1)].name:placeNames[originalStop])+' 안내로',()=>{guided=null;render();}));}

 if(near&&guided){$('title').textContent=pinName+' · 도착';$('hint').textContent='도착했어요.';}
 const current=progress.current(),draft=current&&progress.getExtra('draft:'+current.id);
 if(o.stop==='P'&&current&&state.accepted.includes(current.workshop)&&draft){
  const steps=findActivity(current.id).activity.steps.length,index=Number.isInteger(draft.index)?Math.max(0,Math.min(draft.index,steps-1)):0;
  $('title').textContent=REQUESTS[current.workshop].name+'의 포장 이어하기';
  const group=progress.activities.filter(a=>a.workshop===current.workshop),number=group.findIndex(a=>a.id===current.id)+1;
  $('hint').textContent=(near?'':'우체국으로 · ')+'포장 '+number+'/'+group.length+(steps>1?' · 단계 '+(index+1)+'/'+steps:'');
  if(near){$('actions').firstChild.textContent='하던 포장 이어하기';cue.textContent='하던 포장 이어하기';}
 }
 if(o.stop==='H'&&bag.length){
  $('hint').textContent=near?'소포 준비 끝 · 독도로 출발!':'소포 준비 끝 · 선착장으로';
  $('actions').append(button('리본·우표 바꾸기',()=>{const r=bag[0];modal(r.name+'의 소포 꾸미기','고른 모습 그대로',[button('배송 이어가기',()=>go('H'),true)]);$('dialogBody').insertBefore(parcelCustomizer(progress,r.id,save),$('dialogBody').querySelector('button'));}));
 }
 if(state.island==='mist'&&deliveryHere)$('hint').textContent=(near?'소포 건네기 ↓':'소포와 함께 → '+placeNames[o.stop]);
 if(state.island==='main'&&state.delivered.length===7&&o.stop==='P'){$('title').textContent='일곱 소포를 모두 전했어요';$('hint').textContent='답장 수첩을 읽거나 자유롭게 산책해요.';}
 if(state.island==='mist'&&!bag.length&&o.stop==='A')$('hint').textContent=near?'배송 완료 ✓ · 마을로 출발':'배송 완료 ✓ · 부두로';
 const mainAction=$('actions').firstElementChild;if(mainAction){const icon=document.createElement('span');icon.setAttribute('aria-hidden','true');icon.textContent=(near?seal.textContent:'↗')+' ';mainAction.prepend(icon);}
}
function delivery(site){const bag=pending(progress,state).filter(r=>r.destination===site);const bs=bag.map(r=>button(`${r.name}의 ${r.item} 건네기`,()=>{if(!scene.near(site)||!deliver(progress,state,r.id,site))return;guided=null;save();sound.sfx.delivery();scene.reflectDeliveries(state.delivered);scene.world.player.carry.visible=pending(progress,state).length>0;modal(state.delivered.length===1?'첫 배송 성공! 답장이 왔어요':`${r.name}에게 온 답장`,STORIES[r.id].reply,[...(pending(progress,state).some(x=>x.destination===site)?[button('이 마당에서 다음 소포 건네기',()=>delivery(site),true)]:[button(pending(progress,state).length?placeNames[pending(progress,state)[0].destination]+' 길 안내':site==='A'?'마을로 돌아가기':'부두 길 안내',()=>{if(site==='A'&&!pending(progress,state).length)voyage('main');else go(pending(progress,state)[0]?.destination||'A');},true)]),button('답장 수첩 보기',book)]);const letter=document.createElement('div');letter.className='delivery-letter';const icon=document.createElement('b');const gift=document.createElement('img');gift.src=itemImage(r.id);gift.alt=r.item;icon.append(gift);const note=document.createElement('small');note.textContent=`답장 ${state.delivered.length}/7 · ${pending(progress,state).length?`남은 소포 ${pending(progress,state).length}개`:state.delivered.length===7?'일곱 소포를 모두 전했어요':'이번 소포를 전했어요'}`;const from=document.createElement('strong');from.className='reply-from';from.textContent=STORIES[r.id].to+'에게서 온 답장';letter.append(from,icon,note);$('dialogBody').insertBefore(giftUseScene(r.id,lookFor(r.id)), $('dialogBody').children[1]);$('dialogBody').insertBefore(letter,$('dialogBody').children[2]);rewardLayout();scene.useGift(r.id);if(r.id===0)momoRewardVideo($('dialog'),$('dialogBody'),$('close'),button,true);},true));if(site==='A')bs.push(button(pending(progress,state).length?`소포 ${pending(progress,state).length}개 보관하고 귀환`:'마을로 돌아가기',()=>voyage('main'),!bag.length));else bs.push(button('부두로 걸어가기',()=>{$('dialog').close();go('A');}));if(!bag.length&&site!=='A')bs.unshift(button(pending(progress,state).length?`${placeNames[pending(progress,state)[0].destination]} 안내 보기`:'도착 부두 안내 보기',()=>{guided=null;$('dialog').close();render();},true));modal(placeNames[site],bag.length?bag.map(r=>r.name+' → '+STORIES[r.id].to).join(' · '):pending(progress,state).length?'이 마당에 전할 소포는 없어요. 안내를 보고 다음 배송지로 직접 걸어가요.':site==='A'?'소포를 모두 전했어요. 답장을 가지고 배를 타고 마을로 돌아가요.':'소포를 모두 전했어요. 부두로 걸어가 마을로 돌아가요.',bs);}
function finishVoyage(){clearTimeout(travelTimer);scene.sail(false);document.body.classList.remove('sailing');const dest=state.voyage?.to;if(!dest)return;guided=null;state.island=dest;state.place=dest==='mist'?'A':'H';state.voyage=null;scene.boat.visible=false;scene.world.player.g.visible=true;scene.setIsland(dest,state.place);save();render();if(dest==='mist')scene.startDokdoArrival();}
function voyage(to){if(state.voyage||!scene.near(to==='mist'?'H':'A'))return;if(to==='mist'&&!pending(progress,state).length)return;$('dialog').close();state.voyage={to};save();scene.world.player.route=[];scene.world.player.g.visible=false;scene.boat.visible=true;scene.sail(true);document.body.classList.add('sailing');const p=scene.world.player.g.position;scene.boat.position.set(p.x,-.1,p.z+4);$('title').textContent=to==='mist'?'독도로 마음을 싣고':'마을로 돌아가는 길';$('hint').textContent=to==='mist'?'소포를 싣고 독도로 가요. 도착하면 화살표를 따라 걸어요.':pending(progress,state).length?'남은 소포는 가방에 보관하고 마을로 돌아가요.':'답장을 챙겨 마을로 돌아가요.';$('markers').replaceChildren();$('actions').replaceChildren(button('항해 건너뛰기',finishVoyage));travelTimer=setTimeout(finishVoyage,3500);}
function pack(){if(!scene.near('P')||!state.accepted.includes(nextRequest())||(sealed(progress,0)&&!state.delivered.includes(0)))return;active=progress.current();if(!active)return;scene.pause(true);$('packing').hidden=false;if(!lessonReady){$('lesson').src='math/post.html?v=net-touch-20261123';lessonReady=true;}else $('lesson').contentWindow.startPostalLesson();}
function afterActivity(found){save();const wi=progress.activities.find(a=>a.id===found.activity.id)?.workshop;if(wi===undefined)return;showMap();if(sealed(progress,wi)){scene.world.player.carry.visible=true;if(wi===0||!progress.current()){go('H');return;}const next=nextRequest();modal('소포가 준비됐어요','지금 보낼까요?',[button('지금 배송하기',()=>go('H'),true),button(REQUESTS[next].name+' 부탁도 함께 준비하기',()=>go(next===6?'P':'r'+next))]);return;}if(progress.current()?.id==='w6-m4'){modal('편지를 전할 종이 우체부','머리 → 몸통 → 팔 한 쌍 → 다리 한 쌍',[button('부품 준비하기',()=>{$('dialog').close();pack();},true),button('잠깐 쉬기',()=>$('dialog').close())]);return;}pack();}
function rewardLayout(){const body=$('dialogBody'),actions=document.createElement('div');actions.className='reward-actions';actions.setAttribute('role','group');actions.setAttribute('aria-label','배송 후 다음 행동');actions.append(...body.querySelectorAll(':scope > button'));body.append(actions);$('dialog').classList.add('reward-view');$('dialog').scrollTop=0;}
function modalGift(r){modal('도착한 선물',STORIES[r.id].reply,[button('수첩으로',()=>book(r.id),true)]);$('dialogBody').insertBefore(giftUseScene(r.id,lookFor(r.id)),$('dialogBody').children[1]);rewardLayout();if(state.island==='mist')scene.useGift(r.id);if(r.id===0)momoRewardVideo($('dialog'),$('dialogBody'),$('close'),button);}
import {appendFoldJournal} from './fold-journal.mjs';
function book(focusId){scene.stop();$('dialog').classList.remove('post-menu','reward-view');const body=$('dialogBody');body.replaceChildren();const h=document.createElement('h2');h.textContent='마음을 잇는 배송수첩';body.append(h);appendFoldJournal(body,progress.getExtra('bori-fold-journal'));for(const [index,title] of ['겹친 면 고치기','변 길이 맞추기'].entries())appendFoldJournal(body,progress.getExtra('kkomi-fold-journal:'+index),'꼬미의 포장 수첩 · '+title);const priority=r=>state.island==='main'&&canAccept(progress,state,r.id)&&state.accepted.includes(r.id)?0:sealed(progress,r.id)&&!state.delivered.includes(r.id)?1:canAccept(progress,state,r.id)?2:state.delivered.includes(r.id)?3:4;const ordered=[...REQUESTS].sort((a,b)=>priority(a)-priority(b)||a.id-b.id);for(const r of ordered){const row=document.createElement('div');row.className='row';row.dataset.request=r.id;const b=document.createElement('b');b.textContent=`${r.id+1}. ${r.name} · ${r.item}`;const s=document.createElement('small');s.textContent=state.delivered.includes(r.id)?'배송 완료 · 답장 도착':sealed(progress,r.id)?`가방에 있음 · ${placeNames[r.destination]}`:state.accepted.includes(r.id)?`포장 기록 ${progress.activities.filter(a=>a.workshop===r.id&&progress.isComplete(a.id)).length}/${progress.activities.filter(a=>a.workshop===r.id).length} · 하던 단계가 저장돼요`:'부탁 대기';const thumb=document.createElement('img');thumb.className='book-gift';thumb.src=itemImage(r.id);thumb.alt='';row.append(thumb,b,s);if(sealed(progress,r.id)){row.append(parcelPicture(lookFor(r.id)));}if(state.delivered.includes(r.id)){row.append(button('선물 쓰는 모습 다시 보기',()=>modalGift(r)));const p=document.createElement('details');p.className='reply';const label=document.createElement('summary');label.textContent='답장 읽기';const text=document.createElement('p');text.textContent=STORIES[r.id].reply;p.append(label,text);row.append(p);}else if(sealed(progress,r.id)){row.append(button('소포 꾸미기',()=>{modal(r.name+'의 소포 꾸미기','지금 소포 모습만 바꿔요.',[button('수첩으로',()=>book(r.id))]);$('dialogBody').insertBefore(parcelCustomizer(progress,r.id,save),$('dialogBody').querySelector('button'));}));row.append(button(state.island==='mist'&&scene.near(r.destination)?'여기서 소포 건네기':'이 소포 배송 길',()=>{if(state.island==='mist'&&scene.near(r.destination))delivery(r.destination);else go(state.island==='main'?'H':r.destination);},true));}else if(canAccept(progress,state,r.id))row.append(button(state.accepted.includes(r.id)?'하던 포장 이어하기':'주민 만나기',()=>{if(state.island!=='main'){modal('먼저 마을로 돌아가요','소포는 그대로 보관돼요.',[button(scene.near('A')?(pending(progress,state).length?'소포 보관하고 귀환':'마을로 돌아가기'):'부두 길 안내',()=>scene.near('A')?voyage('main'):go('A'),true)]);return;}$('dialog').close();if(state.accepted.includes(r.id)&&scene.near('P')){guided=null;pack();}else go(state.accepted.includes(r.id)||r.id===6?'P':'r'+r.id);}));body.append(row);}body.append(button('진행 파일로 보관',()=>{const a=document.createElement('a');const url=URL.createObjectURL(new Blob([JSON.stringify(progress.snapshot())],{type:'application/json'}));a.href=url;a.download='독도우체국-진행.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}));if(!$('dialog').open)$('dialog').showModal();const row=Number.isInteger(focusId)&&body.querySelector('[data-request="'+focusId+'"]');if(row)row.scrollIntoView({block:'start'});else $('dialog').scrollTop=0;}
function changeRun(raw){
 try{
  switchRun(storage,KEY,lastStored,raw);
  // The old page must not autosave over the newly selected record during reload.
  protectedSave=true;location.reload();
 }catch(e){modal('기록을 그대로 두었어요',e.message||'저장 공간이 부족할 수 있어요. 수첩에서 진행 파일을 보관해 주세요.');}
}
function restart(){modal('처음부터 시작할까요?','지금까지의 학습과 답장은 이 브라우저에 보관해요. 새 기록으로 모모를 만나며, 메뉴의 ‘이전 기록 불러오기’로 돌아올 수 있어요.',[
 button('취소',()=>$('dialog').close()),button('기록 보관하고 새로 시작',()=>changeRun(JSON.stringify(createProgress(CONTENT).snapshot())),true)
]);}
function previousRuns(){
 try{const runs=savedRuns(storage,KEY);modal('이전 기록 불러오기',runs.length?'불러올 기록을 고르세요. 지금 기록도 먼저 보관해요.':'아직 보관된 기록이 없어요.',runs.slice().reverse().map(r=>button(new Date(r.at).toLocaleString('ko-KR')+' 기록',()=>modal('이 기록으로 이어할까요?','현재 기록도 보관한 뒤 선택한 기록을 열어요.',[button('취소',previousRuns),button('이 기록 불러오기',()=>changeRun(r.raw),true)]))));}
 catch(e){modal('보관 기록을 확인해 주세요',e.message);}
}
$('follow').onclick=()=>scene.follow();
$('menu').onclick=()=>{
 modal('우체국 메뉴','잠깐 쉬어 가도 괜찮아요.');$('dialog').classList.add('post-menu');
 const body=$('dialogBody');
 const section=(title,buttons,cls='')=>{const folded=cls==='menu-camera'||cls==='menu-explore';const box=document.createElement(folded?'details':'section');box.className='menu-section '+cls;const h=document.createElement(folded?'summary':'h3');h.textContent=title;const grid=document.createElement('div');grid.className='menu-grid';grid.append(...buttons);box.append(h,grid);body.append(box);return box;};
 section('나의 우체국',[button('계속 산책하기',()=>$('dialog').close(),true),button('배송수첩',book)],'menu-main');
 section('마을의 소리',[soundButton()],'menu-sound');
 const fresh=section('새로운 배달의 시작',[button('새로 시작하기',restart),button('이전 기록 불러오기',previousRuns)],'menu-records');
 fresh.querySelector('button').setAttribute('aria-label','새로 시작하기');
 const note=document.createElement('p');note.textContent='지금 기록은 보관하고, 모모부터 다시 만나요.';fresh.insertBefore(note,fresh.lastChild);
 section('마을 둘러보기',[button('가까운 산책 시점',()=>{scene.follow();$('dialog').close();}),button('마을 전체 보기',()=>{scene.overview();$('dialog').close();}),button('길 지도 펼치기 / 접기',()=>{$('routeMap').open=!$('routeMap').open;$('dialog').close();}),button('산책 엽서',()=>modal(state.island==='mist'?'바다 건너 온 마음':'꽃 편지 마을의 오후',state.island==='mist'?'바닷바람 부는 마당에서 소포를 기다리는 친구들을 만나요.':'꽃 아치 우체국과 강가 벤치도 천천히 둘러보세요.',[button('계속 산책하기',()=>$('dialog').close(),true)]))],'menu-explore');
 section('시점 조절',[button('왼쪽 둘러보기',()=>scene.rotate(-Math.PI/6)),button('오른쪽 둘러보기',()=>scene.rotate(Math.PI/6)),button('더 가까이 +',()=>scene.zoom(.2)),button('더 멀리 −',()=>scene.zoom(-.2))],'menu-camera');
 const help=document.createElement('details');help.className='menu-help';const summary=document.createElement('summary');summary.textContent='걷기와 화면 조작';const text=document.createElement('ul');for(const line of ['땅 톡 → 걸어가기 · 조이스틱 → 자유 걷기','두 손가락 / 마우스 오른쪽 끌기 → 시점 회전','강은 다리로, 독도는 연결된 길로 건너요.']){const li=document.createElement('li');li.textContent=line;text.append(li);}help.append(summary,text);body.append(help);
};

const discoveries=[{id:'butterfly',island:'main',stop:'r2',title:'나비 구경',text:'꽃 옆에 작은 나비가 내려앉았어요. 잠깐 쉬었다 가요.',symbol:'ʚɞ'},{id:'sea',island:'main',stop:'H',title:'바닷바람 느끼기',text:'바다 너머 친구들에게 마음을 보내요. 파도가 천천히 밀려와요.',symbol:'≈'},{id:'light',island:'mist',stop:'C',title:'쉼터에서 잠깐 쉬기',text:'친구가 앉을 자리를 내어 줬어요. 배송을 서두르지 않아도 괜찮아요.',symbol:'❧'}];
const seenDiscoveries=new Set(),discoveryButton=button('',()=>{});discoveryButton.id='discovery';discoveryButton.hidden=true;document.body.append(discoveryButton);
function updateDiscovery(){const found=!active&&!state.voyage&&!$('dialog').open&&!$('routeMap').open&&discoveries.find(d=>d.island===state.island&&!seenDiscoveries.has(d.id)&&scene?.near(d.stop));if(discoveryButton.hidden!==!found)discoveryButton.hidden=!found;if(!found)return;if(discoveryButton.dataset.discovery===found.id)return;discoveryButton.dataset.discovery=found.id;discoveryButton.textContent=found.title;discoveryButton.onclick=()=>{seenDiscoveries.add(found.id);scene.discover(found.id);say(found.id==='butterfly'?'나비가 잠깐 함께 걸어요.':found.id==='sea'?'바닷바람이 살랑살랑 불어요.':'작은 빛들이 쉼터를 밝혀요.');discoveryButton.hidden=true;};}
window.postGame={progress,save,sound,soundButton,done:afterActivity,leave:showMap,get request(){return REQUESTS[nextRequest()];}};
let enterVillage;
export async function startVillage(){await Promise.race([scene?.ready,new Promise(resolve=>setTimeout(resolve,1500))]);enterVillage();}
try{scene=createScene($('world'),arrive);if(state.voyage){state.island=state.voyage.to;state.place=state.island==='mist'?'A':'H';state.voyage=null;}scene.setIsland(state.island,state.place);scene.ready=Promise.resolve().then(()=>scene.world.renderer.compileAsync?.(scene.world.scene,scene.world.camera)).catch(e=>console.warn('Shader warmup skipped',e));const route=progress.getExtra('postal-route');if(route?.island===state.island&&typeof route.stop==='string'&&Object.hasOwn(state.island==='main'?STOPS:DOCKS,route.stop))guided=route.stop;save();render();const showWelcome=!protectedSave&&!state.accepted.length&&!progress.completedIds().length&&!progress.getExtra('postal-welcome-seen');if(showWelcome){progress.setExtra('postal-welcome-seen',true);save();}scene.pause(true);enterVillage=()=>{scene.pause(false);if(!protectedSave)scene.startEntrance(skipped=>{if(!skipped&&showWelcome)welcomeLetter();});if(protectedSave)modal('기존 진행 기록을 보호했어요','저장 파일을 읽지 못해 원본을 덮어쓰지 않습니다. 지금은 임시로 체험하고 수첩에서 진행 파일을 보관할 수 있어요.');};}catch(e){$('title').textContent='마을을 열지 못했어요';$('hint').textContent=e.message;console.error(e);throw e;}
let miniAt=0,miniKey='',miniBaseIsland='';
const miniBase=document.createElement('canvas');miniBase.width=210;miniBase.height=135;
const miniContext=$('mini').getContext('2d'),mapIds={main:Object.keys(STOPS),mist:Object.keys(DOCKS)};
let pinBlocks=null,pinBlocksAt=0;
const pinObstacles=['header','#routeMap','#task','#movement','footer','#discovery'].map(s=>document.querySelector(s));
let pinHandle=null,pinAt=0,discoveryAt=0;
const canTranslate=CSS.supports('translate','1px 1px');
let previousPin=null;
const pinResize=new ResizeObserver(()=>{pinBlocks=null;});pinObstacles.forEach(el=>{if(el)pinResize.observe(el);});
function schedulePins(){if(pinHandle===null&&!document.hidden&&!active&&!$('dialog').open&&!state.voyage)pinHandle=requestAnimationFrame(pins);}
document.addEventListener('visibilitychange',schedulePins);
function pins(now){pinHandle=null;if(document.hidden)return;if(now-pinAt<33){schedulePins();return;}pinAt=now;if(now-discoveryAt>150){discoveryAt=now;updateDiscovery();}if(active||$('dialog').open||state.voyage)return;const o=$('markers').firstElementChild?.dataset.stop;if(!pinBlocks||now-pinBlocksAt>100){pinBlocks=pinObstacles.map(el=>el.getBoundingClientRect());pinBlocksAt=now;}const blocks=pinBlocks;for(const el of $('markers').children){const p=scene?.project(el.dataset.stop);if(p){const width=el.offsetWidth,height=el.offsetHeight;
  const last=previousPin;if(last?.el===el&&last.blocks===blocks&&last.x===p.x&&last.y===p.y&&last.width===width&&last.height===height)continue;
  previousPin={el,blocks,x:p.x,y:p.y,width,height};
  const {x,y,shifted}=placePin(p,width,height,{width:innerWidth,height:innerHeight},blocks);const left=Math.round(x)+'px',top=Math.round(y)+'px',direction=Math.atan2(p.y-innerHeight/2,p.x-innerWidth/2)*180/Math.PI+'deg',title=shifted?'화살표 방향으로 걸어가요':'';if(canTranslate){const translation=left+' '+top;if(el.style.translate!==translation){el.style.left='0px';el.style.top='0px';el.style.translate=translation;}}else{if(el.style.left!==left)el.style.left=left;if(el.style.top!==top)el.style.top=top;}el.classList.toggle('offscreen',shifted);if(el.style.getPropertyValue('--direction')!==direction)el.style.setProperty('--direction',direction);if(el.title!==title)el.title=title;}}
 if(scene&&$('routeMap').open&&!active&&!state.voyage&&now-miniAt>150){miniAt=now;const player=scene.world.player.g.position,key=[state.island,o,player.x,player.z].join(':');if(key===miniKey){schedulePins();return;}miniKey=key;const c=miniContext,project=q=>({x:105+q.x*2.9,y:65+q.z*2.9}),dot=(q,color,r)=>{q=project(q);c.fillStyle=color;c.beginPath();c.arc(q.x,q.y,r,0,Math.PI*2);c.fill();};
 if(miniBaseIsland!==state.island){
  c.clearRect(0,0,210,135);c.fillStyle=state.island==='mist'?'#d8e9e5':'#e4ebcc';c.fillRect(0,0,210,135);
  c.strokeStyle=state.island==='main'?'#bdc5a4':'#a6bdb2';c.lineWidth=state.island==='main'?5:1.5;c.lineCap='round';
  for(const lane of scene.mapPaths){c.beginPath();lane.forEach((q,i)=>{q=project(q);i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y);});c.stroke();}
  for(const id of mapIds[state.island]){const q=scene.point(id);if(q)dot(q,'#89977a',2);}
  miniBase.getContext('2d').drawImage(c.canvas,0,0);
  miniBaseIsland=state.island;
 }else c.drawImage(miniBase,0,0);
 const route=[scene.world.player.g.position,...scene.route(o)];c.beginPath();route.forEach((q,i)=>{q=project(q);i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y);});c.strokeStyle='#ae7c28';c.lineWidth=2;c.stroke();const end=scene.point(o);if(end){dot(end,'#edb542',6);const q=project(end);c.fillStyle='#4b3917';c.font='bold 11px sans-serif';c.fillText('!',q.x-2,q.y+4);}dot(scene.world.player.g.position,'#247fab',5);{c.font='bold 10px sans-serif';c.fillStyle='#40583f';for(const [id,label]of (state.island==='main'?[['P','우체국'],['H','부두']]:[['A','부두'],['B','동도'],['C','서도']])){const point=scene.point(id);if(!point)continue;const q=project(point);c.fillText(label,q.x+7,q.y+4);}}
 }schedulePins();}schedulePins();
addEventListener('keydown',e=>{if(e.code==='KeyE'&&!active&&!state.voyage&&!$('dialog').open){const stop=guided||objective().stop;if(scene.near(stop))interact(stop);}});
window.addEventListener('pagehide',save);window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue!==lastStored){protectedSave=true;scene?.pause(true);modal('다른 창의 진행을 보호했어요','이 창에서는 더 이상 자동 저장하지 않아요. 이어 하려면 새로고침해 최신 기록을 열어주세요.');}});
// Local QA inspection; normal play uses the visible walking and activity controls.
window.postDebug={get state(){return structuredClone(state);},progress,scene,objective};















