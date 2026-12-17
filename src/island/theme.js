// Active city runtime profile for the streamed city engine (src/island/).
// Shared between the main thread and tile/far Web Workers.
// Default profile is Manhattan with exact original constants (zero behavior drift).
import { WALKUP, PREWAR, SETBACK, MODERN, SUPERTALL, LOFT, CIVIC, HOUSING, SMALL } from './classify.js'

export const MANHATTAN_SCALE = {
  lift: 24,
  grows: 4,
  grown: 9,
  low: 12,
  high: 90,
  base: 1.45,
  down: 2,
  downFrom: -4900,
  downTo: -2400,
  tallFrom: 150,
  tallTo: 450,
  tallKeep: 0.5,
  useCorners: true
}

// True 1:1 real-world architectural scale (used for authentic cities where
// real proportions matter, e.g. Amsterdam, Berlin, Paris, Dubai).
export const REAL_SCALE = {
  lift: 0,
  grows: 4,
  grown: 9,
  low: 10,
  high: 75,
  base: 1.0,
  down: 1.0,
  downFrom: 0,
  downTo: 1,
  tallFrom: 200,
  tallTo: 600,
  tallKeep: 1.0,
  useCorners: false
}

// Gentle authentic scale for global skyscraper cities (keeps real heights
// and landmarks true to life, with only a subtle 4 m low-street lift so
// canyon swinging feels smooth without faking real skylines).
export const WORLD_CITY_SCALE = {
  lift: 4,
  grows: 5,
  grown: 10,
  low: 12,
  high: 65,
  base: 1.06,
  down: 1.06,
  downFrom: 0,
  downTo: 1,
  tallFrom: 180,
  tallTo: 500,
  tallKeep: 1.0,
  useCorners: false
}

