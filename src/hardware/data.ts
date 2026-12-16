export type ProductKey = 'product' | 'prototype'
export type Photo = { file: string; alt: string; caption?: string; magnetic?: boolean }
export type Product = { title: string; overviewTitle: string; hero: string; overview: Photo; details: Photo[]; usage: Photo[]; dimensions: string; materials: string; features: string; drawing: string; drawingAlt: string }
const photo = (file: string, alt: string, caption?: string): Photo => ({ file, alt, caption })
export const PRODUCTS: Record<ProductKey, Product> = {
  product: {
    title: 'Concept Product', overviewTitle: 'Product overview', hero: 'concept-hero.png',
    overview: photo('concept-overview.png','콘셉트 제품 후면'),
    details: [photo('concept-side.png','콘셉트 제품 측면'), { ...photo('concept-magnetic.png','분리되는 인센스 받침'), magnetic: true }, photo('concept-bottom.png','조명 하부 디테일')],
    usage: [photo('concept-use-1.png','점등된 인센스 조명','인센스 스틱에 불을 붙이면 점등되는 인터렉션'),photo('concept-use-2.png','어두운 실내의 조명','사용 환경 예시'),photo('concept-use-3.png','인센스 점화'),photo('concept-use-4.png','분리된 받침과 인센스 재','분리형 구조로 사용 후 간편한 정리')],
    dimensions:'H 365 x W 100 x L 235 mm',materials:'—',features:'—',drawing:'concept-dimensions.png',drawingAlt:'콘셉트 제품 치수 도면: 높이 365mm, 너비 100mm, 길이 235mm',
  },
  prototype: {
    title:'Prototype',overviewTitle:'Prototype overview',hero:'prototype-hero.png',overview:photo('prototype-overview.png','프로토타입 전체'),
    details:[photo('prototype-side.png','프로토타입 측면'),photo('prototype-rear.png','프로토타입 후면'),photo('prototype-detail.png','프로토타입 조명 디테일')],
    usage:[photo('prototype-use-1.png','점등된 프로토타입','인센스 스틱에 불을 붙이면 점등되는 인터렉션'),photo('prototype-use-2.png','소등된 프로토타입','인센스 연소 완료 시 소등'),photo('prototype-use-3.png','프로토타입 사용 환경','사용 환경 예시')],
    dimensions:'H 390 × W 140 × L 290 mm',materials:'2020 Aluminium Profile, Etc.',features:'—',drawing:'prototype-dimensions.png',drawingAlt:'프로토타입 치수 도면: 높이 390mm, 너비 140mm, 길이 290mm',
  }
}
export const BASE = import.meta.env.BASE_URL
export const MEDITATION_URL = 'https://sindgjj.github.io/designproto1/'
export const media = (name: string) => `${BASE}hardware/images/${name}`
export const OPERATION_VIDEO = `${BASE}hardware/videos/operation.mp4`
export type HardwareRoute = ProductKey | 'home' | 'design-systems'
export function routeFromHash(hash: string): HardwareRoute { return hash === '#product' || hash === '#concept' ? 'product' : hash === '#prototype' ? 'prototype' : hash === '#design-systems' ? 'design-systems' : 'home' }
export function swipeDestination(ratio: number): ProductKey | null { return ratio >= .75 ? 'product' : ratio <= .25 ? 'prototype' : null }
