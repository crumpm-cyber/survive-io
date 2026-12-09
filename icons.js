// ======================
// Survive.io Icon System v0.7
// Custom Canva graphics for weapons, EVOs & passives
// Put PNGs in assets/icons/  (knife.png, knife_evo.png, magnet.png, etc.)
// Falls back to emoji if image is missing
// ======================

const ICON_BASE = 'assets/icons/';

function getIconSrc(id, evolved = false) {
  if (evolved) return ICON_BASE + id + '_evo.png';
  return ICON_BASE + id + '.png';
}

function createIconImg(id, evolved, fallbackEmoji, sizePx = 40) {
  const img = document.createElement('img');
  img.src = getIconSrc(id, evolved);
  img.alt = '';
  img.style.width = sizePx + 'px';
  img.style.height = sizePx + 'px';
  img.style.objectFit = 'contain';
  img.onerror = function () {
    this.style.display = 'none';
    if (this.nextSibling) this.nextSibling.style.display = 'inline';
  };
  return img;
}

// Override the original showLevelUp so level-up cards use real icons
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

    let iconId = null;
    let evolved = false;
    let emoji = upg.icon || '❓';

    if (upg.id.startsWith('new_') || upg.id.startsWith('lvl_')) {
      iconId = upg.id.replace(/^(new_|lvl_)/, '');
    } else if (upg.id.startsWith('evo_')) {
      iconId = upg.id.replace('evo_', '');
      if (iconId === 'destroyer') iconId = 'drone';
      evolved = true;
    } else if (upg.id.startsWith('pas_')) {
      iconId = upg.id.replace('pas_', '');
    }

    const iconWrap = document.createElement('div');
    iconWrap.className = 'icon-wrap';

    if (iconId) {
      const img = createIconImg(iconId, evolved, emoji, 40);
      const fallback = document.createElement('span');
      fallback.className = 'emoji-fallback';
      fallback.style.display = 'none';
      fallback.textContent = emoji;
      iconWrap.appendChild(img);
      iconWrap.appendChild(fallback);
    } else {
      const span = document.createElement('span');
      span.className = 'emoji-fallback';
      span.textContent = emoji;
      iconWrap.appendChild(span);
    }

    const textWrap = document.createElement('div');
    textWrap.className = 'text-wrap';
    textWrap.innerHTML = `<div class="title">${upg.title}${upg.type === 'evo' ? '<span class="tag">EVO</span>' : ''}</div><div class="desc">${upg.desc}</div>`;

    btn.appendChild(iconWrap);
    btn.appendChild(textWrap);

    btn.onclick = () => {
      upg.apply();
      document.getElementById('levelup-screen').classList.add('hidden');
      gameState = 'playing';
    };
    container.appendChild(btn);
  });
  document.getElementById('levelup-screen').classList.remove('hidden');
}

// Override weapon slots in the HUD
function updateWeaponSlots() {
  const el = document.getElementById('weapon-slots');
  if (!el) return;
  el.innerHTML = '';

  for (const id of Object.keys(ownedActives)) {
    const w = ownedActives[id];
    const def = ACTIVES[id];
    if (!def) continue;

    const slot = document.createElement('div');
    slot.className = 'weapon-slot';
    if (w.evolved) slot.style.borderColor = '#f1c40f';

    const img = createIconImg(id, w.evolved, w.evolved ? def.evoIcon : def.icon, 36);
    const fallback = document.createElement('span');
    fallback.className = 'emoji-fallback';
    fallback.style.display = 'none';
    fallback.textContent = w.evolved ? def.evoIcon : def.icon;
    slot.appendChild(img);
    slot.appendChild(fallback);

    const lvl = document.createElement('span');
    lvl.className = 'lvl';
    lvl.textContent = w.level;
    slot.appendChild(lvl);
    el.appendChild(slot);
  }

  for (const id of Object.keys(ownedPassives)) {
    const def = PASSIVES[id];
    if (!def) continue;
    const slot = document.createElement('div');
    slot.className = 'weapon-slot';
    slot.style.opacity = '0.75';

    const img = createIconImg(id, false, def.icon, 32);
    const fallback = document.createElement('span');
    fallback.className = 'emoji-fallback';
    fallback.style.display = 'none';
    fallback.textContent = def.icon;
    slot.appendChild(img);
    slot.appendChild(fallback);
    el.appendChild(slot);
  }
}

console.log('[Survive.io] Custom icon system loaded (assets/icons/)');