// City-specific painterly architectural wall/roof palettes (applied inside style.js).
// Manhattan uses null (its built-in original arrays stay 100% untouched).
export const CITY_THEMES = {
  manhattan: null,
  istanbul: {
    walls: {
      [WALKUP]: [0xc48266, 0xb8755d, 0xd4a17e, 0xa86b5e, 0xc99672, 0x9b6660, 0xd8b594, 0xb07664],
      [PREWAR]: [0xd2a17c, 0xc58c6c, 0xdfb995, 0xb87f64, 0xc89a78, 0xa67468, 0xe0c7a8],
      [SETBACK]: [0xc48b6b, 0xb57d64, 0xd4a480, 0x9c7278, 0xbf8668],
      [MODERN]: [0x426178, 0x52728a, 0x647892, 0x3b536b, 0x7b8199, 0x4c6b82, 0x8f7a7a],
      [SUPERTALL]: [0x4a6c88, 0x5d7e99, 0x3f5b78, 0x73849e, 0x50738a],
      [LOFT]: [0xb06e58, 0x9c6055, 0xc48b6e, 0x875d5e, 0xb87f64],
      [CIVIC]: [0xd9b38c, 0xc99c76, 0xe2c7a4, 0xb5856c],
      [HOUSING]: [0xc4876b, 0xb4735e, 0xd1a080, 0x9e6c68, 0xc29276],
      [SMALL]: [0x9e7a72, 0x8a6968, 0xb08a7a]
    },
    roofs: [0x6e4a4e, 0x5c4b59, 0x7a5152, 0x524c61, 0x6b535c]
  },
  tokyo: {
    walls: {
      [WALKUP]: [0x8b7e8e, 0xa38e88, 0x7a748a, 0xb59c90, 0x6f6d82, 0x9c898c, 0xc2aa9a],
      [PREWAR]: [0x9e929c, 0xb8a399, 0x857c8f, 0xc4b0a2, 0x7a768a],
      [SETBACK]: [0x7e8599, 0x948c9c, 0x6b778c, 0xa69aa0, 0x5e6e85],
      [MODERN]: [0x456682, 0x567794, 0x6d7d99, 0x3c5875, 0x7f88a3, 0x4c718c, 0x8d89a0],
      [SUPERTALL]: [0x4b7091, 0x6082a3, 0x3e5e7d, 0x788ea8, 0x547896],
      [LOFT]: [0x7d768a, 0x94848c, 0x69687d, 0xa89292],
      [CIVIC]: [0xb3a5a0, 0x9e95a3, 0xc7bab0, 0x878396],
      [HOUSING]: [0x9c8e94, 0x8a8091, 0xb39f9a, 0x7c788a, 0xc0aba0],
      [SMALL]: [0x7c7082, 0x8f7e88, 0x6c6578]
    },
    roofs: [0x505268, 0x5c5c72, 0x484c63, 0x666278]
  },
  paris: {
    walls: {
      [WALKUP]: [0xdcc7a6, 0xd4bc98, 0xe3d1b3, 0xc9b08e, 0xd8c3a0, 0xc2a889, 0xe6d7bc],
      [PREWAR]: [0xe2cfa8, 0xd8c29d, 0xeadbc0, 0xcfb895, 0xdcc8a6, 0xc9b292],
      [SETBACK]: [0xd6c09e, 0xcbb394, 0xdec9a8, 0xbfa88c],
      [MODERN]: [0x526f87, 0x668099, 0x7c8a9e, 0x476178, 0x8a92a3],
      [SUPERTALL]: [0x587791, 0x6d89a3, 0x4a6680, 0x8294ab],
      [LOFT]: [0xcbb092, 0xbfa185, 0xd6be9e, 0xb2967e],
      [CIVIC]: [0xe6d6b8, 0xdcc7a4, 0xede0c7, 0xd1ba98],
      [HOUSING]: [0xd9c2a0, 0xcfb694, 0xe0ccb0, 0xc4ab8c],
      [SMALL]: [0xc4ad92, 0xb39d88, 0xd0ba9e]
    },
    // Iconic Parisian blue-grey zinc mansard roofs
    roofs: [0x4c5870, 0x55627a, 0x444f66, 0x5d6880, 0x4a546b]
  },
  netherlands: {
    walls: {
      [WALKUP]: [0x8c423c, 0x7a3a38, 0x9c4e44, 0x693436, 0xa85d4d, 0x524554, 0xb8765c, 0x703b3d],
      [PREWAR]: [0x994a42, 0x85403c, 0xab5c4c, 0x753c3c, 0xc28a6e, 0x62363a],
      [SETBACK]: [0xa65f4e, 0x8c4c44, 0xb87a62, 0x754547],
      [MODERN]: [0x486980, 0x5e7d94, 0x758599, 0x3d5b73, 0x8c8a99, 0x547385],
      [SUPERTALL]: [0x4f748c, 0x65859e, 0x42617a, 0x7c8fa3],
      [LOFT]: [0x8c463e, 0x783d3b, 0xa1584a, 0x6b3a3d],
      [CIVIC]: [0xc49474, 0xb58264, 0xd4aa8a, 0x9c6a58],
      [HOUSING]: [0x964b42, 0x82403c, 0xa85e4e, 0x703c3e, 0xb5745e],
      [SMALL]: [0x804744, 0x6e3e40, 0x94564e]
    },
    roofs: [0x544552, 0x694246, 0x4b485c, 0x754a4a]
  },
  germany: {
    walls: {
      [WALKUP]: [0xc49c7e, 0xb3896e, 0xd1af92, 0x9e7869, 0xb88f76, 0x8c706b, 0xc9a88c],
      [PREWAR]: [0xcfa98a, 0xbfa084, 0xd9bb9c, 0xab8a75, 0xc49e82],
      [SETBACK]: [0xb8947c, 0xa38274, 0xc7a58c, 0x8f7775],
      [MODERN]: [0x4a667d, 0x5e7991, 0x728296, 0x3f5870, 0x858d9e, 0x526e85],
      [SUPERTALL]: [0x50718a, 0x66849c, 0x425e78, 0x7c8ea3, 0x587791],
      [LOFT]: [0x9e6354, 0x8a554c, 0xb07460, 0x784b49],
      [CIVIC]: [0xd4b596, 0xc4a284, 0xdec4a6, 0xb39178],
      [HOUSING]: [0xc29c82, 0xb08a74, 0xcfad92, 0x9c7b6d],
      [SMALL]: [0x947972, 0x826b6a, 0xa68a80]
    },
    roofs: [0x5a4c57, 0x6e4b4c, 0x4f5266, 0x635561]
  },
  dubai: {
    walls: {
      [WALKUP]: [0xdec6a4, 0xd4b892, 0xe8d4b7, 0xc7a984, 0xdcc29e, 0xe2cca9],
      [PREWAR]: [0xe2cca8, 0xd8be98, 0xebd8bc, 0xcfb28d, 0xdfc6a2],
      [SETBACK]: [0xdcc29c, 0xcfb48e, 0xe5cfa9, 0x8ea4b5, 0xa89d8e],
      [MODERN]: [0x6e92ad, 0x82a4bd, 0x5c7f99, 0xa6b8c4, 0xc4b59b, 0x7698b0, 0x4e708a],
      [SUPERTALL]: [0x82a8c4, 0x99b8cf, 0x6e94b0, 0xb5c9d6, 0xd4c39e],
      [LOFT]: [0xd1b590, 0xc4a782, 0xdcc29e, 0xb89a78],
      [CIVIC]: [0xead8ba, 0xe0c8a4, 0xf0e2c8, 0xd6bc96],
      [HOUSING]: [0xdcc4a0, 0xd2b690, 0xe5cfa9, 0xc9ab86, 0xdfd0b4],
      [SMALL]: [0xcfb594, 0xc2a684, 0xd9c09e]
    },
    roofs: [0xa8927a, 0x948270, 0xb5a088, 0x8a7d72]
  },
  london: {
    walls: {
      [WALKUP]: [0x9e5b4e, 0x8d4f46, 0xb57964, 0xc49c7e, 0x7d4945, 0xa86b59, 0xd1b396],
      [PREWAR]: [0xd6c3a5, 0xcbb494, 0xb57b66, 0xdfd0b8, 0xc2aa8a, 0x9e6354],
      [SETBACK]: [0xc9b496, 0xbda688, 0xd4c2a6, 0x8f8a92],
      [MODERN]: [0x4c6880, 0x5f7b92, 0x728496, 0x3f5870, 0x8590a0, 0x557188],
      [SUPERTALL]: [0x5a7994, 0x708ea6, 0x496680, 0x8aa0b2, 0x618099],
      [LOFT]: [0x915046, 0x804640, 0xa36252, 0x73423f],
      [CIVIC]: [0xe2d4bc, 0xd6c5aa, 0xe8dcc8, 0xc9b69a],
      [HOUSING]: [0xa66456, 0x96564b, 0xb87c68, 0xc49b80, 0x854e48],
      [SMALL]: [0x8c645c, 0x7a5652, 0x9e766b]
    },
    roofs: [0x484d5e, 0x545666, 0x3f4556, 0x5e5866]
  },
  chicago: {
    walls: {
      [WALKUP]: [0x9c5548, 0x8a4a42, 0xad6452, 0x784440, 0xb8765c, 0xc29276],
      [PREWAR]: [0xc9a888, 0xb89678, 0xd4b698, 0xa3826b, 0x9e6354, 0xc49b7c],
      [SETBACK]: [0xd1b494, 0xc2a282, 0xdcc2a4, 0x94898c, 0xb59578],
      [MODERN]: [0x3d4f63, 0x4c6278, 0x5e7285, 0x334254, 0x6f7d8c, 0x45596e],
      [SUPERTALL]: [0x333f50, 0x425266, 0x526478, 0x2c3646, 0x627387],
      [LOFT]: [0x8f4d42, 0x7d433d, 0xa15b4c, 0x6e3d3a],
      [CIVIC]: [0xd9c2a4, 0xcbb292, 0xe2ceb2, 0xbfa486],
      [HOUSING]: [0xa66354, 0x945549, 0xb57562, 0x824c46],
      [SMALL]: [0x825e58, 0x70504d, 0x946e66]
    },
    roofs: [0x4d4a57, 0x595462, 0x444554, 0x625761]
  },
  hongkong: {
    walls: {
      [WALKUP]: [0xc4b0a2, 0xb8a8a8, 0xd1bfb0, 0xa89ea8, 0xc9b5a0, 0xb0a49e],
      [PREWAR]: [0xd1c0ae, 0xc4b2a0, 0xd9cab8, 0xb5a496],
      [SETBACK]: [0xc7b8a8, 0xb5aca8, 0xd4c6b6, 0x96a4b0],
      [MODERN]: [0x587d94, 0x6d91a6, 0x82a0b0, 0x4c6e85, 0x9eb2bc, 0x63879c],
      [SUPERTALL]: [0x6e98b0, 0x85abc0, 0x5c849c, 0x9ebccf, 0x789eb5],
      [LOFT]: [0xb0a29a, 0x9e9290, 0xc2b2a6],
      [CIVIC]: [0xdcd0c0, 0xcfc2b2, 0xe5dacb],
      [HOUSING]: [0xd4c0ae, 0xc4b6aa, 0xdfd0be, 0xb8afa8, 0xc9bfb4, 0xd8c6b8],
      [SMALL]: [0xa89c96, 0x968c8a, 0xb5a8a0]
    },
    roofs: [0x5a5f70, 0x686b7a, 0x505668, 0x72707d]
  }
}

