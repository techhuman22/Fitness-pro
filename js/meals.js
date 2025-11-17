/**
 * meals.js
 * - Preloads a set of Indian foods by category (name, kcal per serving, serving text)
 * - Allows adding items with servings to "Today's Meals"
 * - Calculates category-wise totals and grand total
 * - Supports adding custom foods
 * - Persists today's meals to sessionStorage
 */

const PRELOADED_FOODS = {}; // Preloaded lists removed — custom-only planner

// session key
const SKEY = 'ft_today_meals_v1';

// today's meals structure: array of { id, name, kcalPerServing, servingText, servings, category, totalKcal }
let todayMeals = JSON.parse(sessionStorage.getItem(SKEY) || "[]");

// DOM refs
const categorySelect = document.getElementById('categorySelect');
const foodList = document.getElementById('foodList');
const searchFood = document.getElementById('searchFood');

const todayMealsEl = document.getElementById('todayMeals');

const totalKcalEl = document.getElementById('totalKcal');
const catTotalsEls = {
  breakfast: document.getElementById('tot-breakfast'),
  lunch: document.getElementById('tot-lunch'),
  dinner: document.getElementById('tot-dinner'),
  snacks: document.getElementById('tot-snacks'),
  milk: document.getElementById('tot-milk'),
  fruits: document.getElementById('tot-fruits'),
  eggs: document.getElementById('tot-eggs')
};

const saveMealsBtn = document.getElementById('saveMealsBtn');
const resetMealsBtn = document.getElementById('resetMealsBtn');

const customName = document.getElementById('customName');
const customKcal = document.getElementById('customKcal');
const customServ = document.getElementById('customServ');
const customCategory = document.getElementById('customCategory');
const addCustomBtn = document.getElementById('addCustomBtn');
const clearCustomBtn = document.getElementById('clearCustomBtn');

const goCustomBtn = document.getElementById('goCustomBtn');

if(goCustomBtn){
  goCustomBtn.addEventListener('click', () => {
    if(customName) customName.focus();
  });
}

const foodRowTpl = document.getElementById('foodRowTpl');

// utilities
function id() { return 'm' + Math.random().toString(36).slice(2,9); }
function fmt(n){ return Math.round(n); }

/* Render available foods for chosen category and search term */
function renderFoodList(){
  // Preloaded foods removed — show simple instructions and a button to jump to custom form
  foodList.innerHTML = `
    <div class="muted small">No preloaded food selections. Use the custom food form to add items.</div>
    <div style="margin-top:10px;"><button id="foodAddCustomBtn" class="btn">Add Custom Food</button></div>
  `;

  const btn = document.getElementById('foodAddCustomBtn');
  if(btn){
    btn.addEventListener('click', () => {
      if(customName) customName.focus();
    });
  }
}

/* Render today's meals list and totals */
function renderTodayMeals(){
  todayMealsEl.innerHTML = '';
  if(todayMeals.length === 0){
    todayMealsEl.innerHTML = '<div class="muted">No items added yet.</div>';
    updateTotals();
    return;
  }

  todayMeals.forEach(m => {
    const row = document.createElement('div');
    row.className = 'meal-item';
    row.innerHTML = `
      <div class="meal-meta">
        <div class="name">${m.name}</div>
        <div class="serv">${m.servings} × ${m.servingText} • ${m.kcalPerServing} kcal/serving</div>
      </div>
      <div class="meal-actions">
        <div style="font-weight:800; margin-right:10px;">${fmt(m.totalKcal)} kcal</div>
        <button class="removeBtn" data-id="${m.id}" aria-label="Remove">Remove</button>
      </div>
    `;
    todayMealsEl.appendChild(row);
  });

  // remove handlers (delegation)
  todayMealsEl.querySelectorAll('.removeBtn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const idv = btn.getAttribute('data-id');
  todayMeals = todayMeals.filter(x => x.id !== idv);
  persistMeals();
  renderTodayMeals();
  
  // Trigger event for insights page to refresh (if open)
  window.dispatchEvent(new CustomEvent('ftDataUpdated'));
    });
  });

  updateTotals();
}

