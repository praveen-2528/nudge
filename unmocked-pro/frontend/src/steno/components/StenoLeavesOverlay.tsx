import { useEffect, useRef } from 'react'

interface StenoLeavesOverlayProps {
  isDark: boolean
  isActive?: boolean
}

type LeafTone = 'sage' | 'tomato' | 'offwhite'

interface LeafParticle {
  x: number
  y: number
  heightPx: number
  widthPx: number
  vy: number
  vx: number
  angle: number
  spin: number
  tiltPhase: number
  tiltSpeed: number
  swayAmp: number
  swaySpeed: number
  swayPhase: number
  opacity: number
  tone: LeafTone
}

function createLeafSprite(tone: LeafTone, dark: boolean): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 512
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, 256, 512)

  // Proportional curved silhouette matching Home's 0.85 x 1.95 leaf geometry
  const drawLeafShape = () => {
    ctx.beginPath()
    ctx.moveTo(128, 492)
    ctx.lineTo(128, 438)
    ctx.bezierCurveTo(60, 415, 18, 290, 42, 160)
    ctx.bezierCurveTo(54, 92, 104, 38, 128, 16)
    ctx.bezierCurveTo(152, 38, 202, 92, 214, 160)
    ctx.bezierCurveTo(238, 290, 196, 415, 128, 438)
    ctx.closePath()
  }

  drawLeafShape()
  const baseGrad = ctx.createLinearGradient(128, 492, 128, 16)

  if (tone === 'sage') {
    baseGrad.addColorStop(0, dark ? '#446b4c' : '#38563e')
    baseGrad.addColorStop(0.25, dark ? '#588462' : '#4b7052')
    baseGrad.addColorStop(0.65, dark ? '#6fa079' : '#5c8465')
    baseGrad.addColorStop(0.9, dark ? '#89ba93' : '#759e7e')
    baseGrad.addColorStop(1, dark ? '#a6d1ae' : '#8eb497')
  } else if (tone === 'tomato') {
    baseGrad.addColorStop(0, '#8e2313')
    baseGrad.addColorStop(0.25, '#b9341f')
    baseGrad.addColorStop(0.6, '#e04832')
    baseGrad.addColorStop(0.85, '#ea5e48')
    baseGrad.addColorStop(1, '#f77d68')
  } else {
    baseGrad.addColorStop(0, '#c7c0b0')
    baseGrad.addColorStop(0.25, '#dcd5c4')
    baseGrad.addColorStop(0.65, '#ede6d6')
    baseGrad.addColorStop(0.9, '#f7f2e5')
    baseGrad.addColorStop(1, '#fdfbf6')
  }

  ctx.fillStyle = baseGrad
  ctx.fill()

  ctx.lineWidth = 2
  ctx.strokeStyle =
    tone === 'tomato'
      ? 'rgba(255,140,120,0.42)'
      : tone === 'sage'
        ? 'rgba(175,220,190,0.38)'
        : 'rgba(255,255,255,0.48)'
  ctx.stroke()

  ctx.save()
  drawLeafShape()
  ctx.clip()

  // Central midrib spine
  ctx.beginPath()
  ctx.moveTo(128, 492)
  ctx.quadraticCurveTo(127, 250, 128, 20)
  ctx.lineWidth = 3.5
  ctx.strokeStyle =
    tone === 'tomato' ? '#f5a698' : tone === 'sage' ? '#bad8c1' : '#ffffff'
  ctx.lineCap = 'round'
  ctx.stroke()

  // Lateral branching veins
  const veinCount = 10
  const veinColor =
    tone === 'tomato'
      ? 'rgba(255,190,180,0.52)'
      : tone === 'sage'
        ? 'rgba(195,230,205,0.52)'
        : 'rgba(255,255,255,0.62)'

  for (let i = 0; i < veinCount; i++) {
    const t = (i + 1) / (veinCount + 1)
    const startY = 442 - t * 392
    const spread = (1 - Math.pow(t - 0.45, 2) * 2.8) * 72
    const liftY = 26 + t * 18

    ctx.lineWidth = 1.6 * (1 - t * 0.4)
    ctx.strokeStyle = veinColor

    ctx.beginPath()
    ctx.moveTo(128, startY)
    ctx.quadraticCurveTo(
      128 - spread * 0.5,
      startY - liftY * 0.4,
      128 - spread,
      startY - liftY,
    )
    ctx.stroke()

    ctx.beginPath()
    ctx.moveTo(128, startY)
    ctx.quadraticCurveTo(
      128 + spread * 0.5,
      startY - liftY * 0.4,
      128 + spread,
      startY - liftY,
    )
    ctx.stroke()
  }

  ctx.restore()
  return canvas
}

/**
 * Botanical falling leaves overlay matching Nudge Home's lush leaf size,
 * veined silhouette, diagonal breeze, and Deep Sage / Off-White palette.
 */
