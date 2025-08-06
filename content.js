// Page Checkpoint Extension - Content Script
// Handles page interactions, visual feedback, and checkpoint restoration

class PageCheckpointContent {
  constructor() {
    this.currentUrl = window.location.href;
    this.isScrolling = false;
    this.scrollTimeout = null;
    this.progressBar = null;
    this.indicator = null;
    this.settings = null;
    
    this.init();
  }

  async init() {
    try {
      // Load settings
      await this.loadSettings();
      
      // Set up message listener
      this.setupMessageListener();
      
      // Initialize visual elements
      this.createVisualElements();
      
      // Check for existing checkpoint and restore if found
      await this.checkAndRestoreCheckpoint();
      
      // Set up scroll tracking
      this.setupScrollTracking();
      
      // Set up reading progress indicator
      this.setupReadingProgress();
      
      console.log('Page Checkpoint: Content script initialized');
      
    } catch (error) {
      console.error('Page Checkpoint: Initialization error:', error);
    }
  }

  async loadSettings() {
    try {
      const response = await chrome.runtime.sendMessage({
        action: 'getSettings'
      });
      
      this.settings = response || {
        showVisualIndicator: true,
        smoothScroll: true,
        autoSave: false,
        autoSaveInterval: 30000
      };
      
      // Apply smooth scroll setting
      if (this.settings.smoothScroll) {
        document.documentElement.classList.add('page-checkpoint-smooth-scroll');
      }
      
    } catch (error) {
      console.error('Error loading settings:', error);
      // Use default settings
      this.settings = {
        showVisualIndicator: true,
        smoothScroll: true,
        autoSave: false,
        autoSaveInterval: 30000
      };
    }
  }