// City-specific crown colours, in the slots of world/trees.js hues (honey,
// persimmon, red maple, damson, olive, jade, scarlet, saffron, celadon,
// mulberry), so the districts keep their mix. Manhattan and Chicago keep
// the home map's autumn.
const TREE_HUES = {
  istanbul: [ // plane trees, Judas trees (erguvan) and cypress along the Bosphorus
    [.62,1.06,.54],[1.16,.56,.98],[.58,.96,.56],[.75,.43,.82],[.93,1.09,.48],
    [.51,.97,.76],[1.10,.50,.92],[1.16,1.22,.52],[.67,1.16,.81],[.46,.80,.58]],
  tokyo: [ // cherry blossom, ginkgo and maple
    [1.40,.82,.95],[1.36,1.22,.42],[1.38,1.04,1.08],[.75,.43,.82],[.78,1.08,.55],
    [.51,.97,.76],[1.30,.58,.80],[1.28,1.34,.57],[.67,1.16,.81],[1.28,.44,.49]],
  paris: [ // plane and horse chestnut on the turn
    [.80,1.10,.50],[1.36,1.16,.47],[.66,1.02,.58],[.75,.43,.82],[.93,1.09,.48],
    [.51,.97,.76],[1.26,.96,.46],[1.28,1.34,.57],[.67,1.16,.81],[.80,1.04,.52]],
  netherlands: [ // elm and lime along the canals
    [.70,1.08,.54],[1.10,1.14,.50],[.64,1.00,.60],[.75,.43,.82],[.93,1.09,.48],
    [.51,.97,.76],[1.20,1.02,.48],[1.24,1.28,.56],[.67,1.16,.81],[.74,1.02,.56]],
  germany: [ // linden and chestnut
    [.76,1.12,.56],[1.24,1.18,.50],[.70,1.04,.60],[.75,.43,.82],[.93,1.09,.48],
    [.51,.97,.76],[1.30,1.00,.46],[1.28,1.34,.57],[.67,1.16,.81],[.82,1.08,.54]],
  dubai: [ // date palms, ghaf and bougainvillea
    [.70,1.00,.50],[.74,.96,.46],[.92,.98,.66],[1.30,.48,.86],[.93,1.09,.48],
    [.60,.95,.60],[1.30,.48,.86],[1.10,1.08,.60],[.67,1.16,.81],[.80,.92,.52]],
  london: [ // London planes, mostly green with the first yellows
    [.60,1.02,.56],[.90,1.10,.50],[.56,.94,.62],[.75,.43,.82],[.93,1.09,.48],
    [.51,.97,.76],[1.18,1.04,.48],[1.20,1.20,.52],[.67,1.16,.81],[.62,.98,.58]],
  hongkong: [ // banyan and flame trees
    [.62,1.00,.58],[1.36,.46,.38],[.50,.90,.64],[.75,.43,.82],[.84,1.08,.50],
    [.51,.97,.76],[1.36,.46,.38],[1.10,1.16,.52],[.67,1.16,.81],[.44,.84,.60]]
}

