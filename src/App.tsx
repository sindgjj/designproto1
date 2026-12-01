import { useEffect, useRef, useState, type CSSProperties } from "react"
import { createClient } from "@supabase/supabase-js"
import {
  loadIncense,
  loadSessions,
  MOODS,
  moodLabel,
  saveIncense,
  saveSessions,
  type Incense,
  type MeditationSession,
  type MoodId,
} from "./appData"

type AppPage = "home" | "add-incense" | "mood" | "select-incense" | "meditation" | "history"
const imageAsset = (name: string) => `${import.meta.env.BASE_URL}images/${name}`

interface MeditationExperienceProps {
  incense: Incense
  mood: MoodId | null
  onNavigate: (page: AppPage) => void
  onSave: (session: MeditationSession) => void
  onSaveReflection: (sessionId: string, reflection: string) => void
}

interface ReadingRow {
  value: number | string
}

const rawSupabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
const supabaseUrl = rawSupabaseUrl
  ?.trim()
    .replace(/\/rest\/v1\/?.*$/, '')
  .replace(/\/$/, '')
const supabase =
  supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const normalizeSensorValue = (value: number) =>
  clamp(value <= 1 ? value : value / 1023)

function LinkIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="M7.5 6H6a4 4 0 0 0 0 8h2m4.5 0H14a4 4 0 0 0 0-8h-2m-4 4h4" />
    </svg>
  )
}

