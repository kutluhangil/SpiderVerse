// Each world city drawn in its own print, over the same painted render:
// gains of the print (render/look.js) scaled, and the tone groups or the
// layered air lifted a little. Manhattan, Sunset City and Chicago keep the
// plain print.
//   screen  halftone dots   hatch  shadow lines    ink     contours
//   plates  misregistration  glow  lamp halos      rim     lit edges
//   glass   mirrored sky     rooms window colours  group   tone families
//   layers  stepped haze between skylines
// sign is the city's own technique and paper the sheet it is printed on
// (render/sign.frag): tint multiplies the light tones, grain is how much of
// the sheet shows. Both stay off the runner, the rope and the rings. air is
// the tint of the city's own haze by day and at night (render/hour.js); the
// golden hour is every city's as painted. breath is what hangs in the air
// (render/breath.js): its tint, how thick it lies over a kilometre of
// street, how fast it thins with each metre up, how far off it begins.
// lamps is the colour of its street lamps and of the rooms behind its
// windows (render/night.js).
export const CITY_LOOKS = {
  // Manga screen tone and neon.
  tokyo: {air:[1,.97,1.03],lamps:[1,.70,.46],scale:{screen:1.35,ink:1.15,glow:1.3},sign:{kind:'cel'},paper:{tint:[1,1,1],grain:.5}},
  // Neon, lit rooms and dense dots.
  hongkong: {air:[.93,1.01,1.02],breath:{tint:[.66,.83,.88],thick:.36,fall:.0045,from:140},lamps:[1,.64,.40],scale:{screen:1.2,glow:1.4,rooms:1.2},sign:{kind:'riso'},paper:{tint:[.99,.96,.92],grain:.7}},
  // Ink drawing: hatching over dots, a cooler shade.
  london: {air:[.93,.97,.99],breath:{tint:[.74,.79,.83],thick:1.32,fall:.025,from:85},lamps:[1,.66,.32],scale:{screen:.6,hatch:1.45,ink:1.2,glow:.7},lift:{group:.25},sign:{kind:'noir'},paper:{tint:[.93,.95,.98],grain:.5}},
  // Watercolour: softer lines, haze between the roofs.
  paris: {air:[1.03,.99,.96],lamps:[1,.68,.36],scale:{ink:.75,hatch:.7,screen:.8},lift:{layers:.3},sign:{kind:'watercolour'},paper:{tint:[1,.97,.9],grain:1}},
  // Woodcut: heavy contours and hatching, plates further apart.
  germany: {air:[1,1,.95],lamps:[1,.64,.32],scale:{ink:1.35,hatch:1.3,plates:1.2},sign:{kind:'woodcut'},paper:{tint:[.97,.93,.86],grain:1}},
  // Bright print, warm halos.
  istanbul: {air:[1.065,1,.905],breath:{tint:[.94,.865,.81],thick:1.15,fall:.045,from:220},lamps:[1,.57,.24],scale:{plates:1.2,glow:1.15,screen:1.1},sign:{kind:'ebru'},paper:{tint:[1,.95,.84],grain:.8}},
  // Gold and glass.
  dubai: {air:[1.08,.99,.86],breath:{tint:[.95,.80,.60],thick:.42,fall:.0075,from:160},lamps:[1,.74,.42],scale:{glow:1.35,glass:1.2,rim:1.2,hatch:.7},sign:{kind:'deco'},paper:{tint:[1,.95,.82],grain:.5}},
  // Soft canal light.
  netherlands: {air:[.97,1,1.03],breath:{tint:[.80,.87,.93],thick:.6,fall:.05,from:180},lamps:[1,.60,.27],scale:{hatch:.85,ink:.9},lift:{layers:.2},sign:{kind:'delft'},paper:{tint:[.94,.97,1],grain:.5}}
}

export const cityLook = theme => CITY_LOOKS[theme] ?? {}
