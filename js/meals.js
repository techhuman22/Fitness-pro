/**
 * meals.js
 * - Preloads a set of Indian foods by category (name, kcal per serving, serving text)
 * - Allows adding items with servings to "Today's Meals"
 * - Calculates category-wise totals and grand total
 * - Supports adding custom foods
 * - Persists today's meals to sessionStorage
 */

const PRELOADED_FOODS = {
  breakfast: [
    { name: "Poha", kcal: 180, serving: "1 cup" },
    { name: "Upma", kcal: 220, serving: "1 cup" },
    { name: "Idli", kcal: 160, serving: "2 pcs" },
    { name: "Dosa", kcal: 180, serving: "1 medium" },
    { name: "Paratha (plain)", kcal: 260, serving: "1 medium" },
    { name: "Aloo Paratha", kcal: 300, serving: "1 medium" },
    { name: "Sprouts Salad", kcal: 140, serving: "1 bowl" },
    { name: "Oat Porridge", kcal: 200, serving: "1 cup" },
    { name: "Chilla", kcal: 180, serving: "2 pcs" },
    { name: "Tea + 2 biscuits", kcal: 140, serving: "1 cup + 2 biscuits" }
  ],

  lunch: [
    { name: "Chapati", kcal: 200, serving: "2 pcs" },
    { name: "Rice (boiled)", kcal: 210, serving: "1 cup" },
    { name: "Dal", kcal: 180, serving: "1 cup" },
    { name: "Paneer Curry", kcal: 280, serving: "1 cup" },
    { name: "Mix Vegetable", kcal: 180, serving: "1 cup" },
    { name: "Chicken Curry", kcal: 300, serving: "1 cup" },
    { name: "Fish Curry", kcal: 260, serving: "1 cup" },
    { name: "Rajma", kcal: 270, serving: "1 cup" },
    { name: "Chole", kcal: 280, serving: "1 cup" },
    { name: "Curd", kcal: 90, serving: "1 cup" }
  ],

  dinner: [
    { name: "Chapati", kcal: 200, serving: "2 pcs" },
    { name: "Khichdi", kcal: 210, serving: "1 cup" },
    { name: "Dal", kcal: 180, serving: "1 cup" },
    { name: "Paneer Bhurji", kcal: 290, serving: "1 cup" },
    { name: "Omelette (2 eggs)", kcal: 180, serving: "2 eggs" },
    { name: "Grilled Chicken", kcal: 280, serving: "100 g" },
    { name: "Vegetable Soup", kcal: 120, serving: "1 bowl" },
    { name: "Salad", kcal: 80, serving: "1 bowl" },
    { name: "Daliya", kcal: 220, serving: "1 cup" },
    { name: "Egg Curry", kcal: 230, serving: "2 eggs" }
  ],

  snacks: [
    { name: "Banana Chips (50g)", kcal: 270, serving: "50 g" },
    { name: "Sandwich (veg)", kcal: 250, serving: "1 medium" },
    { name: "Samosa", kcal: 250, serving: "1 pc" },
    { name: "Bhel Puri", kcal: 180, serving: "1 plate" },
    { name: "Peanut Chikki", kcal: 120, serving: "1 bar" },
    { name: "Chakli (3 pcs)", kcal: 150, serving: "3 pcs" },
    { name: "Popcorn (1 cup)", kcal: 60, serving: "1 cup" },
    { name: "Biscuits (3 pcs)", kcal: 100, serving: "3 pcs" },
    { name: "Kachori", kcal: 220, serving: "1 pc" },
    { name: "Cold Coffee (200ml)", kcal: 180, serving: "200 ml" }
  ],

  milk: [
    { name: "Milk (full)", kcal: 120, serving: "1 glass (200 ml)" },
    { name: "Buttermilk", kcal: 80, serving: "1 glass" },
    { name: "Paneer (100 g)", kcal: 260, serving: "100 g" },
    { name: "Cheese slice", kcal: 80, serving: "1 slice" },
    { name: "Curd", kcal: 90, serving: "1 cup" },
    { name: "Lassi (sweet)", kcal: 260, serving: "200 ml" },
    { name: "Milkshake", kcal: 250, serving: "200 ml" },
    { name: "Tea (with milk)", kcal: 60, serving: "1 cup" },
    { name: "Coffee (with milk)", kcal: 80, serving: "1 cup" },
    { name: "Ghee (1 tsp)", kcal: 45, serving: "1 tsp" }
  ],

  fruits: [
    { name: "Banana", kcal: 105, serving: "1 piece" },
    { name: "Apple", kcal: 95, serving: "1 medium" },
    { name: "Orange", kcal: 62, serving: "1 medium" },
    { name: "Mango (100g)", kcal: 60, serving: "100 g" },
    { name: "Grapes", kcal: 104, serving: "1 cup" },
    { name: "Guava", kcal: 68, serving: "1 piece" },
    { name: "Watermelon", kcal: 46, serving: "1 cup" },
    { name: "Papaya", kcal: 55, serving: "1 cup" },
    { name: "Pomegranate (1/2 cup)", kcal: 72, serving: "1/2 cup" },
    { name: "Dates (2 pcs)", kcal: 48, serving: "2 pcs" }
  ],

  eggs: [
    { name: "Boiled Eggs (2)", kcal: 140, serving: "2 eggs" },
    { name: "Omelette (2 eggs)", kcal: 180, serving: "2 eggs" },
    { name: "Scrambled Eggs (2)", kcal: 190, serving: "2 eggs" },
    { name: "Egg Curry (2 eggs)", kcal: 230, serving: "2 eggs" },
    { name: "Chicken Breast (100 g)", kcal: 165, serving: "100 g" },
    { name: "Grilled Chicken (100 g)", kcal: 280, serving: "100 g" },
    { name: "Fish Fry (1 pc)", kcal: 220, serving: "1 pc" },
    { name: "Paneer Tikka (100 g)", kcal: 250, serving: "100 g" },
    { name: "Soya Chunks (50 g)", kcal: 150, serving: "50 g" },
    { name: "Lentils Mix (1 cup)", kcal: 190, serving: "1 cup" }
  ]
};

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

