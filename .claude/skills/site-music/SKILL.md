---
name: site-music
description: Change or check the site's music (music.js) and UI sounds (sound.js) for sijo.work. Use when the user says the music sounds bad, wants another track, louder/quieter music, or new sounds for the desk, the game or the Mac desktop.
---

# Site music

v256: one real recording (Satie, Gymnopédie No. 1, on guitar by Michael Laucke, public domain, Wikimedia Commons), chosen by Sijo.
He rejected two rounds of music made by code: do not go back to that. New tracks: real players, CC0 or public domain, he listens first.
- `assets/sound/gymnopedie-guitar.m4a`: AAC 112 kbps, natural dynamics (-20.5 LUFS). Change `?v=` in music.js when the file changes.
- `VOL` in music.js puts it near -30 LUFS at the desk; `duck()` softens it in the Mac (0.45) and in a case study (0.25).
- Soundbar = music on/off. Silent when the tab is hidden. Downloaded only when the sound is turned on.

## The room (v256)
- Music comes from the soundbar: `Music.place(pan, loud)` (main.js, 7 times a second) and a low-pass that closes when the laptop opens.
- `Sound.outside(night, pan, loud)`: birds by day, crickets by night, from the window, coming and going, about 15 dB under the music.
- `Sound.touch(name, pan, delay)`: real sounds for keys, switch, lamp, curtain, leaves, cup, page, bottle, chair (room-objects.m4a, offsets in `OBJ`).
- Recordings: BigSoundBank, Joseph Sardin, CC0: s1859 + s0097 (day), s1020 (night), s0540, s0036, s0399, s1730, s0627, s0164, s0214, s0666.

## UI sounds (sound.js)
`hover`, `click` (a soft glassy tap), `boot` (a rolled F# major chord), `kick(n)` / `land()` / `ding()` for keepy-ups,
`purr`, `meow`. Keep them quiet next to the music (peaks around 0.03–0.3 gain) and rounded (sine partials, quick attack).
