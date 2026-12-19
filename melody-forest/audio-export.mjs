import {Player} from './audio.mjs?v=20261208-tablet5';
import {timing,validateSong} from './core.mjs?v=20261120-opt48';

// Keep file export synchronous. A tablet can yield between identical PCM
// blocks while its preview dialog is open, without changing the output bytes.
export function encodeWav(buffer){
  const blocks=pcmBlocks(buffer);
  let part;
  do{part=blocks.next();}while(!part.done);
  return part.value;
}
function* pcmBlocks(buffer,verify=false){
  const channels=buffer.numberOfChannels, frames=buffer.length, bytes=frames*channels*2;
  const result=new ArrayBuffer(44+bytes),view=new DataView(result);
  const text=(offset,value)=>{for(let i=0;i<value.length;i++)view.setUint8(offset+i,value.charCodeAt(i));};
  text(0,'RIFF');view.setUint32(4,36+bytes,true);text(8,'WAVE');text(12,'fmt ');
  view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,channels,true);
  view.setUint32(24,buffer.sampleRate,true);view.setUint32(28,buffer.sampleRate*channels*2,true);
  view.setUint16(32,channels*2,true);view.setUint16(34,16,true);text(36,'data');view.setUint32(40,bytes,true);
  const data=Array.from({length:channels},(_,i)=>buffer.getChannelData(i));
  let audible=false;
  for(let i=0;i<frames;i++){
    if(i&&i%65536===0)yield;
    for(let c=0;c<channels;c++){
      const sample=data[c][i];
      if(!Number.isFinite(sample))throw new Error('음악 파일을 만들지 못했어요. 다시 시도해 주세요.');
      const value=Math.max(-1,Math.min(1,sample));
      const pcm=Math.round(value*(value<0?32768:32767));
      if(pcm!==0)audible=true;
      view.setInt16(44+(i*channels+c)*2,pcm,true);
    }
  }
  if(verify&&!audible)throw new Error('준비된 합주 소리가 비어 있어요.');
  return result;
}

export async function encodePreview(buffer,duration,signal){
  if(!buffer||buffer.numberOfChannels<1||!buffer.sampleRate||buffer.length<Math.floor(duration*buffer.sampleRate))
    throw new Error('합주 소리가 끝까지 준비되지 않았어요.');
  const blocks=pcmBlocks(buffer,true);
  let last=performance.now();
  for(;;){
    if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
    const part=blocks.next();
    if(part.done)return part.value;
    if(performance.now()-last>=6){
      await new Promise(resolve=>setTimeout(resolve,0));
      last=performance.now();
    }
  }
}

export async function renderWav(song,signal,{source,volume}={}){
  const score=validateSong(song),duration=timing(score).duration;
  const Audio=globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext;
  if(!Audio)throw new Error('이 브라우저는 음악 저장을 지원하지 않아요. 최신 Chrome이나 Edge에서 시도해 주세요.');
  if(signal?.aborted)throw new DOMException('Audio preparation cancelled','AbortError');
  const player=new Player();
  if(source){
    // Live and offline contexts can play the same decoded AudioBuffers.
    player.piano=source.piano;
    player.instruments=source.instruments;
    player.sampleLoads=source.sampleLoads;
  }
  if(volume!==undefined)player.setVolume(volume);
  // Render the same mix independently of speaker volume, with room for the final release.
  player.context=new Audio(2,Math.ceil((duration+3)*44100),44100);
  const cancel=()=>player.stop();
  signal?.addEventListener('abort',cancel,{once:true});
  try{
    const ready=await player.play(score);
    if(signal?.aborted)throw new DOMException('Audio preparation cancelled','AbortError');
    if(!ready)throw new Error('음악 저장이 중단되었어요. 다시 시도해 주세요.');
    const buffer=await player.context.startRendering();
    if(signal?.aborted)throw new DOMException('Audio preparation cancelled','AbortError');
    const bytes=source?await encodePreview(buffer,duration,signal):encodeWav(buffer);
    return new Blob([bytes],{type:'audio/wav'});
  }finally{signal?.removeEventListener('abort',cancel);player.stop();}
}
