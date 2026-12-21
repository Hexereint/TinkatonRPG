# Tinkaton: The Broken Hammer

## Story and progression • Design notes

These notes describe the planned main game. The earlier playable script is archived below. Individual act plots, place names and the ending remain open.

### Writer’s brief • Spoilers

Tinkaton is an ordinary blacksmith. Diancie, a genuine ally, sends her alone to investigate a discovery at a mine. Tinkaton sacrifices her hammer to survive a cave-in and loses part of her memory. A piece of the Spooky Plate lodges in the hammer, enabling it to integrate Fragments.

Giratina stole the Spooky Plate from Arceus and it shattered. Giratina needs it restored to escape the Distortion World. Tinkaton unknowingly helps gather its pieces. Keep the manipulation and the artifact’s identity hidden early on. Arceus is a late-game opponent. The number of pieces and the circumstances of the final battles are open.

### Prologue • Collapsed Mine

1. Start on black. Diancie calls out through the crystals as the awakening chamber fades into view. She urgently tries to explain the assignment until outside interference cuts off contact. Establish the first save at awakening.
2. Only the awakening chamber is crystal-filled. Use plain, unnamed cave passages beyond it, with occasional signs of mining. Display one location name for the mine.
3. A lone Carbink asks Tinkaton to clear a route for the stranded Carbink. Use the encounter to teach fitting a Fragment in Hammercraft and reading enemy attack warnings. The rescue depends on clearing the route. The group stays offscreen during travel.
4. Clear the exit past Onix. Outside, the Carbink reunite with Tinkaton. Carbink heals her fully and directs her to the nearest village for first aid. Save after healing. The rescued Carbink can recur in town.
5. Follow a short, easy downhill trail with natural boundaries and a single destination. The mine’s role ends here. Tinkaton carries the first Spooky Plate piece with her.

### Fainting and saves

**Fainting carries no penalty.** Never deduct money, experience, equipment or items as a fainting cost. Distinguish reloading an early save from respawning in town.

| Progress | Recovery point | State |
| --- | --- | --- |
| Inside the mine | Awakening | Reload the awakening save. |
| After escape, before arriving in town | Mine exit | Reload the post-healing save with the rescue complete. |
| First town reached and onward | Town | Respawn with progress and possessions intact. |

For later towns, the proposed default is the most recently registered town with full HP and MP. The trigger for a party defeat when a companion is still conscious remains open.

### World structure

Five acts follow the prologue. Handcrafted routes connect towns, outdoor landmarks and occasional dungeons. Story progress opens new routes. Include optional paths and revisits after the first town. The proposed direction moves from village lowlands to river towns, highlands and the eastern frontier. Act 5 can revisit affected settlements and lead into the Distortion World. The mine stays outside the finale.

## Hammercraft and equipment

**E always opens Tinkaton’s Hammercraft**, whoever leads. Companions have no dedicated gear grid. Each character can equip one held item from Act 2 and carry up to three berries after the orchard quest. Giving Tinkaton both slots as well is the working assumption.

- **Fragments** are shaped stat pieces. Drag them between the tray and the hammer. Drops vary in rotation and orientation. Show usable cells only. Any shape can roll any one stat, including the square.
- **Plates** occupy the single elemental socket and modify skill typing. Keep collected Plates visible beside the hammer. Spooky Plate pieces are story items.
- The starter has a 5×2 head and a centered 1×3 grip. Upgrade 1 activates the gold perk cell. Later upgrades expand capacity to 22, 28 and 32. The last hammer has an 8×3 head and 2×4 grip. Preserve fitted Fragments as the board grows.
- The Fragment covering the gold cell determines the perk. DEF, HP, and ATK give +10% to their matching total (rounded up); MP gives +15 max MP; Crit Damage grants +10 percentage points Crit Chance; Crit Chance grants +25 percentage points Crit Damage.
- Level-ups expand the learned move pool. Equip four moves for battle alongside the normal attack.

| Stat in descending drop frequency | Suggested weight | T1 per cell | T3 five cells |
| --- | ---: | ---: | ---: |
| DEF | 30% | 3 | 45 |
| Max HP | 25% | 20 | 300 |
| ATK | 20% | 10 | 150 |
| Max MP | 16% | 4 | 60 |
| Crit Damage | 6% | 2 percentage points | 30 percentage points |
| Crit Chance | 3% | 1 percentage point | 15 percentage points |

Multiply the T1 per-cell value by occupied cells and tier (1, 2 or 3). Raising max HP keeps current HP fixed. HP management persists between fights without passive regeneration.

### Berries and accessibility

