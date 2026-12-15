# Rift Craft — PWA v3 (iPhone / GitHub Pages)

Progressive Web App version of **Rift Craft v3**, synchronized 1:1 with the Android v3 build.

## What's New in v3
- **Double-tap on the board rotates the active piece** (unified with horizontal drag & swipe-down Hard Drop).
- **3 Difficulty Levels** in Settings (Easy / Medium / Hard) with **constant drop speed** (540 ms/step):
  - **Easy**: initial height 24 / waves 16, min rift width 5, `+` cross max 1/35 pieces, Bomb/Seed min 1/20 pieces.
  - **Medium**: initial height 28 / waves 20, min rift width 4, `+` cross max 1/30 pieces, Bomb/Seed min 1/25 pieces.
  - **Hard**: initial height 31 / waves 23, min rift width 3, `+` cross max 1/25 pieces, Bomb/Seed min 1/30 pieces.
- **2× stronger Bomb**: clears a 7-block diameter circle (~38 cells); Seed (Ziarenko) remains 5-block diameter.
- **Aiming beam removed** across all difficulty levels (Ghost Piece outline and special radius preview ring retained).
- **Service Worker bumped to `rift-craft-v3`** for clean cache refresh on iPhone Safari.
