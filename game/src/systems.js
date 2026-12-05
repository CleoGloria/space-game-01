// The four star systems: every planet and anomaly is hand-placed, so the map is
// the same every visit and a route can be learned. 4 systems, 28 planets, 20
// anomalies = 48 sites, 16 discovery kinds. Each planet carries one named discovery;
// scanning it is what pays for the next jump.

/** The 12 discovery kinds a planet can hold, with the samples each one is worth. */
export const DISCOVERIES = {
  'Cryo-Vent': { samples: 45, blurb: 'a vent of ancient ice, hissing vapour into the dark' },
  'Lava Tube': { samples: 40, blurb: 'a glowing tube of slow lava under a black crust' },
  'Derelict Archive': { samples: 60, blurb: 'a dead archive, still humming its catalogue' },
  'Gas Harvest': { samples: 30, blurb: 'a harvestable band of heavy gas, cold and rich' },
  'Spore Bloom': { samples: 50, blurb: 'a bloom of spores that glow when the ship passes' },
  'Fossil Reef': { samples: 45, blurb: 'a reef of fossilised shapes, older than the star' },
  'Crystal Field': { samples: 50, blurb: 'a field of crystals singing at one low note' },
  'Relic Beacon': { samples: 55, blurb: 'a beacon left by someone who never came back' },
  'Solar Forge': { samples: 40, blurb: 'a forge of focused sunlight, still hot' },
  'Ancient Relay': { samples: 55, blurb: 'a relay repeating one word, over and over' },
  'Void Bloom': { samples: 65, blurb: 'a bloom that drinks light and gives back colour' },
  'Ion Core': { samples: 35, blurb: 'a core of chained lightning, barely contained' },
  'Quantum Bloom': { samples: 60, blurb: 'a bloom that flickers in and out of this moment' },
  'Frozen Choir': { samples: 50, blurb: 'a choir of ice, singing one frozen note' },
  'Magnetar Shard': { samples: 45, blurb: 'a shard of a dead magnetar, still pulling' },
  'Echo Garden': { samples: 55, blurb: 'a garden grown from someone else’s echoes' },
};

/** The 7 discovery kinds an anomaly can hold. */
export const ANOMALY_FINDS = {
  'Asteroid Cache': { samples: 25, blurb: 'a cache tucked between the rocks' },
  'Comet Tail': { samples: 30, blurb: 'a comet tail, thick with frozen dust' },
  'Wreck Salvage': { samples: 35, blurb: 'a wreck worth cutting open' },
  'Ion Pocket': { samples: 20, blurb: 'a pocket of ionised gas, crackling' },
  'Signal Echo': { samples: 40, blurb: 'an echo of a signal nobody sent' },
  'Data Ghost': { samples: 35, blurb: 'a ghost in the data, still answering' },
  'Star Seed': { samples: 45, blurb: 'a seed of a star that never got to burn' },
};

/**
 * A planet: name, orbit radius from the star, starting angle, radius, colours, whether
 * it wears a ring, and the discovery it hides. Angles are spread so no two planets
 * crowd each other and the map reads at a glance.
 */
