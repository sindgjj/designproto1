export type MoodId = "calm" | "focus" | "comfort" | "refresh" | "contemplate" | "rest"
export const MOODS: {id:MoodId;korean:string}[] = [{id:"calm",korean:"평온"},{id:"focus",korean:"집중"},{id:"comfort",korean:"위안"},{id:"refresh",korean:"기분 전환"},{id:"contemplate",korean:"성찰"},{id:"rest",korean:"휴식"}]
export const METHODS = [["Samatha","사마타 (집중)"],["Vipassana","위빠사나 (관찰)"],["Anapanasati","아나빠나사띠 (호흡)"],["Metta","메타 (자애)"],["Zazen","좌선"],["Body Scan","신체 감각 관찰"]] as const
export const asset = (name:string) => `${import.meta.env.BASE_URL}images/${name}`
export interface Incense {id:string;name:string;korean?:string;brand:string;scent_type:string;description:string;mood_tags:MoodId[];image_url:string;fallback_image?:string;theme_color:string;estimated_burn_duration?:number;created_at:string}
export interface MeditationSession {id:string;incense_id:string;incense_name:string;practice?:string;selected_mood:MoodId|null;started_at:string;ended_at:string;duration:number;focus_mode_used:boolean;end_reason:"extinguished"|"manual"|"sensor-unavailable";reflection:string;session_status:"completed";is_test_session:boolean}
function starter(id:string,name:string,korean:string,file:string,fallback:string,tags:MoodId[],scent:string):Incense {return {id,name,korean,brand:"",scent_type:scent,description:"",mood_tags:tags,image_url:asset(`figma/${file}.png`),fallback_image:asset(fallback),theme_color:"#2f3627",created_at:"2026-01-01T00:00:00.000Z"}}
export const STARTER_INCENSE=[starter("sandalwood-evening","Sandalwood","백단향","sandalwood","forest.jpg",["calm","contemplate","comfort"],"우디"),starter("cedar-morning","Cedarwood","시더우드","cedarwood","forest-light.jpg",["focus","contemplate","refresh"],"우디"),starter("lavender","Lavender","라벤더","lavender","meadow.jpg",["calm","rest"],"플로럴"),starter("dragon-blood","Dragon’s Blood","드래곤 블러드","dragons-blood","wood.jpg",["focus","contemplate"],"레진")]
const INCENSE_KEY="in-sense.incense.v1",SESSIONS_KEY="in-sense.sessions.v1"
function readList<T>(key:string,fallback:T[]):T[]{try{const v=JSON.parse(localStorage.getItem(key)??"null");return Array.isArray(v)?v:fallback}catch{return fallback}}
export function loadIncense():Incense[]{const saved=readList<Incense>(INCENSE_KEY,[]);return [...STARTER_INCENSE,...saved.filter(i=>i.id!=="resin-afterglow"&&!STARTER_INCENSE.some(s=>s.id===i.id))]}
export function saveIncense(items:Incense[]){localStorage.setItem(INCENSE_KEY,JSON.stringify(items))}
export function loadSessions(){return readList<MeditationSession>(SESSIONS_KEY,[])}
export function saveSessions(items:MeditationSession[]){localStorage.setItem(SESSIONS_KEY,JSON.stringify(items))}
export function moodLabel(id:MoodId|null){return MOODS.find(m=>m.id===id)?.korean??""}
export function clock(seconds:number){return `${String(Math.floor(seconds/60)).padStart(2,"0")}:${String(seconds%60).padStart(2,"0")}`}
