# Page Checkpoint Chrome Extension

A powerful Chrome extension that allows you to save and restore your reading position on any webpage with advanced checkpoint grouping and management. Never lose your place in long articles, documentation, or any web content again!

## 🚀 Features

### Core Functionality

- **Save Reading Position**: Save your exact scroll position on any webpage
- **Automatic Restoration**: Automatically return to your saved position when revisiting pages
- **Visual Feedback**: Clear visual indicators when checkpoints are saved and restored
- **Smart Detection**: Waits for page stability before restoring position on dynamic websites

### Advanced Checkpoint Management

- **Checkpoint Groups**: Organize your checkpoints into custom groups with colors
- **Expandable Groups**: View group contents directly in the popup without navigation
- **Group Management**: Create, delete, and manage groups with intuitive controls
- **Bulk Operations**: Assign checkpoints to groups or remove them from groups

### Enhanced User Experience

- **Modern UI**: Clean, intuitive popup interface with comprehensive checkpoint management
- **Reading Progress**: Visual progress bar showing your reading progress through each page
- **In-Popup Management**: View, organize, and interact with all checkpoints within the popup
- **New Tab Navigation**: Visit checkpoints in new tabs to preserve your current browsing session
- **Cross-Tab Sync**: Checkpoints work across all browser tabs and windows

### Technical Excellence

- **Manifest V3**: Built with the latest Chrome Extension standards
- **Async/Await**: Modern JavaScript with proper error handling
- **Local Storage**: Efficient storage with automatic cleanup
- **Performance Optimized**: Lightweight and non-intrusive

## 📦 Installation

### From Source (Development)

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" in the top right corner
4. Click "Load unpacked" and select the extension directory
5. The Page Checkpoint icon should appear in your toolbar

### From Chrome Web Store

_Coming soon - extension will be published to the Chrome Web Store_

## 🎯 How to Use

### Basic Usage

1. **Navigate** to any webpage you want to bookmark
2. **Scroll** to the position where you want to save your checkpoint
3. **Click** the Page Checkpoint extension icon in your toolbar
4. **Click** "Save Checkpoint" to save your current position
5. **Return** to the page later - your position will be automatically restored!

### Group Management

#### Creating Groups

1. Click the Page Checkpoint extension icon
2. In the "Groups" section, click "+ Create"
3. Enter a group name and select a color
4. Click "Create Group"

#### Organizing Checkpoints

1. Save checkpoints on various pages
2. In the "Recent Checkpoints" section, click the "Group" button on any checkpoint
3. Select a group to assign the checkpoint to
4. Or select "Remove from group" to ungroup a checkpoint

#### Viewing Group Contents

1. In the "Groups" section, click on any group header
2. The group will expand to show all checkpoints within it
3. Each checkpoint displays:
   - Page title and timestamp
   - Scroll position and reading progress
   - Visit and Delete action buttons
4. Click the arrow again to collapse the group

### Advanced Features

#### Manual Navigation

- Use the "Go To" button in the popup to manually jump to your saved checkpoint
- Useful when you want to return to your saved position without refreshing the page

#### Checkpoint Management

- **Recent Checkpoints**: View your 5 most recent checkpoints
- **Group Checkpoints**: Expand groups to see all organized checkpoints
- **Visit**: Click "Visit" to open any checkpoint in a new tab
- **Delete**: Click "Delete" to remove individual checkpoints
- **Clear All**: Use "Clear All" to remove all saved checkpoints

#### Visual Indicators

- **Restoration Indicator**: Shows when returning to a saved checkpoint
- **Reading Progress**: Progress bars indicate how far you've read on each page
- **Save Confirmation**: Visual feedback when checkpoints are saved
- **Group Colors**: Visual color coding for easy group identification

## 🛠️ Technical Architecture

### File Structure

