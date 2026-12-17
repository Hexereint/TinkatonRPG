# Core game engine

The prologue in the root game is the reference for how Tinkaton plays. This contract applies from New Game through the ferry. A map may choose a camera and lighting profile, supply a route graph, author hazards and set story gates. Those choices do not change what the player's controls mean.

## Ownership

- Start at the root [index.html](index.html). The parent document owns play, saves, input, the HUD and menus. The embedded Act 1 field still uses a same-origin campaign iframe to host Three.js. A standalone review URL cannot demonstrate gameplay parity.
- [story/game.js](story/game.js) owns the held keys, heading, step, travel, walkingFrame, stopWalking, pointer events, facing, moves, target, strike, waitTurn, refresh, inventory and pause. [story/render.js](story/render.js) owns the animation frame callback, spriteRow, actionTicks and spriteFrame.
- [story/adventure.js](story/adventure.js) adapts the later maps through Adventure.ready, move, point, face, tick, target, strike, wait, interact, capture and load. It owns later quest state, party logic and encounter resolution. Its capture listener serves debug, dialogue and cutscenes. Ordinary play must reach the parent controller. Never replace it with an area-specific key handler, auto-aim at the nearest enemy or a separate footer.
- [shared/scene.mjs](assets/environment/act1/shared/scene.mjs) exposes floor, occupied, player, drawState, prepareMotion, groundActor and finale. [road-motion.mjs](assets/environment/act1/shared/road-motion.mjs) adapts the shared sampler to Three.js. Keep real PMD atlases and credits, resolve CopyOf with local-sheet.mjs, use nearest sampling and respect per-sheet dimensions, durations and anchors. Preserve actual deck depth during walks. Leave resident patrols, bosses and cinematic poses with their authored controllers.

## Input and sprite rules

1. WASD uses a 55 ms chord window. Keyup commits a pending tap. A perpendicular chord resolves as one diagonal. In exploration the held direction advances at a 135 ms stride. Combat spends one turn per press. A blocked tile cannot be entered and a diagonal cannot cut a closed terrain corner. Stop walking on a menu, load, blur or visibility loss.
2. East is positive X. South is positive Y on the early grid and positive Z on the later ground plane. Resolve pointer coordinates through the active camera to the ground relative to the visible leader. Normalize to prologue tile units of 64 and 55 and use the 10-unit dead zone. A committed step faces its direction. A subsequent pointer move can turn without moving or spending a turn. A hurt or attack animation must not rewrite the stored heading.
3. Keep logical directions separate from sheet rows. Convert only at the art boundary.

| Direction | S | W | N | E | SW | NW | NE | SE |
|---|---|---|---|---|---|---|---|---|
| Logical direction | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| PMD top-down row | 0 | 6 | 4 | 2 | 7 | 5 | 3 | 1 |

For eight rows the texture V offset is (7 − row) / 8. A single-row action stays on row zero. Animation samples authored frame durations. Walk, Attack and Hurt use 10, 19 and 9 ticks at 60 ticks per second. A held exploration walk uses the continuous cadence. Keep the logical destination authoritative for turns. Interpolate only the visual position. Slow frames can skip cels. Reduced motion suppresses ambient movement while essential actions remain visible.

4. Space strikes ahead. Numbered slots respect moves() and the inventory loadout. Preview before committing with left click or Enter. Right click cancels. Rock Smash covers two tiles and Brutal Swing surrounds the leader. Q waits. Keep danger colors visible, use one hit per target across a footprint, and clear the boss bar on victory. F or a nearby resident click initiates dialogue. Story interactions such as boarding remain deliberate.
5. Render the existing portrait, level, HP, MP, objective and skills through refresh. I opens Inventory, E opens Hammercraft outside combat and Esc opens the Adventure menu. Party management and Shift team formation supplement this UI. Keep diagnostics in the disposable debug session. A map must never require the debug directory to be traversable.

## Routes, loading and saves

Cloverbridge opens after the prologue. Walk north from (19,8) to the split at (19,4). The west and east paths fan out by one column per row to x=9 and x=29. Cross row −7 on the west lane for Orchard Road or the east lane for Old King’s Road. Preserve the pre-completion gate and Pelipper’s letter. Return at (9,−5) or (29,−5). Keep old row 2 positions legal. Walkable geometry, collision and the visible continuation beyond each threshold must agree. No permanent yellow exit tiles, hidden picker or route-colored battle meshes. Keep combat warnings, optional debugging and building prompts distinct.

Define adjacency in roadsGraph and threshold coordinates and requirements in routes(). Supply an interior spawn for each incoming edge. Resolve a legal landing using field.floor and occupancy. A completed step onto an open exit triggers travelTo. Do not poll the current tile to trigger travel during load or resume. Block uncleared encounter exits. Keep deliberate boss victory transfers, thaw, workshop, gate, restoration and ferry flags. Check both directions after changing any geometry. R is not a route selector.

Use the existing version 1 envelope and IndexedDB files. bind handles legacy village coordinates. Preserve s.act area, incoming route, position, direction, party order and health, flags, spawns and layouts. Capture the live state before a safe manual save or export. Never store presentation offsets as tiles. Do not overwrite an existing slot during QA. Adventure.load must stop walking, ignore obsolete loads, wait for field and atlas readiness and suppress input until ready. Preserve the disposable playtest namespace.

## Acceptance checklist

- Start at the real title in a fresh profile. Compare mine, Cloverbridge and the new map. Test all eight key and pointer headings against actual texture rows, quick taps, held movement, diagonal corners and pointer priority.
- Check visible Idle, Walk, Attack and Hurt, a miss, a directed hit, preview, cancel, wait, combat warnings and boss HP. Confirm no gameplay input leaks through dialogue, pause or a cinematic.
- Check the inventory, changed loadout, Esc, companion leader, interaction, exits both ways and locked gates. Reload an interior checkpoint and migrate an older save. Verify seeded geometry and one-time rewards.
- Test each story state and finale at the existing pose. Compare F8 settings and reduced motion. Preserve the [lighting standard](dev/hd2d-lighting/SKILL.md), town framing and 1.26-radian core arenas. Report staged, accelerated and unverified cases separately.

## Clover Road conformance test

Compare normal root New Game captures of Clover Road, Orchard Road and Old King’s Road at the same viewport. Check both an active encounter and a cleared trail. A cleared trail still shows Inventory, Hammer, Space Attack, the equipped numbered moves with costs and Q Wait alongside the portrait, stats and objective. Separate trail action availability (armed) from enemy turn and reward resolution (active). Check strike, preview, cancel and wait again after victory without duplicating rewards. Safe towns keep their interaction controls.

Use parent refresh and overlayField with the active camera, tile and actorLabel. Verify the heading, grid toggle, projected target cells, health bars and boss HUD over the actual field. Check I, E, Esc, NPC interaction, pause and resume with the overlay open. A combat screenshot or an assertion that the menu opens cannot establish parity.

Walk the split in both directions from the plaza. Capture the approach, each last step, arrival and return without review mode. Confirm collision on the island, diagonal clearance, a locked gate and saved positions on both sides. Test visual continuation at normal zoom with the grid off.

Keep one frame owner per active trail. Batch pending scenery, pose and camera updates under the parent frame. Retain the F8 preset across arrivals. Trace equal movement sequences at Full and Base on all three roads using the same browser, resolution, seed and motion settings. Record buffer size, completed draw times, extra composites and input stalls. Report software rendering separately from physical GPU measurements. See [checkpoint evidence](CORE-02-QA.md).
