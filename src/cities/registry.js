// Central registry of all 13 SpiderVerse world cities.
// Streamed cities (engine: 'stream') share the Manhattan tile-streaming Web Worker
// engine (src/island/), each with its own data directory, architectural theme,
// scale profile, vehicle colors, backdrop config, race course, and hero 3D landmarks.
import { REAL_SCALE, WORLD_CITY_SCALE } from '../island/theme.js'

const YELLOW_TAXI = [0xf5b800, 0xffc414, 0xeba800]
const BLACK_CAB = [0x1f2229, 0x262a33, 0x1a1d24]
const TOKYO_TAXI = [0x1f242b, 0x2d5a42, 0x243447, 0xd8a828]
const HK_TAXI = [0xc82829, 0xb82022, 0xd43532]
const GERMAN_TAXI = [0xe8d8b5, 0xdfd0ab, 0xeadcc0]
const PARIS_TAXI = [0x2c3340, 0xdce0e5, 0x3f4a5c, 0x232833]
const DUBAI_TAXI = [0xeadcc4, 0xe0d2ba, 0xc83a32]
const NL_TAXI = [0x222a38, 0x2e3b4e, 0xd0d6de]

export const CITY_LIST = [
  {
    name: 'manhattan',
    label: 'New York — Manhattan',
    region: 'Americas',
    code: 'm',
    engine: 'stream',
    dataDir: 'island/',
    manhattan: true,
    theme: 'manhattan',
    roofTanks: true
  },
  {
    name: 'sunset',
    label: 'Sunset City',
    region: 'Americas',
    code: 's',
    engine: 'sunset',
    manhattan: false,
    theme: 'manhattan',
    roofTanks: true
  },
  {
    name: 'istanbul',
    label: 'İstanbul — Levent · Maslak · Boğaz',
    region: 'Europe & Asia',
    code: 'i',
    engine: 'stream',
    dataDir: 'cities/istanbul/',
    manhattan: false,
    theme: 'istanbul',
    scale: WORLD_CITY_SCALE,
    roofTanks: false,
    taxiColors: YELLOW_TAXI,
    busColors: [0xe8b217, 0x2c8ca8, 0xe2dfd7],
    backdrop: { heights: [10, 26], tall: 0.008 },
    landmarks: () => import('./landmarks/istanbul.js'),
    course: () => import('../game/routes/istanbul.js')
  },
  {
    name: 'tokyo',
    label: 'Tokyo — Shinjuku · Shibuya · Roppongi',
    region: 'Asia',
    code: 't',
    engine: 'stream',
    dataDir: 'cities/tokyo/',
    manhattan: false,
    theme: 'tokyo',
    scale: WORLD_CITY_SCALE,
    roofTanks: false,
    taxiColors: TOKYO_TAXI,
    busColors: [0xe6e8ea, 0x3b8c52, 0xd6dce2],
    backdrop: { heights: [12, 34], tall: 0.015 },
    landmarks: () => import('./landmarks/tokyo.js'),
    course: () => import('../game/routes/tokyo.js')
  },
  {
    name: 'paris',
    label: 'Paris — Eyfel · Champs-Élysées · La Défense',
    region: 'Europe',
    code: 'p',
    engine: 'stream',
    dataDir: 'cities/paris/',
    manhattan: false,
    theme: 'paris',
    scale: REAL_SCALE,
    roofTanks: false,
    taxiColors: PARIS_TAXI,
    busColors: [0x2ea08c, 0xe4e8e6, 0x2c6e7a],
    backdrop: { heights: [16, 26], tall: 0.002 },
    landmarks: () => import('./landmarks/paris.js'),
    course: () => import('../game/routes/paris.js')
  },
  {
    name: 'rotterdam',
    label: 'Rotterdam — Manhattan on the Maas',
    region: 'Europe',
    code: 'r',
    engine: 'stream',
    dataDir: 'cities/rotterdam/',
    manhattan: false,
    theme: 'netherlands',
    scale: REAL_SCALE,
    roofTanks: false,
    taxiColors: NL_TAXI,
    busColors: [0xe4e4e0, 0x2e5b88, 0xc83e37],
    backdrop: { heights: [9, 20], tall: 0.004 },
    landmarks: () => import('./landmarks/rotterdam.js'),
    course: () => import('../game/routes/rotterdam.js')
  },
  {
    name: 'amsterdam',
    label: 'Amsterdam — Zuidas & Kanallar',
    region: 'Europe',
    code: 'a',
    engine: 'stream',
    dataDir: 'cities/amsterdam/',
    manhattan: false,
    theme: 'netherlands',
    scale: REAL_SCALE,
    roofTanks: false,
    taxiColors: NL_TAXI,
    busColors: [0xe8ecf0, 0x2a5ca8],
    backdrop: { heights: [10, 18], tall: 0.001 },
    landmarks: () => import('./landmarks/amsterdam.js'),
    course: () => import('../game/routes/amsterdam.js')
  },
  {
    name: 'frankfurt',
    label: 'Frankfurt — Mainhattan Skyline',
    region: 'Europe',
    code: 'f',
    engine: 'stream',
    dataDir: 'cities/frankfurt/',
    manhattan: false,
    theme: 'germany',
    scale: REAL_SCALE,
    roofTanks: false,
    taxiColors: GERMAN_TAXI,
    busColors: [0x1c7c7d, 0xe2e4e0],
    backdrop: { heights: [12, 24], tall: 0.004 },
    landmarks: () => import('./landmarks/frankfurt.js'),
    course: () => import('../game/routes/frankfurt.js')
  },
  {
    name: 'berlin',
    label: 'Berlin — Mitte · Potsdamer Platz',
    region: 'Europe',
    code: 'b',
    engine: 'stream',
    dataDir: 'cities/berlin/',
    manhattan: false,
    theme: 'germany',
    scale: REAL_SCALE,
    roofTanks: false,
    taxiColors: GERMAN_TAXI,
    busColors: [0xf2c21a, 0xe8b814],
    backdrop: { heights: [14, 24], tall: 0.002 },
    landmarks: () => import('./landmarks/berlin.js'),
    course: () => import('../game/routes/berlin.js')
  },
  {
    name: 'chicago',
    label: 'Chicago — The Loop & Willis Tower',
    region: 'Americas',
    code: 'c',
    engine: 'stream',
    dataDir: 'cities/chicago/',
    manhattan: false,
    theme: 'chicago',
    scale: WORLD_CITY_SCALE,
    roofTanks: true,
    taxiColors: YELLOW_TAXI,
    busColors: [0xdce0e4, 0x2a5c99],
    backdrop: { openWater: { east: true }, heights: [12, 32], tall: 0.014 },
    landmarks: () => import('./landmarks/chicago.js'),
    course: () => import('../game/routes/chicago.js')
  },
  {
    name: 'hongkong',
    label: 'Hong Kong — Central & Victoria Harbour',
    region: 'Asia',
    code: 'h',
    engine: 'stream',
    dataDir: 'cities/hongkong/',
    manhattan: false,
    theme: 'hongkong',
    scale: WORLD_CITY_SCALE,
    roofTanks: false,
    taxiColors: HK_TAXI,
    busColors: [0xd4a448, 0xb82e2e, 0xe8c44a],
    backdrop: { openWater: { east: true, west: true }, heights: [18, 56], tall: 0.04 },
    landmarks: () => import('./landmarks/hongkong.js'),
    course: () => import('../game/routes/hongkong.js')
  },
  {
    name: 'dubai',
    label: 'Dubai — Burj Khalifa & Downtown',
    region: 'Middle East',
    code: 'd',
    engine: 'stream',
    dataDir: 'cities/dubai/',
    manhattan: false,
    theme: 'dubai',
    scale: REAL_SCALE,
    roofTanks: false,
    taxiColors: DUBAI_TAXI,
    busColors: [0xe6e4dc, 0xc8322c],
    backdrop: { openWater: { west: true }, heights: [12, 38], tall: 0.02 },
    landmarks: () => import('./landmarks/dubai.js'),
    course: () => import('../game/routes/dubai.js')
  },
  {
    name: 'london',
    label: 'London — City · The Shard · Canary Wharf',
    region: 'Europe',
    code: 'l',
    engine: 'stream',
    dataDir: 'cities/london/',
    manhattan: false,
    theme: 'london',
    scale: REAL_SCALE,
    roofTanks: false,
    taxiColors: BLACK_CAB,
    busColors: [0xb8252a, 0xc82c32],
    backdrop: { heights: [12, 26], tall: 0.006 },
    landmarks: () => import('./landmarks/london.js'),
    course: () => import('../game/routes/london.js')
  }
]

