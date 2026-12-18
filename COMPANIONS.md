# Party control and companion moves

In Act 1, open **Esc → Party → Moves** beside a recruited member. Choose a move, then choose its slot. Choosing a move already equipped exchanges those two slots. Each member has four slots plus a separate free basic attack on Space. Number keys preview skills. Click to cast, or use Enter to confirm. For tile targets, aim with the pointer or move the selection with WASD. Right click cancels. Equip in a safe area to save immediately. The existing battle save restrictions still apply.

**Tab** exchanges the controlled leader's tile and control with the next conscious member. With Tinkaton, Aegislash and Froslass recruited in that order, the first three presses change ABC → BAC → CAB → ACB. Only the selected pair trades slots. The leader stays at the front and the third actor stays on its tile. The former once-per-turn restriction is gone. Repeat as often as desired before acting. Held key repeats are ignored. Swaps never trigger attack clocks, movement effects or MP regeneration. Eject Button is retained for save compatibility and its extra swaps are redundant.

All members use Tinkaton's current level. Existing saves and new recruits immediately know eligible moves. No companion XP is stored. The global level cap and save import ceiling are 50. See [progression rules](PROGRESSION.md). Act I alone is not intended to provide enough EXP to reach Lv. 50.

Froslass's base HP is `30 + round((level − 1) × 120 / 19)` (Lv. 15: 118, Lv. 20: 150, Lv. 50: 339). ATK, DEF and MP are unchanged. On load, a surviving Froslass keeps current HP up to her new maximum; fainted allies stay fainted.

## Move and cue checklist

Damage factors multiply ATK before equipment and criticals and are provisional. Costs are base MP before held effects. A hit, miss, counter, Disable or Freeze uses its own outcome cue. The move name identifies its synthesized cast sound.

| Aegislash | Level | MP | Effect | Authored actions and visual cue |
|---|---:|---:|---|---|
| Steel Slash | Basic | 0 | Adjacent ×1 | Attack, ivory cut |
| King’s Shield | Recruit | 10 | Shield Forme. Halve the next direct hit this phase. Counter adjacent attacker for ×1 | Charge, Rotate, gold shield and counter star |
| Shadow Sneak | Recruit | 3 | First enemy within 3, ×1.15 | Charge, Shoot, purple trail |
| Shadow Claw | 15 | 4 | Three front neighbors, ×1.25 | Charge, Swing, triple cuts |
| Wide Guard | 18 | 12 | Party damage taken −40% this phase | Charge, Double, gold rings |
| Iron Defense | 28 | 5 | Party DEF +4 for three phases, refresh only | Rotate, rising silver bars |
| Sacred Sword | 35 | 10 | Six piercing tiles, ×2.4 | Charge, Attack, gold sweep |

Damaging skills switch to Blade before impact. Basic attacks and the two party defenses retain stance. Only King’s Shield returns to Shield. Neither stance imposes a damage-taken penalty.

| Froslass | Level | MP | Effect | Authored actions and visual cue |
|---|---:|---:|---|---|
| Ice Shard | Basic | 0 | First enemy within 2, ×1 | Shoot, shard |
| Icy Wind | Recruit | 3 | Range 3, 2×2, ×0.9, push one legal tile | Charge, Shoot, curling gusts |
| Ice Beam | Recruit | 5 | Four piercing tiles, ×1.3, 20% Freeze | Charge, Shoot, blue beam |
| Hex | 18 | 4 | Visible enemy within 3, ×1.1 then +50% against a statused target | Twirl, Shoot, violet rings |
| Frost Breath | 26 | 5 | Range 4, 2×3, ×1.15, 20% Freeze | Charge, Strike, ice spray |
| Ice Screen | 36 | 7 | Three open front cells for two phases. Blocks movement and straight projectiles on both sides | Twirl, cyan blocks |
| Blizzard | 40 | 14 | Range 5, 4×4, ×0.95 per tick | Charge, Twirl, Shoot, snow over highlighted tiles |

Tile range uses the greater of horizontal and vertical distance. The selected tile is the upper-left central cell for even dimensions. Blizzard spans −1 through +2 on each axis. Invalid cells are clipped consistently in preview and damage. The storm hits once on cast and again after the next committed player action before enemy resolution. It tracks enemies occupying the original cells. Each enemy gets one movement delay per storm. Its attacks continue on schedule. Tab, aim and cancel do not tick the storm.

Cursed Body rolls once per enemy per damaging cast, excluding Ice Shard. A 45% success prevents new skill selection for five turns. It never extends an active Disable. Existing telegraphs, Crosscut's committed continuation and wave rows resolve. Ordinary Strike and movement remain legal. Freeze rolls independently per eligible enemy for one phase. Bosses and posted guards resist Freeze and forced pushes. Large body cells deduplicate to a single damage recipient. The Frost Breath cost, Ice Beam freeze rate and damage factors are playtest settings.

## Animation ownership

The campaign reads local SpriteCollab XML dimensions, direction rows and frame durations. Sprite UV offsets use the selected column and direction. The existing grounded center and world-pixel scale stay stable as frame sizes change. No extra render loop is needed. Both Aegislash forms use 32×56 Idle and Walk, with 72×96 Shield and 96×152 Blade attack cells. Froslass uses 32×48 locomotion. Froslass Strike aliases Attack. Tinkaton retains its current story sprites, Strike alias and Charge timing. The three party species have Hurt but no separate packaged Faint or RearUp. A KO plays Hurt before hiding the defeated actor. Blade animation and portrait files retain their original credit paths.

## Signature move effects

Load the local atlases listed in [Combat sprite provenance](story/sacred/SOURCES.md) through story/sacred.js. The renderer consumes existing aim cells, animation phases and resolved combat events. A visual callback must never reroll a hit, spend a turn or mutate a target. Sacred Sword uses the Blade windup and strike, one traveling crescent and a terminal light on the last legal tile. Contact sparks require damage. Check the level 35 cast in eight directions, including an empty lane and shortened lane. Check both native and campaign attacks, paired guard passes, independent wave rows and reduced motion before replacing any sheet.
