# Dungeon Loot and Equipment

Applies to the five procedural dungeon expeditions. Chests are placed by the existing layouts; adding loot does not change maps, visibility, patrols, or story keys.

| Chest | Rolls | Generation weight (tuning default) |
|---|---:|---:|
| Bronze | 2 | 60% |
| Silver | 3 | 30% |
| Gold | 4 or 5 | 10% |

Each roll is independent. **7% Super Rare**, **13% Rare**; current tuning defaults are 20% Uncommon and 60% Common. A Common roll can be a consumable, **one Oran Berry**, or **two Plate Fragments**. Other rarity buckets choose eligible consumables. After the post-Dhelmise equipment unlock, the Super Rare bucket also includes **all 21 held items**. No held items can drop before unlock. The guaranteed Hard Stone from Drednaw is unchanged.

Closed chests block a tile. Tinkaton can shatter them with an attack, leaving loot on the floor. Step onto the loot to collect it. A chest cannot pay twice, including after reload. The floor seed and chest index determine the contents. The floor can refresh only after all chest loot has been collected and the party leaves; this does not revive defeated enemies. Each enemy in a procedural dungeon rolls once at 60% for a Plate Fragment.

### Fragment stat odds

Random Plate Fragments roll the following stat probabilities **per fragment generated**:

| Stat | Chance |
| --- | ---: |
| DEF | 24% |
| HP | 24% |
| ATK | 18% |
| MP | 15% |
| Critical damage | 12% |
| Critical chance | 7% |

The overall 60% procedural-enemy fragment drop rate is unchanged. Per eligible defeat, critical damage fragments drop 7.2% of the time and critical chance fragments drop 4.2%. A chest roll still has an 18% chance to award two fragments (60% Common × 30% fragment); both roll their stats separately. Remolding uses the same stat odds and its existing shape weights. Authored tutorial drops and existing inventory are unchanged.

## Use in campaign

- Open **Inventory** (I) and select a consumable. Hover or use movement keys to aim, then click or press Space to confirm. Escape cancels without spending anything. A valid use spends one action; an invalid target does not spend the item.
- Choose **Party & equipment** to assign an owned held item outside battle. Each Pokémon gets one slot and an owned copy cannot be shared simultaneously. Existing Hard Stone saves migrate automatically.
- Revealing Lens opens the current floor plan, without exposing enemies. Escape Rope returns to the dungeon entrance route without awarding encounter XP or marking the run complete.
- Held and consumable effects are separate from the existing boss state machine. Stun Spike cancels one queued boss skill; Dialga Dust delays each currently telegraphed attack by one turn. The targeting grid and danger colors still communicate safe positions.
- Numeric throw damage and unstated placement range limits are balancing defaults, not canon values. See the catalog and runtime modules.

Sources of truth: [item catalog and loot rolls](story/item-catalog.mjs), [held equipment and effect rules](story/held-effects.mjs), [consumable targeting and status rules](story/consumable-effects.mjs).
