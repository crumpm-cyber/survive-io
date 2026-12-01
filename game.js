// ======================
// Survive.io - Core Game
// ======================

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Resize canvas
function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// ==============
// Game State
// ==============
let gameState = 'start'; // start | playing | levelup | gameover
let lastTime = 0;
let gameTime = 0;
let kills = 0;

// Input
const keys = {};
window.addEventListener('keydown', e => keys[e.code] = true);
window.addEventListener('keyup', e => keys[e.code] = false);

// ==============
// Player
// ==============
const player = {
  x: 0,
  y: 0,
  radius: 18,
  speed: 280,
  health: 100,
  maxHealth: 100,
  level: 1,
  xp: 0,
  xpToNext: 20,
  angle: 0,
  invincible: 0,
};

// ==============
// Weapons
// ==============
const weapons = {
  knife: {
    name: 'Knife',
    level: 1,
    damage: 12,
    cooldown: 0.45,
    timer: 0,
    range: 90,
    count: 1,
  },
  gun: {
    name: 'Pistol',
    level: 0, // starts locked
    damage: 18,
    cooldown: 0.7,
    timer: 0,
    projectileSpeed: 520,
    pierce: 1,
  }
};

// ==============
// Entities
// ==============
let enemies = [];
let projectiles = [];
let xpOrbs = [];
let particles = [];

// ==============
// Camera
// ==============
const camera = {
  x: 0,
  y: 0,
};

// ==============
// Upgrade Pool
// ==============
const upgrades = [
  {
    id: 'knife_dmg',
    title: 'Sharper Knives',
    desc: '+30% Knife damage',
    apply: () => { weapons.knife.damage *= 1.3; }
  },
  {
    id: 'knife_speed',
    title: 'Faster Knives',
    desc: '-20% Knife cooldown',
    apply: () => { weapons.knife.cooldown *= 0.8; }
  },
  {
    id: 'knife_count',
    title: 'More Knives',
    desc: '+1 Knife',
    apply: () => { weapons.knife.count += 1; }
  },
  {
    id: 'unlock_gun',
    title: 'Unlock Pistol',
    desc: 'Get a ranged weapon',
    apply: () => { weapons.gun.level = 1; },
    condition: () => weapons.gun.level === 0
  },
  {
    id: 'gun_dmg',
    title: 'Better Bullets',
    desc: '+35% Pistol damage',
    apply: () => { weapons.gun.damage *= 1.35; },
    condition: () => weapons.gun.level > 0
  },
  {
    id: 'gun_speed',
    title: 'Rapid Fire',
    desc: '-25% Pistol cooldown',
    apply: () => { weapons.gun.cooldown *= 0.75; },
    condition: () => weapons.gun.level > 0
  },
  {
    id: 'max_hp',
    title: 'Tough Skin',
    desc: '+25 Max HP & heal',
    apply: () => {
      player.maxHealth += 25;
      player.health = Math.min(player.health + 25, player.maxHealth);
    }
  },
  {
    id: 'heal',
    title: 'First Aid',
    desc: 'Restore 40% HP',
    apply: () => {
      player.health = Math.min(player.health + player.maxHealth * 0.4, player.maxHealth);
    }
  },
  {
    id: 'move_speed',
    title: 'Lightweight',
    desc: '+15% Move Speed',
    apply: () => { player.speed *= 1.15; }
  },
];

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

// ==============
// Spawning
// ==============
let spawnTimer = 0;
let spawnRate = 1.2; // seconds between spawns

function spawnEnemy() {
  const angle = Math.random() * Math.PI * 2;
  const distFromPlayer = 700 + Math.random() * 300;
  const x = player.x + Math.cos(angle) * distFromPlayer;
  const y = player.y + Math.sin(angle) * distFromPlayer;

  // Scale difficulty with time
  const t = gameTime;
  let type = 'normal';
  let hp = 30 + t * 1.8;
  let speed = 90 + t * 0.6;
  let damage = 8 + t * 0.25;
  let radius = 14;
  let color = '#2ecc71';

  if (t > 30 && Math.random() < 0.18) {
    type = 'fast';
    hp *= 0.6;
    speed *= 1.7;
    radius = 11;
    color = '#e67e22';
  }
  if (t > 60 && Math.random() < 0.12) {
    type = 'tank';
    hp *= 3.2;
    speed *= 0.55;
    damage *= 1.4;
    radius = 22;
    color = '#8e44ad';
  }

  enemies.push({
    x, y,
    radius,
    health: hp,
    maxHealth: hp,
    speed,
    damage,
    type,
    color,
    hitFlash: 0,
  });
}

