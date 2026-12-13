# SNOWGLOBE: The Keeper's Wish — Artwork prompts

Each prompt below is complete on its own; copy one code block at a time into your image generator.

**How to use**
- Generate each asset separately. The game loads each one from `frontend/public/art/<name>.webp`, where `<name>` is the file name above its prompt without `.png` (for example `H1.webp`, `bg_base.webp`). Images are trimmed to their visible edges and stored as transparent WebP at in-game size.
- Any file that is missing falls back to the placeholder art drawn in code (`frontend/src/render/art.ts`), so assets can arrive one at a time.
- `wren_sheet.png` is a reference only: it is kept in `docs/art/`, not loaded by the game.
- `frame.png` is placed using measured positions of its board opening and orb cradle (`FRAME_ART` in `frontend/src/render/view.ts`). A replacement frame needs those numbers measured again.
- **Transparent assets:** if your tool cannot export transparency, the prompt asks for a flat light-grey background; remove it with any background remover.
- **Text:** for assets with lettering (logo, banners), Ideogram renders text best. With other tools, generate the artwork, then add the lettering in an editor if the letters come out wrong.
- **Consistency:** generate Wren's character sheet first (prompt 3.1). Use it as the character/style reference for every other prompt that shows her.
- **Layout (matches your reference):**
  - The logo, with Wren's bust, sits at the top-left.
  - The 5×5 board is in a frosted silver-glass frame in the centre, with the Snowfall multiplier orb at its top centre.
  - Wren stands full-body on the right, on the windowsill.
  - The control bar runs along the bottom.

---

## 1. Backgrounds

All backgrounds share one composition:
- The centre 50% of the width is calm and low in detail, because the board frame covers it.
- The upper-left is open for the logo.
- The lower-right foreground is a flat, clear stretch of windowsill where Wren stands.

### bg_base.png — The Frosted Windowsill (base game, 16:9, 3840×2160)
```
Wide 16:9 background painting for a premium online slot game. Scene: the view from inside a cosy old clockmaker's workshop at night, looking out through a large frosted window: outside, a quiet snowy hillside town with small timber houses and glowing warm-gold windows, snow-laden pine trees, a little stone lighthouse on a frozen bay in the distance, and a deep midnight-blue sky with soft stars and gently falling snow. The window frame is dark polished wood with frost ferns growing in the glass corners and a thick layer of snow along the outside ledge. In the foreground, the inside of a wide wooden windowsill runs along the bottom of the image, with a few brass gears, a small spool of red ribbon and a sprig of holly at the far left. Warm amber candlelight from inside the room glows from the lower right. Composition: the middle 50% of the image is calm and less detailed because a game board frame will cover it; the upper-left is open night sky with room for a logo; the lower-right foreground is an empty flat stretch of windowsill where a character will stand. Art style: premium online slot game art, painterly digital illustration with clean edges, rich saturated colours, cool blue moonlight against warm candle-gold, soft glow, very high detail, crisp, magical and cosy winter-night atmosphere. No characters, no Santa, no reindeer, no text, no letters, no logo, no UI, no watermark, no signature.
```

### bg_base_portrait.png — The Frosted Windowsill (mobile, 9:16, 2160×3840)
```
Tall 9:16 portrait background painting for a premium mobile slot game. Scene: the view from inside a cosy old clockmaker's workshop at night through a large frosted window: a snowy hillside town with timber houses and glowing warm-gold windows, snowy pine trees, a small stone lighthouse on a frozen bay, a deep midnight-blue starry sky with gently falling snow; dark polished wooden window frame with frost ferns in the glass corners. Composition: the top 18% is open night sky for a game logo; the middle 55% is calm and low in detail because a square game board will cover it; the bottom 25% shows the inside of a wooden windowsill with a few brass gears and a sprig of holly, slightly darker so on-screen buttons read clearly. Art style: premium online slot game art, painterly digital illustration with clean edges, rich saturated colours, cool blue moonlight against warm candle-gold, very high detail, crisp, magical cosy atmosphere. No characters, no Santa, no reindeer, no text, no letters, no logo, no UI, no watermark, no signature.
```

