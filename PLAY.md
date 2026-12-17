# Tinkaton • Fragments of Memory

See [Core game engine](CORE-GAME-ENGINE.md) for the shared prologue controls, animation, HUD, saves, map exits and acceptance checks.


Extract the archive and run `python3 -m http.server 8000` in the extracted folder. Open http://localhost:8000/ in a WebGL 2 desktop browser. Keep the same browser and address to retain local saves. Opening the HTML directly can prevent the Three.js module from loading and leave the game in its older Canvas view.

The camera follows the player and rises from 45° to 72° during combat. In Cloverbridge, foreground buildings open a circular view around the player. The separate /village/ study is for free walking only.

After Torkoal, walk through the north fork in Cloverbridge. Take the west path to Orchard Road or the east path toward the castle. Follow the path across the boundary after clearing encounters. Use F for conversations and boarding.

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

Press Esc and select Journal to review objectives and tutorials. Press I and select Tinkaton to assign learned moves to keys 1–4. Choosing an occupied key swaps the two assignments. Tinkaton is the only recruit in this chapter.

The orchard and Act 2 unlocks are beyond this chapter. After completing the prologue with Torkoal, choose Try demo equipment on Tinkaton’s page for a Muscle Band (+3 ATK), Wise Glasses (+5 maximum MP), and three Oran Berries. Equip one item at a time. Pack berries before using them. Each restores 10 HP without spending a turn.

## Rendering

Edit roadLook in village/scene.js to tune Clover Road. Motion-reduction preferences freeze the wind, cloud lighting and waterfall animation. Three.js and its license ship in village/ and the game requires no external asset service.
