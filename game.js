// ======================
// Survive.io v0.6
// Real Chapters 1-15 + Drones
// ======================

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

const keys = {};
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Escape') togglePause();
});
window.addEventListener('keyup', e => keys[e.code] = false);

// Real Survivor.io Chapters 1-15
// Square maps = 8 min, Open/Vertical = 15 min
const STAGES = [
  { id: 1,  name: 'Wild Streets',        duration: 15*60, difficulty: 1.0, type: 'open',     desc: 'The city is in chaos...' },
  { id: 2,  name: 'City Park',           duration: 15*60, difficulty: 1.15, type: 'open',    desc: 'Mutant plants feeding ground' },
  { id: 3,  name: 'Basement Parking',    duration: 8*60,  difficulty: 1.3, type: 'square',   desc: 'No car has exited since the apocalypse' },
  { id: 4,  name: 'Financial Center',    duration: 15*60, difficulty: 1.45, type: 'vertical', desc: 'Everyone is fair game' },
  { id: 5,  name: 'City Bridge',         duration: 15*60, difficulty: 1.6, type: 'vertical',  desc: 'The army failed to hold the line' },
  { id: 6,  name: 'Suburbia',            duration: 15*60, difficulty: 1.75, type: 'open',     desc: 'Even the wildlife was not spared' },
  { id: 7,  name: 'Abandoned Farm',      duration: 15*60, difficulty: 1.9, type: 'vertical',  desc: 'Sparsely populated, now deserted' },
  { id: 8,  name: 'Farmland',            duration: 15*60, difficulty: 2.05, type: 'open',     desc: 'Haven for mutant plants' },
  { id: 9,  name: 'Ranch',               duration: 8*60,  difficulty: 2.2, type: 'square',    desc: 'Livestock turned vicious' },
  { id: 10, name: 'Country Road',        duration: 15*60, difficulty: 2.35, type: 'vertical', desc: 'Overgrown path of danger' },
  { id: 11, name: 'Armory Warning',      duration: 15*60, difficulty: 2.5, type: 'open',      desc: 'Robot guards gone haywire' },
  { id: 12, name: 'Armory Front',        duration: 15*60, difficulty: 2.65, type: 'vertical', desc: 'Heavy security front yard' },
  { id: 13, name: 'Armory Interior',     duration: 8*60,  difficulty: 2.8, type: 'square',    desc: 'High security base' },
  { id: 14, name: 'Laboratory',          duration: 15*60, difficulty: 2.95, type: 'open',     desc: 'Where the experiments began' },
  { id: 15, name: 'Control Center',      duration: 15*60, difficulty: 3.1, type: 'open',      desc: 'The heart of the infection' },
];
let currentStage = STAGES[0];

let gameState = 'menu';
let lastTime = 0;
let gameTime = 0;
let kills = 0;

const player = {
  x: 0, y: 0, radius: 18, speed: 270,
  health: 100, maxHealth: 100,
  level: 1, xp: 0, xpToNext: 18,
  angle: 0, invincible: 0, magnet: 140
};

// ACTIVE SKILLS
const ACTIVES = {
  knife: {
    name: 'Kunai', icon: '🔪', maxLevel: 5,
    evoName: 'Spirit Shuriken', evoIcon: '✨',
    base: { damage: 14, cooldown: 0.48, count: 1, pierce: 1, projectileSpeed: 430 }
  },
  pistol: {
    name: 'Pistol', icon: '🔫', maxLevel: 5,
    evoName: 'Dual SMGs', evoIcon: '🔫🔫',
    base: { damage: 15, cooldown: 0.6, count: 1, pierce: 1, projectileSpeed: 600 }
  },
  boomerang: {
    name: 'Boomerang', icon: '🪃', maxLevel: 5,
    evoName: 'Magnetic Rebounder', evoIcon: '🧲',
    evoRequires: 'magnet',
    base: { damage: 20, cooldown: 1.05, count: 1, pierce: 5, projectileSpeed: 350 }
  },
  lightning: {
    name: 'Lightning Emitter', icon: '⚡', maxLevel: 5,
    evoName: 'Supercell', evoIcon: '🌩️',
    evoRequires: 'energy_cube',
    base: { damage: 32, cooldown: 1.35, count: 1 }
  },
  guardian: {
    name: 'Guardian', icon: '🛡️', maxLevel: 5,
    evoName: 'Defender', evoIcon: '🛡️',
    evoRequires: 'exo_bracer',
    base: { damage: 11, cooldown: 0.28, count: 2 }
  },
  forcefield: {
    name: 'Forcefield', icon: '🔵', maxLevel: 5,
    evoName: 'Force Barrier', evoIcon: '🔹',
    evoRequires: 'energy_drink',
    base: { damage: 9, cooldown: 0.4, count: 1, radius: 85 }
  },
  molotov: {
    name: 'Molotov', icon: '🔥', maxLevel: 5,
    evoName: 'Fuel Barrel', evoIcon: '🛢️',
    evoRequires: 'oil_bond',
    base: { damage: 18, cooldown: 1.5, count: 1, projectileSpeed: 280 }
  },
  rpg: {
    name: 'RPG', icon: '💣', maxLevel: 5,
    evoName: 'Sharkmaw Gun', evoIcon: '🦈',
    evoRequires: 'he_fuel',
    base: { damage: 45, cooldown: 1.8, count: 1, projectileSpeed: 320, blast: 70 }
  },
  soccer: {
    name: 'Soccer Ball', icon: '⚽', maxLevel: 5,
    evoName: 'Quantum Ball', evoIcon: '🎡',
    evoRequires: 'sports_shoes',
    base: { damage: 16, cooldown: 1.2, count: 1, pierce: 8, projectileSpeed: 380 }
  },
  laser: {
    name: 'Laser Launcher', icon: '🖥️', maxLevel: 5,
    evoName: 'Death Ray', evoIcon: '👽',
    evoRequires: 'energy_cube',
    base: { damage: 40, cooldown: 1.6, count: 1 }
  },
  brick: {
    name: 'Brick', icon: '🧱', maxLevel: 5,
    evoName: '1-ton Iron', evoIcon: '🏋️',
    evoRequires: 'fitness',
    base: { damage: 28, cooldown: 1.1, count: 1, projectileSpeed: 420 }
  },
  drill: {
    name: 'Drill Shot', icon: '🔧', maxLevel: 5,
    evoName: 'Whistling Arrow', evoIcon: '🏹',
    evoRequires: 'ammo',
    base: { damage: 22, cooldown: 0.85, count: 1, pierce: 3, projectileSpeed: 650 }
  },
  durian: {
    name: 'Durian', icon: '🍊', maxLevel: 5,
    evoName: 'Caltrops', evoIcon: '🐛',
    evoRequires: 'he_fuel',
    base: { damage: 16, cooldown: 1.4, count: 1, projectileSpeed: 300 }
  },
  // DRONES
  droneA: {
    name: 'Type-A Drone', icon: '🚀', maxLevel: 5,
    evoName: 'Destroyer', evoIcon: '🛸',
    isDrone: true,
    base: { damage: 18, cooldown: 0.9, count: 1 }
  },
  droneB: {
    name: 'Type-B Drone', icon: '🚁', maxLevel: 5,
    evoName: 'Destroyer', evoIcon: '🛸',
    isDrone: true,
    base: { damage: 16, cooldown: 1.0, count: 1 }
  }
};

