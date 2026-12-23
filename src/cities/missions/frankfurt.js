// Frankfurt: three missions off the city's course (game/missions/machine.js).
export const missions = [
  {id:'frankfurt-1', kind:'delivery', title:'Trading Floor', limit:90, par:45,
    brief:'Documents for a bank tower before the market opens.',
    points:[{leg:0,t:.55,side:90},{leg:2,t:.5,side:-110}]},
  {id:'frankfurt-2', kind:'chase', title:'Skyline Drone', limit:70, par:30,
    brief:'A film drone flew off its line. Catch it within eight metres.',
    points:[{leg:0,t:.5,side:60},{leg:1,t:.4,side:140},{leg:2,t:.6,side:-60},{leg:1,t:.8,side:-160}]},
  {id:'frankfurt-3', kind:'photo', title:'Mainhattan', limit:90, par:40, landmark:'start',
    brief:'From the gold roof, frame the start tower and press G.',
    points:[{leg:1,t:.25,side:150}]}
]
