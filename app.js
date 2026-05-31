/**
 * FreshKeep - Premium Expiry Tracker Logic
 * Created by ©︎yumis2003-ops. All rights reserved.
 * 
 * Strict instruction: Do not include any prohibited brand names anywhere in the code.
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- DOM Elements ---
  const addItemForm = document.getElementById('add-item-form');
  const itemNameInput = document.getElementById('item-name');
  const itemCategoryInput = document.getElementById('item-category');
  const itemExpiryInput = document.getElementById('item-expiry');
  const itemMemoInput = document.getElementById('item-memo');
  
  const searchInput = document.getElementById('search-input');
  const categoryTabs = document.getElementById('category-tabs');
  const sortSelect = document.getElementById('sort-select');
  
  const itemsGrid = document.getElementById('items-grid');
  const emptyState = document.getElementById('empty-state');
  const filteredCountEl = document.getElementById('filtered-count');
  
  // Dashboard elements
  const statTotalEl = document.getElementById('stat-total');
  const statUrgentEl = document.getElementById('stat-urgent');
  const statExpiredEl = document.getElementById('stat-expired');
  const globalAlertBanner = document.getElementById('global-alert-banner');
  const globalAlertText = document.getElementById('global-alert-text');
  const clearAllExpiredBtn = document.getElementById('clear-all-expired-btn');

  // --- Date Setup ---
  // Set default expiry date to tomorrow to make input convenient
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];
  itemExpiryInput.value = tomorrowStr;
  itemExpiryInput.min = new Date().toISOString().split('T')[0]; // Can't select dates way in the past for new registration easily but allows flexibility

  // --- Initial Data Setup ---
  let items = [];
  
  // High quality sample data to show the premium colors instantly on first run
  const getSampleData = () => {
    const today = new Date();
    
    const d1 = new Date();
    d1.setDate(today.getDate() - 1); // Yesterday (Expired)
    const dateExpired = d1.toISOString().split('T')[0];

    const d2 = new Date();
    d2.setDate(today.getDate() + 2); // 2 Days left (Urgent Warning)
    const dateUrgent = d2.toISOString().split('T')[0];

    const d3 = new Date();
    d3.setDate(today.getDate() + 30); // 30 Days left (Safe Success)
    const dateSafe = d3.toISOString().split('T')[0];

    return [
      {
        id: 'sample-1',
        name: '特濃牛乳 1L',
        category: 'food',
        expiryDate: dateUrgent,
        memo: '冷蔵庫のドアポケット',
        createdAt: Date.now() - 30000
      },
      {
        id: 'sample-2',
        name: '手づくり絹ごし豆腐',
        category: 'food',
        expiryDate: dateExpired,
        memo: '冷蔵庫の奥（早めに消費）',
        createdAt: Date.now() - 20000
      },
      {
        id: 'sample-3',
        name: 'BOXティッシュ 5個パック',
        category: 'daily',
        expiryDate: dateSafe,
        memo: '洗面台下の戸棚ストック',
        createdAt: Date.now() - 10000
      }
    ];
  };

  // Load items from localStorage or use samples
  const loadItems = () => {
    const stored = localStorage.getItem('freshkeep_items');
    if (stored) {
      try {
        items = JSON.parse(stored);
      } catch (e) {
        console.error('Failed to parse stored items, loading samples...', e);
        items = getSampleData();
        saveItems();
      }
    } else {
      // First time loading: set sample items to showcase premium aesthetics
      items = getSampleData();
      saveItems();
    }
  };

  // Save items to localStorage
  const saveItems = () => {
    localStorage.setItem('freshkeep_items', JSON.stringify(items));
  };

  // --- Expiry Calculations ---
  // Helper to calculate days remaining accurately relative to start of day
  const getDaysLeft = (expiryDateStr) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset time to start of today
    
    const expiry = new Date(expiryDateStr);
    expiry.setHours(0, 0, 0, 0); // Reset time to start of expiry day
    
    const diffTime = expiry.getTime() - today.getTime();
    // Return relative days. ceil handles rounding fractions correctly
    return Math.round(diffTime / (1000 * 60 * 60 * 24));
  };

  // Classify expiry status
  const getExpiryStatus = (daysLeft) => {
    if (daysLeft < 0) return 'expired';
    if (daysLeft <= 3) return 'warning';
    return 'safe';
  };

  // Get status localized name and label
  const getDaysLeftText = (daysLeft) => {
    if (daysLeft < 0) {
      return `期限切れ (${Math.abs(daysLeft)}日超過)`;
    } else if (daysLeft === 0) {
      return '本日消費期限！';
    } else {
      return `あと ${daysLeft} 日`;
    }
  };

  // Localized Category Name
  const getCategoryLabel = (category) => {
    switch (category) {
      case 'food': return '食材 / 食品';
      case 'daily': return '日用品';
      default: return 'その他';
    }
  };

  // --- Rendering UI ---
  
  // Render Dashboard statistics
  const updateDashboard = () => {
    const total = items.length;
    let urgentCount = 0;
    let expiredCount = 0;

    items.forEach(item => {
      const daysLeft = getDaysLeft(item.expiryDate);
      if (daysLeft < 0) {
        expiredCount++;
      } else if (daysLeft <= 3) {
        urgentCount++;
      }
    });

    // Update numbers
    statTotalEl.textContent = total;
    statUrgentEl.textContent = urgentCount;
    statExpiredEl.textContent = expiredCount;

    // Global Top Banner alert control
    if (expiredCount > 0 || urgentCount > 0) {
      globalAlertBanner.classList.remove('hidden');
      let message = 'アラート：';
      if (expiredCount > 0) {
        message += `期限切れのアイテムが ${expiredCount} 件あります！ `;
      }
      if (urgentCount > 0) {
        message += `期限間近 (3日以内) のアイテムが ${urgentCount} 件あります！`;
      }
      globalAlertText.textContent = message;
    } else {
      globalAlertBanner.classList.add('hidden');
    }

    // Toggle mass-delete expired button
    if (expiredCount > 0) {
      clearAllExpiredBtn.classList.remove('hidden');
    } else {
      clearAllExpiredBtn.classList.add('hidden');
    }
  };

  // Render main stock list
  const renderList = () => {
    // 1. Get current search & filters
    const searchQuery = searchInput.value.toLowerCase().trim();
    const activeTab = categoryTabs.querySelector('.category-tab-active');
    const selectedCategory = activeTab ? activeTab.getAttribute('data-category') : 'all';
    const currentSort = sortSelect.value;

    // 2. Filter list
    let filtered = items.filter(item => {
      // Category filter
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }
      // Search text filter
      if (searchQuery) {
        const matchesName = item.name.toLowerCase().includes(searchQuery);
        const matchesMemo = item.memo.toLowerCase().includes(searchQuery);
        const matchesCat = getCategoryLabel(item.category).toLowerCase().includes(searchQuery);
        return matchesName || matchesMemo || matchesCat;
      }
      return true;
    });

    // 3. Sort list
    filtered.sort((a, b) => {
      if (currentSort === 'expiry-asc') {
        return getDaysLeft(a.expiryDate) - getDaysLeft(b.expiryDate);
      }
      if (currentSort === 'expiry-desc') {
        return getDaysLeft(b.expiryDate) - getDaysLeft(a.expiryDate);
      }
      if (currentSort === 'created-desc') {
        return b.createdAt - a.createdAt;
      }
      if (currentSort === 'name-asc') {
        return a.name.localeCompare(b.name, 'ja');
      }
      return 0;
    });

    // Update list count
    filteredCountEl.textContent = filtered.length;

    // 4. Draw Cards
    // Clear list but preserve empty state
    const cardElements = itemsGrid.querySelectorAll('.item-card');
    cardElements.forEach(card => card.remove());

    if (filtered.length === 0) {
      emptyState.style.display = 'flex';
      return;
    }

    emptyState.style.display = 'none';

    filtered.forEach(item => {
      const daysLeft = getDaysLeft(item.expiryDate);
      const status = getExpiryStatus(daysLeft);
      const statusText = getDaysLeftText(daysLeft);
      const categoryLabel = getCategoryLabel(item.category);

      const card = document.createElement('div');
      card.className = `item-card ${status}`;
      card.setAttribute('data-id', item.id);

      // Construct item structure with high fidelity premium markup
      card.innerHTML = `
        <div class="item-main-details">
          <div class="item-title-row">
            <span class="item-name">${escapeHtml(item.name)}</span>
            <span class="item-category-tag">${categoryLabel}</span>
          </div>
          ${item.memo ? `<div class="item-memo">${escapeHtml(item.memo)}</div>` : ''}
          <div class="item-expiry-row">
            <span class="material-symbols-outlined" style="font-size: 16px; color: var(--color-muted);">calendar_today</span>
            <span>期限: <strong class="item-expiry-date">${item.expiryDate}</strong></span>
          </div>
        </div>
        <div class="item-status-panel">
          <span class="days-left-badge">${statusText}</span>
          <div class="item-actions">
            <button class="action-btn-circular delete" title="このアイテムを削除" data-action="delete">
              <span class="material-symbols-outlined action-icon">delete</span>
            </button>
          </div>
        </div>
      `;

      // Event listener for card deletion inside container
      const deleteBtn = card.querySelector('[data-action="delete"]');
      deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteItem(item.id);
      });

      itemsGrid.appendChild(card);
    });
  };

  // Escape HTML to prevent XSS issues when custom input is rendered
  const escapeHtml = (str) => {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  };

  // --- Database Logic (CRUD) ---

  // Add Item Action
  const addItem = (name, category, expiryDate, memo) => {
    const newItem = {
      id: 'item-' + Date.now().toString(36) + Math.random().toString(36).substring(2, 7),
      name,
      category,
      expiryDate,
      memo,
      createdAt: Date.now()
    };

    items.push(newItem);
    saveItems();
    updateDashboard();
    renderList();
  };

  // Delete Item Action
  const deleteItem = (id) => {
    // Add visual fadeout before actual array manipulation for premium feel
    const card = itemsGrid.querySelector(`[data-id="${id}"]`);
    if (card) {
      card.style.opacity = '0';
      card.style.transform = 'scale(0.95)';
      card.style.transition = 'all 0.25s ease-out';
      
      setTimeout(() => {
        items = items.filter(item => item.id !== id);
        saveItems();
        updateDashboard();
        renderList();
      }, 250);
    } else {
      items = items.filter(item => item.id !== id);
      saveItems();
      updateDashboard();
      renderList();
    }
  };

  // Clear all items that have expired (daysLeft < 0)
  const clearAllExpired = () => {
    const expiredCount = items.filter(item => getDaysLeft(item.expiryDate) < 0).length;
    if (expiredCount === 0) return;

    if (confirm(`本当に期限が切れている ${expiredCount} 件のアイテムを一括削除しますか？`)) {
      // Find all elements to animate
      items.forEach(item => {
        if (getDaysLeft(item.expiryDate) < 0) {
          const card = itemsGrid.querySelector(`[data-id="${item.id}"]`);
          if (card) {
            card.style.opacity = '0';
            card.style.transform = 'scale(0.95)';
            card.style.transition = 'all 0.25s ease-out';
          }
        }
      });

      setTimeout(() => {
        items = items.filter(item => getDaysLeft(item.expiryDate) >= 0);
        saveItems();
        updateDashboard();
        renderList();
      }, 250);
    }
  };

  // --- Event Listeners ---

  // Form Submission
  addItemForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const name = itemNameInput.value.trim();
    const category = itemCategoryInput.value;
    const expiry = itemExpiryInput.value;
    const memo = itemMemoInput.value.trim();

    if (!name || !category || !expiry) {
      return;
    }

    addItem(name, category, expiry, memo);

    // Form resetting & visual polishing
    itemNameInput.value = '';
    itemMemoInput.value = '';
    
    // Set expiry back to tomorrow
    itemExpiryInput.value = tomorrowStr;
    
    // Focus back on first element for easy continuous entries
    itemNameInput.focus();
  });

  // Filter Category Tab Clicks
  categoryTabs.addEventListener('click', (e) => {
    const tab = e.target.closest('button');
    if (!tab) return;

    // Toggle active classes
    const tabs = categoryTabs.querySelectorAll('button');
    tabs.forEach(t => {
      t.className = 'category-tab';
      t.setAttribute('aria-selected', 'false');
    });

    tab.className = 'category-tab-active';
    tab.setAttribute('aria-selected', 'true');

    renderList();
  });

  // Search input change (realtime)
  searchInput.addEventListener('input', () => {
    renderList();
  });

  // Sort option change
  sortSelect.addEventListener('change', () => {
    renderList();
  });

  // Mass clear expired items button click
  clearAllExpiredBtn.addEventListener('click', () => {
    clearAllExpired();
  });

  // --- Bootstrapping App ---
  loadItems();
  updateDashboard();
  renderList();
});