const foodRowTpl = document.getElementById('foodRowTpl');

// utilities
function id() { return 'm' + Math.random().toString(36).slice(2,9); }
function fmt(n){ return Math.round(n); }

/* Render available foods for chosen category and search term */
function renderFoodList(){
  const cat = categorySelect.value;
  const q = (searchFood.value || '').trim().toLowerCase();
  const arr = (PRELOADED_FOODS[cat] || []).filter(it => it.name.toLowerCase().includes(q));
  foodList.innerHTML = '';

  if(arr.length === 0){
    foodList.innerHTML = `<div class="small muted">No items</div>`;
    return;
  }

  arr.forEach(item => {
    const node = foodRowTpl.content.cloneNode(true);
    const el = node.querySelector('.food-row');
    el.querySelector('.food-name').textContent = item.name;
    el.querySelector('.food-serv').textContent = `${item.serving} • ${item.kcal} kcal/serving`;
    const servingsInput = el.querySelector('.servingsInput');
    servingsInput.value = 1;
    const kcalEl = el.querySelector('.kcal');
    kcalEl.textContent = `${item.kcal} kcal`;
    const addBtn = el.querySelector('.addFoodBtn');

    // update kcal when servings changes
    servingsInput.addEventListener('input', () => {
      const s = Number(servingsInput.value) || 0;
      kcalEl.textContent = `${fmt(item.kcal * s)} kcal`;
    });

    // add to today's meals
    addBtn.addEventListener('click', () => {
      const servings = Number(servingsInput.value) || 0;
      if(servings <= 0){
        alert('Servings must be > 0');
        return;
      }
      const now = new Date();
      const todayDate = now.toISOString().slice(0, 10); // YYYY-MM-DD format
      const timestamp = now.toISOString(); // Full timestamp for precise tracking
      const meal = {
        id: id(),
        name: item.name,
        kcalPerServing: item.kcal,
        servingText: item.serving,
        servings: servings,
        category: categorySelect.value,
        totalKcal: item.kcal * servings,
        date: todayDate, // Date for graph connectivity (YYYY-MM-DD)
        timestamp: timestamp // Full timestamp for time tracking
      };
      todayMeals.unshift(meal);
      persistMeals();
      renderTodayMeals();
      
      // Trigger event for insights page to refresh (if open)
      window.dispatchEvent(new CustomEvent('ftDataUpdated'));
    });

    foodList.appendChild(node);
  });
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
categorySelect.addEventListener('change', renderFoodList);
searchFood.addEventListener('input', () => {
  // debounce quick search
  if(window._meals_search_timer) clearTimeout(window._meals_search_timer);
  window._meals_search_timer = setTimeout(renderFoodList, 180);
});

// Search button
const searchBtn = document.getElementById('searchBtn');
if(searchBtn){
  searchBtn.addEventListener('click', () => {
    renderFoodList();
  });
  // Also trigger on Enter key in search input
  searchFood.addEventListener('keypress', (e) => {
    if(e.key === 'Enter'){
      renderFoodList();
    }
  });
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

  // Add to preloaded list (so it shows in the list immediately)
  PRELOADED_FOODS[cat].unshift({ name, kcal, serving: serv });

  // clear inputs
  customName.value = '';
  customKcal.value = '';
  customServ.value = '';

  // refresh view to show custom item
  categorySelect.value = cat;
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