function MeditationExperience({ incense, mood, onNavigate, onSave, onSaveReflection }: MeditationExperienceProps) {
  const asset = (name: string) => `${import.meta.env.BASE_URL}images/${name}`
  const ignitionThreshold = 0.22
  const extinguishThreshold = 0.08
  const ignitionDuration = 8
  const extinguishDuration = 20
  const [latestValue, setLatestValue] = useState<number | null>(null)
  const [lastReadingAt, setLastReadingAt] = useState<number | null>(null)
  const [manualLevel, setManualLevel] = useState(0.34)
  const [inputMode, setInputMode] = useState<"manual" | "sensor">("manual")
  const [databaseState, setDatabaseState] =
    useState<"connecting" | "connected" | "offline">("connecting")
  const [serialState, setSerialState] =
    useState<"disconnected" | "connecting" | "connected">("disconnected")
  const [serialError, setSerialError] = useState("")
  const [sessionState, setSessionState] = useState<"IDLE" | "IGNITION_CHECK" | "MEDITATING" | "EXTINGUISH_CHECK" | "COMPLETED" | "DISCONNECTED">("IDLE")
  const [sessionStartedAt, setSessionStartedAt] = useState<number | null>(null)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [focusMode, setFocusMode] = useState(false)
  const [focusVisible, setFocusVisible] = useState(true)
  const [focusUsed, setFocusUsed] = useState(false)
  const [reflection, setReflection] = useState("")
  const [completionMessage, setCompletionMessage] = useState("")
  const [soundLabel, setSoundLabel] = useState("사용자 제공 음원 없음")
  const [soundNotice, setSoundNotice] = useState("")
  const ignitionSince = useRef<number | null>(null)
  const extinguishSince = useRef<number | null>(null)
  const sessionSaved = useRef(false)
  const sessionWasManual = useRef(false)
  const completedSessionId = useRef<string | null>(null)
  const focusTimer = useRef<number | null>(null)
  const bellAudio = useRef<HTMLAudioElement | null>(null)
  const bellObjectUrl = useRef<string | null>(null)
  const portRef = useRef<SerialPortLike | null>(null)
  const readerRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null)

  useEffect(() => {
    if (!supabase) {
      setDatabaseState("offline")
      return
    }

    let active = true
    const loadLatest = async () => {
      const { data, error } = await supabase
        .from("readings")
        .select("value")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()

      if (!active) return
      if (error) {
        setDatabaseState("offline")
        return
      }
      const value = Number((data as ReadingRow | null)?.value)
      if (Number.isFinite(value)) {
        setLatestValue(value)
        setLastReadingAt(Date.now())
        setInputMode("sensor")
      }
      setDatabaseState("connected")
    }

    void loadLatest()
    const channel = supabase
      .channel("meditation-readings-live")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "readings" },
        (payload) => {
          const value = Number((payload.new as ReadingRow).value)
          if (!Number.isFinite(value)) return
          setLatestValue(value)
          setLastReadingAt(Date.now())
          setInputMode("sensor")
          setDatabaseState("connected")
        },
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") setDatabaseState("connected")
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT")
          setDatabaseState("offline")
      })

    return () => {
      active = false
      void supabase.removeChannel(channel)
    }
  }, [])

  const connectSerial = async () => {
    const serial = (navigator as SerialNavigator).serial
    if (!serial) {
      setSerialError("Chrome 또는 Edge에서 센서를 연결해 주세요.")
      return
    }

    try {
      setSerialError("")
      setSerialState("connecting")
      const port = await serial.requestPort()
      await port.open({ baudRate: 9600 })
      portRef.current = port
      setSerialState("connected")
      setInputMode("sensor")

      if (!port.readable) throw new Error("센서 입력을 열 수 없습니다.")
      const reader = port.readable.getReader()
      readerRef.current = reader
      const decoder = new TextDecoder()
      let buffer = ""

      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split(/\r?\n/)
        buffer = lines.pop() ?? ""
        for (const line of lines) {
          const match = line.trim().match(/-?\d+(?:\.\d+)?$/)
          if (!match) continue
          const reading = Number(match[0])
          if (Number.isFinite(reading)) {
            setLatestValue(reading)
            setLastReadingAt(Date.now())
          }
        }
      }
      setSerialState("disconnected")
    } catch (error) {
      if ((error as DOMException).name !== "NotFoundError") {
        setSerialError(
          error instanceof Error ? error.message : "센서 연결에 실패했습니다.",
        )
      }
      setSerialState("disconnected")
    }
  }

  const disconnectSerial = async () => {
    await readerRef.current?.cancel().catch(() => undefined)
    readerRef.current = null
    await portRef.current?.close().catch(() => undefined)
    portRef.current = null
    setSerialState("disconnected")
    setInputMode("manual")
  }

  useEffect(
    () => () => {
      void readerRef.current?.cancel()
      void portRef.current?.close()
    },
    [],
  )

  const sensorConnected = serialState === "connected" || databaseState === "connected"
  const startSession = () => {
    sessionSaved.current = false
    setFocusUsed(false)
    setReflection("")
    setCompletionMessage("")
    setSoundNotice("")
    sessionWasManual.current = !(sensorConnected && lastReadingAt !== null && Date.now() - lastReadingAt < 15_000)
    extinguishSince.current = null
    ignitionSince.current = null
    if (sensorConnected && lastReadingAt !== null && Date.now() - lastReadingAt < 15_000) {
      setSessionState("IGNITION_CHECK")
      return
    }
    const now = Date.now()
    setSessionStartedAt(now)
    setElapsedSeconds(0)
    setSessionState("MEDITATING")
    setCompletionMessage("센서 미연결 상태로 시작한 수동 세션입니다. 소화 자동 감지는 비활성화되어 있습니다.")
  }

  const finishSession = (reason: MeditationSession["end_reason"]) => {
    if (!sessionStartedAt || sessionSaved.current) return
    sessionSaved.current = true
    const endedAt = Date.now()
    const session: MeditationSession = {
      id: `session-${endedAt}`,
      incense_id: incense.id,
      incense_name: incense.name,
      selected_mood: mood,
      started_at: new Date(sessionStartedAt).toISOString(),
      ended_at: new Date(endedAt).toISOString(),
      duration: Math.max(0, Math.floor((endedAt - sessionStartedAt) / 1000)),
      focus_mode_used: focusUsed,
      end_reason: reason,
      reflection: "",
      session_status: "completed",
      is_test_session: sessionWasManual.current,
    }
    completedSessionId.current = session.id
    onSave(session)
    setSessionState("COMPLETED")
    setFocusMode(false)
    setFocusVisible(true)
    if (reason === "extinguished" && bellAudio.current) {
      bellAudio.current.currentTime = 0
      void bellAudio.current.play().then(() => {
        setSoundNotice("명상종이 재생되었습니다.")
      }).catch(() => {
        setSoundNotice("오디오 재생이 차단되었습니다. 브라우저 권한을 확인해 주세요.")
      })
    } else if (reason === "extinguished") {
      setSoundNotice("사용 권한이 확인된 음원이 선택되지 않아 종소리를 재생하지 않았습니다.")
    }
    setCompletionMessage(reason === "extinguished" ? "소화 상태가 확인되었습니다. 함께 머문 시간을 기록했어요." : "명상을 마치고 함께한 시간을 기록했어요.")
  }

  useEffect(() => {
    if (sessionState !== "IGNITION_CHECK" && sessionState !== "MEDITATING" && sessionState !== "EXTINGUISH_CHECK") return
    const interval = window.setInterval(() => {
      const now = Date.now()
      const fresh = lastReadingAt !== null && now - lastReadingAt < 15_000
      if (!fresh) {
        if (sessionState !== "IGNITION_CHECK") setSessionState("DISCONNECTED")
        return
      }
      const normalized = normalizeSensorValue(Number(latestValue ?? 0))
      if (sessionState === "IGNITION_CHECK") {
        if (normalized >= ignitionThreshold) {
          ignitionSince.current ??= now
          if (now - ignitionSince.current >= ignitionDuration * 1000) {
            const startedAt = ignitionSince.current
            setSessionStartedAt(startedAt)
            setElapsedSeconds(Math.floor((now - startedAt) / 1000))
            setSessionState("MEDITATING")
          }
        } else ignitionSince.current = null
      } else if (normalized < extinguishThreshold) {
        extinguishSince.current ??= now
        setSessionState("EXTINGUISH_CHECK")
        if (now - extinguishSince.current >= extinguishDuration * 1000) finishSession("extinguished")
      } else {
        extinguishSince.current = null
        setSessionState("MEDITATING")
      }
      if (sessionStartedAt) setElapsedSeconds(Math.floor((now - sessionStartedAt) / 1000))
    }, 1000)
    return () => window.clearInterval(interval)
  }, [sessionState, latestValue, lastReadingAt, sessionStartedAt])

  useEffect(() => {
    if (sessionState === "DISCONNECTED") {
      const timeout = window.setTimeout(() => setSessionState("MEDITATING"), 5000)
      return () => window.clearTimeout(timeout)
    }
  }, [sessionState])

  const revealFocusUi = () => {
    if (!focusMode) return
    setFocusVisible(true)
    if (focusTimer.current !== null) window.clearTimeout(focusTimer.current)
    focusTimer.current = window.setTimeout(() => setFocusVisible(false), 5000)
  }

  useEffect(() => {
    if (!focusMode) {
      setFocusVisible(true)
      if (focusTimer.current !== null) window.clearTimeout(focusTimer.current)
      return
    }
    const beginFade = () => {
      focusTimer.current = window.setTimeout(() => setFocusVisible(false), 2000)
    }
    beginFade()
    const pointer = () => revealFocusUi()
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") revealFocusUi() }
    window.addEventListener("pointerdown", pointer)
    window.addEventListener("keydown", key)
    return () => {
      if (focusTimer.current !== null) window.clearTimeout(focusTimer.current)
      window.removeEventListener("pointerdown", pointer)
      window.removeEventListener("keydown", key)
    }
  }, [focusMode])

  const chooseBell = (file?: File) => {
    if (!file) return
    if (!file.type.startsWith("audio/")) {
      setSoundNotice("오디오 파일을 선택해 주세요.")
      return
    }
    if (bellObjectUrl.current) URL.revokeObjectURL(bellObjectUrl.current)
    bellObjectUrl.current = URL.createObjectURL(file)
    bellAudio.current = new Audio(bellObjectUrl.current)
    bellAudio.current.preload = "auto"
    setSoundLabel(file.name)
    setSoundNotice("선택한 음원은 소화가 확인될 때 한 번 재생됩니다.")
  }

  useEffect(() => () => {
    if (bellObjectUrl.current) URL.revokeObjectURL(bellObjectUrl.current)
  }, [])

  const persistReflection = () => {
    if (completedSessionId.current) onSaveReflection(completedSessionId.current, reflection.trim())
    onNavigate("history")
  }

  const sensorAvailable = latestValue !== null
  const level =
    inputMode === "sensor" && sensorAvailable
      ? normalizeSensorValue(latestValue)
      : manualLevel
  const experienceStyle = { "--level": level } as CSSProperties
  const isOnline = sensorConnected
  const focusClass = focusMode && !focusVisible && sessionState !== "COMPLETED" ? "focus-hidden" : ""

  return (
    <main className="meditation-page" style={experienceStyle} onPointerDown={revealFocusUi}>
      <header className={`meditation-header meditation-ui ${focusClass}`}>
        <button className="brand" type="button" onClick={() => onNavigate("home")} aria-label="명상 시간 홈">
          <span className="brand-symbol" />
          <span>in-sense</span>
        </button>
        <div className="header-actions">
          <span className="session-incense-label">{incense.name}{mood ? ` / ${moodLabel(mood)}` : ""}</span>
          <span className={`connection-status ${isOnline ? "online" : ""}`}>
            <i />
            {serialState === "connected"
              ? "SENSOR CONNECTED"
              : databaseState === "connected"
                ? "LIVE DATA"
                : "EXPERIENCE MODE"}
          </span>
          <button
            className="connect-button"
            type="button"
            onClick={
              serialState === "connected" ? disconnectSerial : connectSerial
            }
            disabled={serialState === "connecting"}
          >
            <LinkIcon />
            {serialState === "connecting"
              ? "연결 중"
              : serialState === "connected"
                ? "연결 해제"
                : "센서 연결"}
          </button>
        </div>
      </header>

      <section className="experience" aria-label="인터랙티브 명상 경험">
        <div className={`title-block meditation-ui ${focusClass}`}>
          <p>RESPOND TO STILLNESS</p>
          <h1>in-sense</h1>
          <span className="title-subtitle">빛으로 보는 명상</span>
        </div>

        <div className="stage">
          <div className="figure-float">
            <img
              className="buddha-image"
              src={asset("buddha.png")}
              alt="명상하는 불상"
            />
          </div>
        </div>

        <div className={`session-status meditation-ui ${focusClass}`} role="status">
          <span className={sessionState === "MEDITATING" || sessionState === "EXTINGUISH_CHECK" ? "status-light active" : "status-light"} />
          <span>{sessionState === "IDLE" ? "시작을 기다리는 중" : sessionState === "IGNITION_CHECK" ? "불씨를 확인하고 있습니다" : sessionState === "MEDITATING" ? sessionWasManual.current ? "수동 세션 · 소화 자동 감지 꺼짐" : "명상 중" : sessionState === "EXTINGUISH_CHECK" ? "소화 상태 확인 중" : sessionState === "DISCONNECTED" ? "센서 연결 확인 중, 기록은 계속됩니다" : "명상 완료"}</span>
        </div>
      </section>

      <section className={`control-bar meditation-ui ${focusClass}`} aria-label="명상 레벨 제어">
        <div className="mode-switch" role="group" aria-label="입력 방식">
          <button
            className={inputMode === "manual" ? "active" : ""}
            type="button"
            onClick={() => setInputMode("manual")}
          >
            직접 체험
          </button>
          <button
            className={inputMode === "sensor" ? "active" : ""}
            type="button"
            disabled={!sensorAvailable}
            onClick={() => setInputMode("sensor")}
          >
            센서 입력
          </button>
        </div>

        <div className="level-control">
          <div className="level-meta">
            <label htmlFor="meditation-level">명상 레벨</label>
            <output htmlFor="meditation-level">{level.toFixed(2)}</output>
          </div>
          <input
            id="meditation-level"
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={level}
            disabled={inputMode === "sensor"}
            onChange={(event) => setManualLevel(Number(event.target.value))}
          />
        </div>

        <p className="control-hint">
          {inputMode === "sensor"
            ? "입력에 집중하세요"
            : "천천히 움직여 보세요"}
        </p>
      </section>

      <section className={`session-toolbar meditation-ui ${focusClass}`} aria-label="명상 세션">
        <div className="session-clock"><span>함께한 시간</span><strong>{String(Math.floor(elapsedSeconds / 60)).padStart(2, "0")}:{String(elapsedSeconds % 60).padStart(2, "0")}</strong></div>
        <div className="session-actions">
          <label className="bell-upload">종소리 <span>{soundLabel}</span><input type="file" accept="audio/*" onChange={(event) => chooseBell(event.target.files?.[0])} /></label>
          <button className="quiet-button" onClick={() => { setFocusMode((active) => !active); setFocusUsed(true) }} disabled={sessionState === "IDLE" || sessionState === "COMPLETED"}>{focusMode ? "집중 모드 해제" : "집중 모드"}</button>
          {sessionState === "IDLE" ? <button className="button button-light" onClick={startSession}>명상 시작 <span>↗</span></button> : sessionState !== "COMPLETED" && <button className="quiet-button end-session" onClick={() => finishSession(sensorConnected ? "manual" : "sensor-unavailable")}>명상 종료</button>}
        </div>
      </section>

      {sessionState === "IGNITION_CHECK" && <div className="status-toast" role="status">불씨 신호가 {ignitionDuration}초 동안 안정되면 명상이 시작됩니다.</div>}
      {sessionState === "DISCONNECTED" && <div className="status-toast" role="status">센서 연결이 끊겼습니다. 명상 시간은 계속 기록됩니다.</div>}

      {sessionState === "COMPLETED" && <div className="completion-overlay" role="dialog" aria-modal="true" aria-labelledby="completion-title">
        <div className="completion-panel"><p className="eyebrow">A MOMENT TO KEEP</p><h2 id="completion-title">고요가<br /><em>머물렀습니다</em></h2><p>{completionMessage}</p>
          <dl><div><dt>인센스</dt><dd>{incense.name}</dd></div><div><dt>무드</dt><dd>{moodLabel(mood)}</dd></div><div><dt>함께한 시간</dt><dd>{Math.floor(elapsedSeconds / 60)}분 {elapsedSeconds % 60}초</dd></div><div><dt>마친 시각</dt><dd>{new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" })}</dd></div></dl>
          <label className="reflection-field">오늘의 성찰<textarea rows={3} value={reflection} onChange={(event) => setReflection(event.target.value)} placeholder="남기고 싶은 생각이 있다면 적어주세요." /></label>
          <div className="completion-actions"><button className="quiet-button" onClick={() => onNavigate("home")}>메인으로</button><button className="button button-dark" onClick={persistReflection}>기록 확인 <span>↗</span></button></div>
          <p className="sound-notice">{soundNotice || "소화 감지 검증은 실제 하드웨어에서 확인해야 합니다."}</p>
        </div>
      </div>}

      {serialError && (
        <div className="toast" role="alert">
          {serialError}
        </div>
      )}
    </main>
  )
}

