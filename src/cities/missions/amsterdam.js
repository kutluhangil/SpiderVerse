// Amsterdam: three missions off the city's course (game/missions/machine.js).
export const missions = [
  {id:'amsterdam-1', kind:'delivery', title:'Stroopwafel Drop', limit:90, par:45,
    brief:'A box of stroopwafels for the Zuidas, dry if you can.',
    points:[{leg:0,t:.55,side:90},{leg:2,t:.5,side:-110}]},
  {id:'amsterdam-2', kind:'rescue', title:'Gable Rescue', limit:150, par:75,
    brief:'Three window cleaners are stuck high up. Hold Swing beside each.',
    points:[{leg:0,t:.7,side:-140},{leg:1,t:.5,side:120},{leg:2,t:.3,side:-90}]},
  {id:'amsterdam-3', kind:'photo', title:'City of Canals', limit:90, par:40, landmark:'start',
    brief:'From the gold roof, frame the start tower and press G.',
    points:[{leg:1,t:.25,side:150}]}
]
