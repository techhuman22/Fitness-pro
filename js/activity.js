// Simple Activity Log system (pure JS)

let activities = JSON.parse(sessionStorage.getItem("ft_activities") || "[]");

// DOM
const activityList = document.getElementById("activityList");
const modalOverlay = document.getElementById("modalOverlay");
const addActivityBtn = document.getElementById("addActivityBtn");
const cancelModalBtn = document.getElementById("cancelModalBtn");
const saveActivityBtn = document.getElementById("saveActivityBtn");

// Inputs
const actName = document.getElementById("actName");
const actDuration = document.getElementById("actDuration");
const actTime = document.getElementById("actTime");

// Filters
const filterBtns = document.querySelectorAll(".filter-btn");
let currentFilter = "all";

// Activity calorie rates per minute (for average 70kg person)
const ACTIVITY_RATES = {
  // High intensity
  running: 12,
  run: 12,
  jogging: 8,
  jog: 8,
  sprinting: 15,
  sprint: 15,
  hiit: 13,
  'high intensity interval training': 13,
  
  // Cardio
  cycling: 10,
  bike: 10,
  bicycle: 10,
  swimming: 11,
  swim: 11,
  basketball: 9,
  football: 9,
  soccer: 9,
  tennis: 8,
  badminton: 7,
  volleyball: 6,
  
  // Moderate
  walking: 4.5,
  walk: 4.5,
  hiking: 6,
  hike: 6,
  dancing: 7,
  dance: 7,
  aerobics: 7,
  zumba: 7,
  
  // Strength training
  gym: 7,
  'weight training': 7,
  'weight lifting': 7,
  lifting: 7,
  'strength training': 7,
  workout: 7,
  exercise: 6,
  
  // Low intensity
  yoga: 3.5,
  pilates: 4,
  stretching: 2.5,
  meditation: 1,
  
  // Default
  default: 6
};

// Time of day multipliers (temperature and metabolism effects)
const TIME_MULTIPLIERS = {
  morning: 1.1,    // Cooler temp, higher metabolism - burns 10% more
  afternoon: 1.0,  // Moderate temp - base rate
  evening: 0.95    // Cooler temp, lower metabolism - burns 5% less
};

/**
 * Calculate calories burned based on activity type, duration, and time of day
 * @param {string} activityName - Name of the activity
 * @param {number} durationMinutes - Duration in minutes
 * @param {string} timeOfDay - morning, afternoon, or evening
 * @returns {number} - Calculated calories burned
 */
function calculateCalories(activityName, durationMinutes, timeOfDay) {
  if (!activityName || !durationMinutes || durationMinutes <= 0) {
    return 0;
  }

  // Find matching activity rate (case-insensitive)
  const activityLower = activityName.toLowerCase().trim();
  let ratePerMinute = ACTIVITY_RATES.default;

  // Check for exact match or partial match
  for (const [key, rate] of Object.entries(ACTIVITY_RATES)) {
    if (key !== 'default' && activityLower.includes(key)) {
      ratePerMinute = rate;
      break;
    }
  }

  // Apply time of day multiplier
  const multiplier = TIME_MULTIPLIERS[timeOfDay] || 1.0;
  
  // Calculate total calories
  const baseCalories = ratePerMinute * durationMinutes;
  const totalCalories = Math.round(baseCalories * multiplier);

  return totalCalories;
}

// Open and close modal
addActivityBtn.onclick = () => {
  modalOverlay.style.display = "flex";
  // Reset form
  actName.value = "";
  actDuration.value = "";
  actTime.value = "";
  updateCaloriePreview();
};

cancelModalBtn.onclick = () => {
  const previewEl = document.getElementById("caloriePreview");
  if (previewEl) {
    previewEl.remove();
  }
  modalOverlay.style.display = "none";
};