```
page-checkpoint-extension/
├── manifest.json          # Extension configuration
├── background.js          # Service worker for data management
├── popup.html            # Extension popup interface
├── popup.js              # Popup functionality and group management
├── content.js            # Page interaction script
├── content.css           # Visual styling for page elements
├── test.html             # Test page for development
├── debug_test.js         # Debug utilities
├── debug_popup_test.html # Debug popup testing
├── README.md             # This documentation
└── icons/                # Extension icons
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

### Components

#### Background Service Worker (`background.js`)

- Manages checkpoint data storage and retrieval
- Handles group creation, deletion, and assignment
- Provides cross-tab communication
- Implements automatic cleanup of old checkpoints
- Manages checkpoint-to-group relationships

#### Content Script (`content.js`)

- Detects and restores scroll positions
- Provides visual feedback and indicators
- Handles page interaction and scroll tracking
- Manages reading progress display
- Communicates with background script for data operations

#### Popup Interface (`popup.html` + `popup.js`)

- Modern, responsive user interface with expandable groups
- Real-time checkpoint status display
- Comprehensive checkpoint and group management
- In-popup group expansion and checkpoint viewing
- Error handling and user feedback
- New tab navigation for checkpoint visits

### Data Structure

#### Checkpoint Object

```javascript
{
  url: "https://example.com/article",
  title: "Article Title",
  scrollY: 1250,
  timestamp: 1704067200000,
  scrollHeight: 5000,
  clientHeight: 800,
  progressPercentage: 25,
  groupId: "group-uuid" // Optional
}
```

#### Group Object

```javascript
{
  id: "group-uuid",
  name: "Research Articles",
  color: "#2eaadc",
  createdAt: 1704067200000
}
```

## 🔧 Configuration

### Settings

The extension includes several configurable options (accessible via the background script):

- **Auto-save**: Automatically save checkpoints while reading
- **Auto-save Interval**: How often to auto-save (default: 30 seconds)
- **Max Checkpoints**: Maximum number of checkpoints to store (default: 100)
- **Visual Indicators**: Show/hide visual feedback elements
- **Smooth Scrolling**: Enable smooth scroll animations

### Storage

- Uses Chrome's local storage API for better performance
- Automatic cleanup when checkpoint limit is reached
- Stores checkpoint metadata including timestamps, page titles, and group assignments
- Maintains group definitions and color schemes

## 🧪 Testing

### Manual Testing

1. Open the included `test.html` file in Chrome
2. Scroll to any section and save a checkpoint
3. Create a group and assign the checkpoint to it
4. Test the expandable group functionality in the popup
5. Verify checkpoints open in new tabs when visited
6. Test group deletion and checkpoint management

### Test Scenarios

- **Long Articles**: Test on lengthy blog posts or documentation
- **Dynamic Content**: Test on pages with loading content
- **Multiple Tabs**: Verify checkpoints work across different tabs
- **Page Refresh**: Ensure positions are restored after refresh
- **Group Management**: Test creating, deleting, and organizing groups
- **Expandable Interface**: Test group expansion and checkpoint interaction

### Debug Tools

The extension includes debug utilities:

- `debug_test.js`: Console utilities for testing
- `debug_popup_test.html`: Popup testing interface
- Console logging for development and troubleshooting

## 🔒 Privacy & Permissions

### Required Permissions

- **storage**: Store checkpoint and group data locally
- **activeTab**: Access current tab information
- **scripting**: Inject content scripts for functionality
- **tabs**: Manage tab navigation and updates

### Privacy Commitment

- All data is stored locally on your device
- No data is transmitted to external servers
- No tracking or analytics
- No access to sensitive page content beyond scroll position
- Group data remains completely private

## 🐛 Troubleshooting

### Common Issues

#### Extension Not Working

- Ensure you're on an `http://` or `https://` page (doesn't work on `chrome://` pages)
- Check that the extension is enabled in `chrome://extensions/`
- Try refreshing the page after installing the extension

#### Position Not Restored

- Wait a moment for the page to fully load
- Some dynamic websites may take longer to stabilize
- Check if the page URL has changed (SPAs may need special handling)

#### Groups Not Expanding

- Ensure JavaScript is enabled in your browser
- Try refreshing the extension popup
- Check browser console for any JavaScript errors

#### Popup Not Opening

- Right-click the extension icon and select "Inspect popup" to check for errors
- Ensure the extension has proper permissions
- Try disabling and re-enabling the extension

### Debug Mode

For developers, the extension includes comprehensive logging:

- Open Developer Tools (F12)
- Check the Console tab for "Page Checkpoint" messages
- Background script logs are visible in the extension's service worker console
- Use debug utilities in `debug_test.js` for advanced troubleshooting

## 🚀 Development

### Building from Source

1. Clone the repository
2. No build process required - it's vanilla JavaScript
3. Load the extension in Chrome for testing
4. Make changes and reload the extension to test

### Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly with both individual checkpoints and groups
5. Submit a pull request

### Code Style

- Modern ES6+ JavaScript
- Async/await for asynchronous operations
- Comprehensive error handling
- Clear, descriptive variable names
- Detailed comments for complex logic
- Modular design with separation of concerns

### API Reference

#### Background Script Messages

```javascript
// Get all checkpoints
chrome.runtime.sendMessage({ action: "getAllCheckpoints" });

// Get all groups
chrome.runtime.sendMessage({ action: "getAllGroups" });

// Create a group
chrome.runtime.sendMessage({
  action: "createGroup",
  name: "Group Name",
  color: "#2eaadc",
});

// Assign checkpoint to group
chrome.runtime.sendMessage({
  action: "assignCheckpointToGroup",
  checkpointUrl: "https://example.com",
  groupId: "group-uuid",
});
```

## 📝 Changelog

### Version 2.1.0 (Current)

- **NEW**: Expandable group functionality in popup
- **NEW**: In-popup checkpoint viewing and management
- **NEW**: New tab navigation for checkpoint visits
- **IMPROVED**: Enhanced group management interface
- **IMPROVED**: Better visual organization of checkpoints
- **REMOVED**: Separate checkpoints page (now integrated in popup)
- **FIXED**: Various UI improvements and bug fixes

### Version 2.0.0

- Complete rewrite from scratch
- Added Manifest V3 support
- Implemented modern async/await patterns
- Added comprehensive error handling
- Enhanced UI with checkpoint management
- Added visual feedback and indicators
- Improved storage management
- Added reading progress tracking
- Enhanced cross-tab synchronization
- Added checkpoint grouping functionality

### Version 1.0.0 (Legacy)

- Basic scroll position saving
- Simple popup interface
- Sync storage implementation
- Limited error handling

## 📄 License

This project is open source and available under the MIT License.

## 🤝 Support

For issues, questions, or feature requests:

1. Check the troubleshooting section above
2. Review existing issues in the repository
3. Create a new issue with detailed information
4. Include browser version and extension version
5. Provide steps to reproduce any issues

## 🔮 Future Enhancements

- Export/import checkpoint data
- Keyboard shortcuts for quick actions
- Advanced filtering and search
- Checkpoint sharing between devices
- Integration with bookmark systems
- Custom group icons and themes

---

**Page Checkpoint Extension v2.1.0** - Never lose your place again! 📖✨

_Organize your reading with powerful grouping and in-popup management._
