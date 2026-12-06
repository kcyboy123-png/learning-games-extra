let enabled = false, active;
function stop() {
  if (!active) return;
  active.sound.pause();
  active.observer.disconnect();
  active = null;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
window.addEventListener('pagehide', stop);
export function dialogueControl(host, first) {
  let cue = first;
  const button = document.createElement('button');
  button.type = 'button';
  function label() {
    button.textContent = enabled ? '대사 끄기' : '대사 듣기';
    button.setAttribute('aria-pressed', String(enabled));
  }
  function play() {
    stop();
    if (!enabled || !cue || document.hidden || !button.isConnected) return;
    const sound = new Audio(new URL('./dialogue/' + cue + '.mp3', import.meta.url));
    const observer = new MutationObserver(() => { if (!button.isConnected && active?.sound === sound) stop(); });
    observer.observe(document.body, {childList:true, subtree:true});
    active = {sound, observer};
    const done = () => { if (active?.sound === sound) stop(); };
    sound.onended = sound.onerror = done;
    sound.play().catch(done);
  }
  button.onclick = () => { enabled = !enabled; label(); play(); };
  host.append(button); label(); play();
  return next => { if (next !== cue) { cue = next; play(); } };
}
