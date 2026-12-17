const describe = (name, rarity, category, description, details = {}) =>
  Object.freeze({name, rarity, category, description, ...details})
const indexByName = entries => Object.freeze(Object.fromEntries(entries.map(item => [item.name, item])))
const held = (name, category, description) => describe(name, 'super rare', category, description)

export const heldCatalog = indexByName([
  held('Muscle Band', 'offense', 'Normal attacks deal 15% more damage.'),
  held('Wise Glasses', 'offense', 'Skills deal 10% more damage.'),
  held('Scope Lens', 'offense', 'Adds 10 percentage points to critical-hit chance.'),
  held('Razor Claw', 'offense', 'Adds 25 percentage points to the critical-hit damage multiplier.'),
  held('Wide Lens', 'offense', 'Adds 15 percentage points to normal-attack critical-hit chance.'),
  held('Metronome', 'offense', 'Consecutive uses of the same attack increase its damage, up to 20%.'),
  held('Expert Belt', 'offense', 'Super-effective attacks deal 20% more damage.'),
  held('Life Orb', 'offense', 'Deal 25% more damage, but lose 5% max HP after a damaging action.'),
  held('Choice Band', 'offense', 'Normal attacks deal 40% more damage; skills cost 50% more MP.'),
  held('Choice Specs', 'offense', 'Skills deal 25% more damage; normal attacks deal 50% less damage.'),
  held('Hard Stone', 'defense', 'Increases Defense by 10%.'),
  held('Assault Vest', 'defense', 'Increases Defense by 20%.'),
  held('Eviolite', 'defense', 'Take 15% less damage while above 75% HP.'),
  held('Rocky Helmet', 'defense', 'Reflects 15% of damage received from melee attacks.'),
  held('Focus Sash', 'defense', 'At full HP, survive a lethal hit at 1 HP once per encounter.'),
  held('Shell Bell', 'defense', 'Restores HP equal to 5% of damage dealt.'),
  held('Big Root', 'defense', 'Receive 25% more healing.'),
  held('Air Balloon', 'defense', 'Immune to Ground attacks until hit; resets each encounter.'),
  held('Quick Claw', 'utility', 'On a KO, 25% chance to gain a free one-tile move, once per turn.'),
  held('Eject Button', 'utility', 'Taking damage as leader refreshes free swap next turn and grants an extra free swap, once per encounter.'),
  held('Protective Goggles', 'utility', 'Prevents hazardous terrain damage, but not damage from direct attacks.'),
])

const offense = (name, rarity, trajectory, range, description) =>
  describe(name, rarity, 'offense', description, {trajectory, range})
const defense = (name, rarity, description, details) => describe(name, rarity, 'defense', description, details)
const utility = (name, rarity, description, details) => describe(name, rarity, 'utility', description, details)

