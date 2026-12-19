import {renderWav} from './audio-export.mjs?v=20261208-device2';
import {carolGuide} from './carol-guide.mjs?v=20261120-opt48';
import {playbackBeat} from './performance-motion.mjs';
import {restGlyph,beamPairs} from './notation.mjs';
import {createClassroomUI} from './classroom.mjs?v=20261120-opt48';
import {readPresentations} from './presentation.mjs?v=20261120-opt48';
import {PITCHES,PROGRESSIONS,makeSong,emptyBars,used,validateSong,isChordTone,chordAt,complete,hasNotes,clone,badges,editableSong,songForestMap,songParts,partBars,firstPart} from './core.mjs?v=20261120-opt48';
import {LENGTHS,register,allowedPitches,createHistory,historyBar,commit,undo,redo,addNote,setNoteTicks,setNotePitch,shiftNote,deleteNote,pasteBar,clearPart,toggleShaker,nextOpenBar,soloPart,completionTarget,repeatIntoEmpty,clearMeasure} from './editor.mjs?v=20261120-opt48';
import {readLibrary,keepSong,openWork,isEmptySong,withLibraryLock,readDraft,createDraftSaver} from './library.mjs?v=20261120-opt48';
import {INSTRUMENTS,instrumentById} from './instruments.mjs?v=20261120-opt48';
import {DEFAULT_VOLUME,Player} from './audio.mjs?v=20261208-device2';
import {createForestAmbience} from './forest-ambience.mjs?v=20261129-louder';
import {forestReduce,forestView,webglAvailable,FOREST_MAPS,forestMapId,forestMapName,BLACK_KEY_STEPS} from './forest-state.mjs?v=20261124-carol';
let forestQualityMode='auto';
try{const saved=localStorage.getItem('piano-forest-quality');if(['auto','clear','smooth'].includes(saved))forestQualityMode=saved;}catch{}
function qualityChoice(){return `<label>숲 화면 <select id="forest-quality">${[['auto','자동 · 기기에 맞게'],['clear','선명하게'],['smooth','부드럽게 · 화면 부담 줄이기']].map(([v,label])=>`<option value="${v}" ${forestQualityMode===v?'selected':''}>${label}</option>`).join('')}</select></label>`;}
const app=document.querySelector('#app'),player=new Player(),history=createHistory();
let song=makeSong(),screen='home',view=matchMedia('(max-width:600px)').matches?'focus':'group',shownBar=-1,bar=0,selected=-1,ticks=2,clip=null,clipFrom=-1,lastKey=null,clipRhythm=false,playing=false,listening='',volume=DEFAULT_VOLUME,timer,warning=false,heroSelected=false,saveFailed=false,savedOnce=false,moreOpen=false;
// The 3D forest is a view over the same song: forestPhase only decides what is shown, `audible` turns true on the first real beat.
let closeDeviceListen=null;
let playRequest=0,roomPlayAction='',activePart='piano',performanceSong=null,performanceOnly=false;
let presentationWorks=[],presentationErrors=[],presentationBusy=false;
let presentedSong=null,presentedPart='piano',presentedSource='',presentedBar=0,listenWithScore=false,playbackFrame=0,editViewBeforeListening=null;
let pianoObserver=null,scoreObserver=null;
let playbackSignature=null,playbackSheets=null,playbackGroup=null;
let forestPhase=null,forest=null,forestLoad=null,audible=false,forestAvatar='girl',clearForestInput=()=>{};
let pendingSaves=0,writeDraft=()=>Promise.reject(new Error('저장소를 사용할 수 없어요.'));
try{writeDraft=createDraftSaver(localStorage);const saved=readDraft(localStorage);if(saved){song=saved;heroSelected=true;savedOnce=true;}}catch{warning=true;}
activePart=firstPart(song);
let welcomeChristmas=true;
let forestMap='christmas',forestSound=true;
const classroomUI=createClassroomUI({changed:action=>{if(action==='back'){screen='edit';render();}else if(screen==='classroom')render();},getSong:()=>clone(song),play:(target,id)=>{roomPlayAction=document.activeElement?.dataset.room||'';if(playing&&listening==='room-'+id){stop();render();focusListenButton();}else{listening='room-'+id;play(target);}},stop,download:target=>target?download(target):exportDialog(),scoreView:works=>works.some(w=>'room-'+w.id===presentedSource)?presentationScore():'',isPlaying:id=>playing&&listening==='room-'+id});
const ambience=createForestAmbience({chime:true,onPlayback:playing=>{const b=document.querySelector("[data-action=loading-sound]");if(b){b.textContent=playing?"♫ 숲 소리 재생 중":"♫ 눌러서 숲 소리 듣기";b.disabled=playing;if(b.classList.contains("entry-sound"))b.hidden=playing;}}});
function ambienceSync(){ambience.sync({map:forestMap,phase:forestPhase,screen,volume,hidden:document.hidden,enabled:forestSound});}
for(const type of ['pointerdown','keydown'])document.addEventListener(type,e=>{if(e.isTrusted){ambienceSync();ambience.unlock();}},{capture:true});
document.addEventListener('visibilitychange',ambienceSync);
addEventListener('pagehide',()=>ambience.sync({hidden:true}));
addEventListener('pageshow',ambienceSync);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(label,action,cls='',attrs='')=>`<button type="button" class="${cls}" data-action="${action}" ${attrs}>${label}</button>`;
const bars=()=>partBars(song,activePart),partName=()=>instrumentById(activePart).name;
const current=()=>bars()[bar],pitchName=m=>PITCHES.find(p=>p.midi===m)?.name||'';
function toast(s){const el=document.querySelector('#toast');el.textContent=s;el.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('show'),Math.min(6500,Math.max(3200,String(s).length*70)));}
function saveNotice(){const status=app.querySelector('.save-status');if(!status)return;status.innerHTML=saveFailed?btn('자동 저장 안 됨 · 파일 저장','export','save-warn',`aria-label="${esc(saveFailed)} 작품 파일 저장" title="${esc(saveFailed)}"`):pendingSaves?'<span>저장 중…</span>':savedOnce?'<span>기기에 저장됨</span>':'';const button=status.querySelector('button');if(button)button.onclick=()=>action('export');}
async function save(){pendingSaves++;saveNotice();try{await writeDraft(song);saveFailed=false;savedOnce=true;}catch(error){saveFailed=error.code==='DRAFT_CONFLICT'?error.message:'자동 저장 실패 · 작품 파일로 보관해 주세요';toast(saveFailed);}finally{pendingSaves--;saveNotice();}}
addEventListener('beforeunload',e=>{if(pendingSaves||saveFailed){e.preventDefault();e.returnValue='';}});
function focusListenButton(){if(listening.startsWith('room-')){app.querySelector(`[data-room="${roomPlayAction}"]`)?.focus({preventScroll:true});return;}const action=listening.startsWith('preview-')||listening.startsWith('present-')?listening:'listen-'+listening;app.querySelector(`[data-action="${action}"]`)?.focus({preventScroll:true});}
const ensembleLoading='합주 소리 준비 중…';
function clearEnsembleLoading(){const status=document.querySelector('#toast');if(status.textContent===ensembleLoading)status.classList.remove('show');}
function stop(){closeDeviceListen?.();clearEnsembleLoading();if(editViewBeforeListening!==null){view=editViewBeforeListening;editViewBeforeListening=null;}listenWithScore=false;cancelAnimationFrame(playbackFrame);playbackFrame=0;playRequest++;player.stop();forest?.silence();playing=false;audible=false;performanceSong=null;performanceOnly=false;}
// Every successful edit records one undo step; rejected or cancelled edits never reach commit().
function change(fn){stop();commit(history,{song,part:activePart});song=editableSong(song);fn();save();render();}
function apply(result,after,onInput){if(result.error){toast(result.error);return false;}stop();commit(history,{song,part:activePart});song=editableSong(result.song);after?.();onInput?.();save();render(!!onInput);return true;}
function preview(m,duration){if(m===null)return;const instrument=activePart;player.preview(m,instrument,duration).then(cue=>{if(cue)forest?.note(instrument,m,cue.start,cue.duration);}).catch(()=>toast('소리 버튼을 다시 눌러 주세요.'));}
function allowed(m){return allowedPitches(song,bar).some(p=>p.midi===m);}
function add(m){
 const quick=selected<0&&!playing&&screen==='edit'&&activePart!=='shaker';
 const cue=()=>preview(m);
 if(!apply(addNote(song,bar,m,ticks,activePart),()=>selected=-1,quick?cue:null))render();
 else if(!quick)cue();
}
function setPitch(m){if(apply(setNotePitch(song,bar,selected,m,activePart))){preview(m);}else render();}
// Picking a note shows its length on the one palette, so the palette always tells what the next key will add.
function pick(i){selected=i;const n=current()[i];if(n)ticks=n.ticks;}
function keyInput(m,keyboard){lastKey=m;const note=current()[selected];if(note?.pitch===m){stop();render();preview(m);}else if(note)setPitch(m);else add(m);if(keyboard)app.querySelector(`.key[data-key="${m}"]`)?.focus({preventScroll:true});}
const pitchAt=(step,b)=>song.free?PITCHES[step].midi:PITCHES.filter(n=>isChordTone(n.midi,chordAt(song,b))).reduce((best,n)=>Math.abs(n.step-step)<Math.abs(best.step-step)?n:best).midi;
const noteY=m=>194-PITCHES.find(p=>p.midi===m).step*8;

const beatLabel=i=>i%2?`${Math.floor(i/2)+1}박 뒤 반 박`:`${i/2+1}박`;
function rhythmSystem(start,count,score){
 return `<div class="rhythm-system" role="group" aria-label="${start+1}부터 ${start+count}마디 셰이커 악보">${Array.from({length:count},(_,j)=>{const b=start+j,notes=partBars(score,'shaker')[b];return `<div class="rhythm-measure bar-bg" data-bar="${b}"><strong>${b+1}마디</strong><div class="rhythm-marks">${Array.from({length:8},(_,i)=>`<span class="note ${notes[i]?.pitch===60?'rhythm-hit':''}" data-bar="${b}" data-note="${i}" data-instrument="shaker" aria-label="${beatLabel(i)} ${notes[i]?.pitch===60?'흔들기':'쉼'}"><small>${i%2?'＋':i/2+1}</small><b>${notes[i]?.pitch===60?'●':'–'}</b></span>`).join('')}</div></div>`;}).join('')}</div>`;
}
function rhythmPad(){return `<section class="rhythm-editor" aria-label="${bar+1}마디 셰이커 박자 입력"><div class="rhythm-heading"><strong>${bar+1}마디 · 셰이커</strong><span>한 칸은 반 박이에요</span></div><div class="rhythm-pads">${Array.from({length:8},(_,i)=>btn(`<span>${i%2?'＋':i/2+1}</span><b>${current()[i]?.pitch===60?'흔들기':'쉼'}</b>`,'shake-'+i,'rhythm-pad',`aria-pressed="${current()[i]?.pitch===60}" aria-label="${beatLabel(i)} ${current()[i]?.pitch===60?'흔들기 지우기':'흔들기 넣기'}"`)).join('')}</div><p>박자를 찍으면 셰이커 친구가 나와요. 다시 누르면 쉬어요.</p></section>`;}