Carbink provides the one-time heal outside the mine. Berry pouches unlock only after clearing the orchard quest, including for players who decline Froslass. Oran is the most plentiful berry and the sole in-battle healing source before Hatterene becomes available. Berries have no rarity tiers or cosmetic variants.

- Each pouch holds three berries, including duplicates. Restock outside combat. Leaders and followers can consume their own berries manually at any time while conscious, including multiple berries in a turn.
- Berry use is free. It preserves the turn, Swap, MP regeneration timing and enemy warnings.
- Each slot defaults to Manual. Cycle through relevant triggers directly on that slot. Manual use remains available with automation on.
- Check immediately after relevant damage, MP expenditure or status application. Resolve qualifying slots in order, rechecking after each use. A lethal hit causes incapacitation before automatic healing.

| Berry | Effect | Optional automatic trigger |
| --- | --- | --- |
| Oran | Restore HP | Below 25%, 50% or 75% HP |
| Leppa | Restore MP | Below 25%, 50% or 75% MP |
| Pecha | Cure poison or bad poisoning | On affliction |
| Rawst | Cure burn | On affliction |
| Cheri | Cure paralysis | On affliction |
| Chesto | Cure sleep or drowsiness | On affliction |
| Aspear | Cure freezing or frostbite | On affliction |
| Persim | Cure confusion | On affliction |
| Lum | Cure all listed ailments | On any listed ailment |

Proposed recovery amount for Oran and Leppa is 25% of the relevant maximum.

## Main game • Party design

### Agreed rules

- Tinkaton travels alone or with up to two of five optional companions. All five can be recruited by Act 3 of five. Every required encounter and route must work for solo Tinkaton, who receives no solo bonuses.
- The party shares one action per turn. The player controls the leader, including their normal attack and four equipped moves. Followers take no independent actions.
- Followers travel in single file, each entering the tile vacated by the member ahead. Stepping onto an ally exchanges their positions. Terrain blocks movement, and an enemy in the line blocks the affected follower. Followers never walk through enemies.
- **Swap** exchanges the leader’s position and control with a chosen conscious follower. The former leader becomes a follower. The new leader’s four moves appear immediately.
- Swap is free and repeatable before acting. It consumes no MP, advances no timers, triggers no red tiles and restores no MP. Moving, attacking, casting or bracing spends the party action. Brace reduces damage taken by 15% for that enemy phase. Resolve pending attacks on their usual schedule.
- Each member keeps their HP, MP and status effects through a Swap. Apply the following modifiers according to each member’s role when a hit lands and when the turn ends.

| Role | Damage taken after defenses | MP restored per turn |
| --- | ---: | ---: |
| Leader, including solo Tinkaton | 100% | 2 |
| Conscious follower | 60% | 1 |
| Incapacitated | — | 0 |

**Example.** Tinkaton stands on a red tile with one turn left. Swap puts Aegislash on that tile. Aegislash uses King’s Shield before the attack lands. If the same attack catches Tinkaton, her follower reduction applies.

### Roster

| Character | Role | Combat focus |
| --- | --- | --- |
| Tinkaton | Blacksmith and physical attacker | Fit stat Fragments into the hammer and equip an elemental Plate. |
| Aegislash | Tank and counterattacker | Take the lead to intercept a hit and use King’s Shield. |
| Froslass | Mage and controller | Limit enemy movement and control groups with ice. |
| Hatterene | Healer | Restore HP with limited resources so attrition matters. |
| Reuniclus | Positioner | Relocate allies and enemies on the grid. |
| Oricorio | Buffer | Use dances to strengthen the party. |

### Reuniclus’s four moves

| Move | Effect |
| --- | --- |
| Ally Switch | Exchange two party members’ positions while Reuniclus retains control. |
| Gravity | Pull nearby enemies toward a chosen tile. |
| Trick Room | Exchange one party member’s position with a targeted enemy. |
| Teleport | Relocate the whole party to a viable destination with room for the formation. |

These skills spend the party action. The unlimited free Swap command is separate. Exact costs, ranges, companion move lists beyond Reuniclus are open for playtesting.

## Recruitment proposal • Five acts

The prologue leads out of the caverns into the foothills and a small village. The following encounters are proposals. Individual chapter plots remain open. Each invitation can be declined and revisited independently. Essential clues about the Spooky Plate must also be available to solo players.

### Act 1 • Two roads out of the village

**Aegislash — castle ruins, mid Act 1.** A lone guard still patrols the remains of a castle after failing to protect someone entrusted to him. Helping Tinkaton gives him a new duty. A possible quest has Tinkaton restore a keepsake, Aegislash shield her from falling masonry and Tinkaton repair his shield. Leave the identity of his former charge open.

