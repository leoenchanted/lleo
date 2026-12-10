import * as THREE from 'three';

function createAnodizedBumpMap() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y++) {
    const tone = 116 + Math.sin(y * 1.4) * 10 + (Math.random() - 0.5) * 22;
    ctx.fillStyle = `rgb(${tone},${tone},${tone})`;
    ctx.fillRect(0, y, 512, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createFrontNameplateTexture(maxAniso, labelFont) {
  const s = 1024;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  const cx = s / 2;
  const cy = s / 2;

  ctx.fillStyle = '#0a0a0d';
  ctx.fillRect(0, 0, s, s);

  for (let r = 360; r < 512; r += 2) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = r % 4 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  [418, 494].forEach((r) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(204, 169, 114, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });

  function drawArcText(text, radius, startAngle, stepAngle, color, fontSize) {
    ctx.save();
    ctx.font = `500 ${fontSize}px ${labelFont}`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < text.length; i++) {
      const a = startAngle + i * stepAngle;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillText(text[i], 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  drawArcText('LLEO OPTICAL  1:1.4 / 35  ASPH.', 456, -Math.PI * 0.79, 0.062, '#E8E4DC', 22);
  drawArcText('SERIES 2026  ·  E46  ·  MC T*', 456, Math.PI * 0.20, 0.068, '#CCA972', 19);

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = maxAniso;
  return tex;
}

function createBarrelScaleTexture(maxAniso, labelFont) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0e0e12';
  ctx.fillRect(0, 0, 1024, 160);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, 4, 1024, 2);
  ctx.fillRect(0, 154, 1024, 2);

  const marks = ['0.7', '0.8', '1.0', '1.2', '1.5', '2.0', '3.0', '5.0', '10', '∞'];
  const feet = ['2.3', '2.6', '3.3', '4', '5', '7', '10', '16', '33', '∞'];
  ctx.textAlign = 'center';

  marks.forEach((m, i) => {
    const x = 70 + i * 96;
    ctx.fillStyle = '#CCA972';
    ctx.font = `700 20px ${labelFont}`;
    ctx.fillText(feet[i], x, 46);
    ctx.fillStyle = '#F2EFE9';
    ctx.font = `700 24px ${labelFont}`;
    ctx.fillText(m, x, 92);
    ctx.fillStyle = 'rgba(242,239,233,0.75)';
    ctx.fillRect(x - 1, 114, 2, 24);
  });

  for (let x = 20; x < 1004; x += 24) {
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(x, 126, 1.5, 12);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createOpticalGlassMaterial(tintHex, intensity) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    uniforms: {
      uLightDir: { value: new THREE.Vector3(0.35, 0.78, 0.55).normalize() },
      uRimDir: { value: new THREE.Vector3(-0.72, -0.35, 0.58).normalize() },
      uTint: { value: new THREE.Color(tintHex) },
      uIntensity: { value: intensity },
    },
    vertexShader: `
      varying vec3 vNormalW;
      varying vec3 vViewDirW;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDirW = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      precision highp float;
      varying vec3 vNormalW;
      varying vec3 vViewDirW;
      uniform vec3 uLightDir;
      uniform vec3 uRimDir;
      uniform vec3 uTint;
      uniform float uIntensity;

      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(vViewDirW);
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 3.0);
        vec3 R = reflect(-V, N);

        float boxA = smoothstep(0.66, 0.89, dot(R, normalize(uLightDir)));
        float boxACore = smoothstep(0.84, 0.96, dot(R, normalize(uLightDir)));
        float boxB = smoothstep(0.70, 0.93, dot(R, normalize(uRimDir)));

        vec3 coatGreen = vec3(0.08, 0.72, 0.50);
        vec3 coatBlue = vec3(0.22, 0.45, 0.98);
        vec3 coatViolet = vec3(0.62, 0.24, 0.82);
        vec3 irid = mix(coatGreen, coatBlue, smoothstep(0.15, 0.65, ndv));
        irid = mix(irid, coatViolet, smoothstep(0.55, 0.95, 1.0 - ndv));
        irid = mix(irid, uTint, 0.35);

        vec3 specWhite = vec3(0.98, 0.97, 0.95) * (boxACore * 0.95 + boxA * 0.32);
        vec3 coatReflect = irid * (boxA * 0.55 + boxB * 0.65 + fresnel * 0.85);
        vec3 color = (specWhite + coatReflect) * uIntensity;
        float alpha = clamp(0.05 + fresnel * 0.58 + boxA * 0.42 + boxACore * 0.45 + boxB * 0.32, 0.0, 0.94);
        gl_FragColor = vec4(color, alpha);
      }
    `,
  });
}

function computeLensLayout(width, height, camera) {
  const vH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const vW = vH * width / height;
  const lensRadius = 2.15;
  if (width < 768) {
    return {
      x: 0, y: vH * 0.16,
      scale: Math.min(vW * 0.34, vH * 0.175) / lensRadius,
      rotationY: -0.22, rotationX: 0.24, mobile: true,
    };
  }
  if (width < 1024) {
    return {
      x: vW * 0.21, y: 0.05,
      scale: Math.min(vW * 0.22, vH * 0.28) / lensRadius,
      rotationY: -0.42, rotationX: 0.20, mobile: false,
    };
  }
  const scaleCap = width < 1480 ? 0.31 : 0.35;
  return {
    x: vW * 0.205, y: 0.02,
    scale: Math.min(vW * 0.185, vH * scaleCap, 2.02) / lensRadius,
    rotationY: -0.46, rotationX: 0.18, mobile: false,
  };
}

export function initLens(canvas, stageCtrl, { signal, reducedMotion, labelFont, onFirstFrame }) {
  try {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;

    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
    camera.position.set(0, 0, 9.6);

    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x020203);

    [
      { size: [14, 2.2], pos: [0, 7.5, 4.5], color: 0xffffff },
      { size: [2.4, 12], pos: [8.5, 1.5, 3.5], color: 0xffe4c4 },
      { size: [2.2, 11], pos: [-8.5, -1.5, 3.0], color: 0x8cb8ff },
      { size: [10, 1.4], pos: [0, -7.5, 2.5], color: 0x505568 },
    ].forEach((p) => {
      const panel = new THREE.Mesh(
        new THREE.PlaneGeometry(p.size[0], p.size[1]),
        new THREE.MeshBasicMaterial({ color: p.color, side: THREE.DoubleSide })
      );
      panel.position.set(...p.pos);
      panel.lookAt(0, 0, 0);
      envScene.add(panel);
    });
    const environment = pmrem.fromScene(envScene, 0.025);
    scene.environment = environment.texture;
    envScene.traverse((object) => {
      object.geometry?.dispose();
      object.material?.dispose();
    });
    pmrem.dispose();

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.4);
    keyLight.position.set(5, 6, 8);
    scene.add(keyLight);

    const rimCool = new THREE.PointLight(0x6da4ff, 2.2, 24);
    rimCool.position.set(-6, -2, 5);
    scene.add(rimCool);

    const rimWarm = new THREE.PointLight(0xd9a86c, 2.0, 24);
    rimWarm.position.set(6, -3, 3);
    scene.add(rimWarm);

    const lensRoot = new THREE.Group();
    scene.add(lensRoot);

    const bumpMap = createAnodizedBumpMap();
    const matAnodized = new THREE.MeshStandardMaterial({
      color: 0x16171c, metalness: 0.88, roughness: 0.32, bumpMap, bumpScale: 0.008, envMapIntensity: 1.45
    });
    const matChrome = new THREE.MeshStandardMaterial({ color: 0xe2e6ee, metalness: 0.96, roughness: 0.14, envMapIntensity: 1.6 });
    const matBrass = new THREE.MeshStandardMaterial({ color: 0xcca972, metalness: 0.94, roughness: 0.2, envMapIntensity: 1.5 });
    const matBlade = new THREE.MeshStandardMaterial({ color: 0x17181e, metalness: 0.72, roughness: 0.45, side: THREE.DoubleSide });
    const matRedDot = new THREE.MeshStandardMaterial({ color: 0xd92626, metalness: 0.2, roughness: 0.15 });

    const lathePts = [
      [1.46, -1.85], [1.62, -1.85], [1.64, -1.78], [1.64, -1.58], [1.60, -1.55],
      [1.70, -1.52], [1.86, -1.28], [1.94, -1.04],
      [2.00, -1.01], [2.01, -0.72], [1.95, -0.68],
      [2.07, -0.63], [2.08, -0.04], [2.04, 0.02],
      [2.09, 0.06], [2.12, 0.10], [2.12, 0.56], [2.07, 0.62],
      [1.96, 0.62], [1.91, 0.56],
      [1.91, 0.40], [1.74, 0.36], [1.72, 0.20],
      [1.52, 0.16], [1.48, -0.08], [1.26, -0.22],
      [1.24, -0.92], [0.02, -1.02]
    ].map(([r, y]) => new THREE.Vector2(r, y));

    const barrelGeo = new THREE.LatheGeometry(lathePts, 80);
    barrelGeo.rotateX(Math.PI / 2);
    lensRoot.add(new THREE.Mesh(barrelGeo, matAnodized));

    const mountRing = new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.045, 18, 80), matChrome);
    mountRing.position.z = -1.72;
    lensRoot.add(mountRing);

    const brassLine = new THREE.Mesh(new THREE.TorusGeometry(2.125, 0.016, 14, 96), matBrass);
    brassLine.position.z = 0.08;
    lensRoot.add(brassLine);

    const silverTrim = new THREE.Mesh(new THREE.TorusGeometry(2.01, 0.015, 14, 96), matChrome);
    silverTrim.position.z = -0.71;
    lensRoot.add(silverTrim);

    const redDot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 16), matRedDot);
    redDot.position.set(0, 1.97, -0.86);
    lensRoot.add(redDot);

    const faceplate = new THREE.Mesh(
      new THREE.RingGeometry(1.50, 1.91, 80),
      new THREE.MeshStandardMaterial({ map: createFrontNameplateTexture(maxAniso, labelFont), metalness: 0.45, roughness: 0.42 })
    );
    faceplate.position.z = 0.405;
    lensRoot.add(faceplate);

    const scaleBandGeo = new THREE.CylinderGeometry(2.128, 2.128, 0.34, 80, 1, true);
    scaleBandGeo.rotateX(Math.PI / 2);
    const scaleBand = new THREE.Mesh(
      scaleBandGeo,
      new THREE.MeshStandardMaterial({ map: createBarrelScaleTexture(maxAniso, labelFont), metalness: 0.55, roughness: 0.36 })
    );
    scaleBand.position.z = 0.32;
    lensRoot.add(scaleBand);

    const knurlCount = 96;
    const knurlMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.028, 0.042, 0.54), matAnodized, knurlCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < knurlCount; i++) {
      const a = (i / knurlCount) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 2.095, Math.sin(a) * 2.095, -0.34);
      dummy.rotation.set(0, 0, a);
      dummy.updateMatrix();
      knurlMesh.setMatrixAt(i, dummy.matrix);
    }
    lensRoot.add(knurlMesh);

    const irisGroup = new THREE.Group();
    irisGroup.position.z = -0.34;
    lensRoot.add(irisGroup);

    const bladePivots = [];
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, 0);
    bladeShape.lineTo(1.22, 0.16);
    bladeShape.lineTo(1.06, 0.66);
    bladeShape.lineTo(0.14, 0.50);
    bladeShape.closePath();
    const bladeGeo = new THREE.ShapeGeometry(bladeShape);

    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const pivot = new THREE.Group();
      pivot.position.set(Math.cos(a) * 1.24, Math.sin(a) * 1.24, i * 0.004);
      pivot.rotation.z = a + Math.PI * 0.62;
      pivot.add(new THREE.Mesh(bladeGeo, matBlade));
      irisGroup.add(pivot);
      bladePivots.push({ pivot, baseRot: a + Math.PI * 0.62 });
    }

    const frontGlassMat = createOpticalGlassMaterial(0x22c55e, 1.15);
    const frontGlass = new THREE.Mesh(new THREE.SphereGeometry(2.45, 56, 32, 0, Math.PI * 2, 0, 0.67), frontGlassMat);
    frontGlass.rotation.x = Math.PI / 2;
    frontGlass.position.z = -1.62;
    lensRoot.add(frontGlass);

    const midGlassMat = createOpticalGlassMaterial(0x6366f1, 0.85);
    const midGlass = new THREE.Mesh(new THREE.SphereGeometry(1.95, 44, 24, 0, Math.PI * 2, 0, 0.65), midGlassMat);
    midGlass.rotation.x = Math.PI / 2;
    midGlass.position.z = -1.52;
    lensRoot.add(midGlass);

    const deepGlassMat = createOpticalGlassMaterial(0xa855f7, 0.72);
    const deepGlass = new THREE.Mesh(new THREE.SphereGeometry(1.55, 36, 20, 0, Math.PI * 2, 0, 0.64), deepGlassMat);
    deepGlass.rotation.x = Math.PI / 2;
    deepGlass.position.z = -1.88;
    lensRoot.add(deepGlass);

    let layout;
    function updateSize() {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      const pixelRatio = Math.min(window.devicePixelRatio, width < 640 ? 1.25 : 1.5);
      if (renderer.getPixelRatio() !== pixelRatio) renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
      layout = computeLensLayout(width, height, camera);
      if (reducedMotion || stageCtrl.scrollProgress === 0) {
        lensRoot.position.set(layout.x, layout.y, 0);
        lensRoot.scale.setScalar(layout.scale);
        lensRoot.rotation.set(layout.rotationX, layout.rotationY, 0);
      }
    }
    updateSize();

    const clock = new THREE.Clock();
    let frame = 0;
    let rendered = false;
    function tick() {
      frame = 0;
      if (!layout || !stageCtrl.isVisible || document.hidden || signal.aborted) return;
      if (!reducedMotion) frame = requestAnimationFrame(tick);

      const t = reducedMotion ? 0 : clock.getElapsedTime();
      const p = stageCtrl.scrollProgress;

      const { x, y, scale, rotationX, rotationY, mobile } = layout;
      const { mouseX, mouseY } = stageCtrl;
      const centerProgress = Math.min(1, p * 1.4);
      const targetZ = 4.4 * Math.min(1, p * 1.15);
      const bob = Math.sin(t * 0.85) * (mobile ? 0.025 : 0.045);
      const ease = 0.07;

      lensRoot.position.x += (x * (1 - centerProgress) - lensRoot.position.x) * ease;
      lensRoot.position.y += (y * (1 - centerProgress) + bob - lensRoot.position.y) * ease;
      lensRoot.position.z += (targetZ - lensRoot.position.z) * ease;
      if (mobile) {
        // Compensate for perspective as the lens approaches so the whole rim stays in frame.
        lensRoot.scale.setScalar(scale * (1 - lensRoot.position.z / camera.position.z));
      } else {
        const targetScale = scale * THREE.MathUtils.lerp(1, 1.55, p);
        lensRoot.scale.setScalar(lensRoot.scale.x + (targetScale - lensRoot.scale.x) * ease);
      }

      const idleY = mobile ? Math.sin(t * 0.65) * 0.22 : mouseX * 0.26;
      const idleX = mobile ? Math.cos(t * 0.50) * 0.12 : mouseY * 0.20;
      const orientProgress = Math.min(1, p * 1.35);
      lensRoot.rotation.y += (rotationY * (1 - orientProgress) + idleY - lensRoot.rotation.y) * ease;
      lensRoot.rotation.x += (rotationX * (1 - orientProgress) + idleX - lensRoot.rotation.x) * ease;
      lensRoot.rotation.z = Math.sin(t * 0.25) * 0.08;

      const lightShiftX = mobile ? Math.sin(t * 0.70) * 0.40 : mouseX * 0.45;
      const lightShiftY = mobile ? Math.cos(t * 0.50) * 0.25 : mouseY * 0.35;
      frontGlassMat.uniforms.uLightDir.value.set(0.35 + lightShiftX, 0.78 - lightShiftY, 0.55).normalize();
      midGlassMat.uniforms.uLightDir.value.set(0.25 + lightShiftX * 1.22, 0.72 - lightShiftY * 1.29, 0.58).normalize();

      const hoverOpen = mobile
        ? (Math.sin(t * 0.8) * 0.5 + 0.5) * 0.45
        : Math.min(1, Math.hypot(mouseX, mouseY) * 0.7);
      const targetOpen = Math.min(1, hoverOpen * 0.55 + p * 0.9);
      stageCtrl.apertureOpen += (targetOpen - stageCtrl.apertureOpen) * 0.09;

      for (let i = 0; i < bladePivots.length; i++) {
        bladePivots[i].pivot.rotation.z = bladePivots[i].baseRot - stageCtrl.apertureOpen * 0.58;
      }

      canvas.style.opacity = String(THREE.MathUtils.clamp(1 - (p - 0.6) * 2.5, 0, 1));
      renderer.render(scene, camera);
      if (!rendered) {
        rendered = true;
        onFirstFrame();
      }
    }
    stageCtrl.wake = () => {
      if (!frame && stageCtrl.isVisible && !document.hidden) frame = requestAnimationFrame(tick);
    };
    const viewport = new ResizeObserver(() => {
      updateSize();
      stageCtrl.wake();
    });
    viewport.observe(canvas);
    document.addEventListener('visibilitychange', () => stageCtrl.wake(), { signal });
    signal.addEventListener('abort', () => {
      viewport.disconnect();
      cancelAnimationFrame(frame);
      const geometries = new Set();
      const materials = new Set();
      const textures = new Set([bumpMap]);
      scene.traverse((object) => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) materials.add(object.material);
        if (object.material?.map) textures.add(object.material.map);
      });
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      textures.forEach((texture) => texture.dispose());
      environment.dispose();
      renderer.dispose();
    }, { once: true });
    stageCtrl.wake();
    return true;
  } catch {
    return false;
  }
}