/* compute totals */
function updateTotals(){
  const totals = {
    breakfast:0, lunch:0, dinner:0, snacks:0, milk:0, fruits:0, eggs:0
  };
  todayMeals.forEach(m => {
    if(totals[m.category] !== undefined) totals[m.category] += m.totalKcal;
  });
  const grand = Object.values(totals).reduce((a,b) => a+b, 0);

  totalKcalEl.textContent = fmt(grand);
  Object.entries(totals).forEach(([k,v]) => {
    if(catTotalsEls[k]) catTotalsEls[k].textContent = fmt(v);
  });
}

/* persist */
function persistMeals(){
  sessionStorage.setItem(SKEY, JSON.stringify(todayMeals));
}

/* load & init */
function init(){
  // populate initial list
  renderFoodList();
  renderTodayMeals();
}

/* event wiring */
if(categorySelect){
  categorySelect.addEventListener('change', renderFoodList);
}
if(searchFood){
  searchFood.addEventListener('input', () => {
    // debounce quick search (no-op here since preloaded list removed)
    if(window._meals_search_timer) clearTimeout(window._meals_search_timer);
    window._meals_search_timer = setTimeout(renderFoodList, 180);
  });
}

// Search button
const searchBtn = document.getElementById('searchBtn');
if(searchBtn){
  searchBtn.addEventListener('click', () => {
    renderFoodList();
  });
  // Also trigger on Enter key in search input
  if(searchFood){
    searchFood.addEventListener('keypress', (e) => {
      if(e.key === 'Enter'){
        renderFoodList();
      }
    });
  }
}

// save & reset
saveMealsBtn.addEventListener('click', () => {
  persistMeals();
  saveMealsBtn.textContent = 'Saved';
  setTimeout(()=> saveMealsBtn.textContent = 'Save (session)', 1200);
});

resetMealsBtn.addEventListener('click', () => {
  if(!confirm('Clear today\'s meals?')) return;
  todayMeals = [];
  persistMeals();
  renderTodayMeals();
  
  // Trigger event for insights page to refresh (if open)
  window.dispatchEvent(new CustomEvent('ftDataUpdated'));
});

// custom food add
addCustomBtn.addEventListener('click', () => {
  const name = (customName.value || '').trim();
  const kcal = Number(customKcal.value) || 0;
  const serv = (customServ.value || '').trim() || '1 serving';
  const cat = customCategory.value || 'snacks';
  const servings = 1; // Default to 1 serving for custom foods (user can add multiple times)

  if(!name || kcal <= 0){
    alert('Please enter a valid name and calories.');
    return;
  }

  // Add custom food directly to today's meals
  const now = new Date();
  const todayDate = now.toISOString().slice(0, 10);
  const timestamp = now.toISOString();
  const totalKcal = kcal * servings;
  
  const meal = {
    id: id(),
    name: name,
    kcalPerServing: kcal,
    servingText: serv,
    servings: servings,
    category: cat,
    totalKcal: totalKcal,
    date: todayDate,
    timestamp: timestamp,
    isCustom: true
  };
  
  todayMeals.unshift(meal);
  persistMeals();
  renderTodayMeals();
  
  // Trigger event for insights page to refresh (if open)
  window.dispatchEvent(new CustomEvent('ftDataUpdated'));

  // clear inputs
  customName.value = '';
  customKcal.value = '';
  customServ.value = '';

  // refresh view to show custom item (focus or re-render)
  if(categorySelect) categorySelect.value = cat;
  renderFoodList();
  
  // Show success message
  const originalText = addCustomBtn.textContent;
  addCustomBtn.textContent = 'Added!';
  setTimeout(() => {
    addCustomBtn.textContent = originalText;
  }, 1500);
});

// clear custom
clearCustomBtn.addEventListener('click', () => {
  customName.value = '';
  customKcal.value = '';
  customServ.value = '';
  customCategory.value = 'breakfast';
});

// initialize on load
init();
