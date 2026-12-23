// Rotterdam: three missions off the city's course (game/missions/machine.js).
export const missions = [
  {id:'rotterdam-1', kind:'delivery', title:'Harbour Papers', limit:90, par:45,
    brief:'Customs papers for a ship leaving on the Maas.',
    points:[{leg:0,t:.55,side:90},{leg:2,t:.5,side:-110}]},
  {id:'rotterdam-2', kind:'chase', title:'Drone over the Maas', limit:70, par:30,
    brief:'A survey drone broke loose. Catch it within eight metres.',
    points:[{leg:0,t:.5,side:60},{leg:1,t:.4,side:140},{leg:2,t:.6,side:-60},{leg:1,t:.8,side:-160}]},
  {id:'rotterdam-3', kind:'photo', title:'Skyline on the Maas', limit:90, par:40, landmark:'start',
    brief:'From the gold roof, frame the start tower and press G.',
    points:[{leg:1,t:.25,side:150}]}
]