function system(start,count=4,editable=true,score=song,instrument=activePart){if(instrument==='shaker')return rhythmSystem(start,count,score);const focus=count===1,measure=focus?400:260,slot=(measure-28)/8,w=64+count*measure;let s=`<svg viewBox="${focus?`0 62 ${w+16} 208`:(editable?`0 62 ${w+16} 188`:`0 0 ${w+16} 250`)}" class="sheet${focus?' focus-sheet':''}" data-editable="${editable}" data-start="${start}" data-count="${count}" data-measure="${measure}" role="group" aria-label="${focus?`${start+1}마디 크게 본 악보`:`${start+1}부터 ${start+count}마디 악보`}">`;
 for(let j=0;j<count;j++){const b=start+j,x=64+j*measure,c=chordAt(score,b);s+=`<rect class="bar-bg ${editable&&bar===b&&!focus?'active':''}" data-bar="${b}" ${editable?`tabindex="0" role="button" aria-label="${b+1}마디 ${c} 화음 ${focus?'선택, 음표는 아래 건반으로 넣어요':'선택'}"`:""} x="${x}" y="8" width="${measure}" height="232" rx="10"/>`;
 if(!focus&&!editable)s+=`<text class="bar-label" data-bar-select="${b}" x="${x+12}" y="28">${b+1}마디</text><text class="chord-label" data-bar-select="${b}" x="${x+12}" y="56">${c}</text>`;
 if(focus&&editable)for(let beat=0;beat<4;beat++){const bx=x+20+beat*slot*2;s+=`<line class="beat-guide" x1="${bx}" x2="${bx}" y1="110" y2="210"/><text class="beat-count" x="${bx}" y="256">${beat+1}박</text>`;}
 if(editable)for(const p of PITCHES.filter(p=>isChordTone(p.midi,c)))s+=`<rect class="chord-guide" pointer-events="none" x="${x+4}" y="${noteY(p.midi)-3}" width="${measure-8}" height="6" rx="3"/>`;
 }
 for(let i=0;i<5;i++)s+=`<line x1="16" x2="${w}" y1="${178-i*16}" y2="${178-i*16}" class="staff-line"/>`;
 s+='<text class="music-clef" x="16" y="162" aria-hidden="true">𝄞</text><g role="img" aria-label="4분의 4박자"><text x="48" y="139" font-size="19" aria-hidden="true">4</text><text x="48" y="160" font-size="19" aria-hidden="true">4</text></g>';
 for(let j=1;j<=count;j++)s+=`<line x1="${64+j*measure}" x2="${64+j*measure}" y1="114" y2="178" class="bar-line"/>`;
 if(start+count===8)s+=`<rect x="${w+3}" y="114" width="4" height="64" fill="currentColor"/>`;
 for(let j=0;j<count;j++){const b=start+j,x0=64+j*measure,notes=partBars(score,instrument)[b],pairs=beamPairs(notes,noteY);let at=0;
 if(!editable&&!notes.length)s+=`<g class="implicit-rest" role="img" aria-label="${b+1}마디 음표 없음, 한 마디 쉼">${restGlyph(8,x0+measure/2)}</g>`;notes.forEach((n,i)=>{const x=n.pitch===null&&n.ticks===8?x0+measure/2:x0+20+at*slot,y=n.pitch===null?146:noteY(n.pitch),beam=pairs.get(i),down=beam?.down??y<=146;
 s+=`<g class="note ${editable&&bar===b&&selected===i?'selected':''}" data-bar="${b}" data-note="${i}" data-instrument="${instrument}" ${editable?`tabindex="0" role="button" aria-pressed="${bar===b&&selected===i}" aria-label="${b+1}마디 ${i+1}번째 ${n.pitch===null?'쉼':register(n.pitch)+' '+pitchName(n.pitch)} ${n.ticks/2}박 고치기"`:""}><rect class="note-hit" rx="5" x="${n.pitch===null&&n.ticks===8?x0+7:x-13}" y="68" width="${Math.max(26,n.ticks*slot-2)}" height="176"/>`;
 if(!editable)s+=`<title>${b+1}마디 ${i+1}번째 ${n.pitch===null?'쉼표':register(n.pitch)+' '+pitchName(n.pitch)} ${n.ticks/2}박</title>`;s+='<g class="note-symbol">';if(n.pitch===null)s+=restGlyph(n.ticks,x);
 else{if(y>=194)s+=`<line class="ledger" x1="${x-13}" x2="${x+13}" y1="194" y2="194"/>`;for(let ly=98;ly>=y;ly-=16)s+=`<line class="ledger" x1="${x-13}" x2="${x+13}" y1="${ly}" y2="${ly}"/>`;
 s+=`<ellipse class="note-head ${n.ticks>=4?'hollow':''}" cx="${x}" cy="${y}" rx="${n.ticks===8?11.5:9}" ry="${n.ticks===8?7:6}" transform="rotate(${n.ticks===8?0:-16} ${x} ${y})"/>`;
 if(n.ticks<8){const sx=x+(down?-8:8),sy=beam?(i===beam.first?beam.y1:beam.y2):y+(down?54:-54);s+=`<line class="stem" x1="${sx}" x2="${sx}" y1="${y}" y2="${sy}"/>`;if(beam&&i===beam.last)s+=`<path class="note-beam${editable&&bar===b&&(selected===beam.first||selected===beam.last)?' beam-selected':''}" d="M${sx-slot} ${beam.y1} L${sx} ${beam.y2} v${down?-5:5} L${sx-slot} ${beam.y1+(down?-5:5)} Z"/>`;if(n.ticks===1&&!beam)s+=`<path class="flag" d="M${sx} ${sy} c0 ${down?-12:12} 15 ${down?-13:13} 9 ${down?-29:29} c2 ${down?14:-14} -6 ${down?12:-12} -9 ${down?10:-10} Z"/>`;}
 }if(n.ticks===3)s+=`<circle class="augmentation-dot" cx="${x+19}" cy="${n.pitch===null?138:(194-y)%16===0?y-8:y}" r="3.5"/>`;s+='</g>';s+=`<text class="register-mark" x="${x}" y="218" aria-hidden="true">${n.pitch>=84?'••':n.pitch>=72?'•':''}</text>`;s+=`<text class="note-name" x="${x}" y="233">${n.pitch===null?'쉼':pitchName(n.pitch)}</text></g>`;at+=n.ticks;});
 if(editable&&at<8){const x=x0+20+at*slot;if(focus&&bar===b&&selected<0)s+=`<line class="next-note-guide" x1="${x}" x2="${x}" y1="108" y2="206" aria-label="다음 음을 넣을 자리"/>`;for(const p of PITCHES.filter(p=>isChordTone(p.midi,chordAt(score,b))))s+=`<circle class="guide-dot" pointer-events="none" cx="${x}" cy="${noteY(p.midi)}" r="4"/>`;}
 }return s+'<line class="score-playhead" x1="0" x2="0" y1="102" y2="215" visibility="hidden"/></svg>';}
function noteIcon(t){return `<svg class="duration-icon" viewBox="0 0 38 48" aria-hidden="true"><ellipse cx="13" cy="35" rx="${t===8?10:8}" ry="${t===8?6:5.5}" transform="rotate(${t===8?0:-18} 13 35)" fill="${t>=4?'none':'currentColor'}" stroke="currentColor" stroke-width="2.5"/>${t<8?'<path d="M20 34V5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>':''}${t===1?'<path d="M20 5C20 13 34 13 31 24C30 27 28 29 26 30C30 22 23 20 20 17Z" fill="currentColor"/>':''}${t===3?'<circle cx="30" cy="33" r="3" fill="currentColor"/>':''}</svg>`;}
const isListening=label=>playing&&listening===label&&(label!=='part'||firstPart(performanceSong||song)===activePart);
const listenBtn=(label,text,cls='',attrs='')=>btn(isListening(label)?(label==='all'&&!audible?'합주 소리 준비 중… · 취소':'■ 멈추기'):text,'listen-'+label,cls,attrs);
function header(){return `<header><a href="#" class="brand" data-action="home"><span class="brand-mark"><img src="./assets/changyong-logo-original.jpg" alt="창용쌤 로고" width="44" height="44"></span><span>피아노의 숲<small>만든이: 창용쌤</small></span></a><div class="head-actions"><span class="save-status" role="status" aria-atomic="true"></span>${btn('작품 저장소','library',screen==='library'?'outlined':'quiet',screen==='library'?'aria-current="page"':'')}${btn('학급방 · 작품 제출','classroom','classroom-entry',screen==='classroom'?'aria-current="page"':'')}<details class="header-more"><summary>더 보기</summary><div>${btn('작품·음악 저장','export','quiet')}${btn('발표 모드','presentation','quiet')}${btn('새 곡','new','quiet')}${btn('불러오기','import','quiet')}</div></details>${playing?btn('■ 멈추기','stop','outlined'):''}</div></header>`;}
const artTheme=()=>FOREST_MAPS.find(m=>m.id===songForestMap(song))?.art||songForestMap(song);
function home(){const choice=PROGRESSIONS.find(p=>p.id===song.progression);return `${header()}<main class="home"><section class="intro" style="background-image:url(assets/art/${heroSelected?(songForestMap(song)==='christmas'?'christmas.png':artTheme()+'.webp'):'hero.webp'})"><div class="intro-copy"><span class="eyebrow">${heroSelected?'반주 선택 완료 · 이곳에서 노래를 만들어요':'창용쌤의 음악 시간'}</span><h1 class="realm-title">${heroSelected?esc(choice.name):'피아노의 숲'}<span>${heroSelected?'나만의 여덟 마디를 피워요':'동화 속 작곡 여행'}</span></h1><p class="realm-story">${heroSelected?esc(choice.subtitle)+'<br>그림 아래에서 다른 반주도 골라 볼 수 있어요.':'어떤 노래를 만들고 싶나요?<br>마음에 드는 반주부터 들어 보세요.'}</p><div class="hero-actions">${btn(!isEmptySong(song)?'이어서 작곡하기 →':(heroSelected?'이 반주로 작곡하기 →':'작곡 시작하기 →'),'start','primary')}${btn(forestMapName(songForestMap(song))+'에서 작곡','forest','forest-entry')}</div></div></section><div class="section-label"><h2>내 노래에 어울리는 반주</h2><span>먼저 듣고, 마음에 드는 하나를 골라요.</span></div><div class="mood-grid">${PROGRESSIONS.filter(p=>p.featured&&p.id!=='christmas').map((p,i)=>`<article class="mood ${song.progression===p.id?'chosen':''}"><img class="mood-art" src="assets/art/${p.style==='christmas'?'christmas.png':p.id+'.webp'}" alt="" width="1536" height="1024" loading="lazy" decoding="async"><span class="mood-number">0${i+1} / ${esc(FOREST_MAPS.find(m=>m.progression===p.id)?.name||p.name)}</span><h2>${esc(p.name)}</h2><p>${esc(p.subtitle)}</p><details class="chord-details"><summary>화음 진행 보기</summary><div class="chord-strip">${p.chords.map((c,j)=>`<span><small>${j+1}</small>${c}</span>`).join('')}</div></details><div class="mood-actions">${btn(playing&&listening==='preview-'+p.id?'■ 멈추기':'▶ 반주 듣기','preview-'+p.id,'outlined')}${btn('이 반주 선택','mood-'+p.id,'primary')}</div></article>`).join('')}</div><div class="home-tip"><strong>음악에는 답이 하나만 있는 게 아니에요.</strong><p>화음의 구성음을 길잡이로 삼고, 마음에 드는 가락을 찾아보세요. 기본 진행은 C–F–C–G / C–F–G–C예요.</p></div><footer>다장조·가단조·라단조 반주 · 4/4박자 · 8마디 · 이 브라우저에 자동 저장 · <a href="assets/audio/natural/CREDITS.txt" target="_blank" rel="noopener">피아노 음원 출처</a> · <a href="assets/audio/natural/CREDITS.txt" target="_blank" rel="noopener">플루트·기타 출처</a> · <a href="assets/audio/shaker/CREDITS.txt" target="_blank" rel="noopener">셰이커 음원 출처</a> · <a href="assets/audio/cello-solo/CREDITS.txt" target="_blank" rel="noopener">첼로 음원 출처</a></footer></main>`;}
const compactScore=matchMedia('(max-width:600px)');
const groupStart=()=>(playing?player.position()?.bar??bar:bar)<4?0:4;
function scoreBook(editable=true,starts=[0,4],score=song,instrument=activePart){return `<div class="score-book">${editable?'<p class="score-scroll-hint">'+(compactScore.matches&&!playing?'위에서 마디를 고르면 아래에 크게 보여요.':'네 마디를 함께 봐요.')+'</p>':''}${starts.map(start=>`<section class="system"><div class="staff-scroll" data-scroll="system-${start}"><div class="score-system">${editable?`<div class="measure-select" role="group" aria-label="마디 선택">${Array.from({length:4},(_,j)=>{const b=start+j;return btn(`${b+1}마디 <span>${instrument==='shaker'?'리듬':chordAt(score,b)}</span><small class="measure-progress${instrument==='shaker'?'':' sr-only'}" id="measure-progress-${b}">${instrument==='shaker'?partBars(score,instrument)[b].filter(n=>n.pitch!==null).length+'번':used(partBars(score,instrument)[b])/2+'박 입력'}</small>`,'measure-'+b,'',`aria-pressed="${bar===b}" aria-label="${b+1}마디 선택" aria-describedby="measure-progress-${b}"`);}).join('')}</div>`:''}${system(start,4,editable,score,instrument)}</div></div></section>`).join('')}</div>`;}
// Four bars together is the main editing view; all eight bars is always one button away, one big bar sits under "더 보기".
const quickListen=()=>`<div class="quick-listen" aria-busy="${playing&&!audible}">${playing&&forestPhase&&listenWithScore?btn('친구들 보기','listen-score','outlined'):''}${listenBtn('all','▶ 전체 듣기','primary')}${listenBtn('bar',`▶ ${bar+1}마디 듣기`,'outlined')}${listenBtn('part',`▶ ${partName()}만 듣기`,'outlined solo-listen')}</div>`;
const fullBtn=()=>btn('▤ 전체 8마디 보기','view-full','outlined view-toggle');
function viewBar(){if(view==='group'){const g=groupStart();return `<div class="view-bar"><div class="group-switch" role="group" aria-label="네 마디 묶음 고르기">${[0,4].map(s=>btn(`${s+1}~${s+4}마디`,'group-'+s,'group-btn',`aria-pressed="${g===s}"`)).join('')}</div>${quickListen()}${fullBtn()}</div>`;}
 return `<div class="view-bar">${view==='focus'?`${btn('◀','prev','outlined',`aria-label="이전 마디" ${bar?'':'disabled'}`)}<strong class="focus-name">${bar+1}마디 · ${chordAt(song,bar)}</strong>${btn('▶','next','outlined',`aria-label="다음 마디" ${bar<7?'':'disabled'}`)}`:''}${btn('▦ 4마디 보기','view-group','primary view-toggle')}${quickListen()}${view==='focus'?fullBtn():''}</div>`;}
