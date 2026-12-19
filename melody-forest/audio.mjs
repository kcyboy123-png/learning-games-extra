import {NATURAL_SAMPLES} from './natural-samples.mjs?v=20261120-opt48';
import {timing, chordAt, PITCHES} from './core.mjs?v=20261120-opt48';
import {ensembleAccompaniment as accompanimentPattern} from './accompaniment.mjs?v=20261120-opt48';
import {instrumentById, instrumentRoot} from './instruments.mjs?v=20261120-opt48';

export const DEFAULT_VOLUME = .85;
const MASTER_GAIN = 1.75;
const SAMPLE_TIMEOUT_MS = 60000;

const PIANO_ROOTS = Array.from({length: 16}, (_, index) => 39 + index * 3);
const SAMPLE_INSTRUMENTS = new Set(['piano', 'bass', 'pluck']);
// iPadOS can report a desktop Mac user agent even though it uses the mobile audio stack.
const appleMobile = /iPad|iPhone|iPod/.test(globalThis.navigator?.userAgent||'')
  || (/Macintosh/.test(globalThis.navigator?.userAgent||'')&&(globalThis.navigator?.maxTouchPoints||0)>1);

async function decodeSample(context, path) {
  const preferred=appleMobile?'m4a':'flac', alternate=appleMobile?'flac':'m4a';
  for(const extension of [preferred,alternate]){
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),extension===preferred?20000:SAMPLE_TIMEOUT_MS);
    let decodeTimer;
    try {
      const response=await fetch(new URL(path+'.'+extension,import.meta.url),{signal:controller.signal});
      if(!response.ok)throw new Error('Audio sample HTTP '+response.status);
      const bytes=await response.arrayBuffer();
      clearTimeout(timer);
      const buffer=await Promise.race([
        context.decodeAudioData(bytes),
        new Promise((_,reject)=>{decodeTimer=setTimeout(()=>reject(new Error('Audio sample decode timeout')),10000);})
      ]);
      // Some decoders can report success with silent or corrupted samples.
      let sound=false;
      for(let c=0;c<buffer.numberOfChannels;c++){
        const values=buffer.getChannelData(c);
        for(let i=0;i<values.length;i++){
          if(!Number.isFinite(values[i]))throw new Error('Invalid audio sample');
          if(values[i]!==0)sound=true;
        }
      }
      if(!sound)throw new Error('Empty audio sample');
      return buffer;
    } catch (error) {
      if(extension===alternate)throw error;
    } finally {
      clearTimeout(timer);
      clearTimeout(decodeTimer);
    }
  }
}

const SHORT_PIANO_SECONDS = 2.6;
const sampleRoot = pitch => PIANO_ROOTS.reduce((best, root) => Math.abs(root - pitch) < Math.abs(best - pitch) ? root : best);

const pianoTail = (pitch,instrument) => instrument==='pluck' ? .35 : pitch<60 ? 1.15 : .85;
const pianoTake = ({pitch,instrument,duration}) => {
  const root=sampleRoot(pitch);
  const consumed=NATURAL_SAMPLES.piano[root].offset+(Math.max(.04,duration)+pianoTail(pitch,instrument)+.02)*2**((pitch-root)/12);
  return {root,short:consumed<=SHORT_PIANO_SECONDS-.01};
};

// Align visuals with the output device, not the audio graph's ahead-of-speaker clock.
export function audibleTime(context,now=performance.now()){
  if(!context)return 0;
  const stamp=context.getOutputTimestamp?.();
  if(stamp?.performanceTime>0&&Number.isFinite(stamp.contextTime))return Math.max(0,Math.min(context.currentTime,stamp.contextTime+(now-stamp.performanceTime)/1000));
  return Math.max(0,context.currentTime-(context.outputLatency||0)-(context.baseLatency||0));
}

export class Player {
  constructor() {
    this.context = null;
    this.master = null;
    this.pendingSampleGroups = 0;
    this.volume = DEFAULT_VOLUME;
    this.generation = 0;
    this.voices = new Set();
    this.timers = new Set();
    this.noise = new Map();
    this.piano = new Map();
    this.instruments = new Map();
    this.sampleLoads = new Map();
    this.loading = false;
    this.scheduled = false;
    this.timeline = null;
    this.onLoading = () => {};
    this.onInterrupt = () => {};
  }

