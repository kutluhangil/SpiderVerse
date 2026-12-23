// Berlin: three missions off the city's course (game/missions/machine.js).
export const missions = [
  {id:'berlin-1', kind:'delivery', title:'Currywurst Courier', limit:90, par:45,
    brief:'A late lunch for a studio by Potsdamer Platz.',
    points:[{leg:0,t:.55,side:90},{leg:2,t:.5,side:-110}]},
  {id:'berlin-2', kind:'rescue', title:'Crane Crew', limit:150, par:75,
    brief:'Three riggers are stuck on a roof edge. Hold Swing beside each.',
    points:[{leg:0,t:.7,side:-140},{leg:1,t:.5,side:120},{leg:2,t:.3,side:-90}]},
  {id:'berlin-3', kind:'photo', title:'Mitte from Above', limit:90, par:40, landmark:'start',
    brief:'From the gold roof, frame the start tower and press G.',
    points:[{leg:1,t:.25,side:150}]}
]