interface SerialPortLike {
  readable: ReadableStream<Uint8Array> | null
  open: (options: { baudRate: number }) => Promise<void>
  close: () => Promise<void>
}

interface SerialNavigator extends Navigator {
  serial?: {
    requestPort: () => Promise<SerialPortLike>
  }
}

function readPage(): AppPage {
  const value = window.location.hash.slice(1) as AppPage
  return ["home", "add-incense", "mood", "select-incense", "meditation", "history"].includes(value)
    ? value
    : "home"
}

export default function App() {
  const [page, setPage] = useState<AppPage>(readPage)
  const [incense, setIncense] = useState<Incense[]>(loadIncense)
  const [sessions, setSessions] = useState<MeditationSession[]>(loadSessions)
  const [storageNotice, setStorageNotice] = useState("")
  const [selectedMood, setSelectedMood] = useState<MoodId | null>(() =>
    sessionStorage.getItem("in-sense.selected-mood") as MoodId | null,
  )
  const [selectedIncenseId, setSelectedIncenseId] = useState(() =>
    sessionStorage.getItem("in-sense.selected-incense") ?? "sandalwood-evening",
  )

  useEffect(() => {
    const syncPage = () => setPage(readPage())
    window.addEventListener("hashchange", syncPage)
    return () => window.removeEventListener("hashchange", syncPage)
  }, [])
  useEffect(() => {
    try { saveIncense(incense) } catch { setStorageNotice("브라우저 저장 공간이 부족해 인센스를 저장하지 못했습니다.") }
  }, [incense])
  useEffect(() => {
    try { saveSessions(sessions) } catch { setStorageNotice("브라우저 저장 공간이 부족해 명상 기록을 저장하지 못했습니다.") }
  }, [sessions])
  useEffect(() => {
    if (selectedMood) sessionStorage.setItem("in-sense.selected-mood", selectedMood)
    else sessionStorage.removeItem("in-sense.selected-mood")
  }, [selectedMood])
  useEffect(() => sessionStorage.setItem("in-sense.selected-incense", selectedIncenseId), [selectedIncenseId])

  const navigate = (nextPage: AppPage) => {
    if (window.location.hash === `#${nextPage}`) setPage(nextPage)
    else window.location.hash = nextPage
  }
  const selectedIncense = incense.find((item) => item.id === selectedIncenseId) ?? incense[0]
  const saveSession = (session: MeditationSession) => {
    setSessions((current) => [session, ...current])
  }

  return (
    <div className="site-shell">
      {page !== "meditation" && <SiteNav page={page} navigate={navigate} />}
      {page === "home" && <HomePage incense={incense} sessions={sessions} navigate={navigate} />}
      {page === "add-incense" && <AddIncensePage
        onAdd={(item) => {
          setIncense((current) => [item, ...current])
          setSelectedIncenseId(item.id)
          navigate("select-incense")
        }}
        navigate={navigate}
      />}
      {page === "mood" && <MoodPage
        selectedMood={selectedMood}
        onSelect={(moodId) => {
          setSelectedMood(moodId)
          navigate("select-incense")
        }}
        navigate={navigate}
      />}
      {page === "select-incense" && <SelectIncensePage
        incense={incense}
        mood={selectedMood}
        selectedId={selectedIncense?.id ?? ""}
        onSelect={setSelectedIncenseId}
        onStart={() => navigate("meditation")}
        onBack={() => navigate(selectedMood ? "mood" : "home")}
      />}
      {page === "meditation" && selectedIncense && <MeditationExperience
        incense={selectedIncense}
        mood={selectedMood}
        onNavigate={navigate}
        onSave={saveSession}
        onSaveReflection={(sessionId, reflection) => setSessions((current) => current.map((session) => session.id === sessionId ? { ...session, reflection } : session))}
      />}
      {page === "history" && <HistoryPage sessions={sessions} incense={incense} navigate={navigate} />}
      {storageNotice && <div className="storage-notice" role="alert">{storageNotice}</div>}
    </div>
  )
}

