import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import winterSvg from '../../../assets/dot-matrix/login/winter-vector.svg?raw'
import starsSvg from '../../../assets/dot-matrix/login/stars.svg?raw'

const BASE_FILL = '#B3C3FE'
const HIGHLIGHT_FILL = '#6E89E8'
const PRESS_FILL = '#4F6FD6'
const CANVAS_DOT_FILL = '#EBEEFF'
const ILLUSTRATION_DOT_SIZE_SVG = 1.63
const HOVER_RADIUS = 52
const HOVER_RADIUS_SQ = HOVER_RADIUS * HOVER_RADIUS
const PRESS_RADIUS = 58
const PRESS_RADIUS_SQ = PRESS_RADIUS * PRESS_RADIUS
const PRESS_DURATION_MS = 520
const PRESS_NUDGE = 1.05
const TRAIL_SPACING_PX = 7
const TRAIL_LIFETIME_MS = 1400
const TRAIL_MAX_POINTS = 80

type Snowflake = {
  id: number
  left: number
  size: number
  duration: number
  delay: number
  drift: number
  endAt: number
  opacity: number
}

type DotIndex = {
  el: SVGPathElement
  x: number
  y: number
  clashSeed: number
}

type PointerSvgPoint = {
  x: number
  y: number
}

type TrailPoint = {
  id: number
  x: number
  y: number
  bornAt: number
}

type CanvasCursorState = {
  visible: boolean
  x: number
  y: number
  dotSize: number
}

function createSnowflakes(count: number): Snowflake[] {
  return Array.from({ length: count }, (_, id) => ({
    id,
    left: Math.random() * 100,
    size: 1.5 + Math.random() * 2.2,
    duration: 10 + Math.random() * 10,
    delay: Math.random() * -18,
    drift: -18 + Math.random() * 36,
    endAt: 30 + Math.random() * 10,
    opacity: 0.28 + Math.random() * 0.35,
  }))
}

