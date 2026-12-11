# WINTERLIGHTS — Artwork prompts

Each prompt below is complete on its own; copy one code block at a time into your image generator.

**How to use**
- Generate each asset separately and keep the file name shown above its prompt. Put the files in `frontend/public/art/`; the game will load them from there.
- **Transparent assets:** if your tool cannot export transparency, it uses a flat grey background instead (as the prompt asks); remove it with any background remover.
- **Text:** for assets with lettering (logo, win banners), Ideogram renders text best. With other tools, generate the artwork, then add the lettering in an editor if the letters come out wrong.
- **Consistency:** generate the hero portrait first (prompt 3), then feed it as a character/style reference to every other prompt that shows her.
- **Layout (matches your reference):**
  - The logo sits at the top-left over the background.
  - The hero stands full-body on the right.
  - The ornate reel frame is in the centre, with the multiplier orb at its top centre.
  - The control bar runs along the bottom.

---

## 1. Backgrounds (16:9, 3840×2160 or the largest your tool allows)

All scenes share one composition, so the frame and characters sit the same way in every state:
- The centre 55% of the width is calmer and lower in detail, because the reel frame covers it.
- The upper-left area is open sky for the logo.
- The lower-right has a snowy rock ledge for the hero to stand on.

### bg_base.png — Midnight Village (base game)
```
Wide 16:9 background painting for a premium online slot game. Scene: a snowy fantasy village on the longest winter night, seen from a high cliff. Cosy timber houses with glowing warm-gold windows and snow-covered roofs nestle among tall pine trees on rolling snowy hills, with a frozen river winding through the valley to a distant range of icy mountains. Above, a deep midnight-blue to violet sky full of stars, a large luminous full moon in the upper right, and sweeping ribbons of green-teal and violet aurora borealis across the upper third. Gentle falling snow. Composition: the middle 55% of the image is calmer and less detailed because a game reel frame will be placed over it; the upper-left area is open glowing sky with room for a game logo; the lower-right foreground is a flat snowy rock ledge with pine branches where a character will stand; soft atmospheric depth and mist in the valley. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated colours, strong cinematic rim lighting, glossy ornate details, readable shapes, very high detail, crisp edges, magical festive atmosphere. No characters, no text, no letters, no logo, no UI, no watermark, no signature.
```

### bg_base_portrait.png — Midnight Village (mobile, 9:16)
```
Tall 9:16 portrait background painting for a premium mobile slot game. Scene: a snowy fantasy village on the longest winter night seen from a high cliff: timber houses with glowing warm-gold windows and snowy roofs among tall pine trees, a frozen river, distant icy mountains, a deep midnight-blue to violet starry sky with a large luminous full moon near the top and sweeping green-teal and violet aurora ribbons, gentle falling snow. Composition: the top 15% is open glowing sky for a game logo; the middle 50% is calm and low in detail because a square game reel grid will cover it; the bottom 25% shows snowy hills and village roofs, slightly darker so on-screen buttons read clearly. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated colours, strong cinematic rim lighting, very high detail, crisp edges, magical festive atmosphere. No characters, no text, no letters, no logo, no UI, no watermark, no signature.
```

### bg_ante.png — Lantern Market (Ante mode)
```
Wide 16:9 background painting for a premium online slot game. Scene: a festive winter night market on a snowy hillside town square: wooden market stalls with striped awnings, strings of hundreds of warm amber paper lanterns criss-crossing above, steam rising from food stalls, a huge decorated pine tree with golden baubles in the distance, cobblestones under fresh snow, a plum and rose-tinted night sky with stars and faint orange-pink aurora. Composition: the middle 55% is calmer and less detailed because a game reel frame will cover it; the upper-left area is open sky with room for a game logo; the lower-right foreground is a flat snowy stone ledge with a lantern post where a character will stand. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated warm colours, strong cinematic rim lighting, very high detail, crisp edges, cosy magical festive atmosphere. No characters, no people, no text, no letters, no signs with writing, no logo, no UI, no watermark, no signature.
```

