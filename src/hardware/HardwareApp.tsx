import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent, MouseEvent as ReactMouseEvent } from 'react'
import { PRODUCTS, MEDITATION_URL, OPERATION_VIDEO, media, routeFromHash, swipeDestination } from './data'
import type { Photo, ProductKey, HardwareRoute } from './data'
import DesignSystems, { ServiceKeywords } from './DesignSystems'
const referenceMode = new URLSearchParams(window.location.search).get('reference')
if(referenceMode === 'desktop' || referenceMode === 'mobile') document.documentElement.dataset.hwReference = referenceMode

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
function scrollToTop() { window.scrollTo({ top: 0, behavior: reducedMotion() ? 'instant' : 'smooth' }) }
function scrollToSelection() { document.getElementById('selection')?.scrollIntoView({behavior: reducedMotion() ? 'instant' : 'smooth', block:'start'}) }
function go(route: HardwareRoute | 'selection') { const hash = route === 'home' ? '' : `#${route}`; if (window.location.hash === hash) { if (route === 'selection') scrollToSelection(); else scrollToTop(); } else if (route === 'home') { window.location.hash = ''; } else window.location.hash = hash; }

function Navigation({designSystems=false}:{designSystems?:boolean}) {
  const dialog = useRef<HTMLDialogElement>(null)
  return <>
    <header className="hw-nav"><div className="hw-nav-inner">
      <a className={designSystems?"hw-ds-return":"hw-wordmark"} href="#" onClick={e=>{e.preventDefault();go('home')}}>{designSystems?"← in-sense":"in-sense"}</a>
      {designSystems?<span className="hw-ds-nav-label">Design Systems</span>:<div className="hw-nav-actions"><a href={MEDITATION_URL}>Meditation ↗</a><button className="hw-qr-button" aria-label="모바일 QR 열기" onClick={()=>dialog.current?.showModal()}><span className="hw-qr-icon"><img src={media('qr-icon-outer.svg')} alt=""/><img src={media('qr-icon-inner.svg')} alt=""/></span></button></div>}
    </div></header>
    <dialog ref={dialog} className="hw-qr-dialog" onClick={e=>{if(e.target===e.currentTarget) e.currentTarget.close()}} aria-labelledby="qr-title">
      <div className="hw-qr-content"><h2 id="qr-title">모바일로 열기</h2><button className="hw-qr-close" aria-label="닫기" onClick={()=>dialog.current?.close()}><img src={media('qr-close.svg')} alt=""/></button><a href={MEDITATION_URL}><img className="hw-qr-image" src={media('meditation-qr.svg')} alt="명상 웹사이트 QR 코드"/></a><a className="hw-qr-url" href={MEDITATION_URL}>sindgjj.github.io/designproto1/</a></div>
    </dialog>
  </>
}
function Footer({home=false}:{home?:boolean}){return <footer className={`hw-footer${home?" hw-footer-home":""}`}><span className="hw-wordmark">in-sense</span>{home&&<a className="hw-ds-link" href="#design-systems" onClick={e=>{e.preventDefault();go("design-systems")}}>Design Systems →</a>}<button onClick={scrollToTop}>맨 위로 ↑</button></footer>}

function OperationHero({active}:{active:boolean}) {
  const video=useRef<HTMLVideoElement>(null), attempted=useRef(false), [playing,setPlaying]=useState(false), [failed,setFailed]=useState(false)
  useEffect(()=>{
    if(referenceMode || !active || attempted.current || failed || reducedMotion()) return
    const timer=window.setTimeout(()=>{
      if(!video.current) return
      attempted.current=true
      video.current.play().catch(()=>setFailed(true))
    },2000)
    return ()=>window.clearTimeout(timer)
  },[active,failed])
  return <section className={`hw-hero hw-home-hero${playing&&!failed?' hw-motion-started':''}`}>
    <div className="hw-hero-media"><img className="hw-hero-poster" src={media('concept-hero.png')} alt="in-sense 콘셉트 제품" fetchPriority="high"/>{!referenceMode&&!failed&&<video ref={video} className="hw-hero-video" src={OPERATION_VIDEO} poster={media('concept-hero.png')} muted playsInline preload="auto" onPlaying={()=>setPlaying(true)} onError={()=>{setFailed(true);setPlaying(false)}} aria-hidden="true"/>}</div>
    <div className="hw-hero-copy"><h1>in-sense</h1><p>Incense lighting</p></div><button className="hw-down" aria-label="제품 선택으로 이동" onClick={scrollToSelection}>↓</button>
  </section>
}

