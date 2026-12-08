import { memo, useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { PageProps } from '../../../prototype/registry'
import productLogo from '../../../assets/dot-matrix/login/product-logo-loader.svg'
import snowGround from '../../../assets/pixel-art/loader/snow-ground.png'
import santaFrame0 from '../../../assets/pixel-art/loader/santa-frames/frame-0.png'
import santaFrame1 from '../../../assets/pixel-art/loader/santa-frames/frame-1.png'
import santaFrame2 from '../../../assets/pixel-art/loader/santa-frames/frame-2.png'
import santaFrame3 from '../../../assets/pixel-art/loader/santa-frames/frame-3.png'
import santaFrame4 from '../../../assets/pixel-art/loader/santa-frames/frame-4.png'
import santaFrame5 from '../../../assets/pixel-art/loader/santa-frames/frame-5.png'
import santaFrame6 from '../../../assets/pixel-art/loader/santa-frames/frame-6.png'
import santaFrame7 from '../../../assets/pixel-art/loader/santa-frames/frame-7.png'
import '../../flow-a/dot-matrix/LoaderPage.css'
import './LoaderPage.css'

const EXIT_MS = 560
const TRACK_WIDTH = 224
const FLAKE_STEP_PX = 7
const FLAKE_LIFETIME_MS = 900

const SANTA_FRAMES = [
  santaFrame0,
  santaFrame1,
  santaFrame2,
  santaFrame3,
  santaFrame4,
  santaFrame5,
  santaFrame6,
  santaFrame7,
] as const

const FRAME_COUNT = SANTA_FRAMES.length
const FRAME_MS = 85
const SANTA_W = 56
const SANTA_H = 84
const GROUND_TILE_W = 420
const SANTA_SPEED_PX_PER_SEC = 220

type ProgressFlake = {
  id: number
  left: number
  size: number
  driftX: number
  driftY: number
  duration: number
  opacity: number
}

type SantaRunnerProps = {
  onProgress: (progress: number) => void
  onDone: () => void
  reducedMotion: boolean
}

const SantaRunner = memo(function SantaRunner({
  onProgress,
  onDone,
  reducedMotion,
}: SantaRunnerProps) {
  const sceneRef = useRef<HTMLDivElement>(null)
  const santaRef = useRef<HTMLImageElement>(null)
  const groundRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef(0)
  const frameClockRef = useRef(0)
  const santaXRef = useRef(-SANTA_W)
  const scrollRef = useRef(0)
  const doneRef = useRef(false)
  const rafRef = useRef(0)

  useEffect(() => {
    let cancelled = false
    let last = performance.now()
    santaXRef.current = -SANTA_W
    frameRef.current = 0

    const finish = () => {
      if (cancelled || doneRef.current) return
      doneRef.current = true
      onProgress(1)
      onDone()
    }

    if (reducedMotion) {
      finish()
      return
    }

    const loop = (now: number) => {
      if (cancelled) return

      const dt = Math.min(32, now - last) / 1000
      last = now

      const scene = sceneRef.current
      const santa = santaRef.current
      const ground = groundRef.current
      if (!scene || !santa || !ground) {
        rafRef.current = window.requestAnimationFrame(loop)
        return
      }

      const width = scene.clientWidth
      const startX = -SANTA_W
      const endX = width + SANTA_W
      const travel = Math.max(1, endX - startX)

      santaXRef.current += SANTA_SPEED_PX_PER_SEC * dt
      scrollRef.current += SANTA_SPEED_PX_PER_SEC * 0.85 * dt

      const next = Math.min(1, (santaXRef.current - startX) / travel)
      onProgress(next)

      frameClockRef.current += dt * 1000
      while (frameClockRef.current >= FRAME_MS) {
        frameClockRef.current -= FRAME_MS
        frameRef.current = (frameRef.current + 1) % FRAME_COUNT
      }

      const frame = frameRef.current
      if (santa.dataset.frame !== String(frame)) {
        santa.dataset.frame = String(frame)
        santa.src = SANTA_FRAMES[frame]
      }
      santa.style.transform = `translate3d(${santaXRef.current}px, 0, 0)`

      const scroll = scrollRef.current
      ground.style.backgroundPosition = `${-(((scroll % GROUND_TILE_W) + GROUND_TILE_W) % GROUND_TILE_W)}px 100%`

      if (next >= 1) {
        finish()
        return
      }

      rafRef.current = window.requestAnimationFrame(loop)
    }

    rafRef.current = window.requestAnimationFrame(loop)

    return () => {
      cancelled = true
      window.cancelAnimationFrame(rafRef.current)
    }
  }, [onDone, onProgress, reducedMotion])

  return (
    <div className="pa-loader-game" ref={sceneRef} aria-hidden="true">
      <div className="pa-loader-game__sky" />

      <div
        className="pa-loader-game__ground"
        ref={groundRef}
        style={{ backgroundImage: `url(${snowGround})` }}
      />

      <img
        className="pa-loader-game__santa"
        ref={santaRef}
        src={SANTA_FRAMES[0]}
        alt=""
        width={SANTA_W}
        height={SANTA_H}
        draggable={false}
      />
    </div>
  )
})

export default function PixelArtLoaderPage({ onNavigate }: PageProps) {
  const [progress, setProgress] = useState(0)
  const [exiting, setExiting] = useState(false)
  const [flakes, setFlakes] = useState<ProgressFlake[]>([])
  const [reducedMotion, setReducedMotion] = useState(false)
  const flakeIdRef = useRef(0)
  const lastSpawnAtRef = useRef(0)
  const lastProgressRef = useRef(0)

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(media.matches)
    const sync = () => setReducedMotion(media.matches)
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    if (!exiting) return

    const timer = window.setTimeout(() => {
      onNavigate('note')
    }, EXIT_MS)

    return () => window.clearTimeout(timer)
  }, [exiting, onNavigate])

  const handleProgress = useCallback((next: number) => {
    const prev = lastProgressRef.current
    lastProgressRef.current = next
    setProgress(next)

    if (next <= prev) return

    const fillPx = next * TRACK_WIDTH
    if (fillPx - lastSpawnAtRef.current < FLAKE_STEP_PX) return

    lastSpawnAtRef.current = fillPx
    const id = ++flakeIdRef.current
    const side = Math.random() > 0.5 ? 1 : -1
    const flake: ProgressFlake = {
      id,
      left: Math.max(2, fillPx - 1),
      size: 1.4 + Math.random() * 1.1,
      driftX: side * (4 + Math.random() * 8),
      driftY: -(6 + Math.random() * 10),
      duration: 700 + Math.random() * 280,
      opacity: 0.22 + Math.random() * 0.18,
    }

    setFlakes((current) => [...current.slice(-14), flake])
    window.setTimeout(() => {
      setFlakes((current) => current.filter((item) => item.id !== id))
    }, FLAKE_LIFETIME_MS)
  }, [])

  const handleDone = useCallback(() => {
    setExiting(true)
  }, [])

  const fillWidth = Math.max(10, progress * TRACK_WIDTH)

  return (
    <div
      className={`loader-screen pa-loader${exiting ? ' is-exiting' : ''}`}
      role="status"
      aria-live="polite"
      aria-busy={progress < 1 || exiting}
    >
      <div className="loader-screen__content">
        <div className="loader-screen__stack">
          <img
            className="loader-screen__logo"
            src={productLogo}
            alt="Publisher Central"
            width={168}
            height={40}
            draggable={false}
          />

          <div className="loader-screen__track" aria-hidden="true">
            <div
              className="loader-screen__fill"
              style={{ width: `${fillWidth}px` }}
            />

            <div className="loader-screen__flakes">
              {flakes.map((flake) => (
                <span
                  key={flake.id}
                  className="loader-screen__flake"
                  style={
                    {
                      left: `${flake.left}px`,
                      width: `${flake.size}px`,
                      height: `${flake.size}px`,
                      animationDuration: `${flake.duration}ms`,
                      '--flake-x': `${flake.driftX}px`,
                      '--flake-y': `${flake.driftY}px`,
                      '--flake-opacity': String(flake.opacity),
                    } as CSSProperties
                  }
                />
              ))}
            </div>
          </div>
        </div>

        <span className="loader-screen__sr-only">
          Loading {Math.round(progress * 100)}%
        </span>
      </div>

      <SantaRunner
        onProgress={handleProgress}
        onDone={handleDone}
        reducedMotion={reducedMotion}
      />
    </div>
  )
}
