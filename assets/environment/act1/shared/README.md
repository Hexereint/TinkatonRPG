# Art 06 • arena revision

Extract this copy separately. From its root run python -m http.server 8080 --bind 127.0.0.1 and visit http://127.0.0.1:8080/?map=pool or http://127.0.0.1:8080/?map=gate in a WebGL2 browser. Choose the other arena from the dropdown. Clean views are the default. Space toggles combat, N advances the attack preview, A tests area ownership and B toggles orange collision tiles in the excavation. V switches the sluice water state.

The Art 05 scene built two concentric wreath sets on the mud and placed a dashed oval, four bands and eight diamond marks on the sluice. These were permanent mesh decorations. This revision removes them and hides both gold footprint and attack markers outside combat. The small contact shadow follows the actor.

Excavation • 529 terrain cells. 39 cells carry impassable clusters across 15 outcrops. Swampert occupies four more. All 486 remaining cells are reachable. Puddles and splashes are decals. Try four right steps then one up from spawn. The rock at (4, -1) blocks that step. Move left then up to detour. Seed 77313 controls the dressing within authored groups.

Sluice • 425 terrain cells. All 421 cells outside Dhelmise are reachable. Planks, stains, puddles, scraps and chains are one ground decal with zero occupancy. Seed 34253. Both arenas use a 1536 × 1152 runtime RGBA detail layer across 768 × 576 world units. The larger muddy outcrops are instanced geometry.

Checks • browser flood fill on the actual canStep predicate, all four boss cells, empty neighbours, area deduplication, rows −6, −2 and +1 across x −11 through +11, open central wave lane, edge travel, combat pose before/during/after and 1.26-radian pitch. Each collision.json stores [reachable count, blocked x,z keys by material]. The four occupied cells are separate. The controller remains a standalone combat preview.

# Inherited Act I controls and source notes • standalone Three.js r170

Extract the folder, run python -m http.server 8080 --bind 127.0.0.1 there and open http://127.0.0.1:8080/ in a WebGL2 browser. The default is Orangrove. Choose a map from the list. Arrow keys step through the painted floor mask. V cycles the two featured layouts or environmental states where available. Space or the combat button toggles the red and blue terrain warnings. Safe areas disable combat. [ and ] step through review order. Each selection opens a fresh map. No game saves or quest logic are involved.

## Camera and acceptance check

Tinkaton-Handoff.zip, village/scene.js lines 707–708, 972–973 and 1546–1569. Vertical field of view 29°, clipping 5–2100. The source passes π/2 minus elevation to setFromSphericalCoords, then looks at focus. The combat endpoint is 1.26 rad down from horizontal (72.19°), distance 685. The debug log reports negative camera Euler X. The proof fixes that endpoint throughout core traversal, combat and return. Road uses .69 rad, 635, target 32 units ahead. Town and safe seats use .69 rad, 615, 60 ahead. Fixed road and town offsets assume a local origin. The original renderer damps tilt on fight changes. The review simulator only changes marker visibility.

Run across a core junction then stop. Start combat, end it and wait. The same paving, tree and sprite should stay in register. camera-checks.txt records the sampled pose compared before, during and after, with pan checked separately. Compare 17 and 83 for opposite branch placements in each procedural kit. From the excavation origin take six steps up. The blocked exit stops at four. Cleared permits six and represents orchard resolution plus the summons. Sluice and finale still hold the water. Flowing adds downstream streaks. This is a visual state selector, without story triggers.

## Data and sources

manifest.json indexes every map. Each proposed assets/environment/act1/<id>/ folder holds map.json and one 1152×648 browser capture per state. The current standalone entry point reads the root manifest. Reusable geometry, tile sampling, placement and controls are in scene.mjs. The screens are evidence, never materials. For later integration the common files would live under assets/environment/act1/shared/. The movement grid is 24 units in X/Z, ground Y=0. Floor tiles pivot at centre and prop calls take bottom centre. Stone and wood use four generated 96×96 surfaces. Other tiles use contiguous UVs. The 17 and 83 layouts are samples. Type a seed between 1 and 999999 and press Enter to rebuild. layout.mjs carves a central passage, two return paths and lateral rooms. Marsh instead fills an open 25 × 13 field around irregular bogs. The seed field applies to Frostwood Trail, Old King’s Road, Inner Keep and Floodplain Marsh. Scope is a traversable sample of each area. Camera classification assumes Castle Outskirts is a core encounter area and Bramblewood, Old King's Road, Willowbank Road and Orchard Road are connectors. The castle branch and Willowbank branch are independent review selections.

Environment 03 supplies Orchard and Frostwood layers 0 (1672×322 distance), 315 (1672×343 ground) and 497 (1672×219 verge), derived from the supplied Orchard Road and Frostwood Trail art previews. Both palettes are reused across the route. Orchard Road and Frostwood are separate adaptations for the handoff cameras. The original 03 proofs remain available separately. All additional meshes and placement are generated locally. No Project Pokémon gallery content used. Reference documents are ORANGROVE.md, AEGISLASH.md and ACT1-PROGRESSION.md. Handoff village/three.module.min.js is three.mjs here with LICENSE. Handoff story/TinkatonWalk.png is 320×768, four 80×96 frames in each of eight rows. The preview advances one frame per step, with four cardinal facings. See credits.txt, CREDITS.txt, LICENSE.md and PMDCOLLAB-LICENSE.md for the supplied artist and licensing records.