**Froslass — the orchard, late Act 1.** This is the first chance to form a party of three. Frost marks one narrow path through the trees in midsummer. The orchard keeper blames Froslass for the ruined fruit. Follow the frost to find her holding a broken irrigation channel together with ice. Tinkaton can mend its iron sluice. Froslass wants to trace the warm water flowing uphill from the valley. Her invitation is independent of the bridge quest.

### Act 2 • The river towns

**Hatterene — the ferry landing.** A healer waits across the water from a crowded field clinic. The fear of so many patients at once overwhelms her senses. Help set up a quiet treatment space in a moored ferry and bring the boat to the far bank. Once the local attendants can run it, Hatterene asks to travel upstream to reach isolated households.

**Oricorio — the market square.** Meet Oricorio performing in the starter village during Act 1. At the river market, a broken signal bell has left the boat crews unable to coordinate in the fog. Tinkaton repairs the bell while Oricorio teaches the crews a rhythm they can repeat from pier to pier. Oricorio wants to take the signal to the next town. One distant bell answers a beat before the dancers begin.

### Early Act 3 • The survey field

**Reuniclus — the hilltop observatory.** In Act 2, two milestones on opposite banks bear the same survey mark. At the start of Act 3, meet the surveyor responsible. Walk between flags in an open field while Reuniclus records how the distances change. Tinkaton’s hammer makes the effect repeatable. Reuniclus asks to accompany her to map it. The field trial can preview Teleport without requiring recruitment.

### Acts 4–5 • Returning companions

Keep invitations available. Revisit the castle, orchard, ferry, market and observatory to show how the party’s actions affected residents. Give recruited companions optional scenes together. Late discoveries and the ending remain open.

---

## Main menu • Proposal for review

Frame a quiet pixel-art view of the valley at dusk. Tinkaton and her cracked hammer sit on the right above the village. Place the title and a compact vertical menu on the left. A warm window in the distance and a faint pulse from the hammer draw the eye. Keep late-game revelations out of the scene.

- First launch focuses **New Game**. With a valid save, focus **Continue** and show the actual saved location and playtime beneath it. Continue resumes the save. Fainting follows the recovery rules above.
- **New Game** fades to black and leads into Diancie’s call. Protect existing progress before overwriting a save.
- **Settings** includes audio, text speed, controls and reduced motion. Berry triggers live in the pouch.
- **Credits** lists art, music and other contributors. Support mouse, touch, W/S or arrows, Enter/Space to confirm and Escape to return.

---

## Archived playable prologue • Two Taps

### Progress log

**14 December 2026 · First playable story draft**

- [x] Open on black. Fade in Diancie’s first call, then reveal the cave.
- [x] Introduce the broken hammer and the rescue signal through the first Plate and practice rock.
- [x] Carry the signal through the five chambers and give Sableye a part in the rescue.
- [x] End on Tinkaton’s decision to go back down.
- [ ] Playtest whether the two-tap signal is clear before the first fight.
- [ ] Decide who sealed the gate and what Diancie saw on the other side for Chapter 1.

### Script

Diancie speaks through the pink crystal in the hammer. Her lines use a pink nameplate without a portrait. Sound cues appear as text. Each line is one dialogue box.

#### The Hollow

*Start on black with the HUD hidden. After 0.8 seconds the first call begins to fade in. At 1.5 seconds the cave begins a 3.5-second fade into view. Give control to the player after the last line.*

**Diancie**  Tinkaton…

**Diancie**  Tinkaton, please. If you can hear me, tap twice.

**Tinkaton**  …With what?

**Diancie**  You’re holding it.

**Tinkaton**  Oh. Right.

**Tinkaton**  Hang on. Who cracked my hammer?

**Diancie**  You did. You wedged it under the gate so we could crawl through.

**Tinkaton**  Did everybody make it?

**Diancie**  I can’t see them. Try the signal. I’ll listen.

**Tinkaton**  The head’s coming loose. That Plate over there should hold it together.

#### The reply

*After the practice rock breaks, Tinkaton tests the repaired hammer. An answer comes through the stone.*

*Tap. Tap.*

**Tinkaton**  There. Can you hear me now?

*…tap. …tap.*

**Diancie**  That came from the gallery! Go on. I’ll stay on the line.

**Tinkaton**  The line?

**Diancie**  The little pink crystal in your hammer. Please be gentle with it.

#### Crystal Gallery

*Enter the gallery. Carbink is visible ahead.*

**Tinkaton**  Hello? Was that you tapping?

#### Carbink

*Approach Carbink. The conversation ends with a gift and a Zubat ambush.*

**Carbink**  You came back! Where’s the princess?

**Tinkaton**  So far as I can tell, in my hammer.

