/* ============================================================
   MUSEUM KENANGAN — SHARED SCRIPT
   Dipakai oleh semua halaman. Setiap fungsi cek dulu apakah
   elemennya ada di halaman ini sebelum jalan, jadi aman dipakai
   di mana saja tanpa error.
   ============================================================ */

/* ============================================================
   IMAGE FALLBACK
   ============================================================ */
function imgFallback(img){
  if(img.dataset.fallbackApplied) return;
  img.dataset.fallbackApplied = "1";
  const ph = document.createElement('div');
  ph.className = 'img-placeholder';
  ph.innerHTML = '<span>🖼</span><p>Foto akan segera hadir</p>';
  img.replaceWith(ph);
}

/* ============================================================
   SCROLL REVEAL
   ============================================================ */
const revealObserver = new IntersectionObserver((entries)=>{
  entries.forEach(entry=>{
    if(entry.isIntersecting) entry.target.classList.add('is-visible');
  });
}, { threshold: 0.15 });
document.querySelectorAll('.reveal').forEach(el=> revealObserver.observe(el));

/* ============================================================
   CURTAIN TRANSITION
   Tirai "naik" otomatis tiap halaman baru kebuka, dan "turun"
   lagi sebelum pindah halaman lewat link bertanda data-door-link.
   ============================================================ */
const doorOverlay = document.getElementById('door-overlay');
const CURTAIN_DURATION = 900; // ms, samain dengan transition di style.css

if(doorOverlay){
  // tirai naik (terbuka) sesaat setelah halaman tampil
  setTimeout(()=> doorOverlay.classList.add('opening'), 120);
}

function navigateWithDoors(url){
  if(!doorOverlay){ window.location.href = url; return; }
  doorOverlay.classList.remove('opening'); // tirai turun (nutup)
  setTimeout(()=>{ window.location.href = url; }, CURTAIN_DURATION);
}

document.querySelectorAll('[data-door-link]').forEach(el=>{
  el.addEventListener('click', (e)=>{
    e.preventDefault();
    navigateWithDoors(el.getAttribute('href'));
  });
});

/* ============================================================
   AUDIO CONTROLLER (PERSISTEN ANTAR HALAMAN)
   Karena web ini multi-halaman, audio tidak bisa "mengalir"
   secara teknis sempurna saat pindah file HTML. Solusinya:
   posisi putar & status nyala/mati disimpan di localStorage,
   lalu di halaman berikutnya musik lanjut dari posisi terakhir
   (bukan dari awal lagi) supaya tidak terasa restart.
   ============================================================ */
const audio = document.getElementById('bg-audio');
const musicToggle = document.getElementById('music-toggle');
let musicOn = false;
let fadeRAF = null;

const MK_ON = 'mk_musicOn';
const MK_TIME = 'mk_currentTime';
const MK_VOL = 'mk_volume';

function fadeAudio(target, duration, after){
  if(!audio) return;
  if(fadeRAF) cancelAnimationFrame(fadeRAF);
  const start = audio.volume;
  const startTime = performance.now();
  function step(now){
    const t = Math.min(1, (now - startTime) / duration);
    audio.volume = start + (target - start) * t;
    if(t < 1){ fadeRAF = requestAnimationFrame(step); }
    else if(after){ after(); }
  }
  fadeRAF = requestAnimationFrame(step);
}

function updateMusicButton(){
  if(musicToggle) musicToggle.classList.toggle('is-playing', musicOn);
}

function saveAudioState(){
  if(!audio) return;
  try{
    localStorage.setItem(MK_ON, musicOn ? '1' : '0');
    localStorage.setItem(MK_TIME, String(audio.currentTime || 0));
    localStorage.setItem(MK_VOL, String(audio.volume || 0));
  }catch(e){}
}

function enableMusic(){
  if(!audio) return;
  audio.volume = 0;
  audio.play().then(()=>{
    musicOn = true;
    updateMusicButton();
    fadeAudio(0.35, 4000); // fade in 3-5 detik menuju ~35%
    saveAudioState();
  }).catch(()=>{
    musicOn = false;
    updateMusicButton();
  });
}

function toggleMusic(){
  if(!audio) return;
  if(musicOn){
    fadeAudio(0, 800, ()=>{ audio.pause(); musicOn = false; updateMusicButton(); saveAudioState(); });
  } else {
    audio.play().then(()=>{
      musicOn = true;
      updateMusicButton();
      fadeAudio(0.35, 1500);
      saveAudioState();
    }).catch(()=>{});
  }
}
if(musicToggle) musicToggle.addEventListener('click', toggleMusic);

// Lanjutkan musik dari posisi terakhir kalau pindah halaman
if(audio){
  try{
    const wasOn = localStorage.getItem(MK_ON) === '1';
    const savedTime = parseFloat(localStorage.getItem(MK_TIME) || '0');
    const savedVol = parseFloat(localStorage.getItem(MK_VOL) || '0.35');
    if(wasOn){
      audio.currentTime = savedTime || 0;
      audio.volume = savedVol || 0.35;
      audio.play().then(()=>{ musicOn = true; updateMusicButton(); }).catch(()=>{
        musicOn = false; updateMusicButton();
      });
    }
  }catch(e){}

  audio.addEventListener('timeupdate', ()=>{ if(musicOn) saveAudioState(); });
  window.addEventListener('beforeunload', saveAudioState);
}

/* ============================================================
   MUSIC POPUP (hanya ada di index.html)
   ============================================================ */
const musicPopup = document.getElementById('music-popup');
const popupMusicOn = document.getElementById('popup-music-on');
const popupMusicOff = document.getElementById('popup-music-off');
const startBtn = document.getElementById('start-btn');

if(startBtn && musicPopup){
  startBtn.addEventListener('click', ()=> musicPopup.classList.add('active'));
}
if(popupMusicOn){
  popupMusicOn.addEventListener('click', ()=>{
    musicPopup.classList.remove('active');
    enableMusic();
    navigateWithDoors(startBtn.dataset.next);
  });
}
if(popupMusicOff){
  popupMusicOff.addEventListener('click', ()=>{
    musicPopup.classList.remove('active');
    navigateWithDoors(startBtn.dataset.next);
  });
}

/* ============================================================
   LIGHTBOX (exhibition pages & ending.html)
   ============================================================ */
const lightbox = document.getElementById('lightbox');
if(lightbox){
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxClose = document.getElementById('lightbox-close');

  document.querySelectorAll('.frame img').forEach(img=>{
    img.addEventListener('click', ()=>{
      lightboxImg.src = img.src;
      lightboxImg.alt = img.alt;
      lightbox.classList.add('active');
    });
  });

  function closeLightbox(){ lightbox.classList.remove('active'); }
  if(lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', (e)=>{ if(e.target === lightbox) closeLightbox(); });
  document.addEventListener('keydown', (e)=>{ if(e.key === 'Escape') closeLightbox(); });
}
