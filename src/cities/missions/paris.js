// Paris: three missions off the city's course (game/missions/machine.js).
export const missions = [
  {id:'paris-1', kind:'delivery', title:'Baguette at Speed', limit:90, par:45,
    brief:'A baguette for a café near the Trocadéro, still warm.',
    points:[{leg:0,t:.55,side:90},{leg:2,t:.5,side:-110}]},
  {id:'paris-2', kind:'rescue', title:'Roof Painters', limit:150, par:75,
    brief:'Three painters are stuck by a mansard edge. Hold Swing beside each.',
    points:[{leg:0,t:.7,side:-140},{leg:1,t:.5,side:120},{leg:2,t:.3,side:-90}]},
  {id:'paris-3', kind:'photo', title:'The Iron Lady', limit:90, par:40, landmark:'start',
    brief:'From the gold roof, frame the Eiffel Tower and press G.',
    points:[{leg:1,t:.25,side:150}]}
]