**Diancie**  I’m on the other side of the gate. And I can hear you both.

**Carbink**  We got the little ones up the shaft. Then the floor went out from under us.

**Tinkaton**  How many are still down here?

**Carbink**  I lost count. Take my Plate and these gems. You’ll need them up ahead.

*Tap. Tap.*

**Carbink**  Oh, crumbs. That woke the whole roost.

#### Rubble Run

*Enter the tunnels. Each pair of taps comes from a different direction.*

*Tap. Tap.     Tap. Tap.     Tap. Tap.*

**Tinkaton**  Three answers!

**Diancie**  Listen again. That last pair came from behind you.

**Tinkaton**  Something’s following me.

#### Thief’s Warren

*Enter the warren.*

**Tinkaton**  All right. Come out. I can see your eyes when I turn around.

#### Sableye

*Trigger the Sableye encounter. The fight begins after the last line.*

**Sableye**  You’ve got my pink stone!

**Tinkaton**  Your stone?

**Sableye**  I dug it out of the gate. Stuck it in your hammer. Then it started yelling at me!

**Diancie**  I was asking you to get help.

**Sableye**  Well, I found her. Stone, please.

**Tinkaton**  I’m still using it.

#### The Way Out

*Enter the final chamber. Onix blocks the way.*

**Tinkaton**  Daylight! We made it!

*Tap. Tap.*

**Tinkaton**  That came from under Onix.

**Onix**  GRRROOOOH!

#### After Onix

*Defeat Onix. The tapping continues.*

*Tap. Tap.*

**Tinkaton**  I’m here! Stand clear. I’m going to break through!

**Diancie**  Wait. Put your ear to the stone.

*Tap. Tap.   Tap. Tap.   Tap. Tap.   Tap. Tap.*

**Tinkaton**  How many of you are down there?

#### At the exit

*Step into the open doorway. End the demo after Tinkaton calls for rope.*

**Diancie**  Tinkaton… when you held the gate open, which way did we run?

**Tinkaton**  Toward the light.

**Diancie**  Look down.

*Far below, a hundred little lights blink twice.*

**Tinkaton**  Oh.

**Tinkaton**  Carbink! Get me a rope. A really long one.

### Released repair sequence and future preview

The carried sheet follows the story. Start with Cracked. Torkoal's repair sets finish and changes the metal to Mended. Drednaw's first completed workshop conversation after Dhelmise sets act.hammerLevel to 2. This restores the purple finish with a riveted silver band. The upgrade adds four sockets at zero-based (0,2), (1,2), (3,2), (4,2), giving 17 usable cells with the existing centerline and gold cell at (2,1). Later capacity milestones remain future work. Dhelmise's one Water Gem is a separate victory reward. Drednaw does not consume it.

The approved sheet edits in story/forge use the supplied archived prototype masks and PMD SpriteCollab Tinkaton animations. See assets/Tinkaton/sprite/credits.txt for original credits (CC BY-NC 4.0). Modified colors, repair details and teaser layers use the supplied hammer studies. The light follows per-cel mask centroids independent of metal color. Use the same frame grid, silhouette, foot anchors and timings when replacing the sheets.

After ferry departure, players can browse or skip the Riverlands preview and replay it from the ending card. Crystal Court, the previewed fragment tiers, recruits and five cosmetic looks are future announcements. No combat, inventory or equipment state is granted by previewing them.

### Willowbank and travel presentation

Space or a tap during the walking-party loading screen swings at the progress bar. Hits count without a cooldown or decay; cracks, shake, and the flame counter are cosmetic and do not change actual readiness. At 30 hits clear cracks appear, at 50 red and flame feedback starts. The bar never breaks.

At the sluice, narration cues Dhelmise’s rise, chain drag, swing and recovery in engine. Back at Willowbank, Drednaw and Floatzel walk to the party and return to their stations. Floatzel waits for the Lv. 2 reforge before departing. All recruited characters walk aboard; the shot eases from the dock into a continuous open-water scene under the Act II ending. Future-region loads can start the same ferry scene with its open-water entry.

### Ancient Sluice: first ranged field enemy

Two Skrelp join the existing Poliwhirl on the approach to Dhelmise. Their Water Gun targets one tile up to three tiles away with line of sight. They can reposition by one tile on alternate turns, backing off if crowded or finding a route back to firing range. Dhelmise's arena calls two more Skrelp from opposite edges on the first live turn at or below half HP; they don't attack on their arrival turn.

Defeated enemies use their authored faint cels where available. If a sprite has no faint sheet, its hurt pose tips over and sinks a little. The sprite is gone after roughly two seconds. Dhelmise's scripted collapse and recovery remain part of the sluice cinematic.
