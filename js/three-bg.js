/**
 * NextStep Navigator — Three.js 3D Background
 * Animated particle galaxy with orbiting spheres and starfield
 */

(function () {
  'use strict';

  let scene, camera, renderer, particles, orbs = [], animFrame;
  let mouse = { x: 0, y: 0 };
  let isRunning = false;

  function init(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || typeof THREE === 'undefined') return;

    const container = canvas.parentElement;

    // Scene
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0a0e1a, 0.001);

    // Camera
    camera = new THREE.PerspectiveCamera(
      75,
      container.offsetWidth / container.offsetHeight,
      0.1,
      2000
    );
    camera.position.z = 80;

    // Renderer
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      alpha: true,
      antialias: true
    });
    renderer.setSize(container.offsetWidth, container.offsetHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x0a0e1a, 1);

    createStarfield();
    createOrbs();
    createNebulaClouds();
    bindEvents(container);

    isRunning = true;
    animate();
  }

  function createStarfield() {
    const count = 6000;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    const colorPalette = [
      new THREE.Color(0x00d4ff), // cyan
      new THREE.Color(0x7b2dff), // purple
      new THREE.Color(0xff2d78), // pink
      new THREE.Color(0xffffff), // white
      new THREE.Color(0x00ff88), // green
    ];

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      positions[i3]     = (Math.random() - 0.5) * 800;
      positions[i3 + 1] = (Math.random() - 0.5) * 800;
      positions[i3 + 2] = (Math.random() - 0.5) * 800;

      const col = colorPalette[Math.floor(Math.random() * colorPalette.length)];
      colors[i3]     = col.r;
      colors[i3 + 1] = col.g;
      colors[i3 + 2] = col.b;

      sizes[i] = Math.random() * 2 + 0.5;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const material = new THREE.PointsMaterial({
      size: 0.8,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      sizeAttenuation: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    particles = new THREE.Points(geometry, material);
    scene.add(particles);
  }

  function createOrbs() {
    const orbData = [
      { color: 0x00d4ff, size: 4, dist: 30, speed: 0.003,  yOff: 5 },
      { color: 0x7b2dff, size: 3, dist: 50, speed: 0.002,  yOff: -10 },
      { color: 0xff2d78, size: 2.5, dist: 70, speed: 0.0015, yOff: 15 },
      { color: 0x00ff88, size: 2, dist: 20, speed: 0.005, yOff: -5 },
    ];

    orbData.forEach((d, i) => {
      const geo = new THREE.SphereGeometry(d.size, 32, 32);
      const mat = new THREE.MeshBasicMaterial({
        color: d.color,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);

      // Glow halo
      const glowGeo = new THREE.SphereGeometry(d.size * 2.5, 16, 16);
      const glowMat = new THREE.MeshBasicMaterial({
        color: d.color,
        transparent: true,
        opacity: 0.08,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.BackSide,
      });
      const glow = new THREE.Mesh(glowGeo, glowMat);
      mesh.add(glow);

      orbs.push({ mesh, angle: (i / orbData.length) * Math.PI * 2, dist: d.dist, speed: d.speed, yOff: d.yOff });
      scene.add(mesh);
    });
  }

  function createNebulaClouds() {
    const count = 200;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const nebulaColors = [
      new THREE.Color(0x7b2dff),
      new THREE.Color(0x00d4ff),
      new THREE.Color(0xff2d78),
    ];

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const radius = 100 + Math.random() * 200;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;

      positions[i3]     = radius * Math.sin(phi) * Math.cos(theta);
      positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i3 + 2] = radius * Math.cos(phi);

      const col = nebulaColors[Math.floor(Math.random() * nebulaColors.length)];
      colors[i3]     = col.r;
      colors[i3 + 1] = col.g;
      colors[i3 + 2] = col.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 8,
      vertexColors: true,
      transparent: true,
      opacity: 0.06,
      sizeAttenuation: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    scene.add(new THREE.Points(geo, mat));
  }

  let clock = 0;
  function animate() {
    if (!isRunning) return;
    animFrame = requestAnimationFrame(animate);
    clock += 0.005;

    // Rotate starfield slowly
    if (particles) {
      particles.rotation.y += 0.0003;
      particles.rotation.x += 0.0001;
    }

    // Orbit the orbs
    orbs.forEach(o => {
      o.angle += o.speed;
      o.mesh.position.x = Math.cos(o.angle) * o.dist;
      o.mesh.position.z = Math.sin(o.angle) * o.dist;
      o.mesh.position.y = o.yOff + Math.sin(clock + o.angle) * 5;
    });

    // Subtle camera movement following mouse
    camera.position.x += (mouse.x * 10 - camera.position.x) * 0.02;
    camera.position.y += (-mouse.y * 10 - camera.position.y) * 0.02;
    camera.lookAt(scene.position);

    renderer.render(scene, camera);
  }

  function bindEvents(container) {
    window.addEventListener('mousemove', e => {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
    });

    const resizeObserver = new ResizeObserver(() => {
      if (!renderer) return;
      camera.aspect = container.offsetWidth / container.offsetHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.offsetWidth, container.offsetHeight);
    });
    resizeObserver.observe(container);
  }

  function destroy() {
    isRunning = false;
    if (animFrame) cancelAnimationFrame(animFrame);
    if (renderer) {
      renderer.dispose();
    }
    orbs = [];
    particles = null;
    scene = null;
  }

  // Public API
  window.ThreeBG = { init, destroy };
})();
