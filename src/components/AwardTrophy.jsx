import { useEffect, useRef, useState } from 'react';
import styles from './AwardTrophy.module.css';

// Proportions measured off the reference photo (width = depth = 1)
const W = 1;
const D = 1;
const BASE_H = 1.2;
const SLAB_H = 0.27;
const SLOT_H = 0.12;
const TIERS = 3;
const SPINE_D = 0.3;
const H = BASE_H + TIERS * (SLAB_H + SLOT_H);

const BRONZE = '#B9774B';
const INK = '#3d2416';
const TEX_W = 1024;
const TEX_H = Math.round((TEX_W * BASE_H) / W);

const AUTO_SPEED = (Math.PI * 2) / 14; // one full turn every 14s
const DRAG_SPEED = 0.012;
const MAX_FLING = 6; // rad/s

// Tipping physics, tuned so it falls like a ~20cm object
const GRAVITY = 70;
const EDGE = W / 2;
const COM_H = H / 2;
const INERTIA = ((2 * EDGE) ** 2 + H ** 2) / 3;
const LYING = Math.PI / 2;
const JOLT_THRESHOLD = 14; // m/s² of device acceleration
const ARM_WINDOW = 900; // ms: a second jolt inside this window counts as a real shake

const HINTS = {
  shake: 'Shake your phone ✦',
  tap: 'Tap to stand it up',
  click: 'Click to stand it up',
};

function canvasPair() {
  const make = (bg) => {
    const c = document.createElement('canvas');
    c.width = TEX_W;
    c.height = TEX_H;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, TEX_W, TEX_H);
    return [c, ctx];
  };
  // colour map is multiplied by the bronze material colour, so white = plain bronze
  const [color, c] = make('#fff');
  // bump map: white = raised
  const [bump, b] = make('#000');
  return { color, bump, c, b };
}

function fitFont(ctx, text, weight, size, maxWidth) {
  ctx.font = `${weight} ${size}px Inter, sans-serif`;
  const w = ctx.measureText(text).width;
  if (w > maxWidth) ctx.font = `${weight} ${Math.floor((size * maxWidth) / w)}px Inter, sans-serif`;
}

// Raised letters: soft relief in the bump map plus a faint edge line in the colour map
function emboss(c, b, text, x, y) {
  c.save();
  c.lineWidth = 3;
  c.strokeStyle = 'rgba(61, 36, 22, 0.45)';
  c.strokeText(text, x, y);
  c.restore();

  b.save();
  b.font = c.font;
  b.textBaseline = c.textBaseline;
  b.textAlign = c.textAlign;
  b.filter = 'blur(3px)';
  b.fillStyle = '#fff';
  b.fillText(text, x, y);
  b.restore();
}

function drawFront() {
  const p = canvasPair();
  const { c, b } = p;

  // Printed details, bottom-left block
  const x = 0.06 * TEX_W;
  const maxW = 0.68 * TEX_W;
  c.fillStyle = INK;
  let y = 0.62 * TEX_H;
  fitFont(c, 'BRONZE AWARD', 600, 64, maxW);
  c.fillText('BRONZE AWARD', x, y);
  y += 70;
  fitFont(c, 'DESIGN / CUSTOMER / USER EXPERIENCE', 600, 34, maxW);
  c.fillText('DESIGN / CUSTOMER / USER EXPERIENCE', x, y);
  y += 46;
  fitFont(c, 'KAHF DECODE', 400, 34, maxW);
  c.fillText('KAHF DECODE', x, y);

  // Vertical engraving along the right edge, reading top to bottom
  const vertical = (draw) => {
    for (const ctx of [c, b]) {
      ctx.save();
      ctx.textBaseline = 'alphabetic';
    }
    draw();
    c.restore();
    b.restore();
  };

  vertical(() => {
    const top = 0.07 * TEX_H;
    fitFont(c, 'SMARTIES', 600, 400, 0.86 * TEX_H);
    for (const ctx of [c, b]) {
      ctx.translate(0.795 * TEX_W, top);
      ctx.rotate(Math.PI / 2);
    }
    emboss(c, b, 'SMARTIES', 0, 0);
  });

  vertical(() => {
    const top = 0.07 * TEX_H;
    fitFont(c, '2026 INDONESIA', 600, 40, 0.36 * TEX_H);
    for (const ctx of [c, b]) {
      ctx.translate(0.715 * TEX_W, top);
      ctx.rotate(Math.PI / 2);
    }
    c.fillStyle = INK;
    c.fillText('2026 INDONESIA', 0, 0);
    emboss(c, b, '2026 INDONESIA', 0, 0);
  });

  return p;
}