const PASSIVES = {
  magnet:      { name: 'Hi-Power Magnet', icon: '🧲', desc: 'Stronger XP pull + Magnetic Rebounder' },
  energy_cube: { name: 'Energy Cube', icon: '🔋', desc: 'Cooldown reduction + Supercell / Death Ray' },
  exo_bracer:  { name: 'Exo-Bracer', icon: '🦴', desc: 'Enables Defender' },
  energy_drink:{ name: 'Energy Drink', icon: '🧃', desc: 'Speed + Force Barrier' },
  oil_bond:    { name: 'Oil Bond', icon: '🛢️', desc: 'Enables Fuel Barrel' },
  he_fuel:     { name: 'HE Fuel', icon: '⛽', desc: 'Bigger blasts + Sharkmaw / Caltrops' },
  sports_shoes:{ name: 'Sports Shoes', icon: '👟', desc: 'Speed + Quantum Ball' },
  ammo:        { name: 'Ammo Thruster', icon: '🔫', desc: 'Projectile speed + Whistling Arrow' },
  fitness:     { name: 'Fitness Guide', icon: '💪', desc: 'Max HP + 1-ton Iron' },
  range:       { name: 'Range Booster', icon: '🎯', desc: 'Attack range increase' }
};

let ownedActives = {};
let ownedPassives = {};
let drones = []; // active drone entities

let enemies = [];
let projectiles = [];
let xpOrbs = [];
let particles = [];
let orbiters = [];
let zones = [];
let magneticOrbiters = [];
let trails = [];

const camera = { x: 0, y: 0 };

function dist(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}
function angleTo(a, b) { return Math.atan2(b.y - a.y, b.x - a.x); }
function formatTime(s) {
  const m = Math.floor(s / 60).toString().padStart(2, '0');
  const sec = Math.floor(s % 60).toString().padStart(2, '0');
  return `${m}:${sec}`;
}

function getActiveStats(id) {
  const def = ACTIVES[id];
  const w = ownedActives[id];
  if (!def || !w) return null;
  const s = { ...def.base };
  const lvl = w.level;
  s.damage *= 1 + (lvl - 1) * 0.26;
  s.cooldown *= Math.pow(0.89, lvl - 1);
  if (lvl >= 3) s.count = (s.count || 1) + 1;
  if (lvl >= 5) s.count = (s.count || 1) + 1;
  if (ownedPassives.ammo) { s.cooldown *= 0.9; s.count = (s.count || 1) + 1; }
  if (ownedPassives.fitness) s.damage *= 1.15;
  if (ownedPassives.range && s.projectileSpeed) s.projectileSpeed *= 1.2;
  if (ownedPassives.energy_cube) s.cooldown *= 0.85;
  if (w.evolved) {
    s.damage *= 1.6;
    s.cooldown *= 0.7;
    s.count = (s.count || 1) + 2;
  }
  return s;
}

function addActive(id) {
  if (ownedActives[id]) {
    ownedActives[id].level = Math.min(ownedActives[id].level + 1, ACTIVES[id].maxLevel);
  } else {
    ownedActives[id] = { level: 1, evolved: false, timer: 0 };
  }
  // Special: check for Destroyer when both drones maxed
  checkDestroyer();
  updateWeaponSlots();
}

function checkDestroyer() {
  const a = ownedActives['droneA'];
  const b = ownedActives['droneB'];
  if (a && b && a.level >= 5 && b.level >= 5 && !a.evolved && !b.evolved) {
    // offer Destroyer on next level up via getAvailableUpgrades
  }
}

function addPassive(id) {
  ownedPassives[id] = true;
  if (id === 'magnet') player.magnet *= 1.7;
  if (id === 'energy_drink') player.speed *= 1.12;
  if (id === 'fitness') {
    player.maxHealth += 30;
    player.health = Math.min(player.health + 30, player.maxHealth);
  }
  updateWeaponSlots();
}

function tryEvolve(id) {
  const def = ACTIVES[id];
  const w = ownedActives[id];
  if (!w || w.level < 5 || w.evolved) return false;

  // Special Destroyer case
  if (id === 'droneA' || id === 'droneB') {
    const other = id === 'droneA' ? 'droneB' : 'droneA';
    const otherW = ownedActives[other];
    if (!otherW || otherW.level < 5) return false;
    // Evolve both into Destroyer
    w.evolved = true;
    otherW.evolved = true;
    // Spawn strong Destroyer drones
    drones = [];
    for (let i = 0; i < 3; i++) {
      drones.push({
        angle: (Math.PI * 2 / 3) * i,
        radius: 90 + i * 15,
        damage: 45,
        size: 16,
        isDestroyer: true,
        fireTimer: 0
      });
    }
    updateWeaponSlots();
    return true;
  }

  if (def.evoRequires && !ownedPassives[def.evoRequires]) return false;
  w.evolved = true;
  if (id === 'guardian') rebuildOrbiters(true);
  if (id === 'boomerang') magneticOrbiters = [];
  updateWeaponSlots();
  return true;
}

