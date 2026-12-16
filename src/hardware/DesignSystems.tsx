import { useEffect, useRef, useState } from 'react'
import { PRODUCTS, media, BASE } from './data'
import './design-systems.css'

const keywords = [
 ['Ritual','빛을 밝히며 시작하는 명상'],
 ['Connection','일상과 명상을 잇는 경험'],
 ['Stillness','고요함을 담은 간결한 디자인'],
] as const
export function ServiceKeywords(){return <section className="hw-keywords" aria-label="서비스 핵심 가치">{keywords.map(([word,description])=><div key={word}><h2>{word}</h2><p>{description}</p></div>)}</section>}

const colors = [
 ['Primary dark','#080808','--ink, navigation'],['White','#FFFFFF','Concept page'],['Black','#000000','Prototype hero'],['Light divider','#C8C8C8','--line (Concept)'],['Dark divider','#3A3A3A','--line (Prototype)'],['Gray','#808080','Concept values, split'],['Light gray','#D9D9D9','Prototype values, QR border'],['Drawing','#9E9E9E','Dimension background'],['QR URL','#202020','QR link text']
]
const typography = [
 ['Home title','Italiana','132','in-sense','68','78–132 / 52–68 px','1 / 1',54],
 ['Concept title','Italiana','92','Concept Product','46','64–92 / 30–46 px','1.08 / 1.26',54],
 ['Prototype title','Italiana','104','Prototype','53','70–104 / 53 px','1.08 / 1.26',54],
 ['Split title','Italiana','62','Concept Product','23','32–62 / 16–23 px','1.58 / 32 px',54],
 ['Section title','Italiana','64','Design details','43','44–64 / 36–43 px','1.4',54],
 ['Keyword title','Italiana','64','Connection','30','64 / 30 px','1.2',48],
 ['Keyword description','Noto Sans KR','16','일상과 명상을 잇는 경험','14','16 / 14 px','1.5',16],
 ['Wordmark','Manrope','26','in-sense','22','26 / 22 px','36 px',26],
 ['Subtitle','Manrope','19','Incense lighting','15','19 / 15 px','28 px (desktop)',19],
 ['Navigation','Noto Sans KR','14','자세히 보기 →','14','14 / 14 px','44 / 38 px (split)',14],
 ['Caption','Noto Sans KR','16','사용 환경 예시','14','16 / 14 px','1.45 / 20 px',16],
 ['Spec label','Manrope','14','Dimensions','14','14 / 14 px','22 px',14],
 ['Spec value','IBM Plex Mono','14','H 365 x W 100 x L 235 mm','13','14 / 13 px','22 px',14],
 ['Annotation','Manrope','13','Magnetic connection','10','10–13 / 10 px','1.4',13],
 ['Footer','Manrope','22','in-sense','20','22 / 20 px','30 px',22]
] as const
const layout = [
 ['Reference width','1440 px','390 px'],['Gutter','clamp(24px, 3.889vw, 56px)','24 px'],['Fixed navigation','72 px','72 px'],['Home hero','100svh − 72 px, min 600 / max 1000','min 580 / max 850 px'],['Service keywords','260 px / 3 columns','330 px / 1 column'],['Keyword spacing','12 px title–body','5 px title–body / 20 px groups'],['Detail hero','540–900 px','620 px'],['Split','590–880 px','570 px'],['Overview','2 columns / 40 px gap','1 column / 28 px gap'],['Design details','3 columns / 20 px gap','1 column / 32 px gap'],['In use','Concept 2 / Prototype 3 columns','1 column / 32 px gap'],['Specifications','2 columns / 40 px gap','1 column / 28 px gap'],['Footer','120 px','108 px']
]
const gallery = {
 product: [['Hero','concept-hero.png'],['Overview','concept-overview.png'],['Side','concept-side.png'],['Magnetic','concept-magnetic.png'],['Bottom','concept-bottom.png'],['Lighting in use','concept-use-1.png'],['Interior','concept-use-2.png'],['Ignition','concept-use-3.png'],['Detachable base','concept-use-4.png']],
 prototype: [['Hero','prototype-hero.png'],['Overview','prototype-overview.png'],['Side','prototype-side.png'],['Rear','prototype-rear.png'],['Detail','prototype-detail.png'],['Lighting on','prototype-use-1.png'],['Lighting off','prototype-use-2.png'],['Interior','prototype-use-3.png']]
}
function Pic({file,alt,className=''}:{file:string;alt:string;className?:string}){return <img className={className} src={media(file)} alt={alt} loading="lazy"/>}
function KeywordExample({mobile=false}:{mobile?:boolean}){return <div className={mobile?'ds-keyword-example ds-keyword-mobile':'ds-keyword-example ds-keyword-desktop'}>{keywords.map(([word,description])=><div key={word}><h3>{word}</h3><p>{description}</p></div>)}</div>}
function Theme({prototype=false}:{prototype?:boolean}){const p=PRODUCTS[prototype?'prototype':'product'];return <figure><div className={'ds-theme '+(prototype?'ds-theme-dark':'ds-theme-light')}><h3>{p.title}</h3><Pic file={p.hero} alt={p.title}/><span>{prototype?'← 자세히 보기':'자세히 보기 →'}</span></div><figcaption>{prototype?'Dark: Prototype':'Light: Concept Product'}<small>{prototype?'#080808 / #FFFFFF / line #3A3A3A':'#FFFFFF / #080808 / line #C8C8C8'}</small></figcaption></figure>}
function QRExample(){return <div className="ds-qr"><div>모바일로 열기 <Pic file="qr-close.svg" alt="" /></div><Pic file="meditation-qr.svg" alt="명상 웹사이트 QR 코드"/><small>sindgjj.github.io/designproto1/</small></div>}
function QRIcon(){return <span className="hw-qr-icon"><Pic file="qr-icon-outer.svg" alt=""/><Pic file="qr-icon-inner.svg" alt=""/></span>}
function SpecExample(){return <div className="ds-spec-demo"><h3>Specifications</h3><dl>{[['Dimensions',PRODUCTS.product.dimensions],['Materials','—'],['Features','—']].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>}
function ScreenPreview({route,mobile,height}:{route:string;mobile:boolean;height:number}){
 const holder=useRef<HTMLDivElement>(null),frame=useRef<HTMLIFrameElement>(null)
 const width=mobile?390:1440
 const [scale,setScale]=useState(0),[fullHeight,setFullHeight]=useState(height)
 useEffect(()=>{const n=holder.current;if(!n)return;const measure=()=>setScale(n.clientWidth/width);measure();const ro=new ResizeObserver(measure);ro.observe(n);return()=>ro.disconnect()},[width])
 function measureHeight(){const el=frame.current;const doc=el?.contentDocument;if(!doc)return;const content=doc.querySelector('.hw-main') as HTMLElement|null;if(content)setFullHeight(Math.ceil(content.getBoundingClientRect().height))}
 return <div ref={holder} className="ds-screen-preview" style={{height:scale?fullHeight*scale:0}}><iframe ref={frame} title={(mobile?'Mobile':'Desktop')+' '+(route||'Home')} src={BASE+'hardware/?reference='+(mobile?'mobile':'desktop')+(route?'#'+route:'')} tabIndex={-1} loading="lazy" onLoad={measureHeight} style={{width,height:fullHeight,transform:'scale('+scale+')'}}/></div>
}
export default function DesignSystems(){return <article className="hw-ds">
 <section className="ds-cover"><p className="hw-wordmark">in-sense</p><h1>Design System</h1><p>Product showcase website</p></section>
 <section className="ds-section ds-colors"><h2>Color</h2><div className="ds-color-grid">{colors.map(([name,hex,role])=><figure key={name}><div className="ds-swatch" style={{backgroundColor:hex,border:hex==='#FFFFFF'?'1px solid #C8C8C8':undefined}}/><figcaption>{name}<small>{hex} / {role}</small></figcaption></figure>)}</div></section>
 <section className="ds-section"><h2>Typography</h2><div className="ds-type-head"><span>Style / Font</span><span>Specimen</span><span>Mobile max</span><span>Specification</span></div>{typography.map(([style,font,desktop,sample,mobile,range,lh,size])=><div className="ds-type-row" key={style}><div>{style}<small>{font} {desktop} px</small></div><p className="ds-sample" style={{fontFamily:font,fontSize:size,lineHeight:1.15}}>{sample}</p><p className="ds-type-mobile">{mobile} px</p><p className="ds-type-rule">{range}<br/>LH {lh} / LS 0</p></div>)}<p className="ds-note">Regular 400. 제목 예시는 축소 표시.</p></section>
 <section className="ds-section"><h2>Themes &amp; layout</h2><div className="ds-two"><Theme/><Theme prototype/></div><div className="ds-layout-head"><span>Layout</span><span>Desktop</span><span>Mobile</span></div>{layout.map(([name,d,m])=><div className="ds-layout-row" key={name}><span>{name}</span><span>{d}</span><span>{m}</span></div>)}<p className="ds-note">Mobile ≤ 767 px. 350 px 이하에서는 링크와 Prototype 제목 축소.</p></section>
 <section className="ds-section ds-dark"><h2>UI elements</h2><div className="ds-nav-demo"><span className="hw-wordmark">in-sense</span><span>Meditation ↗ <QRIcon/></span></div><p className="ds-mono">Fixed header: 72 px / QR target: 34 × 44 px / Link min-height: 44 px</p>
 <div className="ds-two ds-ui-grid"><div><div className="ds-link-demo">{['← 제품 선택','자세히 보기 →','맨 위로 ↑','Meditation ↗'].map(v=><p key={v}>{v}</p>)}</div><p className="ds-mono">Hover opacity 0.8. Focus outline 2 px, offset 4 px.</p></div><div><div className="ds-qr-layout"><QRExample/><p className="ds-mono">Popup: 304 × 336 px<br/>QR: 222 × 222 px<br/>Close target: 36 × 36 px<br/>Backdrop: #080808 / 60%<br/>명상 웹사이트 접속</p></div><p className="ds-note">모바일과 데스크탑에서 동일한 QR 팝업 사용.</p></div><div><div className="ds-icons">{[['↓','Scroll'],['←','Back'],['→','Next'],['↑','Top'],['↗','External']].map(([icon,name])=><figure key={name}><span>{icon}</span><figcaption>{name}</figcaption></figure>)}</div><div className="ds-icon-detail"><QRIcon/><small>QR 22 px</small><span className="ds-close"><Pic file="qr-close.svg" alt=""/></span><small>Close 16 px</small></div></div><div><SpecExample/><p className="ds-note">미입력 항목은 — 표기.</p></div><div><h3>Product annotation</h3><div className="ds-annotation"><div><Pic file="concept-magnetic.png" alt="분리되는 인센스 받침"/><span>Magnetic connection</span><Pic file="magnetic-leader.svg" alt="" className="ds-leader"/></div><p className="ds-mono">Magnetic connection<br/>Manrope 10–13 px<br/>기존 지시선 벡터 사용</p></div></div></div>
 <div className="ds-keyword-showcase"><h3>Service keywords</h3><div><figure><figcaption>Desktop / 1440 × 260 px</figcaption><KeywordExample/></figure><figure><figcaption>Mobile / 390 × 330 px</figcaption><KeywordExample mobile/></figure></div><p className="ds-note">PC 3열, 모바일 세로 배열.</p></div><div className="ds-footer-example"><p>Design Systems →</p><p className="ds-note">메인 페이지 푸터에서 디자인 시스템으로 이동. 링크 터치 영역 44 px.</p></div></section>
 <section className="ds-section"><h2>Motion &amp; navigation</h2><h3>Hero playback</h3><div className="ds-two ds-motion-hero"><div className="ds-poster"><Pic file="concept-hero.png" alt="Concept hero poster"/><div><h3>in-sense</h3><p>Incense lighting</p></div></div><div><p>0–2 s: poster<br/>After 2 s: muted, inline video plays once.<br/>During playback: logo and subtitle remain visible.<br/>At end: last frame remains visible.<br/>Playback failure or reduced motion: poster retained.</p><p className="ds-mono ds-note">hardware/videos/operation.mp4</p></div></div><h3 className="ds-subheading">Split navigation</h3><div className="ds-three">{[[50,'50:50 / Default'],[75,'75:25 / Concept'],[25,'25:75 / Prototype']].map(([ratio,label])=><figure key={label}><div className="ds-split-example" style={{gridTemplateColumns:ratio+'% '+(100-Number(ratio))+'%'}}><div><h4>Concept Product</h4><Pic file="concept-hero.png" alt="Concept Product"/></div><div><h4>Prototype</h4><Pic file="prototype-hero.png" alt="Prototype"/></div></div><figcaption>{label}</figcaption></figure>)}</div><p className="ds-note">클릭으로 상세 페이지 이동. 드래그 비율 ≥75%는 Concept, ≤25%는 Prototype으로 이동. 그 외 50:50 복귀. 전환 0.5 s ease, 드래그 중 전환 없음.</p></section>
 <section className="ds-section ds-dark ds-gallery"><h2>Product imagery</h2>{(['product','prototype'] as const).map(key=><div key={key}><h3>{PRODUCTS[key].title}</h3><div className="ds-gallery-grid">{gallery[key].map(([name,file])=><figure key={file}><Pic file={file} alt={name}/><figcaption>{name}<small>{file}</small></figcaption></figure>)}</div></div>)}<p className="ds-note">원본 비율 유지. 모바일 hero와 split에 cover 적용.</p><p className="ds-mono">public/hardware/images/</p></section>
 <section className="ds-section"><h2>Dimension drawings</h2><div className="ds-two">{(['product','prototype'] as const).map(key=><figure key={key}><h3 className="ds-drawing-title">{PRODUCTS[key].title}</h3><Pic file={PRODUCTS[key].drawing} alt={PRODUCTS[key].drawingAlt}/><figcaption className="ds-mono">{PRODUCTS[key].dimensions}<small>{PRODUCTS[key].drawing}</small></figcaption></figure>)}</div></section>
 <section className="ds-section ds-screen-section"><h2>Screen reference</h2><div className="ds-three">{[['Home','',2060,1852],['Concept Product','product',3816,4224],['Prototype','prototype',3135,3936]].map(([title,route,d,m])=><div key={title}><h3>{title}</h3><div className="ds-screen-pair"><figure><ScreenPreview route={String(route)} mobile={false} height={Number(d)}/><figcaption>1440 px</figcaption></figure><figure><ScreenPreview route={String(route)} mobile height={Number(m)}/><figcaption>390 px</figcaption></figure></div></div>)}</div></section>
 </article>}
