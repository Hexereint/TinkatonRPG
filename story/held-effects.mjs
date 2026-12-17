// Pure equipment, damage and per-encounter rules. The adventure owns HP and turns.
const names = [
  'Muscle Band', 'Wise Glasses', 'Scope Lens', 'Razor Claw', 'Wide Lens',
  'Metronome', 'Expert Belt', 'Life Orb', 'Choice Band', 'Choice Specs',
  'Hard Stone', 'Assault Vest', 'Eviolite', 'Rocky Helmet', 'Focus Sash',
  'Shell Bell', 'Big Root', 'Air Balloon', 'Quick Claw', 'Eject Button',
  'Protective Goggles',
];
const canonical = Object.fromEntries(names.map(name => [name.toLowerCase(), name]));
const owns = (obj, key) => Object.hasOwn(obj, key);
const normalizeName = item => {
  const key = String(item ?? '').trim().toLowerCase();
  return owns(canonical, key) ? canonical[key] : null;
};
const unitName = u => typeof u === 'string' ? u : u?.name;
const maxHp = u => Number(u?.max ?? u?.maxHp ?? u?.maxHP ?? 0);
const round = n => Math.max(0, Math.round(n));

export function normalizeEquipment(act) {
  if (!act || typeof act !== 'object') return act;
  const bag = {};
  for (const [raw, count] of Object.entries(act.heldBag ?? {})) {
    const item = normalizeName(raw);
    if (item && Number.isFinite(+count) && +count >= 1) bag[item] = (bag[item] ?? 0) + Math.floor(+count);
  }
  const legacyHolder = typeof act.held === 'string' && act.held !== '' ? act.held : null;
  if ((act.flags?.stone || legacyHolder) && !bag['Hard Stone']) bag['Hard Stone'] = 1;
  const equipment = {};
  const used = {};
  const allocate = (unit, raw) => {
    const item = normalizeName(raw);
    if (!unit || unit === '__proto__' || owns(equipment, unit) || !item || (used[item] ?? 0) >= (bag[item] ?? 0)) return;
    equipment[unit] = item;
    used[item] = (used[item] ?? 0) + 1;
  };
  for (const [unit, item] of Object.entries(act.equipment ?? {})) allocate(unit, item);
  if (legacyHolder) allocate(legacyHolder, 'Hard Stone');
  act.heldBag = bag;
  act.equipment = equipment;
  delete act.held;
  return act;
}

export function heldFor(act, name) {
  if (!act || !name) return null;
  if (!act.equipment || owns(act, 'held')) normalizeEquipment(act);
  return owns(act.equipment, name) ? normalizeName(act.equipment[name]) : null;
}

export function equipHeld(act, name, itemOrNull) {
  if (!act || !name || name === '__proto__') return false;
  normalizeEquipment(act);
  if (!act.flags?.stone && !act.flags?.heldItems) return false;
  if (itemOrNull == null) {
    delete act.equipment[name];
    return true;
  }
  const item = normalizeName(itemOrNull);
  if (!item || !act.heldBag[item]) return false;
  let allocated = 0;
  for (const [unit, equipped] of Object.entries(act.equipment)) {
    if (unit !== name && equipped === item) allocated++;
  }
  if (allocated >= act.heldBag[item]) return false;
  act.equipment[name] = item;
  return true;
}

