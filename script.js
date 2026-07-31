// --- Death Note Attendance Chronicle Core Engine ---

let attendanceData = JSON.parse(localStorage.getItem('dn_attendance')) || {};
let targetPercentage = parseInt(localStorage.getItem('dn_target')) || 80;
let currentTheme = localStorage.getItem('dn_theme') || 'kira';
let currentNavDate = new Date();
let activeCalMode = 'present';

document.addEventListener('DOMContentLoaded', () => {
  // Apply saved theme profile
  switchTheme(currentTheme, false);
  const themeSelect = document.getElementById('theme-select');
  if (themeSelect) themeSelect.value = currentTheme;

  // Dismiss splash screen smoothly after load
  setTimeout(() => {
    const splash = document.getElementById('splash-screen');
    if (splash) {
      splash.classList.add('hidden');
      setTimeout(() => splash.remove(), 600);
    }
  }, 1600);

  updateDashboard();
  renderCalendar();
  updateStatsView();
});

// --- Fluid Tab Switching ---
function switchTab(tabId, event) {
  if (event) event.preventDefault();
  
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const targetView = document.getElementById(`${tabId}-view`);
  if (targetView) targetView.classList.add('active');

  if (event && event.currentTarget) {
    event.currentTarget.classList.add('active');
  }

  if (tabId === 'calendar') renderCalendar();
  if (tabId === 'stats') updateStatsView();
}

// --- Dynamic Theme Switching Engine ---
function switchTheme(themeName, showNotif = true) {
  currentTheme = themeName;
  localStorage.setItem('dn_theme', themeName);
  document.body.className = `theme-${themeName}`;
  if (showNotif) {
    showToast(`Intelligence Profile switched to ${themeName.toUpperCase()}`);
  }
}

// --- Attendance Transaction Handlers ---
function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function markAttendance(status) {
  const today = getTodayKey();
  attendanceData[today] = status;
  saveData();
  updateDashboard();
  showToast(`Fate recorded for Nayank: ${status.toUpperCase()}`);
}

function saveData() {
  localStorage.setItem('dn_attendance', JSON.stringify(attendanceData));
}

// --- Dashboard & Analytical Calculations ---
function updateDashboard() {
  let presentCount = 0;
  let absentCount = 0;
  let holidayCount = 0;
  let totalDays = 0;

  const keys = Object.keys(attendanceData);
  keys.forEach(date => {
    const status = attendanceData[date];
    if (status === 'holiday') {
      holidayCount++;
      return; 
    }
    totalDays++;
    if (status === 'present') presentCount++;
    else if (status === 'absent') absentCount++;
    else if (status === 'half') presentCount += 0.5;
  });

  const percentage = totalDays > 0 ? Math.round((presentCount / totalDays) * 100) : 0;

  document.getElementById('count-present').textContent = presentCount;
  document.getElementById('count-absent').textContent = absentCount;
  document.getElementById('count-holiday').textContent = holidayCount;
  document.getElementById('percentage-display').textContent = `${percentage}%`;

  const circle = document.getElementById('attendance-circle');
  if (circle) {
    circle.style.strokeDasharray = `${percentage}, 100`;
  }

  const predBox = document.getElementById('prediction-msg');
  if (predBox) {
    if (totalDays === 0) {
      predBox.textContent = "No pages written in the chronicle yet.";
    } else if (percentage >= targetPercentage) {
      predBox.textContent = `Target of ${targetPercentage}% secured. Justice prevails.`;
    } else {
      predBox.textContent = `Warning: Attendance below target threshold of ${targetPercentage}%.`;
    }
  }

  renderHistoryList(keys);
}

function renderHistoryList(keys) {
  const historyList = document.getElementById('history-list');
  if (!historyList) return;

  historyList.innerHTML = '';
  const sortedKeys = keys.sort().reverse().slice(0, 6); // Expanded recent transactions view

  if (sortedKeys.length === 0) {
    historyList.innerHTML = `<div class="glass-card" style="text-align:center; color:var(--text-muted); font-size:0.8rem; padding:1rem;">No recent chronicles found.</div>`;
    return;
  }

  sortedKeys.forEach(date => {
    const status = attendanceData[date];
    const card = document.createElement('div');
    card.className = 'history-card slide-up';
    card.innerHTML = `
      <div class="history-card-left">
        <h4>${formatDateString(date)}</h4>
        <p>${date}</p>
      </div>
      <span class="status-badge status-${status}">${status}</span>
    `;
    historyList.appendChild(card);
  });
}

function formatDateString(dateStr) {
  const options = { weekday: 'short', month: 'short', day: 'numeric' };
  return new Date(dateStr).toLocaleDateString('en-US', options);
}

// --- Interactive Calendar System ---
function setCalMode(status) {
  activeCalMode = status;
  document.querySelectorAll('.mode-chip').forEach(c => c.classList.remove('active-chip'));
  document.querySelector(`.mode-chip[data-status="${status}"]`).classList.add('active-chip');
}