function drawSide() {
  const p = canvasPair();
  const { c, b } = p;
  fitFont(c, 'MMA', 600, 360, 0.62 * TEX_W);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  emboss(c, b, 'MMA', TEX_W * 0.52, TEX_H * 0.48);
  return p;
}

export default function AwardTrophy({ label }) {
  const canvasRef = useRef(null);
  const actionsRef = useRef({});
  const [hint, setHint] = useState(null);

  useEffect(() => {
    let cancelled = false;
    let cleanup = () => {};

    (async () => {
      const [THREE, { RoomEnvironment }] = await Promise.all([
        import('three'),
        import('three/examples/jsm/environments/RoomEnvironment.js'),
        document.fonts.load('600 64px Inter').catch(() => {}),
        document.fonts.load('400 34px Inter').catch(() => {}),
      ]);
      if (cancelled) return;

      const canvas = canvasRef.current;
      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      } catch {
        canvas.hidden = true;
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 0);
      renderer.toneMapping = THREE.NeutralToneMapping;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTexture;
      scene.environmentIntensity = 0.9;

      const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
      camera.position.set(0, 1.5, 6.6);
      camera.lookAt(0, -0.05, 0);

      const key = new THREE.DirectionalLight(0xffffff, 1.8);
      key.position.set(1.2, 7, 2.4);
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.radius = 6;
      key.shadow.bias = -0.0004;
      key.shadow.normalBias = 0.02;
      Object.assign(key.shadow.camera, { left: -3.5, right: 3.5, top: 3.5, bottom: -3.5, near: 0.5, far: 15 });
      scene.add(key);

      const anisotropy = renderer.capabilities.getMaxAnisotropy();
      const textures = [];
      const toTexture = (canvasEl, srgb) => {
        const t = new THREE.CanvasTexture(canvasEl);
        if (srgb) t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = anisotropy;
        textures.push(t);
        return t;
      };

      const surface = { metalness: 0.65, roughness: 0.55 };
      const plain = new THREE.MeshStandardMaterial({ color: BRONZE, ...surface });
      const face = ({ color, bump }) =>
        new THREE.MeshStandardMaterial({
          color: BRONZE,
          ...surface,
          map: toTexture(color, true),
          bumpMap: toTexture(bump, false),
          bumpScale: 2.5,
        });
      const front = face(drawFront());
      const side = face(drawSide());
      const materials = [plain, front, side];

      const geometries = [];
      const trophy = new THREE.Group();
      const add = (geometry, material, x, y, z) => {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        geometries.push(geometry);
        trophy.add(mesh);
      };

      // BoxGeometry material order: +x, -x, +y, -y, +z, -z
      add(new THREE.BoxGeometry(W, BASE_H, D), [side, plain, plain, plain, front, plain], 0, BASE_H / 2, 0);
      let y = BASE_H;
      for (let i = 0; i < TIERS; i++) {
        add(new THREE.BoxGeometry(W, SLOT_H, SPINE_D), plain, 0, y + SLOT_H / 2, -D / 2 + SPINE_D / 2);
        add(new THREE.CylinderGeometry(0.17, 0.17, SLOT_H, 48), plain, 0.05, y + SLOT_H / 2, -0.05);
        y += SLOT_H;
        add(new THREE.BoxGeometry(W, SLAB_H, D), plain, 0, y + SLAB_H / 2, 0);
        y += SLAB_H;
      }
      trophy.rotation.y = -Math.PI / 5;
      // Tipping rotates `pivot` about the ground edge it falls over; `offset` keeps the trophy centred on it
      const pivot = new THREE.Group();
      const offset = new THREE.Group();
      pivot.position.y = -H / 2;
      pivot.add(offset);
      offset.add(trophy);
      scene.add(pivot);

      const groundGeometry = new THREE.PlaneGeometry(8, 8);
      const groundMaterial = new THREE.ShadowMaterial({ opacity: 0.12 });
      const ground = new THREE.Mesh(groundGeometry, groundMaterial);
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -H / 2;
      ground.receiveShadow = true;
      scene.add(ground);
      geometries.push(groundGeometry);
      materials.push(groundMaterial);

      const resize = () => {
        const { clientWidth: w, clientHeight: h } = canvas;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(canvas);
      resize();

      // Horizontal drag spins it; vertical swipes still scroll the page (touch-action: pan-y)
      const autoSpeed = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : AUTO_SPEED;
      const isTouch = window.matchMedia('(hover: none)').matches;
      let visible = false;

      // Fall state: 'upright' | 'tipping' | 'fallen' | 'rising'
      let fall = 'upright';
      let tilt = 0;
      let tiltVel = 0;
      let riseT = 0;
      let lastJoltAt = 0;
      const axis = new THREE.Vector3(0, 0, 1);
      const com = new THREE.Vector3();
      const camBase = camera.position.clone();
      const lookAt = new THREE.Vector3(0, -0.05, 0);

      // Fall over the trophy face whose outward normal is closest to `want`, so it lands flat
      const aimFall = (want) => {
        let best = null;
        let bestDot = -Infinity;
        for (let k = 0; k < 4; k++) {
          const a = trophy.rotation.y + (k * Math.PI) / 2;
          const n = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
          const d = n.dot(want);
          if (d > bestDot) { bestDot = d; best = n; }
        }
        pivot.position.x = best.x * EDGE;
        pivot.position.z = best.z * EDGE;
        offset.position.set(-best.x * EDGE, 0, -best.z * EDGE);
        axis.set(best.z, 0, -best.x);
      };

      const buzz = (ms) => {
        if (isTouch && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(ms);
      };

      const jolt = (sign, strength) => {
        if (!visible || fall === 'fallen' || fall === 'rising') return;
        const now = performance.now();
        const armed = now - lastJoltAt < ARM_WINDOW;
        lastJoltAt = now;
        if (fall === 'upright') {
          aimFall(new THREE.Vector3(sign, 0, -0.35).normalize());
          fall = 'tipping';
          velocity = 0;
        }
        // A lone jolt only wobbles it; repeated jolts pump it over
        tiltVel += armed ? Math.min(2.4, 1.3 + strength * 0.08) : 0.6;
        setHint((h) => (h === 'shake' ? null : h));
      };

      const standUp = () => {
        if (fall !== 'fallen') return;
        fall = 'rising';
        riseT = 0;
        setHint(null);
      };

      const stepFall = (dt) => {
        if (fall === 'rising') {
          riseT = Math.min(riseT + dt / 0.8, 1);
          const e = riseT < 0.5 ? 4 * riseT ** 3 : 1 - (-2 * riseT + 2) ** 3 / 2;
          tilt = LYING * (1 - e);
          pivot.position.y = -H / 2 + Math.sin(Math.PI * riseT) * 0.3;
          if (riseT === 1) {
            fall = 'upright';
            tilt = 0;
            tiltVel = 0;
            pivot.position.y = -H / 2;
          }
        } else if (fall === 'tipping') {
          const steps = Math.ceil(dt / (1 / 240));
          const h = dt / steps;
          for (let i = 0; i < steps && fall === 'tipping'; i++) {
            // gravity torque about the ground edge: restoring until the centre of mass passes over it
            tiltVel += ((GRAVITY * (COM_H * Math.sin(tilt) - EDGE * Math.cos(tilt))) / INERTIA) * h;
            tiltVel *= Math.exp(-0.6 * h);
            tilt += tiltVel * h;
            if (tilt <= 0) {
              tilt = 0;
              if (Math.abs(tiltVel) < 0.35) { tiltVel = 0; fall = 'upright'; }
              else tiltVel = -tiltVel * 0.25;
            } else if (tilt >= LYING) {
              tilt = LYING;
              if (Math.abs(tiltVel) < 0.5) {
                tiltVel = 0;
                fall = 'fallen';
                setHint(isTouch ? 'tap' : 'click');
              } else {
                tiltVel = -tiltVel * 0.3;
              }
              buzz(25);
            }
          }
        }
        pivot.quaternion.setFromAxisAngle(axis, tilt);

        // Keep the trophy framed as it falls: follow its centre of mass and pull back a little
        scene.updateMatrixWorld();
        trophy.localToWorld(com.set(0, COM_H, 0));
        const f = tilt / LYING;
        const k = 1 - Math.exp(-6 * dt);
        camera.position.x += (camBase.x + com.x - camera.position.x) * k;
        camera.position.z += (camBase.z + com.z + 1.4 * f - camera.position.z) * k;
        lookAt.x += (com.x - lookAt.x) * k;
        lookAt.z += (com.z - lookAt.z) * k;
        lookAt.y += (-0.05 - 0.5 * f - lookAt.y) * k;
        camera.lookAt(lookAt);
      };

      let dragging = false;
      let lastX = 0;
      let lastMoveAt = 0;
      let velocity = 0;
      let downX = 0;
      let downAt = 0;
      const onDown = (e) => {
        downX = e.clientX;
        downAt = performance.now();
        canvas.setPointerCapture(e.pointerId);
        if (fall !== 'upright') return;
        dragging = true;
        lastX = e.clientX;
        lastMoveAt = downAt;
        velocity = 0;
        canvas.style.cursor = 'grabbing';
      };

      // Desktop stand-in for shaking the phone: wiggling the mouse fast over the trophy
      let wiggleSign = 0;
      let wiggleX = null;
      let wiggleAt = 0;
      const onMove = (e) => {
        if (!dragging) {
          if (e.pointerType !== 'mouse') return;
          const now = performance.now();
          if (wiggleX !== null) {
            const dx = e.clientX - wiggleX;
            const speed = Math.abs(dx) / Math.max(now - wiggleAt, 1);
            const sign = Math.sign(dx);
            if (sign && speed > 0.6) {
              if (wiggleSign && sign !== wiggleSign && speed > 1.2) jolt(sign, (speed - 1.2) * 10);
              wiggleSign = sign;
            }
          }
          wiggleX = e.clientX;
          wiggleAt = now;
          return;
        }
        const now = performance.now();
        const step = (e.clientX - lastX) * DRAG_SPEED;
        trophy.rotation.y += step;
        velocity = step / Math.max((now - lastMoveAt) / 1000, 1 / 120);
        lastX = e.clientX;
        lastMoveAt = now;
      };
      const onUp = (e) => {
        const isTap = Math.abs(e.clientX - downX) < 8 && performance.now() - downAt < 400;
        if (isTap && fall === 'fallen') standUp();
        if (!dragging) return;
        dragging = false;
        // no fling if the pointer was held still before release
        if (performance.now() - lastMoveAt > 80) velocity = 0;
        velocity = Math.max(-MAX_FLING, Math.min(MAX_FLING, velocity));
        canvas.style.cursor = '';
      };
      const onLeave = () => { wiggleX = null; wiggleSign = 0; };
      canvas.addEventListener('pointerdown', onDown);
      canvas.addEventListener('pointermove', onMove);
      canvas.addEventListener('pointerup', onUp);
      canvas.addEventListener('pointercancel', onUp);
      canvas.addEventListener('pointerleave', onLeave);

      // Shaking the phone. acceleration excludes gravity; fall back to high-passing it out ourselves
      const gravityX = { v: 0 };
      let lastMotionJolt = 0;
      const onMotion = (e) => {
        let ax = e.acceleration?.x;
        if (ax == null) {
          const raw = e.accelerationIncludingGravity?.x;
          if (raw == null) return;
          gravityX.v = gravityX.v * 0.9 + raw * 0.1;
          ax = raw - gravityX.v;
        }
        if (Math.abs(ax) < JOLT_THRESHOLD) return;
        const now = performance.now();
        if (now - lastMotionJolt < 120) return;
        lastMotionJolt = now;
        jolt(Math.sign(ax), Math.abs(ax) - JOLT_THRESHOLD);
      };
      let motionOn = false;
      const enableMotion = async () => {
        if (motionOn) return true;
        try {
          if (typeof DeviceMotionEvent.requestPermission === 'function') {
            if ((await DeviceMotionEvent.requestPermission()) !== 'granted') return false;
          }
        } catch {
          return false;
        }
        window.addEventListener('devicemotion', onMotion);
        motionOn = true;
        return true;
      };
      const hasMotion = typeof DeviceMotionEvent !== 'undefined';
      if (hasMotion && typeof DeviceMotionEvent.requestPermission !== 'function') enableMotion();
      if (isTouch && hasMotion) setHint('shake');
      actionsRef.current = { enableMotion, standUp };

      let raf = 0;
      let last = 0;
      const tick = (t) => {
        const dt = last ? Math.min((t - last) / 1000, 0.05) : 0;
        last = t;
        if (fall === 'upright' && !dragging) {
          trophy.rotation.y += (autoSpeed + velocity) * dt;
          velocity *= Math.pow(0.04, dt);
        }
        stepFall(dt);
        renderer.render(scene, camera);
        canvas.dataset.ready = '';
        raf = requestAnimationFrame(tick);
      };
      const start = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
      const stop = () => { cancelAnimationFrame(raf); raf = 0; };

      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) start();
        else stop();
      });
      io.observe(canvas);

      cleanup = () => {
        stop();
        io.disconnect();
        ro.disconnect();
        canvas.removeEventListener('pointerdown', onDown);
        canvas.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('pointerup', onUp);
        canvas.removeEventListener('pointercancel', onUp);
        canvas.removeEventListener('pointerleave', onLeave);
        window.removeEventListener('devicemotion', onMotion);
        actionsRef.current = {};
        geometries.forEach((g) => g.dispose());
        materials.forEach((m) => m.dispose());
        textures.forEach((t) => t.dispose());
        envTexture.dispose();
        pmrem.dispose();
        renderer.dispose();
      };
    })();

    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  const onHint = async () => {
    if (hint === 'shake') {
      await actionsRef.current.enableMotion?.();
      setHint(null);
    } else {
      actionsRef.current.standUp?.();
    }
  };

  return (
    <div className={styles.wrap}>
      <canvas ref={canvasRef} className={styles.canvas} role="img" aria-label={label} />
      {hint && (
        <button type="button" className={styles.hint} onClick={onHint}>
          {HINTS[hint]}
        </button>
      )}
    </div>
  );
}
