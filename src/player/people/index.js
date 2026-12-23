// Who can play. Rook is built in, from the scene pack. Each other person is
// a module and a model of their own (see scripts/person.py), fetched only
// when chosen, so the game loads no more for Rook than before. `picture` is
// their portrait, painted by the game itself (head and shoulders, in their
// own outfit), for the Character panel and its menu entry; `turn`, a strip
// of them turning full round for the title page (scripts/portraits.mjs
// --turn). `outfit` is the one they wear until the player picks another;
// `about`, a line for the title page.
export const people = [
  {id:'rook', picture:new URL('../../../art/people/rook.webp',import.meta.url).href, turn:new URL('../../../art/people/rook-turn.webp',import.meta.url).href, name:'Rook', about:'Paint on the jacket, cyan in the curls. Swings like every rooftop is home.', outfit:'tide'},
  {id:'nova', picture:new URL('../../../art/people/nova.webp',import.meta.url).href, turn:new URL('../../../art/people/nova-turn.webp',import.meta.url).href, name:'Nova', about:'Box braids up in a high tail, gold at the tie. Never takes the long way.', outfit:'chalk', look:()=>import('./nova.js').then(m=>m.look)},
  {id:'rafa', picture:new URL('../../../art/people/rafa.webp',import.meta.url).href, turn:new URL('../../../art/people/rafa-turn.webp',import.meta.url).href, name:'Rafa', about:'Quiff swept back, sun on the back. Lands every swing like a bow.', outfit:'dusk', look:()=>import('./rafa.js').then(m=>m.look)},
  {id:'ilse', picture:new URL('../../../art/people/ilse.webp',import.meta.url).href, turn:new URL('../../../art/people/ilse-turn.webp',import.meta.url).href, name:'Ilse', about:'Copper bun, freckles, a fox on the jacket. Reads the wind before every jump.', outfit:'moss', look:()=>import('./ilse.js').then(m=>m.look)},
  {id:'deniz', picture:new URL('../../../art/people/deniz.webp',import.meta.url).href, turn:new URL('../../../art/people/deniz-turn.webp',import.meta.url).href, name:'Deniz', about:'Round glasses, a full beard and an Iznik tulip. Plans the line, then flies it.', outfit:'tide', look:()=>import('./deniz.js').then(m=>m.look)},
  {id:'juno', picture:new URL('../../../art/people/juno.webp',import.meta.url).href, turn:new URL('../../../art/people/juno-turn.webp',import.meta.url).href, name:'Juno', about:'Teal mohawk, a row of rings in each ear. Bolts first, asks never.', outfit:'dusk', look:()=>import('./juno.js').then(m=>m.look)},
  {id:'atlas', picture:new URL('../../../art/people/atlas.webp',import.meta.url).href, turn:new URL('../../../art/people/atlas-turn.webp',import.meta.url).href, name:'Atlas', about:'Twists up top, quiet on the ground, loud in the air.', outfit:'moss', look:()=>import('./atlas.js').then(m=>m.look)},
  {id:'sora', picture:new URL('../../../art/people/sora.webp',import.meta.url).href, turn:new URL('../../../art/people/sora-turn.webp',import.meta.url).href, name:'Sora', about:'Goggles up, silver hair down. Chases sunsets from rooftop to rooftop.', outfit:'chalk', look:()=>import('./sora.js').then(m=>m.look)},
]
export const rook = people[0]
export const person = id => people.find(p => p.id === id)