### bg_superante.png — Aurora Ridge (Super Ante mode)
```
Wide 16:9 background painting for a premium online slot game. Scene: a high snowy mountain ridge at midnight under an overwhelming, brilliant aurora borealis — huge curtains of vivid green-teal and electric cyan light ripple across the whole sky and reflect on a frozen lake below; jagged snow-capped peaks, frosted pine forests, sparkling ice crystals drifting in the air. Composition: the middle 55% is calmer and less detailed because a game reel frame will cover it; the upper-left area is open aurora sky with room for a game logo; the lower-right foreground is a flat snowy rock outcrop where a character will stand. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated colours, intense glowing light, strong cinematic rim lighting, very high detail, crisp edges, epic awe-inspiring atmosphere. No characters, no text, no letters, no logo, no UI, no watermark, no signature.
```

### bg_mini.png — Glacier Hall (Mini Feature Spin)
```
Wide 16:9 background painting for a premium online slot game. Scene: the interior of a vast cathedral-like cave of glacier ice: towering translucent blue ice pillars, icicles hanging from a high vaulted ceiling, beams of cold cyan light pouring through cracks, frozen crystal formations, a polished ice floor reflecting the light, floating snow sparkles. Composition: the middle 55% is calmer and less detailed because a game reel frame will cover it; the upper-left area is bright open space with room for a game logo; the lower-right foreground is a flat ice ledge where a character will stand. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated cyan and white colours, strong cinematic rim lighting, glossy ice reflections, very high detail, crisp edges, magical atmosphere. No characters, no text, no letters, no logo, no UI, no watermark, no signature.
```

### bg_mega.png — Crown of the Aurora (Mega Feature Spin)
```
Wide 16:9 background painting for a premium online slot game. Scene: the top of the world on a snowy mountain summit where the aurora borealis converges into a giant glowing crown-shaped vortex of magenta, violet and teal light directly overhead, with energy streams spiralling down, snow swirling upwards, sharp purple-lit peaks around, and stars blazing behind. Composition: the middle 55% is calmer and less detailed because a game reel frame will cover it; the upper-left area is glowing sky with room for a game logo; the lower-right foreground is a flat snowy rock ledge where a character will stand. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated magenta and violet colours, intense glowing light, strong cinematic rim lighting, very high detail, crisp edges, epic powerful atmosphere. No characters, no text, no letters, no logo, no UI, no watermark, no signature.
```

### bg_vault.png — The Solstice Vault (3-Scatter bonus)
```
Wide 16:9 background painting for a premium online slot game. Scene: inside an ancient underground treasure vault carved from frosted stone, lit by warm golden light: an enormous round vault door covered in sun and star engravings stands open behind, golden columns line the walls, piles of glittering gold coins, jewelled goblets and wrapped presents on the floor, frost creeping along the stone, warm gold dust floating in the air. Composition: the middle 55% is calmer and less detailed because a game reel frame will cover it; the upper-left area has room for a game logo; the lower-right foreground is a flat stone step piled with gold coins where a character will stand. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated gold and amber colours, glossy metal with bright specular highlights, strong cinematic rim lighting, very high detail, crisp edges, rich triumphant atmosphere. No characters, no text, no letters, no logo, no UI, no watermark, no signature.
```

### bg_eternal.png — Eternal Solstice (4-Scatter bonus)
```
Wide 16:9 background painting for a premium online slot game. Scene: a magical moment where the midnight sun rises at the horizon of a vast snowy plain: a huge glowing golden sun half above the horizon, the sky graded from deep violet at the top to rose and gold at the horizon, golden pillars of light rising into the sky, silhouetted frosted pine trees, long glowing reflections across sparkling snow, faint gold and violet aurora. Composition: the middle 55% is calmer and less detailed because a game reel frame will cover it; the upper-left area has room for a game logo; the lower-right foreground is a flat snowy rock ledge where a character will stand. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated gold, rose and violet colours, strong cinematic backlighting and rim light, very high detail, crisp edges, serene and majestic atmosphere. No characters, no text, no letters, no logo, no UI, no watermark, no signature.
```

