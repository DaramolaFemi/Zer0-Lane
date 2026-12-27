import { skyline, coupe } from './scene.js';
import { GameAudio } from './audio.js';
import { createRun, updateRun, PLAYER_Y } from './engine.js';

const $ = id => document.getElementById(id);
const canvas = $('game-canvas');
const ctx = canvas.getContext('2d');
const keys = new Set();
const pointers = new Map();
const mapping = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'boost', KeyW: 'boost', Space: 'boost', ArrowDown: 'brake', KeyS: 'brake' };
const sprites = {};
const spriteURLs = {
  barrier: new URL('./assets/barrier.svg', import.meta.url).href,
  charge: new URL('./assets/charge.svg', import.meta.url).href
};
for (const name of ['barrier', 'charge']) {
  sprites[name] = new Image();
  sprites[name].src = spriteURLs[name];
  sprites[name].onload = () => render();
}
let state = 'menu';
let run = createRun();
let best = 0;
try { best = Math.max(0, Math.floor(Number(localStorage.getItem('zer0lane_highscore')) || 0)); } catch { /* Play remains available when storage is blocked. */ }
let width = 0, height = 0, lastTime = 0, accumulator = 0, messageUntil = 0;
const audio = new GameAudio();
const particles = [];
let impact = 0;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let targetLane = null;
function clearInput() {
  keys.clear(); pointers.clear();
  targetLane = null;
}
function inputState() {
  const actions = new Set([...keys].map(key => mapping[key]));
  for (const pointer of pointers.values()) actions.add(pointer.action);
  if (actions.has('left') || actions.has('right')) targetLane = null;
  if (targetLane !== null) {
    const delta = (targetLane+.5)/5-run.x;
    if (Math.abs(delta) > .004) actions.add(delta > 0 ? 'right' : 'left');
  }
  return Object.fromEntries(['left', 'right', 'boost', 'brake'].map(action => [action, actions.has(action)]));
}
function updateSoundButton() {
  $('sound-label').textContent = audio.enabled ? 'ON' : 'OFF';
  $('sound-toggle').setAttribute('aria-pressed', String(audio.enabled));
  $('sound-toggle').setAttribute('aria-label', audio.enabled ? 'Mute sound' : 'Enable sound');
}
async function unlockAudio() { await audio.unlock(); updateSoundButton(); }
$('sound-toggle').addEventListener('click', async () => {
  await audio.toggle(); updateSoundButton();
  if (state === 'playing') canvas.focus({ preventScroll: true });
});
function feedback(kind) {
  audio.effect(kind);
  if (reducedMotion) return;
  if (kind === 'hit') impact = 0.32;
  const count = kind === 'hit' ? 18 : kind === 'charge' ? 12 : 6;
  for (let i = 0; i < count && particles.length < 40; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 30 + Math.random() * 100;
    particles.push({ x: run.x, y: PLAYER_Y, vx: Math.cos(angle) * speed / 400,
      vy: Math.sin(angle) * speed, life: 0.45, color: kind === 'hit' ? '#f47e70' : '#b99aff' });
  }
}
function start(practice = false) {
  audio.stop(); particles.length = 0; impact = 0;
  clearInput(); run = createRun(practice); state = 'playing'; accumulator = 0;
  $('overlay').hidden = true; $('pause-button').disabled = false;
  $('mode-label').textContent = practice ? 'PRACTICE RUN' : 'NIGHT RUN';
  $('game-status').textContent = practice ? 'PRACTICE / SCORES ARE NOT SAVED' : 'FIND YOUR LINE';
  $('pause-button').setAttribute('aria-label', 'Pause game');
  $('run-message').textContent = '';
  document.body.classList.add('playing');
  resize(); canvas.focus({ preventScroll: true });
  unlockAudio();
}
function showOverlay(kicker, title, copy, primary, secondary) {
  $('run-message').textContent = '';
  $('overlay-kicker').textContent = kicker;
  $('overlay-title').textContent = title.join(' ');
  $('overlay-copy').textContent = copy;
  $('start-button').firstChild.textContent = primary + ' ';
  $('practice-button').textContent = secondary;
  $('overlay').hidden = false;
  $('start-button').focus({ preventScroll: true });
}
function pause() {
  if (state !== 'playing' && state !== 'paused') return;
  clearInput(); accumulator = 0;
  if (state === 'paused') {
    unlockAudio();
    state = 'playing'; $('overlay').hidden = true; $('game-status').textContent = run.practice ? 'PRACTICE / SCORES ARE NOT SAVED' : 'FIND YOUR LINE'; canvas.focus({ preventScroll: true });
  } else {
    audio.stop();
    state = 'paused'; $('game-status').textContent = 'RUN PAUSED';
    showOverlay('TAKE YOUR TIME', ['Paused'], 'Your run is right where you left it.', 'KEEP DRIVING', 'End run');
  }
  $('pause-button').setAttribute('aria-label', state === 'paused' ? 'Resume game' : 'Pause game');
}
function finish(abandoned = false) {
  audio.stop(abandoned);
  state = 'over'; clearInput(); $('pause-button').disabled = true;
  const score = Math.floor(run.score), newBest = !run.practice && score > best;
  if (newBest) {
    best = score;
    try { localStorage.setItem('zer0lane_highscore', String(best)); } catch { /* The best score remains available for this session. */ }
  }
  $('game-status').textContent = 'RUN COMPLETE';
  showOverlay(newBest ? 'A NEW PERSONAL BEST' : run.practice ? 'PRACTICE COMPLETE' : 'THAT’S YOUR RUN', abandoned ? ['Run ended'] : ['Run over'], `${score.toLocaleString()} points · ${Math.floor(run.distance)} m · ${run.nearMisses} near misses`, 'GO AGAIN', run.practice ? 'Night run' : 'Practice');
  updateHUD(); render();
}
$('start-button').addEventListener('click', () => state === 'paused' ? pause() : start(state === 'over' && run.practice));
$('practice-button').addEventListener('click', () => state === 'paused' ? finish(true) : start(state === 'over' ? !run.practice : true));
$('pause-button').addEventListener('click', pause);
window.addEventListener('keydown', event => {
  if (event.code === 'Escape' || event.code === 'KeyP') { if (!event.repeat) pause(); return; }
  if (!mapping[event.code] || state !== 'playing') return;
  if (event.code === 'Space' && event.target instanceof HTMLButtonElement) return;
  event.preventDefault(); keys.add(event.code);
}, { passive: false });
window.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', () => { clearInput(); if (state === 'playing') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearInput(); if (state === 'playing') pause(); } });
// A flick commits one lane even when the finger lifts before the car arrives.
const track = $('track');
function swipe(event) {
  const start = pointers.get(event.pointerId);
  if (!start || start.action) return;
  const dx = event.clientX-start.x, dy = event.clientY-start.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
  if (Math.abs(dx) > Math.abs(dy)) {
    const current = targetLane ?? Math.round(run.x*5-.5);
    targetLane = Math.min(4, Math.max(0,current+Math.sign(dx)));
    start.action = 'steer';
  } else start.action = dy < 0 ? 'boost' : 'brake';
}
track.addEventListener('pointerdown', event => {
  if(state !== 'playing' || event.target.closest('button') || event.button !== 0) return;
  track.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
});
track.addEventListener('pointermove',swipe);
track.addEventListener('pointerup',event => {
  swipe(event);
  pointers.delete(event.pointerId);
});
for(const type of ['pointercancel','lostpointercapture'])
  track.addEventListener(type,event => pointers.delete(event.pointerId));
