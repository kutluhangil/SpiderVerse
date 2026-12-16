// The figure's flourishes as they are picked (acrobat.js): a count that
// rises with each one and the last one's name, for the combo (game/combo.js)
// to read. Drawn only, as the tricks are: the motor never learns of them.
export const feats = {count:0, last:null}

export function feat(name) {
  feats.count++
  feats.last = name
}