### bg_forbidden.png — The Forbidden Star (hidden bonus)
```
Wide 16:9 background painting for a premium online slot game. Scene: a dark, dramatic frozen wasteland under a black-crimson sky; high in the centre-top burns a single enormous forbidden star, blinding white-gold at its core, with eight sharp rays and a crimson corona, cracking the sky with red energy lines; black jagged ice spires, red light reflected on obsidian ice, embers and dark snow swirling. Composition: the middle 55% is calmer and less detailed because a game reel frame will cover it (keep the star itself above the frame area, near the top centre); the upper-left area has room for a game logo; the lower-right foreground is a flat dark ice ledge where a character will stand. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated crimson, black and gold colours, intense glowing light, strong cinematic rim lighting, very high detail, crisp edges, ominous epic atmosphere. No characters, no text, no letters, no logo, no UI, no watermark, no signature.
```

### bg_mystery.png — Mystery Workshop (Mystery Bonus)
```
Wide 16:9 background painting for a premium online slot game. Scene: a magical toymaker's workshop at night inside a giant hollow snowy tree: shelves of wrapped presents with glowing ribbons, floating gift boxes, curious brass gadgets, candles, purple and cyan magical sparkles drifting, a round window showing the snowy night and the moon, warm violet ambient light. Composition: the middle 55% is calmer and less detailed because a game reel frame will cover it; the upper-left area has room for a game logo; the lower-right foreground is a flat wooden workbench edge where a character will stand. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated violet, cyan and gold colours, strong cinematic rim lighting, very high detail, crisp edges, mysterious playful atmosphere. No characters, no text, no letters, no logo, no UI, no watermark, no signature.
```

---

## 2. Reel frame and multiplier orb

### frame.png — reel frame (transparent, 2400×1800)
```
Game UI asset for a premium online slot game: an ornate rectangular reel frame, front view, perfectly symmetrical. The frame is made of frosted white marble and polished silver with gold filigree, carved snowflake ornaments, frosted pine garlands with small red berries and golden baubles wrapped around the corners, and icicles hanging from the bottom edge. At the top centre the frame rises into a large round socket that holds a glowing crystal orb (leave the orb socket empty — just the ornate ring around a dark hole). The inner opening is an empty rectangle with a 3:2 width-to-height ratio (for 6 columns by 4 rows of square symbols) and is completely empty and transparent. Thick, chunky, readable frame. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, glossy metal with bright specular highlights, strong rim lighting, very high detail, crisp edges, Christmas winter fantasy. Transparent background PNG (if transparency is not possible: a flat solid mid-grey #808080 background with no shadow and no gradient, and the inner opening also flat #808080). No text, no letters, no symbols inside the frame, no watermark.
```

### grid_bg.png — panel behind the symbols (opaque, 2400×1600)
```
Seamless flat texture for the inside of a slot game reel window, 3:2 aspect ratio: dark midnight-blue frozen stone slab with subtle cracks and faint frost patterns, very dark and low contrast so bright symbols placed on top read clearly, a slight soft vignette towards the edges, a few tiny cold sparkles. Front view, evenly lit, no perspective. Art style: painterly digital texture for premium online slot game art, crisp detail. No text, no objects, no symbols, no grid lines, no watermark.
```

### orb.png — Current multiplier orb (transparent, 1024×1024)
```
Game UI asset for a premium online slot game: a large glossy crystal sphere, front view, centred. Inside the sphere swirls a miniature aurora storm of violet and teal light with crackling white lightning, and a bright glowing core in the centre (leave the centre clear enough for a number to be printed over it later). Strong glassy reflections and highlights on the sphere surface, a thin ring of frosted silver around it. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated colours, intense inner glow, very high detail, crisp edges. Transparent background PNG (if transparency is not possible: flat solid mid-grey #808080 background, no shadow). No text, no numbers, no letters, no watermark.
```

---

## 3. Hero and logo

The hero is an original character: **Aurelia, the Frost Warden**, keeper of the Winterlights.

### hero_full.png — full-body hero for the right side (transparent, 1600×2400)
```
Full-body character illustration for a premium online slot game, an original heroine: Aurelia, the Frost Warden, a confident young winter sorceress-warrior in her twenties with long flowing platinum-white hair blowing in the wind, determined glowing ice-blue eyes, a slight smile. She wears ornate fitted armour of frosted silver and gold with snowflake engravings over a deep midnight-blue tunic, a long flowing crimson-and-gold cloak with white fur trim billowing behind her, gold bracers, tall silver boots. In her right hand she holds a tall staff topped with a glowing golden star-lantern radiating warm light; her left hand is raised with swirling teal aurora magic and snowflakes around her fingers. Heroic three-quarter pose, body turned towards the left of the image as if looking at the game reels, standing firmly on the ground, full body visible from head to boots. Arms, staff, hair and cloak are clearly separated from the body silhouette (for later animation rigging). Strong rim light in teal from behind and warm gold light from the lantern on her face. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated colours, glossy metal with bright specular highlights, heroic stylised proportions, very high detail, crisp edges, Christmas winter fantasy. Transparent background PNG (if transparency is not possible: flat solid mid-grey #808080 background, no shadow, no ground). No text, no watermark.
```

