// ======================
// Survive.io v0.2
// Closer to the original
// ======================

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// ==============
// Input
// ==============
const keys = {};
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Escape') togglePause();
});
window.addEventListener('keyup', e => keys[e.code] = false);

// ==============
// Stages
// ==============
const STAGES = [
  { id: 1, name: 'City Outskirts', duration: 8 * 60, difficulty: 1.0, desc: 'Easy start' },
  { id: 2, name: 'Abandoned Streets', duration: 8 * 60, difficulty: 1.3, desc: 'More enemies' },
  { id: 3, name: 'Zombie District', duration: 15 * 60, difficulty: 1.6, desc: 'Longer fight' },
  { id: 4, name: 'Dark Alleyways', duration: 8 * 60, difficulty: 1.9, desc: 'Faster foes' },
  { id: 5, name: 'Infected Park', duration: 15 * 60, difficulty: 2.2, desc: 'Tanks appear' },
  { id: 6, name: 'Central Plaza', duration: 15 * 60, difficulty: 2.6, desc: 'Hardcore' },
  { id: 7, name: 'The Horde', duration: 15 * 60, difficulty: 3.0, desc: 'Survive the swarm' },
];

let currentStage = STAGES[0];

// ==============
// Game State
// ==============
let gameState = 'menu'; // menu | playing | paused | levelup | gameover | victory
let lastTime = 0;
let gameTime = 0;
let kills = 0;

// ==============
// Player
// ==============
const player = {
  x: 0, y: 0,
  radius: 18,
  speed: 270,
  health: 100,
  maxHealth: 100,
  level: 1,
  xp: 0,
  xpToNext: 18,
  angle: 0,
  invincible: 0,
  magnet: 140,
};

// ==============
// Weapons System
// ==============
// Each weapon can be leveled and some can evolve
const WEAPON_DEFS = {
  knife: {
    name: 'Knife',
    icon: '🔪',
    maxLevel: 5,
    evoName: 'Spirit Knives',
    evoIcon: '✨',
    base: { damage: 14, cooldown: 0.5, count: 1, range: 1, rangeSpeed: 420 }
  },
  pistol: {
    name: 'Pistol',
    icon: '🔫',
    maxLevel: 5,
    evoName: 'Dual SMGs',
    evoIcon: '🔫🔫',
    base: { damage: 16, cooldown: 0.65, count: 1, pierce: 1, projectileSpeed: 580 }
  },
  boomerang: {
    name: 'Boomerang',
    icon: '🪃',
    maxLevel: 5,
    evoName: 'Magic Boomerang',
    evoIcon: '🌀',
    base: { damage: 22, cooldown: 1.1, count: 1, pierce: 4, projectileSpeed: 340 }
  },
  lightning: {
    name: 'Lightning',
    icon: '⚡',
    maxLevel: 5,
    evoName: 'Thunder Storm',
    evoIcon: '🌩️',
    base: { damage: 35, cooldown: 1.4, count: 1, range: 0 }
  },
  orbit: {
    name: 'Guardian',
    icon: '🛡️',
    maxLevel: 5,
    evoName: 'Orbit Ring',
    evoIcon: '🔄',
    base: { damage: 12, cooldown: 0.3, count: 2, range: 0 }
  },
  fireball: {
    name: 'Fireball',
    icon: '🔥',
    maxLevel: 5,
    evoName: 'Meteor',
    evoIcon: '💥',
    base: { damage: 28, cooldown: 1.3, count: 1, pierce: 2, projectileSpeed: 300 }
  }
};

// Active weapons the player owns
let ownedWeapons = {};

// ==============
// Entities
// ==============
let enemies = [];
let projectiles = [];
let xpOrbs = [];
let particles = [];
let orbiters = []; // for guardian weapon

// ==============
// Camera
// ==============
const camera = { x: 0, y: 0 };

// ==============
// Utility
// ==============
function dist(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}
function angleTo(a, b) {
  return Math.atan2(b.y - a.y, b.x - a.x);
}
function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}
function rand(min, max) {
  return min + Math.random() * (max - min);
}

