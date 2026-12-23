// Leaving for another city: the picture tears into slipping bands, its
// plates out of register, and closes in the loading screen's ink before
// the page goes. The page it goes to opens the same bands the other way
// (arrive), so the change of city reads as one movement. With reduced
// motion it leaves at once and the next page only fades in.
const BANDS=9
const LONG=520
export const RIFT='swing-rift'

const still=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches

function veil(kind){
  const veil=document.createElement('div')
  veil.className='rift'+(kind?' '+kind:'')
  veil.setAttribute('aria-hidden','true')
  for(let i=0;i<BANDS;i++){
    const band=document.createElement('i')
    band.style.setProperty('--at',i/BANDS*100+'%')
    band.style.setProperty('--from',(i%2?-1:1)*(30+(i*53)%60)+'%')
    band.style.setProperty('--wait',(i*37)%140+'ms')
    veil.append(band)
  }
  document.body.append(veil)
  return veil
}

export function rift(go){
  try{sessionStorage.setItem(RIFT,'1')}catch{/* The next page only fades in. */}
  if(typeof document==='undefined'||still())return go()
  veil()
  setTimeout(go,LONG)
}

// On a page reached through a rift: the ink the head of the page laid
// over it (index.html, html[data-rift]) parts in bands to show it.
export function arrive(){
  if(typeof document==='undefined'||!('rift' in document.documentElement.dataset))return
  const open=veil(still()?'open calm':'open')
  delete document.documentElement.dataset.rift
  setTimeout(()=>open.remove(),LONG+300)
}
