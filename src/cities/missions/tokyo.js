// Tokyo: three missions off the city's course (game/missions/machine.js).
export const missions = [
  {id:'tokyo-1', kind:'delivery', title:'Bento Express', limit:90, par:45,
    brief:'A bento box for a studio in Shibuya, on time.',
    points:[{leg:0,t:.55,side:90},{leg:2,t:.5,side:-110}]},
  {id:'tokyo-2', kind:'chase', title:'Runaway Drone', limit:70, par:30,
    brief:'A delivery drone is off its route. Catch it within eight metres.',
    points:[{leg:0,t:.5,side:60},{leg:1,t:.4,side:140},{leg:2,t:.6,side:-60},{leg:1,t:.8,side:-160}]},
  {id:'tokyo-3', kind:'photo', title:'Neon Postcard', limit:90, par:40, landmark:'start',
    brief:'From the gold roof, frame the start tower and press G.',
    points:[{leg:1,t:.25,side:150}]}
]
