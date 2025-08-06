// Page Checkpoint Extension - Popup Script
// Handles all popup UI interactions with proper async/await and error handling

class PopupManager {
  constructor() {
    this.currentTab = null;
    this.currentCheckpoint = null;
    this.allCheckpoints = [];
    this.allGroups = [];
    this.selectedColor = '#3b82f6';
    this.init();
  }

  async init() {
    try {
      // Initialize DOM elements
      this.initializeElements();
      
      // Set up event listeners
      this.setupEventListeners();
      
      // Load current tab information
      await this.loadCurrentTab();
      
      // Load checkpoint data
      await this.loadCheckpointData();
      
      // Load all checkpoints for the list
      await this.loadAllCheckpoints();
      
      // Load all groups
      await this.loadAllGroups();
      
    } catch (error) {
      console.error('Popup initialization error:', error);
      this.showNotification('Failed to initialize extension', 'error');
    }
  }

  initializeElements() {
    // Current page elements
    this.pageTitle = document.getElementById('pageTitle');
    this.pageUrl = document.getElementById('pageUrl');
    this.statusIndicator = document.getElementById('statusIndicator');
    this.statusText = document.getElementById('statusText');
    this.progressText = document.getElementById('progressText');
    this.progressBar = document.getElementById('progressBar');
    
    // Button elements
    this.saveBtn = document.getElementById('saveBtn');
    this.goToBtn = document.getElementById('goToBtn');
    this.clearAllBtn = document.getElementById('clearAllBtn');
    this.settingsBtn = document.getElementById('settingsBtn');
    
    // List elements
    this.checkpointList = document.getElementById('checkpointList');
    this.checkpointCount = document.getElementById('checkpointCount');
    
    // Group elements
    this.groupsList = document.getElementById('groupsList');
    this.createGroupBtn = document.getElementById('createGroupBtn');
    this.createGroupModal = document.getElementById('createGroupModal');
    this.createGroupForm = document.getElementById('createGroupForm');
    this.groupNameInput = document.getElementById('groupName');
    this.cancelGroupBtn = document.getElementById('cancelGroupBtn');
    
    // Notification element
    this.notification = document.getElementById('notification');
  }

  setupEventListeners() {
    this.saveBtn.addEventListener('click', () => this.saveCheckpoint());
    this.goToBtn.addEventListener('click', () => this.goToCheckpoint());
    this.clearAllBtn.addEventListener('click', () => this.clearAllCheckpoints());
    this.settingsBtn.addEventListener('click', () => this.openSettings());
    
    // Group-related event listeners
    this.createGroupBtn.addEventListener('click', () => this.showCreateGroupModal());
    this.cancelGroupBtn.addEventListener('click', () => this.hideCreateGroupModal());
    this.createGroupForm.addEventListener('submit', (e) => this.handleCreateGroup(e));
    
    // Color picker event listeners
    document.querySelectorAll('.color-option').forEach(option => {
      option.addEventListener('click', (e) => this.selectColor(e.target.dataset.color));
    });
    
    // Modal close on background click
    this.createGroupModal.addEventListener('click', (e) => {
      if (e.target === this.createGroupModal) {
        this.hideCreateGroupModal();
      }
    });
  }