### hero_portrait.png — bust for the logo emblem (transparent, 1500×1500)
```
Bust portrait illustration for a premium online slot game logo emblem, an original heroine: Aurelia, the Frost Warden, a confident young winter sorceress with long flowing platinum-white hair, glowing ice-blue eyes, a determined expression, ornate frosted silver and gold armour with snowflake engravings, a crimson cloak with white fur collar. She holds a staff topped with a glowing golden star-lantern diagonally across the frame, its light rising behind her shoulder. Behind her is a circular emblem: a ring of golden holly and pine laurel, with violet and teal aurora magic flaring out from behind the ring and small golden sparks. Head and shoulders centred in the upper two-thirds; the lower third is left empty for a title banner to be placed over it. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated colours, strong rim lighting, glossy metal highlights, very high detail, crisp edges. Transparent background PNG (if transparency is not possible: flat solid mid-grey #808080 background, no shadow). No text, no letters, no watermark.
```

### hero_cast.png — action pose for the max-win screen (transparent, 1600×2000)
```
Full-body action illustration for a premium online slot game, an original heroine: Aurelia, the Frost Warden, a young winter sorceress-warrior with long platinum-white hair whipping in the wind, ornate frosted silver and gold armour, a crimson-and-gold cloak with white fur trim flaring dramatically behind her. Dynamic pose: lunging forward, thrusting her glowing star-lantern staff high and to the upper left, a bolt of brilliant golden starlight and teal aurora energy shooting from the lantern; snow and sparks bursting around her. Full body visible, side three-quarter view. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated colours, intense glow, strong rim lighting, heroic stylised proportions, very high detail, crisp edges. Transparent background PNG (if transparency is not possible: flat solid mid-grey #808080 background, no shadow, no ground). No text, no watermark.
```

### logo_title.png — game title lettering (transparent, 2400×1000; best in Ideogram)
```
Game logo title lettering for a premium online slot game. The main word "WINTERLIGHTS" in huge, bold, chunky fantasy capital letters with sharp serifs, made of polished gold metal with bevelled edges, bright specular highlights and a thin dark outline, frost and small icicles on the top edges of the letters, a soft teal aurora glow behind. Beneath it, smaller on a curved ornate ribbon banner of deep crimson with gold trim, the subtitle "THE MIDNIGHT CURRENT" in clean silver capital letters. Slight upward arch to the main word. Centred, front view. Art style: premium online slot game art, glossy cel-shaded 3D-looking lettering, very crisp edges, high detail. Transparent background PNG (if transparency is not possible: flat solid mid-grey #808080 background, no shadow). Spell the words exactly: WINTERLIGHTS and THE MIDNIGHT CURRENT. No other text, no watermark.
```

---

## 4. Symbols (each 1024×1024, transparent, centred, filling about 85% of the canvas)

All symbols must read clearly at 120 px. Keep the same lighting direction (light from the upper left, teal rim light from behind) for every symbol.

### sym_H1.png — Midnight Stag (top pay)
```
Slot game symbol icon for a premium online slot game: the head and neck of a majestic magical white stag, three-quarter front view, with enormous branching golden antlers hung with tiny glowing star ornaments and frosted holly, a gold-and-crimson ornamental collar, glowing ice-blue eyes, a few snowflakes and sparkles around it. Bold, chunky, centred, filling 85% of the square canvas, readable at very small size. Lighting from the upper left with a teal rim light from behind. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated colours, glossy gold with bright specular highlights, very high detail, crisp edges, Christmas winter fantasy. Transparent background PNG (if transparency is not possible: flat solid mid-grey #808080 background, no shadow). No frame, no tile, no text, no watermark.
```