// Update calorie preview
function updateCaloriePreview() {
  const name = actName.value.trim();
  const duration = parseInt(actDuration.value) || 0;
  const time = actTime.value;
  
  // Find or create calorie preview element
  let previewEl = document.getElementById("caloriePreview");
  
  if (duration > 0 && name && time) {
    const calories = calculateCalories(name, duration, time);
    
    // Find the rate for this activity
    const activityLower = name.toLowerCase().trim();
    let foundRate = ACTIVITY_RATES.default;
    for (const [key, rate] of Object.entries(ACTIVITY_RATES)) {
      if (key !== 'default' && activityLower.includes(key)) {
        foundRate = rate;
        break;
      }
    }
    
    if (!previewEl) {
      // Create preview element after the time select
      const timeSelect = actTime;
      previewEl = document.createElement("div");
      previewEl.id = "caloriePreview";
      previewEl.className = "calorie-preview";
      timeSelect.parentNode.insertBefore(previewEl, timeSelect.nextSibling);
    }
    
    previewEl.innerHTML = `<div style="color: #10b981; font-weight: 700; padding: 10px; background: rgba(16,185,129,0.12); border-radius: 8px; margin-top: 8px; border: 1px solid rgba(16,185,129,0.2);">
      Estimated Calories: <strong style="color: #10b981; font-size: 1.1em;">${calories} kcal</strong><br>
      <span style="font-size: 0.85em; color: rgba(255,255,255,0.7);">${duration} min × ${foundRate.toFixed(1)} cal/min × ${TIME_MULTIPLIERS[time]}x (${time})</span>
    </div>`;
  } else {
    if (previewEl) {
      previewEl.innerHTML = "";
    }
  }
}

// Add event listeners for live calorie calculation
actName.addEventListener("input", updateCaloriePreview);
actDuration.addEventListener("input", updateCaloriePreview);
actTime.addEventListener("change", updateCaloriePreview);

saveActivityBtn.onclick = () => {
  const name = actName.value.trim();
  const duration = parseInt(actDuration.value);
  const time = actTime.value;

  if (!name || !duration || duration <= 0 || !time) {
    alert("Please fill all fields.");
    return;
  }

  // Calculate calories automatically
  const calories = calculateCalories(name, duration, time);

  const now = new Date();
  const todayDate = now.toISOString().slice(0, 10); // YYYY-MM-DD format
  const timestamp = now.toISOString(); // Full timestamp for precise tracking
  activities.push({ 
    name, 
    duration, 
    calories, 
    time, 
    date: todayDate, // Date for graph connectivity (YYYY-MM-DD)
    timestamp: timestamp // Full timestamp for time tracking
  });
  sessionStorage.setItem("ft_activities", JSON.stringify(activities));

  actName.value = "";
  actDuration.value = "";
  actTime.value = "";

  // Remove calorie preview
  const previewEl = document.getElementById("caloriePreview");
  if (previewEl) {
    previewEl.remove();
  }

  modalOverlay.style.display = "none";
  renderActivities();
  
  // Trigger event for insights page to refresh (if open)
  window.dispatchEvent(new CustomEvent('ftDataUpdated'));
  
  // Show success feedback
  const originalText = saveActivityBtn.textContent;
  saveActivityBtn.textContent = 'Saved!';
  setTimeout(() => {
    saveActivityBtn.textContent = originalText;
  }, 1500);
};

// Render activity cards
function renderActivities() {
  activityList.innerHTML = "";

  const filtered = activities.filter(a => currentFilter === "all" || a.time === currentFilter);

  if (filtered.length === 0) {
    activityList.innerHTML = `<div class="muted">No activities found.</div>`;
    return;
  }

  filtered.forEach(a => {
    const div = document.createElement("div");
    div.className = "activity-card";
    div.innerHTML = `
      <div class="activity-title">${a.name}</div>
      <div class="activity-meta">${a.duration} min · ${a.calories} kcal · ${a.time}</div>
    `;
    activityList.appendChild(div);
  });
}

// Filter buttons
filterBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    filterBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");

    currentFilter = btn.dataset.filter;
    renderActivities();
  });
});

// Sticky nav
const topnav = document.getElementById("dashTopnav");
window.addEventListener("scroll", () => {
  if (window.scrollY > 8) topnav.classList.add("scrolled");
  else topnav.classList.remove("scrolled");
});

// Initial render
renderActivities();
