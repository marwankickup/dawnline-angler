// Dawnline Angler — content data: every species, spot, gear item, medal and weather the game knows.
// Counts the entry advertises: 24 species, 4 spots, 15 gear items (5 rods, 4 lines, 6 baits), 12 medals.

export const RARITY_NAMES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLORS = ['#9fb7c9', '#7fd08a', '#5ab0ff', '#c07dff', '#ffb52e'];

// pattern: 'plain' | 'stripes' | 'spots' | 'bands'. shape: body length/height ratio (higher = sleeker).
// bait: the bait id this species loves (bite weight x3 when equipped). time: 'dawn' | 'dusk' | 'any' bonus window.
export const SPECIES = [
  // ---- Willow Pond ----
  { id: 'sunbleak', name: 'Sunbleak Minnow', spot: 0, rarity: 0, minKg: 0.05, maxKg: 0.4, perKg: 22, fight: 0.4, pattern: 'plain', shape: 3.4, bait: 'worm', time: 'any', colors: { body: '#d9c26a', belly: '#f4ead0', fin: '#b89b3e', mark: '#8a6d1f' } },
  { id: 'mudgill', name: 'Mudgill', spot: 0, rarity: 0, minKg: 0.2, maxKg: 1.2, perKg: 16, fight: 0.55, pattern: 'spots', shape: 2.6, bait: 'corn', time: 'any', colors: { body: '#7a6a4f', belly: '#cbbfa3', fin: '#5d4f38', mark: '#463a28' } },
  { id: 'pondperch', name: 'Pond Perch', spot: 0, rarity: 1, minKg: 0.3, maxKg: 1.8, perKg: 26, fight: 0.8, pattern: 'bands', shape: 2.4, bait: 'spinner', time: 'dawn', colors: { body: '#6fae5a', belly: '#eef3c8', fin: '#e08a3c', mark: '#2f5d2a' } },
  { id: 'lilycarp', name: 'Lily Carp', spot: 0, rarity: 1, minKg: 0.8, maxKg: 4.5, perKg: 20, fight: 1.0, pattern: 'plain', shape: 2.2, bait: 'corn', time: 'any', colors: { body: '#c98a4b', belly: '#f6e3c2', fin: '#a56a30', mark: '#7d4f1e' } },
  { id: 'goldenkoi', name: 'Golden Koi', spot: 0, rarity: 3, minKg: 1.0, maxKg: 6.0, perKg: 90, fight: 1.3, pattern: 'spots', shape: 2.5, bait: 'goldminnow', time: 'dusk', colors: { body: '#f2a81d', belly: '#ffe9b0', fin: '#d97c06', mark: '#fff3d6' } },
  { id: 'mossback', name: 'Old Mossback', spot: 0, rarity: 4, minKg: 4.0, maxKg: 14.0, perKg: 160, fight: 1.9, pattern: 'spots', shape: 1.9, bait: 'dragonfly', time: 'dawn', colors: { body: '#4e6b3a', belly: '#b9c48f', fin: '#38502a', mark: '#22331a' } },
  // ---- Reed River ----
  { id: 'silverdace', name: 'Silver Dace', spot: 1, rarity: 0, minKg: 0.1, maxKg: 0.7, perKg: 24, fight: 0.5, pattern: 'plain', shape: 3.6, bait: 'worm', time: 'any', colors: { body: '#c7d3dd', belly: '#f2f7fb', fin: '#93a9ba', mark: '#6d8698' } },
  { id: 'reedtrout', name: 'Reed Trout', spot: 1, rarity: 1, minKg: 0.4, maxKg: 2.6, perKg: 34, fight: 1.1, pattern: 'spots', shape: 3.0, bait: 'dragonfly', time: 'dawn', colors: { body: '#8a9a5b', belly: '#f0e6c8', fin: '#c96f4a', mark: '#3c4a26' } },
  { id: 'pikelet', name: 'Pikelet', spot: 1, rarity: 1, minKg: 0.5, maxKg: 3.2, perKg: 30, fight: 1.2, pattern: 'spots', shape: 3.8, bait: 'spinner', time: 'any', colors: { body: '#5f7d4a', belly: '#dde5bd', fin: '#425c33', mark: '#d7e6a8' } },
  { id: 'barbel', name: 'River Barbel', spot: 1, rarity: 2, minKg: 1.2, maxKg: 6.5, perKg: 38, fight: 1.35, pattern: 'plain', shape: 3.1, bait: 'worm', time: 'dusk', colors: { body: '#a08b62', belly: '#e8dcbc', fin: '#7d6c48', mark: '#5d4f32' } },
  { id: 'ambersalmon', name: 'Amber Salmon', spot: 1, rarity: 3, minKg: 2.0, maxKg: 9.0, perKg: 95, fight: 1.7, pattern: 'spots', shape: 3.2, bait: 'goldminnow', time: 'dawn', colors: { body: '#d98a4e', belly: '#fbe8cf', fin: '#b45f2e', mark: '#7d3f1c' } },
  { id: 'ghostcat', name: 'Ghost Catfish', spot: 1, rarity: 4, minKg: 5.0, maxKg: 20.0, perKg: 150, fight: 2.1, pattern: 'plain', shape: 3.4, bait: 'glowlure', time: 'dusk', colors: { body: '#cfd6e8', belly: '#f4f7ff', fin: '#9aa7c4', mark: '#7787a8' } },
  // ---- Mirror Lake ----
  { id: 'glassperch', name: 'Glass Perch', spot: 2, rarity: 0, minKg: 0.15, maxKg: 0.9, perKg: 28, fight: 0.6, pattern: 'bands', shape: 2.5, bait: 'worm', time: 'any', colors: { body: '#a8d8e8', belly: '#eafcff', fin: '#6fb3cc', mark: '#3d7d99' } },
  { id: 'azuresun', name: 'Azure Sunfish', spot: 2, rarity: 1, minKg: 0.3, maxKg: 1.6, perKg: 36, fight: 0.85, pattern: 'stripes', shape: 1.7, bait: 'corn', time: 'any', colors: { body: '#3e7fc4', belly: '#ffd94d', fin: '#2c5f96', mark: '#173f66' } },
  { id: 'mirrorpike', name: 'Mirror Pike', spot: 2, rarity: 2, minKg: 1.5, maxKg: 8.0, perKg: 52, fight: 1.55, pattern: 'spots', shape: 3.9, bait: 'spinner', time: 'dawn', colors: { body: '#7fb2c9', belly: '#eef9ff', fin: '#4f8299', mark: '#2c5566' } },
  { id: 'deepbream', name: 'Deepwater Bream', spot: 2, rarity: 2, minKg: 1.0, maxKg: 5.5, perKg: 44, fight: 1.15, pattern: 'plain', shape: 2.0, bait: 'glowlure', time: 'any', colors: { body: '#5b6fae', belly: '#c9d4f2', fin: '#3f4f85', mark: '#2a3860' } },
  { id: 'crowntrout', name: 'Crown Trout', spot: 2, rarity: 3, minKg: 1.8, maxKg: 7.5, perKg: 110, fight: 1.8, pattern: 'spots', shape: 3.0, bait: 'dragonfly', time: 'dusk', colors: { body: '#b06ab8', belly: '#f6e3ff', fin: '#8a4494', mark: '#ffd94d' } },
  { id: 'mooneel', name: 'Moon Eel', spot: 2, rarity: 4, minKg: 3.0, maxKg: 12.0, perKg: 175, fight: 2.0, pattern: 'stripes', shape: 5.2, bait: 'glowlure', time: 'dusk', colors: { body: '#e8e4f5', belly: '#ffffff', fin: '#b8aee0', mark: '#8a7fd0' } },
  // ---- Ember Pier ----
  { id: 'sardine', name: 'Harbor Sardine', spot: 3, rarity: 0, minKg: 0.05, maxKg: 0.5, perKg: 30, fight: 0.45, pattern: 'plain', shape: 3.5, bait: 'worm', time: 'any', colors: { body: '#9fc4d8', belly: '#eef8ff', fin: '#6d9ab5', mark: '#4a738c' } },
  { id: 'mackerel', name: 'Ember Mackerel', spot: 3, rarity: 1, minKg: 0.4, maxKg: 2.2, perKg: 42, fight: 1.05, pattern: 'stripes', shape: 3.3, bait: 'spinner', time: 'any', colors: { body: '#3f8f7a', belly: '#e8f7ee', fin: '#2c6b5a', mark: '#e08a3c' } },
  { id: 'snapper', name: 'Coral Snapper', spot: 3, rarity: 2, minKg: 1.0, maxKg: 6.0, perKg: 58, fight: 1.4, pattern: 'plain', shape: 2.3, bait: 'goldminnow', time: 'dawn', colors: { body: '#e86a5a', belly: '#ffe3d9', fin: '#c44a3c', mark: '#8f2f24' } },
  { id: 'lantern', name: 'Lantern Fish', spot: 3, rarity: 2, minKg: 0.6, maxKg: 3.0, perKg: 66, fight: 1.2, pattern: 'spots', shape: 2.1, bait: 'glowlure', time: 'dusk', colors: { body: '#2e4a6b', belly: '#bfe8ff', fin: '#1d3249', mark: '#7df2ff' } },
  { id: 'crimsontuna', name: 'Crimson Tuna', spot: 3, rarity: 3, minKg: 4.0, maxKg: 18.0, perKg: 120, fight: 2.0, pattern: 'stripes', shape: 3.0, bait: 'goldminnow', time: 'any', colors: { body: '#b03a4a', belly: '#ffd9d9', fin: '#7d2836', mark: '#4a1620' } },
  { id: 'leviathan', name: 'Dawn Leviathan', spot: 3, rarity: 4, minKg: 10.0, maxKg: 40.0, perKg: 200, fight: 2.4, pattern: 'bands', shape: 3.6, bait: 'dragonfly', time: 'dawn', colors: { body: '#e8973c', belly: '#ffefc9', fin: '#c46a1d', mark: '#7d3f0d' } },
];