// ==============
// Weapon Helpers
// ==============
function getWeaponStats(id) {
  const def = WEAPON_DEFS[id];
  const w = ownedWeapons[id];
  if (!w) return null;

  const s = { ...def.base };
  const lvl = w.level;

  // Level scaling
  s.damage *= 1 + (lvl - 1) * 0.28;
  s.cooldown *= Math.pow(0.88, lvl - 1);
  if (lvl >= 3) s.count += 1;
  if (lvl >= 5) s.count += 1;
  if (w.evolved) {
    s.damage *= 1.6;
    s.cooldown *= 0.75;
    s.count += 1;
    s.pierce = (s.pierce || 1) + 2;
  }
  return s;
}

function addWeapon(id) {
  if (ownedWeapons[id]) {
    ownedWeapons[id].level = Math.min(ownedWeapons[id].level + 1, WEAPON_DEFS[id].maxLevel);
  } else {
    ownedWeapons[id] = { level: 1, evolved: false, timer: 0 };
  }
  updateWeaponSlots();
}

function evolveWeapon(id) {
  if (ownedWeapons[id] && ownedWeapons[id].level >= 5 && !ownedWeapons[id].evolved) {
    ownedWeapons[id].evolved = true;
    updateWeaponSlots();
  }
}

// ==============
// Upgrades
// ==============
function getAvailableUpgrades() {
  const list = [];

  // New weapons
  for (const id of Object.keys(WEAPON_DEFS)) {
    if (!ownedWeapons[id]) {
      list.push({
        id: 'new_' + id,
        title: WEAPON_DEFS[id].name,
        desc: 'Unlock new weapon',
        icon: WEAPON_DEFS[id].icon,
        type: 'weapon',
        apply: () => addWeapon(id)
      });
    }
  }

  // Level existing weapons
  for (const id of Object.keys(ownedWeapons)) {
    const w = ownedWeapons[id];
    const def = WEAPON_DEFS[id];
    if (w.level < def.maxLevel) {
      list.push({
        id: 'lvl_' + id,
        title: def.name + ' Lv.' + (w.level + 1),
        desc: 'Increase power & speed',
        icon: def.icon,
        type: 'level',
        apply: () => addWeapon(id)
      });
    }
    // Evolution (needs level 5)
    if (w.level >= 5 && !w.evolved) {
      list.push({
        id: 'evo_' + id,
        title: def.evoName,
        desc: 'EVOLVE ' + def.name + '!',
        icon: def.evoIcon,
        type: 'evo',
        apply: () => evolveWeapon(id)
      });
    }
  }

  // Passive upgrades
  list.push(
    { id: 'maxhp', title: 'Max HP +25', desc: 'Increase max health & heal', icon: '❤️', type: 'passive',
      apply: () => { player.maxHealth += 25; player.health = Math.min(player.health + 25, player.maxHealth); } },
    { id: 'heal', title: 'Heal 40%', desc: 'Restore a big chunk of HP', icon: '🇨', type: 'passive',
      apply: () => { player.health = Math.min(player.health + player.maxHealth * 0.4, player.maxHealth); } },
    { id: 'speed', title: 'Move Speed +12%', desc: 'Run faster', icon: '💨', type: 'passive',
      apply: () => { player.speed *= 1.12; } },
    { id: 'magnet', title: 'XP Magnet', desc: 'Pull XP from farther', icon: '🧲', type: 'passive',
      apply: () => { player.magnet *= 1.35; } }
  );

  return list;
}

function showLevelUp() {
  gameState = 'levelup';
  const container = document.getElementById('upgrade-options');
  container.innerHTML = '';

  const available = getAvailableUpgrades();
  // Prefer showing evolutions and new weapons
  available.sort((a, b) => {
    if (a.type === 'evo') return -1;
    if (b.type === 'evo') return 1;
    if (a.type === 'weapon') return -1;
    if (b.type === 'weapon') return 1;
    return Math.random() - 0.5;
  });

  const choices = available.slice(0, 3);

  choices.forEach(upg => {
    const btn = document.createElement('button');
    btn.className = 'upgrade-btn' + (upg.type === 'evo' ? ' evo' : '');
    btn.innerHTML = `
      <div class="title">${upg.icon} ${upg.title}${upg.type === 'evo' ? '<span class="tag">EVO</span>' : ''}</div>
      <div class="desc">${upg.desc}</div>
    `;
    btn.onclick = () => {
      upg.apply();
      document.getElementById('levelup-screen').classList.add('hidden');
      gameState = 'playing';
    };
    container.appendChild(btn);
  });

  document.getElementById('levelup-screen').classList.remove('hidden');
}