export function createHeldRules(getAct, rng = Math.random) {
  let states, ejectTurn, swapCount;
  function reset() { states = new Map(); ejectTurn = null; swapCount = 0; }
  reset();
  function state(u) {
    const key = unitName(u) ?? u;
    if (!states.has(key)) states.set(key, { last: null, repeats: 0 });
    return states.get(key);
  }
  const get = u => heldFor(getAct(), unitName(u));
  const isSkill = skill => skill !== 0 && skill !== false && skill != null;
  const ground = element => String(element ?? '').toLowerCase() === 'ground';
  const actionKey = (skill, actionId) => actionId ?? (isSkill(skill) ? skill : 0);

  function cost(u, base, skill) {
    return get(u) === 'Choice Band' && isSkill(skill) ? Math.ceil(base * 1.5) : round(base);
  }
  function outgoing(u, target, base, {
    skill = 0, element = null, superEffective = false, actionId,
    criticalChance = 0, criticalMultiplier = 1.5, onCritical, critical, criticalRoll, itemAction = false,
  } = {}) {
    if (!(base > 0)) return 0;
    const item = get(u);
    const activeSkill = !itemAction&&isSkill(skill)
    const activeNormal = !itemAction&&!activeSkill;
    let amount = base;
    switch (item) {
      case 'Muscle Band': if (activeNormal) amount *= 1.15; break;
      case 'Wise Glasses': if (activeSkill) amount *= 1.1; break;
      case 'Scope Lens': criticalChance += .10; break;
      case 'Razor Claw': criticalMultiplier += .25; break;
      case 'Wide Lens': if (activeNormal) criticalChance += .15; break;
      case 'Metronome': {
        if(itemAction)break;
        const s = state(u);
        const key = actionKey(skill, actionId);
        if (key === s.last) amount *= 1 + Math.min(s.repeats, 4) * .05;
        break;
      }
      case 'Expert Belt': if (superEffective) amount *= 1.2; break;
      case 'Life Orb': amount *= 1.25; break;
      case 'Choice Band': if (activeNormal) amount *= 1.4; break;
      case 'Choice Specs': amount *= activeSkill ? 1.25 : activeNormal ? .5 : 1; break;
    }
    const crit = critical ?? (criticalChance > 0 && (criticalRoll ?? rng()) < Math.min(1, criticalChance));
    onCritical?.(crit);
    return round(amount * (crit ? criticalMultiplier : 1));
  }
  function immune(u, { terrain = false, hazard = false, element = null } = {}) {
    const item = get(u);
    return (item === 'Protective Goggles' && (terrain || hazard)) ||
      (item === 'Air Balloon' && ground(element) && !state(u).popped);
  }
  function incoming(u, raw, info = {}) {
    if (!(raw > 0) || immune(u, info)) return 0;
    const { finalize = true } = info;
    const item = get(u);
    let amount = round(raw);
    if (item === 'Eviolite' && u.hp > maxHp(u) * .75) amount = round(amount * .85);
    if (finalize && item === 'Focus Sash' && !state(u).sash && maxHp(u) > 0 && u.hp >= maxHp(u) && amount >= u.hp) {
      state(u).sash = true;
      amount = Math.max(0, u.hp - 1);
    }
    return amount;
  }
  function defense(u, base) {
    const item = get(u);
    return Math.ceil(base * (item === 'Hard Stone' ? 1.1 : item === 'Assault Vest' ? 1.2 : 1));
  }
  function heal(u, base) { return round(base * (get(u) === 'Big Root' ? 1.25 : 1)); }
  function afterHit(u, damage, { element = null, melee = false, leader = false, turn = 0 } = {}) {
    if (!(damage > 0)) return 0;
    const item = get(u);
    if (item === 'Air Balloon') state(u).popped = true;
    if (item === 'Eject Button' && leader && !state(u).ejected) {
      state(u).ejected = true;
      ejectTurn = turn + 1;
      swapCount = 2;
    }
    return item === 'Rocky Helmet' && melee ? round(damage * .15) : 0;
  }
  function afterAction(u, dealt, {
    attacked = true, killed = false, turn = 0, skill = 0, actionId,
  } = {}) {
    const item = get(u);
    const result = { heal: 0, recoil: 0, freeStep: false };
    if (item === 'Metronome') {
      const s = state(u);
      const key = actionKey(skill, actionId);
      if (!attacked) { s.last = null; s.repeats = 0; }
      else {
        s.repeats = key === s.last ? Math.min(4, s.repeats + 1) : 1;
        s.last = key;
      }
    }
    if (!attacked || !(dealt > 0)) return result;
    if (item === 'Shell Bell') result.heal = round(dealt * .05);
    if (item === 'Life Orb' && maxHp(u) > 0) result.recoil = Math.max(1, round(maxHp(u) * .05));
    if (item === 'Quick Claw' && killed) {
      const s = state(u);
      if (s.stepRollTurn !== turn) {
        s.stepRollTurn = turn;
        if (rng() < .25) { s.stepTurn = turn; s.stepUsed = false; result.freeStep = true; }
      }
    }
    return result;
  }
  function swaps(u, turn) { return turn === ejectTurn ? swapCount : 0; }
  function spendSwap(u, turn) {
    if (!swaps(u, turn)) return false;
    swapCount--;
    return true;
  }
  function freeStep(u, turn) {
    if (get(u) !== 'Quick Claw') return false;
    const s = state(u);
    return !s.stepUsed && (turn === s.stepTurn || turn === s.stepTurn + 1);
  }
  function spendStep(u, turn) {
    if (!freeStep(u, turn)) return false;
    state(u).stepUsed = true;
    return true;
  }
  return { reset, cost, outgoing, incoming, immune, defense, heal, afterHit, afterAction, swaps, spendSwap, freeStep, spendStep };
}