export const SPOTS = [
  { id: 'pond', name: 'Willow Pond', unlockCost: 0, biteRate: 1.0, blurb: 'Calm water under the old willow. Gentle fish, honest bites.' },
  { id: 'river', name: 'Reed River', unlockCost: 250, biteRate: 0.92, blurb: 'A quick current between the reeds. Trout hide in the shade.' },
  { id: 'lake', name: 'Mirror Lake', unlockCost: 1000, biteRate: 0.85, blurb: 'Still, deep and clear. Big shapes move far below.' },
  { id: 'pier', name: 'Ember Pier', unlockCost: 2500, biteRate: 0.8, blurb: 'Salt air and lantern light. The sea keeps its giants here.' },
];

// maxTension: tension ceiling before the snap meter starts; reelSpeed: distance per second while reeling.
export const RODS = [
  { id: 'twig', name: 'Twig Rod', price: 0, maxTension: 62, reelSpeed: 46, blurb: 'A bent twig and hope.' },
  { id: 'bamboo', name: 'Bamboo Rod', price: 120, maxTension: 74, reelSpeed: 58, blurb: 'Springy, forgiving, honest.' },
  { id: 'carbon', name: 'Carbon Rod', price: 450, maxTension: 88, reelSpeed: 74, blurb: 'Light in the hand, strong in a surge.' },
  { id: 'pro', name: 'Pro Angler Rod', price: 1200, maxTension: 104, reelSpeed: 92, blurb: 'Built for fish that fight back.' },
  { id: 'dawnline', name: 'Dawnline Legend', price: 3200, maxTension: 126, reelSpeed: 116, blurb: 'The rod the dawn itself would choose.' },
];