export const SYSTEMS = [
  {
    id: 'veyl-9',
    name: 'Veyl-9',
    star: 'Veyl',
    starColor: '#ff5a3c',
    starGlow: '#ff8a5c',
    nova: 'The red giant Veyl is swelling. When it blows, the survey ends.',
    planets: [
      { name: 'Halcyon', orbit: 100, angle: 0.4, radius: 24, color: '#7fc4e8', dark: '#2c5a78', ring: true, ringColor: '#bfe6ff', discovery: 'Cryo-Vent' },
      { name: 'Cinder Reef', orbit: 130, angle: 1.5, radius: 20, color: '#e86a2c', dark: '#7a2e12', ring: false, discovery: 'Lava Tube' },
      { name: 'Pale Choir', orbit: 160, angle: 2.4, radius: 22, color: '#b8c4a8', dark: '#5a6a4e', ring: false, discovery: 'Derelict Archive' },
      { name: 'Thornveil', orbit: 195, angle: 3.4, radius: 30, color: '#d8a04c', dark: '#8a5c22', ring: true, ringColor: '#f2d89a', discovery: 'Gas Harvest' },
      { name: 'Mirell', orbit: 220, angle: 4.2, radius: 21, color: '#3f8fd0', dark: '#1c4a78', ring: false, discovery: 'Spore Bloom' },
      { name: 'Ashen Gate', orbit: 245, angle: 5.1, radius: 17, color: '#9a8a7a', dark: '#4e4438', ring: false, discovery: 'Fossil Reef' },
      { name: 'Voss Hollow', orbit: 262, angle: 5.9, radius: 19, color: '#7a6ac0', dark: '#3a2e68', ring: false, discovery: 'Crystal Field' },
    ],
    anomalies: [
      { name: 'Choir Station', kind: 'derelict', orbit: 142, angle: 0.95, radius: 12, color: '#c8ccd8', find: 'Wreck Salvage' },
      { name: 'The Shatter', kind: 'asteroids', orbit: 178, angle: 2.9, radius: 16, color: '#a89880', find: 'Asteroid Cache' },
      { name: 'Comet Longtail', kind: 'comet', orbit: 208, angle: 4.7, radius: 11, color: '#9fe0e8', find: 'Comet Tail' },
      { name: 'Ion Storm', kind: 'storm', orbit: 232, angle: 1.9, radius: 14, color: '#e8a04c', find: 'Ion Pocket' },
      { name: 'Relic Beacon', kind: 'beacon', orbit: 255, angle: 0.1, radius: 10, color: '#f2c94c', find: 'Signal Echo' },
    ],
  },
  {
    id: 'kessar-drift',
    name: 'Kessar Drift',
    star: 'Kessar',
    starColor: '#9fd0ff',
    starGlow: '#cfe8ff',
    nova: 'The blue-white star Kessar is burning too fast. Chart it before it goes.',
    planets: [
      { name: 'Lumen Shoal', orbit: 100, angle: 0.9, radius: 22, color: '#8fd0c8', dark: '#2e6a60', ring: false, discovery: 'Relic Beacon' },
      { name: 'Frostbite', orbit: 132, angle: 2.0, radius: 20, color: '#bfe6ff', dark: '#5a8ab0', ring: true, ringColor: '#e8f6ff', discovery: 'Cryo-Vent' },
      { name: 'Emberwake', orbit: 162, angle: 3.0, radius: 23, color: '#e87a4c', dark: '#7a3420', ring: false, discovery: 'Solar Forge' },
      { name: 'Quiet Harbor', orbit: 192, angle: 3.9, radius: 19, color: '#6a9fd0', dark: '#2e4a78', ring: false, discovery: 'Ancient Relay' },
      { name: 'Glassmere', orbit: 218, angle: 4.8, radius: 21, color: '#a8d8e8', dark: '#4a7a90', ring: true, ringColor: '#d8f2ff', discovery: 'Crystal Field' },
      { name: 'Duskfall', orbit: 244, angle: 5.6, radius: 18, color: '#8a6ac0', dark: '#3e2e68', ring: false, discovery: 'Void Bloom' },
      { name: 'Tidal Lock', orbit: 262, angle: 0.2, radius: 24, color: '#c8a04c', dark: '#6a4e22', ring: false, discovery: 'Ion Core' },
    ],
    anomalies: [
      { name: 'Harbor Wreck', kind: 'derelict', orbit: 145, angle: 1.4, radius: 12, color: '#c8ccd8', find: 'Wreck Salvage' },
      { name: 'Glass Shards', kind: 'asteroids', orbit: 180, angle: 3.5, radius: 15, color: '#a8b8c0', find: 'Asteroid Cache' },
      { name: 'Comet Palefire', kind: 'comet', orbit: 210, angle: 5.2, radius: 11, color: '#9fe0e8', find: 'Comet Tail' },
      { name: 'Static Bloom', kind: 'storm', orbit: 230, angle: 2.5, radius: 14, color: '#e8c04c', find: 'Ion Pocket' },
      { name: 'Old Signal', kind: 'beacon', orbit: 252, angle: 4.3, radius: 10, color: '#f2c94c', find: 'Signal Echo' },
    ],
  },
  {
    id: 'marrow-deep',
    name: 'Marrow Deep',
    star: 'Marrow',
    starColor: '#ff9a3c',
    starGlow: '#ffc27a',
    nova: 'The orange dwarf Marrow is flickering out. One last survey, then dark.',
    planets: [
      { name: 'Bone Orchard', orbit: 100, angle: 1.1, radius: 21, color: '#d8d0c0', dark: '#6a6258', ring: false, discovery: 'Fossil Reef' },
      { name: 'Rustwater', orbit: 132, angle: 2.2, radius: 19, color: '#c86a4c', dark: '#6a2e20', ring: false, discovery: 'Lava Tube' },
      { name: 'Hollow Sun', orbit: 160, angle: 3.1, radius: 26, color: '#e8c04c', dark: '#8a6a22', ring: true, ringColor: '#f2e2a0', discovery: 'Solar Forge' },
      { name: 'Grave Garden', orbit: 192, angle: 4.0, radius: 20, color: '#7ab86a', dark: '#2e5a28', ring: false, discovery: 'Spore Bloom' },
      { name: 'Iron Psalm', orbit: 218, angle: 4.9, radius: 22, color: '#8a9ab0', dark: '#3e4a5a', ring: false, discovery: 'Ancient Relay' },
      { name: 'Cold Ember', orbit: 244, angle: 5.7, radius: 18, color: '#a8d8e8', dark: '#4a7a90', ring: false, discovery: 'Cryo-Vent' },
      { name: 'Last Lantern', orbit: 262, angle: 0.3, radius: 23, color: '#f2c94c', dark: '#8a6a22', ring: true, ringColor: '#fff2b8', discovery: 'Relic Beacon' },
    ],
    anomalies: [
      { name: 'Psalm Wreck', kind: 'derelict', orbit: 145, angle: 1.7, radius: 12, color: '#c8ccd8', find: 'Wreck Salvage' },
      { name: 'Rust Belt', kind: 'asteroids', orbit: 178, angle: 3.6, radius: 16, color: '#a89880', find: 'Asteroid Cache' },
      { name: 'Comet Ashfall', kind: 'comet', orbit: 208, angle: 0.7, radius: 11, color: '#9fe0e8', find: 'Comet Tail' },
      { name: 'Ember Squall', kind: 'storm', orbit: 232, angle: 4.4, radius: 14, color: '#e8a04c', find: 'Ion Pocket' },
      { name: 'Lantern Echo', kind: 'beacon', orbit: 255, angle: 2.7, radius: 10, color: '#f2c94c', find: 'Star Seed' },
    ],
  },
  {
    id: 'hollow-reach',
    name: 'Hollow Reach',
    star: 'Hollow',
    starColor: '#e8f2ff',
    starGlow: '#cfe0ff',
    nova: 'The white dwarf Hollow is fading to black. Chart it before the light goes out.',
    planets: [
      { name: 'Whitefall', orbit: 100, angle: 0.6, radius: 20, color: '#e8f2ff', dark: '#7a8ab0', ring: false, discovery: 'Quantum Bloom' },
      { name: 'Pale Ember', orbit: 132, angle: 1.7, radius: 22, color: '#d8c8f0', dark: '#5a4a78', ring: true, ringColor: '#efe8ff', discovery: 'Frozen Choir' },
      { name: 'Ghostlight', orbit: 162, angle: 2.6, radius: 19, color: '#a8d8e8', dark: '#3e6a80', ring: false, discovery: 'Magnetar Shard' },
      { name: 'Hollow Crown', orbit: 195, angle: 3.5, radius: 28, color: '#f2e2a0', dark: '#8a6a22', ring: true, ringColor: '#fff2b8', discovery: 'Echo Garden' },
      { name: 'Dim Choir', orbit: 220, angle: 4.4, radius: 21, color: '#8a9ab0', dark: '#3e4a5a', ring: false, discovery: 'Crystal Field' },
      { name: 'Wraith Reef', orbit: 245, angle: 5.2, radius: 18, color: '#c8a0d8', dark: '#5a3a68', ring: false, discovery: 'Void Bloom' },
      { name: 'Last Candle', orbit: 262, angle: 0.1, radius: 23, color: '#ffd27a', dark: '#8a5a22', ring: false, discovery: 'Relic Beacon' },
    ],
    anomalies: [
      { name: 'Crown Wreck', kind: 'derelict', orbit: 145, angle: 1.1, radius: 12, color: '#c8ccd8', find: 'Wreck Salvage' },
      { name: 'Pale Belt', kind: 'asteroids', orbit: 180, angle: 3.0, radius: 16, color: '#a89880', find: 'Asteroid Cache' },
      { name: 'Comet Whitestar', kind: 'comet', orbit: 210, angle: 4.9, radius: 11, color: '#9fe0e8', find: 'Comet Tail' },
      { name: 'Quiet Storm', kind: 'storm', orbit: 232, angle: 2.2, radius: 14, color: '#e8c04c', find: 'Ion Pocket' },
      { name: 'Hollow Signal', kind: 'beacon', orbit: 255, angle: 5.6, radius: 10, color: '#f2c94c', find: 'Data Ghost' },
    ],
  },
];

/** Survey ranks, by samples banked when the survey ends. */
export const RANKS = [
  { min: 400, name: 'MASTER CARTOGRAPHER' },
  { min: 300, name: 'NOVA SURVEYOR' },
  { min: 200, name: 'STAR CARTOGRAPHER' },
  { min: 0, name: 'ROOKIE SURVEYOR' },
];

export function rankFor(samples) {
  for (const r of RANKS) if (samples >= r.min) return r.name;
  return RANKS[RANKS.length - 1].name;
}