function SiteNav({ page, navigate }: { page: AppPage; navigate: (page: AppPage) => void }) {
  const links: [AppPage, string][] = [
    ["select-incense", "인센스"],
    ["mood", "무드"],
    ["history", "기록"],
  ]
  return (
    <header className="site-nav">
      <button className="wordmark" onClick={() => navigate("home")} aria-label="in-sense 홈">
        <span className="wordmark-mark" />
        <span>in-sense</span>
      </button>
      <nav aria-label="주요 메뉴">
        {links.map(([target, label]) => <button
          key={target}
          className={page === target ? "nav-link is-current" : "nav-link"}
          onClick={() => navigate(target)}
        >{label}</button>)}
      </nav>
      <button className="nav-add" onClick={() => navigate("add-incense")}>+ <span>인센스 추가</span></button>
    </header>
  )
}

function HomePage({
  incense,
  sessions,
  navigate,
}: {
  incense: Incense[]
  sessions: MeditationSession[]
  navigate: (page: AppPage) => void
}) {
  const latest = sessions[0]
  const latestIncense = latest && incense.find((item) => item.id === latest.incense_id)
  return (
    <main className="home-page">
      <section className="home-hero">
        <img src={imageAsset("hero-image.png")} alt="검은 공간에서 피어오르는 금빛 향 연기" />
        <div className="hero-shade" />
        <div className="hero-copy">
          <p className="eyebrow">IN-SENSE / 001</p>
          <h1><span>감각의</span><br /><span>잔향을 따라</span></h1>
          <p className="hero-description">향이 머무는 동안 감각을 바라봅니다.</p>
        </div>
        <span className="hero-index">DIGITAL RITUAL / 2026</span>
        <span className="hero-caption">향과 명상에 관한 작은 기록</span>
      </section>
      <section className="home-ritual" aria-label="시작하기">
        <div className="ritual-actions">
          <button onClick={() => navigate("select-incense")}><span>01</span><strong>인센스 선택</strong><i>↗</i></button>
          <button onClick={() => navigate("mood")}><span>02</span><strong>무드 인덱스</strong><i>↗</i></button>
          <button onClick={() => navigate("add-incense")}><span>03</span><strong>향 추가</strong><i>↗</i></button>
          <button onClick={() => navigate("history")}><span>04</span><strong>세션 아카이브</strong><i>↗</i></button>
        </div>
        <p className="ritual-note">SCENT / ATTENTION / TIME<br />머무른 감각을 기록하는 디지털 의식</p>
      </section>
      <section className="home-recent" aria-label="최근 기록">
        <div>
          <p className="eyebrow">YOUR PRACTICE</p>
          {latest && <h2>다시 이어지는 고요</h2>}
          {latest && (
            <p>
              {(latestIncense?.name ?? latest.incense_name)} · {new Date(latest.ended_at).toLocaleDateString("ko-KR")} · {Math.round(latest.duration / 60)}분
            </p>
          )}
        </div>
        <button className="text-link" onClick={() => navigate(latest ? "history" : "select-incense")}>
          {latest ? "기록 보기" : "여정 시작하기"} <span>↗</span>
        </button>
      </section>
      <footer className="site-footer"><span>in-sense</span><span>향과 함께 머무는 시간</span><button onClick={() => navigate("history")}>명상 기록 <span>↗</span></button></footer>
    </main>
  )
}