## Remaining review work

The low-poly architecture, tiled shoulders, distant scenery and water need bespoke painted detail. Props can overlap at shoulder cells. The procedural samples cover junctions and edges, without a complete multi-room campaign generator. No NPC or boss AI, actual battle lifecycle, full-map portals or real save progression are exercised. The proof uses directional shadows and ambient light without the complete handoff post-processing chain. No production visual acceptance is asserted.

## Art 05 review status

 Act1.jpg includes every captured state. Filename stems under assets/environment/act1/<id> are state names or seed numbers.

Detailed review candidates — Orangrove farm stalls, roof courses, gables, fruit barrels and lanterns. Upper Hillside crystal bank with two local lights. Muddy Excavation timber supports and raised winches. Castle Ruins broken arch bays, courtyard medallion and ivy. Willowbank mill wheel, dock fixtures and moored skiff. Ancient Sluice gatework, gear tracks, chains and moving foam. Dhelmise platform rings and water states.

Partial art — Inner Keep and Old King's Road gained branch-aware masonry. Swampert's pit shares the excavation winches. Castle Outskirts and Bisharp reuse the arch kit. These need more distinct room and arena silhouettes. Orchard Road, Frostwood Trail, Bramblewood, Willowbank Road and Floodplain Marsh are traversal studies with edge dressing. Distant layers still reuse the two reference palettes. Some joins are visibly square and props may overhang walkable cells. None have received final visual approval.

Shared runtime geometry in scene.mjs includes timber, barrels, crystal spires, split stonework, gear hoops, lamps and edge planting. Water uses a generated 512 × 512 sRGB texture plus independent strips. No external download required. Existing source and license records apply.

Verification — 256 seeds per procedural map, 1024 total. Breadth-first traversal on the four-neighbour mask reached both exits and every carved cell. This checks topology only. Browser checks cover the two featured seeds per map and custom seed 42 on Frostwood. Camera log uses the measured negative Euler angle. Test results apply to the standalone simulator.

## Arena and targeting simulator

Swampert 21 × 11 elliptical bounds (195 tiles) to 23 × 23 square (529 tiles). Dhelmise 21 × 11 elliptical bounds (195 tiles) to 25 × 17 rectangle (425 tiles). Subtract four occupied cells and the excavation terrain blockers described above. Camera unchanged. Scroll with arrows to inspect the edges. The paired pictures in Arenas.jpg show the same zoom. Additional rim and step images are in the arena subfolders.

The boss root is at world (12,2,-84) above the intersection of (0,-4), (1,-4), (0,-3), (1,-3) in 24-unit cells. Actors use supplied first Idle frames with foot pivots and nearest filtering. The yellow outline marks the occupancy mask. Click cells to resolve hit or miss. A tests a four-cell area against a Set of unique owners. Walk north three times from spawn to verify the third step is blocked. N advances the shape demonstration. Muddy Water shows three tiles across on each of four steps. Anchor Shot shows five cells with outer tips one row closer. Brutal Swing previews the outer one-cell ring. Even-size centre tie uses the left centre column and the front occupied row for this downward demonstration. The two normal colour swatches are shown on other combat maps.

Main Build rules — Keep one entity ID per boss, reserve all four cells atomically, snap the sprite to their shared intersection, reject entry from every side and ignore empty neighbours. Deduplicate per attack before damage unless a move explicitly defines multiple hits. Actual HP, knockback, pull to nearest available adjacent tile, turn scheduling and attack execution belong in Main Build. No battle damage or forced displacement occurs here. The ring around a 2×2 footprint and left-centre tie are provisional translations of the design examples. Initial camera focus can hide the expanded rim.

Verification — both arenas checked for four blocked owner cells, four misses on empty neighbours, single AoE owner, keyboard collision, step previews and camera pan to [216,0,-168]. The marsh has 237 and 264 walkable cells of 325 at seeds 17 and 83. Both perimeter crossings and whole-mask connectivity checked at seeds 1–256. Old King's Road uses a castle gate, grassy shoulders and broken paving.
Boss samples are from the project's existing SpriteCollab archive, revision 40891349d6c1a2268ee8ca25e79516ef771af6c5. See cast/<name> for per-folder credits and Act1-Cast-Addon.zip for the separate complete import. All default forms plus Aegislash Blade have Normal portraits and Idle, Walk, Attack, Hurt metadata. Additional expressions missing from the source are listed below. No replacements made.

- Aegislash lacks Angry, Determined, Happy, Pain, Sad
- Carbink lacks Angry
- Combee lacks Angry, Determined, Happy, Sad
- Drednaw lacks Angry, Determined, Happy, Pain, Sad
- Ludicolo lacks Angry, Determined, Happy, Pain, Sad
- Pelipper lacks Angry, Determined, Pain, Sad
- Rookidee lacks Angry, Determined, Happy, Pain, Sad
- Sewaddle lacks Angry, Determined, Pain