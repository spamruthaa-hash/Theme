import {
  useEffect,
  useRef,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import treeDots from '../../../assets/dot-matrix/note/tree-dots.json'
import './ContinuousTree.css'

/** Slow, soft continuous pulse — gentle breathe rather than a hard flash */
const LOOP_MS = 9600
const OPACITY_MIN = 0.52
const OPACITY_MAX = 0.86
const COLOR_SOFTEN = 0.22

const HOVER_RADIUS = 28
const HOVER_RADIUS_SQ = HOVER_RADIUS * HOVER_RADIUS
const PRESS_RADIUS = 34
const PRESS_RADIUS_SQ = PRESS_RADIUS * PRESS_RADIUS
const PRESS_DURATION_MS = 520
const PRESS_NUDGE = 1.15

const HIGHLIGHT = { r: 110, g: 137, b: 232 }
const PRESS = { r: 79, g: 111, b: 214 }

type SoftDot = {
  x: number
  y: number
  r: number
  g: number
  b: number
  phase: number
  clashSeed: number
}

type PointerPoint = { x: number; y: number }

type PressState = {
  origin: PointerPoint
  startedAt: number
  active: boolean
}

function sampleOpacity(phase: number, loopT: number) {
  const local = (loopT - phase * 0.75 + 1) % 1
  const wave = 0.5 - 0.5 * Math.cos(local * Math.PI * 2)
  return OPACITY_MIN + (OPACITY_MAX - OPACITY_MIN) * wave
}

function softenChannel(value: number) {
  return Math.round(value + (255 - value) * COLOR_SOFTEN)
}

function mixChannel(from: number, to: number, t: number) {
  return Math.round(from + (to - from) * t)
}

function getCanvasPoint(
  event: ReactPointerEvent<HTMLCanvasElement>,
  canvas: HTMLCanvasElement,
): PointerPoint {
  const rect = canvas.getBoundingClientRect()
  const scaleX = treeDots.width / rect.width
  const scaleY = treeDots.height / rect.height
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  }
}

export default function ContinuousTree() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const hoverPointRef = useRef<PointerPoint | null>(null)
  const pressRef = useRef<PressState | null>(null)
  const softDotsRef = useRef<SoftDot[]>([])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const { width, height, dots } = treeDots
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    softDotsRef.current = dots.map((dot, index) => ({
      x: dot.x,
      y: dot.y,
      r: softenChannel(dot.r),
      g: softenChannel(dot.g),
      b: softenChannel(dot.b),
      phase: dot.phase,
      clashSeed: ((index * 37) % 11) / 10 - 0.5,
    }))

    const draw = (now: number, loopT: number) => {
      const softDots = softDotsRef.current
      const hover = hoverPointRef.current
      const press = pressRef.current

      let pressProgress = 0
      let pressEased = 0
      if (press?.active) {
        pressProgress = Math.min(1, (now - press.startedAt) / PRESS_DURATION_MS)
        const pressWave =
          pressProgress < 0.35
            ? pressProgress / 0.35
            : 1 - (pressProgress - 0.35) / 0.65
        pressEased = Math.sin(pressWave * Math.PI * 0.5)
        if (pressProgress >= 1) {
          pressRef.current = null
        }
      }

      ctx.clearRect(0, 0, width, height)

      for (const dot of softDots) {
        const baseOpacity = reducedMotion
          ? (OPACITY_MIN + OPACITY_MAX) / 2
          : sampleOpacity(dot.phase, loopT)

        let drawX = dot.x + 0.5
        let drawY = dot.y + 0.5
        let r = dot.r
        let g = dot.g
        let b = dot.b
        let opacity = baseOpacity

        if (hover) {
          const hdx = dot.x - hover.x
          const hdy = dot.y - hover.y
          const hoverDistSq = hdx * hdx + hdy * hdy
          if (hoverDistSq <= HOVER_RADIUS_SQ) {
            const t = 1 - Math.sqrt(hoverDistSq) / HOVER_RADIUS
            const mix = Math.max(0, t)
            r = mixChannel(dot.r, HIGHLIGHT.r, mix)
            g = mixChannel(dot.g, HIGHLIGHT.g, mix)
            b = mixChannel(dot.b, HIGHLIGHT.b, mix)
            opacity = Math.min(1, baseOpacity + mix * 0.18)
          }
        }

        if (press?.active) {
          const pdx = dot.x - press.origin.x
          const pdy = dot.y - press.origin.y
          const pressDistSq = pdx * pdx + pdy * pdy
          if (pressDistSq <= PRESS_RADIUS_SQ) {
            const dist = Math.sqrt(pressDistSq)
            const falloff = 1 - dist / PRESS_RADIUS
            const strength = Math.max(0, falloff) * pressEased
            r = mixChannel(HIGHLIGHT.r, PRESS.r, 0.35 + strength * 0.65)
            g = mixChannel(HIGHLIGHT.g, PRESS.g, 0.35 + strength * 0.65)
            b = mixChannel(HIGHLIGHT.b, PRESS.b, 0.35 + strength * 0.65)
            opacity = Math.min(1, baseOpacity + strength * 0.28)

            const angle = Math.atan2(pdy, pdx)
            const clash = dot.clashSeed * 0.45
            const nudge = strength * PRESS_NUDGE
            drawX += -Math.cos(angle) * nudge + -Math.sin(angle) * clash * nudge
            drawY += -Math.sin(angle) * nudge + Math.cos(angle) * clash * nudge
          }
        }

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${opacity})`
        ctx.beginPath()
        ctx.arc(drawX, drawY, 1.25, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    if (reducedMotion) {
      draw(performance.now(), 0.5)
      return
    }

    let frame = 0
    const startedAt = performance.now()

    const tick = (now: number) => {
      const loopT = ((now - startedAt) % LOOP_MS) / LOOP_MS
      draw(now, loopT)
      frame = window.requestAnimationFrame(tick)
    }

    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [])

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    hoverPointRef.current = getCanvasPoint(event, canvas)
  }

  const handlePointerLeave = () => {
    hoverPointRef.current = null
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (event.button !== 0) return
    const canvas = canvasRef.current
    if (!canvas) return

    const origin = getCanvasPoint(event, canvas)
    const nearDot = softDotsRef.current.some((dot) => {
      const dx = dot.x - origin.x
      const dy = dot.y - origin.y
      return dx * dx + dy * dy <= PRESS_RADIUS_SQ
    })
    if (!nearDot) return

    pressRef.current = {
      origin,
      startedAt: performance.now(),
      active: true,
    }
  }

  return (
    <canvas
      ref={canvasRef}
      className="dm-note__tree"
      width={treeDots.width}
      height={treeDots.height}
      aria-hidden="true"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
    />
  )
}