### sym_H2.png — Snow Owl
```
Slot game symbol icon for a premium online slot game: a magnificent snowy owl with fluffy white feathers tipped with silver, big glowing amber-gold eyes, wings slightly raised, wearing a small golden crown with a blue gem, perched on a frosted pine branch with red berries. Front view, bold, chunky, centred, filling 85% of the square canvas, readable at very small size. Lighting from the upper left with a teal rim light from behind. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated colours, glossy highlights, very high detail, crisp edges, Christmas winter fantasy. Transparent background PNG (if transparency is not possible: flat solid mid-grey #808080 background, no shadow). No frame, no tile, no text, no watermark.
```

### sym_H3.png — Star Lantern
```
Slot game symbol icon for a premium online slot game: an ornate antique hanging lantern of polished gold metal with filigree and snowflake cut-outs, deep blue glass panels, and a brilliant glowing golden star floating inside it, radiating warm light; a little snow on its top cap and a curled hanging hook. Front view, bold, chunky, centred, filling 85% of the square canvas, readable at very small size. Lighting from the upper left with a teal rim light from behind. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated colours, glossy gold with bright specular highlights, strong inner glow, very high detail, crisp edges, Christmas winter fantasy. Transparent background PNG (if transparency is not possible: flat solid mid-grey #808080 background, no shadow). No frame, no tile, no text, no watermark.
```

### sym_H4.png — Gilded Gift
```
Slot game symbol icon for a premium online slot game: a luxurious Christmas present box wrapped in glossy deep crimson paper with gold embossed snowflake patterns, tied with a thick shiny gold satin ribbon and a big elaborate bow, a sprig of holly on top, a few golden sparkles. Three-quarter front view, bold, chunky, centred, filling 85% of the square canvas, readable at very small size. Lighting from the upper left with a teal rim light from behind. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated colours, glossy highlights, very high detail, crisp edges. Transparent background PNG (if transparency is not possible: flat solid mid-grey #808080 background, no shadow). No frame, no tile, no text, no watermark.
```

### sym_H5.png — Silver Bell
```
Slot game symbol icon for a premium online slot game: a large ornate polished silver sleigh bell with engraved gold snowflake bands, a golden clapper, tied with a crimson velvet bow and a sprig of pine and holly with red berries. Three-quarter front view, bold, chunky, centred, filling 85% of the square canvas, readable at very small size. Lighting from the upper left with a teal rim light from behind. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated colours, glossy metal with bright specular highlights, very high detail, crisp edges. Transparent background PNG (if transparency is not possible: flat solid mid-grey #808080 background, no shadow). No frame, no tile, no text, no watermark.
```

### sym_L1.png — Ruby Ornament (low pay)
```
Slot game low-value symbol icon for a premium online slot game: a faceted ruby-red crystal Christmas ornament shaped like a rounded heart-cut gem, set in a gold filigree cap with a small gold loop on top, sharp glossy facets with bright white reflections and red inner glow. Front view, bold, simple, chunky, centred, filling 75% of the square canvas, instantly readable at very small size. Lighting from the upper left. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated colours, glossy gem highlights, crisp edges. Transparent background PNG (if transparency is not possible: flat solid mid-grey #808080 background, no shadow). No frame, no tile, no text, no watermark.
```

### sym_L2.png — Emerald Ornament (low pay)
```
Slot game low-value symbol icon for a premium online slot game: a faceted emerald-green crystal Christmas ornament shaped like a teardrop-cut gem, set in a gold filigree cap with a small gold loop on top, sharp glossy facets with bright white reflections and green inner glow. Front view, bold, simple, chunky, centred, filling 75% of the square canvas, instantly readable at very small size. Lighting from the upper left. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated colours, glossy gem highlights, crisp edges. Transparent background PNG (if transparency is not possible: flat solid mid-grey #808080 background, no shadow). No frame, no tile, no text, no watermark.
```

### sym_L3.png — Sapphire Ornament (low pay)
```
Slot game low-value symbol icon for a premium online slot game: a faceted sapphire-blue crystal Christmas ornament shaped like a six-pointed snowflake-cut gem, set in a gold filigree cap with a small gold loop on top, sharp glossy facets with bright white reflections and blue inner glow. Front view, bold, simple, chunky, centred, filling 75% of the square canvas, instantly readable at very small size. Lighting from the upper left. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated colours, glossy gem highlights, crisp edges. Transparent background PNG (if transparency is not possible: flat solid mid-grey #808080 background, no shadow). No frame, no tile, no text, no watermark.
```

