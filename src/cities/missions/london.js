// London: three missions off the city's course (game/missions/machine.js).
export const missions = [
  {id:'london-1', kind:'delivery', title:'Fish and Chips', limit:90, par:45,
    brief:'An order for a trading floor in the City, wrapped and hot.',
    points:[{leg:0,t:.55,side:90},{leg:2,t:.5,side:-110}]},
  {id:'london-2', kind:'rescue', title:'Stuck Steeplejacks', limit:150, par:75,
    brief:'Three steeplejacks are stuck on a roof edge. Hold Swing beside each.',
    points:[{leg:0,t:.7,side:-140},{leg:1,t:.5,side:120},{leg:2,t:.3,side:-90}]},
  {id:'london-3', kind:'photo', title:'The Shard', limit:90, par:40, landmark:'start',
    brief:'From the gold roof, frame the start tower and press G.',
    points:[{leg:1,t:.25,side:150}]}
]
