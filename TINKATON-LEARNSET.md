# Tinkaton: campaign moveset

All eighteen skills are listed in Bag → Tinkaton → Moves. They unlock at the
shared party level and can fill four battle slots. Hammer remains the fixed
zero-MP basic attack. Learning Heavy Slam does not remove Slam.

| Level | Move | MP | PWR (% of Tinkaton ATK) | Target / effect |
| ---: | --- | ---: | ---: | --- |
| 1 | Rock Smash | 3 | 120% | 2 tiles ahead; breaks a tile of Ice Hammer terrain |
| 5 | Brutal Swing | 5 | 100% | The 8 surrounding tiles |
| 8 | Rock Throw | 5 | 135% | 4-tile line, first target only |
| 11 | Metal Claw | 4 | 145% | 3-tile front fan |
| 14 | Slam | 5 | 150% | Leap up to 2 tiles; hit around the landing |
| 16 | Bulldoze | 7 | 160% | Rush up to 6 tiles; push an enemy up to 3 tiles; stun on wall impact |
| 17 | Hammer Arm | 6 | 190% | 2-tile line |
| 20 | Flash Cannon | 7 | 190% | Pierce a 5-tile line |
| 23 | Ice Hammer | 9 | 160% | 3-tile perpendicular ice wall, 3 turns; pushes forward 1 tile |
| 26 | Play Rough | 7 | 200% | 3-tile front fan, pushes 1 tile |
| 29 | Wood Hammer | 10 | 175% | 3-tile straight row of pillars, 4 turns; pushes 1 tile sideways |
| 32 | Stone Edge | 9 | 215% | Plus-shaped burst centred up to 4 tiles away |
| 35 | Dragon Hammer | 10 | 240% | 3×2 in front |
| 38 | Heavy Slam | 12 | 255% | Leap up to 4 tiles; hit around the landing |
| 41 | Earthquake | 14 | 265% | Reachable tiles up to 2 tiles away |
| 44 | Crabhammer | 10 | 280% | 2-tile line; +15 percentage points crit chance |
| 47 | Double Iron Bash | 14 | 155% × 2 | 3×2 in front, rolls a critical separately for each strike |
| 50 | Gigaton Hammer | 20 | 400% | 3×3 directly in front. Shatters temporary terrain; 80% ATK splash once per enemy. No consecutive casts |

The learn levels and MP costs follow the approved table, with the final 20 MP
correction for Gigaton Hammer. Unspecified ranges, effects, crit bonuses, PWR,
and the amount of shatter splash above are first-pass balance values, not
previously approved settings.

- Ice and Wood Hammer cast along the four cardinal directions; aim at a starting
  tile 1–2 away with the pointer. Cyan tiles show placement; gold shows predicted
  displacement or landing. The resource cost and turn only apply to legal casts.
- Created walls block movement and projectile paths. Overlap with real walls,
  other obstacles, exits, or large/immovable enemies is rejected; terrain casts
  never leave an enemy inside the new obstacle. Wood terrain breaks with a
  basic Hammer strike; ice terrain breaks with Rock Smash. Both can stop
  Bulldoze, and Gigaton Hammer can also shatter an Ice Screen or Rock Block.
- Slam and Heavy Slam jump past enemies, but require a clear terrain path and
  a free landing. Bulldoze doesn't shove or stun bosses, large enemies, or
  posted guards.
- The Bag and both combat paths use the same move catalog and tile planner in
  `story/tinkaton-moves.js`. Save move IDs 1 and 2 remain unchanged.
- Level, EXP, and overleveling rules are in [PROGRESSION.md](PROGRESSION.md).