### sym_S.png — Solstice Star (scatter; best in Ideogram)
```
Slot game scatter symbol for a premium online slot game: a radiant eight-pointed golden star of polished metal and crystal, with a blazing white-gold core and sharp light rays, encircled by a wreath of frosted pine and holly with red berries. Across the lower half, a bold banner word "BONUS" in chunky glossy gold fantasy capital letters with a dark outline and icy frost on top of the letters. Front view, bold, centred, filling 90% of the square canvas, readable at very small size. Lighting from the upper left with a teal rim light. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated colours, glossy gold with bright specular highlights, intense glow, very high detail, crisp edges. Transparent background PNG (if transparency is not possible: flat solid mid-grey #808080 background, no shadow). Spell the word exactly: BONUS. No other text, no frame, no watermark.
```

### sym_M.png — Mystery Gift
```
Slot game special symbol for a premium online slot game: a mysterious magical gift box wrapped in deep violet paper with glowing cyan rune-like swirl patterns (abstract, not letters), tied with a luminous cyan ribbon and bow, the lid slightly lifted with bright magical violet and cyan light and sparkles spilling out from inside, a large glowing question-mark shape made of light hovering above the lid. Three-quarter front view, bold, chunky, centred, filling 85% of the square canvas, readable at very small size. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated colours, intense magical glow, very high detail, crisp edges. Transparent background PNG (if transparency is not possible: flat solid mid-grey #808080 background, no shadow). No text other than the glowing question-mark shape, no frame, no watermark.
```

### sym_W.png — Aurora Wild (framed tile, like the hero tile in your reference)
```
Slot game wild symbol tile for a premium online slot game: a square tile with an ornate gold frame with small snowflake corner ornaments. Inside: a close-up portrait of an original heroine, Aurelia the Frost Warden — a young winter sorceress with flowing platinum-white hair, glowing ice-blue eyes and a fierce determined expression — against a background of swirling green-teal and violet aurora light. Across the bottom of the tile, a bold word "WILD" in chunky glossy gold fantasy capital letters with a dark outline. Leave the upper-right corner of the tile slightly calmer, because a multiplier badge will be placed there. Front view, filling the whole square canvas. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated colours, glossy gold frame with bright specular highlights, strong rim lighting, very high detail, crisp edges. Spell the word exactly: WILD. No other text, no watermark.
```

### sym_WF.png — Frost Trail Wild (framed tile)
```
Slot game wild symbol tile for a premium online slot game: a square tile with an ornate frosted silver frame encrusted with ice crystals and small icicles. Inside: a huge intricate glowing snowflake of pale blue ice crystal at the centre, with a trail of frost streaking off to the left as if it is moving fast, against a deep icy-blue background with sparkles. Across the bottom of the tile, a bold word "WILD" in chunky glossy icy-silver fantasy capital letters with a dark blue outline. Leave the upper-right corner calmer for a multiplier badge. Front view, filling the whole square canvas. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated cyan and white colours, glossy ice highlights, very high detail, crisp edges. Spell the word exactly: WILD. No other text, no watermark.
```

### sym_WE.png — Eternal Wild (full reel, tall 1:4, 512×2048)
```
Tall vertical slot game symbol for a premium online slot game, exactly 1:4 width-to-height: an expanded wild that fills an entire reel column. An ornate tall gold frame with snowflake ornaments at the top and bottom; inside, Aurelia the Frost Warden — an original young winter sorceress with flowing platinum-white hair, frosted silver and gold armour and a crimson cloak — stands full-length in the centre holding her glowing golden star-lantern staff upright, enveloped in a vertical pillar of brilliant golden and violet light rising from the bottom to the top, with snow and sparks swirling around. A bold word "WILD" in chunky glossy gold fantasy capital letters near the bottom. Leave the top 12% calmer for a multiplier badge. Front view, filling the whole tall canvas. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated colours, intense glow, glossy gold highlights, very high detail, crisp edges. Spell the word exactly: WILD. No other text, no watermark.
```