function rebuildOrbiters(permanent = false) {
  const stats = getActiveStats('guardian');
  if (!stats) return;
  const w = ownedActives['guardian'];
  orbiters = [];
  const count = stats.count + (w && w.evolved ? 3 : 0);
  for (let i = 0; i < count; i++) {
    orbiters.push({
      angle: (Math.PI * 2 / count) * i,
      radius: 70 + (w && w.evolved ? 30 : 0),
      damage: stats.damage,
      size: 12 + (w && w.evolved ? 6 : 0),
      permanent: permanent || (w && w.evolved)
    });
  }
}

function getAvailableUpgrades() {
  const list = [];
  for (const id of Object.keys(ACTIVES)) {
    if (!ownedActives[id]) {
      list.push({ id: 'new_' + id, title: ACTIVES[id].name, desc: 'New Active Skill', icon: ACTIVES[id].icon, type: 'active', apply: () => addActive(id) });
    }
  }
  for (const id of Object.keys(ownedActives)) {
    const w = ownedActives[id];
    const def = ACTIVES[id];
    if (w.level < def.maxLevel) {
      list.push({ id: 'lvl_' + id, title: `${def.name} Lv.${w.level + 1}`, desc: 'Power up Active', icon: def.icon, type: 'level', apply: () => addActive(id) });
    }
  }
  // Normal EVOs
  for (const id of Object.keys(ownedActives)) {
    const w = ownedActives[id];
    const def = ACTIVES[id];
    if (w.level >= 5 && !w.evolved) {
      if (def.isDrone) continue; // handled specially
      const hasReq = !def.evoRequires || ownedPassives[def.evoRequires];
      if (hasReq) {
        list.push({ id: 'evo_' + id, title: def.evoName, desc: `EVOLVE ${def.name}!`, icon: def.evoIcon, type: 'evo', apply: () => tryEvolve(id) });
      }
    }
  }
  // Destroyer special
  const a = ownedActives['droneA'];
  const b = ownedActives['droneB'];
  if (a && b && a.level >= 5 && b.level >= 5 && !a.evolved) {
    list.push({
      id: 'evo_destroyer',
      title: 'Destroyer',
      desc: 'Combine Type-A + Type-B Drones!',
      icon: '🛸',
      type: 'evo',
      apply: () => tryEvolve('droneA')
    });
  }

  for (const id of Object.keys(PASSIVES)) {
    if (!ownedPassives[id]) {
      list.push({ id: 'pas_' + id, title: PASSIVES[id].name, desc: PASSIVES[id].desc, icon: PASSIVES[id].icon, type: 'passive', apply: () => addPassive(id) });
    }
  }
  list.push(
    { id: 'maxhp', title: 'Max HP +25', desc: 'Increase max health & heal', icon: '❤️', type: 'stat', apply: () => { player.maxHealth += 25; player.health = Math.min(player.health + 25, player.maxHealth); } },
    { id: 'heal', title: 'Heal 45%', desc: 'Big heal', icon: '🇨', type: 'stat', apply: () => { player.health = Math.min(player.health + player.maxHealth * 0.45, player.maxHealth); } },
    { id: 'speed', title: 'Move Speed +10%', desc: 'Run faster', icon: '💨', type: 'stat', apply: () => { player.speed *= 1.1; } }
  );
  return list;
}

function showLevelUp() {
  gameState = 'levelup';
  const container = document.getElementById('upgrade-options');
  container.innerHTML = '';
  let available = getAvailableUpgrades();
  available.sort((a, b) => {
    const order = { evo: 0, active: 1, passive: 2, level: 3, stat: 4 };
    return (order[a.type] ?? 5) - (order[b.type] ?? 5) || (Math.random() - 0.5);
  });
  const choices = available.slice(0, 6).sort(() => Math.random() - 0.5).slice(0, 3);
  choices.forEach(upg => {
    const btn = document.createElement('button');
    btn.className = 'upgrade-btn' + (upg.type === 'evo' ? ' evo' : '');
    btn.innerHTML = `<div class="title">${upg.icon} ${upg.title}${upg.type === 'evo' ? '<span class="tag">EVO</span>' : ''}</div><div class="desc">${upg.desc}</div>`;
    btn.onclick = () => {
      upg.apply();
      document.getElementById('levelup-screen').classList.add('hidden');
      gameState = 'playing';
    };
    container.appendChild(btn);
  });
  document.getElementById('levelup-screen').classList.remove('hidden');
}

function findNearestEnemy(x, y, maxRange = 9999) {
  let nearest = null, minD = maxRange;
  for (const e of enemies) {
    const d = dist({x, y}, e);
    if (d < minD) { minD = d; nearest = e; }
  }
  return nearest;
}

