/**
 * Core Timer & Interface Controller for Big Timer
 */

function initializeApp() {
  // --- DOM Elements ---
  const tabCountdown = document.getElementById('tabCountdown');
  const tabStopwatch = document.getElementById('tabStopwatch');
  const countdownConfigs = document.getElementById('countdownConfigs');
  const durationInput = document.getElementById('durationInput');
  const subjectSelect = document.getElementById('subjectSelect');
  const notesInput = document.getElementById('notesInput');
  
  const timerLabel = document.getElementById('timerLabel');
  const timerDigits = document.getElementById('timerDigits');
  const timerContainer = document.getElementById('timerContainer');
  
  const startBtn = document.getElementById('startBtn');
  const playPauseBtn = document.getElementById('playPauseBtn');
  const stopResetBtn = document.getElementById('stopResetBtn');
  const configPanel = document.getElementById('configPanel');
  
  const settingsBtn = document.getElementById('settingsBtn');
  const settingsModal = document.getElementById('settingsModal');
  const modalClose = document.getElementById('modalClose');
  const saveSettingsBtn = document.getElementById('saveSettingsBtn');
  const notionTokenInput = document.getElementById('notionTokenInput');
  const databaseIdInput = document.getElementById('databaseIdInput');
  const fetchDbsBtn = document.getElementById('fetchDbsBtn');
  const dbSelectGroup = document.getElementById('dbSelectGroup');
  const databaseSelect = document.getElementById('databaseSelect');
  
  const fullscreenBtn = document.getElementById('fullscreenBtn');
  const logList = document.getElementById('logList');
  const toast = document.getElementById('toast');
  const toastMessage = document.getElementById('toastMessage');
  const toastIcon = document.getElementById('toastIcon');
  
  const rocketWrapper = document.getElementById('rocketWrapper');
  const elonQuote = document.getElementById('elonQuote');
  const elonMorphContainer = document.getElementById('elonMorphContainer');

  // --- App State ---
  let timerMode = 'countdown'; // 'countdown' or 'stopwatch'
  let timerState = 'idle'; // 'idle', 'running', 'paused', 'overtime'
  let timeRemaining = 0; // seconds remaining (for countdown)
  let timeElapsed = 0; // seconds elapsed (for stopwatch/overtime)
  let totalDuration = 0; // target duration (seconds)
  let timerInterval = null;
  let currentSession = null;
  let flashCount = 0;
  let flashInterval = null;

  // --- Elon Musk & Space Quotes Data ---
  const SPACE_QUOTES = [
    "\"When something is important enough, you do it even if the odds are not in your favor.\"",
    "\"I would like to die on Mars. Just not on impact.\"",
    "\"Failure is an option here. If things are not failing, you are not innovating enough.\"",
    "\"I think fundamentally the future is vastly more exciting if we're a spacefaring civilization and a multiplanet species.\"",
    "\"Earth is the cradle of humanity, but you cannot stay in the cradle forever.\"",
    "\"Rockets are cool. There's no getting around that.\"",
    "\"For us to have a future that's exciting and inspiring, it has to be one where we're a space-bearing civilization.\"",
    "\"Honestly, if I never go to space, that will be okay. The point is to maximize the probable life span of humanity.\"",
    "\"Expand the scope and scale of human consciousness to understand what questions to ask.\"",
    "\"Persistence is very important. You should not give up unless you are forced to give up.\""
  ];

  let quoteInterval = null;

  // --- Initial Setup ---
  initSettings();
  loadLogs();
  resetTimerUI();
  initSpaceQuotes();

  // --- Tab Selection ---
  tabCountdown.addEventListener('click', () => {
    if (timerState !== 'idle') return;
    timerMode = 'countdown';
    tabCountdown.classList.add('active');
    tabStopwatch.classList.remove('active');
    countdownConfigs.style.display = 'block';
    resetTimerUI();
  });

  tabStopwatch.addEventListener('click', () => {
    if (timerState !== 'idle') return;
    timerMode = 'stopwatch';
    tabStopwatch.classList.add('active');
    tabCountdown.classList.remove('active');
    countdownConfigs.style.display = 'none';
    resetTimerUI();
  });

  // --- Timer Operations ---
  startBtn.addEventListener('click', startTimer);
  playPauseBtn.addEventListener('click', togglePlayPause);
  stopResetBtn.addEventListener('click', finishOrResetTimer);

  function resetTimerUI() {
    clearInterval(timerInterval);
    timerInterval = null;
    timerState = 'idle';
    timeElapsed = 0;
    
    // Stop flashing animations
    stopFlashing();
    document.body.classList.remove('flash-alert');
    timerDigits.classList.remove('timer-overtime');
    
    // Reset Rocket state
    if (rocketWrapper) {
      rocketWrapper.className = 'rocket-wrapper';
    }

    // Reset Hologram state
    if (elonMorphContainer) {
      elonMorphContainer.className = 'elon-morph-container';
    }

    if (timerMode === 'countdown') {
      const mins = parseInt(durationInput.value) || 25;
      timeRemaining = mins * 60;
      totalDuration = timeRemaining;
      timerDigits.textContent = formatTime(timeRemaining);
      timerLabel.textContent = 'Focus Duration';
      startBtn.textContent = 'Start Session';
    } else {
      timeRemaining = 0;
      timerDigits.textContent = '00:00';
      timerLabel.textContent = 'Stopwatch';
      startBtn.textContent = 'Start Stopwatch';
    }

    // Hide active timer controls, show config panel
    playPauseBtn.parentElement.style.display = 'none';
    startBtn.style.display = 'block';
  }

  function startTimer() {
    // Check if Notion is configured
    const token = localStorage.getItem('bigtimer_notion_token');
    const dbId = localStorage.getItem('bigtimer_database_id');
    if (!token || !dbId) {
      showToast('⚠️ Please configure Notion Settings first!', 'error');
      openSettingsModal();
      return;
    }

    // Setup active state variables
    timerState = 'running';
    startBtn.style.display = 'none';
    playPauseBtn.parentElement.style.display = 'flex';
    setPlayIcon(false); // Show pause icon

    // Launch Rocket!
    if (rocketWrapper) {
      rocketWrapper.classList.add('launching');
    }

    // Trigger Elon Morph Launch sequence
    if (elonMorphContainer) {
      elonMorphContainer.className = 'elon-morph-container';
      void elonMorphContainer.offsetWidth; // Force Reflow
      elonMorphContainer.classList.add('launching-sequence');
    }

    // Set up Session Info
    currentSession = {
      subject: subjectSelect.value,
      notes: notesInput.value.trim(),
      date: new Date().toISOString(),
      duration: 0 // Will accumulate
    };

    if (timerMode === 'countdown') {
      const mins = parseInt(durationInput.value) || 25;
      timeRemaining = mins * 60;
      totalDuration = timeRemaining;
      timerDigits.textContent = formatTime(timeRemaining);
      timerLabel.textContent = 'Studying: ' + currentSession.subject;
    } else {
      timeElapsed = 0;
      timerDigits.textContent = '00:00';
      timerLabel.textContent = 'Studying: ' + currentSession.subject;
    }

    timerInterval = setInterval(tick, 1000);
  }

  function tick() {
    if (timerState !== 'running' && timerState !== 'overtime') return;

    if (timerMode === 'countdown') {
      if (timerState === 'running') {
        timeRemaining--;
        currentSession.duration++;

        // Update digits
        timerDigits.textContent = formatTime(timeRemaining);

        // Visual flashing alerts logic
        checkFlashingAlerts(timeRemaining);

        if (timeRemaining <= 0) {
          timerState = 'overtime';
          timerLabel.textContent = 'Overtime!';
          timerDigits.classList.add('timer-overtime');
          stopFlashing(); // Stop interval flashing, start continuous
          document.body.classList.add('flash-alert');
          
          // Speed up thrusters for overtime!
          if (rocketWrapper) {
            rocketWrapper.classList.remove('launching');
            rocketWrapper.classList.add('timer-overtime-active');
          }
        }
      } else if (timerState === 'overtime') {
        // Count upwards during overtime
        timeElapsed++;
        currentSession.duration++;
        timerDigits.textContent = '+' + formatTime(timeElapsed);
      }
    } else {
      // Stopwatch Mode
      timeElapsed++;
      currentSession.duration++;
      timerDigits.textContent = formatTime(timeElapsed);
    }
  }

  function togglePlayPause() {
    if (timerState === 'running' || timerState === 'overtime') {
      // Pause
      const oldState = timerState;
      if (timerState === 'running') {
        timerState = 'paused';
      } else {
        timerState = 'overtime-paused';
      }
      clearInterval(timerInterval);
      setPlayIcon(true); // Show play icon
      stopFlashing();
      document.body.classList.remove('flash-alert');
      
      // Pause Rocket thrusters
      if (rocketWrapper) {
        rocketWrapper.classList.remove('launching');
        rocketWrapper.classList.remove('timer-overtime-active');
      }
    } else if (timerState === 'paused' || timerState === 'overtime-paused') {
      // Resume
      if (timerState === 'paused') {
        timerState = 'running';
        if (rocketWrapper) rocketWrapper.classList.add('launching');
      } else {
        timerState = 'overtime';
        document.body.classList.add('flash-alert'); // Resume flashing if overtime
        if (rocketWrapper) rocketWrapper.classList.add('timer-overtime-active');
      }
      setPlayIcon(false); // Show pause icon
      timerInterval = setInterval(tick, 1000);
    }
  }

  function setPlayIcon(isPlay) {
    const playIcon = playPauseBtn.querySelector('.play-icon');
    const pauseIcon = playPauseBtn.querySelector('.pause-icon');
    if (isPlay) {
      playIcon.style.display = 'block';
      pauseIcon.style.display = 'none';
      playPauseBtn.title = 'Play';
    } else {
      playIcon.style.display = 'none';
      pauseIcon.style.display = 'block';
      playPauseBtn.title = 'Pause';
    }
  }

  function finishOrResetTimer() {
    if (timerState === 'idle') return;

    const loggedDuration = currentSession.duration;
    
    // Save locally
    const sessionToLog = { ...currentSession };
    resetTimerUI();

    if (loggedDuration >= 10) { // Log sessions longer than 10 seconds
      saveSessionToLocal(sessionToLog);
      syncSession(sessionToLog);
    } else {
      showToast('ℹ️ Session too short to log (min 10s)', 'info');
    }
  }

  // --- Visual Flashing Cues ---
  function checkFlashingAlerts(secondsLeft) {
    // 2 minutes left (120s) -> 4 flashes
    if (secondsLeft === 120) {
      triggerFlash(4);
    }
    // 1 minute left (60s) -> 4 flashes
    else if (secondsLeft === 60) {
      triggerFlash(4);
    }
    // 30 seconds left (30s) -> continuous flashing
    else if (secondsLeft === 30) {
      triggerContinuousFlashing();
    }
  }

  function triggerFlash(count) {
    stopFlashing();
    flashCount = 0;
    const maxFlashes = count * 2; // On/Off is 2 steps
    flashInterval = setInterval(() => {
      document.body.classList.toggle('flash-alert');
      flashCount++;
      if (flashCount >= maxFlashes) {
        stopFlashing();
        document.body.classList.remove('flash-alert');
      }
    }, 500);
  }

  function triggerContinuousFlashing() {
    stopFlashing();
    document.body.classList.add('flash-alert');
  }

  function stopFlashing() {
    if (flashInterval) {
      clearInterval(flashInterval);
      flashInterval = null;
    }
  }

  // --- Helpers ---
  function formatTime(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    
    const mStr = String(m).padStart(2, '0');
    const sStr = String(s).padStart(2, '0');
    
    if (h > 0) {
      return `${h}:${mStr}:${sStr}`;
    }
    return `${mStr}:${sStr}`;
  }

  // --- Local Storage Logs Management ---
  function saveSessionToLocal(session) {
    const logs = JSON.parse(localStorage.getItem('bigtimer_logs') || '[]');
    session.id = Date.now().toString();
    session.syncStatus = 'pending';
    logs.unshift(session);
    localStorage.setItem('bigtimer_logs', JSON.stringify(logs));
    loadLogs();
  }

  function loadLogs() {
    let logs = [];
    try {
      logs = JSON.parse(localStorage.getItem('bigtimer_logs') || '[]');
      if (!Array.isArray(logs)) logs = [];
    } catch (e) {
      console.error('Error parsing logs from localStorage:', e);
      logs = [];
    }
    logList.innerHTML = '';

    if (logs.length === 0) {
      logList.innerHTML = `
        <div style="color: var(--text-secondary); text-align: center; padding: 20px; font-size: 0.9rem;">
          No sessions logged yet.
        </div>
      `;
      return;
    }

    logs.forEach(log => {
      if (!log) return;
      const duration = Number(log.duration) || 0;
      const minutes = (duration / 60).toFixed(1);
      
      let logDate = 'Unknown Date';
      try {
        if (log.date) {
          const parsedDate = new Date(log.date);
          if (!isNaN(parsedDate.getTime())) {
            logDate = parsedDate.toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            });
          }
        }
      } catch (e) {
        console.error('Error parsing date:', e);
      }

      const logItem = document.createElement('div');
      logItem.className = 'log-item';
      
      let syncClass = 'pending';
      let syncText = 'Syncing...';
      
      if (log.syncStatus === 'synced') {
        syncClass = 'synced';
        syncText = 'Synced';
      } else if (log.syncStatus === 'failed') {
        syncClass = 'failed';
        syncText = 'Retry Sync';
      }

      const subjectSafe = escapeHtml(log.subject || 'General Study');
      const notesSafe = escapeHtml(log.notes || '');

      logItem.innerHTML = `
        <div class="log-header">
          <span class="log-subject">${subjectSafe}</span>
          <span class="log-time">${minutes}m</span>
        </div>
        ${notesSafe ? `<div class="log-notes" title="${notesSafe}">${notesSafe}</div>` : ''}
        <div class="log-footer">
          <span style="font-size: 0.75rem; color: var(--text-secondary);">${logDate}</span>
          <span class="sync-status ${syncClass}" data-id="${log.id || ''}" style="cursor: ${log.syncStatus !== 'synced' ? 'pointer' : 'default'}">${syncText}</span>
        </div>
      `;

      // Wire up retry click if failed/pending
      const syncBtn = logItem.querySelector('.sync-status');
      if (syncBtn && log.syncStatus !== 'synced') {
        syncBtn.addEventListener('click', () => {
          syncBtn.textContent = 'Syncing...';
          syncBtn.className = 'sync-status pending';
          syncSession(log);
        });
      }

      logList.appendChild(logItem);
    });
  }

  async function syncSession(session) {
    try {
      showToast('🔄 Syncing session to Notion...', 'info');
      await API.syncToNotion(session);
      
      // Update local storage sync status
      updateSessionSyncStatus(session.id, 'synced');
      showToast('✅ Logged to Notion Database!', 'success');
    } catch (err) {
      updateSessionSyncStatus(session.id, 'failed');
      showToast('❌ Sync failed: ' + err.message, 'error');
    }
  }

  function updateSessionSyncStatus(id, status) {
    const logs = JSON.parse(localStorage.getItem('bigtimer_logs') || '[]');
    const logIdx = logs.findIndex(l => l.id === id);
    if (logIdx > -1) {
      logs[logIdx].syncStatus = status;
      localStorage.setItem('bigtimer_logs', JSON.stringify(logs));
      loadLogs();
    }
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // --- Settings Management ---
  function initSettings() {
    notionTokenInput.value = localStorage.getItem('bigtimer_notion_token') || '';
    databaseIdInput.value = localStorage.getItem('bigtimer_database_id') || '';
  }

  settingsBtn.addEventListener('click', openSettingsModal);
  modalClose.addEventListener('click', closeSettingsModal);
  
  settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) closeSettingsModal();
  });

  function openSettingsModal() {
    settingsModal.classList.add('active');
    // Hide DB select group by default until they fetch
    dbSelectGroup.style.display = 'none';
  }

  function closeSettingsModal() {
    settingsModal.classList.remove('active');
  }

  // Fetch Databases from Notion
  fetchDbsBtn.addEventListener('click', async () => {
    const token = notionTokenInput.value.trim();
    if (!token) {
      showToast('⚠️ Please enter your Integration Token first.', 'error');
      return;
    }

    fetchDbsBtn.textContent = 'Loading...';
    fetchDbsBtn.disabled = true;

    try {
      showToast('🔍 Searching shared Notion databases...', 'info');
      const databases = await API.fetchDatabases(token);

      databaseSelect.innerHTML = '';
      if (databases.length === 0) {
        showToast('⚠️ No databases found. Make sure your Notion database is shared with this integration.', 'error');
        dbSelectGroup.style.display = 'none';
        return;
      }

      databases.forEach(db => {
        const option = document.createElement('option');
        option.value = db.id;
        option.textContent = db.title;
        databaseSelect.appendChild(option);
      });

      dbSelectGroup.style.display = 'block';
      
      // Auto-select the first one and populate the manual ID field
      databaseIdInput.value = databases[0].id;
      showToast(`✅ Found ${databases.length} databases!`, 'success');
    } catch (err) {
      showToast('❌ Fetch failed: ' + err.message, 'error');
    } finally {
      fetchDbsBtn.textContent = 'Fetch';
      fetchDbsBtn.disabled = false;
    }
  });

  // When database dropdown changes, copy the ID to the manual input
  databaseSelect.addEventListener('change', () => {
    databaseIdInput.value = databaseSelect.value;
  });

  saveSettingsBtn.addEventListener('click', async () => {
    const token = notionTokenInput.value.trim();
    const dbId = databaseIdInput.value.trim();

    if (!token || !dbId) {
      showToast('⚠️ Please enter both the Token and Database ID.', 'error');
      return;
    }

    saveSettingsBtn.textContent = 'Saving & Connecting...';
    saveSettingsBtn.disabled = true;

    try {
      showToast('⚙️ Auto-configuring database columns...', 'info');
      await API.setupDatabase(token, dbId);
      
      localStorage.setItem('bigtimer_notion_token', token);
      localStorage.setItem('bigtimer_database_id', dbId);
      
      showToast('💾 Connected & Configured successfully!', 'success');
      closeSettingsModal();
      retryPendingSyncs();
    } catch (err) {
      console.warn('Database schema update warning:', err);
      // Still save as fallback
      localStorage.setItem('bigtimer_notion_token', token);
      localStorage.setItem('bigtimer_database_id', dbId);
      showToast('💾 Settings Saved (Columns need manual check)', 'info');
      closeSettingsModal();
      retryPendingSyncs();
    } finally {
      saveSettingsBtn.textContent = 'Save Settings & Connect';
      saveSettingsBtn.disabled = false;
    }
  });

  function retryPendingSyncs() {
    const logs = JSON.parse(localStorage.getItem('bigtimer_logs') || '[]');
    const pendingLogs = logs.filter(l => l.syncStatus !== 'synced');
    
    if (pendingLogs.length > 0) {
      showToast(`🔄 Attempting sync for ${pendingLogs.length} pending logs...`, 'info');
      pendingLogs.forEach(log => syncSession(log));
    }
  }

  // --- Fullscreen Toggle ---
  fullscreenBtn.addEventListener('click', toggleFullscreen);

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        document.body.classList.add('fullscreen-mode');
      }).catch(err => {
        // Fallback if requestFullscreen fails/denied
        document.body.classList.toggle('fullscreen-mode');
      });
    } else {
      document.exitFullscreen().then(() => {
        document.body.classList.remove('fullscreen-mode');
      }).catch(() => {
        document.body.classList.remove('fullscreen-mode');
      });
    }
  }

  // Listen to escape key or exit fullscreen button
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) {
      document.body.classList.remove('fullscreen-mode');
    }
  });

  // --- Custom Toast Notifications ---
  let toastTimeout = null;
  function showToast(message, type = 'success') {
    toastMessage.textContent = message;
    toast.className = 'toast show';
    
    if (type === 'success') {
      toast.classList.add('toast-success');
    } else if (type === 'error') {
      toast.classList.add('toast-error');
    } else {
      toast.classList.add('toast-info');
    }

    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toast.className = 'toast';
    }, 4000);
  }



  function initSpaceQuotes() {
    rotateQuote();
    quoteInterval = setInterval(rotateQuote, 25000); // Rotate every 25 seconds
  }

  function rotateQuote() {
    if (!elonQuote) return;
    elonQuote.style.opacity = 0;
    setTimeout(() => {
      const idx = Math.floor(Math.random() * SPACE_QUOTES.length);
      elonQuote.textContent = SPACE_QUOTES[idx];
      elonQuote.style.opacity = 1;
    }, 400);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp);
} else {
  initializeApp();
}