  async loadCurrentTab() {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      
      if (!tabs[0]) {
        throw new Error('No active tab found');
      }

      this.currentTab = tabs[0];
      
      // Check if this is a valid web page
      if (!this.isValidWebPage(this.currentTab.url)) {
        this.disableExtension('Extension not available on this page');
        return;
      }

      // Update UI with current page info
      this.updateCurrentPageUI();
      
    } catch (error) {
      console.error('Error loading current tab:', error);
      this.disableExtension('Failed to load current page');
    }
  }

  async loadCheckpointData() {
    if (!this.currentTab || !this.isValidWebPage(this.currentTab.url)) {
      return;
    }

    try {
      const response = await chrome.runtime.sendMessage({
        action: 'getCheckpoint',
        url: this.currentTab.url
      });

      this.currentCheckpoint = response || null;
      this.updateCheckpointStatus();
      
    } catch (error) {
      console.error('Error loading checkpoint data:', error);
      this.showNotification('Failed to load checkpoint data', 'error');
    }
  }

  async loadAllCheckpoints() {
    try {
      const response = await chrome.runtime.sendMessage({
        action: 'getAllCheckpoints'
      });

      this.allCheckpoints = response || [];
      this.updateCheckpointList();
      
    } catch (error) {
      console.error('Error loading all checkpoints:', error);
      this.showNotification('Failed to load checkpoints', 'error');
    }
  }

  updateCurrentPageUI() {
    if (!this.currentTab) return;

    this.pageTitle.textContent = this.currentTab.title || 'Untitled Page';
    this.pageUrl.textContent = this.formatUrl(this.currentTab.url);
  }

  updateCheckpointStatus() {
    if (this.currentCheckpoint) {
      this.statusIndicator.classList.add('saved');
      this.statusText.textContent = `Saved ${this.formatTimestamp(this.currentCheckpoint.timestamp)} at ${Math.round(this.currentCheckpoint.scrollY)}px`;
      
      // Update reading progress
      if (this.currentCheckpoint.progressPercentage !== undefined) {
        this.progressText.textContent = `${Math.round(this.currentCheckpoint.progressPercentage)}%`;
        this.progressBar.style.width = `${this.currentCheckpoint.progressPercentage}%`;
      } else {
        this.progressText.textContent = '0%';
        this.progressBar.style.width = '0%';
      }
      
      this.goToBtn.disabled = false;
    } else {
      this.statusIndicator.classList.remove('saved');
      this.statusText.textContent = 'No checkpoint saved';
      this.progressText.textContent = '0%';
      this.progressBar.style.width = '0%';
      this.goToBtn.disabled = true;
    }
  }

  updateCheckpointList() {
    this.checkpointCount.textContent = this.allCheckpoints.length;

    if (this.allCheckpoints.length === 0) {
      this.checkpointList.innerHTML = `
        <div class="empty-state">
          <p>No checkpoints saved yet</p>
          <p style="font-size: 12px; margin-top: 4px;">Save your first checkpoint to get started!</p>
        </div>
      `;
      return;
    }

    // Limit to last 5 checkpoints for recent view
    const recentCheckpoints = this.allCheckpoints.slice(0, 5);
    
    const checkpointHTML = recentCheckpoints.map(checkpoint => {
      // Get progress percentage or default to 0
      const progressPercentage = checkpoint.progressPercentage !== undefined ?
        Math.round(checkpoint.progressPercentage) : 0;
      
      // Get group information
      const groupInfo = checkpoint.group ? `
        <div class="checkpoint-group-indicator">
          <div class="checkpoint-group-color" style="background-color: ${checkpoint.group.color};"></div>
          <span class="checkpoint-group-name">${this.escapeHtml(checkpoint.group.name)}</span>
        </div>
      ` : '';
      
      return `
        <div class="checkpoint-item" data-url="${checkpoint.url}">
          <div class="checkpoint-title">${this.escapeHtml(checkpoint.title)}</div>
          <div class="checkpoint-meta">
            <span>${this.formatTimestamp(checkpoint.timestamp)}</span>
            <div class="checkpoint-actions">
              <button class="btn-small btn-group" data-action="group" data-url="${checkpoint.url}">
                Group
              </button>
              <button class="btn-small btn-visit" data-action="visit" data-url="${checkpoint.url}">
                Visit
              </button>
              <button class="btn-small btn-delete" data-action="delete" data-url="${checkpoint.url}">
                Delete
              </button>
            </div>
          </div>
          ${groupInfo}
          <div class="reading-progress-bar">
            <div class="reading-progress-fill" style="width: ${progressPercentage}%"></div>
          </div>
          <div class="reading-progress-label">${progressPercentage}%</div>
        </div>
      `;
    }).join('');

    this.checkpointList.innerHTML = checkpointHTML;

    // Add event listeners to checkpoint actions
    this.checkpointList.addEventListener('click', (e) => {
      const action = e.target.dataset.action;
      const url = e.target.dataset.url;

      if (action === 'visit') {
        this.visitCheckpoint(url);
      } else if (action === 'delete') {
        this.deleteCheckpoint(url);
      } else if (action === 'group') {
        this.showGroupAssignmentMenu(url, e.target);
      }
    });
  }

  async saveCheckpoint() {
    if (!this.currentTab || !this.isValidWebPage(this.currentTab.url)) {
      this.showNotification('Cannot save checkpoint on this page', 'error');
      return;
    }

    try {
      this.saveBtn.disabled = true;
      this.saveBtn.innerHTML = '<span>⏳</span> Saving...';

      // Get current scroll position from content script
      const scrollResult = await chrome.scripting.executeScript({
        target: { tabId: this.currentTab.id },
        func: () => ({
          scrollY: window.scrollY,
          scrollHeight: document.documentElement.scrollHeight,
          clientHeight: document.documentElement.clientHeight
        })
      });

      if (!scrollResult || !scrollResult[0]) {
        throw new Error('Failed to get scroll position');
      }

      const scrollData = scrollResult[0].result;

      // Save checkpoint via background script
      const response = await chrome.runtime.sendMessage({
        action: 'saveCheckpoint',
        data: {
          url: this.currentTab.url,
          title: this.currentTab.title,
          scrollY: scrollData.scrollY,
          timestamp: Date.now(),
          scrollHeight: scrollData.scrollHeight,
          clientHeight: scrollData.clientHeight
        }
      });

      // Check if response exists before accessing properties
      if (response && response.success) {
        this.currentCheckpoint = response.checkpoint;
        this.updateCheckpointStatus();
        await this.loadAllCheckpoints();
        this.showNotification('Checkpoint saved successfully!');
      } else {
        throw new Error(response.error || 'Failed to save checkpoint');
      }

    } catch (error) {
      console.error('Error saving checkpoint:', error);
      this.showNotification('Failed to save checkpoint', 'error');
    } finally {
      this.saveBtn.disabled = false;
      this.saveBtn.innerHTML = '<span>💾</span> Save Checkpoint';
    }
  }

  async goToCheckpoint() {
    if (!this.currentCheckpoint) {
      this.showNotification('No checkpoint to go to', 'error');
      return;
    }

    try {
      // Send message to content script to scroll to position
      await chrome.tabs.sendMessage(this.currentTab.id, {
        action: 'scrollToPosition',
        scrollY: this.currentCheckpoint.scrollY
      });

      this.showNotification('Scrolled to checkpoint!');
      window.close(); // Close popup after successful navigation

    } catch (error) {
      console.error('Error going to checkpoint:', error);
      this.showNotification('Failed to go to checkpoint', 'error');
    }
  }

  async visitCheckpoint(url) {
    try {
      // Open the URL in a new tab
      await chrome.tabs.create({ url: url });
      window.close(); // Close popup after navigation

    } catch (error) {
      console.error('Error visiting checkpoint:', error);
      this.showNotification('Failed to visit checkpoint', 'error');
    }
  }

  async deleteCheckpoint(url) {
    try {
      const response = await chrome.runtime.sendMessage({
        action: 'deleteCheckpoint',
        url: url
      });

      if (response && response.success) {
        // If we deleted the current page's checkpoint, update status
        if (url === this.currentTab.url) {
          this.currentCheckpoint = null;
          this.updateCheckpointStatus();
        }

        await this.loadAllCheckpoints();
        await this.loadAllGroups(); // Refresh groups to update counts
        this.showNotification('Checkpoint deleted');
      } else {
        throw new Error(response.error || 'Failed to delete checkpoint');
      }

    } catch (error) {
      console.error('Error deleting checkpoint:', error);
      this.showNotification('Failed to delete checkpoint', 'error');
    }
  }

  async clearAllCheckpoints() {
    if (this.allCheckpoints.length === 0) {
      this.showNotification('No checkpoints to clear', 'error');
      return;
    }

    if (!confirm('Are you sure you want to delete all checkpoints? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await chrome.runtime.sendMessage({
        action: 'clearAllCheckpoints'
      });

      if (response && response.success) {
        this.currentCheckpoint = null;
        this.allCheckpoints = [];
        this.updateCheckpointStatus();
        this.updateCheckpointList();
        this.showNotification('All checkpoints cleared');
      } else {
        throw new Error(response.error || 'Failed to clear checkpoints');
      }

    } catch (error) {
      console.error('Error clearing checkpoints:', error);
      this.showNotification('Failed to clear checkpoints', 'error');
    }
  }

  openSettings() {
    // For now, just show a message. In a full implementation, 
    // this would open a settings page
    this.showNotification('Settings coming soon!');
  }

  isValidWebPage(url) {
    return url && (url.startsWith('http://') || url.startsWith('https://'));
  }

  disableExtension(message) {
    this.pageTitle.textContent = 'Page Checkpoint';
    this.pageUrl.textContent = message;
    this.statusText.textContent = 'Not available';
    this.saveBtn.disabled = true;
    this.goToBtn.disabled = true;
  }

  formatUrl(url) {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname + urlObj.pathname;
    } catch {
      return url;
    }
  }

  formatTimestamp(timestamp) {
    const now = Date.now();
    const diff = now - timestamp;
    
    if (diff < 60000) { // Less than 1 minute
      return 'Just now';
    } else if (diff < 3600000) { // Less than 1 hour
      return `${Math.floor(diff / 60000)}m ago`;
    } else if (diff < 86400000) { // Less than 1 day
      return `${Math.floor(diff / 3600000)}h ago`;
    } else {
      return new Date(timestamp).toLocaleDateString();
    }
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  showNotification(message, type = 'success') {
    this.notification.textContent = message;
    this.notification.className = `notification ${type} show`;
    
    setTimeout(() => {
      this.notification.classList.remove('show');
    }, 3000);
  }

  // Group management methods
  async loadAllGroups() {
    try {
      const response = await chrome.runtime.sendMessage({
        action: 'getAllGroups'
      });

      this.allGroups = response || [];
      await this.updateGroupsList();
      
    } catch (error) {
      console.error('Error loading all groups:', error);
      this.showNotification('Failed to load groups', 'error');
    }
  }

  toggleGroup(groupId) {
    const groupCheckpoints = document.querySelector(`.group-checkpoints[data-group-id="${groupId}"]`);
    const groupToggle = document.querySelector(`.group-toggle[data-group-id="${groupId}"]`);
    
    if (groupCheckpoints && groupToggle) {
      const isExpanded = groupCheckpoints.classList.contains('expanded');
      
      if (isExpanded) {
        groupCheckpoints.classList.remove('expanded');
        groupToggle.classList.remove('expanded');
        groupToggle.textContent = '▶';
      } else {
        groupCheckpoints.classList.add('expanded');
        groupToggle.classList.add('expanded');
        groupToggle.textContent = '▼';
      }
    }
  }

  async updateGroupsList() {
    if (this.allGroups.length === 0) {
      this.groupsList.innerHTML = `
        <div class="empty-state">
          <p style="font-size: 12px;">No groups created yet</p>
        </div>
      `;
      return;
    }

    let groupsHTML = '';
    
    for (const group of this.allGroups) {
      // Get checkpoints for this group
      const groupCheckpoints = this.allCheckpoints.filter(checkpoint =>
        checkpoint.groupId === group.id
      );
      
      const checkpointCount = groupCheckpoints.length;
      
      // Generate checkpoints HTML for this group
      let checkpointsHTML = '';
      if (checkpointCount === 0) {
        checkpointsHTML = '<div class="empty-group-state">No checkpoints in this group</div>';
      } else {
        checkpointsHTML = groupCheckpoints.map(checkpoint => {
          const progressPercentage = checkpoint.progressPercentage !== undefined ?
            Math.round(checkpoint.progressPercentage) : 0;
          
          return `
            <div class="group-checkpoint-item" data-url="${checkpoint.url}">
              <div class="group-checkpoint-title">${this.escapeHtml(checkpoint.title)}</div>
              <div class="group-checkpoint-meta">
                <span>${this.formatTimestamp(checkpoint.timestamp)}</span>
                <span>${Math.round(checkpoint.scrollY)}px</span>
              </div>
              <div class="group-checkpoint-progress">
                <div class="group-checkpoint-progress-fill" style="width: ${progressPercentage}%"></div>
              </div>
              <div class="group-checkpoint-actions">
                <button class="btn-small btn-visit" data-action="visit" data-url="${checkpoint.url}">
                  Visit
                </button>
                <button class="btn-small btn-delete" data-action="delete" data-url="${checkpoint.url}">
                  Delete
                </button>
              </div>
            </div>
          `;
        }).join('');
      }
      
      groupsHTML += `
        <div class="group-item" data-group-id="${group.id}">
          <div class="group-header" data-action="toggle-group" data-group-id="${group.id}">
            <div class="group-info">
              <span class="group-toggle" data-group-id="${group.id}">▶</span>
              <div class="group-color" style="background-color: ${group.color};"></div>
              <span class="group-name">${this.escapeHtml(group.name)}</span>
              <span class="group-count">(${checkpointCount})</span>
            </div>
            <div class="group-actions">
              <button class="btn-small btn-delete" data-action="delete-group" data-group-id="${group.id}" onclick="event.stopPropagation()">
                Delete
              </button>
            </div>
          </div>
          <div class="group-checkpoints" data-group-id="${group.id}">
            ${checkpointsHTML}
          </div>
        </div>
      `;
    }

    this.groupsList.innerHTML = groupsHTML;

    // Add event listeners to group actions
    this.groupsList.addEventListener('click', (e) => {
      // Find the element with data-action attribute (could be the target or a parent)
      const actionElement = e.target.closest('[data-action]');
      
      if (!actionElement) {
        return;
      }
      
      const action = actionElement.dataset.action;
      const groupId = actionElement.dataset.groupId;
      const url = actionElement.dataset.url;

      if (action === 'delete-group') {
        this.deleteGroup(groupId);
      } else if (action === 'toggle-group') {
        this.toggleGroup(groupId);
      } else if (action === 'visit') {
        this.visitCheckpoint(url);
      } else if (action === 'delete') {
        this.deleteCheckpoint(url);
      }
    });
  }

  showCreateGroupModal() {
    this.createGroupModal.classList.add('show');
    this.groupNameInput.focus();
  }

  hideCreateGroupModal() {
    this.createGroupModal.classList.remove('show');
    this.createGroupForm.reset();
    this.selectedColor = '#3b82f6';
    this.updateColorSelection();
  }

  selectColor(color) {
    this.selectedColor = color;
    this.updateColorSelection();
  }

  updateColorSelection() {
    document.querySelectorAll('.color-option').forEach(option => {
      if (option.dataset.color === this.selectedColor) {
        option.classList.add('selected');
      } else {
        option.classList.remove('selected');
      }
    });
  }

  async handleCreateGroup(e) {
    e.preventDefault();
    
    const groupName = this.groupNameInput.value.trim();
    if (!groupName) {
      this.showNotification('Please enter a group name', 'error');
      return;
    }

    try {
      const response = await chrome.runtime.sendMessage({
        action: 'createGroup',
        name: groupName,
        color: this.selectedColor
      });

      if (response && response.success) {
        await this.loadAllGroups();
        this.hideCreateGroupModal();
        this.showNotification('Group created successfully!');
      } else {
        throw new Error(response.error || 'Failed to create group');
      }

    } catch (error) {
      console.error('Error creating group:', error);
      this.showNotification('Failed to create group', 'error');
    }
  }

  async deleteGroup(groupId) {
    if (!confirm('Are you sure you want to delete this group? Checkpoints will be ungrouped.')) {
      return;
    }

    try {
      const response = await chrome.runtime.sendMessage({
        action: 'deleteGroup',
        groupId: groupId
      });

      if (response && response.success) {
        await this.loadAllCheckpoints(); // Refresh checkpoints first to get updated group info
        await this.loadAllGroups(); // Then refresh groups
        this.showNotification('Group deleted');
      } else {
        throw new Error(response.error || 'Failed to delete group');
      }

    } catch (error) {
      console.error('Error deleting group:', error);
      this.showNotification('Failed to delete group', 'error');
    }
  }


  showGroupAssignmentMenu(checkpointUrl, buttonElement) {
    // Create a simple context menu for group assignment
    const existingMenu = document.querySelector('.group-assignment-menu');
    if (existingMenu) {
      existingMenu.remove();
    }

    const menu = document.createElement('div');
    menu.className = 'group-assignment-menu';
    menu.style.cssText = `
      position: absolute;
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      z-index: 1000;
      min-width: 150px;
      max-height: 200px;
      overflow-y: auto;
    `;

    let menuHTML = '<div style="padding: 8px 0;">';
    
    if (this.allGroups.length === 0) {
      menuHTML += '<div style="padding: 8px 12px; color: #64748b; font-size: 12px;">No groups available</div>';
    } else {
      menuHTML += '<div style="padding: 4px 12px; color: #64748b; font-size: 11px; font-weight: 500;">Assign to group:</div>';
      this.allGroups.forEach(group => {
        menuHTML += `
          <div class="group-menu-item" data-group-id="${group.id}" data-checkpoint-url="${checkpointUrl}"
               style="padding: 6px 12px; cursor: pointer; display: flex; align-items: center; gap: 8px; font-size: 12px;">
            <div style="width: 10px; height: 10px; border-radius: 50%; background-color: ${group.color};"></div>
            ${this.escapeHtml(group.name)}
          </div>
        `;
      });
      
      menuHTML += '<hr style="margin: 4px 0; border: none; border-top: 1px solid #e2e8f0;">';
      menuHTML += `
        <div class="group-menu-item" data-group-id="" data-checkpoint-url="${checkpointUrl}"
             style="padding: 6px 12px; cursor: pointer; font-size: 12px; color: #ef4444;">
          Remove from group
        </div>
      `;
    }
    
    menuHTML += '</div>';
    menu.innerHTML = menuHTML;

    // Position the menu
    const rect = buttonElement.getBoundingClientRect();
    menu.style.left = `${rect.left}px`;
    menu.style.top = `${rect.bottom + 4}px`;

    document.body.appendChild(menu);

    // Add event listeners
    menu.addEventListener('click', async (e) => {
      const menuItem = e.target.closest('.group-menu-item');
      if (menuItem) {
        const groupId = menuItem.dataset.groupId;
        const checkpointUrl = menuItem.dataset.checkpointUrl;
        
        if (groupId) {
          await this.assignCheckpointToGroup(checkpointUrl, groupId);
        } else {
          await this.removeCheckpointFromGroup(checkpointUrl);
        }
        
        menu.remove();
      }
    });

    // Close menu when clicking outside
    setTimeout(() => {
      document.addEventListener('click', function closeMenu(e) {
        if (!menu.contains(e.target)) {
          menu.remove();
          document.removeEventListener('click', closeMenu);
        }
      });
    }, 0);
  }

  async assignCheckpointToGroup(checkpointUrl, groupId) {
    try {
      const response = await chrome.runtime.sendMessage({
        action: 'assignCheckpointToGroup',
        checkpointUrl: checkpointUrl,
        groupId: groupId
      });

      if (response && response.success) {
        await this.loadAllCheckpoints(); // Refresh to show group assignment
        await this.loadAllGroups(); // Refresh groups to update counts
        this.showNotification('Checkpoint assigned to group');
      } else {
        throw new Error(response.error || 'Failed to assign checkpoint to group');
      }

    } catch (error) {
      console.error('Error assigning checkpoint to group:', error);
      this.showNotification('Failed to assign checkpoint to group', 'error');
    }
  }

  async removeCheckpointFromGroup(checkpointUrl) {
    try {
      const response = await chrome.runtime.sendMessage({
        action: 'removeCheckpointFromGroup',
        checkpointUrl: checkpointUrl
      });

      if (response && response.success) {
        await this.loadAllCheckpoints(); // Refresh to show group removal
        await this.loadAllGroups(); // Refresh groups to update counts
        this.showNotification('Checkpoint removed from group');
      } else {
        throw new Error(response.error || 'Failed to remove checkpoint from group');
      }

    } catch (error) {
      console.error('Error removing checkpoint from group:', error);
      this.showNotification('Failed to remove checkpoint from group', 'error');
    }
  }
}

// Initialize popup when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new PopupManager();
});
