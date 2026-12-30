// The app page's short recordings: each plays while it is in view. With reduced motion they stay on their still picture.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const watch = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) isIntersecting ? target.play().catch(() => {}) : target.pause()
  }, { threshold: 0.2 })
  for (const video of document.querySelectorAll('video')) watch.observe(video)
}
