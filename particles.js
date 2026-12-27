/* Lightweight brand particles: sample the existing logo, then animate only while visible. */
(() => {
  window.BrandParticles = {mount(host, image) {
    const canvas = document.createElement('canvas');
    canvas.className = 'hero-object-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    let points = [], width = 1, height = 1, frame = 0, last = 0, visible = true, dead = false;
    const pointer = {x: -1000, y: -1000};
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const active = () => !dead && visible && !document.hidden && !motion.matches;
    function paint(time = 0) {
      ctx.clearRect(0, 0, width, height);
      const scale = Math.min(width / 512, height / 500) * .92;
      const float = motion.matches ? 0 : Math.sin(time / 1600) * 3;
      for (const p of points) {
        const x = width / 2 + (p.x - 256) * scale;
        const y = height / 2 + (p.y - 250) * scale + float;
        const dx = x - pointer.x, dy = y - pointer.y;
        const distance = Math.hypot(dx, dy);
        const push = distance < 75 ? (1 - distance / 75) * 22 : 0;
        p.ox += ((distance ? dx / distance * push : 0) - p.ox) * .12;
        p.oy += ((distance ? dy / distance * push : 0) - p.oy) * .12;
        ctx.fillStyle = p.color;
        ctx.fillRect(x + p.ox, y + p.oy, Math.max(1.1, 3.1 * scale), Math.max(1.1, 3.1 * scale));
      }
    }
    function tick(time) {
      frame = 0;
      if (!active()) return;
      if (time - last > 32) { last = time; paint(time); }
      frame = requestAnimationFrame(tick);
    }
    function resume() {
      if (!active()) { cancelAnimationFrame(frame); frame = 0; return; }
      if (!frame && points.length) frame = requestAnimationFrame(tick);
    }
    function resize() {
      width = Math.max(host.clientWidth, 1); height = Math.max(host.clientHeight, 1);
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); paint();
    }
    function sample() {
      if (dead || !image.naturalWidth) return;
      const source = document.createElement('canvas'); source.width = 512; source.height = 500;
      const sourceContext = source.getContext('2d');
      try {
        sourceContext.drawImage(image, 0, 0, 512, 500);
        const pixels = sourceContext.getImageData(0, 0, 512, 500).data;
        for (let y = 0; y < 500; y += 5) for (let x = 0; x < 512; x += 5) {
          const i = (y * 512 + x) * 4;
          if (pixels[i + 3] < 100 || Math.min(pixels[i], pixels[i + 1], pixels[i + 2]) > 225) continue;
          points.push({x, y, ox: 0, oy: 0, color: `rgba(${pixels[i]},${pixels[i+1]},${pixels[i+2]},${pixels[i+3]/255})`});
        }
        host.append(canvas); resize(); host.dataset.state = 'ready'; resume();
      } catch { /* The original poster remains visible if pixel sampling is unavailable. */ }
    }
    function move(e) { const rect = canvas.getBoundingClientRect(); pointer.x = e.clientX - rect.left; pointer.y = e.clientY - rect.top; }
    function leave() { pointer.x = pointer.y = -1000; }
    canvas.addEventListener('pointermove', move, {passive:true});
    canvas.addEventListener('pointerleave', leave);
    document.addEventListener('visibilitychange', resume);
    motion.addEventListener('change', resume);
    const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(host);
    const observer = new IntersectionObserver(entries => {visible = entries[0].isIntersecting; resume();}); observer.observe(host);
    if (image.complete) sample(); else image.addEventListener('load', sample, {once:true});
    return {destroy() {
      dead = true; cancelAnimationFrame(frame); observer.disconnect(); resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', resume); motion.removeEventListener('change', resume);
      image.removeEventListener('load', sample); canvas.remove(); delete host.dataset.state;
    }};
  }};
})();