### bg_free.png — The Globe Is Shaken (free spins, 16:9, 3840×2160)
```
Wide 16:9 background painting for a premium online slot game. Scene: the same cosy clockmaker's workshop window at night, but the world outside has turned magical: a swirling blizzard of glittering snow spirals through the air as if the whole town were inside a shaken snow globe; the sky glows violet, rose and soft gold; ribbons of sparkling snow curl around the timber houses and the small stone lighthouse, whose lamp throws a golden beam across the frozen bay; tiny points of light dance in the snow. Dark polished wooden window frame with frost ferns, inside wooden windowsill along the bottom with brass gears. Composition: the middle 50% is calm and less detailed because a game board frame will cover it; the upper-left has open sky for a logo; the lower-right foreground is an empty flat stretch of windowsill where a character will stand. Art style: premium online slot game art, painterly digital illustration with clean edges, bold saturated violet, rose and gold, intense glittering light, strong rim light, very high detail, crisp, joyful magical atmosphere. No characters, no Santa, no reindeer, no text, no letters, no logo, no UI, no watermark, no signature.
```

---

## 2. Frame, orb and UI pieces

### frame.png — The Board Frame (transparent, 2400×2400)
```
A square ornamental frame for a 5 by 5 slot game board, front view, perfectly symmetrical, on a transparent background (or flat light-grey if transparency is unavailable). The frame is made of frosted silver and clear glass, like the rim of a precious snow globe: a polished silver outer band with delicate engraved snowflakes and holly leaves, an inner rim of thick bevelled glass catching cold blue highlights, soft snow piled along the top edge with a few icicles hanging down, and four round silver bosses with tiny glass gems at the corners. At the top centre the frame rises into a round silver cradle about 18% of the frame width, empty in the middle, where a glowing orb will sit. The inner area is fully empty and transparent, about 82% of the frame width, square. Art style: premium online slot game UI art, glossy metal and glass with bright specular highlights, clean crisp edges, very high detail. No text, no letters, no symbols inside, no watermark.
```

### orb.png — The Snowfall Orb (transparent, 1024×1024)
```
A round glowing glass orb for a slot game multiplier display, front view, centred, on a transparent background (or flat light-grey if transparency is unavailable). Inside the clear glass sphere, a tiny swirling snowstorm of glittering white flakes circles around an empty, softly lit centre where a number will be placed; the glass has a bright highlight in the upper left and a cold blue rim light; a slim brass ring with small rivets wraps the orb's equator. A soft icy-blue glow surrounds the whole orb. Art style: premium online slot game UI art, glossy glass, luminous, crisp edges, very high detail. No text, no numbers, no letters, no watermark.
```

### buy_button.png — Buy Free Spins tag (transparent, 1024×640)
```
A game button shaped like a hanging glass gift tag for a premium online slot game, on a transparent background (or flat light-grey if transparency is unavailable). The tag is thick frosted glass with a silver rim, hanging from a short red velvet ribbon tied in a bow at the top; inside the glass, a tiny snow globe with a pine tree and swirling snow is visible at the left side; the right two thirds of the tag are a clean, empty, softly glowing area where text will be placed. Cool blue highlights and a warm gold edge glow. Art style: premium online slot game UI art, glossy glass and metal, crisp edges, very high detail. No text, no letters, no numbers, no watermark.
```

### spin_button.png — Spin button (transparent, 1024×1024)
```
A round spin button for a premium online slot game, front view, on a transparent background (or flat light-grey if transparency is unavailable). It looks like the top of a snow globe seen from above: a domed clear glass circle with soft snow swirling inside, a curved white arrow made of falling snowflakes circling clockwise around the centre, a thick polished silver rim with engraved snowflakes, and a bright highlight across the upper left of the glass. Art style: premium online slot game UI art, glossy glass and metal, luminous, crisp edges, very high detail. No text, no letters, no watermark.
```

---

## 3. Wren, the Globe Keeper

