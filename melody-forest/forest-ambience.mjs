// Forest sound never shares the composition player's context or scheduled notes.
export function createForestAmbience({AudioClass=globalThis.Audio,chime=false,onPlayback=()=>{}}={}) {
  const make=(file,loop,gain)=>{
    if(typeof AudioClass!=='function')return null;
    const audio=new AudioClass(new URL(`./assets/audio/forest/${file}`,import.meta.url).href);
    audio.loop=loop;audio.preload='none';audio.volume=0;audio.muted=true;
    return {audio,gain,pending:null,playing:false,blocked:false};
  };
  const forestMusic=make('forest-entry.mp3',true,.27),bell=chime?make('forest-chime.mp3',false,.14):null;
  const carol=make('christmas-carol.m4a',true,.62);
  let bgm=forestMusic;
  const tracks=[forestMusic,carol,bell].filter(Boolean);
  let state={phase:null,screen:'edit',volume:.45,hidden:false,enabled:true},unlocked=false,dead=false,chimed=false;
  const exploring=()=>!dead&&unlocked&&state.enabled&&!state.hidden&&state.screen==='edit'&&['loading','opening','arrive','walk'].includes(state.phase)&&state.volume>0;
  function halt(track){
    if(!track.pending&&!track.playing&&track.audio.muted)return;
    track.pending=null;track.playing=false;if(track===bgm)onPlayback(false);track.audio.muted=true;track.audio.volume=0;track.audio.pause();
    try{track.audio.currentTime=0;}catch{/* Metadata may not be available yet. */}
  }
  function start(track){
    track.audio.muted=false;track.audio.volume=state.volume*track.gain;
    if(track.pending||track.playing||track.blocked)return;
    const attempt={};track.pending=attempt;
    if(track===bell)chimed=true;
    const failed=()=>{
      if(track.pending!==attempt)return;
      track.pending=null;track.playing=false;track.blocked=true;if(track===bgm)onPlayback(false);
      track.audio.muted=true;track.audio.volume=0;track.audio.pause();
      if(track===bell)chimed=false;
    };
    let play;
    try{play=track.audio.play();}catch{failed();return;}
    Promise.resolve(play).then(()=>{
      // A late play() must never resurrect audio over the notebook or a hidden tab.
      if(track.pending!==attempt)return;
      if(!exploring()){halt(track);return;}
      if(track.pending===attempt){track.pending=null;track.playing=true;if(track===bgm)onPlayback(true);}
    },failed);
  }
  function reconcile(){
    if(!exploring()){tracks.forEach(halt);return;}
    if(bgm)start(bgm);
    if(bgm!==carol&&bell&&!chimed&&state.phase!=='loading')start(bell);
    else if(bell&&!bell.blocked)bell.audio.volume=state.volume*bell.gain;
  }
  return {
    get playing(){return !!bgm?.playing;},
    sync(next={}){
      if(dead)return;
      if(next.map!==undefined&&next.map!==state.map){tracks.forEach(halt);bgm=next.map==='christmas'?carol:forestMusic;chimed=false;}
      state={...state,...next};state.volume=Number.isFinite(state.volume)?Math.max(0,Math.min(1,state.volume)):0;
      reconcile();
    },
    // Try at loading; retry from a trusted gesture when browser autoplay is blocked.
    unlock(){if(dead)return;unlocked=true;tracks.forEach(t=>t.blocked=false);reconcile();},
    dispose(){
      if(dead)return;dead=true;tracks.forEach(t=>{halt(t);t.audio.removeAttribute?.('src');t.audio.load?.();});
    }
  };
}