export function StenoLeavesOverlay({
  isDark,
  isActive = false,
}: StenoLeavesOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const isDarkRef = useRef(isDark)
  const isActiveRef = useRef(isActive)

  isDarkRef.current = isDark
  isActiveRef.current = isActive

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches

    const spritesLight: Record<LeafTone, HTMLCanvasElement> = {
      sage: createLeafSprite('sage', false),
      tomato: createLeafSprite('tomato', false),
      offwhite: createLeafSprite('offwhite', false),
    }
    const spritesDark: Record<LeafTone, HTMLCanvasElement> = {
      sage: createLeafSprite('sage', true),
      tomato: createLeafSprite('tomato', true),
      offwhite: createLeafSprite('offwhite', true),
    }

    let rafId = 0
    const mouse = { x: -1000, y: -1000 }

    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const onMove = (e: MouseEvent) => {
      mouse.x = e.clientX
      mouse.y = e.clientY
    }
    const onLeave = () => {
      mouse.x = -1000
      mouse.y = -1000
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseleave', onLeave)

    // Matches Home leaf scale (0.42–0.74 on 0.85x1.95 geo at perspective z 3.0–7.6 => ~52–108px)
    const spawnLeaf = (initial: boolean): LeafParticle => {
      const randTone = Math.random()
      const tone: LeafTone =
        randTone > 0.72 ? 'tomato' : randTone > 0.52 ? 'offwhite' : 'sage'
      const heightPx = 54 + Math.random() * 52
      const widthPx = heightPx * (0.85 / 1.95)
      const fromLeft = !initial && Math.random() < 0.45
      return {
        x: initial
          ? Math.random() * Math.max(360, canvas.width)
          : fromLeft
            ? -heightPx
            : Math.random() * canvas.width * 0.85,
        y: initial
          ? Math.random() * Math.max(360, canvas.height)
          : fromLeft
            ? Math.random() * canvas.height * 0.65
            : -heightPx,
        heightPx,
        widthPx,
        vy: 0.48 + Math.random() * 0.68,
        vx: 0.58 + Math.random() * 0.82,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.014,
        tiltPhase: Math.random() * Math.PI * 2,
        tiltSpeed: 0.018 + Math.random() * 0.02,
        swayAmp: 0.25 + Math.random() * 0.45,
        swaySpeed: 0.0012 + Math.random() * 0.0012,
        swayPhase: Math.random() * Math.PI * 2,
        opacity: 0.44 + Math.random() * 0.3,
        tone,
      }
    }

    const leafCount = reducedMotion
      ? 10
      : Math.min(26, Math.max(16, Math.floor(window.innerWidth / 58)))
    const leaves: LeafParticle[] = Array.from({ length: leafCount }, () =>
      spawnLeaf(true),
    )

    const renderFrame = (time: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const speedMult = reducedMotion ? 0 : isActiveRef.current ? 1.25 : 1.0
      const sprites = isDarkRef.current ? spritesDark : spritesLight

      for (let i = 0; i < leaves.length; i++) {
        const leaf = leaves[i]
        if (speedMult > 0) {
          leaf.y +=
            (leaf.vy +
              Math.cos(time * leaf.swaySpeed + leaf.swayPhase) * 0.16) *
            speedMult
          leaf.x +=
            (leaf.vx +
              Math.sin(time * leaf.swaySpeed + leaf.swayPhase) * leaf.swayAmp) *
            speedMult
          leaf.angle += leaf.spin * speedMult
          leaf.tiltPhase += leaf.tiltSpeed * speedMult

          const dx = leaf.x - mouse.x
          const dy = leaf.y - mouse.y
          const dist = Math.hypot(dx, dy)
          if (dist > 0 && dist < 110) {
            const push = ((110 - dist) / 110) * 1.45
            leaf.x += (dx / dist) * push
            leaf.y += (dy / dist) * push * 0.75
          }

          if (
            leaf.y > canvas.height + leaf.heightPx ||
            leaf.x > canvas.width + leaf.heightPx
          ) {
            leaves[i] = spawnLeaf(false)
          }
        }

        const l = leaves[i]
        const tiltScale = 0.42 + 0.58 * Math.abs(Math.cos(l.tiltPhase))

        ctx.save()
        ctx.globalAlpha = l.opacity
        ctx.translate(l.x, l.y)
        ctx.rotate(l.angle)
        ctx.scale(tiltScale, 1)
        ctx.drawImage(
          sprites[l.tone],
          -l.widthPx * 0.5,
          -l.heightPx * 0.5,
          l.widthPx,
          l.heightPx,
        )
        ctx.restore()
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderFrame)
      }
    }

    rafId = requestAnimationFrame(renderFrame)

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseleave', onLeave)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 25,
        pointerEvents: 'none',
      }}
    />
  )
}