// ==============
// Combat
// ==============
function fireKnife() {
  const nearest = findNearestEnemy(player.x, player.y, weapons.knife.range + 40);
  if (!nearest) return;

  // Create a short-lived slash effect toward the enemy
  const angle = angleTo(player, nearest);
  for (let i = 0; i < weapons.knife.count; i++) {
    const spread = (i - (weapons.knife.count - 1) / 2) * 0.35;
    projectiles.push({
      x: player.x,
      y: player.y,
      vx: Math.cos(angle + spread) * 380,
      vy: Math.sin(angle + spread) * 380,
      radius: 8,
      damage: weapons.knife.damage,
      life: 0.18,
      maxLife: 0.18,
      type: 'knife',
      pierce: 2,
    });
  }
}

function fireGun() {
  if (weapons.gun.level === 0) return;
  const nearest = findNearestEnemy(player.x, player.y, 900);
  if (!nearest) return;

  const angle = angleTo(player, nearest);
  projectiles.push({
    x: player.x,
    y: player.y,
    vx: Math.cos(angle) * weapons.gun.projectileSpeed,
    vy: Math.sin(angle) * weapons.gun.projectileSpeed,
    radius: 5,
    damage: weapons.gun.damage,
    life: 1.4,
    maxLife: 1.4,
    type: 'bullet',
    pierce: weapons.gun.pierce || 1,
  });
}

function findNearestEnemy(x, y, maxRange) {
  let nearest = null;
  let minD = maxRange;
  for (const e of enemies) {
    const d = dist({x, y}, e);
    if (d < minD) {
      minD = d;
      nearest = e;
    }
  }
  return nearest;
}