// ==============
// Spawning
// ==============
let spawnTimer = 0;

function spawnEnemy() {
  const angle = Math.random() * Math.PI * 2;
  const d = 750 + Math.random() * 350;
  const x = player.x + Math.cos(angle) * d;
  const y = player.y + Math.sin(angle) * d;

  const t = gameTime;
  const diff = currentStage.difficulty;

  let type = 'normal';
  let hp = (28 + t * 1.6) * diff;
  let speed = (85 + t * 0.55) * Math.min(1.4, 0.9 + diff * 0.15);
  let damage = (7 + t * 0.22) * diff;
  let radius = 14;
  let color = '#2ecc71';
  let xp = 2;

  const r = Math.random();
  if (t > 25 && r < 0.2) {
    type = 'fast';
    hp *= 0.55;
    speed *= 1.75;
    radius = 11;
    color = '#e67e22';
    xp = 3;
  } else if (t > 50 && r < 0.32) {
    type = 'tank';
    hp *= 3.5;
    speed *= 0.5;
    damage *= 1.5;
    radius = 24;
    color = '#8e44ad';
    xp = 9;
  } else if (t > 90 && r < 0.4) {
    type = 'spitter';
    hp *= 1.3;
    speed *= 0.75;
    radius = 16;
    color = '#1abc9c';
    xp = 5;
  }

  enemies.push({
    x, y, radius, health: hp, maxHealth: hp, speed, damage, type, color, xp, hitFlash: 0
  });
}

// ==============
// Combat
// ==============
function findNearestEnemy(x, y, maxRange = 9999) {
  let nearest = null;
  let minD = maxRange;
  for (const e of enemies) {
    const d = dist({ x, y }, e);
    if (d < minD) {
      minD = d;
      nearest = e;
    }
  }
  return nearest;
}

function fireWeapon(id) {
  const stats = getWeaponStats(id);
  if (!stats) return;
  const w = ownedWeapons[id];

  if (id === 'knife') {
    const nearest = findNearestEnemy(player.x, player.y, 120);
    if (!nearest) return;
    const baseAngle = angleTo(player, nearest);
    for (let i = 0; i < stats.count; i++) {
      const spread = (i - (stats.count - 1) / 2) * 0.32;
      projectiles.push({
        x: player.x, y: player.y,
        vx: Math.cos(baseAngle + spread) * stats.projectileSpeed,
        vy: Math.sin(baseAngle + spread) * stats.projectileSpeed,
        radius: 9, damage: stats.damage, life: 0.2, maxLife: 0.2,
        type: 'knife', pierce: stats.pierce || 2, color: w.evolved ? '#f1c40f' : '#f39c12'
      });
    }
  }

  if (id === 'pistol') {
    const nearest = findNearestEnemy(player.x, player.y, 950);
    if (!nearest) return;
    const baseAngle = angleTo(player, nearest);
    for (let i = 0; i < stats.count; i++) {
      const spread = (i - (stats.count - 1) / 2) * 0.12;
      projectiles.push({
        x: player.x, y: player.y,
        vx: Math.cos(baseAngle + spread) * stats.projectileSpeed,
        vy: Math.sin(baseAngle + spread) * stats.projectileSpeed,
        radius: 5, damage: stats.damage, life: 1.3, maxLife: 1.3,
        type: 'bullet', pierce: stats.pierce || 1, color: w.evolved ? '#9b59b6' : '#3498db'
      });
    }
  }

  if (id === 'boomerang') {
    const nearest = findNearestEnemy(player.x, player.y, 700);
    if (!nearest) return;
    const angle = angleTo(player, nearest);
    for (let i = 0; i < stats.count; i++) {
      projectiles.push({
        x: player.x, y: player.y,
        vx: Math.cos(angle + i * 0.4) * stats.projectileSpeed,
        vy: Math.sin(angle + i * 0.4) * stats.projectileSpeed,
        radius: 11, damage: stats.damage, life: 2.2, maxLife: 2.2,
        type: 'boomerang', pierce: stats.pierce || 4, color: w.evolved ? '#e74c3c' : '#e67e22',
        returned: false, home: true
      });
    }
  }

  if (id === 'lightning') {
    // Strike nearest enemies
    const targets = [];
    const sorted = [...enemies].sort((a, b) => dist(a, player) - dist(b, player));
    for (let i = 0; i < stats.count + (w.evolved ? 2 : 0); i++) {
      if (sorted[i] && dist(sorted[i], player) < 420) targets.push(sorted[i]);
    }
    targets.forEach(t => {
      t.health -= stats.damage;
      t.hitFlash = 0.15;
      spawnHitParticles(t.x, t.y, '#f1c40f');
      // visual bolt
      particles.push({
        x: t.x, y: t.y, vx: 0, vy: 0, life: 0.2, maxLife: 0.2,
        color: '#f1c40f', size: 18, isBolt: true
      });
      if (t.health <= 0) killEnemy(t);
    });
  }

  if (id === 'fireball') {
    const nearest = findNearestEnemy(player.x, player.y, 800);
    if (!nearest) return;
    const angle = angleTo(player, nearest);
    for (let i = 0; i < stats.count; i++) {
      projectiles.push({
        x: player.x, y: player.y,
        vx: Math.cos(angle + i * 0.25) * stats.projectileSpeed,
        vy: Math.sin(angle + i * 0.25) * stats.projectileSpeed,
        radius: 13, damage: stats.damage, life: 1.6, maxLife: 1.6,
        type: 'fireball', pierce: stats.pierce || 2, color: w.evolved ? '#e74c3c' : '#e67e22'
      });
    }
  }

  if (id === 'orbit') {
    // Rebuild orbiters
    orbiters = [];
    const count = stats.count + (w.evolved ? 2 : 0);
    for (let i = 0; i < count; i++) {
      orbiters.push({
        angle: (Math.PI * 2 / count) * i,
        radius: 70 + (w.evolved ? 20 : 0),
        damage: stats.damage,
        size: 10 + (w.evolved ? 4 : 0)
      });
    }
  }
}