export const consumableCatalog = indexByName([
  offense('Gravelerock', 'common', 'straight', 4, 'Deals solid damage to the first enemy hit.'),
  offense('Iron Thorn', 'common', 'straight', 5, 'Deals light damage to every enemy in the line.'),
  offense('Sticky Gooey Ball', 'common', 'arc', 3, 'Stops the target from moving for 2 turns.'),
  offense('Blast Seed', 'uncommon', 'straight', 3, 'Explodes in a plus-shaped area.'),
  offense('Sleep Seed', 'uncommon', 'straight', 4, 'Puts the target to sleep for 2 turns or until hit.'),
  offense('Ember Flask', 'uncommon', 'arc', 3, 'Creates a 3×3 patch of fire for 3 turns.'),
  offense('Frost Bomb', 'uncommon', 'arc', 3, 'Damages and freezes the target for 1 turn.'),
  offense('Spark Orb', 'rare', 'straight', 4, 'Chains to 2 nearby enemies and deals double damage to wet targets.'),
  offense('Gust Capsule', 'rare', 'straight', 4, 'Pushes the target 3 tiles and deals bonus damage if it hits a wall.'),
  offense('Stun Spike', 'rare', 'straight', 3, 'Cancels a boss’s telegraphed skill.'),
  defense('Smoke Bomb', 'common', 'Creates a 3×3 cloud that hides allies from enemies for 2 turns.'),
  defense('Iron Draught', 'common', 'Take 30% less damage for 3 turns.'),
  defense('Stone Skin Powder', 'common', 'Take half damage for 3 turns, until you leave your tile.'),
  defense('Mist Flask', 'common', 'Creates a 3×3 area that blocks new status effects on allies for 4 turns.'),
  defense('Substitute Doll', 'uncommon', 'Absorbs the next 2 hits for you.'),
  defense('Anchor Charm', 'uncommon', 'Prevents knockback and pulls for 5 turns.'),
  defense('Spiked Guard', 'uncommon', 'Reflects 30% of damage to melee attackers for 4 turns.'),
  defense('Dodge Feather', 'uncommon', 'Avoid the next hit by sidestepping to a free adjacent tile.'),
  defense('Guardian Bell', 'rare', 'Shields each party member for 25% of their max HP.'),
  defense('Dialga Dust', 'super rare', 'Delays all enemy telegraphed attacks by 1 turn.'),
  defense("Ho-Oh's Down", 'super rare', 'Revives an adjacent fallen ally at 30% HP.', {range: 1}),
  utility('Warp Stone', 'common', 'Teleports the party to a chosen spot within 5 tiles.', {range: 5}),
  utility('Revealing Lens', 'common', 'Reveals the layout of the current dungeon.'),
  utility('Decoy Doll', 'uncommon', 'Places a decoy that enemies target for 3 turns.'),
  utility('Rock Block', 'uncommon', 'Places a wall for 4 turns that blocks straight throws and charges.'),
  utility('Swap Wand', 'uncommon', 'Trades places with a target within 5 tiles.', {range: 5}),
  utility('Escape Rope', 'rare', 'Leaves the dungeon.'),
])

// Rates are per reward slot, not per chest. Held equipment shares the Super Rare slot.
export const chestRates = Object.freeze({
  rarity: Object.freeze({common: .60, uncommon: .20, rare: .13, 'super rare': .07}),
  commonKind: Object.freeze({consumable: .50, fragment: .30, berry: .20}),
  tier: Object.freeze({bronze: .60, silver: .30, gold: .10}),
})

const pool = Object.groupBy
  ? Object.groupBy(Object.values(consumableCatalog), item => item.rarity)
  : Object.values(consumableCatalog).reduce((map, item) => {
      (map[item.rarity] ??= []).push(item)
      return map
    }, Object.create(null))
const allHeld = Object.values(heldCatalog)

function stream(seed, index, domain) {
  const key = JSON.stringify([String(seed), index, domain])
  let h = 2166136261
  for (let i = 0; i < key.length; ++i) h = Math.imul(h ^ key.charCodeAt(i), 16777619)
  return () => {
    h = (h + 0x6D2B79F5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function chestTier(seed, index) {
  const roll = stream(seed, index, 'tier')()
  const {gold, silver} = chestRates.tier
  return roll < gold ? 'gold' : roll < (gold + silver) ? 'silver' : 'bronze'
}

export function chestLoot({seed, index, heldUnlocked = false}) {
  const tier = chestTier(seed, index)
  const count = tier === 'gold' ? 4 + Math.floor(stream(seed, index, 'count')() * 2) : tier === 'silver' ? 3 : 2
  const rates = chestRates.rarity
  const common = chestRates.commonKind
  return Array.from({length: count}, (_, slot) => {
    const rng = stream(seed, index, 'slot:' + slot)
    const roll = rng()
    const rareEdge = rates['super rare'] + rates.rare
    const rarity = roll < rates['super rare'] ? 'super rare' : roll < rareEdge ? 'rare'
      : roll < rareEdge + rates.uncommon ? 'uncommon' : 'common'
    if (rarity === 'common') {
      const kind = rng()
      if (kind < common.fragment) return {kind: 'fragment', count: 2}
      if (kind < common.fragment + common.berry) return {kind: 'berry', name: 'Oran Berry', count: 1}
    }
    const consumables = pool[rarity]
    const held = rarity === 'super rare' && heldUnlocked
    const selected = Math.floor(rng() * (consumables.length + (held ? allHeld.length : 0)))
    if (held && selected >= consumables.length) return {kind: 'held', name: allHeld[selected - consumables.length].name, count: 1}
    return {kind: 'consumable', name: consumables[selected].name, count: 1}
  })
}
