// Dubai: three missions off the city's course (game/missions/machine.js).
export const missions = [
  {id:'dubai-1', kind:'delivery', title:'Desert Express', limit:90, par:45,
    brief:'A parcel for a hotel downtown, before the heat of the day.',
    points:[{leg:0,t:.55,side:90},{leg:2,t:.5,side:-110}]},
  {id:'dubai-2', kind:'chase', title:'Sky Show Drone', limit:70, par:30,
    brief:'A drone left the light show. Catch it within eight metres.',
    points:[{leg:0,t:.5,side:60},{leg:1,t:.4,side:140},{leg:2,t:.6,side:-60},{leg:1,t:.8,side:-160}]},
  {id:'dubai-3', kind:'photo', title:'Needle in the Sky', limit:90, par:40, landmark:'start',
    brief:'From the gold roof, frame the tower you started on and press G.',
    points:[{leg:1,t:.25,side:150}]}
]
