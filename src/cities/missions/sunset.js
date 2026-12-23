// Sunset City: three missions off the city's course (game/missions/machine.js).
export const missions = [
  {id:'sunset-1', kind:'delivery', title:'Last Light Parcel', limit:90, par:45,
    brief:'Get the parcel across town before the sun is down.',
    points:[{leg:0,t:.55,side:90},{leg:2,t:.5,side:-110}]},
  {id:'sunset-2', kind:'chase', title:'Loose Drone', limit:70, par:30,
    brief:'A camera drone slipped its tether. Catch it within eight metres.',
    points:[{leg:0,t:.5,side:60},{leg:1,t:.4,side:140},{leg:2,t:.6,side:-60},{leg:1,t:.8,side:-160}]},
  {id:'sunset-3', kind:'photo', title:'Golden Hour', limit:90, par:40, landmark:'start',
    brief:'From the gold roof, frame the start tower and press G.',
    points:[{leg:1,t:.25,side:150}]}
]