function fireActive(id) {
  const stats = getActiveStats(id);
  if (!stats) return;
  const w = ownedActives[id];
  const evolved = w.evolved;

  // Drones fire continuously via their own update, but we can boost on timer
  if (id === 'droneA' || id === 'droneB') {
    // Ensure drones exist
    if (drones.length === 0 || (evolved && !drones[0].isDestroyer)) {
      const count = evolved ? 3 : 1 + Math.floor(stats.count / 2);
      drones = [];
      for (let i = 0; i < count; i++) {
        drones.push({
          angle: (Math.PI * 2 / count) * i,
          radius: 80 + i * 20,
          damage: stats.damage,
          size: evolved ? 16 : 11,
          isDestroyer: evolved,
          fireTimer: 0
        });
      }
    }
    return;
  }

  if (id === 'knife') {
    const nearest = findNearestEnemy(player.x, player.y, 140);
    if (!nearest) return;
    const base = angleTo(player, nearest);
    for (let i = 0; i < stats.count; i++) {
      const spread = (i - (stats.count - 1) / 2) * 0.28;
      projectiles.push({
        x: player.x, y: player.y,
        vx: Math.cos(base + spread) * stats.projectileSpeed,
        vy: Math.sin(base + spread) * stats.projectileSpeed,
        radius: 8, damage: stats.damage, life: 0.25, maxLife: 0.25,
        type: 'knife', pierce: stats.pierce || 2, color: evolved ? '#f1c40f' : '#f39c12'
      });
    }
  }

  if (id === 'pistol') {
    const nearest = findNearestEnemy(player.x, player.y, 1000);
    if (!nearest) return;
    const base = angleTo(player, nearest);
    for (let i = 0; i < stats.count; i++) {
      const spread = (i - (stats.count - 1) / 2) * 0.1;
      projectiles.push({
        x: player.x, y: player.y,
        vx: Math.cos(base + spread) * stats.projectileSpeed,
        vy: Math.sin(base + spread) * stats.projectileSpeed,
        radius: 5, damage: stats.damage, life: 1.2, maxLife: 1.2,
        type: 'bullet', pierce: stats.pierce || 1, color: evolved ? '#9b59b6' : '#3498db'
      });
    }
  }

  if (id === 'boomerang') {
    if (evolved) {
      if (magneticOrbiters.length === 0) {
        const count = 2 + Math.floor(stats.count / 2);
        for (let i = 0; i < count; i++) {
          magneticOrbiters.push({ angle: (Math.PI * 2 / count) * i, radius: 110, damage: stats.damage * 0.9, size: 14, speed: 2.8 });
        }
      }
    } else {
      const nearest = findNearestEnemy(player.x, player.y, 750);
      if (!nearest) return;
      const angle = angleTo(player, nearest);
      for (let i = 0; i < stats.count; i++) {
        projectiles.push({
          x: player.x, y: player.y,
          vx: Math.cos(angle + i * 0.35) * stats.projectileSpeed,
          vy: Math.sin(angle + i * 0.35) * stats.projectileSpeed,
          radius: 12, damage: stats.damage, life: 2.3, maxLife: 2.3,
          type: 'boomerang', pierce: stats.pierce || 5, color: '#e67e22', returned: false
        });
      }
    }
  }

  if (id === 'lightning') {
    const sorted = [...enemies].sort((a, b) => dist(a, player) - dist(b, player));
    const count = stats.count + (evolved ? 4 : 0);
    for (let i = 0; i < count; i++) {
      if (sorted[i] && dist(sorted[i], player) < 480) {
        const t = sorted[i];
        t.health -= stats.damage;
        t.hitFlash = 0.15;
        spawnHitParticles(t.x, t.y, '#f1c40f');
        particles.push({ x: t.x, y: t.y, vx: 0, vy: 0, life: 0.2, maxLife: 0.2, color: '#f1c40f', size: 22, isBolt: true });
        if (t.health <= 0) killEnemy(t);
      }
    }
    if (evolved) {
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 / 6) * i + gameTime;
        zones.push({ x: player.x + Math.cos(a) * 60, y: player.y + Math.sin(a) * 60, radius: 55, damage: stats.damage * 0.55, life: 0.35, maxLife: 0.35, color: '#f1c40f', follow: false, isShockwave: true });
      }
    }
  }

  if (id === 'guardian') rebuildOrbiters(evolved);

  if (id === 'forcefield') {
    zones.push({
      x: player.x, y: player.y,
      radius: (stats.radius || 85) + (evolved ? 50 : 0),
      damage: stats.damage, life: 0.5, maxLife: 0.5,
      color: evolved ? '#9b59b6' : '#3498db', follow: true, slows: evolved
    });
  }

  if (id === 'molotov') {
    const nearest = findNearestEnemy(player.x, player.y, 600);
    if (!nearest) return;
    const angle = angleTo(player, nearest);
    projectiles.push({
      x: player.x, y: player.y,
      vx: Math.cos(angle) * stats.projectileSpeed, vy: Math.sin(angle) * stats.projectileSpeed,
      radius: 10, damage: stats.damage, life: 1.1, maxLife: 1.1, type: 'molotov', pierce: 1, color: '#e67e22',
      onDeath: (px, py) => {
        zones.push({ x: px, y: py, radius: evolved ? 130 : 75, damage: stats.damage * 0.65, life: evolved ? 5.5 : 2.4, maxLife: evolved ? 5.5 : 2.4, color: '#e74c3c', follow: false });
      }
    });
  }

  if (id === 'rpg') {
    const nearest = findNearestEnemy(player.x, player.y, 900);
    if (!nearest) return;
    const angle = angleTo(player, nearest);
    projectiles.push({
      x: player.x, y: player.y,
      vx: Math.cos(angle) * stats.projectileSpeed, vy: Math.sin(angle) * stats.projectileSpeed,
      radius: 9, damage: stats.damage, life: 1.8, maxLife: 1.8, type: 'rpg', pierce: 1,
      color: evolved ? '#e74c3c' : '#c0392b', blast: stats.blast + (evolved ? 55 : 0)
    });
  }

  if (id === 'soccer') {
    const nearest = findNearestEnemy(player.x, player.y, 700);
    if (!nearest) return;
    const angle = angleTo(player, nearest);
    for (let i = 0; i < stats.count; i++) {
      projectiles.push({
        x: player.x, y: player.y,
        vx: Math.cos(angle + i * 0.5) * stats.projectileSpeed, vy: Math.sin(angle + i * 0.5) * stats.projectileSpeed,
        radius: 14, damage: stats.damage, life: evolved ? 5 : 2.6, maxLife: evolved ? 5 : 2.6,
        type: 'soccer', pierce: stats.pierce || 8, color: evolved ? '#9b59b6' : '#2ecc71'
      });
    }
  }

  if (id === 'laser') {
    const nearest = findNearestEnemy(player.x, player.y, 850);
    if (!nearest) return;
    const angle = angleTo(player, nearest);
    const beamLen = evolved ? 18 : 12;
    for (let i = 0; i < beamLen; i++) {
      const d = 30 + i * 32;
      particles.push({ x: player.x + Math.cos(angle) * d, y: player.y + Math.sin(angle) * d, vx: 0, vy: 0, life: 0.14, maxLife: 0.14, color: evolved ? '#e74c3c' : '#3498db', size: 9 - i * 0.25, isBolt: true });
    }
    for (const e of enemies) {
      const toE = angleTo(player, e);
      let angDiff = Math.abs(toE - angle);
      if (angDiff > Math.PI) angDiff = Math.PI * 2 - angDiff;
      if (angDiff < (evolved ? 0.22 : 0.14) && dist(player, e) < (evolved ? 650 : 520)) {
        e.health -= stats.damage * (evolved ? 1.3 : 1);
        e.hitFlash = 0.12;
        if (e.health <= 0) killEnemy(e);
      }
    }
  }

  if (id === 'brick') {
    const nearest = findNearestEnemy(player.x, player.y, 650);
    if (!nearest) return;
    const angle = angleTo(player, nearest);
    const count = evolved ? stats.count + 3 : stats.count;
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) / 2) * (evolved ? 0.25 : 0.15);
      projectiles.push({
        x: player.x, y: player.y,
        vx: Math.cos(angle + spread) * stats.projectileSpeed,
        vy: Math.sin(angle + spread) * stats.projectileSpeed,
        radius: evolved ? 16 : 12, damage: stats.damage * (evolved ? 1.4 : 1),
        life: 1.4, maxLife: 1.4, type: 'brick', pierce: evolved ? 6 : 2,
        color: evolved ? '#7f8c8d' : '#95a5a6'
      });
    }
  }

  if (id === 'drill') {
    const nearest = findNearestEnemy(player.x, player.y, 900);
    if (!nearest) return;
    const angle = angleTo(player, nearest);
    for (let i = 0; i < stats.count; i++) {
      projectiles.push({
        x: player.x, y: player.y,
        vx: Math.cos(angle + i * 0.08) * stats.projectileSpeed,
        vy: Math.sin(angle + i * 0.08) * stats.projectileSpeed,
        radius: 7, damage: stats.damage, life: 1.6, maxLife: 1.6,
        type: 'drill', pierce: evolved ? 12 : (stats.pierce || 3),
        color: evolved ? '#f39c12' : '#e67e22'
      });
    }
  }

  if (id === 'durian') {
    if (evolved) {
      for (let i = 0; i < 5 + stats.count; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = 40 + Math.random() * 120;
        zones.push({
          x: player.x + Math.cos(a) * d, y: player.y + Math.sin(a) * d,
          radius: 28, damage: stats.damage * 0.7, life: 6, maxLife: 6,
          color: '#27ae60', follow: false, isCaltrop: true
        });
      }
    } else {
      const nearest = findNearestEnemy(player.x, player.y, 550);
      if (!nearest) return;
      const angle = angleTo(player, nearest);
      projectiles.push({
        x: player.x, y: player.y,
        vx: Math.cos(angle) * stats.projectileSpeed, vy: Math.sin(angle) * stats.projectileSpeed,
        radius: 14, damage: stats.damage, life: 2.8, maxLife: 2.8,
        type: 'durian', pierce: 4, color: '#f1c40f'
      });
    }
  }
}

