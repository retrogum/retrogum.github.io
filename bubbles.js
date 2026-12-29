// The home page's background: gum bubbles drift up and pop when the pointer (or a finger) touches them.
// With reduced motion they are drawn once and stay still.
{
  const canvas = document.getElementById('bubbles'), hero = canvas.parentElement, c = canvas.getContext('2d')
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  let w = 0, h = 0, bubbles = [], pops = [], pointer = null, last = 0, seen = true

  const born = (anywhere) => {
    const r = 7 + Math.random() ** 2 * 44
    return { r, x: Math.random() * w, y: anywhere ? Math.random() * h : h + r + Math.random() * 80, speed: 12 + 520 / r, sway: Math.random() * 6.3, drift: 8 + Math.random() * 18 }
  }
  function size() {
    const k = Math.min(devicePixelRatio || 1, 2)
    w = hero.clientWidth; h = hero.clientHeight
    canvas.width = w * k; canvas.height = h * k
    c.setTransform(k, 0, 0, k, 0, 0)
    bubbles = Array.from({ length: Math.round(Math.min(32, 8 + w / 50)) }, () => born(true))
    if (still) draw()
  }
  function draw() {
    c.clearRect(0, 0, w, h)
    c.lineCap = 'round'
    for (const b of bubbles) {
      c.strokeStyle = `rgb(255 92 147 / ${0.2 + b.r / 130})`
      c.lineWidth = 1 + b.r / 22
      c.beginPath(); c.arc(b.x, b.y, b.r, 0, 6.3); c.stroke()
      c.beginPath(); c.arc(b.x, b.y, b.r * 0.62, 3.35, 4.25); c.stroke()
    }
    for (const p of pops) {
      const t = p.age / 0.35
      c.strokeStyle = `rgb(255 211 226 / ${1 - t})`
      c.lineWidth = 2
      for (let i = 0; i < 8; i++) {
        const a = i * 0.785, from = p.r * (0.9 + t * 0.5), to = p.r * (1.15 + t * 0.9)
        c.beginPath(); c.moveTo(p.x + Math.cos(a) * from, p.y + Math.sin(a) * from); c.lineTo(p.x + Math.cos(a) * to, p.y + Math.sin(a) * to); c.stroke()
      }
    }
  }
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now
    for (let i = 0; i < bubbles.length; i++) {
      const b = bubbles[i]
      b.y -= b.speed * dt; b.sway += dt; b.x += Math.sin(b.sway) * b.drift * dt
      const hit = pointer && Math.hypot(b.x - pointer.x, b.y - pointer.y) < b.r + 14
      if (hit) pops.push({ x: b.x, y: b.y, r: b.r, age: 0 })
      if (hit || b.y < -b.r) bubbles[i] = born(false)
    }
    for (const p of pops) p.age += dt
    pops = pops.filter((p) => p.age < 0.35)
    draw()
    if (seen) requestAnimationFrame(frame)
  }
  const at = (e) => { const box = hero.getBoundingClientRect(); pointer = { x: e.clientX - box.left, y: e.clientY - box.top } }
  hero.addEventListener('pointermove', at)
  hero.addEventListener('pointerdown', at)
  hero.addEventListener('pointerleave', () => { pointer = null })
  new ResizeObserver(size).observe(hero)
  if (!still) {
    new IntersectionObserver(([entry]) => {
      const was = seen; seen = entry.isIntersecting && !document.hidden
      if (seen && !was) { last = performance.now(); requestAnimationFrame(frame) }
    }).observe(hero)
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !seen) { seen = true; last = performance.now(); requestAnimationFrame(frame) } else if (document.hidden) seen = false })
    requestAnimationFrame((now) => { last = now; frame(now) })
  }
}
