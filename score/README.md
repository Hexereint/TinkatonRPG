# Fragments of Memory • score book

The campaign retains its original instrumental score. The audio review uses new OpenAI Sound recordings for effects and ambience. The campaign window owns playback. A browser gesture starts audio. The Settings screen provides a master switch and independent Music and SFX sliders. Their values are local browser preferences, outside game saves. The mixer fades between loop sources, ignores superseded loads and suspends on blur or hide.

| Scene or map | Loop file | Cue | BPM | Lead | Seconds |
|---|---|---|---:|---|---:|
| Night Forge and file selection | No music | Impact on the title only | — | steel | — |
| 0 – Collapsed Mine | [mine.ogg](mine.ogg) | Three Knocks Below | 92 | reed | 41.74 |
| 4 – Carbink rescue chamber | [rescue.ogg](rescue.ogg) | The Cart in the Dark | 123 | pick | 31.22 |
| 1 – Mine Mouth / Onix | [mouth.ogg](mouth.ogg) | Fault Line | 150 | fractured pulse | 38.40 |
| 2 – Clover Road | [clover.ogg](clover.ogg) | Dew on the Rails | 129 | flute | 29.77 |
| 3 – Cloverbridge Village | [home.ogg](home.ogg) | Where the Chimneys Lean | 111 | reed | 34.59 |
| Cloverbridge Clinic | [clinic.ogg](clinic.ogg) | Stitch by Stitch | 80 | bell | 48.00 |
| The Copper Cup | [inn.ogg](inn.ogg) | A Table by the Fire | 106 | pick | 36.23 |
| Hammercraft and Fragment Remolding | [forge.ogg](forge.ogg) | Tongs in Time | 117 | mallet | 32.82 |
| Orchard Road | [orchard.ogg](orchard.ogg) | Pocketful of Sunshine | 134 | pick | 28.66 |
| Orangrove Village, frozen | [market.ogg](market.ogg) | Under Green Awnings | 115 | mallet | 33.39 |
| Orangrove after Swampert | [thaw.ogg](thaw.ogg) | The First New Fruit | 123 | flute | 31.22 |
| Frostwood | [pine.ogg](pine.ogg) | White Needles | 119 | bell | 32.27 |
| Upper Hillside | [hill.ogg](hill.ogg) | A Voice in the Snow | 89 | flute | 43.15 |
| Muddy Excavation | [dig.ogg](dig.ogg) | Boots in the Clay | 127 | brass | 30.24 |
| Flooded pit / Swampert | [pool.ogg](pool.ogg) | Break the Levee | 134 | liquid bend | 42.99 |
| Old King's Road | [king.ogg](king.ogg) | No Torches | 99 | reed | 38.79 |
| Bramblewood | [bramble.ogg](bramble.ogg) | Thorn and Thread | 139 | mallet | 27.63 |
| Castle Outskirts | [walls.ogg](walls.ogg) | Stand the Watch | 132 | brass | 29.09 |
| Castle Ruins | [ruin.ogg](ruin.ogg) | A Crown in Dust | 83 | reed | 46.27 |
| Inner Keep | [keep.ogg](keep.ogg) | Footsteps in Iron | 146 | pick | 26.30 |
| Bisharp court | [court.ogg](court.ogg) | The Split Standard | 156 | split supersaw | 36.92 |
| Willowbank Road | [willow.ogg](willow.ogg) | Reeds at Dusk | 116 | reed | 33.10 |
| Willowbank, still | [mill.ogg](mill.ogg) | A Ferry at Rest | 91 | flute | 42.20 |
| Willowbank, restored | [flow.ogg](flow.ogg) | Water Under the Boards | 113 | reed | 33.98 |
| Floodplain Marsh | [marsh.ogg](marsh.ogg) | Half-Sunken Signs | 106 | mallet | 36.23 |
| Ancient Sluice, still | [sluice.ogg](sluice.ogg) | A Locked Current | 100 | bell | 38.40 |
| Dhelmise arena | [gate.ogg](gate.ogg) | The Anchor Wakes | 128 | tidal FM bell | 45.00 |
| River restored scene and flowing sluice | [river.ogg](river.ogg) | Downstream Again | 102 | flute | 37.65 |
| Ferry departure | [ferry.ogg](ferry.ogg) | Beyond the Last Pier | 128 | flute | 30.00 |
| Act II title card | [ending.ogg](ending.ogg) | The Riverlands | 96 | brass | 40.00 |

## Arrangement

The archived title track stays unused. Its crystal figure also appears on the ferry. The storm bells give way to a major progression when the river starts flowing. The castle approach and ruins share a watch call at different tempi. Both versions of the village themes preserve their first hook while changing meter accents, lead and harmony. Ordinary fights retain the location music. Dedicated boss rooms change the score.

## Boss production

The four boss rooms use original melodic EDM. Onix uses a fractured pulse, Swampert has elastic bends over a displaced bass rhythm, Bisharp has tightly gated detuned stacks and Dhelmise shifts from half-time bell figures into a full kick pulse. Each 24-bar cue has eight bars of hook and answer, four of breakdown, four of buildup and eight of release. The kick ducks the synth bus locally. Game effects bypass that envelope. Aiobahn’s Medusa and About U previews informed production choices only. All notes and synthesis come from boss_edm.py, called by compose.py.

## Rebuild

Run `python3 score/compose.py` at the game root with NumPy and FFmpeg including libvorbis installed. The script contains the hand-entered melodies, chords, articulation, percussion, stereo effects and synth patches. It rebuilds the 16-bar exploration and 24-bar boss loops at 32 kHz stereo and tracks.json. All note tails and taps wrap into the beginning of the same loop. Runtime effects use [Sound samples](../story/sound/sources.json) and [event mappings](../AUDIO-REVIEW.md). No game RNG is consumed by audio.

## Events

- Root combat covers Hammer, Rock Smash, Brutal Swing, enemy melee, Shadow Sneak, Rock Slide and Slam fallback. Each resolved hit drives impact, blocking and KO feedback. The calculated crit adds a metallic accent.
- Campaign combat covers Strike, all boss warnings and casts, wave rows, individual paired Crosscut passes, damage to each recipient, reflections, hazard hits, recoil, Brace, misses, chest breaking, loot collection and victory. Double Iron Bash uses a second contact layer. Simultaneous damage events are coalesced. Skill aim, menu clicks, talk, back and invalid use have feedback.
- Offensive item patches cover Gravelerock, Iron Thorn, Sticky Gooey Ball, Blast Seed, Sleep Seed, Ember Flask, Frost Bomb, Spark Orb, Gust Capsule and Stun Spike. Swap Wand has a separate sound. Every successful support item has a named mix.
- Both combat paths draw a hand-authored four-point glint to the left of the upright damage number on confirmed damaging criticals. The glint is white for its first displayed frame, then gold with a pale center. The label keeps its own position through a finishing blow. Hurt and Faint stay unchanged. The held-item calculation reports its actual critical result to audio without rerolling or changing damage.
