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
// the sheet shows. Both stay off the runner, the rope and the rings.
export const CITY_LOOKS = {
  // Manga screen tone and neon.
  tokyo: {scale:{screen:1.35,ink:1.15,glow:1.3},sign:{kind:'cel'},paper:{tint:[1,1,1],grain:.5}},
  // Neon, lit rooms and dense dots.
  hongkong: {scale:{screen:1.2,glow:1.4,rooms:1.2},sign:{kind:'riso'},paper:{tint:[.99,.96,.92],grain:.7}},
  // Ink drawing: hatching over dots, a cooler shade.
  london: {scale:{screen:.6,hatch:1.45,ink:1.2,glow:.7},lift:{group:.25},sign:{kind:'noir'},paper:{tint:[.93,.95,.98],grain:.5}},
  // Watercolour: softer lines, haze between the roofs.
  paris: {scale:{ink:.75,hatch:.7,screen:.8},lift:{layers:.3},sign:{kind:'watercolour'},paper:{tint:[1,.97,.9],grain:1}},
  // Woodcut: heavy contours and hatching, plates further apart.
  germany: {scale:{ink:1.35,hatch:1.3,plates:1.2},sign:{kind:'woodcut'},paper:{tint:[.97,.93,.86],grain:1}},
  // Bright print, warm halos.
  istanbul: {scale:{plates:1.2,glow:1.15,screen:1.1},sign:{kind:'ebru'},paper:{tint:[1,.95,.84],grain:.8}},
  // Gold and glass.
  dubai: {scale:{glow:1.35,glass:1.2,rim:1.2,hatch:.7},sign:{kind:'deco'},paper:{tint:[1,.95,.82],grain:.5}},
  // Soft canal light.
  netherlands: {scale:{hatch:.85,ink:.9},lift:{layers:.2},sign:{kind:'delft'},paper:{tint:[.94,.97,1],grain:.5}}
}

export const cityLook = theme => CITY_LOOKS[theme] ?? {}
