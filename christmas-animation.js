(() => {
  'use strict';

  const canvas = document.getElementById('christmas-animation');
  if (!canvas) return;

  const context = canvas.getContext('2d', { alpha: true });
  if (!context) return;

  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motionPreference.matches) return;

  const STAR_COUNT = 35;
  const SNOW_COUNT = 42;
  const stars = [];
  const snow = [];
  let width = 0;
  let height = 0;
  let frameId = 0;
  let lastFrame = 0;
  let stopped = false;

  const random = (min, max) => Math.random() * (max - min) + min;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function seedParticles() {
    stars.length = 0;
    snow.length = 0;

    for (let i = 0; i < STAR_COUNT; i++) {
      stars.push({
        x: random(0, width),
        y: random(0, height),
        radius: random(0.8, 1.55),
        fall: random(0.12, 0.34),
        drift: random(-0.08, 0.08),
        phase: random(0, Math.PI * 2),
        twinkle: random(0.006, 0.014)
      });
    }

    for (let i = 0; i < SNOW_COUNT; i++) {
      snow.push({
        x: random(0, width),
        y: random(0, height),
        radius: random(0.55, 1.35),
        fall: random(0.22, 0.62),
        drift: random(-0.18, 0.18),
        opacity: random(0.18, 0.42)
      });
    }
  }

  function draw(now) {
    if (stopped || document.hidden) {
      frameId = 0;
      return;
    }

    // Cap the animation to roughly 30fps to stay light on mobile devices.
    if (now - lastFrame < 32) {
      frameId = requestAnimationFrame(draw);
      return;
    }
    lastFrame = now;

    context.clearRect(0, 0, width, height);

    for (const star of stars) {
      star.y += star.fall;
      star.x += star.drift;
      star.phase += star.twinkle;

      const shimmer = 0.28 + (Math.sin(star.phase) + 1) * 0.14;
      context.beginPath();
      context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      context.fillStyle = 'rgba(255, 218, 132,' + shimmer.toFixed(3) + ')';
      context.fill();

      if (star.y > height + 4) {
        star.y = -4;
        star.x = random(0, width);
      }
      if (star.x < -4) star.x = width + 4;
      if (star.x > width + 4) star.x = -4;
    }

    for (const flake of snow) {
      flake.y += flake.fall;
      flake.x += flake.drift;

      context.beginPath();
      context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      context.fillStyle = 'rgba(255,255,255,' + flake.opacity.toFixed(3) + ')';
      context.fill();

      if (flake.y > height + 4) {
        flake.y = -4;
        flake.x = random(0, width);
      }
      if (flake.x < -4) flake.x = width + 4;
      if (flake.x > width + 4) flake.x = -4;
    }

    frameId = requestAnimationFrame(draw);
  }

  function start() {
    if (stopped || motionPreference.matches || document.hidden || frameId) return;
    lastFrame = 0;
    frameId = requestAnimationFrame(draw);
  }

  function stop() {
    if (frameId) cancelAnimationFrame(frameId);
    frameId = 0;
  }

  resize();
  seedParticles();
  start();

  window.addEventListener('resize', () => {
    resize();
    seedParticles();
  }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else start();
  });

  motionPreference.addEventListener('change', event => {
    if (event.matches) {
      stopped = true;
      stop();
      context.clearRect(0, 0, width, height);
      canvas.hidden = true;
    } else {
      stopped = false;
      canvas.hidden = false;
      start();
    }
  });
})();