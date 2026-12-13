# Review: SNOWGLOBE free spins intro (5.5 s, 1920×1080, 30 fps, with sound)

- check: 0 errors. 6 craft warnings for the orb's rolling multiplier (1x → 100x): it's meant to roll past like a slot counter, and it lands and holds on 100x for 2 s.
- Beats: the scatter globe flies in, lands and shakes harder; a white flash; the FREE SPINS banner lands; the spin count stamps into the plaque; Wren pops up cheering; the orb climbs to 100x; the label holds about 2 s.
- The spin count is the `spins` variable (default "10"). Render other counts with `--variables '{"spins":"15"}'`.
- Fixed in review:
  - the flash covered frames before 1.45 s;
  - the banner's y tweens overlapped;
  - the label ran into Wren (smaller label, Wren moved right).
- Sound: `assets/audio/music.wav` and `assets/audio/sfx.wav`, synthesized by `video/sound/make_sound.py`. Seeded, so reruns are identical, and nothing is sampled or licensed. Each hit is placed on an animation beat. The mix is about −15 to −18 LUFS integrated, with peaks under −1 dBFS. The stems weren't checked by listening, only by loudness and spectrogram timing.
