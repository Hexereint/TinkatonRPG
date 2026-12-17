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

## Route continuity and town cadence

- Map seams are collision/transfer rules, not visual borders. Carry the terrain and navigable-looking path into the distance past a gate, blend its sides into the destination biome, and leave hidden transfers invisible in ordinary play. Orangrove's Orchard Road approach is warm; the Frostwood approach keeps its frost-to-thaw state. Avoid adding a bright exit tile or changing the trail HUD.
- A northbound departure from Cloverbridge's northwest fork arrives in Orchard Road from its southern approach. Face north on entry, and keep the southbound return reachable by the same visible track. In Orchard Road the western passage still goes to Orangrove. Keep old road coordinates passable for saves rather than using a save reset.
- In peaceful towns, retain the existing eight headings and tile-based interactions. Interpolate diagonals for `sqrt(2)` times a cardinal step to keep world-space walking speed consistent. Respect both adjacent collision cells; do not cross through buildings or residents. Combat keeps its original step cadence, sprite frames and input semantics.
- Where near scenery obscures the player, use the common reveal cutout. On Old King's Road, test foreground scenery against the camera-to-player line of sight and apply the same reveal shader to affected instanced meshes; do not cut the ground, actors, distant geometry, or shadows. Keep the hammer-led lighting intact.
- In procedural Frostwood, store a stable per-save seed, retain the fixed legacy layout for an existing in-map save without a seed, and keep both route endpoints connected. Spawn the Mudkip/Marshtomp pair off the transition tiles. A final hit must resolve victory, grant the route-clear reward once, and reopen both exits.
- Do not stack independent render loops on top of campaign play. Coalesce Orangrove redraw requests under the parent frame; batch static instanced plants and trim by camera/shadow visibility. Check comparable per-preset resolution and redraw counts before claiming improvement. Software WebGL measurements are not hardware frame-rate guarantees.

## Act 1 boss turns · Core 07

Use [boss-turns.mjs](assets/environment/act1/shared/boss-turns.mjs) for both campaign and Arena warnings. Its move table stores cooldown and base damage. The campaign applies existing defense and party scaling. Arena N advances one warning with fixed actors. It does not simulate HP, damage, terrain changes, movement or cinematics.

A turn begins with a warning. Movement, a committed attack or Wait advances once. Facing, preview, cancel, dialogue and drawing never advance the clock. Commit at N for eligibility at N + cooldown. Prefer the least recently committed legal move, with never-used moves first and declaration order breaking ties. Skip patterns with no valid cells. A wait spends a turn without a strike. Red resolves after the next player action. Yellow and orange indicate two and one further turns before red. Swampert reserves all four successive wave rows from the initial snapshot. Charge reserves yellow, orange and red. The four-turn Rock Slide cooldown is provisional. Mud Bomb has no direct damage.

Build each footprint from the leading occupied cell along the snapped cardinal aim. For even-width bosses the first leading cell in row-major order defines the firing axis. Power Whip leaves that center lane safe, with a five-cell lane on either side. Iron Head covers both adjacent face cells. Only the first decision after Anchor Shot can offer Brutal Swing. A cooling or invalid Swing is immediately discarded.

Bisharp watches from (0,−4) when vacant. Its live position remains a valid target. Each surviving Pawniard owns one Crosscut lane. From the marked cell count offsets −3, −2, −1, 0, 1, 2 along its signed diagonal. Stop at a blocked tile or edge on either side. Paint the union once, then score 12 base damage once per live guard per victim on that guard's cells. Opposing guards overlap. Killing one can leave a shared tile red. The approach and return are harmless. Survivors finish on separate free lane cells when possible, with their home stations reserved. Snapshot the leader again for pass two, reverse headings from the original posts and allow another real action. Death cancels that guard's lane. Boss death cancels the entire command. Reduced motion simplifies staging and keeps authored charge and attack poses.

Clocks belong to the current encounter. Restart and loading a safe pre-fight checkpoint initialize a fresh clock. No mid-fight manual save or new save schema. Victory still uses the existing once-only story flag. Regression tests should cover a restart, cleared boss reload, four facing axes, delayed colors, partial formations and deaths during both warnings.

## Combat animation ownership · Core 08

The shared registry in story/combat-sheets.js comes from the bundled AnimData.xml files and the original prologue's story/cast.js. Run python dev/build-combat-sheets.py with Pillow installed when adding combatants. Update its species list for new campaign actors. Preserve source files and credits. Validate dimensions, duration counts and one or eight directional rows. Resolve CopyOf before checking PNG availability. The move name and physical sheet name may differ.

- story/combat-art.js caches decoded source images by URL on demand. Use one actor-local texture per sheet in the campaign. Sample PMD durations, preserve native pixel scale and the idle foot offset, and use nearest filtering. Never animate the entire sheet by stretching or bobbing.
- Basic hits select Attack. Moves use Charge followed by Strike if both resolve. Otherwise use Attack, Strike, SpAttack or Shoot in that order. A Strike alias can use the Attack sheet. Hurt is the reaction to actual damage. KO owns Hurt then Faint where available. Without Faint hold the last native reaction before removal. The Ancient Sluice finale owns Dhelmise's separate collapse, recovery, directional retreat and sink after Hurt.
- story/render.js owns the prologue and Clover Road display queues. Hurt takes priority over ordinary actions. A knockout supersedes the queue. A departing enemy has no collision, warnings or reward authority. Clear temporary rendering state on bind and map entry. Never serialize images or queued clips.
- story/adventure.js owns actions, damage and rewards. The field finishes movement before a combat clip. During presentation the normal actor sampler and new input yield to the animation. Restore the previous texture and ground anchor before handing control back. The presentation cannot spend a turn. Boss entry remembers courtPoseSeen in campaign state independently of the transient clock. Bisharp opens with Pose, uses Charge and Shoot for Psycho Cut, Charge and Strike for Slash, RearUp then Charge and Strike for Guillotine, and RearUp and Shoot to command the guards.
- Each Crosscut warning still gives one action. Live guards use LeapForth to stage at their own lane starts and hold Charge. Resolve successive groups of at most two by formation order. Each group uses Strike through its painted cells, scores each guard once and releases the strike before the next group begins. Reverse from a fresh target after pass one. LeapForth returns the survivors to their reserved posts after pass two. Only the marked pass deals damage. Camera and HUD stay fixed. During reduced motion the staging is shorter and the same authored poses remain available.
- Regression checks include pose once per encounter, all guard counts, a kill between warnings, a watching boss knockout, the party leader swapping, ordinary enemy knockouts with no Faint, a prologue action and a complete unskipped Dhelmise retreat. Verify real rendered UV changes alongside logical turn and HP assertions.
