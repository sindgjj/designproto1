// CSV level,raw uses the normalized first value. A single number is legacy ADC or normalized input.
export function parseReading(value:unknown):number|null {
  if(typeof value!=="number"&&typeof value!=="string")return null
  const parts=String(value).trim().split(",").map(s=>s.trim())
  if(!parts[0]||parts.length>2||parts.some(p=>!/^[-+]?\d+(?:\.\d+)?$/.test(p)))return null
  const n=Number(parts[0]);if(!Number.isFinite(n)||n<0||n>1023||parts.length===2&&n>1)return null
  return n<=1?n:n/1023
}
export type Detector={ignitionSince:number|null;extinguishSince:number|null;ignited:boolean}
export function advanceDetector(state:Detector,level:number|null,now:number):{state:Detector;event:"ignited"|"extinguished"|null}{
  const next={...state};if(level===null){next.ignitionSince=null;next.extinguishSince=null;return {state:next,event:null}}
  if(!next.ignited){next.ignitionSince=level>=.22?(next.ignitionSince??now):null;if(next.ignitionSince!==null&&now-next.ignitionSince>=0){next.ignited=true;return {state:next,event:"ignited"}}}
  else{next.extinguishSince=level<.08?(next.extinguishSince??now):null;if(next.extinguishSince!==null&&now-next.extinguishSince>=0)return {state:next,event:"extinguished"}}
  return {state:next,event:null}
}
