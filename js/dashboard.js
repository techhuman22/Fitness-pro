/**
 * Dashboard — wellness page behavior
 * - Loads data from sessionStorage if present
 * - Renders steps/cals/water widgets
 * - Allows simulation controls to modify values
 * - Saves to sessionStorage on demand
 */

// default data
const DEFAULT_DATA = {
  steps: 6500,
  stepsGoal: 10000,
  activeMinutes: 32,
  calories: 1280,
  calorieGoal: 2000,
  waterMl: 1200,
  waterGoal: 2000
};

// load from session or default
function loadData(){
  try {
    const raw = sessionStorage.getItem('ft_wellness');
    if(raw) return JSON.parse(raw);
  } catch(e){}
  return Object.assign({}, DEFAULT_DATA);
}

let userData = loadData();

// DOM refs
const stepsNumEl = document.getElementById('stepsNum');
const stepsFg = document.querySelector('.steps-circle circle.fg');
const stepsGoalNumEl = document.getElementById('stepsGoalNum');
const stepsPercentEl = document.getElementById('stepsPercent');
const activeMinutesEl = document.getElementById('activeMinutes');
const distanceKmEl = document.getElementById('distanceKm');

const calorieNowEl = document.getElementById('calorieNow');
const calFillEl = document.getElementById('calFill');
const calPercentEl = document.getElementById('calPercent');
const calorieGoalEl = document.getElementById('calorieGoal');

const bottleFillEl = document.getElementById('bottleFill');
const waterNowEl = document.getElementById('waterNow');
const waterPercentEl = document.getElementById('waterPercent');
const waterGoalEl = document.getElementById('waterGoal');

const summaryStepsEl = document.getElementById('summarySteps');
const summaryCalEl = document.getElementById('summaryCal');
const summaryWaterEl = document.getElementById('summaryWater');

// inputs & buttons
const inputSteps = document.getElementById('inputSteps');
const inputCalories = document.getElementById('inputCalories');
const inputWater = document.getElementById('inputWater');
const applyBtn = document.getElementById('applyBtn');
const saveBtn = document.getElementById('saveBtn');
const resetBtn = document.getElementById('resetBtn');

// clock
const clockEl = document.getElementById('liveClock');
const dateEl = document.getElementById('todayDate');

function fmt(n){ return n.toLocaleString(); }

/* Circle math */
const R = 50;
const CIRC = 2 * Math.PI * R;
stepsFg.style.strokeDasharray = CIRC.toFixed(3);
stepsFg.style.strokeDashoffset = CIRC.toFixed(3);

function setCircleProgress(percent){
  const p = Math.max(0, Math.min(100, percent));
  const offset = CIRC * (1 - p/100);
  stepsFg.style.strokeDashoffset = offset.toFixed(3);
}

/* Render UI from userData */
function render(animated = true){
  // Steps
  const s = Math.max(0, Math.round(userData.steps));
  const sg = Math.max(1, Math.round(userData.stepsGoal));
  const sPct = Math.min(100, Math.round((s/sg)*100));
  stepsNumEl.textContent = fmt(s);
  stepsGoalNumEl.textContent = fmt(sg);
  stepsPercentEl.textContent = `${sPct}%`;
  activeMinutesEl.textContent = fmt(userData.activeMinutes);
  // approximate distance (0.8 m per step -> km)
  const km = ((s * 0.8)/1000);
  distanceKmEl.textContent = `${km.toFixed(2)} km`;

  if(animated){
    // animate from zero
    setCircleProgress(0);
    requestAnimationFrame(()=> setCircleProgress(sPct));
  } else {
    setCircleProgress(sPct);
  }

  // Calories
  const c = Math.max(0, Math.round(userData.calories));
  const cg = Math.max(1, Math.round(userData.calorieGoal));
  const cPct = Math.min(100, Math.round((c/cg)*100));
  calorieNowEl.textContent = `${fmt(c)} kcal`;
  calorieGoalEl.textContent = fmt(cg);
  calPercentEl.textContent = `${cPct}%`;
  if(animated){
    calFillEl.style.width = '0%';
    requestAnimationFrame(()=> calFillEl.style.width = `${cPct}%`);
  } else {
    calFillEl.style.width = `${cPct}%`;
  }

  // Water
  const w = Math.max(0, Math.round(userData.waterMl));
  const wg = Math.max(1, Math.round(userData.waterGoal));
  const wPct = Math.min(100, Math.round((w/wg)*100));
  bottleFillEl.style.height = `${wPct}%`;
  bottleFillEl.textContent = `${wPct}%`;
  waterNowEl.textContent = `${fmt(w)} ml`;
  waterGoalEl.textContent = fmt(wg);
  waterPercentEl.textContent = `${wPct}%`;

  // Summary
  summaryStepsEl.textContent = fmt(s);
  summaryCalEl.textContent = `${fmt(c)} kcal`;
  summaryWaterEl.textContent = `${fmt(w)} ml`;
}

/* Clock update */
function updateClock(){
  const now = new Date();
  const hh = String(now.getHours()).padStart(2,'0');
  const mm = String(now.getMinutes()).padStart(2,'0');
  const ss = String(now.getSeconds()).padStart(2,'0');
  clockEl.textContent = `${hh}:${mm}:${ss}`;
  const opts = { weekday:'short', month:'short', day:'numeric' };
  dateEl.textContent = now.toLocaleDateString(undefined, opts);
}
setInterval(updateClock, 1000);
updateClock();

/* initialize inputs */
inputSteps.value = userData.steps;
inputCalories.value = userData.calories;
inputWater.value = userData.waterMl;

/* apply changes */
applyBtn.addEventListener('click', () => {
  const s = Number(inputSteps.value) || 0;
  const c = Number(inputCalories.value) || 0;
  const w = Number(inputWater.value) || 0;

  if(s < 0 || c < 0 || w < 0){
    alert('Values must be non-negative.');
    return;
  }
  userData.steps = s;
  userData.calories = c;
  userData.waterMl = w;
  // recompute active minutes lightweight
  userData.activeMinutes = Math.round(Math.min(300, s / 100));
  render(true);
});

/* save to session storage */
saveBtn.addEventListener('click', () => {
  try {
    sessionStorage.setItem('ft_wellness', JSON.stringify(userData));
    saveBtn.textContent = 'Saved';
    setTimeout(()=> saveBtn.textContent = 'Save (session)', 1400);
  } catch (e) {
    alert('Unable to save to sessionStorage.');
  }
});

/* reset to defaults */
resetBtn.addEventListener('click', () => {
  userData = Object.assign({}, DEFAULT_DATA);
  inputSteps.value = userData.steps;
  inputCalories.value = userData.calories;
  inputWater.value = userData.waterMl;
  render(false);
});

/* nav behavior on scroll — sticky change */
const topnav = document.getElementById('dashTopnav');
window.addEventListener('scroll', () => {
  if(window.scrollY > 8) topnav.classList.add('scrolled');
  else topnav.classList.remove('scrolled');
});

/* reduce motion respects */
if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  document.querySelectorAll('*').forEach(n => n.style.transition = 'none');
}

/* initial render */
render(true);

/* expose for debugging */
window.__ft_wellness = {
  get: () => JSON.parse(JSON.stringify(userData)),
  set: (obj) => { userData = Object.assign(userData, obj); render(true); }
};
