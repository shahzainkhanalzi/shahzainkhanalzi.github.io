// Background music, plus the soft notes you hear while the intro draws the page.
// It starts by itself wherever the browser allows that. Most browsers keep a page silent until its
// first click, tap or key press, and no code can change that. There, agents.js shows an opening
// screen first, so the click that opens the portfolio also starts the music and nothing plays silent.
{
  const music = new Audio('sound/theme.mp3');
  music.loop = true;
  music.preload = 'auto';
  music.volume = .6;
  let on = false, ctx = null;
  globalThis.music = music; // motion.js moves with it

  const play = () => music.play().then(() => { on = true; return ''; }, (e) => { on = false; return e.name; });
  const start = () => { if (music.paused) play(); };
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(type, start, true);
  document.addEventListener('visibilitychange', () => { // waits while the visitor is in another tab or app
    if (document.hidden) music.pause(); else if (on) play();
  });

  // agents.js calls this as each piece lands. The notes are in the same key as the music.
  const NOTES = [440, 523.25, 587.33, 659.26, 783.99, 880];
  globalThis.landed = () => {
    if (!on) return;
    try { ctx ??= new AudioContext(); } catch { return; }
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = 'triangle';
    o.frequency.value = NOTES[Math.floor(Math.random() * NOTES.length)];
    g.gain.setValueAtTime(.03, t);
    g.gain.exponentialRampToValueAtTime(.0001, t + .12);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + .13);
  };
  globalThis.musicBlocked = play().then((error) => error === 'NotAllowedError');
}
