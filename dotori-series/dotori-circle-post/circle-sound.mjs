import {createMusic} from './audio/media.mjs';
import {setSoundEnabled, sfx} from './audio/audio.mjs';

export const SOUND_KEY = 'dotori-circle-post:sound:v1';

let sharedSound = null;
export function createCircleSound(storage) {
  if (sharedSound) return sharedSound;
  const music = createMusic();
  let enabled = true;
  try {
    if (storage?.getItem(SOUND_KEY) === 'off') enabled = false;
  } catch {}
  let unlocked = false, playing = false;
  music.chapter(new URL('./assets/audio/forest-post.mp3', import.meta.url).href);

  const apply = async () => {
    const audible = enabled && unlocked && !document.hidden;
    setSoundEnabled(audible);
    if (audible && playing) return true;
    playing = audible;
    const ok = await music.enable(audible);
    if (!ok) playing = false;
    return ok;
  };
  const unlock = () => {
    unlocked = true;
    return apply();
  };
  document.addEventListener('pointerdown', unlock, {once: true});
  document.addEventListener('keydown', unlock, {once: true});
  document.addEventListener('visibilitychange', apply);
  addEventListener('pagehide', () => {
    playing = false;
    music.enable(false);
    setSoundEnabled(false);
  });
  addEventListener('pageshow', apply);

  return sharedSound = {
    sfx,
    get enabled() { return enabled; },
    async toggle() {
      enabled = !enabled;
      unlocked = true;
      try { storage?.setItem(SOUND_KEY, enabled ? 'on' : 'off'); } catch {}
      const played = await apply();
      if (enabled) sfx.select();
      return played;
    },
    unlock
  };
}