function killEnemy(e) {
  const idx = enemies.indexOf(e);
  if (idx === -1) return;
  xpOrbs.push({
    x: e.x, y: e.y,
    value: e.xp || 2,
    radius: 7,
    life: 14
  });
  enemies.splice(idx, 1);
  kills++;
  spawnHitParticles(e.x, e.y, e.color);
}

// ==============
// Particles
// ==============
function spawnHitParticles(x, y, color) {
  for (let i = 0; i < 7; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 50 + Math.random() * 90;
    particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.25 + Math.random() * 0.3,
      maxLife: 0.55,
      color,
      size: 2 + Math.random() * 3
    });
  }
}

// ==============
// Update
// ==============
function update(dt) {
  if (gameState !== 'playing') return;

  gameTime += dt;

  // Win condition
  if (gameTime >= currentStage.duration) {
    victory();
    return;
  }

  // Movement
  let mx = 0, my = 0;
  if (keys['KeyW'] || keys['ArrowUp']) my -= 1;
  if (keys['KeyS'] || keys['ArrowDown']) my += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) mx += 1;

  if (mx || my) {
    const len = Math.sqrt(mx * mx + my * my);
    mx /= len; my /= len;
    player.x += mx * player.speed * dt;
    player.y += my * player.speed * dt;
    player.angle = Math.atan2(my, mx);
  }

  if (player.invincible > 0) player.invincible -= dt;

  // Weapons fire
  for (const id of Object.keys(ownedWeapons)) {
    const w = ownedWeapons[id];
    w.timer -= dt;
    if (w.timer <= 0) {
      fireWeapon(id);
      const stats = getWeaponStats(id);
      w.timer = stats ? stats.cooldown : 1;
    }
  }

  // Orbiters follow player
  for (const o of orbiters) {
    o.angle += dt * 3.2;
    o.x = player.x + Math.cos(o.angle) * o.radius;
    o.y = player.y + Math.sin(o.angle) * o.radius;

    // Damage enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (dist(o, e) < o.size + e.radius) {
        e.health -= o.damage * dt * 8;
        e.hitFlash = 0.08;
        if (e.health <= 0) killEnemy(e);
      }
    }
  }

  // Spawning
  spawnTimer -= dt;
  const baseRate = Math.max(0.22, 1.15 - gameTime * 0.007) / currentStage.difficulty;
  if (spawnTimer <= 0) {
    spawnEnemy();
    if (gameTime > 40 && Math.random() < 0.45) spawnEnemy();
    if (gameTime > 80 && Math.random() < 0.4) spawnEnemy();
    if (gameTime > 120 && Math.random() < 0.35) spawnEnemy();
    spawnTimer = baseRate;
  }

  // Enemies
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    const a = angleTo(e, player);
    e.x += Math.cos(a) * e.speed * dt;
    e.y += Math.sin(a) * e.speed * dt;
    if (e.hitFlash > 0) e.hitFlash -= dt;

    if (dist(e, player) < e.radius + player.radius) {
      if (player.invincible <= 0) {
        player.health -= e.damage;
        player.invincible = 0.6;
        spawnHitParticles(player.x, player.y, '#e74c3c');
        if (player.health <= 0) {
          player.health = 0;
          endGame();
          return;
        }
      }
    }
  }

  // Projectiles
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;

    // Boomerang return
    if (p.type === 'boomerang' && p.life < p.maxLife * 0.45 && !p.returned) {
      p.returned = true;
      const a = angleTo(p, player);
      const spd = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      p.vx = Math.cos(a) * spd * 1.1;
      p.vy = Math.sin(a) * spd * 1.1;
    }

    if (p.life <= 0) {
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
        if (p.pierce <= 0) projectiles.splice(i, 1);
        if (e.health <= 0) killEnemy(e);
        break;
      }
    }
  }

  // XP Orbs
  for (let i = xpOrbs.length - 1; i >= 0; i--) {
    const orb = xpOrbs[i];
    orb.life -= dt;
    const d = dist(orb, player);
    if (d < player.magnet) {
      const a = angleTo(orb, player);
      const pull = 420 * (1 - d / player.magnet);
      orb.x += Math.cos(a) * pull * dt;
      orb.y += Math.sin(a) * pull * dt;
    }
    if (d < player.radius + 10) {
      player.xp += orb.value;
      xpOrbs.splice(i, 1);
      while (player.xp >= player.xpToNext) {
        player.xp -= player.xpToNext;
        player.level++;
        player.xpToNext = Math.floor(player.xpToNext * 1.32 + 10);
        showLevelUp();
      }
      continue;
    }
    if (orb.life <= 0) xpOrbs.splice(i, 1);
  }

  // Particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.91;
    p.vy *= 0.91;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }

  // Camera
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

  const hpPct = Math.max(0, player.health / player.maxHealth) * 100;
  document.getElementById('hp-bar').style.width = hpPct + '%';
  document.getElementById('hp-text').textContent = `${Math.ceil(player.health)}/${player.maxHealth}`;

  const xpPct = Math.min(100, (player.xp / player.xpToNext) * 100);
  document.getElementById('xp-bar').style.width = xpPct + '%';
}

