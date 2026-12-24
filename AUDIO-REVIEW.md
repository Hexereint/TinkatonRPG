# Night Forge • Audio review

Extract the ZIP and open a terminal in the folder with index.html. Run `python3 -m http.server 8731 --bind 127.0.0.1` (Windows with the Python launcher can use `py -m http.server 8731 --bind 127.0.0.1`). Open http://127.0.0.1:8731/ in a desktop browser with WebGL 2. Click the black title background or press a key to enable audio. Wait for the next ember strike. Use Ctrl+C in the terminal to end the server.

The standalone review ZIP used isolated storage keys. This release keeps the original production save, preference and playtest keys. No save file is included. Open the game in the same browser at the same site to continue an existing adventure.

## Listening route

- On Night Forge, check the quiet lead-in and a single steel ting on the embers. The cycle is 4.9 seconds and the contact is 1.2 seconds into the cycle. No menu music, ambience or repeating UI noise. Browser autoplay restrictions can suppress the first hit. Locked or late sounds are dropped.
- Choose New Game, then an empty file. Listen for Diancie's signal and the silent interruption. Fit a fragment and close Hammercraft. Walk with WASD, strike with Space, brace with Q and target Rock Smash with 1 and a click. Right click cancels. The map is M, Bag is I, Hammercraft is E and settings are under Esc. Try setting Music to zero to focus on the details. SFX controls ambience too.
- The game's built-in playtest menu can jump ahead. In the field, use ↑ ↑ ↓ ↓ ← → ← → A B, then Chapter Select. Try Dhelmise for the awakening and telegraphs. Ferry departure starts in Willowbank. Speak with Floatzel to board. Leave each preview card open long enough for the first hammer strike. Use the debug reset to leave the disposable playtest.
- For a quick comparison, the accompanying 12-second recording plays Hammer with a hit, Ice Beam, Anchor Shot and victory twice. The updated pass starts at 6 seconds. Both passes were captured through Chromium's SFX bus, spaced consistently and level adjusted. Music and ambience are excluded from this example.

## Source and scope

Based on Hexereint/TinkatonRPG main fcbb75f58da6ae378ebf8ae7800a6d813a18fa01. The observed gh-pages revision was 1cad011c660e0b14e882e87e93dc3a8851c27cd7. The separate review ZIP is for local testing. The index.html campaign is the target. The review ZIP excludes legacy prototypes, score-building tools and Git history. Existing credits and license files remain in place. No new dialogue, music compositions, sprite replacements, attack timing changes or persistence format changes.

OpenAI Sound supplied 18 original recordings. Thirteen one-shot sources produced 49 reusable samples, and five environmental recordings produced 12.2-second loop beds. See story/sound/sources.json for all original source hashes, durations and selected regions. Only trimmed, downmixed, resampled, levelled and faded material is used. No synthetic fallback or external audio calls. Private continuation files and raw recordings are excluded. The mixer contains 142 named recipes plus surface-dependent steps. See CUE-MAP.md for the full mapping.

## Dispatch and mix

