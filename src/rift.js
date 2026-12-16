// Leaving for another city: the picture tears into slipping bands, its
// plates out of register, and closes in the loading screen's ink before
// the page goes. With reduced motion, or without a page, it goes at once.
const BANDS=9
const LONG=520

export function rift(go){
  const still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
  if(typeof document==='undefined'||still)return go()
  const veil=document.createElement('div')
  veil.className='rift'
  veil.setAttribute('aria-hidden','true')
  for(let i=0;i<BANDS;i++){
    const band=document.createElement('i')
    band.style.setProperty('--at',i/BANDS*100+'%')
    band.style.setProperty('--from',(i%2?-1:1)*(30+(i*53)%60)+'%')
    band.style.setProperty('--wait',(i*37)%140+'ms')
    veil.append(band)
  }
  document.body.append(veil)
  setTimeout(go,LONG)
}