// ==============
// Particles
// ==============
function spawnHitParticles(x, y, color) {
  for (let i = 0; i < 6; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 40 + Math.random() * 80;
    particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.3 + Math.random() * 0.25,
      maxLife: 0.55,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

// ==============
// Level Up
// ==============
function levelUp() {
  player.level++;
  player.xp -= player.xpToNext;
  player.xpToNext = Math.floor(player.xpToNext * 1.35 + 8);

  // Show upgrade screen
  gameState = 'levelup';
  showUpgradeOptions();
}

function showUpgradeOptions() {
  const container = document.getElementById('upgrade-options');
  container.innerHTML = '';

  // Filter available upgrades
  const available = upgrades.filter(u => !u.condition || u.condition());

  // Pick 3 random
  const shuffled = available.sort(() => Math.random() - 0.5).slice(0, 3);

  shuffled.forEach(upg => {
    const btn = document.createElement('button');
    btn.className = 'upgrade-btn';
    btn.innerHTML = `<div class="title">${upg.title}</div><div class="desc">${upg.desc}</div>`;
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
// Update
// ==============
function update(dt) {
  if (gameState !== 'playing') return;

  gameTime += dt;

  // Player movement
  let mx = 0, my = 0;
  if (keys['KeyW'] || keys['ArrowUp']) my -= 1;
  if (keys['KeyS'] || keys['ArrowDown']) my += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) mx += 1;

  if (mx !== 0 || my !== 0) {
    const len = Math.sqrt(mx * mx + my * my);
    mx /= len;
    my /= len;
    player.x += mx * player.speed * dt;
    player.y += my * player.speed * dt;
    player.angle = Math.atan2(my, mx);
  }

  // Invincibility timer
  if (player.invincible > 0) player.invincible -= dt;

  // Weapons
  weapons.knife.timer -= dt;
  if (weapons.knife.timer <= 0) {
    fireKnife();
    weapons.knife.timer = weapons.knife.cooldown;
  }

  if (weapons.gun.level > 0) {
    weapons.gun.timer -= dt;
    if (weapons.gun.timer <= 0) {
      fireGun();
      weapons.gun.timer = weapons.gun.cooldown;
    }
  }

  // Spawn enemies
  spawnTimer -= dt;
  // Increase spawn rate over time
  const currentRate = Math.max(0.25, spawnRate - gameTime * 0.008);
  if (spawnTimer <= 0) {
    spawnEnemy();
    // Spawn extra enemies later
    if (gameTime > 45 && Math.random() < 0.4) spawnEnemy();
    if (gameTime > 90 && Math.random() < 0.35) spawnEnemy();
    spawnTimer = currentRate;
  }

  // Update enemies
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    const a = angleTo(e, player);
    e.x += Math.cos(a) * e.speed * dt;
    e.y += Math.sin(a) * e.speed * dt;

    if (e.hitFlash > 0) e.hitFlash -= dt;

    // Collision with player
    if (dist(e, player) < e.radius + player.radius) {
      if (player.invincible <= 0) {
        player.health -= e.damage;
        player.invincible = 0.55;
        spawnHitParticles(player.x, player.y, '#e74c3c');

        if (player.health <= 0) {
          player.health = 0;
          endGame();
          return;
        }
      }
    }
  }

  // Update projectiles
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;

    if (p.life <= 0) {
      projectiles.splice(i, 1);
      continue;
    }

    // Hit enemies
    for (let j = enemies.length - 1; j >= 0; j--) {
      const e = enemies[j];
      if (dist(p, e) < p.radius + e.radius) {
        e.health -= p.damage;
        e.hitFlash = 0.12;
        spawnHitParticles(e.x, e.y, e.color);

        p.pierce--;
        if (p.pierce <= 0) {
          projectiles.splice(i, 1);
        }

        if (e.health <= 0) {
          // Drop XP
          const xpAmount = e.type === 'tank' ? 8 : e.type === 'fast' ? 3 : 2;
          xpOrbs.push({
            x: e.x,
            y: e.y,
            value: xpAmount,
            radius: 7,
            life: 12,
          });
          enemies.splice(j, 1);
          kills++;
        }
        break;
      }
    }
  }

  // Update XP orbs
  for (let i = xpOrbs.length - 1; i >= 0; i--) {
    const orb = xpOrbs[i];
    orb.life -= dt;

    // Magnet toward player when close
    const d = dist(orb, player);
    if (d < 160) {
      const a = angleTo(orb, player);
      const pull = 380 * (1 - d / 160);
      orb.x += Math.cos(a) * pull * dt;
      orb.y += Math.sin(a) * pull * dt;
    }

    if (d < player.radius + orb.radius + 4) {
      player.xp += orb.value;
      xpOrbs.splice(i, 1);

      if (player.xp >= player.xpToNext) {
        levelUp();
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
    p.vx *= 0.92;
    p.vy *= 0.92;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }

  // Camera follow (smooth)
  camera.x += (player.x - camera.x - canvas.width / 2) * 6 * dt;
  camera.y += (player.y - camera.y - canvas.height / 2) * 6 * dt;

  // Update HUD
  updateHUD();
}

function updateHUD() {
  document.getElementById('timer').textContent = formatTime(gameTime);
  document.getElementById('level').textContent = `Lv. ${player.level}`;
  document.getElementById('kills').textContent = `Kills: ${kills}`;

  const hpPct = Math.max(0, player.health / player.maxHealth) * 100;
  document.getElementById('hp-bar').style.width = hpPct + '%';

  const xpPct = Math.min(100, (player.xp / player.xpToNext) * 100);
  document.getElementById('xp-bar').style.width = xpPct + '%';
}

// ==============
// Render
// ==============
function render() {
  // Clear
  ctx.fillStyle = '#12121f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Draw grid
  ctx.save();
  ctx.translate(-camera.x, -camera.y);

  const gridSize = 80;
  const startX = Math.floor(camera.x / gridSize) * gridSize;
  const startY = Math.floor(camera.y / gridSize) * gridSize;

  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  for (let x = startX; x < camera.x + canvas.width + gridSize; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, camera.y);
    ctx.lineTo(x, camera.y + canvas.height);
    ctx.stroke();
  }
  for (let y = startY; y < camera.y + canvas.height + gridSize; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(camera.x, y);
    ctx.lineTo(camera.x + canvas.width, y);
    ctx.stroke();
  }

  // XP Orbs
  for (const orb of xpOrbs) {
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#2ecc71';
    ctx.fill();
    ctx.shadowColor = '#2ecc71';
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Enemies
  for (const e of enemies) {
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.color;
    ctx.fill();

    // Health bar for bigger enemies
    if (e.maxHealth > 50) {
      const barW = e.radius * 2;
      const pct = e.health / e.maxHealth;
      ctx.fillStyle = '#333';
      ctx.fillRect(e.x - barW / 2, e.y - e.radius - 10, barW, 4);
      ctx.fillStyle = '#e74c3c';
      ctx.fillRect(e.x - barW / 2, e.y - e.radius - 10, barW * pct, 4);
    }
  }

  // Projectiles
  for (const p of projectiles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    if (p.type === 'knife') {
      ctx.fillStyle = '#f1c40f';
    } else {
      ctx.fillStyle = '#3498db';
    }
    ctx.fill();
  }

  // Particles
  for (const p of particles) {
    ctx.globalAlpha = p.life / p.maxLife;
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

  // Body
  ctx.beginPath();
  ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
  ctx.fillStyle = player.invincible > 0 ? 'rgba(255,255,255,0.7)' : '#3498db';
  ctx.fill();

  // Direction indicator
  ctx.beginPath();
  ctx.moveTo(player.radius - 4, 0);
  ctx.lineTo(player.radius + 10, -6);
  ctx.lineTo(player.radius + 10, 6);
  ctx.closePath();
  ctx.fillStyle = '#2980b9';
  ctx.fill();

  ctx.restore();

  // Player outline
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius + 2, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();
}

// ==============
// Game Flow
// ==============
function startGame() {
  // Reset everything
  player.x = 0;
  player.y = 0;
  player.health = 100;
  player.maxHealth = 100;
  player.level = 1;
  player.xp = 0;
  player.xpToNext = 20;
  player.speed = 280;
  player.invincible = 0;

  weapons.knife.level = 1;
  weapons.knife.damage = 12;
  weapons.knife.cooldown = 0.45;
  weapons.knife.timer = 0;
  weapons.knife.count = 1;

  weapons.gun.level = 0;
  weapons.gun.damage = 18;
  weapons.gun.cooldown = 0.7;
  weapons.gun.timer = 0;

  enemies = [];
  projectiles = [];
  xpOrbs = [];
  particles = [];
  kills = 0;
  gameTime = 0;
  spawnTimer = 1;
  spawnRate = 1.2;

  camera.x = -canvas.width / 2;
  camera.y = -canvas.height / 2;

  document.getElementById('start-screen').classList.add('hidden');
  document.getElementById('gameover-screen').classList.add('hidden');
  document.getElementById('levelup-screen').classList.add('hidden');

  gameState = 'playing';
}

function endGame() {
  gameState = 'gameover';
  document.getElementById('final-time').textContent = `Survived: ${formatTime(gameTime)}`;
  document.getElementById('final-kills').textContent = `Kills: ${kills}`;
  document.getElementById('final-level').textContent = `Level: ${player.level}`;
  document.getElementById('gameover-screen').classList.remove('hidden');
}

// Buttons
document.getElementById('start-btn').addEventListener('click', startGame);
document.getElementById('restart-btn').addEventListener('click', startGame);

// ==============
// Main Loop
// ==============
function loop(timestamp) {
  const dt = Math.min((timestamp - lastTime) / 1000, 0.05); // cap dt
  lastTime = timestamp;

  update(dt);
  render();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