Wren is a young lamplighter of about 17 who keeps the town's snow globes wound and glowing. She has warm brown skin with freckles, curly dark-auburn hair under a cream knitted hat with a red band and pompom, bright hazel eyes and a kind, determined smile. She wears a long teal-blue wool coat with brass buttons, a red knitted scarf, fingerless gloves and sturdy brown boots. A large brass winding key is fixed to the back of her coat, like a clockwork toy's. She carries a tall brass lantern pole with a glass lantern glowing gold at the top.

### 3.1 wren_sheet.png — Character sheet (reference, 16:9)
```
Character design sheet for a premium online slot game hero, plain light-grey background. Wren, the Globe Keeper: a young lamplighter of about 17 with warm brown skin and freckles, curly dark-auburn hair under a cream knitted hat with a red band and white pompom, bright hazel eyes, a kind determined smile; long teal-blue wool coat with polished brass buttons, a red knitted scarf, fingerless grey gloves, sturdy brown lace-up boots; a large brass clockwork winding key fixed to the back of her coat; she holds a tall slim brass lantern pole topped by a glass lantern glowing warm gold. Show her full body three times: front view, three-quarter view, and back view (showing the winding key), plus a head close-up with a happy expression and one with a surprised, delighted expression. Consistent proportions and colours across all views. Art style: premium online slot game character art, painterly digital illustration with clean edges, bold saturated colours, soft rim lighting, very high detail. Not Santa, not an elf, no reindeer. No text, no letters, no watermark.
```

### 3.2 hero.png — Wren full body (transparent, 1600×2800)
```
Full-body character illustration for a premium online slot game, on a transparent background (or flat light-grey if transparency is unavailable). Wren, the Globe Keeper: a young lamplighter of about 17 with warm brown skin and freckles, curly dark-auburn hair under a cream knitted hat with a red band and white pompom, bright hazel eyes, a warm confident smile; long teal-blue wool coat with brass buttons, red knitted scarf blowing slightly to the side, fingerless grey gloves, brown lace-up boots; a large brass clockwork winding key on the back of her coat, visible over her shoulder. She stands in a relaxed heroic pose turned three-quarters to the left (towards the centre of the screen), feet planted, one hand resting on a tall brass lantern pole whose glass lantern glows warm gold above her head, the other hand raised slightly as if about to shake a snow globe. Soft cool rim light from the left, warm lantern light from above. Full figure from hat to boots, nothing cropped. Art style: premium online slot game character art, painterly digital illustration with clean cel-shaded edges, bold saturated colours, glossy highlights, very high detail, crisp edges. No text, no watermark.
```

### 3.3 hero_win.png — Wren celebrating (transparent, 1600×2800)
```
Full-body character illustration for a premium online slot game, on a transparent background (or flat light-grey if transparency is unavailable). Wren, the Globe Keeper (young lamplighter, about 17, warm brown skin and freckles, curly dark-auburn hair under a cream knitted hat with a red band and white pompom, teal-blue wool coat with brass buttons, red scarf, fingerless gloves, brown boots, a large brass winding key on her back) is celebrating a big win: she holds a glowing snow globe high above her head with both hands, laughing, the globe bursting with swirling golden snow and light, her scarf and coat tails lifting in the swirl; her brass lantern pole leans against her shoulder. Turned three-quarters to the left. Full figure, nothing cropped. Art style: premium online slot game character art, painterly digital illustration with clean cel-shaded edges, bold saturated colours, strong golden glow, very high detail, crisp edges. No text, no watermark.
```

---

## 4. Logo

### logo.png — SNOWGLOBE: The Keeper's Wish (transparent, 2400×1300)
```
Game logo for a premium online slot game, on a transparent background (or flat light-grey if transparency is unavailable). On the left, a round clear snow globe on a red-and-gold base; inside it, a head-and-shoulders bust of Wren, a young lamplighter with warm brown skin, freckles, curly dark-auburn hair, a cream knitted hat with a red band and white pompom and a red scarf, smiling, with soft snow swirling around her inside the glass. To the right, the word "SNOWGLOBE" in two lines ("SNOW" above "GLOBE") in big chunky rounded serif letters made of frosted white glass with an icy-blue inner glow, a thin silver outline and snow resting on the tops of the letters; below it, "The Keeper's Wish" in an elegant gold italic script. Small sparkles and snowflakes around the lettering. Art style: premium online slot game logo, glossy, luminous, crisp edges, very high detail. Spelled exactly: SNOWGLOBE, The Keeper's Wish. No other text, no watermark.
```