function updateWeaponSlots() {
  const el = document.getElementById('weapon-slots');
  el.innerHTML = '';
  for (const id of Object.keys(ownedWeapons)) {
    const w = ownedWeapons[id];
    const def = WEAPON_DEFS[id];
    const slot = document.createElement('div');
    slot.className = 'weapon-slot';
    slot.innerHTML = `${w.evolved ? def.evoIcon : def.icon}<span class="lvl">${w.level}</span>`;
    el.appendChild(slot);
  }
}

// ==============
// Render
// ==============
function render() {
  ctx.fillStyle = '#12121f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(-camera.x, -camera.y);

  // Grid
  const gridSize = 80;
  const startX = Math.floor(camera.x / gridSize) * gridSize;
  const startY = Math.floor(camera.y / gridSize) * gridSize;
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  for (let x = startX; x < camera.x + canvas.width + gridSize; x += gridSize) {
    ctx.beginPath(); ctx.moveTo(x, camera.y); ctx.lineTo(x, camera.y + canvas.height); ctx.stroke();
  }
  for (let y = startY; y < camera.y + canvas.height + gridSize; y += gridSize) {
    ctx.beginPath(); ctx.moveTo(camera.x, y); ctx.lineTo(camera.x + canvas.width, y); ctx.stroke();
  }

  // XP
  for (const orb of xpOrbs) {
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#2ecc71';
    ctx.shadowColor = '#2ecc71';
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Enemies
  for (const e of enemies) {
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
    ctx.fillStyle = e.hitFlash > 0 ? '#fff' : e.color;
    ctx.fill();
    if (e.maxHealth > 60) {
      const barW = e.radius * 2.1;
      const pct = e.health / e.maxHealth;
      ctx.fillStyle = '#222';
      ctx.fillRect(e.x - barW / 2, e.y - e.radius - 11, barW, 4);
      ctx.fillStyle = '#e74c3c';
      ctx.fillRect(e.x - barW / 2, e.y - e.radius - 11, barW * pct, 4);
    }
  }

  // Projectiles
  for (const p of projectiles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = p.color || '#fff';
    ctx.fill();
  }

  // Orbiters
  for (const o of orbiters) {
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.size, 0, Math.PI * 2);
    ctx.fillStyle = '#9b59b6';
    ctx.shadowColor = '#9b59b6';
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Particles
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    if (p.isBolt) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (p.life / p.maxLife), 0, Math.PI * 2);
      ctx.fillStyle = '#f1c40f';
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // Player
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);
  ctx.beginPath();
  ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
  ctx.fillStyle = player.invincible > 0 ? 'rgba(255,255,255,0.75)' : '#3498db';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(player.radius - 3, 0);
  ctx.lineTo(player.radius + 11, -7);
  ctx.lineTo(player.radius + 11, 7);
  ctx.closePath();
  ctx.fillStyle = '#2980b9';
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius + 2, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();
}

