// Dawnline Angler — game rules and state: casting, bites, the tension fight, catches,
// the day cycle, weather, the shop, the species log, medals and saving. Rendering lives in render.js.
import {
  SPECIES, SPOTS, RODS, LINES, BAITS, MEDALS, WEATHERS,
  DAY_SECONDS, speciesById, rodById, lineById, baitById,
} from './data.js';

export const VIEW = { width: 1280, height: 720, waterY: 332, shoreX: 300, anglerX: 168 };
const RARITY_WEIGHT = [100, 55, 22, 7, 2];
const SAVE_KEY = 'dawnline-angler-save-v1';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class World {
  constructor(rng = Math.random) {
    this.rng = rng;
    this.phase = 'title';
    this.logOpen = false;
    this.shopOpen = false;
    this.helpOpen = false;
    this.paused = false;
    this.shopTab = 'rods';
    this.time = 0;
    this.events = [];
    this.particles = [];
    this.shake = 0;
    this.message = { text: '', timer: 0, color: '#ffffff' };
    this.resetProgress();
    this.newDay(true);
  }

  resetProgress() {
    this.day = 1;
    this.coins = 40;
    this.lifetimeCoins = 0;
    this.creel = [];
    this.log = {};
    this.owned = { rods: { twig: true }, lines: { basic: true }, baits: { worm: true }, spots: [true, false, false, false] };
    this.equipped = { rod: 'twig', line: 'basic', bait: 'worm' };
    this.spot = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.totalCaught = 0;
    this.bestKg = 0;
    this.caughtLegendary = false;
    this.caughtGolden = false;
    this.bestDayCoins = 0;
    this.medalsEarned = {};
  }

  newDay(first = false) {
    this.dayT = 0.02;
    this.weather = WEATHERS[Math.floor(this.rng() * WEATHERS.length)];
    this.weatherTimer = 70 + this.rng() * 60;
    this.dayCatchCount = 0;
    this.dayCoinsEarned = 0;
    this.dayBest = null;
    this.medalsToday = [];
    this.phase = first ? 'title' : 'idle';
    this.bobber = { x: 0, y: 0, vx: 0, vy: 0, landed: false, dip: 0 };
    this.shadow = null;
    this.fight = null;
    this.caughtCard = null;
    this.power = 0;
    this.powerDir = 1;
    this.aim = 0.5;
    if (!first) this.say(`Day ${this.day} — ${this.weather.name}. The water is waiting.`, '#ffe9b0');
  }

  // ---------- helpers ----------
  rod() { return rodById(this.equipped.rod); }
  line() { return lineById(this.equipped.line); }
  bait() { return baitById(this.equipped.bait); }
  spotData() { return SPOTS[this.spot]; }
  clockHour() { return 6 + this.dayT * 13; }
  isGoldenHour() { return this.dayT > 0.82; }
  isDawn() { return this.dayT < 0.18; }
  isDusk() { return this.dayT > 0.78; }
  speciesCount() { return Object.keys(this.log).length; }
  creelValue() { return this.creel.reduce((sum, f) => sum + f.value, 0); }
  comboMult() { return 1 + Math.min(this.streak, 10) * 0.1; }
  emit(name) { this.events.push(name); }
  say(text, color = '#ffffff') { this.message = { text, timer: 4, color }; }

  stats() {
    return {
      totalCaught: this.totalCaught,
      speciesCount: this.speciesCount(),
      bestKg: this.bestKg,
      caughtLegendary: this.caughtLegendary,
      caughtGolden: this.caughtGolden,
      bestDayCoins: Math.max(this.bestDayCoins, this.dayCoinsEarned + this.creelValue()),
      bestStreak: this.bestStreak,
    };
  }

  checkMedals() {
    const s = this.stats();
    for (const medal of MEDALS) {
      if (!this.medalsEarned[medal.id] && medal.test(s)) {
        this.medalsEarned[medal.id] = true;
        this.medalsToday.push(medal);
        this.emit('medal');
        this.say(`Medal earned: ${medal.name}!`, '#ffd94d');
      }
    }
  }

  // ---------- flow ----------
  startGame() {
    if (this.phase === 'title') {
      this.phase = 'idle';
      this.say('Hold Space or mouse to charge a cast. Release to throw!', '#ffffff');
      this.emit('click');
    }
  }

  beginCharge() {
    if (this.phase !== 'idle' || this.anyOverlay()) return;
    this.phase = 'charge';
    this.power = 0;
    this.powerDir = 1;
  }

  releaseCast() {
    if (this.phase !== 'charge') return;
    const dist = 190 + this.power * 640;
    const targetX = VIEW.shoreX + dist;
    this.bobber = { x: VIEW.anglerX + 70, y: VIEW.waterY - 86, vx: 0, vy: 0, landed: false, dip: 0 };
    const flight = 0.85;
    this.bobber.vx = (targetX - this.bobber.x) / flight;
    this.bobber.vy = -(330 + this.power * 130);
    this.castDist = dist;
    this.phase = 'fly';
    this.emit('cast');
  }

  landBobber() {
    this.bobber.landed = true;
    this.bobber.y = VIEW.waterY;
    this.phase = 'wait';
    this.emit('plop');
    this.spawnSplash(this.bobber.x, VIEW.waterY, 10, false);
    this.scheduleFish();
  }

  scheduleFish() {
    const timeMult = this.isDawn() || this.isDusk() ? 1.3 : 1;
    const rate = this.spotData().biteRate * this.bait().biteMult * this.weather.biteMult * timeMult;
    const wait = (3.2 + this.rng() * 5.5) / rate;
    const fromLeft = this.rng() < 0.5;
    this.shadow = {
      x: fromLeft ? VIEW.shoreX + 30 : VIEW.width - 40,
      y: VIEW.waterY + 90 + this.rng() * 170,
      targetX: this.bobber.x,
      arriveIn: wait,
      nibblesLeft: 1 + Math.floor(this.rng() * 3),
      nibbleTimer: wait * 0.55,
      species: this.pickSpecies(),
      wobble: this.rng() * 10,
    };
  }

  pickSpecies() {
    const pool = SPECIES.filter((s) => s.spot === this.spot);
    let total = 0;
    const weights = pool.map((s) => {
      let w = RARITY_WEIGHT[s.rarity];
      if (s.bait === this.equipped.bait) w *= 3;
      if (s.time === 'dawn' && this.isDawn()) w *= 2.2;
      if (s.time === 'dusk' && this.isDusk()) w *= 2.2;
      if (this.isGoldenHour() && s.rarity >= 2) w *= 2.6;
      w *= 1 + this.bait().rareBoost * s.rarity;
      total += w;
      return w;
    });
    let roll = this.rng() * total;
    for (let i = 0; i < pool.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return pool[i];
    }
    return pool[0];
  }

  rollFish(species) {
    const r = this.rng();
    const skew = Math.pow(r, 1.6);
    let kg = species.minKg + (species.maxKg - species.minKg) * skew;
    if (r > 0.965) kg = species.maxKg * (0.9 + this.rng() * 0.1); // trophy roll
    kg = Math.round(kg * 100) / 100;
    const cm = Math.round(16 + Math.cbrt(kg) * 27 * (species.shape / 3));
    const value = Math.max(1, Math.round(species.perKg * kg * (1 + species.rarity * 0.4) * this.comboMult()));
    return { speciesId: species.id, kg, cm, value };
  }

  startBite() {
    this.phase = 'bite';
    this.biteWindow = this.shadow.species.rarity >= 3 ? 0.78 : 1.05;
    this.bobber.dip = 1;
    this.emit('bite');
    this.spawnSplash(this.bobber.x, VIEW.waterY, 14, false);
  }

  pressAction() {
    if (this.phase === 'title') { this.startGame(); return; }
    if (this.phase === 'bite') { this.hookFish(); return; }
    if (this.phase === 'wait') {
      // Struck too early: the fish bolts.
      this.emit('escape');
      this.say('Too soon — it felt the tug and bolted!', '#ffb3a0');
      this.shadow = null;
      this.phase = 'idle';
      return;
    }
    if (this.phase === 'caught') { this.dismissCatch(); return; }
    if (this.phase === 'dayend') { this.nextDay(); return; }
  }

  hookFish() {
    const species = this.shadow.species;
    const fish = this.rollFish(species);
    this.phase = 'fight';
    this.emit('hook');
    this.fight = {
      fish,
      species,
      dist: this.castDist,
      maxDist: this.castDist,
      tension: 18,
      snapMeter: 0,
      stamina: 100,
      state: 'calm',
      stateTimer: 1.6 + this.rng() * 1.6,
      pullDir: 0,
      pullTimer: 2,
      leapT: 0,
      fishX: this.bobber.x,
      fishY: VIEW.waterY + 60,
      fightTime: 0,
      warned: false,
    };
    this.shadow = null;
    this.say(`Hooked! A ${species.name} — keep the tension in the green!`, '#ffe9b0');
  }

  landFish() {
    const { fish, species } = this.fight;
    this.fight = null;
    this.phase = 'caught';
    this.creel.push(fish);
    this.dayCatchCount += 1;
    this.totalCaught += 1;
    this.streak += 1;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    this.bestKg = Math.max(this.bestKg, fish.kg);
    if (species.rarity === 4) this.caughtLegendary = true;
    if (this.isGoldenHour()) this.caughtGolden = true;
    if (!this.dayBest || fish.value > this.dayBest.value) this.dayBest = fish;
    const entry = this.log[species.id];
    const isNew = !entry;
    const isBest = !entry || fish.kg > entry.bestKg;
    this.log[species.id] = { count: (entry?.count || 0) + 1, bestKg: Math.max(entry?.bestKg || 0, fish.kg) };
    this.caughtCard = { fish, species, isNew, isBest, timer: 4.5, combo: this.comboMult() };
    this.emit(species.rarity >= 3 ? 'catchBig' : 'catch');
    this.spawnSplash(VIEW.shoreX + 30, VIEW.waterY, 26, true);
    this.spawnSparkles(VIEW.shoreX + 60, VIEW.waterY - 60, species.rarity >= 2 ? 22 : 10);
    this.shake = Math.max(this.shake, fish.kg > 6 ? 7 : 3);
    this.checkMedals();
    this.save();
  }

  dismissCatch() {
    this.caughtCard = null;
    this.phase = 'idle';
    if (this.dayT >= 1) this.endDay();
  }

  loseFish(reason) {
    this.fight = null;
    this.phase = 'idle';
    this.streak = 0;
    if (reason === 'snap') {
      this.emit('snap');
      this.say('SNAP! The line gave way. Ease off when it surges!', '#ff9d8a');
      this.shake = Math.max(this.shake, 5);
    } else {
      this.emit('escape');
      this.say('It slipped the hook and vanished into the deep…', '#ffb3a0');
    }
    if (this.dayT >= 1) this.endDay();
  }

  endDay() {
    const haul = this.creelValue();
    const haulList = [...this.creel];
    this.coins += haul;
    this.lifetimeCoins += haul;
    this.dayCoinsEarned += haul;
    this.creel = [];
    this.bestDayCoins = Math.max(this.bestDayCoins, this.dayCoinsEarned);
    this.checkMedals();
    this.daySummary = {
      day: this.day,
      catches: this.dayCatchCount,
      haul,
      haulList,
      best: this.dayBest,
      medals: [...this.medalsToday],
      coins: this.coins,
      speciesCount: this.speciesCount(),
    };
    this.phase = 'dayend';
    this.emit('dayend');
    this.save();
  }

  nextDay() {
    this.day += 1;
    this.newDay();
    this.emit('click');
    this.save();
  }

  // ---------- shop ----------
  sellCreel() {
    if (this.creel.length === 0) { this.emit('deny'); return; }
    const value = this.creelValue();
    this.coins += value;
    this.lifetimeCoins += value;
    this.dayCoinsEarned += value;
    this.creel = [];
    this.emit('coin');
    this.say(`Sold the creel for ${value} coins.`, '#ffe9b0');
    this.checkMedals();
    this.save();
  }

  buy(kind, id) {
    const table = { rods: RODS, lines: LINES, baits: BAITS }[kind];
    const item = table.find((i) => i.id === id);
    if (!item) return;
    if (this.owned[kind][id]) {
      this.equipped[{ rods: 'rod', lines: 'line', baits: 'bait' }[kind]] = id;
      this.emit('click');
      this.save();
      return;
    }
    if (this.coins < item.price) { this.emit('deny'); this.say('Not enough coins yet — sell some fish!', '#ffb3a0'); return; }
    this.coins -= item.price;
    this.owned[kind][id] = true;
    this.equipped[{ rods: 'rod', lines: 'line', baits: 'bait' }[kind]] = id;
    this.emit('buy');
    this.say(`${item.name} equipped!`, '#ffe9b0');
    this.save();
  }

  unlockSpot(index) {
    if (this.owned.spots[index]) { this.spot = index; this.emit('click'); this.save(); return; }
    const cost = SPOTS[index].unlockCost;
    if (this.coins < cost) { this.emit('deny'); this.say(`${SPOTS[index].name} needs ${cost} coins to unlock.`, '#ffb3a0'); return; }
    this.coins -= cost;
    this.owned.spots[index] = true;
    this.spot = index;
    this.emit('buy');
    this.say(`Welcome to ${SPOTS[index].name}!`, '#ffe9b0');
    this.save();
  }

  selectSpot(index) {
    if (this.phase === 'fight' || this.phase === 'bite') return;
    if (!this.owned.spots[index]) { this.unlockSpot(index); return; }
    this.spot = index;
    this.phase = 'idle';
    this.shadow = null;
    this.emit('click');
    this.say(SPOTS[index].blurb, '#d9f2ff');
    this.save();
  }

  anyOverlay() { return this.logOpen || this.shopOpen || this.helpOpen || this.paused; }

  // ---------- particles ----------
  spawnSplash(x, y, count, big) {
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (this.rng() - 0.5) * 1.5;
      const speed = (big ? 130 : 80) + this.rng() * 160;
      this.particles.push({
        x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
        life: 0, maxLife: 0.45 + this.rng() * 0.5, size: 2 + this.rng() * (big ? 4 : 3),
        type: 'drop', color: '#dff6ff',
      });
    }
    this.particles.push({ x, y, vx: 0, vy: 0, life: 0, maxLife: 0.8, size: big ? 46 : 26, type: 'ring', color: '#ffffff' });
  }

  spawnSparkles(x, y, count) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (this.rng() - 0.5) * 130, y: y + (this.rng() - 0.5) * 90,
        vx: (this.rng() - 0.5) * 30, vy: -20 - this.rng() * 40,
        life: 0, maxLife: 0.7 + this.rng() * 0.8, size: 2 + this.rng() * 3,
        type: 'spark', color: '#ffd94d',
      });
    }
  }

  // ---------- update ----------
  update(dt, input) {
    this.time += dt;
    if (this.message.timer > 0) this.message.timer -= dt;
    this.shake = Math.max(0, this.shake - dt * 14);
    for (const p of this.particles) {
      p.life += dt;
      if (p.type === 'drop') p.vy += 520 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.particles = this.particles.filter((p) => p.life < p.maxLife);
    if (this.paused || this.phase === 'title' || this.phase === 'dayend') return;

    // The day rolls on except while a catch card is being admired.
    if (this.phase !== 'caught') {
      this.dayT = Math.min(1, this.dayT + dt / DAY_SECONDS);
      this.weatherTimer -= dt;
      if (this.weatherTimer <= 0) {
        this.weather = WEATHERS[Math.floor(this.rng() * WEATHERS.length)];
        this.weatherTimer = 70 + this.rng() * 60;
        this.say(`The weather turns ${this.weather.name.toLowerCase()}.`, '#d9f2ff');
      }
    }

    if (this.phase === 'idle' && this.dayT >= 1) { this.endDay(); return; }

    if (this.phase === 'charge') {
      this.power += this.powerDir * dt * 1.15;
      if (this.power >= 1) { this.power = 1; this.powerDir = -1; }
      if (this.power <= 0) { this.power = 0; this.powerDir = 1; }
    } else if (this.phase === 'fly') {
      const b = this.bobber;
      b.vy += 640 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y >= VIEW.waterY && b.vy > 0) this.landBobber();
    } else if (this.phase === 'wait') {
      this.updateWait(dt);
    } else if (this.phase === 'bite') {
      this.bobber.dip = Math.max(0.4, this.bobber.dip - dt * 0.4);
      this.biteWindow -= dt;
      if (this.biteWindow <= 0) {
        this.emit('escape');
        this.say('It spat the hook… watch for the dip and strike!', '#ffb3a0');
        this.shadow = null;
        this.phase = 'idle';
      }
    } else if (this.phase === 'fight') {
      this.updateFight(dt, input);
    } else if (this.phase === 'caught') {
      this.caughtCard.timer -= dt;
      if (this.caughtCard.timer <= 0) this.dismissCatch();
    }
  }

  updateWait(dt) {
    const s = this.shadow;
    if (!s) return;
    s.wobble += dt * 3;
    s.arriveIn -= dt;
    const speed = 130 * dt;
    const dx = s.targetX - s.x;
    if (Math.abs(dx) > 4) s.x += Math.sign(dx) * Math.min(Math.abs(dx), speed);
    s.y += Math.sin(s.wobble) * 12 * dt;
    s.y = Math.max(VIEW.waterY + 40, Math.min(VIEW.height - 60, s.y));
    this.bobber.dip = Math.max(0, this.bobber.dip - dt * 3);
    if (s.nibblesLeft > 0) {
      s.nibbleTimer -= dt;
      if (s.nibbleTimer <= 0 && Math.abs(dx) < 60) {
        s.nibblesLeft -= 1;
        s.nibbleTimer = 0.5 + this.rng() * 0.8;
        this.bobber.dip = 0.55;
        this.emit('nibble');
        this.spawnSplash(this.bobber.x, VIEW.waterY, 3, false);
      }
    }
    if (s.arriveIn <= 0 && Math.abs(dx) < 26) this.startBite();
    else if (s.arriveIn <= -4) { s.arriveIn = 0.2; } // never stall forever
  }

  updateFight(dt, input) {
    const f = this.fight;
    const rod = this.rod();
    const line = this.line();
    f.fightTime += dt;
    f.stateTimer -= dt;
    f.pullTimer -= dt;
    if (f.pullTimer <= 0) {
      f.pullTimer = 2.4 + this.rng() * 2.6;
      f.pullDir = [-1, 0, 1, -1, 1][Math.floor(this.rng() * 5)];
    }

    // Fish behaviour cycle: calm -> surge warning -> surge -> (maybe leap) -> calm. Stamina 0 -> tired.
    if (f.state === 'calm' && f.stateTimer <= 0) {
      f.state = 'surgeWarn';
      f.stateTimer = 0.65;
      f.warned = true;
    } else if (f.state === 'surgeWarn' && f.stateTimer <= 0) {
      f.state = 'surge';
      f.stateTimer = 1.1 + this.rng() * 1.1;
      this.emit('splash');
      this.spawnSplash(f.fishX, VIEW.waterY, 12, false);
    } else if (f.state === 'surge' && f.stateTimer <= 0) {
      if (this.rng() < 0.38) {
        f.state = 'leap';
        f.stateTimer = 0.95;
        f.leapT = 0;
        this.emit('leap');
        this.shake = Math.max(this.shake, 4);
      } else {
        f.state = 'calm';
        f.stateTimer = 1.8 + this.rng() * 2.2;
      }
    } else if (f.state === 'leap') {
      f.leapT += dt / 0.95;
      f.tension += 20 * dt;
      if (f.stateTimer <= 0) {
        f.state = 'calm';
        f.stateTimer = 1.6 + this.rng() * 2;
        this.spawnSplash(f.fishX, VIEW.waterY, 18, true);
        this.emit('splashBig');
      }
    } else if (f.state === 'tired' && f.stateTimer <= 0) {
      f.state = 'calm';
      f.stateTimer = 2;
      f.stamina = 38;
    }
    if (f.stamina <= 0 && f.state !== 'tired') {
      f.state = 'tired';
      f.stateTimer = 3.6;
      this.say('It is tiring — reel now, steady and smooth!', '#b8ffc9');
    }

    const steer = input.steer || 0;
    let steerFactor = 1;
    if (f.pullDir !== 0 && steer === f.pullDir) steerFactor = 0.6;
    else if (f.pullDir !== 0 && steer === -f.pullDir) steerFactor = 1.5;

    const stateMult = f.state === 'surge' ? 2.4 : f.state === 'tired' ? 0.5 : f.state === 'leap' ? 1.3 : 1;
    if (input.reelHeld) {
      const gain = rod.reelSpeed * (f.state === 'surge' ? 0.22 : f.state === 'tired' ? 1.25 : 1);
      f.dist -= gain * dt;
      f.tension += (13 + f.species.fight * 15) * stateMult * steerFactor * dt;
      if (f.tension < rod.maxTension * 0.9) f.stamina -= dt * (5 + (f.tension / rod.maxTension) * 11);
      this.emit('reel');
      if (f.tension > rod.maxTension * 0.72) this.emit('creak');
    } else {
      f.tension -= 30 * dt;
      if (f.state === 'surge') f.dist += f.species.fight * 26 * dt;
      else if (f.state === 'calm') f.dist += f.species.fight * 4 * dt;
      f.stamina = Math.min(100, f.stamina + dt * 1.6);
    }
    f.tension = Math.max(0, Math.min(150, f.tension));

    if (f.tension > rod.maxTension) f.snapMeter += dt / line.snapGrace;
    else f.snapMeter = Math.max(0, f.snapMeter - dt * 1.6);

    f.fishX = VIEW.shoreX + Math.max(0, f.dist);
    f.fishY = VIEW.waterY + 46 + Math.sin(this.time * 2.2) * 14 + (f.state === 'surge' ? 16 : 0);

    if (f.snapMeter >= 1) { this.loseFish('snap'); return; }
    if (f.dist > f.maxDist + 150) { this.loseFish('escape'); return; }
    if (f.dist <= 0) { this.landFish(); return; }
  }

  // ---------- save ----------
  save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        day: this.day, coins: this.coins, lifetimeCoins: this.lifetimeCoins,
        log: this.log, owned: this.owned, equipped: this.equipped, spot: this.spot,
        totalCaught: this.totalCaught, bestKg: this.bestKg, bestStreak: this.bestStreak,
        caughtLegendary: this.caughtLegendary, caughtGolden: this.caughtGolden,
        bestDayCoins: this.bestDayCoins, medalsEarned: this.medalsEarned,
      }));
    } catch { /* storage unavailable: play on without saving */ }
  }

  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const s = JSON.parse(raw);
      Object.assign(this, {
        day: s.day ?? 1, coins: s.coins ?? 40, lifetimeCoins: s.lifetimeCoins ?? 0,
        log: s.log ?? {}, owned: s.owned ?? this.owned, equipped: s.equipped ?? this.equipped,
        spot: s.spot ?? 0, totalCaught: s.totalCaught ?? 0, bestKg: s.bestKg ?? 0,
        bestStreak: s.bestStreak ?? 0, caughtLegendary: !!s.caughtLegendary,
        caughtGolden: !!s.caughtGolden, bestDayCoins: s.bestDayCoins ?? 0,
        medalsEarned: s.medalsEarned ?? {},
      });
      return true;
    } catch { return false; }
  }

  // ---------- screenshot staging helpers (used by ?shot= scenes in main.js) ----------
  debugGiveProgress() {
    this.coins = 2840;
    this.lifetimeCoins = 6120;
    this.day = 7;
    this.totalCaught = 63;
    this.bestStreak = 6;
    this.bestKg = 11.4;
    this.caughtGolden = true;
    this.owned.spots = [true, true, true, true];
    this.owned.rods = { twig: true, bamboo: true, carbon: true, pro: true };
    this.owned.lines = { basic: true, braid: true, fluoro: true };
    this.owned.baits = { worm: true, corn: true, spinner: true, glowlure: true, goldminnow: true };
    this.equipped = { rod: 'pro', line: 'fluoro', bait: 'goldminnow' };
    const logged = ['sunbleak', 'mudgill', 'pondperch', 'lilycarp', 'goldenkoi', 'silverdace', 'reedtrout', 'pikelet', 'barbel', 'glassperch', 'azuresun', 'mirrorpike', 'deepbream', 'sardine', 'mackerel', 'snapper', 'lantern'];
    for (const id of logged) {
      const sp = speciesById(id);
      this.log[id] = { count: 1 + Math.floor(this.rng() * 6), bestKg: Math.round((sp.minKg + (sp.maxKg - sp.minKg) * (0.4 + this.rng() * 0.5)) * 100) / 100 };
    }
    this.checkMedals();
    this.medalsToday = [];
  }

  debugFight(speciesId, kg, opts = {}) {
    const species = speciesById(speciesId);
    this.phase = 'fight';
    this.castDist = opts.dist ?? 430;
    const cm = Math.round(16 + Math.cbrt(kg) * 27 * (species.shape / 3));
    const value = Math.max(1, Math.round(species.perKg * kg * (1 + species.rarity * 0.4) * 1.4));
    this.fight = {
      fish: { speciesId, kg, cm, value },
      species,
      dist: this.castDist,
      maxDist: this.castDist + 120,
      tension: opts.tension ?? 78,
      snapMeter: opts.snapMeter ?? 0.25,
      stamina: opts.stamina ?? 46,
      state: opts.state ?? 'leap',
      stateTimer: 9,
      pullDir: opts.pullDir ?? 1,
      pullTimer: 9,
      leapT: opts.leapT ?? 0.45,
      fishX: VIEW.shoreX + this.castDist,
      fishY: VIEW.waterY + 46,
      fightTime: 12,
      warned: true,
    };
    this.streak = 4;
    this.bobber = { x: this.fight.fishX, y: VIEW.waterY, vx: 0, vy: 0, landed: true, dip: 0 };
  }

  debugCatch(speciesId, kg) {
    const species = speciesById(speciesId);
    this.debugFight(speciesId, kg, { dist: 2 });
    this.landFish();
    this.caughtCard.timer = 999;
    this.caughtCard.isNew = true;
  }
}
