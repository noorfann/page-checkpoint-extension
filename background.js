// Background service worker for Page Checkpoint extension
// Handles data management, sync, and cross-tab communication

class CheckpointManager {
  constructor() {
    this.init();
  }

  async init() {
    // Listen for extension installation/update
    chrome.runtime.onInstalled.addListener(this.handleInstall.bind(this));
    
    // Listen for messages from content scripts and popup
    chrome.runtime.onMessage.addListener(this.handleMessage.bind(this));
    
    // Listen for tab updates to auto-save checkpoints
    chrome.tabs.onUpdated.addListener(this.handleTabUpdate.bind(this));
  }

  async handleInstall(details) {
    if (details.reason === 'install') {
      console.log('Page Checkpoint extension installed');
      // Initialize default settings
      await chrome.storage.local.set({
        settings: {
          autoSave: false,
          autoSaveInterval: 30000, // 30 seconds
          maxCheckpoints: 100,
          showVisualIndicator: true,
          smoothScroll: true
        },
        groups: {}, // Initialize empty groups object
        checkpointGroups: {} // Initialize empty checkpoint-to-group mapping
      });
    }
  }

  handleMessage(request, sender, sendResponse) {
    (async () => {
      try {
        switch (request.action) {
          case 'saveCheckpoint':
            const saveResult = await this.saveCheckpoint(request.data);
            sendResponse(saveResult);
            break;
        
          case 'getCheckpoint':
            const checkpointResult = await this.getCheckpoint(request.url);
            sendResponse(checkpointResult);
            break;
        
          case 'getAllCheckpoints':
            const allCheckpointsResult = await this.getAllCheckpointsWithGroups();
            sendResponse(allCheckpointsResult);
            break;
        
          case 'deleteCheckpoint':
            const deleteResult = await this.deleteCheckpoint(request.url);
            sendResponse(deleteResult);
            break;
        
          case 'clearAllCheckpoints':
            const clearResult = await this.clearAllCheckpoints();
            sendResponse(clearResult);
            break;
        
          case 'getSettings':
            const settingsResult = await this.getSettings();
            sendResponse(settingsResult);
            break;
        
          case 'updateSettings':
            const updateResult = await this.updateSettings(request.settings);
            sendResponse(updateResult);
            break;
        
          case 'createGroup':
            const createGroupResult = await this.createGroup(request.name, request.color);
            sendResponse(createGroupResult);
            break;
        
          case 'getAllGroups':
            const allGroupsResult = await this.getAllGroups();
            sendResponse(allGroupsResult);
            break;
        
          case 'deleteGroup':
            const deleteGroupResult = await this.deleteGroup(request.groupId);
            sendResponse(deleteGroupResult);
            break;
        
          case 'assignCheckpointToGroup':
            const assignResult = await this.assignCheckpointToGroup(request.checkpointUrl, request.groupId);
            sendResponse(assignResult);
            break;
        
          case 'removeCheckpointFromGroup':
            const removeResult = await this.removeCheckpointFromGroup(request.checkpointUrl);
            sendResponse(removeResult);
            break;
        
          case 'getCheckpointsByGroup':
            const groupCheckpointsResult = await this.getCheckpointsByGroup(request.groupId);
            sendResponse(groupCheckpointsResult);
            break;
        
          case 'getGroup':
            const groupResult = await this.getGroup(request.groupId);
            sendResponse(groupResult);
            break;
        
          case 'getGroupCheckpoints':
            const groupCheckpointsResult2 = await this.getGroupCheckpoints(request.groupId);
            sendResponse(groupCheckpointsResult2);
            break;
        
          default:
            throw new Error(`Unknown action: ${request.action}`);
        }
      } catch (error) {
        console.error('Background script error:', error);
        sendResponse({ success: false, error: error.message });
      }
    })();
    
    // Return true to indicate that the response will be sent asynchronously
    return true;
  }

