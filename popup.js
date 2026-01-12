const selectBtn = document.getElementById('selectBtn');
const historyList = document.getElementById('historyList');
const gearIcon = document.getElementById('gearIcon');
const dropdownMenu = document.getElementById('dropdownMenu');
const editPromptBtn = document.getElementById('editPromptBtn');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');
const defaultToggle = document.getElementById('defaultToggle');
const customToggle = document.getElementById('customToggle');
const customTooltip = document.getElementById('customTooltip');

// Settings view elements
const settingsView = document.getElementById('settingsView');
const backBtn = document.getElementById('backBtn');
const customPrompt = document.getElementById('customPrompt');
const savePromptBtn = document.getElementById('savePromptBtn');
const removePromptBtn = document.getElementById('removePromptBtn');

let savedPromptText = '';

const updateRemoveButtonState = () => {
  removePromptBtn.disabled = !savedPromptText;
};

const loadSettingsView = async () => {
  const { customPromptText = '' } = await chrome.storage.local.get(['customPromptText']);
  customPrompt.value = customPromptText;
  savedPromptText = customPromptText;
  updateRemoveButtonState();
};

backBtn.addEventListener('click', () => {
  const mainView = document.getElementById('mainView');
  settingsView.classList.add('hidden');
  mainView.classList.remove('hidden');
  loadSettings(); // Refresh main view settings
});

savePromptBtn.addEventListener('click', async () => {
  const promptText = customPrompt.value.trim();
  await chrome.storage.local.set({ customPromptText: promptText });
  savedPromptText = promptText;
  
  // If there's no custom prompt, disable the custom toggle
  if (!promptText) {
    await chrome.storage.local.set({ useCustom: false });
  }
  
  // Update remove button state immediately
  updateRemoveButtonState();
  
  const originalText = savePromptBtn.textContent;
  savePromptBtn.textContent = '✓ Saved!';
  savePromptBtn.style.background = '#10b981';
  setTimeout(() => {
    savePromptBtn.textContent = originalText;
    savePromptBtn.style.background = '';
  }, 1500);
});

removePromptBtn.addEventListener('click', async () => {
  customPrompt.value = '';
  await chrome.storage.local.set({ customPromptText: '', useCustom: false });
  savedPromptText = '';
  
  const originalText = removePromptBtn.textContent;
  removePromptBtn.textContent = '✓ Removed!';
  removePromptBtn.style.background = '#10b981';
  setTimeout(() => {
    removePromptBtn.textContent = originalText;
    removePromptBtn.style.background = '';
    updateRemoveButtonState();
  }, 1500);
});

const loadSettings = async () => {
  const result = await chrome.storage.local.get(['useDefault', 'useCustom', 'customPromptText']);
  const customPromptText = result.customPromptText || '';
  
  // If no preference is stored yet, default to useDefault = true
  let useDefault = result.useDefault;
  let useCustom = result.useCustom;
  
  if (useDefault === undefined && useCustom === undefined) {
    useDefault = true;
    useCustom = false;
    await chrome.storage.local.set({ useDefault: true, useCustom: false });
  }
  
  // Clear both toggles first
  defaultToggle.classList.remove('active');
  customToggle.classList.remove('active');
  
  // Set active state based on stored values
  if (useDefault) {
    defaultToggle.classList.add('active');
  }
  if (useCustom) {
    customToggle.classList.add('active');
  }
  
  // Enable/disable custom toggle based on whether custom prompt exists
  const customToggleRow = customToggle.closest('.toggle-row');
  
  if (customPromptText.trim()) {
    customToggle.classList.remove('disabled');
    if (customToggleRow) {
      customToggleRow.classList.remove('disabled');
    }
    if (customTooltip) {
      customTooltip.style.visibility = 'hidden';
    }
  } else {
    customToggle.classList.add('disabled');
    if (customToggleRow) {
      customToggleRow.classList.add('disabled');
    }
    customToggle.classList.remove('active');
    if (customTooltip) {
      customTooltip.style.visibility = 'visible';
    }
    // If custom was selected but there's no custom prompt, switch to default
    if (useCustom) {
      await chrome.storage.local.set({ useDefault: true, useCustom: false });
      defaultToggle.classList.add('active');
    }
  }
};

const loadHistory = async () => {
  const { history = [] } = await chrome.storage.local.get('history');
  
  if (history.length === 0) {
    historyList.innerHTML = '<div class="empty-state">No extractions yet</div>';
    return;
  }
  
  historyList.innerHTML = history.slice(0, 4).map((item, index) => `
    <div class="history-item" data-index="${index}">
      <div class="history-text">${item.text}</div>
      <div class="history-time">${new Date(item.timestamp).toLocaleString()}</div>
    </div>
  `).join('');
  
  document.querySelectorAll('.history-item').forEach(item => {
    item.addEventListener('click', async () => {
      const index = parseInt(item.dataset.index);
      const { history = [] } = await chrome.storage.local.get('history');
      const text = history[index].text;
      await navigator.clipboard.writeText(text);
      
      const originalText = item.innerHTML;
      item.innerHTML = '<div class="history-text" style="color: #10b981;">✓ Copied to clipboard!</div>';
      setTimeout(() => {
        item.innerHTML = originalText;
      }, 1500);
    });
  });
};

gearIcon.addEventListener('click', (e) => {
  e.stopPropagation();
  dropdownMenu.classList.toggle('active');
});

document.addEventListener('click', (e) => {
  if (!gearIcon.contains(e.target)) {
    dropdownMenu.classList.remove('active');
  }
});

editPromptBtn.addEventListener('click', () => {
  const mainView = document.getElementById('mainView');
  dropdownMenu.classList.remove('active');
  mainView.classList.add('hidden');
  settingsView.classList.remove('hidden');
  loadSettingsView();
});

defaultToggle.addEventListener('click', async () => {
  const isActive = !defaultToggle.classList.contains('active');
  
  if (isActive) {
    defaultToggle.classList.add('active');
    customToggle.classList.remove('active');
    await chrome.storage.local.set({ useDefault: true, useCustom: false });
  } else {
    defaultToggle.classList.remove('active');
    await chrome.storage.local.set({ useDefault: false });
  }
});

customToggle.addEventListener('click', async () => {
  if (customToggle.classList.contains('disabled')) return;
  
  const isActive = !customToggle.classList.contains('active');
  
  if (isActive) {
    customToggle.classList.add('active');
    defaultToggle.classList.remove('active');
    await chrome.storage.local.set({ useCustom: true, useDefault: false });
  } else {
    customToggle.classList.remove('active');
    await chrome.storage.local.set({ useCustom: false });
  }
});

// Listen for storage changes to update the custom toggle state
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.customPromptText) {
    loadSettings();
  }
});

clearHistoryBtn.addEventListener('click', async () => {
  await chrome.storage.local.set({ history: [] });
  dropdownMenu.classList.remove('active');
  loadHistory();
});

selectBtn.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ['content.js']
  });
  
  window.close();
});

loadSettings();
loadHistory();