### sym_FM.png — Frost Mark overlay (transparent)
```
Slot game overlay effect for a premium online slot game: a square patch of crackling frost and ice crystals forming a delicate frozen ring with a faint glowing snowflake pattern in the middle, pale cyan and white, mostly translucent so a symbol underneath stays visible; denser frost at the corners, thin icy cracks, tiny sparkles. Front view, filling the whole square canvas. Art style: premium online slot game art, painterly digital illustration with clean crisp edges, glowing cyan highlights. Transparent background PNG with semi-transparent frost (if transparency is not possible: on a flat solid pure black background so it can be used with additive blending). No text, no watermark.
```

---

## 5. Feature and bonus art

### fx_vault_door.png — Solstice Vault entry (transparent, 2048×2048)
```
Game asset for a premium online slot game: a massive round treasure vault door seen straight on, made of polished gold and frosted steel, engraved with a radiant sun-and-star solstice emblem at its centre, concentric rings of locking bolts, snowflake ornaments, frost creeping across the lower edge; the door is slightly ajar with blinding golden light spilling from the gap. Centred, filling 90% of the canvas. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated gold colours, glossy metal with bright specular highlights, intense glow, very high detail, crisp edges. Transparent background PNG (if transparency is not possible: flat solid mid-grey #808080 background, no shadow). No text, no watermark.
```

### fx_forbidden_star.png — Forbidden Star emblem (black background, 2048×2048)
```
Game visual effect asset for a premium online slot game: a gigantic forbidden star exploding with power, centred: a blinding white-gold core, eight long razor-sharp rays, a burning crimson corona, cracks of red energy radiating outward, embers and dark ice shards flying. Centred, filling 90% of the canvas. Art style: premium online slot game art, painterly digital illustration with clean edges, extremely intense glow, bold saturated crimson, gold and white colours, very high detail. On a flat solid pure black background (for additive blending). No text, no watermark.
```

### fx_mystery_door_closed.png and fx_mystery_door_open.png — Mystery doors (transparent, 1024×1536)
```
Game asset for a premium online slot game: a tall arched magical wooden door, front view, 2:3 aspect ratio, made of dark carved wood with ornate gold hinges, violet glowing rune-like swirl inlays (abstract, not letters), a frosted wreath of holly hanging at the top, and a large glowing cyan question-mark shape carved in the centre panel; snow on the door frame. Centred, filling the whole canvas. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated violet, cyan and gold colours, glossy highlights, very high detail, crisp edges. Transparent background PNG (if transparency is not possible: flat solid mid-grey #808080 background, no shadow). No text other than the question-mark shape, no watermark.
```
For the open version, generate again with: `the same door swung wide open, with blinding violet and golden magical light pouring out of the doorway and sparkles bursting forward` in place of `a large glowing cyan question-mark shape carved in the centre panel`.

### fx_feature_spin_icons.png — Mini / Mega feature emblems (transparent, 2048×1024, two icons side by side)
```
Two game emblems side by side for a premium online slot game, each centred in its half of a 2:1 canvas with clear empty space between them. Left: a round frosted-silver medallion with a glowing pale-cyan snowflake and three small floating ice wilds around it (the "mini" emblem). Right: a larger, more elaborate round gold and violet medallion with a blazing magenta-and-teal aurora crown above it and five floating golden sparks (the "mega" emblem), clearly grander than the left one. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated colours, glossy metal highlights, intense glow, very high detail, crisp edges. Transparent background PNG (if transparency is not possible: flat solid mid-grey #808080 background, no shadow). No text, no numbers, no watermark.
```

---

## 6. Win banners (transparent, 2400×1000; best in Ideogram)

Make one per tier: change only the word and the colour line.

| File | Word | Colour line |
|---|---|---|
| `win_big.png` | BIG WIN | `silver and icy-blue letters` |
| `win_mega.png` | MEGA WIN | `gold letters with teal glow` |
| `win_epic.png` | EPIC WIN | `gold letters with violet glow` |
| `win_legendary.png` | LEGENDARY WIN | `blazing gold letters with crimson glow` |
| `win_max.png` | MAX WIN | `white-gold letters with a crimson and gold starburst` |