  async handleTabUpdate(tabId, changeInfo, tab) {
    // Auto-save functionality can be implemented here
    if (changeInfo.status === 'complete' && tab.url) {
      const settings = await this.getSettings();
      if (settings.autoSave) {
        // Could implement auto-save logic here
      }
    }
  }

  async saveCheckpoint(data) {
    const { url, scrollY, title, timestamp, note, scrollHeight, clientHeight } = data;
    
    // Calculate reading progress percentage
    let progressPercentage = 0;
    if (scrollHeight && clientHeight) {
      const scrollableHeight = scrollHeight - clientHeight;
      if (scrollableHeight > 0) {
        progressPercentage = Math.min(100, Math.max(0, (scrollY / scrollableHeight) * 100));
      }
    }
    
    // Create checkpoint object
    const checkpoint = {
      url,
      scrollY,
      title: title || 'Untitled Page',
      timestamp: timestamp || Date.now(),
      note: note || '',
      progressPercentage: progressPercentage,
      id: this.generateId()
    };

    // Get existing checkpoints
    const result = await chrome.storage.local.get(['checkpoints']);
    const checkpoints = result.checkpoints || {};
    
    // Save checkpoint
    checkpoints[url] = checkpoint;
    
    // Check if we need to clean up old checkpoints
    await this.cleanupOldCheckpoints(checkpoints);
    
    await chrome.storage.local.set({ checkpoints });
    
    return { success: true, checkpoint };
  }

  async getCheckpoint(url) {
    const result = await chrome.storage.local.get(['checkpoints']);
    const checkpoints = result.checkpoints || {};
    return checkpoints[url] || null;
  }

  async getAllCheckpoints() {
    const result = await chrome.storage.local.get(['checkpoints']);
    const checkpoints = result.checkpoints || {};
    
    // Convert to array and sort by timestamp
    return Object.values(checkpoints).sort((a, b) => b.timestamp - a.timestamp);
  }

  async deleteCheckpoint(url) {
    const result = await chrome.storage.local.get(['checkpoints']);
    const checkpoints = result.checkpoints || {};
    
    if (checkpoints[url]) {
      delete checkpoints[url];
      await chrome.storage.local.set({ checkpoints });
      return { success: true };
    }
    
    return { success: false, error: 'Checkpoint not found' };
  }

  async clearAllCheckpoints() {
    await chrome.storage.local.set({ checkpoints: {} });
    return { success: true };
  }

  async getSettings() {
    const result = await chrome.storage.local.get(['settings']);
    return result.settings || {
      autoSave: false,
      autoSaveInterval: 30000,
      maxCheckpoints: 100,
      showVisualIndicator: true,
      smoothScroll: true
    };
  }

  async updateSettings(newSettings) {
    const currentSettings = await this.getSettings();
    const updatedSettings = { ...currentSettings, ...newSettings };
    await chrome.storage.local.set({ settings: updatedSettings });
    return { success: true, settings: updatedSettings };
  }

