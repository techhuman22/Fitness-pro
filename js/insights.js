/**
 * insights.js
 * - Builds 7-day arrays for activity minutes and calories consumed
 * - Pulls from sessionStorage keys:
 *    - ft_activities  (array of {name,duration,calories,time,date?})
 *    - ft_today_meals_v1 (array of today's meals)
 *    - ft_wellness (object with steps, etc.)
 * - If entries include a `date` (YYYY-MM-DD or ISO) that will be used.
 * - Where historical data is missing, uses a conservative estimate and marks bars as estimated.
 * - Allows CSV download and Reset (clears relevant session keys).
 */

(function () {
  // session keys used in other pages
  const KEY_ACT = 'ft_activities';
  const KEY_MEALS = 'ft_today_meals_v1';
  const KEY_WELL = 'ft_wellness';

  // UI refs
  const activityChart = document.getElementById('activityChart');
  const caloriesChart = document.getElementById('caloriesChart');
  const downloadBtn = document.getElementById('downloadBtn');
  const resetBtn = document.getElementById('resetBtn');
  const refreshBtn = document.getElementById('refreshBtn');

  // helper: get last N days (labels + ISO date string)
  function lastNDays(n) {
    const days = [];
    const today = new Date();
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString(undefined, { weekday: 'short' });
      days.push({ date: iso, label });
    }
    return days;
  }

  // load raw session data
  function loadRaw() {
    let acts = [];
    try { acts = JSON.parse(sessionStorage.getItem(KEY_ACT) || '[]'); } catch(e){ acts = []; }
    let meals = [];
    try { meals = JSON.parse(sessionStorage.getItem(KEY_MEALS) || '[]'); } catch(e){ meals = []; }
    let well = null;
    try { well = JSON.parse(sessionStorage.getItem(KEY_WELL) || 'null'); } catch(e){ well = null; }

    return { acts, meals, well };
  }

  // normalize activity entries: ensure date present (YYYY-MM-DD)
  function normalizeActivities(acts) {
    return acts.map(a => {
      const item = Object.assign({}, a);
      if (!item.date) {
        // treat undated entries as "today"
        item.date = (new Date()).toISOString().slice(0,10);
      } else {
        // allow ISO or date-like strings
        item.date = (new Date(item.date)).toISOString().slice(0,10);
      }
      // ensure numeric duration
      item.duration = Number(item.duration) || 0;
      item.calories = Number(item.calories) || 0;
      return item;
    });
  }

  // compute daily sums for last 7 days
  function computeWeekly(raw) {
    const days = lastNDays(7); // array of {date,label}
    const acts = normalizeActivities(raw.acts || []);
    const meals = raw.meals || []; // today's list: array of objects with totalKcal

    // activity minutes per date (sum up all activities for each date)
    const actSums = {};
    acts.forEach(a => {
      const dateKey = a.date;
      if (!actSums[dateKey]) {
        actSums[dateKey] = 0;
      }
      actSums[dateKey] += (Number(a.duration) || 0);
    });

    // meals: group by date, summing calories for each date
    const mealSums = {};
    meals.forEach(m => {
      // Normalize date - use date field if present, otherwise assume today
      let date = (new Date()).toISOString().slice(0,10); // default to today
      if (m.date) {
        // Parse the date string to ensure it's in YYYY-MM-DD format
        try {
          const parsedDate = new Date(m.date);
          if (!isNaN(parsedDate.getTime())) {
            date = parsedDate.toISOString().slice(0,10);
          }
        } catch(e) {
          // If date parsing fails, use today
          date = (new Date()).toISOString().slice(0,10);
        }
      }
      
      if (!mealSums[date]) {
        mealSums[date] = 0;
      }
      mealSums[date] += (Number(m.totalKcal) || 0);
    });

    // attempt to use wellness steps as a hint for today's activity if activity minutes are 0
    // but we only use it to estimate previous days if needed
    const todayIso = (new Date()).toISOString().slice(0,10);
    const wellness = raw.well || null;
    const todaySteps = (wellness && wellness.steps) ? Number(wellness.steps) : 0;

    // Build week arrays
    const activityValues = [];
    const caloriesValues = [];
    const estimatedFlags = []; // true if the value was estimated

    // For estimation strategy: if there's at least one real point (e.g., today's actual), create reasonable estimates for past days as fractions
    const hasAnyRealActivity = Object.keys(actSums).length > 0;
    const hasAnyRealMeals = Object.keys(mealSums).length > 0;

    days.forEach(d => {
      const date = d.date;
      // actual values if present
      const actVal = actSums[date] || 0;
      const calVal = mealSums[date] || 0;
      let actIsEstimated = false;
      let calIsEstimated = false;
      let finalAct = actVal;
      let finalCal = calVal;

      // Activity estimation: if no data and we have today's activity or steps, estimate
      if (actVal === 0) {
        if (actSums[todayIso]) {
          // estimate based on today's ratio scaled by a decay factor
          const percent = estimateFactorForDay(date, todayIso);
          finalAct = Math.round((actSums[todayIso] || 0) * percent);
          actIsEstimated = true;
        } else if (todaySteps > 0) {
          // approximate active minutes from steps (1 active minute per ~100 steps)
          const estMinutes = Math.round(todaySteps / 100);
          const percent = estimateFactorForDay(date, todayIso);
          finalAct = Math.round(estMinutes * percent);
          actIsEstimated = true;
        } else {
          finalAct = 0;
          actIsEstimated = true;
        }
      }

      // Calories estimation: if day missing and today's meals available, scale
      if (calVal === 0) {
        if (mealSums[todayIso]) {
          const percent = estimateFactorForDay(date, todayIso);
          finalCal = Math.round((mealSums[todayIso] || 0) * percent);
          calIsEstimated = true;
        } else {
          finalCal = 0;
          calIsEstimated = true;
        }
      }

      activityValues.push({ date, label: d.label, value: finalAct, estimated: actIsEstimated });
      caloriesValues.push({ date, label: d.label, value: finalCal, estimated: calIsEstimated });
    });

    return { activityValues, caloriesValues };
  }

  // helper: produce an estimate factor for earlier days (closer days get higher factor)
  function estimateFactorForDay(dayIso, todayIso) {
    const day = new Date(dayIso);
    const today = new Date(todayIso);
    const diffDays = Math.round((today - day) / (1000 * 60 * 60 * 24));
    // diff 0 => 1, diff 1 => 0.85, diff 2 => 0.75, ... clamp to min 0.4
    const mapping = [1, 0.85, 0.75, 0.7, 0.6, 0.5, 0.45];
    return mapping[Math.min(diffDays, mapping.length - 1)];
  }

  // render chart given target element and values array
  function renderChart(targetEl, values, opts = { type: 'activity' }) {
    targetEl.innerHTML = '';
    targetEl.classList.remove('activity', 'calories');
    targetEl.classList.add(opts.type);

    const maxVal = Math.max(...values.map(v => v.value), 10);
    values.forEach(v => {
      const bar = document.createElement('div');
      bar.className = 'bar' + (v.estimated ? ' estimated' : '');
      // container
      const col = document.createElement('div');
      col.className = 'col';
      // fill element with height proportional to percentage of max (min 2%)
      const pct = (maxVal === 0) ? 0 : Math.max(2, Math.round((v.value / maxVal) * 100));
      const fill = document.createElement('span');
      fill.className = 'fill';
      fill.style.height = pct + '%';
      // value chip
      const valChip = document.createElement('div');
      valChip.className = 'val';
      valChip.textContent = (v.value) + (opts.type === 'activity' ? ' min' : ' kcal');
      // day label
      const lab = document.createElement('div');
      lab.className = 'day';
      lab.textContent = v.label;

      // tooltip via title
      const titleText = `${v.label} — ${v.date}: ${v.value} ${opts.type === 'activity' ? 'minutes' : 'kcal'}${v.estimated ? ' (estimated)' : ''}`;
      bar.title = titleText;

      col.appendChild(fill);
      col.appendChild(valChip);
      bar.appendChild(col);
      bar.appendChild(lab);

      targetEl.appendChild(bar);
    });
  }

  // prepare CSV rows and trigger download
  function downloadCSV(activityArr, caloriesArr) {
    // activityArr & caloriesArr share same dates and order
    const rows = [];
    rows.push(['date','day','activity_minutes','calories_consumed','activity_estimated','calories_estimated']);
    for (let i=0;i<activityArr.length;i++){
      const a = activityArr[i];
      const c = caloriesArr[i];
      rows.push([a.date, a.label, a.value, c.value, a.estimated ? '1' : '0', c.estimated ? '1' : '0']);
    }
    const csv = rows.map(r => r.map(cell => `"${String(cell).replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const today = new Date().toISOString().slice(0,10);
    a.download = `fittrack_summary_${today}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // Reset session data used by the app
  function resetDashboard() {
    if (!confirm('This will clear session data for the dashboard (activities, meals, wellness). Continue?')) return;
    try {
      sessionStorage.removeItem(KEY_ACT);
      sessionStorage.removeItem(KEY_MEALS);
      sessionStorage.removeItem(KEY_WELL);
    } catch(e){ /* ignore */ }
    location.reload();
  }

  // main render pipeline
  function renderAll() {
    const raw = loadRaw();
    const weekly = computeWeekly(raw);
    renderChart(activityChart, weekly.activityValues, { type: 'activity' });
    renderChart(caloriesChart, weekly.caloriesValues, { type: 'calories' });

    // wire download
    downloadBtn.onclick = () => downloadCSV(weekly.activityValues, weekly.caloriesValues);
    resetBtn.onclick = resetDashboard;
    
    // Wire refresh button
    if (refreshBtn) {
      refreshBtn.onclick = () => {
        refreshBtn.textContent = 'Refreshing...';
        refreshBtn.disabled = true;
        setTimeout(() => {
          renderAll();
          refreshBtn.textContent = '🔄 Refresh';
          refreshBtn.disabled = false;
          // Show brief success indicator
          const originalBg = refreshBtn.style.background;
          refreshBtn.style.background = 'linear-gradient(180deg, var(--accent), #059669)';
          setTimeout(() => {
            refreshBtn.style.background = originalBg;
          }, 500);
        }, 200);
      };
    }
    
    // Store current weekly data for refresh
    window._lastWeeklyData = weekly;
  }

  // Refresh function that can be called from other pages
  function refreshCharts() {
    renderAll();
  }

  // Auto-refresh when page becomes visible (user navigates back)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      // Page is now visible, refresh the charts
      setTimeout(() => {
        renderAll();
      }, 100);
    }
  });

  // Listen for storage events from other tabs/pages (optional enhancement)
  window.addEventListener('storage', (e) => {
    if (e.key === KEY_ACT || e.key === KEY_MEALS) {
      // Data changed in another tab, refresh
      renderAll();
    }
  });

  // Custom event listener for same-page updates
  window.addEventListener('ftDataUpdated', () => {
    renderAll();
  });

  // Make refresh function globally available
  window.ftRefreshInsights = refreshCharts;

  // run
  renderAll();

})();
