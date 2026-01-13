# FlowPlay

A React Native app with WebView, push notifications, and an HLS video player.

## What It Does

**Home Screen** — Shows the Expo docs inside a WebView. Two buttons let you trigger local notifications (2s and 5s delays). There's also a button to jump to the video player.

**Video Player** — Streams HLS videos with custom controls. You can play/pause, seek ±10s, mute, and go fullscreen. I added a stream picker so you can switch between different test videos (Big Buck Bunny, Tears of Steel, etc).

## Why I Picked These Libraries

- **expo-video** instead of expo-av — It's the newer library with better HLS support and feels snappier.
- **expo-router** — File-based routing just makes navigation simpler.
- **heroui-native** — Needed some nice-looking buttons without building everything from scratch.
- **expo-notifications** — Works well for scheduling local notifications with delays.

## Quick Start

```bash
yarn install
yarn start
```

Then scan the QR code with Expo Go, or press `i` for iOS / `a` for Android simulator.

## How It Works

The video player uses a single `VideoView` that moves between inline and fullscreen. This way the video keeps playing during transitions instead of restarting.

Controls auto-hide after 4 seconds. Tap anywhere to bring them back. Fullscreen locks to landscape, and the Android back button exits it properly.

Notifications use the `TIME_INTERVAL` trigger type. I set up a handler so they show banners even when the app is open. Tapping the video notification takes you straight to the player.

## Project Layout

```
src/
├── app/
│   ├── _layout.tsx   # Providers and notification setup
│   ├── index.tsx     # WebView + notification buttons
│   └── video.tsx     # Video player
└── config/
    └── hero-ui.ts    # Theme config
```

## Extra Stuff I Added

- Stream switching between 4 different HLS sources
- Seekbar with time display
- Buffering indicator
- Picture-in-Picture support on Android
- Safe area handling for notched phones