function AddIncensePage({ onAdd, navigate }: { onAdd: (item: Incense) => void; navigate: (page: AppPage) => void }) {
  const [form, setForm] = useState({ name: "", brand: "", scent_type: "", description: "", duration: "" })
  const [tags, setTags] = useState<MoodId[]>([])
  const [image, setImage] = useState(imageAsset("ritual.jpeg"))
  const [color, setColor] = useState("#8e8b61")
  const [notice, setNotice] = useState("")
  const update = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }))
  const uploadImage = (file?: File) => {
    if (!file) return
    if (!file.type.startsWith("image/")) return setNotice("이미지 파일을 선택해 주세요.")
    if (file.size > 350_000) return setNotice("이미지는 350KB 이하로 선택해 주세요. 브라우저 저장 공간을 보호하기 위한 제한입니다.")
    const reader = new FileReader()
    reader.onload = () => { if (typeof reader.result === "string") { setImage(reader.result); setNotice("") } }
    reader.readAsDataURL(file)
  }
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const item: Incense = {
      id: `incense-${Date.now()}`,
      name: form.name.trim(),
      brand: form.brand.trim(),
      scent_type: form.scent_type.trim(),
      description: form.description.trim(),
      mood_tags: tags,
      image_url: image,
      theme_color: color,
      estimated_burn_duration: form.duration ? Number(form.duration) : undefined,
      created_at: new Date().toISOString(),
    }
    onAdd(item)
  }
  return (
    <main className="editorial-page add-page">
      <div className="page-intro"><button className="back-link" onClick={() => navigate("home")}>← 돌아가기</button><p className="eyebrow">PERSONAL COLLECTION / 01</p><h1>나의 향을<br /><em>기록합니다</em></h1><p>손에 익은 향을 이곳에 더해보세요.</p></div>
      <form className="incense-form" onSubmit={submit}>
        <div className="form-image" style={{ backgroundImage: `url(${image})` }}>
          <label className="image-upload">이미지 선택<input type="file" accept="image/*" onChange={(event) => uploadImage(event.target.files?.[0])} /></label>
          <div className="image-suggestions">{["ritual.jpeg", "space.jpeg", "nature.jpeg", "incense.jpeg"].map((name, index) => { const src = imageAsset(name); return <button type="button" key={src} className="image-swatch" aria-label={`기본 이미지 ${index + 1} 선택`} style={{ backgroundImage: `url(${src})` }} onClick={() => setImage(src)} /> })}</div>
        </div>
        <div className="form-fields">
          <label>인센스 이름<input required value={form.name} onChange={(event) => update("name", event.target.value)} placeholder="예: Evening Sandalwood" /></label>
          <label>브랜드명<input value={form.brand} onChange={(event) => update("brand", event.target.value)} placeholder="브랜드 또는 제작자" /></label>
          <label>향 계열<input value={form.scent_type} onChange={(event) => update("scent_type", event.target.value)} placeholder="우디, 플로럴, 레진" /></label>
          <label>향에 대한 기록<textarea rows={3} value={form.description} onChange={(event) => update("description", event.target.value)} placeholder="향을 맡았을 때 떠오르는 장면을 적어보세요." /></label>
          <fieldset><legend>함께하고 싶은 무드</legend><div className="tag-options">{MOODS.map((item) => <label key={item.id} className={tags.includes(item.id) ? "tag-choice selected" : "tag-choice"}><input type="checkbox" checked={tags.includes(item.id)} onChange={() => setTags((current) => current.includes(item.id) ? current.filter((tag) => tag !== item.id) : [...current, item.id])} />{item.korean}</label>)}</div></fieldset>
          <div className="form-row"><label>테마 컬러<input className="color-input" type="color" value={color} onChange={(event) => setColor(event.target.value)} /></label><label>예상 연소 시간<input type="number" min="1" max="240" value={form.duration} onChange={(event) => update("duration", event.target.value)} placeholder="분 (선택)" /></label></div>
          {notice && <p className="form-notice" role="status">{notice}</p>}
          <button className="button button-dark" type="submit">컬렉션에 더하기 <span>↗</span></button>
        </div>
      </form>
    </main>
  )
}

