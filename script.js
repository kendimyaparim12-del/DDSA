let audioCtx, drone, lfo, master;
const startBtn = document.getElementById('start');
const toggleBtn = document.getElementById('toggleSound');
const bgAudioEl = document.getElementById('bgAudio');
const usingMP3 = !!bgAudioEl && !!bgAudioEl.getAttribute('src');
let playing = false;

startBtn?.addEventListener('click',()=>{
  document.body.classList.add('active');
  if(usingMP3){
    try{
      bgAudioEl.currentTime = 0;
      bgAudioEl.volume = 0.7;
      bgAudioEl.play();
      playing = true;
      return;
    }catch(e){
      // fall through to oscillator fallback
    }
  }
  if(!audioCtx) initAudio();
  if(!playing) startDrone();
});

toggleBtn?.addEventListener('click',()=>{
  if(usingMP3){
    if(!playing){ bgAudioEl.play(); playing = true; }
    else{ bgAudioEl.pause(); playing = false; }
    return;
  }
  if(!audioCtx) initAudio();
  if(playing) stopDrone(); else startDrone();
});

function initAudio(){
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  master = audioCtx.createGain();
  master.gain.value = 0.0;
  master.connect(audioCtx.destination);
}

function startDrone(){
  if(!audioCtx) initAudio();
  audioCtx.resume();
  drone = audioCtx.createOscillator();
  drone.type = 'sawtooth';
  drone.frequency.value = 55; // low bass drone
  
  const lowpass = audioCtx.createBiquadFilter();
  lowpass.type='lowpass';
  lowpass.frequency.value=400;
  
  lfo = audioCtx.createOscillator();
  lfo.type='sine';
  lfo.frequency.value = 0.2;
  
  const lfoGain = audioCtx.createGain();
  lfoGain.gain.value = 6;
  
  lfo.connect(lfoGain);
  lfoGain.connect(drone.frequency);
  drone.connect(lowpass);
  lowpass.connect(master);
  
  drone.start();
  lfo.start();
  
  master.gain.linearRampToValueAtTime(0.18, audioCtx.currentTime+2);
  playing = true;
  
  window._spooky = {drone,lfo,lowpass,master};
}

function stopDrone(){
  if(!playing || !audioCtx) return;
  master.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime+1.5);
  setTimeout(()=>{
    try{drone.stop();lfo.stop();}catch(e){}
    playing=false;
  },1600);
}

// Eyes follow cursor with creepy smooth movement
const eyes = document.querySelectorAll('.eye');
let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 2;
let targetX = mouseX;
let targetY = mouseY;

document.addEventListener('mousemove', e=>{
  targetX = e.clientX;
  targetY = e.clientY;
});

// Smooth eye tracking
function animateEyes() {
  mouseX += (targetX - mouseX) * 0.08;
  mouseY += (targetY - mouseY) * 0.08;
  
  eyes.forEach(eye=>{
    const rect = eye.getBoundingClientRect();
    const cx = rect.left + rect.width/2;
    const cy = rect.top + rect.height/2;
    const dx = (mouseX - cx)/8;
    const dy = (mouseY - cy)/8;
    const maxMove = 15;
    
    const distance = Math.sqrt(dx*dx + dy*dy);
    const clampedDistance = Math.min(distance, maxMove);
    const angle = Math.atan2(dy, dx);
    
    const moveX = Math.cos(angle) * clampedDistance;
    const moveY = Math.sin(angle) * clampedDistance;
    
    const pupil = eye.querySelector('.pupil');
    pupil.style.transform = `translate(${moveX}px, ${moveY}px)`;
  });
  
  requestAnimationFrame(animateEyes);
}
animateEyes();

// Random eye blink
setInterval(() => {
  eyes.forEach(eye => {
    eye.style.transform = 'scaleY(0.1)';
    setTimeout(() => {
      eye.style.transform = 'scaleY(1)';
    }, 100);
  });
}, 3000 + Math.random() * 5000);

// Start audio on first user interaction
function startOnFirstInteraction(){
  const startHandler = ()=>{
    document.body.classList.add('active');
    if(usingMP3){
      try{
        bgAudioEl.loop = true;
        bgAudioEl.volume = 0.7;
        bgAudioEl.play();
      }catch(e){}
      playing = true;
    } else {
      if(!audioCtx) initAudio();
      if(!playing) startDrone();
    }
  };
  document.addEventListener('pointerdown', startHandler, {once:true});
  document.addEventListener('keydown', startHandler, {once:true});
  document.addEventListener('touchstart', startHandler, {once:true});
}
startOnFirstInteraction();

// Creepy random effects
setInterval(() => {
  // Random red flash
  if (Math.random() > 0.9) {
    const flash = document.createElement('div');
    flash.style.cssText = `
      position: fixed;
      inset: 0;
      background: rgba(255,0,0,0.1);
      pointer-events: none;
      z-index: 9999;
    `;
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 100);
  }
}, 2000);

// Whisper effect (subtle text appearance)
setInterval(() => {
  if (Math.random() > 0.85) {
    const whisper = document.createElement('div');
    whisper.textContent = ['daisy...', 'bell...', 'help...', 'run...', 'look...'][Math.floor(Math.random() * 5)];
    whisper.style.cssText = `
      position: fixed;
      left: ${Math.random() * 80 + 10}%;
      top: ${Math.random() * 80 + 10}%;
      font-family: 'Creepster', cursive;
      font-size: 20px;
      color: rgba(255,0,0,0.3);
      pointer-events: none;
      z-index: 100;
      animation: fadeOut 2s forwards;
    `;
    document.body.appendChild(whisper);
    setTimeout(() => whisper.remove(), 2000);
  }
}, 3000);

// Add fadeOut animation
const style = document.createElement('style');
style.textContent = `
  @keyframes fadeOut {
    0% { opacity: 1; }
    100% { opacity: 0; }
  }
`;
document.head.appendChild(style);
