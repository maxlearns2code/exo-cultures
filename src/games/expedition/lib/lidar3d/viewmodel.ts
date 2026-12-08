import * as THREE from "three";

export type PaintMode = "idle" | "wide" | "focus" | "bloom";

export interface ExplorerViewmodelState {
  moveSpeed: number;
  yawVel: number;
  pitchVel: number;
  mode: PaintMode;
  aspect: number;
  bloomProgress: number; // 0..1 when blooming a flower
  flicker?: number;
  time: number;
  dt: number;
}

export interface ExplorerViewmodel {
  root: THREE.Group;
  helmetGroup: THREE.Group;
  handGroup: THREE.Group;
  toolGroup: THREE.Group;
  muzzleAnchor: THREE.Object3D;
  muzzleLight: THREE.PointLight;
  visorLight: THREE.PointLight;
  flashlight: THREE.SpotLight;
  dispose: () => void;
}

/**
 * Creates the first-person 3D explorer helmet interior, right EVA arm/gloved hand,
 * and handheld photonic light-painting tool attached to the player camera.
 */
export function createExplorerViewmodel(camera: THREE.PerspectiveCamera): ExplorerViewmodel {
  const disposables: Array<{ dispose: () => void }> = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const root = new THREE.Group();
  camera.add(root);

  // Subtle helmet-interior bounce light (tight distance so distant bunker walls remain pitch-black)
  const visorLight = new THREE.PointLight(0x4ade80, 0.72, 0.95, 1.5);
  visorLight.position.set(-0.08, 0.06, -0.14);
  root.add(visorLight);

  // Survival-horror flashlight cone attached to the explorer's tool aim
  const flashlight = new THREE.SpotLight(0xdff7ec, 3.6, 16, 0.44, 0.68, 1.5);
  flashlight.position.set(0.16, -0.14, -0.35);
  flashlight.target.position.set(0, -0.05, -6);
  root.add(flashlight);
  root.add(flashlight.target);

  // ============================================================================
  // 1. INSIDE THE EXPLORER HELMET (Translucent visor dome; pixel frame rendered in HUD layer)
  // ============================================================================
  const helmetGroup = new THREE.Group();
  root.add(helmetGroup);

  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2e3b46,
      roughness: 0.42,
      metalness: 0.6,
    })
  );
  const hudLedGreenMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x4ade80 })
  );

  // Curved Translucent Amber-Tinted Visor Glass Dome (catches reflections from the light tool!)
  const visorGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0x221204,
      emissiveIntensity: 0.15,
      roughness: 0.14,
      metalness: 0.35,
      transparent: true,
      opacity: 0.055,
      side: THREE.BackSide,
      depthWrite: false,
    })
  );
  const visorGlass = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.29, 24, 18, -Math.PI * 0.85, Math.PI * 0.7, Math.PI * 0.25, Math.PI * 0.5)),
    visorGlassMat
  );
  visorGlass.position.set(0, 0, -0.02);
  visorGlass.renderOrder = 5;
  helmetGroup.add(visorGlass);

  // ============================================================================
  // 2. RIGHT ARM, GLOVED HAND & PHOTONIC LIGHT-PAINTING TOOL
  // ============================================================================
  const handGroup = new THREE.Group();
  handGroup.position.set(0.25, -0.21, -0.38);
  handGroup.visible = false; // Replaced by 2D sprite /assets/expedition/lidar3d/light-gun.jpg in HelmetVisorOverlay
  root.add(handGroup);

  // Materials matching human-explorer.png (khaki suit sleeve + dark charcoal glove)
  const suitMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9b947a,
      roughness: 0.75,
      metalness: 0.12,
    })
  );
  const suitSeamMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c5849,
      roughness: 0.8,
      metalness: 0.18,
    })
  );
  const gloveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x242e36,
      roughness: 0.65,
      metalness: 0.25,
    })
  );
  const knuckleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b4a56,
      roughness: 0.45,
      metalness: 0.5,
    })
  );

  // Forearm extending back-right off screen
  const armPivot = new THREE.Group();
  armPivot.position.set(0.03, -0.05, 0.13);
  armPivot.rotation.set(0.22, -0.32, 0.12);
  handGroup.add(armPivot);

  const forearm = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.042, 0.052, 0.34, 12)),
    suitMat
  );
  forearm.rotation.x = Math.PI / 2;
  forearm.position.set(0, 0, 0.08);
  armPivot.add(forearm);

  // Suit forearm strap & pressure cuff
  const armStrap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.046, 0.047, 0.03, 12)),
    suitSeamMat
  );
  armStrap.rotation.x = Math.PI / 2;
  armStrap.position.set(0, 0, 0.05);
  armPivot.add(armStrap);

  const wristCuff = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.044, 0.046, 0.035, 12)),
    trimMat
  );
  wristCuff.rotation.x = Math.PI / 2;
  wristCuff.position.set(0, 0, -0.08);
  armPivot.add(wristCuff);

  // Tiny green telemetry LED on wrist cuff
  const wristLed = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.012, 0.006, 0.012)),
    hudLedGreenMat
  );
  wristLed.position.set(-0.036, 0.025, -0.08);
  armPivot.add(wristLed);

  // Gloved Hand gripping the tool
  const gloveGroup = new THREE.Group();
  gloveGroup.position.set(0, -0.005, -0.01);
  handGroup.add(gloveGroup);

  const palm = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.062, 0.055, 0.078)),
    gloveMat
  );
  palm.position.set(0.005, -0.015, 0.015);
  gloveGroup.add(palm);

  const knuckleArmor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.066, 0.018, 0.045)),
    knuckleMat
  );
  knuckleArmor.position.set(0.005, 0.012, 0.005);
  gloveGroup.add(knuckleArmor);

  // Thumb resting along left side of tool chassis
  const thumb = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.02, 0.022, 0.056)),
    gloveMat
  );
  thumb.position.set(-0.028, 0.012, -0.015);
  thumb.rotation.set(-0.18, 0.25, 0.2);
  gloveGroup.add(thumb);

  // Trigger Index Finger (rotates when painting)
  const triggerFinger = new THREE.Group();
  triggerFinger.position.set(-0.018, -0.002, -0.028);
  const indexProximal = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.016, 0.016, 0.042)),
    gloveMat
  );
  indexProximal.position.set(0, -0.005, -0.018);
  triggerFinger.add(indexProximal);
  gloveGroup.add(triggerFinger);

  // Wrapped middle/ring/pinky fingers around tool grip
  for (let f = 0; f < 3; f++) {
    const finger = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.016, 0.016, 0.048)),
      gloveMat
    );
    finger.position.set(-0.014, -0.025 - f * 0.014, -0.004 + f * 0.007);
    finger.rotation.y = 0.55;
    gloveGroup.add(finger);
  }

  // ============================================================================
  // 3. THE LIGHT-PAINTING TOOL ("Monochrome Split-Rail LiDAR Scanner")
  // ============================================================================
  const toolGroup = new THREE.Group();
  toolGroup.position.set(-0.005, 0.028, -0.055);
  handGroup.add(toolGroup);

  const bodyDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f1215,
      roughness: 0.34,
      metalness: 0.82,
    })
  );
  const bodyAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.3,
      metalness: 0.85,
    })
  );
  const toolCowlMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd4d8d6,
      roughness: 0.28,
      metalness: 0.65,
    })
  );
  const emitterGlowMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xe9ecea })
  );
  const canisterCoreMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xf8fafc })
  );
  const canisterGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.08,
      metalness: 0.15,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    })
  );

  // Ergonomic Angled Grip inside gloved hand
  const grip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.03, 0.088, 0.04)),
    bodyDarkMat
  );
  grip.position.set(0, -0.052, 0.042);
  grip.rotation.x = 0.28;
  toolGroup.add(grip);

  // Trigger Guard
  const guard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.014, 0.022, 0.042)),
    bodyAccentMat
  );
  guard.position.set(0, -0.028, 0.004);
  toolGroup.add(guard);

  // Sleek Tapered Main Receiver
  const chassis = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.042, 0.044, 0.175)),
    bodyDarkMat
  );
  chassis.position.set(0, 0, -0.01);
  toolGroup.add(chassis);

  // Brushed Silver Side Trim Strips
  for (const side of [-1, 1]) {
    const trim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.005, 0.012, 0.145)),
      toolCowlMat
    );
    trim.position.set(side * 0.022, 0.006, -0.015);
    toolGroup.add(trim);
  }

  // Dorsal Photonic Cell Chamber (twin cooling fins + glowing white core)
  const canisterCore = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.11, 12)),
    canisterCoreMat
  );
  canisterCore.rotation.x = Math.PI / 2;
  canisterCore.position.set(0, 0.03, -0.015);
  toolGroup.add(canisterCore);

  const canisterGlass = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 14)),
    canisterGlassMat
  );
  canisterGlass.rotation.x = Math.PI / 2;
  canisterGlass.position.set(0, 0.03, -0.015);
  toolGroup.add(canisterGlass);

  // Rear Angled Telemetry Readout facing explorer
  const rearPlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.036, 0.032, 0.01)),
    bodyAccentMat
  );
  rearPlate.position.set(0, 0.008, 0.08);
  rearPlate.rotation.x = -0.25;
  toolGroup.add(rearPlate);

  const rearGaugeLed = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.026, 0.008, 0.004)),
    emitterGlowMat
  );
  rearGaugeLed.position.set(0, 0.012, 0.085);
  rearGaugeLed.rotation.x = -0.25;
  toolGroup.add(rearGaugeLed);

  // Split-Rail Twin Barrel & Glowing Central Emitter Rod
  for (const yOff of [-0.011, 0.021]) {
    const rail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.022, 0.008, 0.12)),
      bodyDarkMat
    );
    rail.position.set(0, yOff, -0.145);
    toolGroup.add(rail);
  }

  const barrel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.011, 0.014, 0.115, 10)),
    bodyAccentMat
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.005, -0.145);
  toolGroup.add(barrel);

  const emitterRings: THREE.Mesh[] = [];
  for (let r = 0; r < 3; r++) {
    const ring = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.023 - r * 0.0025, 0.003, 6, 6)),
      r === 1 ? toolCowlMat : bodyAccentMat
    );
    ring.position.set(0, 0.005, -0.12 - r * 0.034);
    toolGroup.add(ring);
    emitterRings.push(ring);
  }

  // Glowing Photonic Emitter Lens at Nozzle Tip
  const emitterLens = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.013, 12, 12)),
    emitterGlowMat
  );
  emitterLens.position.set(0, 0.005, -0.205);
  toolGroup.add(emitterLens);

  // Soft Volumetric Light-Spray Cone projecting out of the nozzle when painting
  const coneGeo = trackGeo(new THREE.ConeGeometry(0.19, 1.35, 16, 1, true));
  coneGeo.translate(0, -0.675, 0);
  coneGeo.rotateX(Math.PI / 2);
  const sprayConeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe9ecea,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const sprayCone = new THREE.Mesh(coneGeo, sprayConeMat);
  sprayCone.position.set(0, 0.005, -0.205);
  toolGroup.add(sprayCone);

  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.position.set(0.18, -0.11, -0.45);
  root.add(muzzleAnchor);

  const muzzleLight = new THREE.PointLight(0xe9ecea, 0.35, 5.5, 1.6);
  muzzleLight.position.set(0.18, -0.1, -0.46);
  root.add(muzzleLight);

  // Smooth animation state
  let smoothYaw = 0;
  let smoothPitch = 0;
  let walkPhase = 0;
  let ringSpin = 0;
  let activeGlow = 0;

  // Attach updater onto closure via returned object
  const vm: ExplorerViewmodel & { _update?: (s: ExplorerViewmodelState) => void } = {
    root,
    helmetGroup,
    handGroup,
    toolGroup,
    muzzleAnchor,
    muzzleLight,
    visorLight,
    flashlight,
    dispose: () => {
      camera.remove(root);
      disposables.forEach((d) => d.dispose());
    },
    _update: (s: ExplorerViewmodelState) => {
      const lerpFactor = Math.min(1, s.dt * 12);
      smoothYaw += (THREE.MathUtils.clamp(s.yawVel, -0.15, 0.15) - smoothYaw) * lerpFactor;
      smoothPitch += (THREE.MathUtils.clamp(s.pitchVel, -0.15, 0.15) - smoothPitch) * lerpFactor;

      // Walk cadence & idle breathing
      if (s.moveSpeed > 0.05) {
        walkPhase += s.dt * (4.2 + s.moveSpeed * 1.4);
      } else {
        walkPhase += s.dt * 1.5;
      }
      const walkAmp = Math.min(1, s.moveSpeed / 3.2);
      const bobX = Math.cos(walkPhase * 0.5) * 0.008 * walkAmp;
      const bobY = Math.abs(Math.sin(walkPhase)) * 0.011 * walkAmp;
      const breathY = Math.sin(s.time * 1.9) * 0.0022;

      // Helmet subtle inertia & step lag (puts the player firmly inside the physical helmet)
      helmetGroup.position.set(-smoothYaw * 0.07 + bobX * 0.3, -smoothPitch * 0.06 - bobY * 0.35 + breathY * 0.4, 0);
      helmetGroup.rotation.set(smoothPitch * 0.12, -smoothYaw * 0.14, smoothYaw * 0.08);

      // Responsive horizontal framing so hand+tool sit comfortably inside the rounded 4:3 visor
      const aspectOffset = THREE.MathUtils.clamp((s.aspect - 1.33) * 0.06, -0.04, 0.06);
      const baseX = 0.192 + aspectOffset;
      const baseY = -0.182;
      const baseZ = -0.36;

      // Mode-specific pose & color response
      const isPainting = s.mode === "wide" || s.mode === "focus" || s.mode === "bloom";
      const targetGlow = s.mode === "focus" ? 1.0 : s.mode === "wide" ? 0.72 : s.mode === "bloom" ? 0.9 : 0.0;
      activeGlow += (targetGlow - activeGlow) * Math.min(1, s.dt * 16);

      const jitterX = isPainting ? (Math.random() - 0.5) * (s.mode === "focus" ? 0.0035 : 0.0018) : 0;
      const jitterY = isPainting ? (Math.random() - 0.5) * (s.mode === "focus" ? 0.0035 : 0.0018) : 0;

      // Bracing inward slightly on focused beam or bloom resonance
      const braceX = s.mode === "focus" ? -0.03 : s.mode === "bloom" ? -0.025 : 0;
      const braceZ = s.mode === "focus" ? -0.025 : s.mode === "bloom" ? -0.04 * (0.4 + 0.6 * s.bloomProgress) : 0;
      const recoilZ = isPainting ? 0.007 * activeGlow : 0;

      handGroup.position.set(
        baseX + braceX + bobX + jitterX - smoothYaw * 0.14,
        baseY - bobY + breathY + jitterY + smoothPitch * 0.11,
        baseZ + braceZ + recoilZ
      );
      handGroup.rotation.set(
        smoothPitch * 0.25 + (s.mode === "bloom" ? 0.08 : 0),
        -0.08 - smoothYaw * 0.35 + (s.mode === "focus" ? 0.05 : 0),
        -0.05 + smoothYaw * 0.25
      );

      // Trigger finger pulls back when painting
      triggerFinger.rotation.x = isPainting ? 0.38 : 0.0;

      // Spin focusing coils & animate spray cone / lights
      const spinSpeed = s.mode === "focus" ? 14 : s.mode === "wide" ? 8 : s.mode === "bloom" ? 10 : 1.1;
      ringSpin += s.dt * spinSpeed;
      emitterRings.forEach((ring, idx) => {
        ring.rotation.z = ringSpin * (idx % 2 === 0 ? 1 : -1.3) + idx * 0.8;
        const pulse = 1 + activeGlow * 0.14 * Math.sin(s.time * 18 + idx);
        ring.scale.setScalar(pulse);
      });

      // Color shifts by tool mode
      if (s.mode === "focus") {
        emitterGlowMat.color.setHex(0xfde047);
        canisterCoreMat.color.setHex(0xf59e0b);
        sprayConeMat.color.setHex(0xfbbf24);
        muzzleLight.color.setHex(0xfbbf24);
        visorLight.color.setHex(0xf59e0b);
        flashlight.color.setHex(0xfef08a);
        flashlight.angle = 0.24;
        sprayCone.scale.set(0.32, 0.32, 1.45);
      } else if (s.mode === "bloom") {
        emitterGlowMat.color.setHex(0xf472b6);
        canisterCoreMat.color.setHex(0xff5fa8);
        sprayConeMat.color.setHex(0xf472b6);
        muzzleLight.color.setHex(0xff5fa8);
        visorLight.color.setHex(0xf472b6);
        flashlight.color.setHex(0xfbcfe8);
        flashlight.angle = 0.5;
        sprayCone.scale.set(0.8, 0.8, 0.75);
      } else {
        emitterGlowMat.color.setHex(0xe9ecea);
        canisterCoreMat.color.setHex(0xf8fafc);
        sprayConeMat.color.setHex(0xe9ecea);
        muzzleLight.color.setHex(0xe9ecea);
        visorLight.color.setHex(0xe9ecea);
        flashlight.color.setHex(0xf8fafc);
        flashlight.angle = 0.44;
        sprayCone.scale.set(1.15, 1.15, 0.95);
      }

      sprayConeMat.opacity = activeGlow * (s.mode === "focus" ? 0.22 : 0.13);
      muzzleLight.intensity = 0.35 + activeGlow * (s.mode === "focus" ? 2.4 : 1.5);
      muzzleLight.distance = 3.5 + activeGlow * 4.5;
      visorLight.intensity = 0.62 + activeGlow * 0.45;
      flashlight.intensity = (3.6 + activeGlow * (s.mode === "focus" ? 4.2 : 2.2)) * (s.flicker ?? 1);
      flashlight.target.position.set(
        bobX * 1.4 - smoothYaw * 0.8,
        -0.05 - bobY * 1.2 + smoothPitch * 0.8,
        -6
      );
      visorGlassMat.emissiveIntensity = 0.12 + activeGlow * 0.22;
      emitterLens.scale.setScalar(1 + activeGlow * 0.45 + 0.1 * Math.sin(s.time * 12));
    },
  };

  return vm;
}

export function updateExplorerViewmodel(vm: ExplorerViewmodel, state: ExplorerViewmodelState) {
  const updater = (vm as ExplorerViewmodel & { _update?: (s: ExplorerViewmodelState) => void })._update;
  if (updater) updater(state);
}