function MoodPage({ selectedMood, onSelect, navigate }: { selectedMood: MoodId | null; onSelect: (id: MoodId) => void; navigate: (page: AppPage) => void }) {
  return (
    <main className="mood-page">
      <div className="mood-intro"><button className="back-link" onClick={() => navigate("home")}>← 홈으로</button><p className="eyebrow">A SCENT FOR EACH STATE</p><h1>지금의 마음에<br /><em>머물러 봅니다</em></h1><p>경험하고 싶은 분위기를 골라보세요.</p></div>
      <div className="mood-list">{MOODS.map((mood, index) => <button key={mood.id} className={`mood-row ${selectedMood === mood.id ? "chosen" : ""}`} onClick={() => onSelect(mood.id)} style={{ "--mood-color": mood.color } as CSSProperties}>
        <span className="mood-number">0{index + 1}</span><img src={mood.image} alt="" /><span className="mood-name"><strong>{mood.name}</strong><i>{mood.korean}</i></span><span className="mood-notes">{mood.notes}</span><span className="mood-arrow">↗</span>
      </button>)}</div>
    </main>
  )
}

function SelectIncensePage({
  incense,
  mood,
  selectedId,
  onSelect,
  onStart,
  onBack,
}: {
  incense: Incense[]
  mood: MoodId | null
  selectedId: string
  onSelect: (id: string) => void
  onStart: () => void
  onBack: () => void
}) {
  const recommended = mood ? incense.filter((item) => item.mood_tags.includes(mood)) : []
  const items = recommended.length > 0 ? [...recommended, ...incense.filter((item) => !recommended.includes(item))] : incense
  const currentIndex = Math.max(0, items.findIndex((item) => item.id === selectedId))
  const current = items[currentIndex] ?? items[0]
  const startX = useRef<number | null>(null)
  const change = (step: number) => {
    const next = (currentIndex + step + items.length) % items.length
    onSelect(items[next].id)
  }
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") change(-1)
      if (event.key === "ArrowRight") change(1)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })
  useEffect(() => {
    if (items.length > 0 && !items.some((item) => item.id === selectedId)) onSelect(items[0].id)
  }, [mood, selectedId, incense, onSelect])
  if (!current) return <main className="empty-collection"><p>아직 등록된 향이 없습니다.</p><button className="button button-light" onClick={onBack}>돌아가기</button></main>
  return (
    <main className="incense-select" style={{ "--incense-color": current.theme_color } as CSSProperties} onPointerDown={(event) => { startX.current = event.clientX }} onPointerUp={(event) => { if (startX.current !== null && Math.abs(event.clientX - startX.current) > 48) change(event.clientX < startX.current ? 1 : -1); startX.current = null }}>
      <img key={current.id} className="select-background" src={current.image_url} alt="" />
      <div className="select-overlay" />
      <button className="select-back" onClick={onBack}>← <span>돌아가기</span></button>
      <div key={`${current.id}-copy`} className="select-copy">
        {mood && <p className="eyebrow">{MOODS.find((item) => item.id === mood)?.name} / CURATED FOR YOU</p>}
        {!mood && <p className="eyebrow">THE INCENSE COLLECTION</p>}
        {mood && recommended.length === 0 && <p className="recommendation-note">이 무드와 연결된 향이 아직 없어 전체 향을 보여드립니다.</p>}
        <p className="select-brand">SCENT INDEX / {String(currentIndex + 1).padStart(2, "0")}</p>
        <h1>{current.name}</h1>
        <p className="select-scent-type">{current.scent_type || "향의 결을 천천히 따라가 보세요"}</p>
        <p className="select-description">{current.description || "이 향과 함께하는 시간을 시작해보세요."}</p>
        <div className="select-tags">{current.mood_tags.map((id) => <span key={id}>{moodLabel(id)}</span>)}</div>
      </div>
      <div className="select-controls"><button onClick={() => change(-1)} aria-label="이전 향">←</button><span>0{currentIndex + 1} <i>/</i> 0{items.length}</span><button onClick={() => change(1)} aria-label="다음 향">→</button></div>
      <button className="button button-light select-start" onClick={onStart}>이 향과 명상하기 <span>↗</span></button>
      <span className="select-progress" style={{ transform: `scaleX(${(currentIndex + 1) / items.length})` }} />
    </main>
  )
}