export const CITY_BY_NAME = new Map(CITY_LIST.map(c => [c.name, c]))
export const CITY_BY_CODE = Object.fromEntries(CITY_LIST.map(c => [c.code, c.name]))

export function getCity(name) {
  return CITY_BY_NAME.get(name) ?? CITY_LIST[0]
}

export function isStreamCity(name) {
  return getCity(name).engine === 'stream'
}

export async function loadStreamConfig(name) {
  const entry = getCity(name)
  if (entry.manhattan) return null
  const course = entry.course ? await entry.course() : null
  const groundsMod = entry.grounds ? await entry.grounds() : []
  const landmarksMod = entry.landmarks ? await entry.landmarks() : []
  const grounds = Array.isArray(groundsMod) ? groundsMod : (groundsMod?.grounds ?? groundsMod?.default ?? [])
  const landmarks = Array.isArray(landmarksMod) ? landmarksMod : (landmarksMod?.landmarks ?? landmarksMod?.default ?? [])
  const suppressZones = [...(entry.suppressZones || [])]
  for (const l of landmarks) {
    if (l.suppressZone) suppressZones.push(l.suppressZone)
    if (Array.isArray(l.suppressZones)) suppressZones.push(...l.suppressZones)
  }
  return {
    id: entry.name,
    manhattan: false,
    dataDir: entry.dataDir,
    course,
    grounds,
    landmarks,
    backdrop: entry.backdrop ?? {},
    summit: entry.summit ?? null,
    profile: {
      id: entry.name,
      manhattan: false,
      theme: entry.theme || 'manhattan',
      scale: entry.scale || null,
      roofTanks: !!entry.roofTanks,
      taxiColors: entry.taxiColors ?? null,
      busColors: entry.busColors ?? null,
      suppressBins: entry.suppressBins || [],
      suppressZones
    }
  }
}
