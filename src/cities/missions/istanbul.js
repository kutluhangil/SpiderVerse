// Istanbul: three missions off the city's course (game/missions/machine.js).
export const missions = [
  {id:'istanbul-1', kind:'delivery', title:'Simit Run', limit:90, par:45,
    brief:'Fresh simit for an office tower in Maslak. Keep it out of the water.',
    points:[{leg:0,t:.55,side:90},{leg:2,t:.5,side:-110}]},
  {id:'istanbul-2', kind:'rescue', title:'Stuck on the Roof', limit:150, par:75,
    brief:'Three painters are stuck on a roof edge in Levent. Hold Swing beside each.',
    points:[{leg:0,t:.7,side:-140},{leg:1,t:.5,side:120},{leg:2,t:.3,side:-90}]},
  {id:'istanbul-3', kind:'photo', title:'Over the Strait', limit:90, par:40, landmark:'start',
    brief:'From the gold roof, frame the tower you started on and press G.',
    points:[{leg:1,t:.25,side:150}]}
]