---

## 5. Symbols (each 1024×1024, transparent, centred, the object filling about 85% of the square)

Use the same style ending on every symbol so the set matches.

### H1.png — Clockwork Robin
```
A single slot game symbol on a transparent background (or flat light-grey if transparency is unavailable): a small clockwork robin made of polished brass and enamel, with a glossy red enamel breast, warm brown enamel wings, tiny visible brass gears at its side and a little winding key in its back, perched proudly and facing left, with a single sprig of holly at its feet. Centred, filling about 85% of the frame. Art style: premium online slot game symbol, glossy, painterly with clean cel-shaded edges, bold saturated colours, bright specular highlights, soft rim light, very high detail, crisp edges, readable at small size. No text, no letters, no watermark.
```

### H2.png — Brass Winding Key
```
A single slot game symbol on a transparent background (or flat light-grey if transparency is unavailable): a large ornate brass winding key, tilted diagonally, with a three-loop clover-shaped bow decorated with engraved snowflakes and a tiny red gem in the centre, gleaming polished metal with deep warm shadows. Centred, filling about 85% of the frame. Art style: premium online slot game symbol, glossy, painterly with clean cel-shaded edges, bold saturated colours, bright specular highlights, soft rim light, very high detail, crisp edges, readable at small size. No text, no letters, no watermark.
```

### H3.png — Music Box
```
A single slot game symbol on a transparent background (or flat light-grey if transparency is unavailable): a small open music box of deep plum-purple lacquered wood with gold trim, its lid open showing a tiny ballerina made of white porcelain spinning on a mirror, little golden music notes and sparkles rising from it. Three-quarter view. Centred, filling about 85% of the frame. Art style: premium online slot game symbol, glossy, painterly with clean cel-shaded edges, bold saturated colours, bright specular highlights, soft rim light, very high detail, crisp edges, readable at small size. No text, no letters, no watermark.
```

### H4.png — Tiny Lighthouse
```
A single slot game symbol on a transparent background (or flat light-grey if transparency is unavailable): a small toy lighthouse with red and white stripes standing on a little snowy rock, its glass lamp room glowing warm gold and casting a short soft beam of light to the right, snow on its red roof. Centred, filling about 85% of the frame. Art style: premium online slot game symbol, glossy, painterly with clean cel-shaded edges, bold saturated colours, bright specular highlights, soft rim light, very high detail, crisp edges, readable at small size. No text, no letters, no watermark.
```

### H5.png — Glass Sleigh-Bell
```
A single slot game symbol on a transparent background (or flat light-grey if transparency is unavailable): a round sleigh bell made of clear icy-blue glass, with a brass loop on top, two green holly leaves and a red berry tied with a small red ribbon, frosted patterns on the glass and a bright highlight. Centred, filling about 85% of the frame. Art style: premium online slot game symbol, glossy, painterly with clean cel-shaded edges, bold saturated colours, bright specular highlights, soft rim light, very high detail, crisp edges, readable at small size. No text, no letters, no watermark.
```

### L1.png — Ruby Marble
```
A single slot game symbol on a transparent background (or flat light-grey if transparency is unavailable): one large glass marble, deep ruby red, with a swirling white ribbon inside, a frosted snowflake etched faintly on its surface and a bright glossy highlight at the upper left. Centred, filling about 80% of the frame. Art style: premium online slot game symbol, glossy glass, bold saturated colour, bright specular highlights, crisp edges, readable at small size. No text, no letters, no watermark.
```

### L2.png — Emerald Marble
```
A single slot game symbol on a transparent background (or flat light-grey if transparency is unavailable): one large glass marble, rich emerald green, with a swirling white ribbon inside, a frosted snowflake etched faintly on its surface and a bright glossy highlight at the upper left. Centred, filling about 80% of the frame. Art style: premium online slot game symbol, glossy glass, bold saturated colour, bright specular highlights, crisp edges, readable at small size. No text, no letters, no watermark.
```