  // A take whose clock stops (suspended/interrupted) is cancelled so listeners never wait on silent audio.
  stateChanged() {
    if (!this.scheduled || this.context.state === 'running') return;
    this.stop();
    this.onInterrupt();
  }

  connectGraph() {
      this.master = this.context.createGain();
      this.master.gain.value = this.volume * MASTER_GAIN;
      // Keep the recorded stereo attack dry; a quiet room return adds body without washing out notes.
      this.room = this.context.createConvolver();
      this.roomGain = this.context.createGain();
      this.roomGain.gain.value = .06;
      this.roomMuted=false;
      this.roomImpulse = this.context.createBuffer(2, Math.ceil(this.context.sampleRate * 1.4), this.context.sampleRate);
      for (let channel = 0; channel < 2; channel++) {
        const data = this.roomImpulse.getChannelData(channel);
        let seed = 733 + channel * 419, smooth = 0;
        for (let i = 0; i < data.length; i++) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          smooth = smooth * .65 + (seed / 4294967296 * 2 - 1) * .35;
          data[i] = i < this.context.sampleRate * .018 ? 0 : smooth * Math.exp(-6 * i / data.length);
        }
      }
      this.room.buffer = this.roomImpulse;
      this.room.connect(this.roomGain);
      this.roomGain.connect(this.master);
      this.limiter = this.context.createDynamicsCompressor();
      this.limiter.threshold.value = -4;
      this.limiter.knee.value = 3;
      this.limiter.ratio.value = 12;
      this.limiter.attack.value = .003;
      this.limiter.release.value = .2;
      this.master.connect(this.limiter);
      this.limiter.connect(this.context.destination);
  }

  ensureContext() {
    if (!this.context || this.context.state==='closed') {
      if(this.context)this.context.onstatechange=null;
      const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Audio) throw new Error('이 브라우저에서는 소리 재생을 지원하지 않아요.');
      this.context = new Audio();
      this.master = null;
      this.context.onstatechange = () => this.stateChanged();
    }
  }

  async ready(generation) {
    if(this.context?.startRendering){if(!this.master)this.connectGraph();return generation===this.generation;}
    try{if(globalThis.navigator?.audioSession)navigator.audioSession.type='playback';}catch{/* Optional browser feature. */}
    this.ensureContext();
    if(!this.master)this.connectGraph();
    if (this.context.state !== 'running') {
      let timeout;
      try{await Promise.race([this.context.resume(),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error('소리 재생이 대기 중이에요. 다른 소리 앱을 닫고 듣기를 다시 눌러 주세요.')),5000);})]);}
      finally{clearTimeout(timeout);}
    }
    if(generation!==this.generation)return false;
    if(!this.context.startRendering&&this.context.state!=='running')throw new Error('소리가 일시 중단되었어요. 다른 소리 앱을 닫고 듣기를 다시 눌러 주세요.');
    return generation === this.generation;
  }

  outputTime(){return audibleTime(this.context);}
  position(){
    if(!this.scheduled||!this.timeline)return null;
    const {origin,track,start,end,bpm,eventsByBar}=this.timeline,time=this.outputTime()-origin;
    if(time<0||time>=track.duration)return null;
    const bar=Math.min(end-1,start+Math.floor(time/(240/bpm)));
    return {bar,time,events:eventsByBar[bar].filter(e=>e.time<=time&&time<e.time+e.duration)};
  }

  setVolume(value) {
    if (!Number.isFinite(value)) return;
    this.volume = Math.max(0, Math.min(1, value));
    if (this.master) this.master.gain.setTargetAtTime(this.volume * MASTER_GAIN, this.context.currentTime, .02);
  }

  showSampleLoading(needed, generation) {
    if (!needed) return () => {};
    if (++this.pendingSampleGroups === 1) {
      this.loading = true;
      this.onLoading(true);
    }
    return () => {
      if (generation !== this.generation) return;
      if (--this.pendingSampleGroups === 0) {
        this.loading = false;
        this.onLoading(false);
      }
    };
  }

  async loadPiano(notes, generation, background=false) {
    const takes=new Map();
    for(const note of notes){
      const take=pianoTake(note), key=take.short?'short:'+take.root:take.root;
      if(this.piano.has(take.root)||this.piano.has(key))continue;
      takes.set(key,take);
    }
    for(const key of takes.keys())if(typeof key==='number')takes.delete('short:'+key);
    const done = this.showSampleLoading(!background && takes.size>0, generation);
    try {
      await Promise.all(Array.from(takes,([key,{root,short}])=>{
        const shared=this.sampleLoads.get(root)||this.sampleLoads.get(key);
        if(shared)return shared;
        const loading = (async () => {
          const suffix=short?'brief':'play';
          const buffer = await decodeSample(this.context,`./assets/audio/natural/${NATURAL_SAMPLES.piano[root].file}-${suffix}`);
          this.piano.set(key, {buffer, scale: NATURAL_SAMPLES.piano[root].gain, offset: NATURAL_SAMPLES.piano[root].offset});
        })().finally(() => this.sampleLoads.delete(key));
        this.sampleLoads.set(key, loading);
        return loading;
      }));
    } catch (cause) {
      if (background) throw cause;
      if (generation !== this.generation) return false;
      throw new Error('피아노 소리를 불러오지 못했어요. 잠시 후 재생 버튼을 다시 눌러 주세요.', {cause});
    } finally {
      done();
    }
    return generation === this.generation;
  }

  stop() {
    this.generation++;
    this.pendingSampleGroups = 0;
    this.scheduled = false;
    this.timeline = null;
    if (this.loading) {
      this.loading = false;
      this.onLoading(false);
    }
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
    for (const voice of this.voices) {
      const now=this.context.currentTime;
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setTargetAtTime(0,now,.005);
      voice.osc.stop(now+.025);
    }
    this.voices.clear();
    // Keep the convolver's impulse installed for the lifetime of this context.
    // Silence the return while stopped instead of rebuilding it on each key.
    if(this.roomGain&&!this.roomMuted&&!this.context.startRendering){
      const level=this.roomGain.gain,now=this.context.currentTime;
      level.cancelScheduledValues(now);
      level.setTargetAtTime(0,now,.005);
      this.roomMuted=true;
    }
  }

  async loadInstrument(id, pitches, generation, durations, background=false) {
    const instrument = instrumentById(id);
    if (!instrument) throw new Error('악기를 다시 골라 주세요.');
    if (!instrument.samples || !pitches.length) return generation === this.generation;
    const takes=new Map();
    pitches.forEach((pitch,i)=>{
      const root=instrumentRoot(instrument,pitch);
      const add=short=>takes.set(id+':'+root+(short?':short':''),short?instrument.recordings[root].short:instrument.recordings[root]);
      if(instrument.shortNotes&&!durations){add(false);add(true);}
      else add(instrument.shortNotes&&durations[i]<=.34);
    });
    const done=this.showSampleLoading(!background && [...takes.keys()].some(key=>!this.instruments.has(key)),generation);
    try {
      await Promise.all(Array.from(takes, ([key,take]) => {
        if (this.instruments.has(key)) return;
        if (!this.sampleLoads.has(key)) {
          const loading = (async () => {
            const buffer=await decodeSample(this.context,`./assets/audio/${instrument.folder}/${take.file}`);
            this.instruments.set(key, {buffer, scale:take.gain, offset:take.offset});
          })().finally(() => this.sampleLoads.delete(key));
          this.sampleLoads.set(key, loading);
        }
        return this.sampleLoads.get(key);
      }));
    } catch (cause) {
      if (background) throw cause;
      if (generation !== this.generation) return false;
      throw new Error(`${instrument.name} 소리를 준비하지 못했어요. 잠시 후 다시 골라 주세요.`, {cause});
    } finally {
      done();
    }
    return generation === this.generation;
  }

  async prepareInstrument(id) {
    this.stop();
    const generation = this.generation;
    if (!await this.ready(generation)) return false;
    return this.loadInstrument(id, PITCHES.map(pitch => pitch.midi), generation);
  }

  at(time, generation, callback) {
    if(this.context?.startRendering)return;
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      if (generation !== this.generation) return;
      // Follow the audio clock if the browser temporarily suspends audio.
      if (this.outputTime() < time) this.at(time, generation, callback);
      else callback();
    }, Math.max(4, (time - this.outputTime()) * 1000));
    this.timers.add(timer);
  }

  tone(pitch, time, duration, instrument, level, availableOnly=false) {
    if (pitch === null) return;
    if (!Number.isInteger(pitch) || pitch < 36 || pitch > 84 || !Number.isFinite(duration) || duration <= 0) {
      throw new Error('재생할 음표가 올바르지 않아요.');
    }
    if (SAMPLE_INSTRUMENTS.has(instrument)) {
      const {root,short}=pianoTake({pitch,instrument,duration});
      const sample=this.piano.get(root)||(short?this.piano.get('short:'+root):null);
      if(!sample&&availableOnly)return this.basicTone(pitch,time,duration,instrument,level);
      if (!sample) throw new Error('피아노 소리가 아직 준비되지 않았어요.');
      const source = this.context.createBufferSource(), gain = this.context.createGain();
      source.buffer = sample.buffer;
      source.playbackRate.value = 2 ** ((pitch - root) / 12);
      const held = Math.max(.04, duration);
      const release = pianoTail(pitch,instrument);
      const length = held + release;
      const volume = level * sample.scale;
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(volume, time + .004);
      gain.gain.setValueAtTime(volume, time + held);
      gain.gain.exponentialRampToValueAtTime(Math.max(.00001, volume * .001), time + length);
      gain.gain.linearRampToValueAtTime(0, time + length + .015);
      source.connect(gain);
      gain.connect(this.master);
      gain.connect(this.room);
      this.trackVoice(source, gain);
      source.start(time,sample.offset??0);
      source.stop(time + length + .02);
      return;
    }
    const definition = instrumentById(instrument);
    if (definition?.samples) {
      const root = instrumentRoot(definition, pitch), sample = this.instruments.get(instrument + ':' + root + (definition.shortNotes&&duration<=.34?':short':''));
      if(!sample&&availableOnly)return this.basicTone(pitch,time,duration,instrument,level);
      if (!sample) throw new Error(`${definition.name} 소리가 아직 준비되지 않았어요.`);
      const source = this.context.createBufferSource(), gain = this.context.createGain();
      source.buffer = sample.buffer;
      source.playbackRate.value = 2 ** ((pitch + (definition.transpose??0) - root) / 12);
      const breath=instrument==='flute'?Math.min(.085,Math.max(.025,duration*.08)):0;
      const held=definition.percussion?Math.max(.04,sample.buffer.duration-(sample.offset??0)-.02):Math.max(.04,duration-breath), end=held+(instrument==='flute'?Math.min(.12,breath+.035):definition.release);
      const volume = level * sample.scale * definition.gain;
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(volume, time + Math.min(definition.attack, held / 3));
      gain.gain.setValueAtTime(volume, time + held);
      gain.gain.exponentialRampToValueAtTime(.00001, time + end);
      gain.gain.linearRampToValueAtTime(0, time + end + .015);
      source.connect(gain);
      gain.connect(this.master);
      gain.connect(this.room);
      this.trackVoice(source, gain);
      source.start(time, sample.offset??0);
      source.stop(time + end + .02);
      return;
    }
    const pad=instrument==='pad',bell=instrument==='bell';
    // Each struck partial decays independently; upper overtones disappear first.
    const partials=pad?[[.9988,.35,1],[1.0012,.35,1],[2,.1,.8],[3,.035,.6]]
      :bell?[[1,.72,1],[2,.16,.72],[2.76,.10,.5],[5.4,.025,.23]]
      :[[1,.85,1],[4,.19,.24],[10,.025,.09]];
    const length=pad?Math.max(.04,duration):Math.max(.12,duration)+(bell?.5:.16);
    for(const [ratio,weight,decay] of partials){
      const osc=this.context.createOscillator(),gain=this.context.createGain();
      osc.type='sine';osc.frequency.value=440*2**((pitch-69)/12)*ratio;
      const end=length*decay,attack=Math.min(pad?.18:.004,end*.2);
      gain.gain.setValueAtTime(0,time);gain.gain.linearRampToValueAtTime(level*weight,time+attack);
      gain.gain.exponentialRampToValueAtTime(Math.max(.00001,level*weight*(pad?.5:.001)),time+end*.9);
      gain.gain.linearRampToValueAtTime(0,time+end);
      osc.connect(gain);gain.connect(this.master);if(bell)gain.connect(this.room);
      this.trackVoice(osc,gain);osc.start(time);osc.stop(time+end+.005);
    }
  }

  // Explicit rescue playback only. Keep each missing note's pitch, register,
  // duration and place in the arrangement, without waiting on more downloads.
  basicTone(pitch,time,duration,instrument,level){
    if(instrument==='shaker')return this.drum('hat',time,.12,level*.65);
    const osc=this.context.createOscillator(),gain=this.context.createGain();
    const held=Math.max(.04,duration),end=time+held+.14;
    osc.type=instrument==='flute'?'sine':'triangle';
    const transpose=instrumentById(instrument)?.transpose??0;
    osc.frequency.value=440*2**((pitch+transpose-69)/12);
    gain.gain.setValueAtTime(0,time);
    gain.gain.linearRampToValueAtTime(level*.53,time+.012);
    gain.gain.exponentialRampToValueAtTime(Math.max(.0001,level*.28),time+held);
    gain.gain.exponentialRampToValueAtTime(.00001,end);
    osc.connect(gain);gain.connect(this.master);
    this.trackVoice(osc,gain);osc.start(time);osc.stop(end+.005);
  }

  trackVoice(osc, gain) {
    if(this.roomMuted){
      this.roomMuted=false;
      this.roomGain.gain.setTargetAtTime(.06,this.context.currentTime+.02,.035);
    }
    const voice = {osc, gain};
    this.voices.add(voice);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
      this.voices.delete(voice);
    };
  }

  drum(instrument, time, duration, level) {
    let source;
    if (instrument === 'kick') {
      source = this.context.createOscillator();
      source.type = 'sine';
      source.frequency.setValueAtTime(125, time);
      source.frequency.exponentialRampToValueAtTime(44, time + duration * .8);
    } else {
      if (!this.noise.has(instrument)) {
        const buffer = this.context.createBuffer(1, Math.ceil(this.context.sampleRate * .15), this.context.sampleRate);
        const data = buffer.getChannelData(0);
        let previous = 0;
        for (let i = 0; i < data.length; i++) {
          const next = Math.random() * 2 - 1;
          data[i] = instrument === 'hat' ? (next - previous) * .5 : next * .7 + previous * .3;
          previous = next;
        }
        this.noise.set(instrument, buffer);
      }
      source = this.context.createBufferSource();
      source.buffer = this.noise.get(instrument);
    }
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(level, time + .003);
    gain.gain.exponentialRampToValueAtTime(.0001, time + duration * .9);
    gain.gain.linearRampToValueAtTime(0, time + duration);
    source.connect(gain);
    gain.connect(this.master);
    this.trackVoice(source, gain);
    source.start(time);
    source.stop(time + duration);
  }

  backingEvents(song,start,end,accompaniment) {
    const events=[];
    if(accompaniment)for(let bar=start;bar<end;bar++){
      for(const event of accompanimentPattern(song.progression,chordAt(song,bar),bar))events.push({...event,bar});
    }
    return events;
  }

  loadPlaybackSamples(notes,backing,beatSeconds,generation,background=false) {
    const piano=[], instruments=new Map();
    const events=[...backing.map(event=>({...event,duration:event.duration*beatSeconds})),...notes];
    for(const event of events){
      if(event.pitch==null)continue;
      if(SAMPLE_INSTRUMENTS.has(event.instrument))piano.push(event);
      else if(instrumentById(event.instrument)){
        if(!instruments.has(event.instrument))instruments.set(event.instrument,[]);
        instruments.get(event.instrument).push(event);
      }
    }
    return Promise.all([this.loadPiano(piano,generation,background),
      ...Array.from(instruments,([id,takes])=>this.loadInstrument(id,takes.map(e=>e.pitch),generation,takes.map(e=>e.duration),background))]);
  }

  async warmSong(song) {
    const notes=timing(song,0,8).events;
    const backing=this.backingEvents(song,0,8,song.accompaniment ?? true);
    if(!notes.length&&!backing.length)return;
    // Decoding works while suspended. Only an explicit play or preview resumes audio.
    if(!this.context||this.context.state==='closed')return;
    await this.loadPlaybackSamples(notes,backing,60/song.bpm,this.generation,true);
  }

  async play(song, {start = 0, end = 8, accompaniment = song.accompaniment ?? true, accompanimentOnly = false, availableOnly = false, onTick = null, onBeat = null, onBackingNote = null, onEnd = () => {}} = {}) {
    this.stop();
    const generation = this.generation;
    song = structuredClone(song);
    const track = timing(song, start, end);
    if (!await this.ready(generation)) return false;
    const backing = this.backingEvents(song,start,end,accompaniment);
    const notes = accompanimentOnly ? [] : track.events;
    const eventsByBar=Array.from({length:end},()=>[]);
    for(const event of notes)eventsByBar[event.bar].push(event);
    const beatSeconds = 60 / song.bpm;
    const loaded=availableOnly?[]:await this.loadPlaybackSamples(notes,backing,beatSeconds,generation);
    if(generation!==this.generation||!loaded.every(Boolean))return false;
    if(!this.context.startRendering&&this.context.state!=='running'&&!await this.ready(generation))return false;
    const origin = this.context.currentTime + (this.context.startRendering ? 0 : .06);
    this.timeline={origin,track,start,end,bpm:song.bpm,eventsByBar};
    try {
      for (const event of accompanimentOnly ? [] : track.events) {
        this.tone(event.pitch, origin + event.time, event.duration, event.instrument, .18,availableOnly);
        if(onTick)this.at(origin + event.time, generation, () => {if(this.outputTime()<origin+event.time+event.duration)onTick({bar: event.bar, index: event.index, time: event.time, instrument: event.instrument, startTime: origin + event.time, duration: event.duration});});
      }
      const authored=new Set((accompanimentOnly?[]:track.events).filter(e=>e.pitch!==null).map(e=>`${e.bar}:${e.instrument}`));
      if(onBeat)for (let bar = start; bar < end; bar++) {
        for (let beat = 0; beat < 4; beat++) {
          const time = ((bar - start) * 4 + beat) * beatSeconds;
          this.at(origin + time, generation, () => onBeat({bar, beat, time}));
        }
      }
      for (const event of backing) {
        const time = origin + ((event.bar - start) * 4 + event.beat) * beatSeconds;
        if (event.pitch === undefined) this.drum(event.instrument, time, event.duration * beatSeconds, event.level * 1.2 * (authored.has(`${event.bar}:${event.instrument}`)?.6:1));
        else {
          this.tone(event.pitch, time, event.duration * beatSeconds, event.instrument, event.level * 1.2 * (authored.has(`${event.bar}:${event.instrument}`)?.6:1),availableOnly);
          if (onBackingNote && SAMPLE_INSTRUMENTS.has(event.instrument)) this.at(time, generation, () => onBackingNote(event.pitch, time, event.duration * beatSeconds));
        }
      }
      this.at(origin + track.duration + 1.65, generation, () => {
        this.stop();
        onEnd();
      });
      this.scheduled = true;
      if (!this.context.startRendering && this.context.state !== 'running') this.stateChanged();
      return this.scheduled;
    } catch (error) {
      this.stop();
      throw error;
    }
  }

  async preview(pitch, instrument = 'piano', duration = 1.1) {
    if (pitch === null) return false;
    if (this.scheduled) this.stop();
    else {
      this.generation++; // Let earlier key strikes ring while cancelling stale preview callbacks.
      this.pendingSampleGroups = 0;
      if (this.loading) { this.loading = false; this.onLoading(false); }
    }
    const generation = this.generation;
    if (!await this.ready(generation)) return false;
    if (SAMPLE_INSTRUMENTS.has(instrument) && !await this.loadPiano([{pitch,instrument,duration}], generation)) return false;
    if (!await this.loadInstrument(instrument, [pitch], generation, [duration])) return false;
    const cue={start:this.context.currentTime+.02,duration};
    this.tone(pitch, cue.start, cue.duration, instrument, .18);
    return cue;
  }
}