  async cleanupOldCheckpoints(checkpoints) {
    const settings = await this.getSettings();
    const checkpointArray = Object.values(checkpoints);
    
    if (checkpointArray.length > settings.maxCheckpoints) {
      // Sort by timestamp and keep only the most recent ones
      const sortedCheckpoints = checkpointArray.sort((a, b) => b.timestamp - a.timestamp);
      const toKeep = sortedCheckpoints.slice(0, settings.maxCheckpoints);
      
      // Rebuild checkpoints object
      const cleanedCheckpoints = {};
      toKeep.forEach(checkpoint => {
        cleanedCheckpoints[checkpoint.url] = checkpoint;
      });
      
      await chrome.storage.local.set({ checkpoints: cleanedCheckpoints });
    }
  }

  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  // Group management functions
  async createGroup(name, color = '#3b82f6') {
    try {
      const result = await chrome.storage.local.get(['groups']);
      const groups = result.groups || {};
      
      const groupId = this.generateId();
      const group = {
        id: groupId,
        name: name,
        color: color,
        timestamp: Date.now()
      };
      
      groups[groupId] = group;
      await chrome.storage.local.set({ groups });
      
      return { success: true, group };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async getAllGroups() {
    try {
      const result = await chrome.storage.local.get(['groups']);
      const groups = result.groups || {};
      
      // Convert to array and sort by timestamp
      return Object.values(groups).sort((a, b) => a.timestamp - b.timestamp);
    } catch (error) {
      return [];
    }
  }

  async deleteGroup(groupId) {
    try {
      const result = await chrome.storage.local.get(['groups', 'checkpointGroups']);
      const groups = result.groups || {};
      const checkpointGroups = result.checkpointGroups || {};
      
      if (!groups[groupId]) {
        return { success: false, error: 'Group not found' };
      }
      
      // Remove group
      delete groups[groupId];
      
      // Remove all checkpoint assignments to this group
      Object.keys(checkpointGroups).forEach(checkpointUrl => {
        if (checkpointGroups[checkpointUrl] === groupId) {
          delete checkpointGroups[checkpointUrl];
        }
      });
      
      await chrome.storage.local.set({ groups, checkpointGroups });
      
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async assignCheckpointToGroup(checkpointUrl, groupId) {
    try {
      const result = await chrome.storage.local.get(['groups', 'checkpointGroups']);
      const groups = result.groups || {};
      const checkpointGroups = result.checkpointGroups || {};
      
      if (!groups[groupId]) {
        return { success: false, error: 'Group not found' };
      }
      
      checkpointGroups[checkpointUrl] = groupId;
      await chrome.storage.local.set({ checkpointGroups });
      
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async removeCheckpointFromGroup(checkpointUrl) {
    try {
      const result = await chrome.storage.local.get(['checkpointGroups']);
      const checkpointGroups = result.checkpointGroups || {};
      
      delete checkpointGroups[checkpointUrl];
      await chrome.storage.local.set({ checkpointGroups });
      
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async getCheckpointsByGroup(groupId) {
    try {
      const result = await chrome.storage.local.get(['checkpoints', 'checkpointGroups']);
      const checkpoints = result.checkpoints || {};
      const checkpointGroups = result.checkpointGroups || {};
      
      const groupCheckpoints = [];
      
      Object.keys(checkpointGroups).forEach(checkpointUrl => {
        if (checkpointGroups[checkpointUrl] === groupId && checkpoints[checkpointUrl]) {
          groupCheckpoints.push(checkpoints[checkpointUrl]);
        }
      });
      
      // Sort by timestamp
      return groupCheckpoints.sort((a, b) => b.timestamp - a.timestamp);
    } catch (error) {
      return [];
    }
  }

  async getAllCheckpointsWithGroups() {
    try {
      const result = await chrome.storage.local.get(['checkpoints', 'checkpointGroups', 'groups']);
      const checkpoints = result.checkpoints || {};
      const checkpointGroups = result.checkpointGroups || {};
      const groups = result.groups || {};
      
      const checkpointsWithGroups = Object.values(checkpoints).map(checkpoint => {
        const groupId = checkpointGroups[checkpoint.url];
        const group = groupId ? groups[groupId] : null;
        
        return {
          ...checkpoint,
          groupId: groupId || null,
          group: group || null
        };
      });
      
      // Sort by timestamp
      return checkpointsWithGroups.sort((a, b) => b.timestamp - a.timestamp);
    } catch (error) {
      return [];
    }
  }

  async getGroup(groupId) {
    try {
      const result = await chrome.storage.local.get(['groups']);
      const groups = result.groups || {};
      
      if (!groups[groupId]) {
        return { success: false, error: 'Group not found' };
      }
      
      return { success: true, group: groups[groupId] };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async getGroupCheckpoints(groupId) {
    try {
      const checkpoints = await this.getCheckpointsByGroup(groupId);
      return { success: true, checkpoints };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}

// Initialize the checkpoint manager
new CheckpointManager();