```
Win celebration title for a premium online slot game: the words "BIG WIN" in huge, bold, chunky fantasy capital letters, silver and icy-blue letters, with bevelled glossy metal surfaces, bright specular highlights and a thick dark outline, frost on the top edges of the letters, set over a short ornate banner of golden pine and holly with sparkles and light rays bursting from behind. Slight upward arch, centred, front view, filling 85% of the canvas width. Art style: premium online slot game art, glossy cel-shaded 3D-looking lettering, very crisp edges, high detail. Transparent background PNG (if transparency is not possible: flat solid mid-grey #808080 background, no shadow). Spell the words exactly: BIG WIN. No other text, no numbers, no watermark.
```

---

## 7. Bet-mode cards (transparent, 1024×1024 each)

Card icons for the mode menu (like the cards in your reference).

| File | Icon description to paste |
|---|---|
| `mode_base.png` | `a single glowing golden Solstice Star wrapped in a small pine-and-holly wreath` |
| `mode_ante.png` | `two glowing golden Solstice Stars side by side with a frosty snowflake wild floating between them` |
| `mode_superante.png` | `a cluster of five glowing golden Solstice Stars and two aurora-swirled wilds bursting with violet and teal light` |

```
Menu card icon for a premium online slot game: ICON DESCRIPTION. Centred, bold, chunky, filling 80% of the square canvas, readable at small size, lighting from the upper left with a teal rim light. Art style: premium online slot game art, painterly digital illustration with clean cel-shaded edges, bold saturated colours, glossy gold highlights, intense glow, very high detail, crisp edges, Christmas winter fantasy. Transparent background PNG (if transparency is not possible: flat solid mid-grey #808080 background, no shadow). No text, no numbers, no frame, no watermark.
```
Replace `ICON DESCRIPTION` with the text from the table.

---

## 8. Control bar buttons (transparent, 2048×1024 sheet)

```
Game UI button sheet for a premium online slot game, front view, all items laid out in a neat grid with clear empty space between them, nothing overlapping: (1) a large round SPIN button made of frosted silver with a gold rim and a curved arrow made of ice in the centre; (2) a smaller round autoplay button with a looping arrow; (3) a smaller round turbo button with a lightning bolt made of ice; (4) a smaller round menu button with three horizontal bars; (5) a small round minus button; (6) a small round plus button; (7) a wide dark midnight-blue rounded panel with a thin gold edge, empty inside, for displaying numbers. All buttons share one style: frosted silver and deep midnight-blue enamel with gold trim, a subtle snowflake engraving, glossy highlights, clear readable icons in white. Art style: premium online slot game UI art, clean cel-shaded edges, bold colours, very crisp edges. Transparent background PNG (if transparency is not possible: flat solid mid-grey #808080 background, no shadow). No text, no numbers, no letters, no watermark.
```

---

## 9. Particles and effects (black background for additive blending)

### fx_particles.png — sprite sheet (2048×2048, 4×4 grid)
```
Visual effects sprite sheet for a premium online slot game: a 4 by 4 grid of separate glowing particles, each centred in its own square cell with empty space around it, nothing touching the cell edges: soft round snowflakes, sharp six-pointed snowflake crystals, four-pointed white star sparkles, golden glitter specks, small teal aurora wisps, violet magic sparks, ice shards, and soft round light orbs in white, gold, teal and violet. Bright glowing particles with soft falloff. Art style: clean crisp game VFX art. On a flat solid pure black background (for additive blending). No text, no grid lines, no watermark.
```

### fx_aurora_ribbon.png — aurora streak (4096×1024)
```
Visual effects asset for a premium online slot game: a single long horizontal flowing ribbon of aurora borealis light, waving gently across the whole width, bright green-teal at the core fading to violet at the edges, with soft vertical light streaks rising from it like curtains; smooth and glowing. On a flat solid pure black background (for additive blending). No stars, no landscape, no text, no watermark.
```

### fx_win_burst.png — win light burst (2048×2048)
```
Visual effects asset for a premium online slot game: a radial burst of golden light rays from a bright white-gold centre, with rotating star sparkles, small snowflakes and glittering gold dust flying outward in a circle, soft glow falloff. Centred. On a flat solid pure black background (for additive blending). No text, no watermark.
```
