# Review: SNOWGLOBE game intro (10 s, 1920×1080, 30 fps, with sound)

- check: 0 errors, 0 warnings.
- Beats: an empty sill under falling snow; the robin hops in and Wren walks on (with a landing squash); Wren lifts the globe, a gold glow and golden-snow burst follow, and the light floods the frame; the logo lands and holds; the symbols pop in an arc; "UP TO 10,000x"; the tagline holds about 2 s.
- Seam at 5.4 s (wish → reveal): both sides are flat #fff6e0, so the cut is invisible. Checked at 5.32 / 5.38 / 5.45.
- Fixed in review:
  - overlapping scale tweens on Wren and the robin;
  - the flood's hard disc edge;
  - a grey, half-opaque flood at the cut.
- Phone check: the tagline is small at 360 px wide. That's acceptable for a 16:9 game intro; enlarge it if this is cut for social.
- Sound: `assets/audio/music.wav` and `assets/audio/sfx.wav`, synthesized by `video/sound/make_sound.py`. Seeded, so reruns are identical, and nothing is sampled or licensed. Each hit is placed on an animation beat. The mix is about −15 to −18 LUFS integrated, with peaks under −1 dBFS. The stems weren't checked by listening, only by loudness and spectrogram timing.
