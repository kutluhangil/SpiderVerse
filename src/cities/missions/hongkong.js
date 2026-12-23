// Hong Kong: three missions off the city's course (game/missions/machine.js).
export const missions = [
  {id:'hongkong-1', kind:'delivery', title:'Dim Sum Dash', limit:90, par:45,
    brief:'A basket of dim sum for an office in Central.',
    points:[{leg:0,t:.55,side:90},{leg:2,t:.5,side:-110}]},
  {id:'hongkong-2', kind:'rescue', title:'Sign Fixers', limit:150, par:75,
    brief:'Three sign fixers are stuck by a roof edge. Hold Swing beside each.',
    points:[{leg:0,t:.7,side:-140},{leg:1,t:.5,side:120},{leg:2,t:.3,side:-90}]},
  {id:'hongkong-3', kind:'photo', title:'Harbour Lights', limit:90, par:40, landmark:'start',
    brief:'From the gold roof, frame the start tower and press G.',
    points:[{leg:1,t:.25,side:150}]}
]