type Drag = {id:number; x:number; y:number; start:number; active:boolean}
function SplitNavigation(){
  const [ratio,setRatio]=useState(.5),[dragging,setDragging]=useState(false),[transitioning,setTransitioning]=useState(false)
  const drag=useRef<Drag|null>(null), ratioRef=useRef(.5), suppress=useRef(false), timer=useRef<number|null>(null)
  const update=(value:number)=>{ratioRef.current=value;setRatio(value)}
  useEffect(()=>()=>{if(timer.current!==null)window.clearTimeout(timer.current)},[])
  function down(e:ReactPointerEvent<HTMLElement>){if(transitioning||!e.isPrimary||e.button!==0)return;suppress.current=false;drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,start:ratioRef.current,active:false}}
  function move(e:ReactPointerEvent<HTMLElement>){const d=drag.current;if(!d||d.id!==e.pointerId)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(!d.active){if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){drag.current=null;return}if(Math.abs(dx)<9||Math.abs(dx)<Math.abs(dy))return;d.active=true;setDragging(true);suppress.current=true;e.currentTarget.setPointerCapture(e.pointerId)}update(Math.min(1,Math.max(0,d.start+dx/e.currentTarget.getBoundingClientRect().width)))}
  function finish(e:ReactPointerEvent<HTMLElement>,cancel=false){const d=drag.current;if(!d||d.id!==e.pointerId)return;drag.current=null;if(!d.active)return;setDragging(false);const target=cancel?null:swipeDestination(ratioRef.current);if(!target){update(.5);return}setTransitioning(true);update(target==='product'?1:0);timer.current=window.setTimeout(()=>{go(target);setTransitioning(false);update(.5)},reducedMotion()?0:500)}
  function click(e:ReactMouseEvent<HTMLAnchorElement>,target:ProductKey){if(suppress.current||transitioning){e.preventDefault();suppress.current=false;return}e.preventDefault();go(target)}
  return <section id="selection" className={`hw-split${dragging?' hw-dragging':''}`} aria-label="제품 선택" style={{'--split':`${ratio*100}%`} as CSSProperties} onPointerDown={down} onPointerMove={move} onPointerUp={e=>finish(e)} onPointerCancel={e=>finish(e,true)} onLostPointerCapture={e=>finish(e,true)}>
    {(['product','prototype'] as const).map(key=><a key={key} className={`hw-panel hw-panel-${key}`} href={`#${key}`} onClick={e=>click(e,key)} onDragStart={e=>e.preventDefault()}><div className="hw-panel-art"><img src={media(PRODUCTS[key].hero)} alt="" draggable={false}/></div><h2>{PRODUCTS[key].title}</h2><span className="hw-panel-link">{key==='product'?'자세히 보기 →':'← 자세히 보기'}</span></a>)}
    <div className="hw-boundary" aria-hidden="true"/>
  </section>
}

function Image({photo,className=''}:{photo:Photo;className?:string}){return <figure className={`hw-figure ${className}`}><div className={`hw-photo${photo.magnetic?' hw-magnetic':''}`}><img loading="lazy" src={media(photo.file)} alt={photo.alt}/>{photo.magnetic&&<div className="hw-magnetic-note" aria-hidden="true"><span>Magnetic connection</span><img className="hw-leader" src={media('magnetic-leader.svg')} alt=""/></div>}</div>{photo.caption&&<figcaption>{photo.caption}</figcaption>}</figure>}
function ProductPage({kind}:{kind:ProductKey}){const p=PRODUCTS[kind];return <article className={`hw-product hw-${kind}`}>
  <section className="hw-hero hw-detail-hero"><div className="hw-hero-media"><img src={media(p.hero)} alt={p.title} fetchPriority="high"/></div><h1>{p.title}</h1><a href="#selection" className="hw-back" onClick={e=>{e.preventDefault();go('selection')}}>←&nbsp; 제품 선택</a></section>
  <section className="hw-section hw-overview"><h2>{p.overviewTitle}</h2><Image photo={p.overview}/></section>
  <section className="hw-section hw-details"><h2>Design details</h2><div className="hw-details-grid">{p.details.map(photo=><Image key={photo.file} photo={photo}/>)}</div></section>
  <section className="hw-section hw-usage"><h2>In use</h2><div className="hw-usage-grid">{p.usage.map(photo=><Image key={photo.file} photo={photo}/>)}</div></section>
  <section className="hw-section hw-specifications"><div className="hw-spec-text"><h2>Specifications</h2><dl>{[['Dimensions',p.dimensions],['Materials',p.materials],['Features',p.features]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></div><img className="hw-drawing" src={media(p.drawing)} alt={p.drawingAlt} loading="lazy"/><a className="hw-other" href={kind==='product'?'#prototype':'#product'}>{kind==='product'?'Prototype  →':'←  Concept Product'}</a></section>
  <Footer/>
</article>}
export default function HardwareApp(){
  const [hash,setHash]=useState(window.location.hash);const route=routeFromHash(hash)
  useEffect(()=>{const handler=()=>setHash(window.location.hash);window.addEventListener('hashchange',handler);return()=>window.removeEventListener('hashchange',handler)},[])
  useEffect(()=>{document.title=route==='home'?'in-sense — Incense lighting':route==='design-systems'?'in-sense — Design Systems':`in-sense — ${PRODUCTS[route].title}`;const frame=requestAnimationFrame(()=>{if(hash==='#selection') document.getElementById('selection')?.scrollIntoView({behavior:'instant',block:'start'});else window.scrollTo({top:0,behavior:'instant'})});return()=>cancelAnimationFrame(frame)},[hash,route])
  return <><Navigation designSystems={route==='design-systems'}/><main className="hw-main"><div hidden={route!=='home'} className="hw-home"><OperationHero active={route==='home'}/><ServiceKeywords/><SplitNavigation/><Footer home/></div>{route==='design-systems'?<DesignSystems/>:route!=='home'&&<ProductPage key={route} kind={route}/>}</main></>
}
