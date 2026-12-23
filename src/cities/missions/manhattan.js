// Manhattan: three missions off the city's course (game/missions/machine.js).
export const missions = [
  {id:'manhattan-1', kind:'delivery', title:'Rush Order', limit:90, par:45,
    brief:'A deli needs a lunch order across Midtown before it goes cold.',
    points:[{leg:0,t:.55,side:90},{leg:2,t:.5,side:-110}]},
  {id:'manhattan-2', kind:'rescue', title:'Window Washers', limit:150, par:75,
    brief:'Three window washers are stuck on a roof edge. Hold Swing beside each to lower them down.',
    points:[{leg:0,t:.7,side:-140},{leg:1,t:.5,side:120},{leg:2,t:.3,side:-90}]},
  {id:'manhattan-3', kind:'photo', title:'Top of the Town', limit:90, par:40, landmark:'start',
    brief:'Frame the tower you started on from the roof marked in gold, and press G.',
    points:[{leg:1,t:.25,side:150}]}
]
