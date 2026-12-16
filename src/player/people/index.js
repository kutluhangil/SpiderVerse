// Who can play. Rook is built in, from the scene pack. Each other person is
// a module and a model of their own (see scripts/person.py), fetched only
// when chosen, so the game loads no more for Rook than before. `picture` is
// their portrait, painted by the game itself (head and shoulders, in their
// own outfit), for the Character panel and its menu entry. `outfit` is the
// one they wear until the player picks another.
export const people = [
  {id:'rook', picture:new URL('../../../art/people/rook.webp',import.meta.url).href, name:'Rook', outfit:'tide'},
  {id:'spiderman', picture:new URL('../../../art/people/spiderman.webp',import.meta.url).href, name:'Spider-Man', outfit:'dusk', look:()=>import('./spiderman.js').then(m=>m.look)},
  {id:'miles', picture:new URL('../../../art/people/miles.webp',import.meta.url).href, name:'Miles', outfit:'dusk', look:()=>import('./miles.js').then(m=>m.look)},
  {id:'gwen', picture:new URL('../../../art/people/gwen.webp',import.meta.url).href, name:'Gwen', outfit:'chalk', look:()=>import('./gwen.js').then(m=>m.look)},
  {id:'symbiote', picture:new URL('../../../art/people/symbiote.webp',import.meta.url).href, name:'Symbiote', outfit:'dusk', look:()=>import('./symbiote.js').then(m=>m.look)},
  {id:'spider2099', picture:new URL('../../../art/people/spider2099.webp',import.meta.url).href, name:'2099', outfit:'dusk', look:()=>import('./spider2099.js').then(m=>m.look)},
  {id:'atlas', picture:new URL('../../../art/people/atlas.webp',import.meta.url).href, name:'Atlas', outfit:'moss', look:()=>import('./atlas.js').then(m=>m.look)},
  {id:'sora', picture:new URL('../../../art/people/sora.webp',import.meta.url).href, name:'Sora', outfit:'chalk', look:()=>import('./sora.js').then(m=>m.look)},
]
export const rook = people[0]
export const person = id => people.find(p => p.id === id)
