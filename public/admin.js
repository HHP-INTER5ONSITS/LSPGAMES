/* Admin console: only shows for the admin account (the server decides who that is).
 * Type "sudo help" for the list. Commands work in the >_ sudo console or typed in the LSP Drive chat box.
 * The server checks admin for anything that touches accounts (points, bans); the rest only changes your own game.
 */
(function () {
  'use strict';
  const isAdmin = () => { try { return !!(profile && profile.admin); } catch (e) { return false; } };
  const num = (v, d) => { const n = Math.floor(Number(String(v || '').replace(/[,$]/g, ''))); return n > 0 ? n : d; };
  const fmt = (n) => Number(n).toLocaleString();

  /* ---------- game hooks ---------- */
  const A = () => window.LSPDrive && LSPDrive._adm;
  const game = () => { const a = A(); if (!a || !a.isOn()) throw new Error('Open LSP Drive and enter the city first.'); return a; };
  const RP = () => window.LSPDriveRP;
  const S = () => { const r = RP(); const s = r && r.ready && r._S && r._S(); if (!s) throw new Error('Open LSP Drive and enter the city first.'); return s; };
  const kit = () => window.LSPDrivePlaces && LSPDrivePlaces._kit && LSPDrivePlaces._kit();
  const GTA = () => window.LSPDriveGTA;
  const onFoot = (a) => { if (a.G.mode !== 'foot') throw new Error('Get out of your ride first (press E).'); };
  const saveRP = () => { const k = kit(); if (k) k.save(); };

  /* ---------- toggles that keep working every 0.1 s ---------- */
  const ON = {};
  const maxHp = () => (RP() && RP().maxHp ? RP().maxHp() : 100);
  function godProp(o, get) { const d = Object.getOwnPropertyDescriptor(o, 'hp'); if (d && d.get) return; Object.defineProperty(o, 'hp', { configurable: true, enumerable: true, get, set() {} }); }
  function ungod(o, v) { if (!o) return; const d = Object.getOwnPropertyDescriptor(o, 'hp'); if (d && d.get) { delete o.hp; o.hp = v; } }
  setInterval(() => {
    const a = A(); if (!a || !a.isOn()) return;
    const P = a.P(), F = a.F();
    if (ON.god) godProp(F, maxHp);
    if (ON.godcar && P) { godProp(P, () => P.s.hp); P.dead = false; }
    if (ON.nitro && P) P.nitro = 1;
    try { const s = RP()._S(); if (s) { if (ON.needs) for (const k in s.needs) s.needs[k] = 100; if (ON.freeze != null) s.time = ON.freeze; } } catch (e) {}
    if (ON.nocops && GTA() && GTA().W.stars) GTA().reset();
  }, 100);
  function flip(key, on) { ON[key] = on == null ? !ON[key] : on; return ON[key]; }
  const onOff = (arg, cur) => (/^(on|1|yes)$/i.test(arg) ? true : /^(off|0|no)$/i.test(arg) ? false : !cur);

  /* ---------- places ---------- */
  const AREAS = { 'city centre': [72, 10], downtown: [72, 10], midtown: [-504, 60], uptown: [-792, 60], oakwood: [-1080, -700], westbrook: [-1080, 700], sunnyvale: [1080, -700], riverside: [1080, 700], 'palm bay': [2088, 0], beach: [2088, 0], 'port district': [-72, 1800], port: [-72, 1800], 'green acres': [-1080, 1800], farm: [-1080, 1800], 'whispering pines': [-1800, -1224], forest: [-1800, -1224] };
  function placeList() { let l = []; try { l = RP()._places(); } catch (e) {} return l.concat(Object.entries(AREAS).map(([n, [x, z]]) => ({ name: n.replace(/\b\w/g, (c) => c.toUpperCase()), icon: '📍', x, z }))); }
  function tp(x, z) {
    const a = game();
    try { if (window.LSPDriveCity) LSPDriveCity._leave(); } catch (e) {}
    if (a.G.mode === 'drive') { const P = a.P(); P.x = x; P.z = z; P.vx = P.vz = P.vF = 0; P.y = a.ground(x, z); a.G.camH = P.h; }
    else LSPDrive.place(x, z, a.F().h);
  }

  /* ---------- cars ---------- */
  const CAR_ALIAS = { hyper: 'super', hypers: 'super', hyperx: 'super', viper: 'sports', gt: 'sports', ninja: 'superbike', bike: 'superbike', lsp: 'phantom', phantomx: 'phantom', admin: 'phantom', scooty: 'scooter', trail: 'jeep', hatchback: 'hatch', cruiser: 'sedan', dirtbike: 'dirt' };
  function findCar(q) {
    const a = game(), k = String(q || '').toLowerCase().replace(/\s+/g, '');
    const id = CAR_ALIAS[k] || k;
    return a.VEH.find((v) => v.id === id) || a.VEH.find((v) => v.name.toLowerCase().replace(/\s+/g, '').includes(k));
  }
  function spawnCar(id) {
    const a = game(), v = a.specOf(id); a.swap(id);
    return `${v.icon} ${v.name} is ${a.G.mode === 'drive' ? "now what you're driving" : 'parked right in front of you. Press E to get in'}.`;
  }
  const COLORS = { red: '#d61f30', blue: '#1f5fd6', green: '#2fae4a', black: '#101114', white: '#f2f3f5', gold: '#d4a21a', silver: '#b9bec7', pink: '#ff4fa3', purple: '#6a2fd6', orange: '#ff7a1a', yellow: '#ffd23f', cyan: '#18c8e0', brown: '#6b4428', grey: '#6b7078', gray: '#6b7078' };

  /* ---------- the commands ---------- */
  const CMDS = [];
  const add = (group, names, usage, desc, fn) => CMDS.push({ group, names: names.split(' '), usage, desc, fn });

  // 💰 account & money
  add('money', 'money cash', 'money [n]', 'Add game cash (default 10,000)', (arg) => {
    const n = num(arg, 10000), rp = RP();
    if (rp && rp.ready && rp._S && rp._S()) rp.addCash(n);
    else { const db = LSPG.store('life', { cash: 250 }), s = db.load(); s.cash = (s.cash || 0) + n; db.save(s); }
    return `💵 Added $${fmt(n)} game cash.`;
  });
  add('money', 'setcash', 'setcash <n>', 'Set your game cash to an exact amount', (arg) => { const s = S(), n = Math.max(0, Math.floor(Number(String(arg).replace(/[,$]/g, '')) || 0)); s.cash = n; saveRP(); return `💵 Cash set to $${fmt(n)}.`; });
  add('money', 'points getpoints', 'points [n]', 'Add points to your account (default 10,000)', async (arg) => {
    const r = await api('/api/admin/points', { amount: num(arg, 10000) });
    Wallet.sync(r.points); return `⭐ Added ${fmt(r.added)} points. You have ${fmt(r.points)}.`;
  });
  add('money', 'ban', 'ban <player>', 'Ban a player', async (arg) => banCmd(arg, true));
  add('money', 'unban', 'unban <player>', 'Unban a player', async (arg) => banCmd(arg, false));
  async function banCmd(arg, ban) {
    const name = String(arg).replace(/^@/, '').trim(); if (!name) return `Who? Try: sudo ${ban ? 'ban' : 'unban'} PlayerName`;
    const r = await api('/api/admin/ban', { username: name, ban });
    return r.banned ? `🔨 ${r.username} is banned.` : `✅ ${r.username} is unbanned.`;
  }
  add('money', 'give item', 'give <item>', 'Get any LSP Store item for free, e.g. sudo give printer', (arg) => {
    const k = kit(); if (!k) throw new Error('Open LSP Drive first.');
    const q = String(arg).toLowerCase().trim(); if (!q) return 'What item? e.g. sudo give laptop';
    const p = k.PRODUCTS.find((x) => x.id === q) || k.PRODUCTS.find((x) => x.name.toLowerCase().includes(q));
    if (!p) return `No store item called "${arg}".`;
    k.giveItem(p); k.save(); return `${p.icon} ${p.name} added to your stuff.`;
  });

  // 🚗 cars
  add('cars', 'lspcar lspcars phantom', 'lspcar', '👑 Spawn the secret admin car: LSP Phantom X', () => spawnCar('phantom'));
  add('cars', 'car spawn', 'car <name>', 'Spawn any car or bike next to you, e.g. sudo car hyper', (arg) => { if (!arg) return 'Which one? ' + game().VEH.map((v) => v.id).join(', '); const v = findCar(arg); if (!v) return `No car called "${arg}". Try sudo cars.`; return spawnCar(v.id); });
  add('cars', 'cars', 'cars', 'List every car and bike', () => game().VEH.map((v) => `${v.icon} ${v.id} · ${v.name}`).join('\n'));
  add('cars', 'allcars', 'allcars', 'Unlock every car and bike in your garage', () => { const a = game(); a.VEH.forEach((v) => a.own(v.id)); return `🔑 All ${a.VEH.length} rides are in your garage.`; });
  add('cars', 'fix repair', 'fix', 'Fully repair your ride', () => { const a = game(); a.swap(a.SV().cur); return '🔧 Your ride is like new.'; });
  add('cars', 'godcar', 'godcar [on|off]', 'Your ride can never be damaged or wrecked', (arg) => { const a = game(), on = flip('godcar', onOff(arg, ON.godcar)); if (!on) { const P = a.P(); ungod(P, P && P.s.hp); } return on ? '🛡️ Godcar ON: your ride cannot be wrecked.' : '🛡️ Godcar OFF.'; });
  add('cars', 'nitro', 'nitro [on|off]', 'Never-ending nitro (hold Shift)', (arg) => (flip('nitro', onOff(arg, ON.nitro)) ? '🔥 Endless nitro ON.' : '🔥 Endless nitro OFF.'));
  add('cars', 'maxupg maxupgrade', 'maxupg', 'Max every upgrade on the ride you are using', () => { game().maxUpg(); return '⚙️ Engine, turbo, tires, armor and nitro all maxed.'; });
  add('cars', 'paint', 'paint <colour or #hex>', 'Paint your ride any colour', (arg) => {
    const a = game(), c = COLORS[String(arg).toLowerCase()] || (/^#?[0-9a-f]{6}$/i.test(arg) ? '#' + arg.replace('#', '') : null);
    if (!c) return 'Try: sudo paint red, or sudo paint #ff8800'; a.P().m.paint.color.set(c); return `🎨 Painted ${arg}.`;
  });
  add('cars', 'boost', 'boost', 'Shoot your ride forward at full speed', () => { const a = game(), P = a.P(); if (a.G.mode !== 'drive') return 'Get in your ride first.'; const v = P.s.top * 1.4; P.vx = Math.sin(P.h) * v; P.vz = Math.cos(P.h) * v; a.sfx('nitro'); return '💨 Boost!'; });
  add('cars', 'launch', 'launch', 'Launch your ride high into the air', () => { const a = game(), P = a.P(); P.air = true; P.vy = 22; P.y += 0.5; return '🚀 Up you go!'; });
  add('cars', 'flip unflip', 'flip', 'Put your ride back on its wheels', () => { const a = game(), P = a.P(); P.pitch = P.roll = 0; P.air = false; P.vy = 0; P.y = a.ground(P.x, P.z); return '🔄 Back on four wheels.'; });
  add('cars', 'brake stopcar', 'brake', 'Stop your ride instantly', () => { const P = game().P(); P.vx = P.vz = P.vF = 0; return '🛑 Stopped.'; });
  add('cars', 'chip', 'chip', 'Install the ⚡ Super Speed Chip for free and turn it on', () => { S().turbo = 'on'; saveRP(); return '⚡ Super Speed Chip installed and ON.'; });
  add('cars', 'traffic', 'traffic [on|off]', 'Clear the roads of traffic, or bring it back', (arg) => { const on = onOff(arg, !ON.notraffic); ON.notraffic = !on; game().traffic(on); return on ? '🚗 Traffic is back.' : '🚫 Roads cleared.'; });

  // 🧍 player
  add('player', 'fly', 'fly', 'Fly on foot (Space/Q up, X/Z down, through walls)', () => { window.LSPG_FLY = !window.LSPG_FLY; return window.LSPG_FLY ? '🕊️ Fly ON. Get out of the car: Space or Q up, X or Z down. Walls don\'t stop you.' : '🕊️ Fly OFF.'; });
  add('player', 'god', 'god [on|off]', 'You can never be hurt or knocked out', (arg) => { const on = flip('god', onOff(arg, ON.god)); if (!on) { const a = A(); if (a) ungod(a.F(), maxHp()); } return on ? '😇 God mode ON.' : '😇 God mode OFF.'; });
  add('player', 'heal', 'heal', 'Full health', () => { const a = game(); a.F().hp = maxHp(); return '❤️ Healed.'; });
  add('player', 'speed', 'speed [x]', 'Walk and run faster, e.g. sudo speed 3 (1 = normal)', (arg) => { const n = Math.min(10, Math.max(0.2, Number(arg) || (window.LSPG_SPEED > 1 ? 1 : 3))); window.LSPG_SPEED = n; return `🏃 Running speed ×${n}.`; });
  add('player', 'jump superjump', 'jump [on|off]', 'Super jump: Space throws you over buildings', (arg) => { window.LSPG_JUMP = onOff(arg, window.LSPG_JUMP); return window.LSPG_JUMP ? '🦘 Super jump ON. Press Space on foot.' : '🦘 Super jump OFF.'; });
  add('player', 'tp teleport', 'tp <place>', 'Teleport to a place, e.g. sudo tp mall, sudo tp palm bay', (arg) => {
    const q = String(arg).toLowerCase().trim(); if (!q) return 'Where? Try sudo places.';
    const l = placeList(), p = l.find((x) => x.name.toLowerCase() === q) || l.find((x) => x.name.toLowerCase().includes(q));
    if (!p) return `No place called "${arg}". Try sudo places.`; tp(p.x, p.z); return `✨ Teleported to ${p.icon} ${p.name}.`;
  });
  add('player', 'goto', 'goto <x> <z>', 'Teleport to exact map coordinates', (arg) => { const [x, z] = String(arg).split(/[\s,]+/).map(Number); if (!isFinite(x) || !isFinite(z)) return 'Try: sudo goto 100 -250'; if (Math.abs(x) > 2450 || Math.abs(z) > 2450) return 'That is off the island (−2450 to 2450).'; tp(x, z); return `✨ Teleported to ${x}, ${z}.`; });
  add('player', 'home', 'home', 'Teleport to your house', () => { const p = placeList().find((x) => x.name === 'Home'); if (!p) return "You don't have a house yet."; tp(p.x, p.z); return '🏠 Home sweet home.'; });
  add('player', 'places', 'places', 'List places you can teleport to', () => placeList().map((p) => `${p.icon} ${p.name}`).join(' · '));
  add('player', 'pos where', 'pos', 'Show where you are', () => { const a = game(), o = a.G.mode === 'drive' ? a.P() : a.F(); const d = window.LSPDriveWorld && LSPDriveWorld.districtOf ? LSPDriveWorld.districtOf(o.x, o.z) : ''; return `📍 ${Math.round(o.x)}, ${Math.round(o.z)}${d ? ' · ' + d : ''}`; });
  add('player', 'feed fill', 'feed', 'Fill hunger, energy, hygiene and fun to 100', () => { const s = S(); for (const k in s.needs) s.needs[k] = 100; saveRP(); return '🍔 All needs are full.'; });
  add('player', 'noneeds', 'noneeds [on|off]', 'Needs never go down', (arg) => (flip('needs', onOff(arg, ON.needs)) ? '♾️ Needs stay full.' : '♾️ Needs work normally again.'));
  add('player', 'emote', 'emote <name>', 'Play an emote: ' + 'wave dance cheer clap point phone thumbs sit', (arg) => { const a = game(); onFoot(a); const k = String(arg).toLowerCase().trim() || 'dance'; const ok = (LSPDrivePlaces.EMOTES || []).some((e) => e[0] === k); if (!ok) return 'Emotes: wave, dance, cheer, clap, point, phone, thumbs, sit'; LSPDrivePlaces.emote(k); return `🕺 ${k}!`; });
  add('player', 'salon', 'salon', 'Open the hair salon anywhere', () => { game(); LSPDrivePlaces.openSalon(); return '💇 Salon open.'; });

  // 🚓 police & weapons
  add('police', 'wanted stars', 'wanted <0-5>', 'Set your wanted stars', (arg) => { game(); const g = GTA(); if (!g) return 'Police are not loaded.'; const n = Math.max(0, Math.min(5, Math.floor(Number(arg) || 0))); g.reset(); if (n) g.crime(0, 'Admin order', n); return n ? `🚨 Wanted ${'★'.repeat(n)}` : '✅ Wanted level cleared.'; });
  add('police', 'nocops', 'nocops [on|off]', 'Police never chase you', (arg) => { const on = flip('nocops', onOff(arg, ON.nocops)); if (on && GTA()) GTA().reset(); return on ? '🚓 Police will ignore you.' : '🚓 Police are back to normal.'; });
  add('police', 'free unjail', 'free', 'Get out of prison right now', () => { game(); const L = window.LSPDriveLaw; if (!L || !L.LAW.jail) return "You're not in prison."; L.release(); return '🔓 You are free.'; });
  add('police', 'guns weapons', 'guns', 'Get every gun at max level', () => { const k = kit(); if (!k) throw new Error('Open LSP Drive first.'); const m = k.S.mafia || (k.S.mafia = { member: false, xp: 0, kills: 0, floors: 0, destroyed: [], payDay: 0, gunLv: 1 }); m.guns = m.guns || {}; for (const id of ['pistol', 'revolver', 'smg', 'microsmg', 'rifle', 'carbine', 'shotgun', 'autoshot', 'marksman', 'sniper', 'heavysniper', 'lmg', 'minigun', 'rpg']) m.guns[id] = 5; m.ammo = m.ammo || {}; m.ammo.grenade = Math.max(99, m.ammo.grenade || 0); m.ammo.sticky = Math.max(99, m.ammo.sticky || 0); m.ammo.missile = Math.max(99, m.ammo.missile || 0); k.save(); try { LSPDriveCity._sel('minigun'); } catch (e) {} return '🔫 Every gun, level 5. Press G to take one out, 1-9 to switch.'; });
  add('police', 'ammo', 'ammo', '99 grenades, sticky bombs and missiles', () => { const k = kit(); const m = k && k.S.mafia; if (!m) return 'Get guns first: sudo guns'; m.ammo = m.ammo || {}; m.ammo.grenade = m.ammo.sticky = m.ammo.missile = 99; k.save(); return '💣 Ammo topped up to 99.'; });
  add('police', 'explode boom', 'explode', 'Blow up the spot in front of you', () => { const a = game(), o = a.G.mode === 'drive' ? a.P() : a.F(), x = o.x + Math.sin(o.h) * 12, z = o.z + Math.cos(o.h) * 12; a.boom(x, a.ground(x, z), z); try { GTA().blast(x, z, 200, 8); } catch (e) {} return '💥 Boom.'; });
  add('police', 'killbots win defeat', 'killbots', 'Defeat every bot in the game you are playing', () => {
    let n = 0;
    try { if (window.LSPDriveCity) n += LSPDriveCity.killAll(); } catch (e) {}
    try { if (typeof M !== 'undefined' && M && M.bots) for (const b of M.bots) if (!b.dead) { killBot(b); n++; } } catch (e) {}
    try { if (window.LSPDrive && LSPDrive._wreckRivals) n += LSPDrive._wreckRivals(); } catch (e) {}
    return n ? `💥 Defeated ${n} bot${n === 1 ? '' : 's'}.` : 'No bots to defeat right now. Start a game first.';
  });
  add('police', 'npm', 'npm join tower', 'Join the Mafia Tower', (arg) => { if (!/^join\b/i.test(arg)) return 'Try: sudo npm join tower'; if (!window.LSPDriveCity) return 'Open LSP Drive first.'; return LSPDriveCity.join(true) ? '🕴️ You joined the Mafia Tower. Press G in LSP Drive for your rifle.' : 'Open LSP Drive first, or you are already in the Mafia.'; });

  // 🌍 world
  add('world', 'time', 'time <hour>', 'Set the clock, e.g. sudo time 18 or sudo time 6:30', (arg) => { const s = S(), m = String(arg).match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i); if (!m) return 'Try: sudo time 18'; let h = +m[1] % 24; if (m[3] && /pm/i.test(m[3]) && h < 12) h += 12; if (m[3] && /am/i.test(m[3]) && h === 12) h = 0; s.time = h * 60 + (+m[2] || 0); if (ON.freeze != null) ON.freeze = s.time; saveRP(); return `🕐 Time set to ${arg}.`; });
  add('world', 'day', 'day', 'Jump to midday', () => { const s = S(); s.time = 12 * 60; if (ON.freeze != null) ON.freeze = s.time; saveRP(); return '☀️ Midday.'; });
  add('world', 'night', 'night', 'Jump to night', () => { const s = S(); s.time = 22 * 60; if (ON.freeze != null) ON.freeze = s.time; saveRP(); return '🌙 Night time.'; });
  add('world', 'freezetime', 'freezetime [on|off]', 'Stop the clock where it is', (arg) => { const s = S(), on = onOff(arg, ON.freeze != null); ON.freeze = on ? s.time : null; return on ? '⏸️ Clock frozen.' : '▶️ Clock running.'; });
  add('world', 'weather', 'weather <clear|rain|storm|auto>', 'Change the weather', (arg) => { const w = String(arg).toLowerCase(); const R = window.LSPDriveReal; if (!R) return 'Weather is not loaded.'; const m = { sun: 'clear', sunny: 'clear', clear: 'clear', rain: 'rain', storm: 'storm', auto: 'auto' }[w]; if (!m) return 'Try: sudo weather rain (clear, rain, storm or auto)'; R.setWeather(m); return `🌦️ Weather: ${m}.`; });
  add('world', 'slowmo', 'slowmo [on|off]', 'Slow motion for everything', (arg) => { const on = onOff(arg, window.LSPG_SLOWMO < 1); window.LSPG_SLOWMO = on ? 0.3 : 1; return on ? '🐌 Slow motion ON.' : '🐌 Slow motion OFF.'; });
  add('world', 'heli helicopter', 'heli', 'Spawn a helicopter right where you are', () => { const a = game(); onFoot(a); if (!window.LSPDriveHeli) return 'Helicopters are not loaded.'; LSPDriveHeli.start(true); return '🚁 Helicopter ready. Hold Space to lift off.'; });
  add('world', 'jet plane', 'jet', 'Fly the private jet from the airport', () => { const a = game(); onFoot(a); if (!window.LSPDriveAir) return 'Jets are not loaded.'; LSPDriveAir.startJet(); return '🛩️ Jet ready on the runway.'; });
  add('world', 'district', 'district', 'Which part of the island you are in', () => { const a = game(), o = a.G.mode === 'drive' ? a.P() : a.F(); return '🗺️ ' + LSPDriveWorld.districtOf(o.x, o.z); });
  add('world', 'announce', 'announce <text>', 'Show a big message on screen and post it in chat', (arg) => { const t = String(arg).trim(); if (!t) return 'Try: sudo announce Race at 6pm!'; banner(t); try { if (window.Social) Social.chat('📢 ' + t); } catch (e) {} return '📢 Announced.'; });

  // 🎥 screen & tools
  add('screen', 'fx graphics', 'fx [on|off]', 'High graphics on or off', (arg) => { if (!window.LSPDrive) return 'Open LSP Drive first.'; const on = onOff(arg, LSPDrive.FX.on); LSPDrive.setFx(on); return on ? '✨ High graphics ON.' : '✨ High graphics OFF.'; });
  add('screen', 'fov', 'fov <40-110>', 'Camera field of view (62 = normal)', (arg) => { const n = Math.max(40, Math.min(110, Number(arg) || 62)); window.LSPG_FOV = n === 62 ? 0 : n; return `🎥 Field of view ${n}.`; });
  add('screen', 'hud', 'hud [on|off]', 'Hide the HUD for clean screenshots', (arg) => { const on = onOff(arg, !ON.nohud); ON.nohud = !on; hudStyle.textContent = on ? '' : '#s-drive .hud,#s-drive .d-pop,#s-drive .help,#d-map,#rp-gps,#adm-btn,#d-district{visibility:hidden!important}'; return on ? 'HUD shown.' : 'HUD hidden. sudo hud on brings it back.'; });
  add('screen', 'screenshot shot', 'screenshot', 'Save a picture of the game', () => {
    const a = game(), r = LSPDrive.renderer(); LSPDrive._render(); const url = r.domElement.toDataURL('image/png');
    const l = document.createElement('a'); l.href = url; l.download = `lsp-drive-${Date.now()}.png`; document.body.appendChild(l); l.click(); l.remove(); return a ? '📸 Screenshot saved to your downloads.' : '';
  });
  add('screen', 'fps', 'fps', 'Show or hide a frames-per-second counter', () => { fpsBox.hidden = !fpsBox.hidden; if (!fpsBox.hidden) fpsLoop(); return fpsBox.hidden ? 'FPS counter off.' : 'FPS counter on.'; });
  add('screen', 'whoami', 'whoami', 'Show your admin account', () => `👑 ${(window.profile && (profile.username || profile.name)) || 'admin'} · admin`);
  add('screen', 'clear cls', 'clear', 'Clear this console', () => { log.innerHTML = ''; return ''; });
  add('screen', 'help', 'help [group]', 'List commands', (arg) => help(arg));

  const GROUPS = { money: '💰 Money & items', cars: '🚗 Cars', player: '🧍 Player', police: '🚓 Police & weapons', world: '🌍 World', screen: '🎥 Screen & tools' };
  function help(arg) {
    const g = String(arg || '').toLowerCase().trim();
    const grp = Object.keys(GROUPS).find((k) => k === g || GROUPS[k].toLowerCase().includes(g));
    if (g && grp) return GROUPS[grp] + '\n' + CMDS.filter((c) => c.group === grp).map((c) => `sudo ${c.usage} · ${c.desc}`).join('\n');
    return `${CMDS.length} commands. Type sudo help <group> for details.\n` + Object.entries(GROUPS).map(([k, n]) => `${n}: ${CMDS.filter((c) => c.group === k).map((c) => c.names[0]).join(', ')}`).join('\n');
  }

  async function run(line) {
    if (!isAdmin()) return 'Only the admin account can use sudo.';
    const [w0, cmd, ...rest] = String(line).trim().split(/\s+/);
    if ((w0 || '').toLowerCase() !== 'sudo') return 'Commands start with sudo. Type sudo help.';
    let c = (cmd || 'help').toLowerCase(), arg = rest.join(' ');
    if (c === 'lsp' && /^cars?$/i.test(arg)) { c = 'lspcar'; arg = ''; } // "sudo lsp car"
    const k = CMDS.find((x) => x.names.includes(c));
    if (!k) return `Unknown command "${c}". Type sudo help.`;
    return k.fn(arg);
  }
  async function exec(line) {
    let msg; try { msg = await run(line); } catch (e) { msg = '⚠️ ' + (e.message || 'That failed.'); }
    if (msg) toast(msg.split('\n')[0] + (msg.includes('\n') ? ' (more in the >_ sudo console)' : ''), 4000);
    if (msg && msg.includes('\n') && box.hidden && isAdmin()) { box.hidden = false; addLog(msg); }
    return msg;
  }
  window.LSPAdmin = { run: exec, isAdmin, count: () => CMDS.length };

  /* ---------- on-screen bits ---------- */
  const css = document.createElement('style');
  css.textContent = '#adm-btn{position:fixed;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:9000;background:#16203d;color:#ffb31a;border:2px solid #ffb31a;border-radius:12px;padding:6px 10px;font:700 13px ui-monospace,monospace;cursor:pointer}#adm-box{position:fixed;right:12px;bottom:calc(56px + env(safe-area-inset-bottom,0px));z-index:9001;width:min(480px,calc(100vw - 24px));background:#0d1426;border:2px solid #ffb31a;border-radius:12px;padding:10px;color:#e7ecf7;font:13px ui-monospace,monospace;box-shadow:0 10px 40px #0008}#adm-box input{width:100%;box-sizing:border-box;background:#16203d;color:#fff;border:1px solid #36456e;border-radius:8px;padding:8px;font:inherit}#adm-log{max-height:260px;overflow:auto;margin-bottom:8px;white-space:pre-wrap}#adm-log div{padding:2px 0;border-bottom:1px dashed #22305a}#adm-fps{position:fixed;left:12px;top:calc(60px + env(safe-area-inset-top,0px));z-index:9000;background:#000a;color:#7dff9a;font:700 13px ui-monospace,monospace;padding:4px 8px;border-radius:8px;pointer-events:none}#adm-banner{position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:9002;background:linear-gradient(90deg,#16203dee,#2a1a4aee);color:#ffd36b;border:2px solid #ffb31a;border-radius:14px;padding:14px 26px;font:800 clamp(18px,3vw,34px) system-ui;text-align:center;max-width:80vw;pointer-events:none;box-shadow:0 10px 50px #000a}';
  document.head.appendChild(css);
  const hudStyle = document.createElement('style'); document.head.appendChild(hudStyle);
  const fpsBox = document.createElement('div'); fpsBox.id = 'adm-fps'; fpsBox.hidden = true; document.body.appendChild(fpsBox);
  let fpsN = 0, fpsT = 0, fpsOn = false;
  function fpsLoop() { if (fpsOn) return; fpsOn = true; const f = (t) => { if (fpsBox.hidden) { fpsOn = false; return; } fpsN++; if (t - fpsT > 500) { fpsBox.textContent = Math.round((fpsN * 1000) / (t - fpsT)) + ' FPS'; fpsN = 0; fpsT = t; } requestAnimationFrame(f); }; requestAnimationFrame(f); }
  let bannerT = 0;
  function banner(t) { let b = document.getElementById('adm-banner'); if (!b) { b = document.createElement('div'); b.id = 'adm-banner'; document.body.appendChild(b); } b.textContent = '📢 ' + t; b.hidden = false; clearTimeout(bannerT); bannerT = setTimeout(() => (b.hidden = true), 6000); }

  const btn = document.createElement('button'); btn.id = 'adm-btn'; btn.textContent = '>_ sudo'; btn.hidden = true; btn.title = 'Admin console';
  const box = document.createElement('div'); box.id = 'adm-box'; box.hidden = true;
  box.innerHTML = '<div id="adm-log"><div>Admin console. Type help to see all commands.</div></div><form id="adm-f"><input id="adm-in" autocomplete="off" spellcheck="false" placeholder="sudo lspcar"></form>';
  document.body.append(btn, box);
  const inp = box.querySelector('#adm-in'), log = box.querySelector('#adm-log');
  const addLog = (s) => { const d = document.createElement('div'); d.textContent = s; log.appendChild(d); log.scrollTop = 1e9; };
  btn.onclick = () => { box.hidden = !box.hidden; if (!box.hidden) inp.focus(); };
  box.querySelector('#adm-f').onsubmit = async (e) => {
    e.preventDefault(); const t = inp.value.trim(); if (!t) return; inp.value = '';
    const line = /^sudo\b/i.test(t) ? t : 'sudo ' + t;
    addLog('> ' + line); let msg; try { msg = await run(line); } catch (er) { msg = '⚠️ ' + (er.message || 'That failed.'); } if (msg) addLog(msg);
  };
  // keys typed in the console must not drive the car
  ['keydown', 'keyup'].forEach((ev) => box.addEventListener(ev, (e) => e.stopPropagation()));
  setInterval(() => {
    const a = isAdmin(); btn.hidden = !a || !!ON.nohud;
    if (!a) { box.hidden = true; window.LSPG_FLY = false; window.LSPG_JUMP = false; window.LSPG_SPEED = 1; window.LSPG_SLOWMO = 1; window.LSPG_FOV = 0; for (const k in ON) delete ON[k]; hudStyle.textContent = ''; }
  }, 1000);
})();