// snapGrace: seconds of over-tension the line survives before it breaks.
export const LINES = [
  { id: 'basic', name: 'Basic Line', price: 0, snapGrace: 0.7, blurb: 'It holds. Mostly.' },
  { id: 'braid', name: 'Braid Line', price: 90, snapGrace: 1.1, blurb: 'Thin, tough, trustworthy.' },
  { id: 'fluoro', name: 'Fluorocarbon', price: 380, snapGrace: 1.6, blurb: 'Nearly invisible to wary fish.' },
  { id: 'titan', name: 'Titan Thread', price: 1100, snapGrace: 2.4, blurb: 'Forged for leviathans.' },
];

// biteMult: overall bite speed; rareBoost: extra weight for Rare+ species.
export const BAITS = [
  { id: 'worm', name: 'Earthworm', price: 0, biteMult: 1.0, rareBoost: 0, blurb: 'The classic. Everything eats worms.' },
  { id: 'corn', name: 'Sweet Corn', price: 60, biteMult: 1.12, rareBoost: 0.05, blurb: 'Carp and sunfish cannot resist.' },
  { id: 'spinner', name: 'Spinner Lure', price: 180, biteMult: 1.2, rareBoost: 0.12, blurb: 'Flash and flutter for hunters.' },
  { id: 'glowlure', name: 'Glow Lure', price: 420, biteMult: 1.28, rareBoost: 0.22, blurb: 'Shines for the deep and the dark.' },
  { id: 'goldminnow', name: 'Golden Minnow', price: 800, biteMult: 1.36, rareBoost: 0.34, blurb: 'A tiny treasure fish chase.' },
  { id: 'dragonfly', name: 'Dragonfly', price: 1500, biteMult: 1.45, rareBoost: 0.5, blurb: 'Legends rise for a dragonfly.' },
];