const freeChoice=()=>`<label class="free-choice ${song.free?'is-free':''}" for="free"><input id="free" type="checkbox" role="switch" aria-describedby="free-help" ${song.free?'checked':''}><span><strong>모든 음 사용</strong><small id="free-help">${song.free?'화음 밖의 흰 건반도 눌러 보세요.':'켜면 흐린 건반도 칠 수 있어요.'}</small></span><b class="free-state" aria-hidden="true">${song.free?'켜짐':'켜기'}</b></label>`;
function keyboardPanel(){if(activePart==='shaker')return rhythmPad();const c=chordAt(song,bar),sel=current()[selected],guide=carolGuide(song,bar,{remaining:8-used(current()),editing:!!sel});return `<section class="keyboard-panel" aria-label="${bar+1}마디 ${sel?'고른 음 수정':'새 음 넣기'}">${sel?'<p class="keyboard-edit-hint">건반을 누르면 <strong>고른 음이나 쉼표가 그 음으로 바뀌어요.</strong> 새 음을 넣으려면 ‘수정 끝’을 눌러요.</p>':''}<div class="piano-nav" hidden><button type="button" data-piano-shift="-1" aria-label="더 낮은 음 보기" aria-controls="piano-scroll">← 낮은 음</button><output class="piano-range" aria-live="off"></output><button type="button" data-piano-shift="1" aria-label="더 높은 음 보기" aria-controls="piano-scroll">높은 음 →</button></div><div id="piano-scroll" class="piano-scroll" data-scroll="piano"><div class="piano" role="group" aria-label="흰 건반 15개, 검은 건반은 모양만 표시해요"><div class="piano-keys">${PITCHES.map(p=>{const tone=isChordTone(p.midi,c),reg=register(p.midi);return `<button type="button" class="key${guide?.pitches.includes(p.midi)?' carol-tone':''}${tone?' tone':''}${sel?.pitch===p.midi?' current':''}${lastKey===p.midi?' struck':''}" data-key="${p.midi}" data-octave="${p.step<7?0:p.step<14?1:2}" ${allowed(p.midi)?'':'disabled'} aria-label="${reg} ${p.name}${guide?.pitches.includes(p.midi)?', 캐롤 추천 음':''}${tone?', 화음 구성음':''}, ${sel?'고른 음 바꾸기':'새 음 넣기'}"><i class="dot" aria-hidden="true"></i><b>${p.name}</b><small>${reg}</small></button>`;}).join('')}${PITCHES.slice(0,-1).map((p,i)=>BLACK_KEY_STEPS.includes(i%7)?`<span class="black-key" style="--slot:${i+1}" aria-hidden="true"></span>`:'').join('')}</div></div></div>${freeChoice()}<small class="piano-hint">초록 점은 어울리는 음${guide?' · 금색 테두리는 캐롤 추천음':''} · 검은 건반은 모양 안내예요.</small>${current().some(n=>n.pitch!==null&&!isChordTone(n.pitch,c))?'<p class="harmony-note">이 마디에는 화음 밖의 음도 있어요. 직접 넣거나 불러온 음은 그대로 보존됩니다.</p>':''}</section>`;}
// One length palette: with a note picked it changes that note, otherwise it sets the next new note.
function palette(){if(activePart==='shaker')return `<div class="palette rhythm-history">${btn('↶ 되돌리기','undo','quiet',history.past.length?'':'disabled')}${btn('↷ 다시 하기','redo','quiet',history.future.length?'':'disabled')}</div>`;const n=current()[selected],room=8-used(current())+(n?n.ticks:0);return `<div class="palette" role="group" aria-label="${n?'고른 음 길이 바꾸기':'새 음 길이'}"><div class="duration-group">${[1,2,3,4,8].map(t=>btn(`${noteIcon(t)}<span>${LENGTHS[t]}</span>`,'ticks-'+t,t>room?'unfit':'',`aria-pressed="${ticks===t}" ${t>room?'disabled title="남은 박보다 길어요"':''} aria-label="${n?'고른 음':'새 음'} ${t===3?'점4분음표 · ':''}${LENGTHS[t]}"`)).join('')}</div>${btn(n?'고른 음을 쉼표로':'＋ 쉼표 넣기','add-rest','outlined',`aria-label="${n?'고른 음을 같은 길이의 쉼표로 바꾸기':LENGTHS[ticks]+' 쉼표 넣기'}" ${(n?n.pitch===null:ticks>8-used(current()))?'disabled':''}`)}<div class="history-buttons">${btn('↶ 되돌리기','undo','quiet',history.past.length?'':'disabled')}${btn('↷ 다시 하기','redo','quiet',history.future.length?'':'disabled')}</div></div><p class="duration-help">${n?'길이를 누르면 고른 음표가 바뀌어요.':used(current())===8?'이 마디는 4박이 모두 찼어요. 음표를 고쳐 보거나 다음 마디로 이어 가세요.':`빈 자리 ${4-used(current())/2}박 · 길이를 고른 뒤 건반을 눌러요.${ticks===3?' 점4분음표는 1박 + 반 박이에요.':''}`}</p>${n?`<div class="note-row"><strong>✎ ${n.pitch===null?'쉼표':`${register(n.pitch)} ${pitchName(n.pitch)}`} 고치는 중</strong>${n.pitch===null?'':btn('▲ 높이기','up','outlined',shiftNote(song,bar,selected,1,activePart).error?'disabled':'')+btn('▼ 낮추기','down','outlined',shiftNote(song,bar,selected,-1,activePart).error?'disabled':'')}${btn('이 음 듣기','audition-note','outlined',n.pitch===null?'disabled':'')}${btn('지우기','delete','quiet')}${btn('✓ 수정 끝','deselect','primary')}</div>`:''}`;}
function partTabs(){const ids=['piano','flute','guitar','cello','shaker',...songParts(song).map(p=>p.instrument)];return `<div class="part-tabs" role="group" aria-label="편집할 악기"><span>내가 작곡할 파트</span><small class="sr-only" id="part-written-help">악기 옆 점은 직접 넣은 소리가 있다는 뜻이에요.</small>${[...new Set(ids)].map(id=>btn(`<span class="part-check" aria-hidden="true">${activePart===id?'✓':''}</span>`+(id==='guitar'?'기타':instrumentById(id).name)+(partBars(song,id).some(b=>b.some(n=>n.pitch!==null))?'<span class="part-written" aria-hidden="true">•</span>':''),'part-'+id,'outlined',`aria-pressed="${activePart===id}" aria-label="${instrumentById(id).name} 파트 편집" aria-describedby="part-written-help"`)).join('')}</div>`;}
function partControls(){return `<section class="compose-tools" aria-label="반주와 악기 선택"><div class="backing-choice"><label for="progression">반주</label><select id="progression">${PROGRESSIONS.filter(p=>p.featured||p.style==='minor'||p.id===song.progression).map(p=>`<option value="${p.id}" ${song.progression===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select><label class="backing-enabled"><input id="accompaniment" type="checkbox" ${(song.accompaniment??true)?'checked':''}>반주 함께</label></div>${partTabs()}<p class="ensemble-hint" role="status">${songParts(song).filter(p=>p.bars.some(b=>b.some(n=>n.pitch!==null))).length>=2?`내가 만든 ${songParts(song).filter(p=>p.bars.some(b=>b.some(n=>n.pitch!==null))).length}개 악기 파트 · 전체 듣기로 함께 연주해요.`:'악기를 고르고 음을 넣으면 친구가 함께 연주해요. 다른 악기에 만든 음은 그대로 남아요.'}</p></section>`;}
function more(){return `<details class="more"${moreOpen?' open':''}><summary>더 보기 · 복사와 빠르기</summary><div class="more-row">${btn(`${bar+1}마디만 비우기`,'clear-measure','quiet',current().length?'':'disabled')}${btn('이 악기 전체 지우기','clear-all','quiet',bars().every(b=>!b.length)?'disabled':'')}${[['group','▦ 4마디 함께 보기']].filter(([v])=>activePart!=='shaker'&&v!==view).map(([v,l])=>btn(l,'view-'+v,'outlined')).join('')}${btn('이 가락을 빈 마디에 이어 쓰기','repeat-empty','outlined',current().length&&bars().some(b=>!b.length)?'':'disabled')}${btn(`${bar+1}마디 복사`,'copy-bar','quiet',current().length?'':'disabled')}${btn(clip?`${clipFrom+1}마디를 ${bar+1}마디에 붙여넣기`:'붙여넣기','paste-bar','quiet',clip?'':'disabled')}${btn('작품·음악 저장','export','outlined')}</div><div class="settings">${qualityChoice()}${listenBtn('backing','♫ 반주만 듣기','outlined')}<label>빠르기 <input id="bpm" type="range" min="60" max="160" step="1" value="${song.bpm}" aria-valuetext="분당 ${song.bpm}박"><output id="tempo-value">${song.bpm}</output></label><label>음량 <input id="volume" type="range" min="0" max="1" step=".05" value="${volume}" aria-valuetext="${Math.round(volume*100)}퍼센트"><output id="volume-value">${Math.round(volume*100)}%</output></label></div></details>`;}
function finishHint(){
 if(complete(song))return '발표할 준비가 되었어요. 함께 들어 보세요.';
 const target=completionTarget(song),missing=target.bar;
 if(target.needsSound)return '연주할 음이나 셰이커 박자를 하나 이상 넣어 주세요.';
 return `한 악기만 8마디를 4박씩 채우면 발표할 수 있어요. ${instrumentById(target.instrument).name} ${missing+1}마디에 ${(8-used(partBars(song,target.instrument)[missing]))/2}박 남았어요. 쉼표도 넣을 수 있어요.`;
}
function continueBar(){const next=nextOpenBar(song,activePart,bar);return used(current())===8&&next>=0?btn(`${next+1}마디 이어 만들기 →`,'continue-bar','outlined continue-bar'):'';}
function rhythmOverview(){return `<nav class="rhythm-overview" aria-label="셰이커 여덟 마디 선택">${bars().map((notes,b)=>{const hits=notes.filter(n=>n.pitch===60).length;return btn(`<strong>${b+1}<small>마디</small></strong><span class="rhythm-mini-notes" aria-hidden="true">${Array.from({length:8},(_,i)=>`<i class="note ${notes[i]?.pitch===60?'rhythm-mini-hit':''}" data-bar="${b}" data-note="${i}" data-instrument="shaker"></i>`).join('')}</span><small>${hits?hits+'번 흔들기':notes.length?'모두 쉼':'빈 마디'}</small>`,'measure-'+b,'rhythm-mini bar-bg',`data-bar="${b}" aria-pressed="${bar===b}" aria-label="${b+1}마디 선택, ${hits}번 흔들기"`);}).join('')}</nav>`;}
function rhythmWorkbench(){const hits=current().filter(n=>n.pitch===60).length;return `<section class="rhythm-workbench" aria-label="셰이커 리듬 만들기"><div class="rhythm-board"><div class="rhythm-board-heading"><h2>셰이커 리듬</h2><span class="rhythm-live-position" aria-live="off"></span></div><p class="rhythm-instruction">1 → 2 → 3 → 4, 원을 따라 박자를 찍어요.</p><div class="rhythm-orbit" role="group" aria-label="${bar+1}마디 박자판. 위에서 시계방향으로 1박, 사이, 2박, 사이, 3박, 사이, 4박, 사이."><svg class="rhythm-orbit-track" viewBox="0 0 336 336" aria-hidden="true"><circle cx="168" cy="168" r="121"/><path d="M226 53l8 8-11 1M283 226l-8 8-1-11M110 283l-8-8 11-1M53 110l8-8 1 11"/></svg><div class="rhythm-orbit-center"><strong>${bar+1}<small>마디</small></strong><span>${hits?hits+'번 흔들기':'누른 박자가 아직 없어요'}</span>${listenBtn('bar','▶ 들어보기','orbit-listen',`aria-label="${bar+1}마디 듣기"`)}</div>${Array.from({length:8},(_,i)=>{const on=current()[i]?.pitch===60,angle=i*Math.PI/4;return btn(`<span>${i%2?'사이':i/2+1+'박'}</span><b aria-hidden="true">${on?'●':'＋'}</b>`,'shake-'+i,`rhythm-pad orbit-step ${i%2?'orbit-between':'orbit-beat'}`,`style="--x:${50+36*Math.sin(angle)}%;--y:${50-36*Math.cos(angle)}%" aria-pressed="${on}" aria-label="${beatLabel(i)} ${on?'흔들기 지우기':'흔들기 넣기'}"`);}).join('')}</div><p class="rhythm-orbit-key"><span>● 흔들기</span><span>＋ 누르면 넣기 · 다시 누르면 빼기</span></p></div><aside class="rhythm-arrangement"><h3>내 여덟 마디</h3><p>고른 마디의 박자만 바뀌어요.</p>${rhythmOverview()}<div class="quick-listen" aria-busy="${playing&&!audible}">${playing&&forestPhase&&listenWithScore?btn('친구들 보기','listen-score','outlined'):''}${listenBtn('all','▶ 친구들과 합주','primary')}${listenBtn('part','▶ 셰이커만 듣기','outlined solo-listen')}</div>${palette()}</aside></section>`;}
function shakerEditor(){return `${header()}${forestPhase?forestLook('band'):''}<main class="workspace shaker-workspace" data-theme="${artTheme()}" data-view="rhythm">${forestPhase?forestBar():`<div class="editor-forest-entry">${btn('☀ 숲으로 들어가기','forest','quiet')}</div>`}${partControls()}${rhythmWorkbench()}<section class="transport">${btn('발표하기','finish','primary',`aria-describedby="finish-help" ${complete(song)?'':'disabled'}`)}${!complete(song)&&hasNotes(song)?btn('남은 마디 채우러 가기','finish-next','outlined'):''}<p id="finish-help" class="finish-help" role="status">${finishHint()}</p></section>${more()}</main>`;}
function editor(){if(activePart==='shaker')return shakerEditor();const g=groupStart(),sheet=view==='focus'?`<section class="focus-card" aria-label="${bar+1}마디 크게 보기"><div class="focus-scroll" data-scroll="focus">${system(bar,1)}</div></section>`:scoreBook(true,view==='full'?[0,4]:[g]),range=view==='group'?listenBtn('group-'+g,`▶ ${g+1}~${g+4}마디 듣기`,'outlined'):'';return `${header()}${forestPhase?forestLook('band'):''}<main class="workspace" data-theme="${artTheme()}" data-view="${view}">${forestPhase?forestBar():`<div class="editor-forest-entry">${btn('☀ 숲으로 들어가기','forest','quiet')}</div>`}${partControls()}${viewBar()}<div class="compose-context" role="status"><strong>${partName()} · ${bar+1}마디</strong><span>${activePart==='shaker'?'아래 칸을 눌러 박자를 찍어요. 다시 누르면 쉬어요.':used(current())===8?"한 마디 완성! 들어 보고 다음 가락을 이어 보세요.":(bars().every(b=>!b.length)?(["flute","guitar","cello"].includes(activePart)?"음을 넣으면 함께 연주할 친구가 나타나요.":"이 악기의 가락을 한 마디부터 만들어 봐요."):"음 길이를 고르고, 흰 건반을 눌러요.")}</span>${continueBar()}</div>${sheet}${view!=='focus'&&!playing&&compactScore.matches?`<section class="mobile-detail" aria-label="${bar+1}마디 확대 편집"><h3>${bar+1}마디 크게 고치기</h3><p>위에서 마디를 고르고, 아래 큰 음표를 눌러요. 앞·뒤 버튼으로 나머지 음도 볼 수 있어요.</p><div class="focus-scroll" data-scroll="detail">${system(bar,1)}</div></section>`:''}${palette()}${activePart==='cello'?'<p class="duration-help">첼로는 악보보다 한 옥타브 낮게 연주해요.</p>':''}${keyboardPanel()}<section class="transport"><div class="play-buttons">${range}</div>${btn('발표하기','finish','primary',`aria-describedby="finish-help" ${complete(song)?'':'disabled'}`)}${!complete(song)&&hasNotes(song)?btn('남은 마디 채우러 가기','finish-next','outlined'):''}<p id="finish-help" class="finish-help" role="status">${finishHint()}</p></section>${more()}</main>`;}
const when=iso=>new Date(iso).toLocaleString('ko-KR',{year:'numeric',month:'long',day:'numeric',hour:'numeric',minute:'2-digit'});
// Kept works are read fresh on every visit; a broken store only shows an error and is left untouched.
function library(){let works=[],error='';try{works=readLibrary(localStorage);}catch(e){error=e.message;}return `${header()}<main class="library"><div class="library-head"><h1>작품 저장소</h1>${btn('작곡으로 →','start','primary')}</div><p class="library-note">이 브라우저에 보관됩니다.</p><section class="library-current" aria-label="지금 작품"><label>지금 작품 제목<input class="song-title" maxlength="80" autocomplete="off" aria-label="지금 작품 제목, 최대 80글자" value="${esc(song.title)}"></label><div>${btn('작품 보관','archive','primary',error?'disabled':'')}${btn('파일 저장','export','outlined')}</div></section>${error?`<p class="library-error" role="alert">${esc(error)}</p>`:works.length?`<ol class="work-list">${works.slice().reverse().map(w=>`<li><div><strong>${esc(w.song.title)}</strong><small>${esc(when(w.savedAt))}</small></div>${btn('열기','open-'+w.id,'outlined',`aria-label="${esc(w.song.title)} 열기"`)}${btn('파일 저장','save-'+w.id,'quiet',`aria-label="${esc(w.song.title)} 파일 저장"`)}</li>`).join('')}</ol>`:'<p class="library-empty">아직 보관한 작품이 없어요.</p>'}</main>`;}
function presentationScore(){
 if(!presentedSong)return '';
 return `<section class="playback-score" aria-label="발표 작품 악보"><div class="playback-score-head"><h2>${esc(presentedSong.title)}</h2><span class="playback-position">${presentedBar+1}마디 · ${chordAt(presentedSong,presentedBar)}</span></div><div class="score-parts" role="group" aria-label="발표 악보 파트">${songParts(presentedSong).map(part=>btn(instrumentById(part.instrument).name+' 악보','score-part-'+part.instrument,'outlined',`aria-pressed="${presentedPart===part.instrument}"`)).join('')}</div><div class="playback-score-systems">${scoreBook(false,[0,4],presentedSong,presentedPart)}</div></section>`;
}
function followPlayback(){
 if(!playing)return;
 const position=player.position();
 if(position&&screen==='edit'&&view==='group'&&activePart!=='shaker'&&playbackGroup!==Math.floor(position.bar/4)*4)render();
 const beat=position?playbackBeat(position.time,performanceSong.bpm):0;
 const signature=position?`${position.bar}:${beat}:`+position.events.map(e=>`${e.instrument}:${e.bar}:${e.index}`).join('|'):'idle';
 // Notes and labels change on musical events; only the playhead needs every frame.
 if(signature!==playbackSignature){
  playbackSignature=signature;
  app.querySelectorAll('.note.sounding,.bar-bg.playing,.key.playing-note,.rhythm-pad.playing-note,.rhythm-pad.current-beat').forEach(e=>e.classList.remove('sounding','playing','playing-note','current-beat'));
  if(position){
   presentedBar=position.bar;const rhythmPosition=app.querySelector('.rhythm-live-position');if(rhythmPosition)rhythmPosition.textContent=`${position.bar+1}마디 · ${Math.floor(beat/2)+1}박${beat%2?' 사이':''}`;
   if(activePart==='shaker'&&position.bar===bar)app.querySelector(`[data-action="shake-${beat}"]`)?.classList.add('current-beat');
   app.querySelectorAll(`.bar-bg[data-bar="${position.bar}"]`).forEach(e=>e.classList.add('playing'));
   const label=app.querySelector('.playback-position');if(label){const text=`${position.bar+1}마디 · ${chordAt(performanceSong,position.bar)}`;if(label.textContent!==text)label.textContent=text;}
   for(const event of position.events){
    const n=app.querySelector(`.note[data-instrument="${event.instrument}"][data-bar="${event.bar}"][data-note="${event.index}"]`);
    n?.classList.add('sounding');
    if(activePart==='shaker'&&event.instrument==='shaker'&&event.bar===bar)app.querySelector(`[data-action="shake-${event.index}"]`)?.classList.add('playing-note');
    if(event.instrument===activePart&&event.pitch!==null)app.querySelector(`.key[data-key="${event.pitch}"]`)?.classList.add('playing-note');
    if(n){const scroller=n.closest('.staff-scroll,.focus-scroll');if(scroller){const r=n.getBoundingClientRect(),box=scroller.getBoundingClientRect();if(r.left<box.left||r.right>box.right)scroller.scrollLeft+=r.left-box.left-24;}}
   }
  }
 }
 playbackSheets??=[...app.querySelectorAll('svg.sheet')].map(svg=>({head:svg.querySelector('.score-playhead'),start:Number(svg.dataset.start),count:Number(svg.dataset.count),measure:Number(svg.dataset.measure)||260}));
 for(const {head,start,count,measure} of playbackSheets){
  if(!head)continue;const inside=position&&position.bar>=start&&position.bar<start+count,visibility=inside?'visible':'hidden';
  if(head.getAttribute('visibility')!==visibility)head.setAttribute('visibility',visibility);
  if(inside){const fraction=(position.time/(240/performanceSong.bpm))%1,x=64+(position.bar-start)*measure+20+fraction*(measure-28);head.setAttribute('transform',`translate(${x} 0)`);}
 }
 playbackFrame=requestAnimationFrame(followPlayback);
}
function presentation(){return `${header()}<main class="library presentation"><div class="library-head"><h1>우리 반 작은 음악회</h1>${btn('작곡으로 돌아가기','start','quiet')}</div><p class="library-note">작품 파일을 여러 개 선택하고, 듣고 싶은 곡을 눌러 주세요. 현재 곡과 작품 저장소는 바뀌지 않아요.</p>${btn(presentationBusy?'파일 읽는 중…':'＋ 여러 작품 불러오기','presentation-import','primary',presentationBusy?'disabled':'')}<p class="library-note">${presentationWorks.length}곡 · 이 목록은 새로고침하면 비워져요. 원본 파일은 그대로 남아요.</p>${presentationErrors.length?`<details class="presentation-errors" open><summary>불러오지 못한 파일 ${presentationErrors.length}개</summary><ul>${presentationErrors.map(e=>`<li>${esc(e)}</li>`).join('')}</ul></details>`:''}${presentedSource.startsWith('present-')?presentationScore():''}<ol class="work-list">${presentationWorks.map((w,i)=>`<li class="${playing&&listening==='present-'+i?'is-playing':''}"><div><strong>${esc(w.song.title)}</strong><small>${esc(w.name)}</small></div>${btn(playing&&listening==='present-'+i?'■ 멈추기':'▶ 재생','present-'+i,'outlined',`aria-label="${esc(w.song.title)} ${playing&&listening==='present-'+i?'멈추기':'재생'}"`)}</li>`).join('')}</ol>${presentationWorks.length?'':'<p class="library-empty">학생들이 제출한 작품 파일(.json)을 골라 주세요.</p>'}</main>`;}
function exportDialog(format='json'){
 const returnAction=document.activeElement?.dataset.action;stop();render();
 const d=document.createElement('dialog'),controller=new AbortController();d.className='dialog';d.setAttribute('aria-labelledby','export-title');
 d.innerHTML='<form method="dialog"><h2 id="export-title">작품·음악 저장</h2><label>내보낼 파일의 이름<input name="title" maxlength="80" required value="'+esc(song.title)+'" placeholder="예: 3반 12번 김하늘 - 햇살 노래"></label><label class="export-format">저장할 파일<select name="format"><option value="json">작품 파일 (JSON)</option><option value="wav">음악 파일 (WAV)</option></select></label><p>현재 작품의 제목과 음표는 바뀌지 않아요. JSON은 피아노의 숲에서 열어요. WAV는 모든 악기와 선택한 반주를 소리로 저장해요. WAV로는 악보를 다시 편집할 수 없어요.</p><p role="status" aria-live="polite" data-export-status></p><div class="dialog-actions"><button type="submit" class="primary">파일 저장</button><button type="button" data-cancel>취소</button></div></form>';
 d.querySelector('[name=format]').value=format;
 d.querySelector('[data-cancel]').onclick=()=>d.close();
 d.onclose=()=>{controller.abort();d.remove();const back=[...app.querySelectorAll('[data-action="'+returnAction+'"]')].find(e=>e.getClientRects().length&&!e.closest('details:not([open])'));(back||app.querySelector('.header-more summary'))?.focus({preventScroll:true});};
 d.querySelector('form').onsubmit=async e=>{
  e.preventDefault();const field=d.querySelector('input'),name=field.value.trim(),submit=d.querySelector('[type=submit]'),format=d.querySelector('select'),status=d.querySelector('[data-export-status]');
  if(submit.disabled)return;
  if(!name){field.setCustomValidity('이름이나 제목을 적어 주세요.');field.reportValidity();return;}
  const exported=clone(song);exported.title=name;
  if(format.value==='json'){download(exported);d.close();return;}
  submit.disabled=true;format.disabled=true;field.disabled=true;status.textContent='합주 음악을 만들고 있어요… 잠시 기다려 주세요.';
  try{const blob=await renderWav(exported,controller.signal);if(!d.open)return;download(exported,blob);d.close();}
  catch(error){if(!controller.signal.aborted){status.textContent=error.message;submit.disabled=false;format.disabled=false;field.disabled=false;}}
 };
 d.querySelector('input').oninput=e=>e.target.setCustomValidity('');document.body.append(d);d.showModal();d.querySelector('input').focus();
}
function finish(){return `${header()}<main class="concert" data-theme="${artTheme()}"><div class="concert-hero"><img class="concert-art" src="assets/art/${songForestMap(song)==='christmas'?'christmas.png':artTheme()+'.webp'}" alt="" width="1536" height="1024"><span class="eyebrow">숲에 울려 퍼지는 내 노래</span><h1>${esc(song.title)}</h1><p>내가 만든 여덟 마디, 함께 들어 볼까요?</p><div class="badge-row">${badges(song).map(b=>`<span>✦ ${esc(b)}</span>`).join('')}</div><div class="concert-buttons">${listenBtn('all','▶ 내 곡 듣기','primary')}${btn('다시 다듬기','start','outlined')}${btn('음악 파일로 저장 (WAV)','export-wav','primary')}${btn('작품 파일 저장','export','outlined')}${btn('악보 인쇄','print','quiet')}${btn('새 곡 만들기','new','outlined')}</div></div><div class="full-score">${partTabs()}<h2 class="part-score-title">${partName()} 악보</h2>${scoreBook(false)}</div></main>`;}
// Forest stage: first-person intro card while the player walks to the piano, then the ordinary editor in front of the seated scene.
const forestLook=(kind='')=>`<div class="forest-look ${kind==='band'?'forest-look-band':''}" tabindex="0" role="region" aria-label="숲 시점 조작. 드래그로 둘러봐요. 피아노에 앉은 뒤에는 마우스 휠로 거리를 조절해요."></div>`;
// The storybook child is chosen here, before sitting; no modal stands between the player and the forest.
const avatarChoice=()=>`<div class="avatar-choice" role="group" aria-label="피아노에 앉을 주인공">${[['girl','여자 주인공'],['boy','남자 주인공']].map(([id,label])=>btn(`<span class="character-portrait ${id}" aria-hidden="true"></span>${label}`,'avatar-'+id,'',`aria-pressed="${forestAvatar===id}"`)).join('')}</div>`;
function mapChoice(){return `<label class="forest-map-choice">풍경 <select id="forest-map" aria-label="풍경 고르기" title="풍경을 바꾸면 음표를 비우고 새 악보로 시작해요. 되돌리기로 복원할 수 있어요.">${FOREST_MAPS.map(m=>`<option value="${m.id}" ${m.id===forestMap?'selected':''}>${m.icon} ${m.name}${m.progression==='a-minor'?' · 가단조':m.progression==='d-minor'?' · 라단조':''}</option>`).join('')}</select><small>바꾸면 새 악보 · 이전 작품은 보관</small></label>`;}
function chooseMap(id){
 const next=forestMapId(id);if(next===forestMap)return;
 const before=song;stop();
 const switchMap=()=>{
  change(()=>{
   welcomeChristmas=false;song.forestMap=next;song.progression=FOREST_MAPS.find(m=>m.id===next).progression;song.accompaniment=true;
   song.parts=song.parts.map(part=>({...part,bars:emptyBars()}));
   bar=0;shownBar=-1;selected=-1;clip=null;clipFrom=-1;heroSelected=true;
   forestPhase=forestReduce(forestPhase,'map');
  });
  document.getElementById('forest-map')?.focus({preventScroll:true});
  toast('새 풍경의 악보예요. 이전 작품은 되돌리거나 작품 저장소에서 열 수 있어요.');
 };
 if(isEmptySong(song)){switchMap();return;}
 withLibraryLock(()=>{
  if(song!==before){const select=document.getElementById('forest-map');if(select)select.value=forestMap;toast('악보가 바뀌었어요. 풍경을 다시 골라 주세요.');return;}
  keepSong(localStorage,song);switchMap();
 }).catch(error=>{const select=document.getElementById('forest-map');if(select)select.value=forestMap;toast(error.message);});
}
function forestIntro(){const wait=forestPhase==='loading',moving=['opening','walk','sit'].includes(forestPhase);return `<main class="forest-intro">${forestLook()}${wait?btn(ambience.playing?'♫ 숲 소리 재생 중':'♫ 눌러서 숲 소리 듣기','loading-sound','loading-sound',ambience.playing?'disabled':''):''}<details class="forest-settings"><summary aria-label="숲 설정">☰ 숲 설정</summary><div class="forest-settings-panel">${mapChoice()}${qualityChoice()}<label class="forest-sound-choice"><input type="checkbox" id="forest-sound" ${forestSound?'checked':''}> 숲 배경음</label>${forestPhase==='arrive'?avatarChoice():''}<div class="forest-actions">${wait||moving?'':btn('피아노로 자동 이동','forest-walk','outlined')}${btn('바로 작곡하기','forest-skip','outlined')}</div></div></details><p class="forest-status ${wait?'':'sr-only'}" role="status">${wait?'숲길을 준비하고 있어요…':forestPhase==='opening'?'숲을 둘러보고 있어요…':moving?'피아노에 앉고 있어요.':'방향키로 피아노 가까이 가면 작곡이 시작돼요. 화면을 드래그해 둘러보세요.'}</p>${forestPhase==='arrive'?`<div class="forest-start-card"><strong>${forestMapName(forestMap)}</strong><span>숲을 둘러보거나, 바로 내 노래를 만들어요.</span>${forestMap==='christmas'&&!ambience.playing?btn('♫ 캐롤 듣기','loading-sound','outlined entry-sound'):''}${btn(!isEmptySong(song)?'♪ 이어서 작곡하기':'♪ 작곡 시작하기','forest-compose','primary')}${!isEmptySong(song)?`<small>${esc(song.title)} · ${forestMapName(songForestMap(song))}</small>${btn('새 크리스마스 곡','new-christmas','outlined')}`:''}</div><div class="forest-movement" role="group" aria-label="숲에서 이동"><span>방향키 · WASD</span>${[['up','↑','앞으로'],['left','←','왼쪽으로'],['down','↓','뒤로'],['right','→','오른쪽으로']].map(([id,icon,label])=>`<button type="button" data-move="${id}" class="move-${id}" aria-label="${label} 걷기">${icon}</button>`).join('')}</div>`:''}</main>`;}
const forestBar=()=>`<div class="forest-bar">${mapChoice()}</div>${playing?`<div class="cinema-bar"><span class="cinema-map-name">${forestMapName(forestMap)}</span><span class="playing-harmony" aria-live="off"></span>${btn('악보 보며 듣기','listen-score','outlined')}${btn('■ 멈추고 악보 고치기','stop','primary')}</div>`:''}`;
function forestSync(keepLayout=false){ambienceSync();const v=forestView({phase:forestPhase,screen,playing,audible});if(listenWithScore)v.cinema=false;document.body.classList.toggle('forest-mode',v.visible);document.body.classList.toggle('forest-cinema',v.cinema);forest?.sync({keepLayout,quality:forestQualityMode,phase:forestPhase,visible:v.visible,cinema:v.cinema,avatar:forestAvatar||'girl',map:forestMap,parts:playing&&performanceOnly?[]:songParts(playing&&listening==='part'?song:performanceSong||song)});}
function forestEvent(ev){if(ev==='map-loading'){toast('새 풍경을 준비하고 있어요…');return;}if(ev==='friends-unavailable'){toast('친구 그림을 불러오지 못했어요. 합주는 그대로 들을 수 있어요.');return;}const next=forestReduce(forestPhase,ev);if(ev==='fail'){forest?.dispose();forest=null;forestLoad=null;document.querySelector('#forest-host').replaceChildren();if(forestPhase)toast('3D 숲을 열지 못해 기본 악보로 작곡해요.');}if(next===forestPhase)return;forestPhase=next;if(next==='compose')welcomeChristmas=false;render();if(next==='compose'&&matchMedia('(max-width:600px)').matches)app.querySelector('.workspace')?.scrollIntoView({block:'start'});const f=next==='compose'?'.key:not(:disabled)':next==='arrive'?'.forest-look':'';if(f)app.querySelector(f)?.focus({preventScroll:true});}
// Entering never touches the song: no new song, no save, no undo step. Without WebGL the plain editor opens instead.
function openForest(){stop();screen='edit';selected=-1;view=matchMedia('(max-width:600px)').matches?'focus':'group';if(!webglAvailable()){forestPhase=null;render();toast('이 기기에서는 3D 숲을 열 수 없어 기본 악보로 작곡해요.');return;}forestPhase=forestReduce(forestPhase,'open');render();ambience.unlock();scrollTo(0,0);if(forest&&!forest.dead){forestEvent('ready');forestSync();return;}forestLoad??=import('./forest.mjs?v=20261208-lag10').then(m=>m.createForest(document.querySelector('#forest-host'),{onEvent:forestEvent,audioTime:()=>player.outputTime(),initialMap:forestMap}));const loading=forestLoad;loading.then(f=>{if(loading!==forestLoad)return f.dispose();forest=f;if(closeDeviceListen)forest.pauseView(true);forestEvent('ready');forestSync();},()=>{if(loading===forestLoad)forestEvent('fail');});}
let warmTimer, warmedSong;
function warmEditorAudio(trusted=false){
 if(screen!=='edit'||(forestPhase&&forestPhase!=='compose')||playing||document.hidden||song===warmedSong)return;
 if(!player.context||player.context.state==='closed'){
  if(!trusted)return;
  try{player.ensureContext();}catch{return;}
 }
 clearTimeout(warmTimer);
 const target=song;
 warmTimer=setTimeout(()=>{
  if(song!==target||screen!=='edit'||(forestPhase&&forestPhase!=='compose')||playing||document.hidden)return;
  warmedSong=target;
  void player.warmSong(target).catch(()=>{if(warmedSong===target)warmedSong=null;});
 },120);
}
document.addEventListener('click',e=>{if(e.isTrusted)warmEditorAudio(true);});
// A key press changes the score and available durations, but never the map,
// keyboard layout, header or sliders. Keep their focus and scroll positions.
function patchNoteEntry(){
 const old=app.querySelector('main.workspace');
 if(!old||view!=='group'||compactScore.matches||!old.querySelector('.piano'))return false;
 const template=document.createElement('template');
 template.innerHTML=editor();
 const next=template.content.querySelector('main.workspace');
 const keys=old.querySelectorAll('.key'), incoming=next.querySelectorAll('.key');
 if(keys.length!==incoming.length)return false;
 for(const name of ['.compose-tools','.view-bar','.compose-context','.score-system','.palette','.duration-help','.transport']){
   const a=old.querySelector(name),b=next.querySelector(name);
   if(!a||!b)return false;
   if(!a.isEqualNode(b))a.replaceWith(b);
 }
 keys.forEach((k,i)=>{
   const n=incoming[i];
   if(k.className!==n.className)k.className=n.className;
   if(k.getAttribute('aria-label')!==n.getAttribute('aria-label'))k.setAttribute('aria-label',n.getAttribute('aria-label'));
 });
 const panel=old.querySelector('.keyboard-panel'),newPanel=next.querySelector('.keyboard-panel');
 const warning=panel.querySelector('.harmony-note'),msg=newPanel.querySelector('.harmony-note');
 if(!warning&&msg)panel.append(msg);
 if(warning&&!msg)warning.remove();
 const hint=panel.querySelector('.piano-hint'),text=newPanel.querySelector('.piano-hint').textContent;
 if(hint.textContent!==text)hint.textContent=text;
 for(const b of next.querySelectorAll('.more [data-action]')){
   const button=old.querySelector('.more [data-action="'+b.dataset.action+'"]');
   if(button&&button.disabled!==b.disabled)button.disabled=b.disabled;
 }
 return true;
}
function render(noteEntry=false){playbackSignature=null;playbackSheets=null;playbackGroup=groupStart();const details=app.querySelector('details.more');if(details)moreOpen=details.open;if(noteEntry===true&&patchNoteEntry()){
 lastKey=null;bind(true);saveNotice();forestSync(true);warmEditorAudio();return;
}pianoObserver?.disconnect();pianoObserver=null;scoreObserver?.disconnect();scoreObserver=null;clearForestInput();forestMap=welcomeChristmas?'christmas':songForestMap(song);const offsets=Object.fromEntries(Array.from(app.querySelectorAll('[data-scroll]'),e=>[e.dataset.scroll,e.scrollLeft]));app.innerHTML=screen==='home'?home():screen==='finish'?finish():screen==='library'?library():screen==='presentation'?presentation():screen==='classroom'?header()+classroomUI.view():forestPhase&&forestPhase!=='compose'?forestIntro():editor();lastKey=null;app.querySelectorAll('[data-scroll]').forEach(e=>e.scrollLeft=offsets[e.dataset.scroll]||0);const active=app.querySelector('.workspace .bar-bg.active');if(active&&bar!==shownBar){shownBar=bar;const box=active.closest('.staff-scroll'),r=active.getBoundingClientRect(),o=box.getBoundingClientRect();if(r.left<o.left||r.right>o.right)box.scrollLeft+=r.left-o.left-8;}bind();saveNotice();forestSync();warmEditorAudio();}
async function play(target=song,start=0,end=8,only=false){
 if(!only&&!(target.accompaniment??true)&&songParts(target).every(p=>p.bars.slice(start,end).every(b=>b.every(n=>n.pitch===null)))){toast('들을 음표가 아직 없어요. 건반을 눌러 음을 넣거나 반주 함께를 켜 주세요.');return;}
 if(volume===0){toast('음량이 0이에요. 더 보기의 음량을 올린 뒤 다시 들어 주세요.');return;}
 stop();const request=++playRequest;performanceSong=target;performanceOnly=only;playing=true;
 if(screen==='presentation'||screen==='classroom'){presentedSong=clone(target);presentedPart=firstPart(target);presentedSource=listening;presentedBar=start;}
 if(screen==='edit'&&!forestPhase&&activePart!=='shaker'){editViewBeforeListening??=view;view='full';}
 render();
 if(listening==='all'){toast(ensembleLoading);clearTimeout(timer);}
 try{
  const started=await player.play(target,{start,end,accompaniment:only||(target.accompaniment??true),accompanimentOnly:only,
   onBackingNote:(midi,start,duration)=>forest?.beat(midi,start,duration),
   onBeat:c=>{const indicator=app.querySelector('.playing-harmony');if(indicator)indicator.textContent=`${listening==='part'?instrumentById(firstPart(target)).name+'만 · ':''}${c.bar+1}마디 · ${chordAt(target,c.bar)} 화음`;if(!audible){audible=true;clearEnsembleLoading();const all=app.querySelector('[data-action="listen-all"]');if(listening==='all'&&all)all.textContent='■ 멈추기';app.querySelector('.quick-listen')?.setAttribute('aria-busy','false');forestSync();app.querySelector('.cinema-bar [data-action="stop"]')?.focus({preventScroll:true});}},
   onTick:c=>forest?.note(c.instrument,partBars(target,c.instrument)[c.bar][c.index]?.pitch,c.startTime,c.duration),
   onEnd:()=>{stop();render();focusListenButton();}});
  if(request!==playRequest)return;
  if(!started){stop();render();return;}
  followPlayback();
 }catch(error){if(request!==playRequest)return;stop();render();toast(error?.message||'소리를 켜지 못했어요. 다시 눌러 주세요.');}
}

const LISTEN={part:()=>[soloPart(song,activePart)],all:()=>[song],backing:()=>[song,0,8,true],bar:()=>[song,bar,bar+1],'group-0':()=>[song,0,4],'group-4':()=>[song,4,8]};
// Use the media player on touch devices so the final play tap is a fresh user gesture.
function listenOnDevice(){
 if(!(song.accompaniment??true)&&!hasNotes(song)){toast('들을 음표가 아직 없어요.');return;}
 if(volume===0){toast('음량을 올린 뒤 다시 들어 주세요.');return;}
 stop();
 render();
 forest?.pauseView(true);
 const controller=new AbortController(), dialog=document.createElement('dialog');
 dialog.className='dialog device-listen';
 dialog.setAttribute('aria-labelledby','device-listen-title');
 dialog.innerHTML='<h2 id="device-listen-title">전체 듣기</h2><p role="status">합주 소리 준비 중…</p><div class="dialog-actions"><button type="button" class="primary" data-device-play disabled>▶ 재생</button><button type="button" data-device-close>닫기</button></div>';
 const status=dialog.querySelector('[role=status]'), button=dialog.querySelector('[data-device-play]');
 const audio=new Audio();
 dialog.append(audio);
 let url;
 function dismiss(){
  if(controller.signal.aborted)return;
  controller.abort();
  closeDeviceListen=null;
  forest?.pauseView(false);
  audio.pause();
  audio.removeAttribute('src');
  if(url)URL.revokeObjectURL(url);
  dialog.remove();
  focusListenButton();
 }
 closeDeviceListen=dismiss;
 dialog.addEventListener('close',dismiss);
 dialog.querySelector('[data-device-close]').onclick=dismiss;
 audio.onplaying=()=>{button.textContent='Ⅱ 일시 정지';status.textContent='재생 중이에요.';};
 audio.onpause=()=>{button.textContent='▶ 재생';if(!controller.signal.aborted)status.textContent='재생을 눌러 계속 들을 수 있어요.';};
 audio.onended=()=>{button.textContent='▶ 다시 듣기';status.textContent='연주가 끝났어요.';};
 button.onclick=()=>{
  if(!audio.paused){audio.pause();return;}
  void audio.play().catch(()=>{if(!controller.signal.aborted)status.textContent='소리를 켜지 못했어요. 재생을 다시 눌러 주세요.';});
 };
 document.body.append(dialog);
 dialog.showModal();
 void renderWav(song,controller.signal,{source:player,volume}).then(blob=>{
  if(controller.signal.aborted)return;
  url=URL.createObjectURL(blob);
  audio.src=url;
  button.disabled=false;
  status.textContent='준비됐어요. 재생을 눌러 주세요.';
  button.focus();
 }).catch(error=>{if(!controller.signal.aborted)status.textContent=error?.message||'합주 소리를 준비하지 못했어요.';});
}
function listen(label){if(isListening(label)){stop();render();focusListenButton();return;}const args=LISTEN[label]?.();if(!args)return;if(label==='part'&&!hasNotes(args[0])){toast('이 악기에 음이나 박자를 먼저 넣어 주세요.');return;}listening=label;if(label==='all'&&screen==='edit'&&matchMedia('(any-pointer: coarse)').matches){listenOnDevice();return;}play(...args);}
function download(target=song,audio=null){const url=URL.createObjectURL(audio||new Blob([JSON.stringify(target,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=(target.title.replace(/[<>:"/\\|?*\x00-\x1f]/g,'_')||'나의 멜로디')+(audio?'.wav':'.json');a.click();toast('파일 다운로드를 요청했어요. 다운로드 폴더에서 확인해 주세요.');setTimeout(()=>URL.revokeObjectURL(url),60000);}
// Only the explicit New Song action starts an empty score. A song with notes asks once in a modal dialog; it is replaced only after a finished save or "don't save".
function startSong(id,map=forestMap){change(()=>{welcomeChristmas=false;song=makeSong();activePart='piano';song.progression=id;song.forestMap=map;forestPhase='loading';bar=0;shownBar=-1;selected=-1;ticks=2;clip=null;clipFrom=-1;view='group';heroSelected=true;screen='edit';});openForest();}
function askNewSong(id=song.progression,map=forestMap){if(document.querySelector('dialog.ask'))return;if(isEmptySong(song)){startSong(id,map);return;}stop();render();const d=document.createElement('dialog'),back=()=>app.querySelector('[data-action="new"]')?.focus();let busy=false;d.className='dialog ask';d.setAttribute('aria-labelledby','ask-text');d.innerHTML='<p id="ask-text">'+'새 악보로 시작합니다. 지금 작품을 먼저 보관할까요?'+'</p><div class="dialog-actions"><button type="button" class="primary" value="save">저장 후 시작</button><button type="button" class="outlined" value="skip">저장하지 않고 시작</button><button type="button" class="quiet" value="cancel">취소</button></div>';const close=()=>{busy=false;d.close();d.remove();};d.oncancel=e=>{e.preventDefault();if(!busy){close();back();}};d.onclose=()=>{if(busy)d.showModal();};d.onclick=e=>{const v=e.target.closest?.('button')?.value;if(busy||!v)return;if(v==='cancel'){close();back();}else if(v==='skip'){close();startSong(id,map);}else{busy=true;d.querySelectorAll('button').forEach(b=>b.disabled=true);const snap=clone(song);withLibraryLock(()=>keepSong(localStorage,snap)).then(r=>{close();startSong(id,map);toast(r.duplicate?'이미 보관한 작품이에요.':'작품을 보관했어요.');},err=>{close();toast(err.message);back();});}};document.body.append(d);d.showModal();d.querySelector('button').focus();}

function chooseBacking(id){
 if(id===song.progression||!PROGRESSIONS.some(p=>p.id===id))return;
 change(()=>{song.progression=id;heroSelected=true;});
 document.getElementById('progression')?.focus({preventScroll:true});
 toast('반주를 바꿨어요. 만든 음표는 그대로예요.');
}
function choosePart(id){
 if(!instrumentById(id)||id===activePart)return;
 activePart=id;selected=-1;render();
 app.querySelector(`[data-action="part-${id}"]`)?.focus({preventScroll:true});
}
function action(a){if(a.startsWith('shake-')){if(activePart!=='shaker'||screen!=='edit')return;const slot=Number(a.slice(6));if(apply(toggleShaker(song,bar,slot),()=>selected=-1)){if(bars()[bar][slot].pitch!==null)preview(60);app.querySelector(`[data-action="${a}"]`)?.focus({preventScroll:true});}return;}if(a.startsWith('score-part-')){const id=a.slice(11);if(presentedSong&&songParts(presentedSong).some(p=>p.instrument===id)){presentedPart=id;render();}return;}if(a==='listen-score'){listenWithScore=!listenWithScore;if(listenWithScore){editViewBeforeListening??=view;view='full';}render();return;}if(a==='loading-sound'){forestSound=true;ambienceSync();ambience.unlock();return;}if(a==='home'){stop();screen='home';render();}else if(a==='forest')openForest();else if(a.startsWith('avatar-')){const expanded=app.querySelector('.forest-settings')?.open;forestAvatar=a.slice(7)==='boy'?'boy':'girl';render();if(expanded)app.querySelector('.forest-settings').open=true;}else if(a==='forest-walk')forestEvent('walk');else if(a==='forest-skip'||a==='forest-compose')forestEvent('skip');else if(a==='start'){stop();screen='edit';render();}else if(a==='library'){stop();screen='library';render();}else if(a==='stop'){stop();render();focusListenButton();}else if(a==='new')askNewSong();else if(a==='import')document.querySelector('#import').click();else if(a==='export')exportDialog();else if(a==='export-wav')exportDialog('wav');else if(a==='new-christmas')askNewSong('christmas-carol','christmas');else if(a==='classroom'){stop();screen='classroom';render();}else if(a==='presentation'){stop();screen='presentation';render();}else if(a==='presentation-import')document.querySelector('#presentation-import').click();else if(a.startsWith('present-')){const i=Number(a.slice(8)),w=presentationWorks[i];if(!w)return;if(playing&&listening===a){stop();render();}else{listening=a;play(w.song);}}else if(a==='print')window.print();
 else if(a==='archive'){if(isEmptySong(song)){toast('음을 하나 이상 넣은 뒤 보관해 주세요.');return;}const snap=clone(song);withLibraryLock(()=>keepSong(localStorage,snap)).then(r=>toast(r.duplicate?'이미 보관한 작품이에요.':'작품을 보관했어요.'),e=>toast(e.message)).then(render);}
 else if(a.startsWith('open-')){const id=a.slice(5);withLibraryLock(()=>{if(screen!=='library')return;const next=openWork(localStorage,song,id);change(()=>{song=next;activePart=firstPart(song);heroSelected=true;bar=0;shownBar=-1;selected=-1;screen='edit';});toast(`‘${next.title}’ 작품을 열었어요.`);}).catch(e=>{toast(e.message);render();});}
 else if(a.startsWith('save-')){try{const work=readLibrary(localStorage).find(w=>w.id===a.slice(5));if(work)download(work.song);else toast('보관한 작품을 찾지 못했어요.');}catch(e){toast(e.message);}}
 else if(a.startsWith('preview-')){if(playing&&listening===a){stop();render();return;}const d=makeSong();d.progression=a.slice(8);listening=a;play(d,0,8,true);}
 else if(a.startsWith('part-'))choosePart(a.slice(5));
 else if(a.startsWith('mood-'))chooseBacking(a.slice(5));
 else if(a.startsWith('listen-'))listen(a.slice(7));
 else if(a.startsWith('ticks-')){const t=Number(a.slice(6)),n=current()[selected];if(n){if(n.ticks!==t)apply(setNoteTicks(song,bar,selected,t,activePart),()=>ticks=t);}else{ticks=t;render();}}
 else if(a==='up'||a==='down'){if(apply(shiftNote(song,bar,selected,a==='up'?1:-1,activePart)))preview(current()[selected].pitch);}
 else if(a==='continue-bar'){const next=nextOpenBar(song,activePart,bar);if(next>=0){stop();bar=next;selected=-1;render();app.querySelector('.key:not(:disabled),.rhythm-pad')?.focus({preventScroll:true});}}
 else if(a==='prev'||a==='next'){stop();bar=Math.max(0,Math.min(7,bar+(a==='next'?1:-1)));selected=-1;render();}
 else if(a.startsWith('view-')){view=a.slice(5);render();app.querySelector('.view-bar button:not(:disabled)')?.focus({preventScroll:true});}
 else if(a.startsWith('group-')){stop();const s=Number(a.slice(6));if(groupStart()!==s){bar=s;selected=-1;}render();}
 else if(a.startsWith('measure-')){stop();bar=Number(a.slice(8));selected=-1;render();}else if(a==='clear-measure'){if(!current().length)return;if(!confirm(`${partName()} ${bar+1}마디만 비울까요? 다른 마디와 악기는 그대로 남고 되돌리기로 복원할 수 있어요.`))return;if(apply(clearMeasure(song,activePart,bar),()=>selected=-1))toast('이 마디만 비웠어요. 되돌리기로 복원할 수 있어요.');}
 else if(a==='clear-all'){if(bars().every(b=>!b.length))return;if(!confirm(`${partName()} 파트의 음표와 쉼표를 지울까요? 다른 악기는 그대로 남고, 되돌리기로 복원할 수 있어요.`))return;apply(clearPart(song,activePart),()=>selected=-1);toast('이 악기 파트를 비웠어요. 되돌리기로 복원할 수 있어요.');}
 else if(a==='deselect'){selected=-1;render();app.querySelector('.key:not(:disabled),.rhythm-pad')?.focus({preventScroll:true});}
 else if(a==='audition-note'){const n=current()[selected];if(n&&n.pitch!==null){stop();render();preview(n.pitch,n.ticks*30/song.bpm);}}
 else if(a==='add-rest'){if(current()[selected])setPitch(null);else add(null);}
 else if(a==='delete'&&selected>=0)apply(deleteNote(song,bar,selected,activePart),()=>selected=-1);
 else if(a==='undo'||a==='redo'){const entry=(a==='undo'?history.past:history.future).at(-1);if(entry){const next=(a==='undo'?undo:redo)(history,{song,part:entry.part});stop();const changed=historyBar(song,next.song,next.part,bar);song=next.song;activePart=next.part;if(changed!==null)bar=changed;selected=-1;save();render();toast((changed===null?'변경을':`${partName()} ${bar+1}마디 변경을`)+(a==='undo'?' 되돌렸어요.':' 다시 적용했어요.'));}}
 else if(a==='repeat-empty'){const result=repeatIntoEmpty(song,activePart,bar);if(apply(result,()=>{bar=result.bar;selected=-1;}))toast(`${bar+1}마디에 이어 썼어요. 음을 바꾸어 새 가락을 만들어 보세요. 되돌리기도 할 수 있어요.`);}
 else if(a==='copy-bar'&&current().length){clip=clone(current());clipFrom=bar;clipRhythm=activePart==='shaker';render();toast(`${bar+1}마디를 복사했어요. 다른 마디를 고르고 붙여넣기를 눌러요.`);}
 else if(a==='paste-bar'&&clip){if(clipRhythm!==(activePart==='shaker')){toast('셰이커 박자는 셰이커 파트에 붙여 넣어 주세요.');return;}const result=pasteBar(song,bar,clip,activePart);if(result.error){toast(result.error);return;}if(current().length&&!confirm(`${bar+1}마디에 있는 음표를 ${clipFrom+1}마디 복사본으로 바꿀까요?`))return;if(apply(result,()=>selected=-1))toast(`${bar+1}마디에 붙여 넣었어요. ↶ 되돌리기로 취소할 수 있어요.`);}
 else if(a==='finish-next'){const target=completionTarget(song);if(target){stop();activePart=target.instrument;bar=target.bar;selected=-1;view='focus';render();app.querySelector('.focus-card')?.scrollIntoView({block:'start'});app.querySelector('.key:not(:disabled),.rhythm-pad')?.focus({preventScroll:true});}}
 else if(a==='finish'&&complete(song)){stop();screen='finish';render();}}
function bind(reuse=false){if(app.querySelector('.mobile-detail'))app.querySelectorAll('.score-book svg.sheet').forEach(svg=>{const overview=document.createElement('div');overview.inert=true;svg.replaceWith(overview);overview.append(svg);});app.querySelectorAll('details').forEach(d=>d.onkeydown=e=>{if(e.key==='Escape'&&d.open){e.preventDefault();d.open=false;d.querySelector('summary')?.focus();}});if(screen==='classroom'){classroomUI.bind(app);classroomUI.init();}if(!reuse)bindForestInput();app.querySelectorAll('[data-action]').forEach(el=>el.onclick=e=>{e.preventDefault();const a=el.dataset.action;action(a);if(e.detail===0)app.querySelector(`[data-action="${a}"]`)?.focus();});const title=app.querySelector('.song-title');let titleChanged=false;if(title)title.oninput=e=>{if(!titleChanged){commit(history,{song,part:activePart});titleChanged=true;}stop();song=editableSong(song);song.title=e.target.value.trim()||'나의 첫 멜로디';save();};const on=(id,fn)=>{const e=document.getElementById(id);if(e)e.onchange=fn;};on('forest-quality',e=>{forestQualityMode=e.target.value;try{localStorage.setItem('piano-forest-quality',forestQualityMode);}catch{}forestSync();});on('forest-map',e=>chooseMap(e.target.value));on('free',e=>{const enabled=e.target.checked;change(()=>song.free=enabled);document.getElementById('free')?.focus({preventScroll:true});});on('bpm',e=>{const value=Number(e.target.value);if(value!==song.bpm){change(()=>song.bpm=value);document.getElementById('bpm')?.focus({preventScroll:true});}});on('progression',e=>chooseBacking(e.target.value));on('forest-sound',e=>{forestSound=e.target.checked;ambienceSync();});on('volume',e=>{volume=Number(e.target.value);player.setVolume(volume);ambienceSync();});on('accompaniment',e=>{const enabled=e.target.checked;change(()=>song.accompaniment=enabled);document.getElementById('accompaniment')?.focus({preventScroll:true});});
 const tempo=app.querySelector('#bpm'),loudness=app.querySelector('#volume');if(tempo)tempo.oninput=()=>{app.querySelector('#tempo-value').textContent=tempo.value;tempo.setAttribute('aria-valuetext','분당 '+tempo.value+'박');};if(loudness)loudness.oninput=()=>{app.querySelector('#volume-value').textContent=Math.round(loudness.value*100)+'%';loudness.setAttribute('aria-valuetext',Math.round(loudness.value*100)+'퍼센트');};
 if(screen!=='edit')return;
 bindScoreNavigation();
 // Piano keys: one primary pointer gesture adds at most one note; swipes, scrolls and cancels add nothing.
 const piano=app.querySelector('.piano');if(piano&&!reuse){let press=null;const release=()=>{press?.key.classList.remove('pressing');press=null;};
 piano.onpointerdown=e=>{const key=e.target.closest('.key');if(e.target.closest('.black-key'))return;if(!e.isPrimary||e.button>0||!key)return;if(key.disabled){toast('이 음도 쓰려면 건반 아래의 모든 음 사용을 켜 주세요.');return;}if(press)return;press={id:e.pointerId,x:e.clientX,y:e.clientY,key};key.classList.add('pressing');};
 piano.onpointermove=e=>{if(press?.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>12)release();};
 piano.onpointerup=e=>{if(press?.id!==e.pointerId)return;const key=press.key,hit=document.elementFromPoint(e.clientX,e.clientY),over=hit?.closest('.black-key')?null:hit?.closest('.key');release();if(over===key)keyInput(Number(key.dataset.key),false);};
 piano.onpointercancel=piano.onpointerleave=e=>{if(press?.id===e.pointerId)release();};
 bindPianoNavigation(piano,release);piano.oncontextmenu=e=>e.preventDefault();
 piano.onclick=e=>{if(e.target.closest('.black-key')){toast('지금은 하얀 건반으로 작곡해요.');return;}const key=e.target.closest('.key');if(key&&!key.disabled&&e.detail===0)keyInput(Number(key.dataset.key),true);};}
 app.querySelectorAll('svg.sheet[data-editable="true"]').forEach(svg=>{let down=null;const start=Number(svg.dataset.start),measure=Number(svg.dataset.measure)||260,right=64+Number(svg.dataset.count)*measure,point=e=>{const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(svg.getScreenCTM().inverse());},stepAt=p=>Math.max(0,Math.min(14,Math.round((194-p.y)/8))),dragPitch=(e,d)=>pitchAt(stepAt({y:noteY(d.pitch)+point(e).y-d.sy}),d.b);
 // Without bar chips, tapping a bar's number, chord or the space above/below the staff picks that bar.
 svg.onclick=e=>{if(e.target.closest('[data-note]'))return;const p=point(e);if(p.x<64||p.x>=right||(p.y>=65&&p.y<=215))return;stop();bar=start+Math.floor((p.x-64)/measure);selected=-1;render();};
 svg.onkeydown=e=>{if(e.key==='Escape'&&down){e.preventDefault();svg.onpointercancel({pointerId:down.id});return;}const note=e.target.closest('.note[data-note]');if(note&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const notes=[...app.querySelectorAll('.workspace svg[data-editable="true"] .note[data-note]')].filter(n=>!n.closest('[inert]')),index=notes.indexOf(note);notes[e.key==='Home'?0:e.key==='End'?notes.length-1:Math.max(0,Math.min(notes.length-1,index+(e.key==='ArrowLeft'?-1:1)))]?.focus();return;}if(note&&['ArrowUp','ArrowDown','Delete','Backspace','Escape'].includes(e.key)){e.preventDefault();if(e.key.startsWith('Arrow')&&partBars(song,activePart)[Number(note.dataset.bar)][Number(note.dataset.note)]?.pitch===null)return;stop();bar=Number(note.dataset.bar);pick(Number(note.dataset.note));const index=selected;if(e.key==='Escape'){selected=-1;render();app.querySelector('.key:not(:disabled)')?.focus({preventScroll:true});return;}action(e.key==='ArrowUp'?'up':e.key==='ArrowDown'?'down':'delete');const next=[...app.querySelectorAll(`.note[data-bar="${bar}"][data-note="${Math.min(index,current().length-1)}"]`)].find(n=>!n.closest('[inert]'));(next||app.querySelector('.key:not(:disabled)'))?.focus({preventScroll:true});return;}if(e.key!=='Enter'&&e.key!==' ')return;const target=e.target.closest('[data-bar]');if(!target)return;e.preventDefault();stop();bar=Number(target.dataset.bar);if(target.hasAttribute('data-note'))pick(Number(target.dataset.note));else selected=-1;render();app.querySelector(selected>=0?'.note-row button:not(:disabled)':'.key:not(:disabled)')?.focus();};
 // Anchor pitch changes to the grabbed note, including its label and enlarged hit area.
 svg.onpointerdown=e=>{if(!e.isPrimary||e.button>0)return;down=null;const p=point(e);if(p.x<64||p.x>=right||p.y<65||p.y>(e.target.closest('[data-note]')?246:215))return;down={id:e.pointerId,x:e.clientX,y:e.clientY,n:e.target.closest('[data-note]'),b:start+Math.floor((p.x-64)/measure)};if(down.n){down.sy=p.y;down.pitch=partBars(song,activePart)[down.b][Number(down.n.dataset.note)].pitch;down.n.focus({preventScroll:true});svg.setPointerCapture(e.pointerId);}};
 svg.onpointerup=e=>{if(!down||down.id!==e.pointerId)return;const d=down;down=null;bar=d.b;const pitch=d.n&&d.pitch!==null?dragPitch(e,d):null;if(d.n){pick(Number(d.n.dataset.note));const n=current()[selected];if(Math.abs(e.clientY-d.y)>8&&n.pitch!==null&&n.pitch!==pitch)setPitch(pitch);else{stop();render();preview(n.pitch);}}else if(Math.abs(e.clientY-d.y)<10&&Math.abs(e.clientX-d.x)<10){selected=-1;stop();render();}};
 svg.onpointermove=e=>{if(!down?.n||down.id!==e.pointerId)return;const head=down.n.querySelector('.note-head');if(head){const proposed=Math.abs(e.clientY-down.y)>8?dragPitch(e,down):down.pitch;svg.querySelectorAll('.note-beam').forEach(e=>e.style.visibility='hidden');head.style.opacity='.55';down.n.querySelector('.note-symbol').style.transform=`translateY(${noteY(proposed)-Number(head.getAttribute('cy'))}px)`;down.n.querySelector('.note-name').textContent=pitchName(proposed);down.n.querySelector('.register-mark').textContent=proposed>=84?'••':proposed>=72?'•':'';}};
 svg.onpointerleave=()=>{if(down&&!down.n)down=null;};
 svg.onlostpointercapture=svg.onpointercancel=e=>{if(down&&down.id!==e.pointerId)return;const d=down;down=null;svg.querySelectorAll('.note-beam').forEach(e=>e.style.visibility='');if(d?.n){d.n.querySelector('.note-symbol').style.transform='';const originalPitch=partBars(song,activePart)[d.b][Number(d.n.dataset.note)].pitch;d.n.querySelector('.note-name').textContent=originalPitch===null?'쉼':pitchName(originalPitch);d.n.querySelector('.register-mark').textContent=originalPitch>=84?'••':originalPitch>=72?'•':'';const head=d.n.querySelector('.note-head');if(head)head.style.opacity='';}};});}
// Notes use dragging to change pitch, so offer a separate way to reveal clipped beats.
function bindScoreNavigation(){
 const scroll=app.querySelector('.focus-scroll');if(!scroll)return;
 const nav=document.createElement('div');nav.className='score-nav';nav.setAttribute('role','group');nav.setAttribute('aria-label','확대 악보 이동');
 scroll.id='edit-score-scroll';nav.innerHTML='<button type="button" aria-controls="edit-score-scroll" aria-label="악보 앞부분 보기">← 앞부분</button><output aria-live="off"></output><button type="button" aria-controls="edit-score-scroll" aria-label="악보 뒷부분 보기">뒷부분 →</button>';scroll.before(nav);
 const [prev,next]=nav.querySelectorAll('button'),range=nav.querySelector('output');
 const update=()=>{const overflow=scroll.scrollWidth-scroll.clientWidth;nav.hidden=overflow<2;if(nav.hidden)return;prev.disabled=scroll.scrollLeft<2;next.disabled=scroll.scrollLeft>=overflow-2;const bounds=scroll.getBoundingClientRect(),beats=[...scroll.querySelectorAll('.beat-count')].filter(e=>{const r=e.getBoundingClientRect();return r.left>=bounds.left&&r.right<=bounds.right;});range.textContent=beats.length?beats[0].textContent+(beats.length>1?' ~ '+beats.at(-1).textContent:''):'';};
 prev.onclick=()=>scroll.scrollBy({left:-scroll.clientWidth*.75,behavior:'instant'});next.onclick=()=>scroll.scrollBy({left:scroll.clientWidth*.75,behavior:'instant'});scroll.onscroll=update;
 scoreObserver=new ResizeObserver(update);scoreObserver.observe(scroll);update();
}
// Inputs belong to this rendered forest view; replacing it always releases held keys and pointers.
function bindPianoNavigation(piano,release){
 const scroll=piano.parentElement,nav=app.querySelector('.piano-nav'),range=nav.querySelector('output'),buttons=[...nav.querySelectorAll('button')],keys=[...piano.querySelectorAll('.key')];let navFrame=0;
 const update=()=>{
  const overflow=scroll.scrollWidth-scroll.clientWidth;nav.hidden=overflow<2;
  if(nav.hidden)return;
  const bounds=scroll.getBoundingClientRect(),visible=keys.filter(key=>{const r=key.getBoundingClientRect();return r.left>=bounds.left-1&&r.right<=bounds.right+1;});
  if(visible.length){const name=key=>`${register(Number(key.dataset.key))} ${pitchName(Number(key.dataset.key))}`;range.textContent=`${name(visible[0])} ~ ${name(visible.at(-1))}`;}
  buttons[0].disabled=scroll.scrollLeft<2;buttons[1].disabled=scroll.scrollLeft>=overflow-2;
 };
 const schedule=()=>{if(!navFrame)navFrame=requestAnimationFrame(()=>{navFrame=0;update();});};
 scroll.onscroll=()=>{release();schedule();};
 for(const button of buttons)button.onclick=()=>scroll.scrollBy({left:Number(button.dataset.pianoShift)*Math.max(48,scroll.clientWidth-96),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 const observer=new ResizeObserver(schedule);pianoObserver={disconnect(){observer.disconnect();cancelAnimationFrame(navFrame);navFrame=0;}};observer.observe(scroll);update();
}
function bindForestInput(){
 const surface=app.querySelector('.forest-look');if(!surface)return;
 const controller=new AbortController(),signal=controller.signal,held=new Map(),touches=new Map();let drag=null;
 const vectors={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]},keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right'};
 const send=()=>{let x=0,z=0;for(const direction of new Set([...held.values(),...touches.values()])){x+=vectors[direction][0];z+=vectors[direction][1];}forest?.move(Math.max(-1,Math.min(1,x)),Math.max(-1,Math.min(1,z)));};
 const reset=()=>{held.clear();touches.clear();drag=null;app.querySelectorAll('[data-move]').forEach(b=>b.classList.remove('held'));forest?.resetControls();};
 const editable=e=>e.target.closest?.('input,textarea,select,[contenteditable="true"],dialog');
 document.addEventListener('keydown',e=>{const k=keys[e.code];if(forestPhase!=='arrive'||!k||editable(e)||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();held.set(e.code,k);send();},{signal});
 document.addEventListener('keyup',e=>{if(keys[e.code]){held.delete(e.code);send();}},{signal});
 addEventListener('blur',reset,{signal});document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();},{signal});
 app.querySelectorAll('[data-move]').forEach(button=>{
  button.onpointerdown=e=>{if(e.button>0)return;e.preventDefault();button.setPointerCapture(e.pointerId);touches.set(e.pointerId,button.dataset.move);button.classList.add('held');send();};
  const release=e=>{touches.delete(e.pointerId);if(![...touches.values()].includes(button.dataset.move))button.classList.remove('held');send();};
  button.onpointerup=button.onpointercancel=button.onlostpointercapture=release;
  button.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();held.set(button.dataset.move+e.key,button.dataset.move);button.classList.add('held');send();}};
  button.onkeyup=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();held.delete(button.dataset.move+e.key);button.classList.remove('held');send();}};
  button.onblur=()=>{held.delete(button.dataset.move+' ');held.delete(button.dataset.move+'Enter');button.classList.remove('held');send();};
 });
 surface.onpointerdown=e=>{if(drag||e.button>0)return;surface.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};};
 surface.onpointermove=e=>{if(drag?.id!==e.pointerId)return;forest?.look(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;};
 surface.onpointerup=surface.onpointercancel=surface.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null;};
 surface.addEventListener('wheel',e=>{e.preventDefault();forest?.zoom(e.deltaY);},{passive:false,signal});
 surface.onkeydown=e=>{if(e.key==='+'||e.key==='='||e.key==='-'){e.preventDefault();forest?.zoom(e.key==='-'?80:-80);}};
 clearForestInput=()=>{reset();controller.abort();clearForestInput=()=>{};};
}
document.querySelector('#import').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>100000)throw Error();const next=validateSong(JSON.parse(await f.text()));if(!isEmptySong(song)&&!confirm('현재 곡 대신 이 작품을 불러올까요?'))return;change(()=>{song=next;activePart=firstPart(song);heroSelected=true;bar=0;shownBar=-1;selected=-1;screen='edit';});toast('작품을 불러왔어요.');}catch{toast('올바른 작품 파일을 선택해 주세요.');}finally{e.target.value='';}};
document.querySelector('#presentation-import').onchange=async e=>{const input=e.target,files=Array.from(input.files);input.value='';if(!files.length||presentationBusy)return;presentationBusy=true;render();try{const result=await readPresentations(files,presentationWorks);presentationWorks=result.works;presentationErrors=result.errors;}finally{presentationBusy=false;render();}};
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();render();}});
document.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]'))return;if(e.key==='Escape'&&playing){stop();render();focusListenButton();return;}if(e.key==='Escape'&&screen==='edit'&&forestPhase&&forestPhase!=='compose'){forestEvent('skip');return;}if(screen!=='edit'||!(e.ctrlKey||e.metaKey)||e.altKey||e.target.closest?.('input,select,textarea'))return;const k=e.key.toLowerCase();if(k==='z'||k==='y'){e.preventDefault();const key=e.target.dataset.key;action(k==='y'||e.shiftKey?'redo':'undo');if(key)app.querySelector(`.key[data-key="${key}"]`)?.focus({preventScroll:true});}});
compactScore.addEventListener('change',()=>{if(screen==='edit')render();});
player.onInterrupt=()=>{if(!playing)return;stop();render();toast('소리가 멈춰서 악보로 돌아왔어요. 다시 듣기를 눌러 주세요.');};
player.onLoading=loading=>{if(playing&&!audible&&listening==='all')return;if(loading){toast('악기 소리를 준비하고 있어요… 잠깐만 기다려 주세요.');clearTimeout(timer);}else if(document.querySelector('#toast').textContent.startsWith('악기 소리를 준비'))document.querySelector('#toast').classList.remove('show');};player.setVolume(volume);ambienceSync();
// Welcome scenery is separate from the saved composition; entering the editor restores its own map.
if(webglAvailable())openForest();else render();
if(warning)toast('저장된 작품을 읽지 못했어요. 작품 파일을 불러와 주세요.');