// How each city plants its streets, where Manhattan's bands do not say:
// the chance a pit is planted on [side streets, avenues], the spacing of
// the pits in metres (least, and how much more at most), and whether a
// block front is planted as an even row (a boulevard, a canal) rather
// than more or less as a whole.
// forms: the tree studies (world/trees/specimens.js) a city plants, a study
// named twice as often as one named once: 0–7 kerbside trees, 8–11 open
// spreading forms, 12 ginkgo, 13 maple, 14 wind-blown oak (the plane's
// broad crown), 15 elm (and the lime's and linden's tall vase).
export const CITY_TREES = {
  paris: {odds:[.72,.94], spacing:[7,1.2], rows:true, forms:[14,14,14,2,4]},      // boulevards of planes, 7–8 m apart
  netherlands: {odds:[.86,.82], spacing:[8,2], rows:true, forms:[15,15,15,1,4]},  // elms and limes along the canals
  germany: {odds:[.9,.86], spacing:[7.5,2], rows:true, forms:[15,15,4,1,13]},     // linden rows
  london: {odds:[.86,.6], spacing:[8,3], forms:[14,14,2,3,15]},                   // planes down the side streets
  istanbul: {odds:[.6,.55], spacing:[8,3], forms:[14,13,13,0,7]},                 // planes, Judas trees, cypress
  tokyo: {odds:[.52,.8], spacing:[8,2], rows:true, forms:[12,12,15,15,6]},        // zelkova and ginkgo avenues
  hongkong: {odds:[.42,.58], spacing:[9,3], forms:[8,9,10,11,14]},                // banyans where the street allows
  dubai: {odds:[.3,.9], spacing:[9,1.5], rows:true, forms:[8,10,10,3]},           // palms' open crowns down the boulevards
  chicago: {odds:[.74,.48], spacing:[8,3], forms:[13,14,15,2,12]}                 // parkway trees on the side streets
}

