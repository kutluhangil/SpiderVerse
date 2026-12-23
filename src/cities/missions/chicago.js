// Chicago: three missions off the city's course (game/missions/machine.js).
export const missions = [
  {id:'chicago-1', kind:'delivery', title:'Deep Dish Delivery', limit:90, par:45,
    brief:'A deep-dish pizza for the Loop, still hot.',
    points:[{leg:0,t:.55,side:90},{leg:2,t:.5,side:-110}]},
  {id:'chicago-2', kind:'chase', title:'Lake Wind Drone', limit:70, par:30,
    brief:'The wind off the lake took a drone. Catch it within eight metres.',
    points:[{leg:0,t:.5,side:60},{leg:1,t:.4,side:140},{leg:2,t:.6,side:-60},{leg:1,t:.8,side:-160}]},
  {id:'chicago-3', kind:'photo', title:'Windy City', limit:90, par:40, landmark:'start',
    brief:'From the gold roof, frame the start tower and press G.',
    points:[{leg:1,t:.25,side:150}]}
]
