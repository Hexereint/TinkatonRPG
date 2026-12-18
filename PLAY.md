# Tinkaton • Fragments of Memory

See [Core game engine](CORE-GAME-ENGINE.md) for the shared prologue controls, animation, HUD, saves, map exits and acceptance checks.


Extract the archive and run `python3 -m http.server 8000` in the extracted folder. Open http://localhost:8000/ in a WebGL 2 desktop browser. Keep the same browser and address to retain local saves. Opening the HTML directly can prevent the Three.js module from loading and leave the game in its older Canvas view.

The camera follows the player and rises from 45° to 72° during combat. In Cloverbridge, foreground buildings open a circular view around the player. The separate /village/ study is for free walking only.

After Torkoal, walk through the north fork in Cloverbridge. Take the west path to Orchard Road or the east path toward the castle. Follow the path across the boundary after clearing encounters. Use F for conversations and boarding.

## Controls

- In Act 1 with recruited companions, press Tab to control the next living member. The camera, mouse aim, HUD and skills follow that member. The selected companion takes your front tile and the previous leader takes theirs. Other members stay put. Press Tab again as often as you like before acting. Swaps cost no turns or MP and never regenerate MP. Press Shift to switch between Follow and Team movement. Tab still navigates menus.
- In Muddy Excavation, clear all three groups to reach the western boss exit. You can go back east to Upper Hillside between encounters.

- Hold WASD to walk smoothly outside combat. When a foe engages, movement stops. Press once per tile in combat. Combine two movement keys (such as W + D) for one diagonal step. Aim in eight directions with the mouse.
- F talks to a nearby resident. Click or press Enter or Space to advance text.
- Look for gold arrows at the clinic and The Copper Cup. Walk north through a marked door or press F on the threshold. Return through the south center of the room.
- Space strikes one square ahead. Q braces for the turn. Each turn restores MP.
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

## Act 1 expeditions

Old King's Road, Frostwood, Muddy Excavation, Inner Keep and Floodplain Marsh have optional encounters and breakable treasure chests. Closed chests block movement. Face one and attack as Tinkaton, then step onto the dropped loot. A sparkling bundle means there is still loot to collect; bare debris means it is already taken. Defeated enemies stay defeated, including on revisits. The dungeon keeps its layout until **all** chest loot has been collected and you leave; a subsequent layout can refill chests but never resurrects defeated enemies. Dungeon enemies each have a 60% chance to drop a Plate Fragment.

The walking grid is always on in procedural dungeons. In very dark passages you can only see the floor within sight of the hammer or a visible torch. Watch the next tile at blind corners: a wild Bisharp can mark it red for a normal strike on your next action. Step clear to avoid it, or Brace to soften the hit. The Bisharp boss encounter is unchanged.

Dungeon chests now contain seeded random loot. Their colors indicate roll counts: bronze two, silver three, gold four or five. Open Inventory (I) and choose the Consumables tab to aim and use items; invalid targets do not spend them. Fragments, Held Items, Berries, and Key Items each have their own tab. Dhelmise drops one Water Gem, and the Black Splinter appears under Key Items. One held item per Pokémon can be equipped outside battle after Dhelmise. See [Dungeon loot](DUNGEON-LOOT.md) for rates and rules.

### Minimap

The top-right minimap shows walkable ground, the controlled Pokémon in gold, living followers in lavender, and crossings in mint (amber when locked). In procedural areas it charts only floor seen on this expedition, using the same light-limited visibility as gameplay in dark areas. Explored tiles persist with that run. A Revealing Lens uncovers the full layout, never enemies or loot. Press M or tap the minimap itself to open the large map. Drag to pan; +/− or the mouse wheel zooms. Press M or Esc to close. The map stays hidden during menus and cutscenes.

### Fragment Remolding

All remolding blacksmiths use the same Fragment Remolding screen. Visit Drednaw in Willowbank or Torkoal in Cloverbridge to open it. Choose 5 → 3 or 10 → 6, select a tier, then pick the exact batch size from the loose Fragment tray. Click a piece on the anvil to remove it before committing. Arrows or Tab move focus; Enter or Space activates the focused control. On touch, tap the cards and buttons.

Only the selected loose pieces are consumed. Fitted pieces stay in the hammer, no coins are charged, and the new pieces keep the input tier. Shapes and stats are rolled, with fed shapes less likely to reappear. The finished pieces are shown on the results panel and go straight to the inventory.

Non-town crossings have a small light cue in the environment. Companions remain with you in town and follow through the inn and clinic doors; Tab cycles the lead.

### Brace and the command strip

Press Q or select Brace to commit one turn without an attack. The controlled Pokémon takes 15% less damage during that enemy phase, rounded to whole HP. This does not protect the other party members, alter warning times, or prevent knockback or status effects. Normal MP recovery still applies.

The low-profile command strip keeps Bag and Hammer left, combat in fixed center slots, and interaction or team controls on the right. The context rail appears only when there is an actionable hint or warning.

## Music and sound

Click or press a key to start audio. In Settings, Sound mutes both channels. Music and SFX have separate volume controls. Audio pauses when the window loses focus. See the [score book and map list](score/README.md).

## Party moves

Open Esc → Party → Moves in an Act 1 field to assign the selected companion's learned moves to 1–4. Space uses their free basic attack. See [companion controls, progression and cues](COMPANIONS.md).

### Orangrove visit
- After the first encounter, residents walk back to their stations in-engine.
- Tropius restores the party’s HP and MP for free.
- Accepting Froslass after defeating Swampert returns the party to Tsareena in Orangrove. Declining leaves the player at Upper Hillside; the reward is still available by returning manually. Sewaddle walks in before presenting the berry pouches and stays near Tsareena afterward.
- Thin yellow outlines mark the four tiles a large boss currently occupies. They are not attack warnings.

### Maps
- Press **M** to open the Field Atlas. Click a discovered pin for location information; the atlas does not fast travel.
- Switch to **Local Map** for the current area's actual walkable tiles, party markers, and exits. Clicking the corner minimap or opening a revealed dungeon map goes straight to Local Map.
- Drag to pan, use the zoom buttons or mouse wheel to zoom, and press **M** or **Esc** to close. Unexplored dungeon tiles stay hidden unless revealed.