export const MEDALS = [
  { id: 'first', name: 'First Catch', hint: 'Land your first fish', test: (s) => s.totalCaught >= 1 },
  { id: 'ten', name: 'Ten in the Creel', hint: 'Catch 10 fish in all', test: (s) => s.totalCaught >= 10 },
  { id: 'fifty', name: 'Seasoned Angler', hint: 'Catch 50 fish in all', test: (s) => s.totalCaught >= 50 },
  { id: 'five-species', name: 'Curious Naturalist', hint: 'Log 5 different species', test: (s) => s.speciesCount >= 5 },
  { id: 'twelve-species', name: 'Field Guide Author', hint: 'Log 12 different species', test: (s) => s.speciesCount >= 12 },
  { id: 'all-species', name: 'Master of Waters', hint: 'Log all 24 species', test: (s) => s.speciesCount >= 24 },
  { id: 'heavy5', name: 'Heavy Haul', hint: 'Land a fish of 5 kg or more', test: (s) => s.bestKg >= 5 },
  { id: 'heavy15', name: 'Back-Breaker', hint: 'Land a fish of 15 kg or more', test: (s) => s.bestKg >= 15 },
  { id: 'legend', name: 'Legend Tamer', hint: 'Catch a Legendary fish', test: (s) => s.caughtLegendary },
  { id: 'rich', name: 'Thousand-Coin Day', hint: 'Earn 1,000 coins in one day', test: (s) => s.bestDayCoins >= 1000 },
  { id: 'streak5', name: 'Hot Streak', hint: 'Catch 5 fish in a row', test: (s) => s.bestStreak >= 5 },
  { id: 'goldenhour', name: 'Golden Hour', hint: 'Catch a fish at golden hour', test: (s) => s.caughtGolden },
];

export const WEATHERS = [
  { id: 'sunny', name: 'Sunny', biteMult: 1.0, icon: 'sun' },
  { id: 'cloudy', name: 'Cloudy', biteMult: 1.12, icon: 'cloud' },
  { id: 'rainy', name: 'Rainy', biteMult: 1.25, icon: 'rain' },
  { id: 'windy', name: 'Windy', biteMult: 0.9, icon: 'wind' },
];

export const DAY_START_HOUR = 6;
export const DAY_END_HOUR = 19;
export const DAY_SECONDS = 300; // one in-game day lasts five real minutes

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}
export function rodById(id) {
  return RODS.find((r) => r.id === id) || RODS[0];
}
export function lineById(id) {
  return LINES.find((l) => l.id === id) || LINES[0];
}
export function baitById(id) {
  return BAITS.find((b) => b.id === id) || BAITS[0];
}