function renderCalendar() {
  const grid = document.getElementById('days-grid');
  const monthYearLabel = document.getElementById('cal-month-year');
  if (!grid || !monthYearLabel) return;

  grid.innerHTML = '';
  const year = currentNavDate.getFullYear();
  const month = currentNavDate.getMonth();

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  monthYearLabel.textContent = `${monthNames[month]} ${year}`;

  const firstDayIndex = new Date(year, month, 1).getDay();
  const totalDaysInMonth = new Date(year, month + 1, 0).getDate();

  for (let i = 0; i < firstDayIndex; i++) {
    const emptyCell = document.createElement('div');
    emptyCell.className = 'day-cell empty';
    grid.appendChild(emptyCell);
  }

  for (let day = 1; day <= totalDaysInMonth; day++) {
    const cell = document.createElement('div');
    cell.className = 'day-cell';
    cell.textContent = day;

    const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    
    if (attendanceData[dateKey]) {
      cell.classList.add(`has-${attendanceData[dateKey]}`);
    }

    cell.onclick = () => {
      document.querySelectorAll('.day-cell').forEach(c => c.classList.remove('selected'));
      cell.classList.add('selected');
      
      attendanceData[dateKey] = activeCalMode;
      saveData();
      updateDashboard();
      renderCalendar();
      showToast(`Set ${dateKey} to ${activeCalMode}`);
    };

    grid.appendChild(cell);
  }
}

function changeMonth(direction) {
  currentNavDate.setMonth(currentNavDate.getMonth() + direction);
  renderCalendar();
}

// --- Analysis View & Render Graphs ---
function updateStatsView() {
  const keys = Object.keys(attendanceData);
  const total = keys.length;
  document.getElementById('stat-total').textContent = total;

  let presentCount = 0;
  let absentCount = 0;
  let halfCount = 0;
  let holidayCount = 0;

  keys.forEach(k => {
    const stat = attendanceData[k];
    if (stat === 'present') presentCount++;
    if (stat === 'absent') absentCount++;
    if (stat === 'half') halfCount++;
    if (stat === 'holiday') holidayCount++;
  });

  const effective = presentCount + (halfCount * 0.5);
  const effectiveTotal = Math.max(total - holidayCount, 1);
  const rate = Math.round((effective / effectiveTotal) * 100);
  document.getElementById('stat-rate').textContent = `${rate}%`;
  document.getElementById('stat-streak').textContent = presentCount;

  renderLineGraph(keys);
  renderBarGraph(presentCount, absentCount, holidayCount);
  renderPieChart(presentCount, absentCount, holidayCount);
}

function renderLineGraph(keys) {
  const container = document.getElementById('line-graph');
  if (!container) return;
  container.innerHTML = '';
  const recent = keys.slice(-7);
  recent.forEach(k => {
    const node = document.createElement('div');
    node.className = 'line-node';
    const status = attendanceData[k];
    node.style.height = status === 'present' ? '100%' : status === 'half' ? '50%' : '20%';
    container.appendChild(node);
  });
}

function renderBarGraph(p, a, h) {
  const container = document.getElementById('bar-graph');
  if (!container) return;
  container.innerHTML = `
    <div class="bar-node" style="height: ${Math.min(p * 10, 100)}%; background: var(--success);" title="Present"></div>
    <div class="bar-node" style="height: ${Math.min(a * 10, 100)}%; background: var(--danger);" title="Absent"></div>
    <div class="bar-node" style="height: ${Math.min(h * 10, 100)}%; background: var(--holiday);" title="Holiday"></div>
  `;
}

function renderPieChart(p, a, h) {
  const container = document.getElementById('pie-chart');
  if (!container) return;
  const total = Math.max(p + a + h, 1);
  container.innerHTML = `
    <div class="pie-segment" style="width: ${(p/total)*100}%; background: var(--success);"></div>
    <div class="pie-segment" style="width: ${(a/total)*100}%; background: var(--danger);"></div>
    <div class="pie-segment" style="width: ${(h/total)*100}%; background: var(--holiday);"></div>
  `;
}

// --- Settings, Backup & Reset ---
function updateTarget(select) {
  targetPercentage = parseInt(select.value);
  localStorage.setItem('dn_target', targetPercentage);
  updateDashboard();
  showToast(`Target updated to ${targetPercentage}%`);
}

function exportData() {
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(attendanceData, null, 2));
  const dlAnchor = document.createElement('a');
  dlAnchor.setAttribute("href", dataStr);
  dlAnchor.setAttribute("download", "nayank_attendance_chronicle.json");
  document.body.appendChild(dlAnchor);
  dlAnchor.click();
  dlAnchor.remove();
  showToast('Chronicle exported successfully');
}

function restoreData(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const parsed = JSON.parse(e.target.result);
      attendanceData = parsed;
      saveData();
      updateDashboard();
      renderCalendar();
      updateStatsView();
      showToast('Chronicle successfully restored from backup.');
    } catch (err) {
      showToast('Error restoring backup file.');
    }
  };
  reader.readAsText(file);
}

function resetAllData() {
  if (confirm("Are you sure you want to delete all records from the chronicle?")) {
    attendanceData = {};
    localStorage.removeItem('dn_attendance');
    updateDashboard();
    renderCalendar();
    updateStatsView();
    showToast('All records deleted.');
  }
}

// --- Toast System ---
function showToast(message) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 2400);
}