function killEnemy(e) {
  const idx = enemies.indexOf(e);
  if (idx === -1) return;
  xpOrbs.push({ x: e.x, y: e.y, value: e.xp || 2, radius: 7, life: 14 });
  enemies.splice(idx, 1);
  kills++;
  spawnHitParticles(e.x, e.y, e.color);
}

function spawnHitParticles(x, y, color) {
  for (let i = 0; i < 8; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 50 + Math.random() * 100;
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.3 + Math.random() * 0.3, maxLife: 0.6, color, size: 2 + Math.random() * 4 });
  }
}

let spawnTimer = 0;
function spawnEnemy() {
  const angle = Math.random() * Math.PI * 2;
  const d = 720 + Math.random() * 380;
  const x = player.x + Math.cos(angle) * d;
  const y = player.y + Math.sin(angle) * d;
  const t = gameTime;
  const diff = currentStage.difficulty;

  let type = 'normal', hp = (26 + t * 1.55) * diff;
  let speed = (82 + t * 0.5) * Math.min(1.45, 0.9 + diff * 0.14);
  let damage = (6.5 + t * 0.2) * diff;
  let radius = 14, color = '#2ecc71', xp = 2;

  const r = Math.random();
  if (t > 22 && r < 0.22) { type = 'fast'; hp *= 0.5; speed *= 1.8; radius = 11; color = '#e67e22'; xp = 3; }
  else if (t > 48 && r < 0.35) { type = 'tank'; hp *= 3.4; speed *= 0.48; damage *= 1.45; radius = 24; color = '#8e44ad'; xp = 9; }
  else if (t > 85 && r < 0.42) { type = 'spitter'; hp *= 1.25; speed *= 0.7; radius = 16; color = '#1abc9c'; xp = 5; }

  enemies.push({ x, y, radius, health: hp, maxHealth: hp, speed, damage, type, color, xp, hitFlash: 0, slowTimer: 0 });
}