function resize() {
  const box = canvas.getBoundingClientRect(); width = box.width; height = box.height;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); render();
}
new ResizeObserver(resize).observe($('track'));
function updateHUD() {
  $('score').textContent = String(Math.floor(run.score)).padStart(6, '0');
  $('distance').textContent = Math.floor(run.distance).toLocaleString();
  $('speed').textContent = state === 'menu' ? '0' : Math.round(run.speed * .48);
  const label = $('boost-label');
  const caption = run.bonus > .001 ? '+' + Math.ceil(run.bonus) + 's BOOST' : 'BOOST';
  if (label.textContent !== caption) {
    label.textContent = caption;
    label.style.color = run.bonus > .001 ? '#d5baff' : '';
  }
  $('boost-fill').style.width = run.energy + '%';
  $('best').textContent = String(best).padStart(6, '0');
}
function sprite(name, x, y, w, h) {
  const image = sprites[name];
  if (image?.complete && image.naturalWidth) ctx.drawImage(image, x - w / 2, y - h / 2, w, h);
}
let backdrop, sceneKey;

function render() {
  if (!width || !height) return;
  const menu = state === 'menu';
  const horizon = height * (menu ? .51 : .22);
  const key = [canvas.width,canvas.height,menu].join('/');
  if (sceneKey !== key) {
    backdrop = skyline(width,height,horizon,canvas.width/width);
    sceneKey = key;
  }
  ctx.drawImage(backdrop,0,0,width,horizon+1);
  const center = width/2;
  const roadWidth = Math.min(width*.94,height*1.22);
  const scale = height/800;
  // Project every object and road marking through the same depth curve.
  function project(z){
    const t = Math.max(0,z/PLAYER_Y);
    const depth = .12*t+.88*t*t;
    return {y:horizon+depth*(height*.75-horizon),w:roadWidth*(.075+.925*depth)};
  }
  ctx.fillStyle='#101825';
  ctx.fillRect(0,horizon,width,height-horizon);
  const asphalt=ctx.createLinearGradient(0,horizon,0,height);
  asphalt.addColorStop(0,'#69616a');
  asphalt.addColorStop(.13,'#414650');
  asphalt.addColorStop(.6,'#303640');
  asphalt.addColorStop(1,'#222730');
  function strip(a,b,l,r,color){
    ctx.fillStyle=color;ctx.beginPath();
    ctx.moveTo(center+l*a.w,a.y);ctx.lineTo(center+r*a.w,a.y);
    ctx.lineTo(center+r*b.w,b.y);ctx.lineTo(center+l*b.w,b.y);
    ctx.closePath();ctx.fill();
  }
  const top=project(0), bottom=project(1100);
  strip(top,bottom,-.5,.5,asphalt);
  // Faint wheel paths stay aligned with the five lanes at every depth.
  for(const lane of [-.4,-.2,0,.2,.4]){
    for(const track of [lane-.045,lane+.045]){
      strip(top,bottom,track-.018,track+.018,'#080d150d');
    }
  }
  for(const side of [-1,1]){
    const rail=(l,r,color)=>strip(top,bottom,l*side,r*side,color);
    rail(.5,.55,'#252932');
    rail(.486,.495,'#f0cd87');
    rail(.55,.588,'#454a56');
    rail(.55,.558,'#989da4');
    rail(.572,.581,'#232936');
    rail(.588,.595,'#747d89');
  }
  // Longer spacing reduces the frequency of passing markings and poles.
  const offset = run.distance/.075;
  for(let z=offset%150-150;z<1100;z+=150){
    const a=project(z),b=project(z+55);
    for(const lane of [-.3,-.1,.1,.3]){
      strip(a,b,lane-.0045,lane+.0045,'#d5d9dc');
    }
  }
  for(let z=offset%300;z<1100;z+=300){
    const a=project(z);
    const lamp=a.w*.24;
    for(const side of [-1,1]){
      const x=center+side*a.w*.58;
      if(x < -lamp || x > width+lamp)continue;
      const y=a.y-lamp;
      ctx.fillStyle='#222936';
      ctx.fillRect(x,y,side*a.w*.007,lamp);
      ctx.fillRect(x,y,-side*a.w*.087,a.w*.006);
      ctx.fillStyle='#656c76';
      ctx.fillRect(x,y,side*a.w*.002,lamp);
      ctx.fillStyle='#ffe5b6';
      ctx.fillRect(x-side*a.w*.055,y+a.w*.006,-side*a.w*.032,a.w*.006);
    }
  }
  if(menu){
    coupe(ctx,center,height*.64,Math.min(width*.63,height*.49),false,0);
    return;
  }
  for(const item of [...run.obstacles,...run.cells].sort((a,b)=>a.y-b.y)){
    if(item.y<0)continue;
    const p=project(item.y), x=center+(item.x-.5)*p.w;
    const cell=item.kind === 'charge';
    const size=p.w*(cell ? .11 : .145);
    ctx.save();ctx.shadowBlur=cell ? 4 : 12;ctx.shadowColor=cell?'#ba73ff':'#ff3838';
    sprite(cell?'charge':'barrier',x,p.y-size*.25,size,cell?size:size*.5);
    ctx.restore();
  }
  const input=inputState();
  if(run.invincible>0 && Math.floor(run.elapsed*8)%2)ctx.globalAlpha=.45;
  coupe(ctx,center+(run.x-.5)*roadWidth,PLAYER_Y*scale,roadWidth*.15,
    run.boosting,reducedMotion?0:(Number(input.left)-Number(input.right))*.2);
  ctx.globalAlpha=1;
  for (const p of particles) {
    ctx.globalAlpha = p.life / 0.45; ctx.fillStyle = p.color;
    ctx.fillRect(center + (p.x-.5) * roadWidth, p.y * scale, 2, 3);
  }
  ctx.globalAlpha = 1;
  if (impact > 0) {
    ctx.strokeStyle = `rgba(244,126,112,${impact / 0.32 * 0.65})`;
    ctx.lineWidth = 4; ctx.strokeRect(2, 2, width - 4, height - 4);
  }
  const shade = ctx.createLinearGradient(0, 0, 0, height);
  shade.addColorStop(0, '#0b081890'); shade.addColorStop(.25, '#0b081800'); shade.addColorStop(1, '#0b081830');
  ctx.fillStyle = shade; ctx.fillRect(0, 0, width, height);
}
function frame(time) {
  const dt = Math.min((time - (lastTime || time)) / 1000, .05); lastTime = time;
  if (state === 'playing') {
    accumulator += dt;
    while (accumulator >= 1 / 120 && state === 'playing') {
      const events = updateRun(run, inputState(), 1 / 120); accumulator -= 1 / 120;
      for (const event of events) {
        feedback(event);
        $('run-message').textContent = event === 'near' ? 'CLOSE CALL +100' : event === 'charge' ? 'BOOST +2s   ·   +50 PTS' : 'HIT / KEEP PRACTISING';
        messageUntil = time + 1300;
      }
      if (run.ended) finish();
    }
    if (state === 'playing') audio.update(run, inputState());
    updateHUD();
  }
  if (state !== 'paused') {
    impact = Math.max(0, impact - dt);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }
  if (time > messageUntil) $('run-message').textContent = '';
  if (state === 'playing' || impact > 0 || particles.length) render();
  requestAnimationFrame(frame);
}
updateSoundButton(); updateHUD(); resize(); requestAnimationFrame(frame);

