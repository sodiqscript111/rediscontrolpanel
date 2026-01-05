# Redis Control Panel

## Quick Start

1. Run the setup script to install dependencies:
   .\setup.ps1

2. Start the application:
   .\start-dev.ps1

The frontend will start on http://localhost:5173 and the backend on http://localhost:4000.

## Technical Details

### Architecture
- Frontend: React, Vite, Recharts, customized with vanilla CSS.
- Backend: Node.js, Express, ioredis.

### Features
- Health Overview: Real-time monitoring of Redis status, memory, CPU, and keys.
- Stream Viewer: Browse streams, view entries, delete entries, and retry processing (via consumer groups).
- Pub/Sub: View active channels, subscribe to listen for live messages, and publish messages.
- Configuration: Manage Redis connection settings and server port via the UI.

### Configuration
Configuration is stored in config/default.toml. You can also modify settings dynamically through the Settings page in the application.