### L3.png — Sapphire Marble
```
A single slot game symbol on a transparent background (or flat light-grey if transparency is unavailable): one large glass marble, deep sapphire blue, with a swirling white ribbon inside, a frosted snowflake etched faintly on its surface and a bright glossy highlight at the upper left. Centred, filling about 80% of the frame. Art style: premium online slot game symbol, glossy glass, bold saturated colour, bright specular highlights, crisp edges, readable at small size. No text, no letters, no watermark.
```

### L4.png — Amber Marble
```
A single slot game symbol on a transparent background (or flat light-grey if transparency is unavailable): one large glass marble, warm golden amber, with a swirling white ribbon inside, a frosted snowflake etched faintly on its surface and a bright glossy highlight at the upper left. Centred, filling about 80% of the frame. Art style: premium online slot game symbol, glossy glass, bold saturated colour, bright specular highlights, crisp edges, readable at small size. No text, no letters, no watermark.
```

### W.png — Glass Wild
```
A single slot game symbol on a transparent background (or flat light-grey if transparency is unavailable): a large five-pointed star cut from clear, faceted crystal glass, glowing icy blue-white from within, with a silver rim and tiny snowflakes sparkling around it; across its centre, a dark-blue glass plaque with the word "WILD" in bold white serif capital letters with a silver outline. Centred, filling about 90% of the frame. Art style: premium online slot game symbol, glossy, luminous, painterly with clean cel-shaded edges, bright specular highlights, very high detail, crisp edges, readable at small size. Spelled exactly: WILD. No other text, no watermark.
```

### S.png — Snow Globe (Scatter)
```
A single slot game symbol on a transparent background (or flat light-grey if transparency is unavailable): a beautiful snow globe on a round red-lacquer and gold base; inside the clear glass dome, a tiny snowy pine tree with a golden star, a miniature timber cottage with a glowing window and swirling glittering snow; a bright highlight on the glass; a soft magical blue-and-gold glow around it. On the base, the word "BONUS" in small gold serif capital letters. Centred, filling about 90% of the frame. Art style: premium online slot game symbol, glossy glass and lacquer, luminous, painterly with clean cel-shaded edges, bold saturated colours, very high detail, crisp edges, readable at small size. Spelled exactly: BONUS. No other text, no watermark.
```

---

## 6. Banners (transparent, 2400×1200)

### banner_freespins.png
```
A celebratory banner for a premium online slot game, on a transparent background (or flat light-grey if transparency is unavailable): a wide ribbon of deep-blue velvet with silver edges, framed by swirling glittering snow, holly sprigs and a small snow globe at each end; across the ribbon, the words "FREE SPINS" in big chunky frosted-glass serif capital letters with an icy-blue glow and silver outline; beneath the ribbon, an empty glowing oval plaque where a number will be placed. Art style: premium online slot game UI art, glossy, luminous, crisp edges, very high detail. Spelled exactly: FREE SPINS. No other text, no numbers, no watermark.
```

### banner_bigwin.png
```
A celebratory win banner for a premium online slot game, on a transparent background (or flat light-grey if transparency is unavailable): a huge burst of golden light and swirling glittering snow erupting from a shattered snow globe at the bottom centre; across the middle, the words "BIG WIN" in massive chunky gold serif capital letters with a frosted white top edge, a deep-blue outline and bright sparkles; beneath, an empty glowing plaque where the win amount will be placed. Art style: premium online slot game UI art, glossy, luminous, very high detail, crisp edges. Spelled exactly: BIG WIN. No other text, no numbers, no watermark.
```

### banner_maxwin.png
```
A celebratory jackpot-style banner for a premium online slot game, on a transparent background (or flat light-grey if transparency is unavailable): an enormous glowing snow globe in the centre radiating golden light, with a whirlwind of glittering snow, gold coins and silver stars spiralling out; across the front, the words "MAX WIN" in huge chunky gold serif capital letters with a frosted white top edge and a deep-blue outline; beneath them, "10,000x" in bright white glowing numerals. Art style: premium online slot game UI art, glossy, luminous, intense light, very high detail, crisp edges. Spelled exactly: MAX WIN, 10,000x. No other text, no watermark.
```
