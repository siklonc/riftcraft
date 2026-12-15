# Rift Craft — PWA v2 (20×40, Bomba & Orzeszek, Level Shades)

Updated PWA build for iPhone Safari / GitHub Pages.

## What's New in v2
- **20×40 board** with 25% larger cells (+56% surface area per block).
- **Updated piece set**: removed straight-2 (`I2`), added straight-5 (`I5`) and 3×3 square (`O3`).
- **Generation-based levels & shade progression**: clearing all blocks of the current generation advances the level, increases drop speed, rises a new 20-row carved pattern in the new shade, and shifts falling pieces to the next shade.
- **2 special pieces (random once per 30 pieces)**:
  - **Bomba**: detonates on landing, clearing a 5-block-diameter circle.
  - **Orzeszek (Acorn)**: fills all empty cells within a 5-block-diameter circle on landing.
- **Upgraded procedural graphics**: offscreen-cached high-DPI sprites with wood knots/grain, glass caustics, chiseled stone speckles, brushed metal with corner rivets, drop guide beams, shockwave rings, and floating score popups.
