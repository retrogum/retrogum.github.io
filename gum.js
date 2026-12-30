// The home page's gum. Everything sits at a depth and moves by it: with the pointer, with the tilt of a phone and with
// the scrolling. The bubbles behind the title pop when touched; the mascot looks at the pointer, blows a bigger bubble
// while it is held or the page is scrolled, and gets it in the face. Nothing makes a sound.
// With reduced motion none of this runs: the page is a still picture, with its bubbles drawn once.
if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const canvas = document.getElementById('bubbles'), c = canvas.getContext('2d')
  const spots = Array.from({ length: 24 }, () => [Math.random(), Math.random(), 6 + Math.random() ** 1.7 * 46])
  for (const button of document.querySelectorAll('.mascot')) button.disabled = true
  new ResizeObserver(() => {
    const k = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight
    canvas.width = w * k; canvas.height = h * k
    c.scale(k, k); c.lineCap = 'round'
    for (const [x, y, r] of spots) {
      c.strokeStyle = `rgb(255 92 147 / ${0.2 + r / 130})`; c.lineWidth = 1 + r / 26
      c.beginPath(); c.arc(x * w, y * h, r, 0, 6.3); c.stroke()
      c.beginPath(); c.arc(x * w, y * h, r * 0.62, 3.35, 4.25); c.stroke()
    }
  }).observe(canvas)
} else {
  const root = document.documentElement, all = (selector, from = document) => [...from.querySelectorAll(selector)]
  const clamp = (v, low, high) => Math.min(high, Math.max(low, v))
  const hero = document.querySelector('.hero'), words = document.querySelector('.words'), hint = document.querySelector('.hint')
  const canvas = document.getElementById('bubbles'), c = canvas.getContext('2d')
  root.classList.add('moving')

  /** A value on a spring; `step` moves it towards `to`. */
  const spring = (stiff, damp, x = 0) => ({ x, v: 0, step(to, dt) {
    // Small steps, so that a slow frame can't make it blow up.
    for (let left = dt; left > 0; left -= 0.008) {
      const h = Math.min(left, 0.008)
      this.v += ((to - this.x) * stiff - this.v * damp) * h
      this.x += this.v * h
    }
    return this.x
  } })

  // ---- Where the visitor is: the pointer (in the window), the tilt, the scrolling ----
  const pointer = { x: 0, y: 0, on: false }, lookX = spring(60, 13), lookY = spring(60, 13)
  let tilt = null, rest = null, scroll = scrollY, speed = 0, time = 0, awake = 0
  addEventListener('pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.on = true; wake() }, { passive: true })
  addEventListener('pointerdown', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.on = true; wake() }, { passive: true })
  const gone = () => { pointer.on = false; wake() }
  root.addEventListener('pointerleave', gone)
  addEventListener('pointercancel', gone)
  addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') gone() })
  addEventListener('deviceorientation', (e) => {
    if (e.gamma === null || e.beta === null) return
    // However the phone is held becomes the middle after a while.
    rest ??= { x: e.gamma, y: e.beta }
    rest.x += (e.gamma - rest.x) * 0.01; rest.y += (e.beta - rest.y) * 0.01
    tilt = { x: clamp((e.gamma - rest.x) / 22, -1, 1), y: clamp((e.beta - rest.y) / 22, -1, 1) }
  })

  // ---- Bubbles behind the title ----
  let w = 0, h = 0, bubbles = [], pops = [], drops = [], popped = 0
  /** z: 0 far away, 1 near. Most are far. */
  const born = (anywhere, z = Math.random() ** 1.7) => {
    const r = 6 + z * 46
    return { z, r, x: Math.random() * w, y: anywhere ? Math.random() * h : h + r + 40 + Math.random() * 120, speed: 12 + z * 34, sway: Math.random() * 6.3, drift: 8 + Math.random() * 16, dx: 0, dy: 0 }
  }
  function burst(x, y, r) {
    pops.push({ x, y, r, age: 0 })
    for (let i = 0, count = Math.round(4 + r / 6); i < count; i++) {
      const a = Math.random() * 6.3, v = 60 + Math.random() * 130 + r * 2
      drops.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: 1.5 + Math.random() * r * 0.09, age: 0 })
    }
  }
  const arabic = document.documentElement.lang === 'ar'
  const cheer = (hundred, fifty, twenty) => (popped >= 100 ? hundred : popped >= 50 ? fifty : popped >= 20 ? twenty : '')
  function count() {
    popped++
    hint.textContent = arabic ? (popped === 1 ? 'طقّيت وحدة' : `طقّيت ${popped.toLocaleString('ar-JO-u-nu-arab')}${cheer('. أسطورة العلكة!', '. يا وحش!', '. يا سلام!')}`)
      : popped === 1 ? '1 popped' : `${popped} popped${cheer('. Gum legend!', '. Sticky fingers!', '. Nice!')}`
  }
  function drawBubbles(dt) {
    const box = hero.getBoundingClientRect(), px = pointer.x - box.left, py = pointer.y - box.top
    c.clearRect(0, 0, w, h)
    c.lineCap = 'round'
    for (let i = 0; i < bubbles.length; i++) {
      const b = bubbles[i]
      b.y -= b.speed * dt; b.sway += dt; b.x += Math.sin(b.sway) * b.drift * dt
      // Near ones move against the look more than far ones, and leave faster when the page is scrolled.
      const x = b.x - lookX.x * (6 + b.z * 62), y = b.y - lookY.x * (4 + b.z * 40) - scroll * b.z * 0.45 + scroll * (1 - b.z) * 0.22
      const hit = pointer.on && Math.hypot(x - px, y - py) < b.r + 12
      if (hit) { burst(x, y, b.r); count(); bump(0.35) }
      if (hit || b.y < -b.r - 60) { bubbles[i] = born(false, b.z); continue }
      const wobble = Math.sin(b.sway * 2.3) * 0.035 + clamp(speed / 9000, -0.12, 0.12)
      c.globalAlpha = 0.28 + b.z * 0.6
      c.beginPath(); c.ellipse(x, y, b.r * (1 + wobble), b.r * (1 - wobble), 0, 0, 6.3)
      c.fillStyle = `rgb(255 92 147 / ${0.05 + b.z * 0.13})`; c.fill()
      c.strokeStyle = '#ff5c93'; c.lineWidth = 1 + b.z * 1.8; c.stroke()
      // The gloss slides over the bubble as the look changes, which makes it round.
      const gx = x - lookX.x * b.r * 0.14, gy = y - lookY.x * b.r * 0.14
      c.beginPath(); c.arc(gx, gy, b.r * 0.62, 3.35, 4.25)
      c.strokeStyle = b.z > 0.45 ? '#ffd3e2' : '#ff5c93'; c.stroke()
    }
    c.globalAlpha = 1
    for (const p of pops) {
      p.age += dt
      const t = Math.min(1, p.age / 0.3)
      c.strokeStyle = `rgb(255 211 226 / ${1 - t})`; c.lineWidth = 3 * (1 - t) + 0.5
      c.beginPath(); c.arc(p.x, p.y, p.r * (1 + t * 0.45), 0, 6.3); c.stroke()
    }
    for (const d of drops) {
      d.age += dt; d.vy += 620 * dt; d.x += d.vx * dt; d.y += d.vy * dt
      c.fillStyle = `rgb(255 157 189 / ${Math.max(0, 1 - d.age / 0.7)})`
      c.beginPath(); c.arc(d.x, d.y, d.r, 0, 6.3); c.fill()
    }
    pops = pops.filter((p) => p.age < 0.3); drops = drops.filter((d) => d.age < 0.7)
  }

  // ---- The title's pink word squashes a little at every pop ----
  const mark = document.querySelector('h1 mark'), squash = spring(260, 11)
  const bump = (much) => { squash.v = clamp(squash.v + much * 5, -4, 4) }

  // ---- The mascot ----
  const MOUTH = [6, 48], NS = 'http://www.w3.org/2000/svg'
  const mascots = all('.mascot').map((button) => {
    const part = (name) => button.querySelector(`[data-part="${name}"]`)
    const g = Object.fromEntries(['all', 'shade', 'gloss', 'eyes', 'glasses', 'glints', 'splat', 'bubble', 'drops'].map((name) => [name, part(name)]))
    const pupils = all('[data-part="pupil"]', button), move = (name, x, y, more = '') => g[name].setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})${more}`)
    const gazeX = spring(90, 14), gazeY = spring(90, 14), jelly = spring(230, 9), lean = spring(120, 10), size = spring(70, 9, 0.9), lift = spring(170, 11)
    const m = { button, visible: false, top: 0, left: 0, width: 1, height: 1, since: 9, held: false, downAt: 0, air: 0, scrolled: false, bits: [] }

    m.pop = () => {
      if (m.since < 0.5) return
      const big = size.x
      m.since = 0; m.held = false; m.air = 0; size.x = 0; size.v = 0
      jelly.v += 3.4; lift.v += 260; bump(1); count()
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 6.3 + Math.random() * 0.4, v = 150 + Math.random() * 190 * big, dot = document.createElementNS(NS, 'circle')
        dot.setAttribute('fill', i % 3 ? '#ffd3e2' : '#ff5c93')
        g.drops.append(dot)
        m.bits.push({ dot, x: 34 + Math.cos(a) * 46 * big, y: 74 + Math.sin(a) * 46 * big, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, r: 3 + Math.random() * 6, age: 0 })
      }
      // The big one leaves a few small ones behind.
      if (hero.contains(button)) {
        const box = hero.getBoundingClientRect(), at = button.getBoundingClientRect()
        for (let i = 0; i < 5; i++) {
          const b = born(false, Math.random() * 0.5)
          b.x = at.left - box.left + at.width * (0.2 + Math.random() * 0.7); b.y = at.top - box.top + at.height * (0.3 + Math.random() * 0.5)
          bubbles[Math.floor(Math.random() * bubbles.length)] = b
        }
      }
      wake()
    }

    m.step = (dt) => {
      // It looks at the pointer itself, or where the page looks when there is none.
      const cx = m.left + m.width / 2, cy = m.top - scrollY + m.height * 0.45
      const gx = gazeX.step(pointer.on ? clamp((pointer.x - cx) / 420, -1, 1) : lookX.x, dt)
      const gy = gazeY.step(pointer.on ? clamp((pointer.y - cy) / 380, -1, 1) : lookY.x, dt)
      m.since += dt

      // How far the page is scrolled through the first screen blows the bubble up too, once per way down.
      const through = hero.contains(button) ? scroll / 330 : 0
      if (through < 0.4) m.scrolled = false
      m.air = m.held ? m.air + dt * 1.25 : Math.max(0, m.air - dt * 0.9)
      const breath = 0.93 + 0.17 * Math.sin(time * 1.35)
      const to = m.since < 0.75 ? 0 : breath + m.air + (m.scrolled ? 0 : clamp(through, 0, 1) * 1.05)
      const s = Math.max(0, size.step(to, dt)), strain = clamp(s - 1.5, 0, 1)
      if (m.since > 0.75 && (s > 2.15 || (through >= 1 && !m.scrolled))) { m.scrolled = through >= 1; m.pop() }

      const j = clamp(jelly.step(clamp(speed / 14000, -0.1, 0.1) + (m.held ? 0.035 : 0), dt), -0.22, 0.22), k = lean.step(gx * 4, dt)
      const up = Math.max(0, lift.step(m.since < 0.7 ? 46 : 0, dt)), shake = strain * Math.sin(time * 70) * 1.6
      // Squashed from its foot, 112 below the middle.
      g.all.setAttribute('transform', `translate(${shake.toFixed(2)} 112) rotate(${(k * 0.7).toFixed(2)}) skewX(${(-k * 0.6).toFixed(2)}) scale(${(1 + j).toFixed(4)} ${(1 - j).toFixed(4)}) translate(0 -112)`)
      move('shade', -gx * 16, 0)
      move('gloss', gx * 5, gy * 4)
      move('eyes', gx * 9, gy * 8)
      for (const pupil of pupils) pupil.setAttribute('transform', `translate(${(gx * 7).toFixed(2)} ${(gy * 7).toFixed(2)})`)
      move('glasses', gx * 12, gy * 10 - up, ` rotate(${(up * 0.12).toFixed(2)})`)
      move('glints', -gx * 7, -gy * 3)
      move('bubble', gx * 21 + MOUTH[0], gy * 15 + MOUTH[1], ` scale(${s.toFixed(3)}) translate(${-MOUTH[0]} ${-MOUTH[1]})`)

      // The burst gum on its face, pulled back into the mouth.
      const t = m.since, face = t < 0.09 ? 0.5 + t * 7 : t < 0.5 ? 1.13 - (t - 0.09) * 0.12 : Math.max(0, 1.08 * (1 - ((t - 0.5) / 0.4) ** 2))
      g.splat.setAttribute('opacity', t < 0.9 ? 1 : 0)
      if (t < 1) move('splat', gx * 14 + MOUTH[0], gy * 10 + MOUTH[1], ` scale(${face.toFixed(3)} ${(face * (1 + Math.min(t, 0.5) * 0.2)).toFixed(3)}) translate(${-MOUTH[0]} ${-MOUTH[1]})`)

      for (const b of m.bits) {
        b.age += dt; b.vy += 700 * dt; b.x += b.vx * dt; b.y += b.vy * dt
        b.dot.setAttribute('cx', b.x.toFixed(1)); b.dot.setAttribute('cy', b.y.toFixed(1)); b.dot.setAttribute('r', Math.max(0, b.r * (1 - b.age / 0.9)).toFixed(2))
        if (b.age >= 0.9) b.dot.remove()
      }
      m.bits = m.bits.filter((b) => b.age < 0.9)
    }

    // A tap pops it. Holding blows it up until it bursts; letting go before that lets the air out.
    button.addEventListener('pointerdown', (e) => { if (e.button === 0) { m.held = true; m.downAt = performance.now(); jelly.v += 0.9 } })
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) button.addEventListener(type, () => { m.held = false })
    button.addEventListener('click', (e) => { if (e.detail === 0 || performance.now() - m.downAt < 260) m.pop() })
    button.addEventListener('contextmenu', (e) => { if (matchMedia('(hover: none)').matches) e.preventDefault() })
    return m
  })
  const [first, last] = mascots

  // ---- Loose gum behind the sections, and the phones on the app's card ----
  const bits = all('.bit').map((el) => ({ el, depth: +el.dataset.depth, turn: +el.dataset.turn, x: 0, y: 0, r: 0, spin: spring(26, 3.2), dx: spring(70, 7), dy: spring(70, 7) }))
  function moveBit(b, dt) {
    const y = b.y - scroll, away = (y - innerHeight / 2) * b.depth * 0.42
    if (!b.r || y + away < -260 || y + away > innerHeight + 260) return
    const x = b.x - lookX.x * b.depth * 34, top = y + away - lookY.x * b.depth * 26
    // Pushed aside by the pointer, and set spinning.
    let pushX = 0, pushY = 0
    if (pointer.on) {
      const ax = x - pointer.x, ay = top - pointer.y, far = Math.hypot(ax, ay) || 1, near = clamp(1 - far / (b.r + 110), 0, 1)
      pushX = (ax / far) * near * 90; pushY = (ay / far) * near * 90
      b.spin.v += near * (ax > 0 ? 1 : -1) * 500 * dt
    }
    const dx = b.dx.step(pushX, dt), dy = b.dy.step(pushY, dt), stretch = clamp(speed / 12000, -0.16, 0.16) * b.depth
    const turn = b.turn + b.spin.step(0, dt) + away * 0.09 + Math.sin(time * 0.7 + b.x) * 4
    b.el.style.transform = `translate3d(${(x - b.x + dx).toFixed(1)}px,${(top - y + dy + Math.sin(time * 0.9 + b.y) * 5).toFixed(1)}px,0) scaleY(${(1 + Math.abs(stretch)).toFixed(3)}) rotate(${turn.toFixed(2)}deg)`
  }
  const card = document.querySelector('.app'), phones = all('.phones img')
  let cardY = 0
  /** The middle phone is the nearest: 1, and 0.3 for the outer ones. */
  const near = (i) => 1 - Math.abs(i - (phones.length - 1) / 2) * 0.35
  function movePhones() {
    const p = clamp((cardY - scroll - innerHeight / 2) / innerHeight, -1, 1)
    phones.forEach((el, i) => { el.style.transform = `translate3d(${(-lookX.x * near(i) * 12).toFixed(1)}px,calc(var(--y) + ${(p * near(i) * 46 - lookY.x * near(i) * 8).toFixed(1)}px),0)` })
  }
  if (matchMedia('(hover: hover)').matches) {
    card.addEventListener('pointermove', (e) => {
      const box = card.getBoundingClientRect()
      card.style.setProperty('--ry', `${(((e.clientX - box.left) / box.width - 0.5) * 5).toFixed(2)}deg`)
      card.style.setProperty('--rx', `${((0.5 - (e.clientY - box.top) / box.height) * 5).toFixed(2)}deg`)
    })
    card.addEventListener('pointerleave', () => { card.style.removeProperty('--rx'); card.style.removeProperty('--ry') })
  }

  // ---- Sizes, read only when the layout changes ----
  /** An element's place on the page, without the transforms put on it here. */
  function place(el) {
    let x = 0, y = 0
    for (let at = el; at; at = at.offsetParent) { x += at.offsetLeft; y += at.offsetTop }
    return { x, y, width: el.offsetWidth, height: el.offsetHeight }
  }
  function measure() {
    const k = Math.min(devicePixelRatio || 1, 2), wide = hero.clientWidth, high = hero.clientHeight
    if (wide !== w || high !== h) {
      const fresh = wide !== w
      w = wide; h = high
      canvas.width = w * k; canvas.height = h * k
      c.setTransform(k, 0, 0, k, 0, 0)
      if (fresh) bubbles = Array.from({ length: Math.round(Math.min(38, 10 + w / 45)) }, () => born(true)).sort((a, b) => a.z - b.z)
    }
    for (const m of mascots) { const at = place(m.button); m.left = at.x; m.top = at.y; m.width = at.width; m.height = at.height }
    for (const b of bits) {
      const band = place(b.el.closest('.band')), size = parseFloat(getComputedStyle(b.el).width) || 0
      b.r = b.el.checkVisibility?.() === false ? 0 : size / 2
      b.x = band.x + band.width * parseFloat(b.el.style.left) / 100; b.y = band.y + band.height * parseFloat(b.el.style.top) / 100
    }
    const at = place(card); cardY = at.y + at.height * 0.75
    wake()
  }

  // ---- One loop. It stops when nothing that lives is in view and all has come to rest. ----
  let running = false, before = 0
  function wake() {
    awake = performance.now() + 2500
    if (!running && !document.hidden) { running = true; before = performance.now(); requestAnimationFrame(frame) }
  }
  function frame(now) {
    const dt = clamp((now - before) / 1000, 0.001, 0.05); before = now; time += dt
    const was = scroll
    scroll += (scrollY - scroll) * (1 - Math.exp(-dt * 14))
    speed += ((scroll - was) / dt - speed) * (1 - Math.exp(-dt * 10))
    // With no pointer and no tilt the look wanders by itself.
    const wander = { x: Math.sin(time * 0.5) * 0.45, y: Math.sin(time * 0.37 + 1) * 0.35 }
    const to = pointer.on ? { x: (pointer.x / innerWidth) * 2 - 1, y: (pointer.y / innerHeight) * 2 - 1 } : tilt ?? wander
    lookX.step(to.x, dt); lookY.step(to.y, dt)

    first.visible = scrollY < h
    last.visible = last.top - scrollY < innerHeight
    if (first.visible) {
      drawBubbles(dt)
      words.style.transform = `translate3d(${(-lookX.x * 7).toFixed(1)}px,${(scroll * 0.16 - lookY.x * 5).toFixed(1)}px,0)`
      first.button.style.transform = `translate3d(${(-lookX.x * 16).toFixed(1)}px,${(scroll * 0.3 - lookY.x * 11).toFixed(1)}px,0)`
      const q = squash.step(0, dt)
      mark.style.transform = `scale(${(1 + q * 0.35).toFixed(4)},${(1 - q * 0.6).toFixed(4)})`
      first.step(dt)
    }
    if (last.visible) {
      // It comes up from behind the footer as the page's end comes into view.
      const shown = clamp((innerHeight - (last.top - scroll)) / Math.min(last.height, innerHeight * 0.5), 0, 1)
      last.button.style.transform = `translate3d(${(-lookX.x * 14).toFixed(1)}px,${((1 - shown) ** 2 * last.height * 0.9).toFixed(1)}px,0)`
      last.step(dt)
    }
    for (const b of bits) moveBit(b, dt)
    movePhones()
    if (!document.hidden && (first.visible || last.visible || now < awake)) requestAnimationFrame(frame)
    else running = false
  }
  addEventListener('scroll', wake, { passive: true })
  document.addEventListener('visibilitychange', wake)
  new ResizeObserver(measure).observe(document.body)
  addEventListener('resize', measure)
  measure()
}