// ==============
// Game Flow
// ==============
function startStage(stage) {
  currentStage = stage;
  player.x = 0;
  player.y = 0;
  player.health = 100;
  player.maxHealth = 100;
  player.level = 1;
  player.xp = 0;
  player.xpToNext = 18;
  player.speed = 270;
  player.invincible = 0;
  player.magnet = 140;

  ownedWeapons = {
    knife: { level: 1, evolved: false, timer: 0 }
  };
  orbiters = [];
  enemies = [];
  projectiles = [];
  xpOrbs = [];
  particles = [];
  kills = 0;
  gameTime = 0;
  spawnTimer = 1.2;

  camera.x = -canvas.width / 2;
  camera.y = -canvas.height / 2;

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
  ['main-menu', 'stage-select', 'how-to-play', 'pause-menu',
   'levelup-screen', 'victory-screen', 'gameover-screen'].forEach(id => {
    document.getElementById(id).classList.add('hidden');
  });
}

function showMainMenu() {
  hideAllMenus();
  document.getElementById('hud').classList.add('hidden');
  document.getElementById('main-menu').classList.remove('hidden');
  gameState = 'menu';
}

// Build stage list
function buildStageList() {
  const list = document.getElementById('stage-list');
  list.innerHTML = '';
  STAGES.forEach(stage => {
    const card = document.createElement('div');
    card.className = 'stage-card';
    const mins = Math.floor(stage.duration / 60);
    card.innerHTML = `
      <div class="name">${stage.id}. ${stage.name}</div>
      <div class="info"><span class="time">${mins} min</span> • ${stage.desc}</div>
    `;
    card.onclick = () => startStage(stage);
    list.appendChild(card);
  });
}

// Buttons
document.getElementById('btn-play').onclick = () => startStage(STAGES[0]);
document.getElementById('btn-stages').onclick = () => {
  hideAllMenus();
  buildStageList();
  document.getElementById('stage-select').classList.remove('hidden');
};
document.getElementById('btn-how').onclick = () => {
  hideAllMenus();
  document.getElementById('how-to-play').classList.remove('hidden');
};
document.getElementById('btn-back-stages').onclick = showMainMenu;
document.getElementById('btn-back-how').onclick = showMainMenu;
document.getElementById('btn-resume').onclick = () => {
  gameState = 'playing';
  document.getElementById('pause-menu').classList.add('hidden');
};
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

// ==============
// Main Loop
// ==============
function loop(timestamp) {
  const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
  lastTime = timestamp;
  update(dt);
  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