function update(dt) {
  if (gameState !== 'playing') return;
  gameTime += dt;
  if (gameTime >= currentStage.duration) { victory(); return; }

  let mx = 0, my = 0;
  if (keys['KeyW'] || keys['ArrowUp']) my -= 1;
  if (keys['KeyS'] || keys['ArrowDown']) my += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
  if (mx || my) {
    const len = Math.sqrt(mx * mx + my * my);
    player.x += (mx / len) * player.speed * dt;
    player.y += (my / len) * player.speed * dt;
    player.angle = Math.atan2(my, mx);
  }
  if (player.invincible > 0) player.invincible -= dt;

  for (const id of Object.keys(ownedActives)) {
    const w = ownedActives[id];
    w.timer -= dt;
    if (w.timer <= 0) {
      fireActive(id);
      const stats = getActiveStats(id);
      w.timer = stats ? stats.cooldown : 1;
    }
  }

  // Update drones
  for (const d of drones) {
    d.angle += dt * (d.isDestroyer ? 2.2 : 1.8);
    d.x = player.x + Math.cos(d.angle) * d.radius;
    d.y = player.y + Math.sin(d.angle) * d.radius;
    d.fireTimer -= dt;
    if (d.fireTimer <= 0) {
      const target = findNearestEnemy(d.x, d.y, 400);
      if (target) {
        const a = angleTo(d, target);
        projectiles.push({
          x: d.x, y: d.y,
          vx: Math.cos(a) * 480, vy: Math.sin(a) * 480,
          radius: d.isDestroyer ? 7 : 5,
          damage: d.damage,
          life: 1.0, maxLife: 1.0,
          type: 'drone', pierce: d.isDestroyer ? 3 : 1,
          color: d.isDestroyer ? '#e74c3c' : '#3498db'
        });
      }
      d.fireTimer = d.isDestroyer ? 0.25 : 0.45;
    }
  }

  for (const o of orbiters) {
    o.angle += dt * (o.permanent ? 3.8 : 3.2);
    o.x = player.x + Math.cos(o.angle) * o.radius;
    o.y = player.y + Math.sin(o.angle) * o.radius;
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (dist(o, e) < o.size + e.radius) {
        e.health -= o.damage * dt * 9;
        e.hitFlash = 0.08;
        if (e.health <= 0) killEnemy(e);
      }
    }
  }

  for (const o of magneticOrbiters) {
    o.angle += dt * o.speed;
    o.x = player.x + Math.cos(o.angle) * o.radius;
    o.y = player.y + Math.sin(o.angle) * o.radius;
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (dist(o, e) < o.size + e.radius) {
        e.health -= o.damage * dt * 7;
        e.hitFlash = 0.08;
        if (e.health <= 0) killEnemy(e);
      }
    }
  }

  for (let i = zones.length - 1; i >= 0; i--) {
    const z = zones[i];
    if (z.follow) { z.x = player.x; z.y = player.y; }
    z.life -= dt;
    for (let j = enemies.length - 1; j >= 0; j--) {
      const e = enemies[j];
      if (dist(z, e) < z.radius + e.radius) {
        e.health -= z.damage * dt * 6;
        e.hitFlash = 0.06;
        if (z.slows) e.slowTimer = 0.4;
        if (e.health <= 0) killEnemy(e);
      }
    }
    if (z.life <= 0) zones.splice(i, 1);
  }

  spawnTimer -= dt;
  const rate = Math.max(0.18, 1.05 - gameTime * 0.006) / currentStage.difficulty;
  if (spawnTimer <= 0) {
    spawnEnemy();
    if (gameTime > 30 && Math.random() < 0.4) spawnEnemy();
    if (gameTime > 70 && Math.random() < 0.4) spawnEnemy();
    if (gameTime > 110 && Math.random() < 0.35) spawnEnemy();
    spawnTimer = rate;
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    let spd = e.speed;
    if (e.slowTimer > 0) { e.slowTimer -= dt; spd *= 0.45; }
    const a = angleTo(e, player);
    e.x += Math.cos(a) * spd * dt;
    e.y += Math.sin(a) * spd * dt;
    if (e.hitFlash > 0) e.hitFlash -= dt;
    if (dist(e, player) < e.radius + player.radius && player.invincible <= 0) {
      player.health -= e.damage;
      player.invincible = 0.55;
      spawnHitParticles(player.x, player.y, '#e74c3c');
      if (player.health <= 0) { player.health = 0; endGame(); return; }
    }
  }

  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (Math.random() < 0.35) trails.push({ x: p.x, y: p.y, life: 0.18, maxLife: 0.18, color: p.color, size: p.radius * 0.55 });

    if (p.type === 'boomerang' && p.life < p.maxLife * 0.4 && !p.returned) {
      p.returned = true;
      const a = angleTo(p, player);
      const spd = Math.hypot(p.vx, p.vy);
      p.vx = Math.cos(a) * spd * 1.15;
      p.vy = Math.sin(a) * spd * 1.15;
    }

    if (p.life <= 0) {
      if (p.onDeath) p.onDeath(p.x, p.y);
      if (p.type === 'rpg' && p.blast) {
        for (let j = enemies.length - 1; j >= 0; j--) {
          const e = enemies[j];
          if (dist(p, e) < p.blast) {
            e.health -= p.damage * 0.7;
            e.hitFlash = 0.15;
            if (e.health <= 0) killEnemy(e);
          }
        }
        spawnHitParticles(p.x, p.y, '#e74c3c');
      }
      projectiles.splice(i, 1);
      continue;
    }

    for (let j = enemies.length - 1; j >= 0; j--) {
      const e = enemies[j];
      if (dist(p, e) < p.radius + e.radius) {
        e.health -= p.damage;
        e.hitFlash = 0.12;
        spawnHitParticles(e.x, e.y, e.color);
        p.pierce--;
        if (p.pierce <= 0) {
          if (p.onDeath) p.onDeath(p.x, p.y);
          if (p.type === 'rpg' && p.blast) {
            for (let k = enemies.length - 1; k >= 0; k--) {
              const ee = enemies[k];
              if (dist(p, ee) < p.blast) {
                ee.health -= p.damage * 0.6;
                if (ee.health <= 0) killEnemy(ee);
              }
            }
          }
          projectiles.splice(i, 1);
        }
        if (e.health <= 0) killEnemy(e);
        break;
      }
    }
  }

  for (let i = trails.length - 1; i >= 0; i--) {
    trails[i].life -= dt;
    if (trails[i].life <= 0) trails.splice(i, 1);
  }

  for (let i = xpOrbs.length - 1; i >= 0; i--) {
    const orb = xpOrbs[i];
    orb.life -= dt;
    const d = dist(orb, player);
    if (d < player.magnet) {
      const a = angleTo(orb, player);
      const pull = 450 * (1 - d / player.magnet);
      orb.x += Math.cos(a) * pull * dt;
      orb.y += Math.sin(a) * pull * dt;
    }
    if (d < player.radius + 12) {
      player.xp += orb.value;
      xpOrbs.splice(i, 1);
      while (player.xp >= player.xpToNext) {
        player.xp -= player.xpToNext;
        player.level++;
        player.xpToNext = Math.floor(player.xpToNext * 1.3 + 9);
        showLevelUp();
      }
      continue;
    }
    if (orb.life <= 0) xpOrbs.splice(i, 1);
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= 0.9; p.vy *= 0.9;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }

  camera.x += (player.x - camera.x - canvas.width / 2) * 7 * dt;
  camera.y += (player.y - camera.y - canvas.height / 2) * 7 * dt;
  updateHUD();
}