| Event | Sound trigger |
| --- | --- |
| Title and menus | Existing Night Forge impact callback, quiet title controls, navigation ticks elsewhere, confirmation after action handlers, cancel and map state changes. The generic click handler excludes combat controls. |
| Bag, trade and forge | Equipment or pouch updates, berries, assignment, selection and placement, removal, verified shop purchase, quantity change, remolding result, Torkoal repair and Drednaw upgrade. |
| Progress | Coin, fragment and chest collection, reward pages, recruited member added, announced levels, victory. The silent restore path uses levelUp(false). |
| Movement | Successful player steps, alternate takes on wood, stone, foliage, snow and wet ground. Map defaults with mud override. One lead stride rather than a separate sound for every follower. Doors, travel, swap, leap, arrival, push, collision stun and anchor pull use state changes. |
| Prologue | CombatFX and resolved damage share the native simulation event. The existing queued sprite animation may continue after the contact. Onix has a separate rocky roar. |
| Act I | Final clip at 20% for the hammer, 24% for enemies, 35% for companion bursts. Sacred Sword uses its charge-to-flight callback and final contact. Double Iron Bash's second strike is 146 ms later, matching 34% of the 430 ms overlay. Missing art falls back to the action boundary. |
| Combat results | Damage, confirmed critical, block, counter, dodge, miss, wet, freeze, disable, break, shatter and KO. One sound per short group of simultaneous hits. Actual warning objects, wave continuation rows, crosscut callbacks, projectile release and attack results drive playback. |
| Bosses | Swampert's muddy waves, rocks and charge, Bisharp's entry, steel cuts and paired passes, Dhelmise's chains, pull, Undertow and Rupture, Skrelp entrance and Water Gun. |
| Cinematics | Original page identity survives party filtering. Awakening follows beats 3–30 with the first pebble silent. Post-battle silence is held on pages 1–3. The current returns at 12. Interception retains its exact clash and fall events. Visitors use walking poses. Boarding follows the moving riders, wake begins after 2.6 seconds and departure sounds at 3.18. The ferry loop never replays boarding. |
| Trailer and loading | Preview art cues once per card. Each animated transmog impact fires once at cel 6, 830–1000 ms, and stays silent when motion is reduced. No idle cel sounds. The loading bar uses accepted strikes and milestone counts 5, 11, 20, 30 and 50. |

The game retains its existing area scores, with a lower music bus and separate SFX and master controls. It decodes the 2.2 MB effects bank once after unlock and loads ambience per environment. The five environmental WAVs occupy about 2.9 MB in total. The music cache still retains at most three decoded tracks. The root mixer caps effects at 22 voices, varies playback without changing game RNG, pans field events by horizontal distance, clears transient sounds on blur or mute and stops all gameplay loops on return to title.

## Verification

- Run `node --test dev/test*.mjs` with recent Node.js. The original 55 checks and four new checks passed on Node 24. New checks cover the learnsets, boss definitions, item catalogue, sample regions, signal, peaks, loop seams, dialogue references and production keys.
- Headless Chromium loaded the root campaign over HTTP in an isolated profile. The test used browser-only instrumentation for playtest access and audio source logs. Normal rendering covered Night Forge, the opening, native movement and Rock Smash, five loading strikes, Dhelmise's arrival and boss turns. The software GPU was slow, so a second pass skipped GPU draw calls while running the actual scene, input, animation and Web Audio logic through the post-boss visitors, boarding, departure and nine preview cards. No debug bridge is included in the playable files.
- The test confirmed the locked title and one unlocked title source without a score, master and effects suppression, blur suspension and focus resumption, a separate save round trip, a purchase of two berries for 30 gold, warning then release of Anchor Shot, Undertow, the river transition, one departure and one impact per hammer card. No page or resource errors were logged in the completed scene pass. The boss victory and late-game paths used disposable playtest shortcuts.
- Limits include no physical phone, Safari or Firefox test, no complete uninterrupted playthrough and no frame-by-frame image comparison. The catalogue checks cover all defined moves, but only a subset was played in live fights. Environmental treatment uses area identities and local mud, without per-pixel material detection or physical occlusion. Dialogue remains text-only. Normal ambience intentionally stays out of the clinic, inn, forge and ending. Cosmetic particles, idle loops and individual background villagers are not continuously audible.

## Changed paths

- `AUDIO-REVIEW.md`
- `CUE-MAP.md`
- `assets/environment/act1/shared/finale.mjs`
- `assets/environment/act1/shared/orchard-walk.mjs`
- `assets/environment/act1/shared/scene.mjs`
- `dev/audio-results.txt`
- `dev/test-audio.mjs`
- `score/README.md`
- `story/adventure.js`
- `story/bag.js`
- `story/game.js`
- `story/minimap.js`
- `story/music.js`
- `story/shop.js`
- `story/sound/cave.wav`
- `story/sound/effects.wav`
- `story/sound/forest.wav`
- `story/sound/rain.wav`
- `story/sound/river.wav`
- `story/sound/sources.json`
- `story/sound/town.wav`
- `story/trip.js`