// How each city's buildings read: the share of old fronts that keep
// Manhattan's fire escapes, and which facade districts (facade/index.js:
// docks brick, opera masonry, parade painted houses, exchange glass,
// park pale stone) stand in for the home map's, picked by building.
const CITY_FACADES = {
  istanbul: {escapes:0, districts:{docks:['parade','park'], opera:['parade','opera','park']}},
  tokyo: {escapes:.15, districts:{docks:['parade','exchange'], opera:['exchange','parade'], park:['parade','park','exchange']}},
  paris: {escapes:0, roofs:'mansard', districts:{docks:['park','opera','park'], parade:['park','opera','parade'], exchange:['exchange','park']}},
  netherlands: {escapes:0, districts:{park:['docks','parade','park'], opera:['docks','opera'], exchange:['exchange','docks']}},
  germany: {escapes:0, districts:{docks:['park','opera'], parade:['park','opera','parade']}},
  dubai: {escapes:0, districts:{docks:['park','exchange'], opera:['park','exchange','park'], parade:['park','parade']}},
  london: {escapes:.1, districts:{park:['park','opera','docks'], parade:['docks','parade','opera']}},
  chicago: {escapes:1, districts:{}},
  hongkong: {escapes:.1, districts:{docks:['parade','exchange'], opera:['exchange','parade'], park:['parade','park']}}
}

let active = {
  id: 'manhattan',
  manhattan: true,
  theme: 'manhattan',
  scale: MANHATTAN_SCALE,
  roofTanks: true,
  taxiColors: null,
  busColors: null,
  suppressBins: [],
  suppressZones: []
}

export function configureCity(profile) {
  if (!profile || profile.manhattan || profile.id === 'manhattan') {
    active = {
      id: 'manhattan',
      manhattan: true,
      theme: 'manhattan',
      scale: MANHATTAN_SCALE,
      roofTanks: true,
      taxiColors: null,
      busColors: null,
      suppressBins: [],
      suppressZones: []
    }
    return active
  }
  active = {
    id: profile.id || 'world',
    manhattan: false,
    theme: profile.theme || 'manhattan',
    scale: { ...WORLD_CITY_SCALE, ...(profile.scale || {}) },
    roofTanks: !!profile.roofTanks,
    taxiColors: Array.isArray(profile.taxiColors) && profile.taxiColors.length ? profile.taxiColors : null,
    busColors: Array.isArray(profile.busColors) && profile.busColors.length ? profile.busColors : null,
    suppressBins: Array.isArray(profile.suppressBins) ? profile.suppressBins.map(Number) : [],
    suppressZones: Array.isArray(profile.suppressZones) ? profile.suppressZones : []
  }
  return active
}

export function cityProfile() {
  return active
}

// The crown colours for the active city, or null for the home map's own.
export function treeHues() {
  return active.manhattan ? null : TREE_HUES[active.theme] ?? null
}

// The active city's street planting (CITY_TREES), or null for Manhattan's
// own bands.
export function streetTrees() {
  return active.manhattan ? null : CITY_TREES[active.theme] ?? null
}

// The share of old fronts that wear fire escapes (1 in Manhattan).
export function fireEscapes() {
  return active.manhattan ? 1 : CITY_FACADES[active.theme]?.escapes ?? 1
}

// How the old fronts' roofs are finished: 'mansard' (zinc with dormers,
// world/borough/mint/roofs.js) or null for the home map's attics.
export function cityRoofs() {
  return active.manhattan ? null : CITY_FACADES[active.theme]?.roofs ?? null
}

// The facade district a building takes in the active city, for the one
// the home map gives it; id picks among the city's choices.
export function cityDistrict(district,id) {
  if (active.manhattan) return district
  const list = CITY_FACADES[active.theme]?.districts?.[district]
  return list ? list[id%list.length] : district
}

export function cityTheme() {
  return CITY_THEMES[active.theme] ?? null
}