function updateHUD() {
  const remaining = Math.max(0, currentStage.duration - gameTime);
  document.getElementById('timer').textContent = formatTime(remaining);
  document.getElementById('stage-name').textContent = currentStage.name;
  document.getElementById('level').textContent = `Lv. ${player.level}`;
  document.getElementById('kills').textContent = kills;
  document.getElementById('hp-bar').style.width = Math.max(0, player.health / player.maxHealth) * 100 + '%';
  document.getElementById('hp-text').textContent = `${Math.ceil(player.health)}/${player.maxHealth}`;
  document.getElementById('xp-bar').style.width = Math.min(100, (player.xp / player.xpToNext) * 100) + '%';
}

function updateWeaponSlots() {
  const el = document.getElementById('weapon-slots');
  el.innerHTML = '';
  for (const id of Object.keys(ownedActives)) {
    const w = ownedActives[id];
    const def = ACTIVES[id];
    const slot = document.createElement('div');
    slot.className = 'weapon-slot';
    slot.innerHTML = `${w.evolved ? def.evoIcon : def.icon}<span class="lvl">${w.level}</span>`;
    if (w.evolved) slot.style.borderColor = '#f1c40f';
    el.appendChild(slot);
  }
  for (const id of Object.keys(ownedPassives)) {
    const def = PASSIVES[id];
    if (!def) continue;
    const slot = document.createElement('div');
    slot.className = 'weapon-slot';
    slot.style.opacity = '0.7';
    slot.innerHTML = def.icon;
    el.appendChild(slot);
  }
}