function HistoryPage({ sessions, incense, navigate }: { sessions: MeditationSession[]; incense: Incense[]; navigate: (page: AppPage) => void }) {
  const [openSession, setOpenSession] = useState<string | null>(null)
  const totalSeconds = sessions.reduce((sum, item) => sum + item.duration, 0)
  const usedIncense = new Map<string, number>()
  sessions.forEach((session) => usedIncense.set(session.incense_id, (usedIncense.get(session.incense_id) ?? 0) + 1))
  const favoriteId = [...usedIncense.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
  const favorite = incense.find((item) => item.id === favoriteId)
  const weekly = Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setDate(date.getDate() - (6 - index))
    const seconds = sessions.filter((session) => new Date(session.ended_at).toDateString() === date.toDateString()).reduce((sum, session) => sum + session.duration, 0)
    return { day: date.toLocaleDateString("ko-KR", { weekday: "short" }), minutes: Math.round(seconds / 60) }
  })
  const maxMinutes = Math.max(1, ...weekly.map((item) => item.minutes))
  return (
    <main className="history-page">
      <div className="history-heading"><div><p className="eyebrow">A RECORD OF STILLNESS</p><h1>당신의 <em>시간</em></h1><p>쌓여가는 순간을 조용히 돌아봅니다.</p></div><button className="text-link" onClick={() => navigate("home")}>홈으로 <span>↗</span></button></div>
      <section className="history-summary"><div><span>함께한 시간</span><strong>{Math.floor(totalSeconds / 3600)}<small>시간</small> {Math.floor((totalSeconds % 3600) / 60)}<small>분</small></strong></div><div><span>남겨진 순간</span><strong>{sessions.length}<small>회</small></strong></div><div><span>자주 찾은 향</span><strong className="favorite-name">{favorite?.name ?? "아직 기록이 없습니다"}</strong></div></section>
      <section className="history-chart"><div className="section-title"><p className="eyebrow">LAST SEVEN DAYS</p><h2>하루의 작은 여백</h2></div><div className="week-bars">{weekly.map((item, index) => <div className="week-day" key={`${item.day}-${index}`}><span className="bar-value">{item.minutes || ""}</span><div className="bar-track"><i style={{ height: `${Math.max(3, (item.minutes / maxMinutes) * 100)}%` }} /></div><span>{item.day}</span></div>)}</div></section>
      <section className="session-archive"><div className="section-title"><p className="eyebrow">YOUR JOURNAL</p><h2>명상 기록 <span>{sessions.length.toString().padStart(2, "0")}</span></h2></div>
        {sessions.length === 0 ? <div className="history-empty"><p>아직 기록된 시간이 없습니다.</p><button className="text-link" onClick={() => navigate("select-incense")}>첫 번째 명상 시작하기 ↗</button></div> : <div className="session-list">{sessions.map((session) => <article className="session-entry" key={session.id}>
          <button className="session-row" onClick={() => setOpenSession(openSession === session.id ? null : session.id)}><time>{new Date(session.ended_at).toLocaleDateString("ko-KR", { month: "2-digit", day: "2-digit" })}<small>{new Date(session.ended_at).toLocaleDateString("ko-KR", { weekday: "short" })}</small></time><span className="session-incense">{session.incense_name}<small>{moodLabel(session.selected_mood)}{session.is_test_session ? " · 테스트 세션" : ""}</small></span><span className="session-duration">{Math.max(1, Math.round(session.duration / 60))}분</span><span className="session-toggle">{openSession === session.id ? "−" : "+"}</span></button>
          {openSession === session.id && <div className="session-detail"><p>종료 {new Date(session.ended_at).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" })} · {session.end_reason === "extinguished" ? "소화 감지" : session.end_reason === "manual" ? "직접 종료" : "센서 미연결"}</p><p>{session.reflection || "남겨둔 성찰이 없습니다."}</p></div>}
        </article>)}</div>}
      </section>
      <footer className="site-footer"><span>in-sense</span><span>머문 시간은 사라지지 않습니다.</span><button onClick={() => navigate("home")}>처음으로 <span>↗</span></button></footer>
    </main>
  )
}
