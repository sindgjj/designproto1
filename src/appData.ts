export type MoodId = "calm" | "focus" | "comfort" | "refresh" | "contemplate" | "rest"

export interface Mood {
  id: MoodId
  name: string
  korean: string
  notes: string
  image: string
  color: string
}

const localImage = (name: string) => `${import.meta.env.BASE_URL}images/${name}`

export interface Incense {
  id: string
  name: string
  brand: string
  scent_type: string
  description: string
  mood_tags: MoodId[]
  image_url: string
  theme_color: string
  estimated_burn_duration?: number
  created_at: string
}

export interface MeditationSession {
  id: string
  incense_id: string
  incense_name: string
  selected_mood: MoodId | null
  started_at: string
  ended_at: string
  duration: number
  focus_mode_used: boolean
  end_reason: "extinguished" | "manual" | "sensor-unavailable"
  reflection: string
  session_status: "completed"
  is_test_session: boolean
}

export const MOODS: Mood[] = [
  { id: "calm", name: "Calm", korean: "평온", notes: "샌들우드, 라벤더", image: localImage("incense.jpeg"), color: "#8e8b61" },
  { id: "focus", name: "Focus", korean: "집중", notes: "시더우드, 로즈마리", image: localImage("ritual.jpeg"), color: "#4d3920" },
  { id: "comfort", name: "Comfort", korean: "위안", notes: "바닐라, 벤조인", image: localImage("space.jpeg"), color: "#c8b79c" },
  { id: "refresh", name: "Refresh", korean: "기분 전환", notes: "유칼립투스, 레몬그라스", image: localImage("nature.jpeg"), color: "#8e8b61" },
  { id: "contemplate", name: "Contemplate", korean: "성찰", notes: "침향, 프랑킨센스", image: localImage("space.jpeg"), color: "#4d3920" },
  { id: "rest", name: "Rest", korean: "휴식", notes: "라벤더, 캐모마일", image: localImage("nature.jpeg"), color: "#c4a66c" },
]

export const STARTER_INCENSE: Incense[] = [
  { id: "sandalwood-evening", name: "Evening Sandalwood", brand: "Quiet Form", scent_type: "우디 · 샌들우드", description: "마른 나무와 따뜻한 흙의 결이 천천히 가라앉습니다.", mood_tags: ["calm", "comfort", "contemplate"], image_url: localImage("incense.jpeg"), theme_color: "#4d3920", estimated_burn_duration: 35, created_at: "2026-01-01T00:00:00.000Z" },
  { id: "cedar-morning", name: "Cedar Morning", brand: "Quiet Form", scent_type: "우디 · 시더", description: "숲의 맑은 공기와 깨끗한 목재 향을 담았습니다.", mood_tags: ["focus", "refresh"], image_url: localImage("nature.jpeg"), theme_color: "#8e8b61", estimated_burn_duration: 30, created_at: "2026-01-01T00:00:00.000Z" },
  { id: "resin-afterglow", name: "Resin Afterglow", brand: "Quiet Form", scent_type: "레진 · 프랑킨센스", description: "수지의 깊고 부드러운 잔향이 고요한 시간을 엽니다.", mood_tags: ["contemplate", "rest"], image_url: localImage("ritual.jpeg"), theme_color: "#c4a66c", estimated_burn_duration: 40, created_at: "2026-01-01T00:00:00.000Z" },
]

const INCENSE_KEY = "in-sense.incense.v1"
const SESSIONS_KEY = "in-sense.sessions.v1"

function readList<T>(key: string, fallback: T[]): T[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "null")
    return Array.isArray(value) ? value as T[] : fallback
  } catch {
    return fallback
  }
}

export function loadIncense(): Incense[] {
  const saved = readList(INCENSE_KEY, STARTER_INCENSE)
  return STARTER_INCENSE.map((starter) => {
    const stored = saved.find((item) => item.id === starter.id)
    if (!stored) return starter
    const usesLegacyImage = ["ritual-hero.jpg", "ritual-hands.jpg", "forest.jpg", "wood.jpg", "sunset.jpg", "meadow.jpg", "smoke-study.jpg", "tea-ritual.jpg", "room-light.jpg", "forest-light.jpg"].some((name) => stored.image_url.includes(name))
    return usesLegacyImage ? { ...stored, image_url: starter.image_url } : stored
  }).concat(saved.filter((item) => !STARTER_INCENSE.some((starter) => starter.id === item.id)))
}

export function saveIncense(items: Incense[]): void {
  localStorage.setItem(INCENSE_KEY, JSON.stringify(items))
}

export function loadSessions(): MeditationSession[] {
  return readList(SESSIONS_KEY, [])
}

export function saveSessions(items: MeditationSession[]): void {
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(items))
}

export function moodLabel(id: MoodId | null): string {
  return MOODS.find((mood) => mood.id === id)?.korean ?? "선택하지 않음"
}