function render() {
  const grd = ctx.createRadialGradient(canvas.width/2, canvas.height/2, 0, canvas.width/2, canvas.height/2, Math.max(canvas.width, canvas.height));
  grd.addColorStop(0, '#1a1a2e');
  grd.addColorStop(1, '#0f0f1a');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(-camera.x, -camera.y);

  const gs = 90;
  const sx = Math.floor(camera.x / gs) * gs;
  const sy = Math.floor(camera.y / gs) * gs;
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  for (let x = sx; x < camera.x + canvas.width + gs; x += gs) {
    ctx.beginPath(); ctx.moveTo(x, camera.y); ctx.lineTo(x, camera.y + canvas.height); ctx.stroke();
  }
  for (let y = sy; y < camera.y + canvas.height + gs; y += gs) {
    ctx.beginPath(); ctx.moveTo(camera.x, y); ctx.lineTo(camera.x + canvas.width, y); ctx.stroke();
  }

  for (const z of zones) {
    ctx.beginPath();
    ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
    ctx.fillStyle = z.color + (z.isShockwave || z.isCaltrop ? '33' : '28');
    ctx.fill();
    ctx.strokeStyle = z.color + 'aa';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    if (z.isCaltrop) {
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 / 6) * i;
        ctx.beginPath();
        ctx.moveTo(z.x + Math.cos(a) * z.radius * 0.6, z.y + Math.sin(a) * z.radius * 0.6);
        ctx.lineTo(z.x + Math.cos(a) * z.radius * 1.15, z.y + Math.sin(a) * z.radius * 1.15);
        ctx.strokeStyle = '#2ecc71';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }

  for (const t of trails) {
    ctx.globalAlpha = t.life / t.maxLife * 0.55;
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.size, 0, Math.PI * 2);
    ctx.fillStyle = t.color;
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const orb of xpOrbs) {
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#2ecc71';
    ctx.shadowColor = '#2ecc71';
    ctx.shadowBlur = 14;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  for (const e of enemies) {
    ctx.save();
    ctx.translate(e.x, e.y);
    if (e.type === 'tank') {
      ctx.fillStyle = e.hitFlash > 0 ? '#fff' : e.color;
      ctx.fillRect(-e.radius, -e.radius, e.radius * 2, e.radius * 2);
    } else if (e.type === 'fast') {
      ctx.fillStyle = e.hitFlash > 0 ? '#fff' : e.color;
      ctx.beginPath();
      ctx.moveTo(0, -e.radius); ctx.lineTo(e.radius, 0); ctx.lineTo(0, e.radius); ctx.lineTo(-e.radius, 0);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.fillStyle = e.hitFlash > 0 ? '#fff' : e.color;
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.arc(-4, -3, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(4, -3, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    if (e.maxHealth > 55) {
      const bw = e.radius * 2.2;
      ctx.fillStyle = '#222';
      ctx.fillRect(e.x - bw/2, e.y - e.radius - 12, bw, 5);
      ctx.fillStyle = '#e74c3c';
      ctx.fillRect(e.x - bw/2, e.y - e.radius - 12, bw * (e.health / e.maxHealth), 5);
    }
  }

  for (const p of projectiles) {
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.type === 'brick') {
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.radius, -p.radius, p.radius * 2, p.radius * 2);
    } else if (p.type === 'drill') {
      ctx.rotate(Math.atan2(p.vy, p.vx));
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(p.radius * 1.4, 0);
      ctx.lineTo(-p.radius, -p.radius * 0.7);
      ctx.lineTo(-p.radius, p.radius * 0.7);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color || '#fff';
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }

  // Drones
  for (const d of drones) {
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
    ctx.fillStyle = d.isDestroyer ? '#e74c3c' : '#3498db';
    ctx.shadowColor = d.isDestroyer ? '#e74c3c' : '#3498db';
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowBlur = 0;
    // small indicator
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(d.x, d.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const o of orbiters) {
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.size, 0, Math.PI * 2);
    ctx.fillStyle = o.permanent ? '#e74c3c' : '#9b59b6';
    ctx.shadowColor = o.permanent ? '#e74c3c' : '#9b59b6';
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  for (const o of magneticOrbiters) {
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.size, 0, Math.PI * 2);
    ctx.fillStyle = '#e74c3c';
    ctx.shadowColor = '#e74c3c';
    ctx.shadowBlur = 14;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Player
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);
  ctx.beginPath();
  ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
  ctx.fillStyle = player.invincible > 0 ? 'rgba(255,255,255,0.75)' : '#3498db';
  ctx.shadowColor = '#3498db';
  ctx.shadowBlur = 10;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#1a5276';
  ctx.beginPath();
  ctx.ellipse(4, 0, 8, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(player.radius - 2, 0);
  ctx.lineTo(player.radius + 11, -7);
  ctx.lineTo(player.radius + 11, 7);
  ctx.closePath();
  ctx.fillStyle = '#2980b9';
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function startStage(stage) {
  currentStage = stage;
  player.x = 0; player.y = 0;
  player.health = 100; player.maxHealth = 100;
  player.level = 1; player.xp = 0; player.xpToNext = 18;
  player.speed = 270; player.invincible = 0; player.magnet = 140;
  ownedActives = { knife: { level: 1, evolved: false, timer: 0 } };
  ownedPassives = {};
  drones = [];
  orbiters = []; magneticOrbiters = []; zones = []; trails = [];
  enemies = []; projectiles = []; xpOrbs = []; particles = [];
  kills = 0; gameTime = 0; spawnTimer = 1.1;
  camera.x = -canvas.width / 2; camera.y = -canvas.height / 2;
  hideAllMenus();
  document.getElementById('hud').classList.remove('hidden');
  updateWeaponSlots();
  gameState = 'playing';
}

function endGame() {
  gameState = 'gameover';
  document.getElementById('final-time').textContent = `Survived: ${formatTime(gameTime)}`;
  document.getElementById('final-kills').textContent = `Kills: ${kills}`;
  document.getElementById('final-level').textContent = `Level: ${player.level}`;
  document.getElementById('gameover-screen').classList.remove('hidden');
  document.getElementById('hud').classList.add('hidden');
}

function victory() {
  gameState = 'victory';
  document.getElementById('vic-time').textContent = `Time: ${formatTime(gameTime)}`;
  document.getElementById('vic-kills').textContent = `Kills: ${kills}`;
  document.getElementById('vic-level').textContent = `Level: ${player.level}`;
  document.getElementById('victory-screen').classList.remove('hidden');
  document.getElementById('hud').classList.add('hidden');
}

function togglePause() {
  if (gameState === 'playing') {
    gameState = 'paused';
    document.getElementById('pause-menu').classList.remove('hidden');
  } else if (gameState === 'paused') {
    gameState = 'playing';
    document.getElementById('pause-menu').classList.add('hidden');
  }
}

function hideAllMenus() {
  ['main-menu','stage-select','how-to-play','pause-menu','levelup-screen','victory-screen','gameover-screen']
    .forEach(id => document.getElementById(id).classList.add('hidden'));
}

function showMainMenu() {
  hideAllMenus();
  document.getElementById('hud').classList.add('hidden');
  document.getElementById('main-menu').classList.remove('hidden');
  gameState = 'menu';
}

function buildStageList() {
  const list = document.getElementById('stage-list');
  list.innerHTML = '';
  STAGES.forEach(stage => {
    const card = document.createElement('div');
    card.className = 'stage-card';
    const mins = Math.floor(stage.duration / 60);
    const typeLabel = stage.type === 'square' ? 'Square' : (stage.type === 'vertical' ? 'Vertical' : 'Open');
    card.innerHTML = `<div class="name">${stage.id}. ${stage.name}</div>
      <div class="info"><span class="time">${mins} min</span> • ${typeLabel} • ${stage.desc}</div>`;
    card.onclick = () => startStage(stage);
    list.appendChild(card);
  });
}

document.getElementById('btn-play').onclick = () => startStage(STAGES[0]);
document.getElementById('btn-stages').onclick = () => { hideAllMenus(); buildStageList(); document.getElementById('stage-select').classList.remove('hidden'); };
document.getElementById('btn-how').onclick = () => { hideAllMenus(); document.getElementById('how-to-play').classList.remove('hidden'); };
document.getElementById('btn-back-stages').onclick = showMainMenu;
document.getElementById('btn-back-how').onclick = showMainMenu;
document.getElementById('btn-resume').onclick = () => { gameState = 'playing'; document.getElementById('pause-menu').classList.add('hidden'); };
document.getElementById('btn-restart').onclick = () => startStage(currentStage);
document.getElementById('btn-quit').onclick = showMainMenu;
document.getElementById('btn-retry').onclick = () => startStage(currentStage);
document.getElementById('btn-go-menu').onclick = showMainMenu;
document.getElementById('btn-vic-menu').onclick = showMainMenu;
document.getElementById('btn-next').onclick = () => {
  const idx = STAGES.findIndex(s => s.id === currentStage.id);
  if (idx < STAGES.length - 1) startStage(STAGES[idx + 1]);
  else showMainMenu();
};

function loop(ts) {
  const dt = Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;
  update(dt);
  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
