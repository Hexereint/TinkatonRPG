# Tinkaton • Fragments of Memory

See [Core game engine](CORE-GAME-ENGINE.md) for shared prologue controls, animation, HUD, saves, map exits and acceptance checks.

Extract the archive and run `python3 -m http.server 8000` in the extracted folder. Open http://localhost:8000/ in a WebGL 2 desktop browser. Keep the same browser and address to retain local saves. Opening the HTML directly can prevent the Three.js module from loading and leave the game in its older Canvas view.

The camera follows the player and rises from 45° to 72° during combat. In Cloverbridge, foreground buildings open a circular view around the player. The separate /village/ study is for free walking only.

After Torkoal, follow the north fork in Cloverbridge: west to Orchard Road, or east toward the castle with Pelipper’s letter. Walk onto marked exits after clearing encounters. Use F for deliberate interactions such as conversations and boarding.

## Controls

- Hold WASD to walk smoothly outside combat. When a foe engages, movement stops. Press once per tile in combat. Combine two movement keys (such as W + D) for one diagonal step. Aim in eight directions with the mouse.
- F talks to a nearby resident. Click or press Enter or Space to advance text.
- Look for gold arrows at the clinic and The Copper Cup. Walk north through a marked door or press F on the threshold. Return through the south center of the room.
- Space strikes one square ahead. Q waits. Each turn restores 1 MP.
- Each defeated monster drops one coin. Walk over it to collect it. Press I to view coins, key items and Fragments without advancing combat.
- Press 1 or click Rock Smash to preview the next two squares. Left click to strike. Right click cancels. Red tiles show where a normal attack or skill will land after your next action. Longer casts progress from yellow to orange to red.
- E opens Hammercraft outside combat. Drag Fragments or select one and click its top-left position. Fragment orientations are fixed. Click a fitted piece to lift it.
- Esc opens the journal, settings and saves. Save outside combat. Three local files, no account. Export .sav backups before changing browsers or moving the game. Import into an empty slot via Continue.

Clear the mine, take the north exit and follow the trail east to Cloverbridge. Cross the bridge north and turn west at the river to reach the clinic. Visit Audino and Torkoal to finish this chapter. Walk south across the bridge to revisit Clover Road. Go east to return to the village. The mine remains closed. Older village saves without a trail record treat the road as cleared. The orchard and castle roads lead to future chapters.

See story/credits.txt and story/license.md for sprite attribution and terms. This is a noncommercial fan project.


## Party and Journal

Press Esc and select Journal to review objectives and tutorials. Press I to inspect the party and assign learned moves to keys 1–4.

## Rendering

Campaign 02.11 uses the [approved HD-2D lighting benchmark](LIGHTING.md) across the prologue and Act 1. F8 cycles Full, Base and Soft; try Soft or Base if Full runs slowly. Three.js is bundled and the game needs no external asset service.
