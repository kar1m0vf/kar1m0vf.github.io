# Localized case evidence — December 23, 2026
- **Blaster:** the first frame is the actual native start menu, captured on the unmodified published v1.3.0 source (9f1910f) by running Game.run() in SDL at 1280×720 and saving its 45th title frame. The remaining five case frames come from the official native Pygame
  [v1.3.0 screenshot set](https://github.com/kar1m0vf/blaster-game/blob/9f1910f0a949381031eab0cdeeb3384489f2b711/docs/SCREENSHOTS.md).
  Four already existed byte-for-byte in the Riven chapter; ship selection is new.
  The game UI itself is English, so Russian case captions describe the original
  frames rather than altering the UI.
- **Baku RaceFlow (RU):** actual public app HTML/CSS/JS and map captured using
  Chromium in its Russian locale. Cover: fixed split at 20:00, queues 29/6.
  Both comparison frames: 180 spectators at 30:00, same simulated state as
  the EN frames, nearest 102/0 and queue-aware 46/13.
- **ShadowOps (RU):** actual public source at a0a0988, run locally because the
  cloud request to the deployed site served an older bundle. The app runs the
  genuine demo scenario on its built-in synthetic records: matched payment
  REQ-1002, recorded workflow history DSP-1002, and confirmed SIM-1002.
  No live banking records or fabricated imagery.
- Russian case images are full-resolution WebP (quality 85), in the same order
  as EN. The alternate locale selection warms the destination cover or case
  photos without loading both sets at page start.