  setupMessageListener() {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      switch (request.action) {
        case 'scrollToPosition':
          this.scrollToPosition(request.scrollY);
          sendResponse({ success: true });
          break;
          
        case 'getScrollPosition':
          sendResponse({
            scrollY: window.scrollY,
            scrollHeight: document.documentElement.scrollHeight,
            clientHeight: document.documentElement.clientHeight
          });
          break;
          
        case 'showCheckpointIndicator':
          this.showIndicator(request.message, request.type);
          sendResponse({ success: true });
          break;
          
        default:
          sendResponse({ success: false, error: 'Unknown action' });
      }
    });
  }

  createVisualElements() {
    if (!this.settings.showVisualIndicator) return;

    // Create checkpoint indicator
    this.indicator = document.createElement('div');
    this.indicator.className = 'page-checkpoint-indicator';
    this.indicator.innerHTML = `
      <div class="icon">📍</div>
      <div class="message">Checkpoint restored</div>
    `;
    document.body.appendChild(this.indicator);

    // Create reading progress bar
    this.progressBar = document.createElement('div');
    this.progressBar.className = 'page-checkpoint-reading-progress';
    document.body.appendChild(this.progressBar);
  }

  async checkAndRestoreCheckpoint() {
    try {
      const response = await chrome.runtime.sendMessage({
        action: 'getCheckpoint',
        url: this.currentUrl
      });

      if (response && response.scrollY !== undefined) {
        console.log(`Page Checkpoint: Found saved position at ${response.scrollY}px`);
        
        // Wait for page to be fully loaded
        if (document.readyState === 'loading') {
          await new Promise(resolve => {
            document.addEventListener('DOMContentLoaded', resolve);
          });
        }

        // Additional wait for dynamic content
        await this.waitForPageStability();
        
        // Restore scroll position
        this.scrollToPosition(response.scrollY, true);
        
        // Show restoration indicator
        this.showIndicator(`Restored to checkpoint (${Math.round(response.scrollY)}px)`, 'restored');
        
      }
    } catch (error) {
      console.error('Error checking for checkpoint:', error);
    }
  }

  async waitForPageStability() {
    return new Promise(resolve => {
      let lastHeight = document.documentElement.scrollHeight;
      let stableCount = 0;
      
      const checkStability = () => {
        const currentHeight = document.documentElement.scrollHeight;
        
        if (currentHeight === lastHeight) {
          stableCount++;
          if (stableCount >= 3) { // Page height stable for 3 checks
            resolve();
            return;
          }
        } else {
          stableCount = 0;
          lastHeight = currentHeight;
        }
        
        setTimeout(checkStability, 100);
      };
      
      // Start checking after initial delay
      setTimeout(checkStability, 500);
      
      // Fallback timeout
      setTimeout(resolve, 3000);
    });
  }

  scrollToPosition(scrollY, isRestore = false) {
    this.isScrolling = true;
    
    const targetY = Math.min(scrollY, document.documentElement.scrollHeight - window.innerHeight);
    
    if (this.settings.smoothScroll && !isRestore) {
      // Smooth scroll for manual navigation
      window.scrollTo({
        top: targetY,
        behavior: 'smooth'
      });
    } else {
      // Instant scroll for restoration
      window.scrollTo(0, targetY);
    }
    
    // Reset scrolling flag after animation
    setTimeout(() => {
      this.isScrolling = false;
    }, 1000);
  }

  setupScrollTracking() {
    let scrollTimeout;
    
    window.addEventListener('scroll', () => {
      // Update reading progress
      this.updateReadingProgress();
      
      // Clear existing timeout
      clearTimeout(scrollTimeout);
      
      // Set new timeout for scroll end detection
      scrollTimeout = setTimeout(() => {
        if (!this.isScrolling) {
          this.onScrollEnd();
        }
      }, 150);
    }, { passive: true });
  }

  setupReadingProgress() {
    if (!this.settings.showVisualIndicator || !this.progressBar) return;
    
    // Show progress bar on scroll
    let progressTimeout;
    
    window.addEventListener('scroll', () => {
      this.progressBar.style.opacity = '1';
      
      clearTimeout(progressTimeout);
      progressTimeout = setTimeout(() => {
        this.progressBar.style.opacity = '0';
      }, 2000);
    }, { passive: true });
  }

  updateReadingProgress() {
    if (!this.progressBar) return;
    
    const scrollTop = window.scrollY;
    const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;
    
    this.progressBar.style.width = `${Math.min(progress, 100)}%`;
  }

  onScrollEnd() {
    // This could be used for auto-save functionality
    if (this.settings.autoSave) {
      this.autoSaveCheckpoint();
    }
  }

  async autoSaveCheckpoint() {
    try {
      const scrollData = {
        scrollY: window.scrollY,
        scrollHeight: document.documentElement.scrollHeight,
        clientHeight: document.documentElement.clientHeight
      };

      await chrome.runtime.sendMessage({
        action: 'saveCheckpoint',
        data: {
          url: this.currentUrl,
          title: document.title,
          scrollY: scrollData.scrollY,
          timestamp: Date.now(),
          scrollHeight: scrollData.scrollHeight,
          clientHeight: scrollData.clientHeight,
          autoSaved: true
        }
      });

      this.showIndicator('Auto-saved checkpoint', 'auto-save');
      
    } catch (error) {
      console.error('Auto-save error:', error);
    }
  }

  showIndicator(message, type = 'default') {
    if (!this.settings.showVisualIndicator || !this.indicator) return;
    
    // Update indicator content based on type
    let icon = '📍';
    let className = 'page-checkpoint-indicator';
    
    switch (type) {
      case 'restored':
        icon = '🔄';
        className += ' restored';
        break;
      case 'saved':
        icon = '💾';
        className += ' saved';
        break;
      case 'auto-save':
        icon = '⚡';
        className += ' auto-save';
        break;
      case 'error':
        icon = '❌';
        className += ' error';
        break;
    }
    
    this.indicator.innerHTML = `
      <div class="icon">${icon}</div>
      <div class="message">${message}</div>
    `;
    
    this.indicator.className = className;
    
    // Show indicator
    this.indicator.classList.add('show');
    
    // Hide after delay
    setTimeout(() => {
      this.indicator.classList.remove('show');
    }, 3000);
  }

  // Utility method to detect if user is actively reading
  isUserReading() {
    const scrollY = window.scrollY;
    const viewportHeight = window.innerHeight;
    const documentHeight = document.documentElement.scrollHeight;
    
    // User is reading if they're not at the very top or bottom
    return scrollY > 100 && scrollY < (documentHeight - viewportHeight - 100);
  }

  // Method to get reading context (could be enhanced to detect article content)
  getReadingContext() {
    const selection = window.getSelection();
    if (selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      const container = range.commonAncestorContainer;
      
      // Try to find the main content area
      let contentElement = container.nodeType === Node.TEXT_NODE 
        ? container.parentElement 
        : container;
        
      // Look for common article containers
      while (contentElement && contentElement !== document.body) {
        const tagName = contentElement.tagName?.toLowerCase();
        const className = contentElement.className?.toLowerCase() || '';
        const id = contentElement.id?.toLowerCase() || '';
        
        if (tagName === 'article' || 
            className.includes('content') || 
            className.includes('article') ||
            className.includes('post') ||
            id.includes('content') ||
            id.includes('article')) {
          return contentElement;
        }
        
        contentElement = contentElement.parentElement;
      }
    }
    
    return document.body;
  }

  // Enhanced scroll position that considers content context
  getEnhancedScrollPosition() {
    const basicPosition = {
      scrollY: window.scrollY,
      scrollHeight: document.documentElement.scrollHeight,
      clientHeight: document.documentElement.clientHeight,
      timestamp: Date.now()
    };

    // Add reading context if available
    const context = this.getReadingContext();
    if (context && context !== document.body) {
      const rect = context.getBoundingClientRect();
      basicPosition.contextElement = {
        tagName: context.tagName,
        className: context.className,
        id: context.id,
        offsetTop: context.offsetTop,
        scrollTop: rect.top + window.scrollY
      };
    }

    return basicPosition;
  }
}

// Initialize content script when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new PageCheckpointContent();
  });
} else {
  new PageCheckpointContent();
}

// Handle page navigation (for SPAs)
let lastUrl = location.href;
new MutationObserver(() => {
  const url = location.href;
  if (url !== lastUrl) {
    lastUrl = url;
    // Reinitialize for new page
    setTimeout(() => {
      new PageCheckpointContent();
    }, 1000);
  }
}).observe(document, { subtree: true, childList: true });