function pathCenter(d: string): { x: number; y: number } | null {
  const nums = d.match(/[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?/g)
  if (!nums || nums.length < 4) return null
  const values = nums.map(Number)
  let sx = 0
  let sy = 0
  let count = 0
  for (let i = 0; i + 1 < values.length; i += 2) {
    sx += values[i]
    sy += values[i + 1]
    count += 1
  }
  if (!count) return null
  return { x: sx / count, y: sy / count }
}

function withPreserveAspectRatio(svgMarkup: string): string {
  if (svgMarkup.includes('preserveAspectRatio=')) return svgMarkup
  return svgMarkup.replace(
    '<svg',
    '<svg preserveAspectRatio="xMidYMax slice"',
  )
}

export default function LoginAmbiance() {
  const layerRef = useRef<HTMLDivElement>(null)
  const winterRef = useRef<HTMLDivElement>(null)
  const dotsRef = useRef<DotIndex[]>([])
  const hoverDotsRef = useRef<Set<SVGPathElement>>(new Set())
  const pressDotsRef = useRef<Set<SVGPathElement>>(new Set())
  const pressFrameRef = useRef<number | null>(null)
  const hoverPointRef = useRef<PointerSvgPoint | null>(null)
  const trailRef = useRef<TrailPoint[]>([])
  const trailIdRef = useRef(0)
  const lastTrailScreenRef = useRef<{ x: number; y: number } | null>(null)
  const trailRafRef = useRef<number | null>(null)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [nowMs, setNowMs] = useState(() => performance.now())
  const [canvasCursor, setCanvasCursor] = useState<CanvasCursorState>({
    visible: false,
    x: 0,
    y: 0,
    dotSize: ILLUSTRATION_DOT_SIZE_SVG,
  })
  const snowflakes = useMemo(() => createSnowflakes(20), [])
  const winterMarkup = useMemo(() => withPreserveAspectRatio(winterSvg), [])
  const starsMarkup = useMemo(() => withPreserveAspectRatio(starsSvg), [])

  const isNearTreeDots = (cursor: PointerSvgPoint) =>
    dotsRef.current.some((dot) => {
      const dx = dot.x - cursor.x
      const dy = dot.y - cursor.y
      return dx * dx + dy * dy <= HOVER_RADIUS_SQ
    })

  const getRenderedDotSize = () => {
    const svg = winterRef.current?.querySelector('svg')
    const ctm = svg?.getScreenCTM()
    if (!ctm) return ILLUSTRATION_DOT_SIZE_SVG
    const scale = (Math.abs(ctm.a) + Math.abs(ctm.d)) / 2
    return Math.max(1.4, ILLUSTRATION_DOT_SIZE_SVG * scale)
  }

  const clearCanvasTrail = () => {
    trailRef.current = []
    lastTrailScreenRef.current = null
    setCanvasCursor((prev) =>
      prev.visible ? { ...prev, visible: false } : prev,
    )
  }

  useEffect(() => {
    if (reducedMotion) {
      clearCanvasTrail()
      return
    }

    const tick = (time: number) => {
      const cutoff = time - TRAIL_LIFETIME_MS
      const before = trailRef.current.length
      trailRef.current = trailRef.current.filter((point) => point.bornAt >= cutoff)
      if (trailRef.current.length !== before || canvasCursor.visible) {
        setNowMs(time)
      }
      trailRafRef.current = requestAnimationFrame(tick)
    }

    trailRafRef.current = requestAnimationFrame(tick)
    return () => {
      if (trailRafRef.current !== null) {
        cancelAnimationFrame(trailRafRef.current)
      }
    }
  }, [reducedMotion, canvasCursor.visible])

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReducedMotion(media.matches)
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    const root = winterRef.current
    if (!root) return

    const svg = root.querySelector('svg')
    if (!svg) return

    const indexed: DotIndex[] = []
    const paths = svg.querySelectorAll('path')
    paths.forEach((path) => {
      if (path.getAttribute('fill')?.toLowerCase() !== BASE_FILL.toLowerCase()) {
        return
      }
      const d = path.getAttribute('d')
      if (!d) return
      const center = pathCenter(d)
      if (!center) return
      // Landscape / tree dots sit in the lower illustration band
      if (center.y < 480) return
      path.style.transition = 'fill 120ms ease, transform 120ms ease'
      indexed.push({
        el: path,
        x: center.x,
        y: center.y,
        clashSeed: Math.sin(center.x * 12.989 + center.y * 78.233),
      })
    })

    dotsRef.current = indexed

    return () => {
      if (pressFrameRef.current !== null) {
        cancelAnimationFrame(pressFrameRef.current)
      }
      resetAllDots()
      dotsRef.current = []
    }
  }, [winterMarkup])

  const getSvgPoint = (
    event: ReactPointerEvent<HTMLDivElement>,
  ): PointerSvgPoint | null => {
    const svg = winterRef.current?.querySelector('svg')
    if (!svg) return null
    const ctm = svg.getScreenCTM()
    if (!ctm) return null
    const point = svg.createSVGPoint()
    point.x = event.clientX
    point.y = event.clientY
    const cursor = point.matrixTransform(ctm.inverse())
    return { x: cursor.x, y: cursor.y }
  }

  const applyHoverHighlights = (cursor: PointerSvgPoint | null) => {
    const nextHover = new Set<SVGPathElement>()

    if (cursor) {
      for (const dot of dotsRef.current) {
        const dx = dot.x - cursor.x
        const dy = dot.y - cursor.y
        const distSq = dx * dx + dy * dy
        if (distSq > HOVER_RADIUS_SQ) continue

        const t = 1 - Math.sqrt(distSq) / HOVER_RADIUS
        if (!pressDotsRef.current.has(dot.el)) {
          const fill =
            t > 0.55 ? HIGHLIGHT_FILL : mixHex(BASE_FILL, HIGHLIGHT_FILL, t)
          dot.el.setAttribute('fill', fill)
        }
        nextHover.add(dot.el)
      }
    }

    hoverDotsRef.current.forEach((el) => {
      if (!nextHover.has(el) && !pressDotsRef.current.has(el)) {
        el.setAttribute('fill', BASE_FILL)
      }
    })
    hoverDotsRef.current = nextHover
  }

  const clearDotMotion = (el: SVGPathElement) => {
    el.setAttribute('fill', BASE_FILL)
    el.style.transform = ''
  }

  const resetAllDots = () => {
    hoverDotsRef.current.forEach((el) => clearDotMotion(el))
    pressDotsRef.current.forEach((el) => clearDotMotion(el))
    hoverDotsRef.current.clear()
    pressDotsRef.current.clear()
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (reducedMotion) return
    const cursor = getSvgPoint(event)
    hoverPointRef.current = cursor
    applyHoverHighlights(cursor)

    const layer = layerRef.current
    if (!layer || !cursor) {
      clearCanvasTrail()
      return
    }

    const nearTrees = isNearTreeDots(cursor)
    if (nearTrees) {
      clearCanvasTrail()
      return
    }

    const rect = layer.getBoundingClientRect()
    const xPct = ((event.clientX - rect.left) / rect.width) * 100
    const yPct = ((event.clientY - rect.top) / rect.height) * 100
    const screenX = event.clientX - rect.left
    const screenY = event.clientY - rect.top
    const dotSize = getRenderedDotSize()
    const now = performance.now()

    setCanvasCursor({
      visible: true,
      x: xPct,
      y: yPct,
      dotSize,
    })

    const last = lastTrailScreenRef.current
    if (!last) {
      lastTrailScreenRef.current = { x: screenX, y: screenY }
      trailRef.current = [
        ...trailRef.current,
        { id: trailIdRef.current++, x: xPct, y: yPct, bornAt: now },
      ].slice(-TRAIL_MAX_POINTS)
      setNowMs(now)
      return
    }

    const dx = screenX - last.x
    const dy = screenY - last.y
    const dist = Math.sqrt(dx * dx + dy * dy)
    if (dist < TRAIL_SPACING_PX) return

    const steps = Math.min(6, Math.floor(dist / TRAIL_SPACING_PX))
    const nextPoints: TrailPoint[] = []
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps
      nextPoints.push({
        id: trailIdRef.current++,
        x: ((last.x + dx * t) / rect.width) * 100,
        y: ((last.y + dy * t) / rect.height) * 100,
        bornAt: now,
      })
    }

    lastTrailScreenRef.current = { x: screenX, y: screenY }
    trailRef.current = [...trailRef.current, ...nextPoints].slice(-TRAIL_MAX_POINTS)
    setNowMs(now)
  }

  const handlePointerLeave = () => {
    hoverPointRef.current = null
    clearCanvasTrail()
    hoverDotsRef.current.forEach((el) => {
      if (!pressDotsRef.current.has(el)) {
        clearDotMotion(el)
      }
    })
    hoverDotsRef.current.clear()
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (reducedMotion) return
    if (event.button !== 0) return

    const cursor = getSvgPoint(event)
    if (!cursor) return

    const affected = dotsRef.current.filter((dot) => {
      const dx = dot.x - cursor.x
      const dy = dot.y - cursor.y
      return dx * dx + dy * dy <= PRESS_RADIUS_SQ
    })
    if (affected.length === 0) return

    if (pressFrameRef.current !== null) {
      cancelAnimationFrame(pressFrameRef.current)
      pressFrameRef.current = null
    }

    pressDotsRef.current.forEach((el) => {
      el.style.transform = ''
      if (!hoverDotsRef.current.has(el)) {
        el.setAttribute('fill', BASE_FILL)
      }
    })
    pressDotsRef.current = new Set(affected.map((dot) => dot.el))

    const startedAt = performance.now()

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / PRESS_DURATION_MS)
      // Soft press in, then ease back out
      const press =
        progress < 0.35
          ? progress / 0.35
          : 1 - (progress - 0.35) / 0.65
      const eased = Math.sin(press * Math.PI * 0.5)

      for (const dot of affected) {
        const dx = dot.x - cursor.x
        const dy = dot.y - cursor.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        const falloff = 1 - dist / PRESS_RADIUS
        const strength = Math.max(0, falloff) * eased

        const fill = mixHex(HIGHLIGHT_FILL, PRESS_FILL, 0.35 + strength * 0.65)
        dot.el.setAttribute('fill', fill)

        // Gentle inward settle with a tiny clash so dots feel pressed together
        const angle = Math.atan2(dy, dx)
        const clash = dot.clashSeed * 0.45
        const nudge = strength * PRESS_NUDGE
        const px = -Math.cos(angle) * nudge + -Math.sin(angle) * clash * nudge
        const py = -Math.sin(angle) * nudge + Math.cos(angle) * clash * nudge
        dot.el.style.transform = `translate(${px.toFixed(2)}px, ${py.toFixed(2)}px)`
      }

      if (progress < 1) {
        pressFrameRef.current = requestAnimationFrame(tick)
        return
      }

      pressDotsRef.current.forEach((el) => {
        el.style.transform = ''
        if (!hoverDotsRef.current.has(el)) {
          el.setAttribute('fill', BASE_FILL)
        }
      })
      pressDotsRef.current.clear()
      pressFrameRef.current = null
      applyHoverHighlights(hoverPointRef.current)
    }

    pressFrameRef.current = requestAnimationFrame(tick)
  }

  return (
    <div
      ref={layerRef}
      className={`login-ambiance${reducedMotion ? ' login-ambiance--static' : ''}`}
      aria-hidden="true"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
    >
      <div
        ref={winterRef}
        className="login-ambiance__winter"
        dangerouslySetInnerHTML={{ __html: winterMarkup }}
      />

      <div
        className="login-ambiance__stars"
        dangerouslySetInnerHTML={{ __html: starsMarkup }}
      />

      {!reducedMotion ? (
        <div className="login-ambiance__snow">
          {snowflakes.map((flake) => (
            <span
              key={flake.id}
              className="login-ambiance__flake"
              style={
                {
                  left: `${flake.left}%`,
                  width: `${flake.size}px`,
                  height: `${flake.size}px`,
                  '--flake-duration': `${flake.duration}s`,
                  '--flake-delay': `${flake.delay}s`,
                  '--flake-drift': `${flake.drift}px`,
                  '--flake-end': `${flake.endAt}vh`,
                  '--flake-opacity': flake.opacity,
                } as CSSProperties
              }
            />
          ))}
        </div>
      ) : null}

      {!reducedMotion ? (
        <div
          className="login-ambiance__canvas-layer"
          style={{ '--brush-color': CANVAS_DOT_FILL } as CSSProperties}
        >
          {trailRef.current.map((point) => {
            const age = nowMs - point.bornAt
            const life = Math.max(0, 1 - age / TRAIL_LIFETIME_MS)
            if (life <= 0) return null
            return (
              <span
                key={point.id}
                className="login-ambiance__canvas-dot login-ambiance__canvas-dot--trail"
                style={
                  {
                    left: `${point.x}%`,
                    top: `${point.y}%`,
                    width: `${canvasCursor.dotSize}px`,
                    height: `${canvasCursor.dotSize}px`,
                    opacity: 0.2 + life * 0.75,
                  } as CSSProperties
                }
              />
            )
          })}

          {canvasCursor.visible ? (
            <div
              className="login-ambiance__canvas-cursor"
              style={
                {
                  left: `${canvasCursor.x}%`,
                  top: `${canvasCursor.y}%`,
                  '--dot-size': `${canvasCursor.dotSize}px`,
                  '--dot-gap': `${canvasCursor.dotSize * 2.9}px`,
                } as CSSProperties
              }
            >
              {/* Plus-shaped tip matching the illustration star language */}
              <span className="login-ambiance__canvas-dot login-ambiance__canvas-dot--tip" />
              <span className="login-ambiance__canvas-dot login-ambiance__canvas-dot--tip login-ambiance__canvas-dot--n" />
              <span className="login-ambiance__canvas-dot login-ambiance__canvas-dot--tip login-ambiance__canvas-dot--s" />
              <span className="login-ambiance__canvas-dot login-ambiance__canvas-dot--tip login-ambiance__canvas-dot--e" />
              <span className="login-ambiance__canvas-dot login-ambiance__canvas-dot--tip login-ambiance__canvas-dot--w" />
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function mixHex(a: string, b: string, t: number): string {
  const clamp = Math.min(1, Math.max(0, t))
  const ar = Number.parseInt(a.slice(1, 3), 16)
  const ag = Number.parseInt(a.slice(3, 5), 16)
  const ab = Number.parseInt(a.slice(5, 7), 16)
  const br = Number.parseInt(b.slice(1, 3), 16)
  const bg = Number.parseInt(b.slice(3, 5), 16)
  const bb = Number.parseInt(b.slice(5, 7), 16)
  const r = Math.round(ar + (br - ar) * clamp)
  const g = Math.round(ag + (bg - ag) * clamp)
  const bl = Math.round(ab + (bb - ab) * clamp)
  return `#${toHex(r)}${toHex(g)}${toHex(bl)}`
}

function toHex(value: number): string {
  return value.toString(16).padStart(2, '0')
}
