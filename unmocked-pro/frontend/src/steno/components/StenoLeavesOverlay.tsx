import { useEffect, useRef } from 'react'

interface StenoLeavesOverlayProps {
  isDark: boolean
  isActive?: boolean
}

interface LeafParticle {
  x: number
  y: number
  length: number
  width: number
  vy: number
  vx: number
  angle: number
  spin: number
  swayAmp: number
  swaySpeed: number
  swayPhase: number
  opacity: number
  tone: 'sage' | 'mint' | 'tomato'
}

/**
 * Lightweight foreground botanical falling leaves layer for SSC Steno Studio,
 * echoing Nudge Home's drifting leaves without WebGL resource overhead.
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

    const spawnLeaf = (initial: boolean): LeafParticle => {
      const randTone = Math.random()
      const tone: LeafParticle['tone'] =
        randTone < 0.14 ? 'tomato' : randTone < 0.48 ? 'mint' : 'sage'
      const len = 10 + Math.random() * 9
      return {
        x: Math.random() * Math.max(320, canvas.width),
        y: initial ? Math.random() * Math.max(320, canvas.height) : -24,
        length: len,
        width: len * (0.34 + Math.random() * 0.14),
        vy: 0.45 + Math.random() * 0.65,
        vx: -0.25 + Math.random() * 0.55,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.018,
        swayAmp: 0.25 + Math.random() * 0.45,
        swaySpeed: 0.0012 + Math.random() * 0.0012,
        swayPhase: Math.random() * Math.PI * 2,
        opacity: 0.24 + Math.random() * 0.24,
        tone,
      }
    }

    const leafCount = reducedMotion
      ? 10
      : Math.min(26, Math.max(14, Math.floor(window.innerWidth / 62)))
    const leaves: LeafParticle[] = Array.from({ length: leafCount }, () =>
      spawnLeaf(true),
    )

    const drawPointedLeaf = (leaf: LeafParticle, dark: boolean) => {
      ctx.save()
      ctx.translate(leaf.x, leaf.y)
      ctx.rotate(leaf.angle)

      const hw = leaf.length * 0.5
      const hh = leaf.width * 0.5

      ctx.beginPath()
      ctx.moveTo(-hw, 0)
      ctx.quadraticCurveTo(0, -hh * 1.45, hw, 0)
      ctx.quadraticCurveTo(0, hh * 1.45, -hw, 0)
      ctx.closePath()

      if (leaf.tone === 'tomato') {
        ctx.fillStyle = dark
          ? `rgba(255, 110, 86, ${leaf.opacity * 0.85})`
          : `rgba(226, 74, 51, ${leaf.opacity * 0.78})`
      } else if (leaf.tone === 'mint') {
        ctx.fillStyle = dark
          ? `rgba(143, 214, 165, ${leaf.opacity * 0.92})`
          : `rgba(111, 160, 121, ${leaf.opacity * 0.95})`
      } else {
        ctx.fillStyle = dark
          ? `rgba(111, 160, 121, ${leaf.opacity})`
          : `rgba(78, 115, 85, ${leaf.opacity})`
      }
      ctx.fill()

      // Subtle central leaf midrib vein
      ctx.beginPath()
      ctx.moveTo(-hw * 0.78, 0)
      ctx.lineTo(hw * 0.78, 0)
      ctx.strokeStyle = dark
        ? `rgba(247, 245, 238, ${leaf.opacity * 0.35})`
        : `rgba(255, 255, 255, ${leaf.opacity * 0.45})`
      ctx.lineWidth = 0.75
      ctx.stroke()

      ctx.restore()
    }

    const renderFrame = (time: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const speedMult = reducedMotion ? 0 : isActiveRef.current ? 1.25 : 1.0
      const dark = isDarkRef.current

      for (let i = 0; i < leaves.length; i++) {
        const leaf = leaves[i]
        if (speedMult > 0) {
          leaf.y += leaf.vy * speedMult
          leaf.x +=
            (leaf.vx +
              Math.sin(time * leaf.swaySpeed + leaf.swayPhase) * leaf.swayAmp) *
            speedMult
          leaf.angle += leaf.spin * speedMult

          const dx = leaf.x - mouse.x
          const dy = leaf.y - mouse.y
          const dist = Math.hypot(dx, dy)
          if (dist > 0 && dist < 96) {
            const push = ((96 - dist) / 96) * 1.3
            leaf.x += (dx / dist) * push
            leaf.y += (dy / dist) * push * 0.65
          }

          if (
            leaf.y > canvas.height + 28 ||
            leaf.x < -36 ||
            leaf.x > canvas.width + 36
          ) {
            leaves[i] = spawnLeaf(false)
          }
        }
        drawPointedLeaf(leaves[i], dark)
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
