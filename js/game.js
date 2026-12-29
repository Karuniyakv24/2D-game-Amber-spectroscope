// Amber Spectroscope - Core game state, audio, cavern rendering, loop & UI handlers

      "use strict";

      const canvas = document.getElementById("gameCanvas");
      const ctx = canvas.getContext("2d");
      const pulseBtn = document.getElementById("pulseBtn");
      const menuOverlay = document.getElementById("menuOverlay");
      const hudLayer = document.getElementById("hudLayer");
      const startGameBtn = document.getElementById("startGameBtn");
      const howToPlayBtn = document.getElementById("howToPlayBtn");
      const levelSelectBtn = document.getElementById("levelSelectBtn");
      const soundToggleBtn = document.getElementById("soundToggleBtn");
      const soundIcon = document.getElementById("soundIcon");
      const soundLabel = document.getElementById("soundLabel");
      const hudMuteBtn = document.getElementById("hudMuteBtn");
      const backToMenuBtn = document.getElementById("backToMenuBtn");
      const hintBtn = document.getElementById("hintBtn");
      const shardCounter = document.getElementById("shardCounter");
      const progressFill = document.getElementById("progressFill");
      const scoreDisplay = document.getElementById("scoreDisplay");
      const livesDisplay = document.getElementById("livesDisplay");
      const activationCounter = document.getElementById("activationCounter");
      const timerBadge = document.getElementById("timerBadge");
      const timerDisplay = document.getElementById("timerDisplay");
      const levelGuide = document.getElementById("levelGuide");
      const bandDots = [
        document.getElementById("bandDotR"),
        document.getElementById("bandDotY"),
        document.getElementById("bandDotG"),
        document.getElementById("bandDotB"),
      ];
      let currentLevel = 1;
      let spectroscopeActivations = 0;
      let beltReversalFlash = 0;
      let levelTimeLeft = 45;
      let elapsedTime = 0;
      let score = 0;
      let lives = 3;
      const STORAGE_KEY = "amberSpectroscopeUnlockedLevel";
      let maxUnlockedLevel = 1;
      try {
        const saved = parseInt(localStorage.getItem(STORAGE_KEY), 10);
        if (saved >= 1 && saved <= 5) maxUnlockedLevel = saved;
      } catch (_) {}


      function updateHudExtras() {
        if (scoreDisplay) scoreDisplay.textContent = `SCORE: ${score}`;
        if (livesDisplay) livesDisplay.innerHTML = "&#9829;".repeat(Math.max(0, lives)) + "&#9825;".repeat(Math.max(0, 3 - lives));
        const activeOpacity = state.spectroscopeActive ? "1" : "0.25";
        bandDots.forEach((dot) => {
          if (dot) dot.style.opacity = activeOpacity;
        });
      }


      const victoryModal = document.getElementById("victoryModal");
      const victoryLevelText = document.getElementById("victoryLevelText");
      const victoryMessage = document.getElementById("victoryMessage");
      const victoryRewards = document.getElementById("victoryRewards");
      const victoryScore = document.getElementById("victoryScore");
      const nextLevelBtn = document.getElementById("nextLevelBtn");
      const victoryRetryBtn = document.getElementById("victoryRetryBtn");
      const victoryMenuBtn = document.getElementById("victoryMenuBtn");

      let soundEnabled = true;
      let audioCtx = null;
      let musicGain = null;
      let musicStarted = false;

      function ensureAudio() {
        if (!audioCtx) {
          const AudioContextClass = window.AudioContext || window.webkitAudioContext;
          if (!AudioContextClass) return null;
          audioCtx = new AudioContextClass();
        }
        if (audioCtx.state === "suspended") audioCtx.resume();
        return audioCtx;
      }

      // Soft procedural ambient cave music drone (Web Audio API)
      function startCaveMusic() {
        if (musicStarted || !soundEnabled) return;
        try {
          const ac = ensureAudio();
          if (!ac) return;
          musicGain = ac.createGain();
          musicGain.gain.setValueAtTime(soundEnabled ? 0.035 : 0, ac.currentTime);
          musicGain.connect(ac.destination);

          // Warm subterranean chord drone (A2, E3, A3)
          [110, 164.8, 220].forEach((freq, i) => {
            const osc = ac.createOscillator();
            osc.type = i === 0 ? "triangle" : "sine";
            osc.frequency.setValueAtTime(freq, ac.currentTime);
            const g = ac.createGain();
            g.gain.setValueAtTime(i === 0 ? 0.55 : 0.22, ac.currentTime);
            osc.connect(g);
            g.connect(musicGain);
            osc.start();
          });
          musicStarted = true;
        } catch (_) {}
      }

      function syncSoundUI() {
        soundToggleBtn.setAttribute("aria-pressed", String(soundEnabled));
        soundIcon.innerHTML = soundEnabled ? "&#128266;" : "&#128263;";
        soundLabel.textContent = soundEnabled ? "Sound: On" : "Sound: Off";
        if (hudMuteBtn) hudMuteBtn.innerHTML = soundEnabled ? "&#128266; Sound" : "&#128263; Muted";
        if (musicGain && audioCtx) {
          musicGain.gain.setTargetAtTime(soundEnabled ? 0.035 : 0, audioCtx.currentTime, 0.15);
        }
      }

      function playChime(freq = 528, duration = 0.22) {
        if (!soundEnabled) return;
        try {
          const ac = ensureAudio();
          if (!ac) return;
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, ac.currentTime);
          gain.gain.setValueAtTime(0.08, ac.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
          osc.connect(gain);
          gain.connect(ac.destination);
          osc.start();
          osc.stop(ac.currentTime + duration);
        } catch (_) {
          // Ignore audio errors when autoplay is blocked
        }
      }

      const WORLD_WIDTH = 1280;
      const WORLD_HEIGHT = 720;

      const state = {
        width: 0,
        height: 0,
        dpr: 1,
        scale: 1,
        offsetX: 0,
        offsetY: 0,
        time: 0,
        lastTimestamp: 0,
        pulseBoost: 0,
        pointer: {
          x: WORLD_WIDTH * 0.5,
          y: WORLD_HEIGHT * 0.52,
          targetX: WORLD_WIDTH * 0.5,
          targetY: WORLD_HEIGHT * 0.52,
          active: false,
        },
        inGame: false,
        spectroscopeActive: false,
        doorUnlocked: false,
        doorOpenProgress: 0,
      };

      // Keyboard input state
      const keys = {
        left: false,
        right: false,
        jump: false,
      };

      // Playable explorer character
      const PLAYER_GROUND_Y = WORLD_HEIGHT - 96;
      const PLAYER_MIN_X = 128;
      const PLAYER_MAX_X = WORLD_WIDTH - 128;

      const player = {
        x: 340,
        y: PLAYER_GROUND_Y,
        vx: 0,
        vy: 0,
        facing: 1, // 1 = right, -1 = left
        onGround: true,
        animState: "idle", // "idle" | "walk" | "jump"
        animTime: 0,
        speed: 310,
        accel: 1850,
        friction: 1650,
        jumpForce: -560,
        gravity: 1380,
      };

      function createRng(seed) {
        let s = seed >>> 0;
        return () => {
          s = (s * 1664525 + 1013904223) >>> 0;
          return s / 4294967296;
        };
      }

      // Scene geometry arrays
      let farCeiling = [];
      let farFloor = [];
      let midCeiling = [];
      let midFloor = [];
      let wallVeins = [];
      let crystalClusters = [];
      let amberStones = [];
      let ruinsPillars = [];
      let lightShafts = [];
      let dustMotes = [];
      let runes = [];
      let vines = [];
      let platforms = [];
      let interactives = [];
      let elementalLocks = [];
      let conveyors = [];
      let beltObjects = [];
      let resinDrops = [];
      let hardenedResin = [];
      let hiddenCrystals = [];
      let sparkParticles = [];
      let playerHitTimer = 0;

      function spawnBurst(x, y, rgb, count = 14) {
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 45 + Math.random() * 145;
          sparkParticles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 30,
            life: 0.45 + Math.random() * 0.4,
            age: 0,
            r: 2 + Math.random() * 3,
            rgb,
          });
        }
      }

      function generateRidge(count, minY, maxY, rand, isTop, curveAmp) {
        const pts = [];
        for (let i = 0; i <= count; i++) {
          const t = i / count;
          const x = t * WORLD_WIDTH;
          const edgeCurve = Math.pow(Math.abs(t - 0.5) * 2, 2.1) * (isTop ? curveAmp : -curveAmp);
          const jagged = (rand() - 0.5) * (maxY - minY);
          const base = (minY + maxY) * 0.5;
          pts.push({ x, y: base + jagged + edgeCurve });
        }
        return pts;
      }

      function buildScene() {
        const rand = createRng(88421);

        farCeiling = generateRidge(30, 58, 128, rand, true, 48);
        farFloor = generateRidge(30, WORLD_HEIGHT - 160, WORLD_HEIGHT - 95, rand, false, 44);

        midCeiling = generateRidge(42, 22, 108, rand, true, 72);
        midFloor = generateRidge(42, WORLD_HEIGHT - 108, WORLD_HEIGHT - 22, rand, false, 68);

        // Ancient carved stone pillars framing the chamber
        ruinsPillars = [
          { x: 255, y: 118, w: 68, h: WORLD_HEIGHT - 208, layer: "back" },
          { x: WORLD_WIDTH - 323, y: 118, w: 68, h: WORLD_HEIGHT - 208, layer: "back" },
          { x: 112, y: 74, w: 84, h: WORLD_HEIGHT - 122, layer: "front" },
          { x: WORLD_WIDTH - 196, y: 74, w: 84, h: WORLD_HEIGHT - 122, layer: "front" },
        ];

        // Glowing carved runes on pillars
        runes = [];
        for (const p of ruinsPillars) {
          const count = p.layer === "front" ? 5 : 4;
          for (let i = 0; i < count; i++) {
            runes.push({
              x: p.x + p.w * 0.5,
              y: p.y + 95 + i * 74,
              size: p.layer === "front" ? 13 : 10,
              phase: rand() * Math.PI * 2,
              type: (i + Math.floor(rand() * 3)) % 3,
              alpha: p.layer === "front" ? 0.85 : 0.48,
            });
          }
        }

        // Hanging underground roots / vines
        vines = [];
        for (let i = 0; i < 14; i++) {
          const x = 90 + rand() * (WORLD_WIDTH - 180);
          vines.push({
            x,
            y: 12 + rand() * 54,
            len: 75 + rand() * 115,
            sway: (rand() - 0.5) * 18,
            phase: rand() * Math.PI * 2,
          });
        }

        // Glowing amber veins in cavern walls
        wallVeins = [];
        for (let i = 0; i < 20; i++) {
          const isTop = i % 2 === 0;
          const startX = rand() * WORLD_WIDTH;
          const startY = isTop ? 10 + rand() * 68 : WORLD_HEIGHT - 88 + rand() * 68;
          const segments = [];
          let px = startX;
          let py = startY;
          const steps = 4 + Math.floor(rand() * 4);
          for (let j = 0; j < steps; j++) {
            px += (rand() - 0.5) * 64;
            py += (isTop ? 1 : -1) * (10 + rand() * 20);
            segments.push({ x: px, y: py });
          }
          wallVeins.push({
            startX,
            startY,
            segments,
            phase: rand() * Math.PI * 2,
            width: 1.1 + rand() * 1.9,
          });
        }

        // Multi-shard crystal formations
        crystalClusters = [
          { x: 185, y: WORLD_HEIGHT - 68, baseAngle: -0.08, scale: 1.08, shards: 4 },
          { x: 382, y: WORLD_HEIGHT - 88, baseAngle: 0.06, scale: 0.85, shards: 3 },
          { x: 896, y: WORLD_HEIGHT - 86, baseAngle: -0.05, scale: 0.9, shards: 3 },
          { x: 1092, y: WORLD_HEIGHT - 66, baseAngle: 0.1, scale: 1.12, shards: 4 },
          { x: 245, y: 78, baseAngle: Math.PI + 0.08, scale: 0.8, shards: 3 },
          { x: 1020, y: 76, baseAngle: Math.PI - 0.08, scale: 0.82, shards: 3 },
          { x: 46, y: 315, baseAngle: Math.PI * 0.5 - 0.05, scale: 0.95, shards: 3 },
          { x: WORLD_WIDTH - 46, y: 355, baseAngle: -Math.PI * 0.5 + 0.05, scale: 0.95, shards: 3 },
        ].map((cluster) => {
          const items = [];
          for (let i = 0; i < cluster.shards; i++) {
            const spread = (i - (cluster.shards - 1) * 0.5) * 0.28;
            const tall = (i === Math.floor(cluster.shards / 2) ? 74 : 42 + rand() * 26) * cluster.scale;
            items.push({
              offsetX: (i - (cluster.shards - 1) * 0.5) * 18 * cluster.scale,
              angle: cluster.baseAngle + spread + (rand() - 0.5) * 0.08,
              size: tall,
              width: tall * (0.28 + rand() * 0.08),
              hueShift: rand() * 14 - 7,
              phase: rand() * Math.PI * 2,
              speed: 0.9 + rand() * 0.9,
            });
          }
          return { x: cluster.x, y: cluster.y, items };
        });

        // Glowing golden amber stones embedded along the ground & ledges
        amberStones = [
          { x: 295, y: WORLD_HEIGHT - 64, rx: 18, ry: 11, rot: -0.15 },
          { x: 472, y: WORLD_HEIGHT - 74, rx: 14, ry: 9, rot: 0.1 },
          { x: 525, y: WORLD_HEIGHT - 62, rx: 11, ry: 7, rot: -0.2 },
          { x: 758, y: WORLD_HEIGHT - 64, rx: 13, ry: 8, rot: 0.18 },
          { x: 814, y: WORLD_HEIGHT - 72, rx: 17, ry: 10, rot: -0.12 },
          { x: 992, y: WORLD_HEIGHT - 64, rx: 15, ry: 9, rot: 0.14 },
        ].map((s) => ({ ...s, phase: rand() * Math.PI * 2 }));

        // Volumetric shafts of golden light
        lightShafts = [
          { x: 310, width: 165, tilt: 185, alpha: 0.06 },
          { x: 640, width: 250, tilt: 0, alpha: 0.095 },
          { x: 950, width: 175, tilt: -155, alpha: 0.055 },
        ];

        // Playable stone ground platforms for single-screen traversal
        platforms = [
          { x: 180, y: WORLD_HEIGHT - 196, w: 210, h: 24, baseX: 180, moveRange: 0, moveSpeed: 0 },
          { x: WORLD_WIDTH - 390, y: WORLD_HEIGHT - 196, w: 210, h: 24, baseX: WORLD_WIDTH - 390, moveRange: 0, moveSpeed: 0 },
          { x: WORLD_WIDTH * 0.5 - 125, y: WORLD_HEIGHT - 290, w: 250, h: 22, baseX: WORLD_WIDTH * 0.5 - 125, moveRange: 95, moveSpeed: 1.15 },
        ];

        // Five-node interactive spectroscope mechanism (Nodes III, IV, V unlock in Levels 3, 4, 5)
        interactives = [
          { id: "leftMirror", keyHint: "1", x: 285, y: WORLD_HEIGHT - 228, r: 26, active: false, mode: 0, label: "Node I" },
          { id: "rightMirror", keyHint: "2", x: WORLD_WIDTH - 285, y: WORLD_HEIGHT - 228, r: 26, active: false, mode: 0, label: "Node II" },
          { id: "upperMirror", keyHint: "3", x: WORLD_WIDTH * 0.5, y: WORLD_HEIGHT - 332, r: 24, active: false, mode: 0, label: "Node III", levelMin: 3 },
          { id: "farLeftMirror", keyHint: "4", x: WORLD_WIDTH * 0.5 - 155, y: WORLD_HEIGHT - 375, r: 22, active: false, mode: 0, label: "Node IV", levelMin: 4 },
          { id: "farRightMirror", keyHint: "5", x: WORLD_WIDTH * 0.5 + 155, y: WORLD_HEIGHT - 375, r: 22, active: false, mode: 0, label: "Node V", levelMin: 5 },
        ];

        // Elemental locks with absorption line patterns (click to match colored band)
        const bandCycle = ["RED", "YELLOW", "GREEN", "BLUE"];
        elementalLocks = [
          {
            id: "ember",
            x: WORLD_WIDTH - 118,
            y: 265,
            requiredBand: "RED",
            requiredRgb: "255, 78, 72",
            selectedIndex: 1, // starts on YELLOW (mismatch until changed)
            bandCycle,
            lines: [0.18, 0.42, 0.72],
            matched: false,
            warningTimer: 0,
            label: "Ember Lock",
          },
          {
            id: "vital",
            x: WORLD_WIDTH - 118,
            y: 380,
            requiredBand: "GREEN",
            requiredRgb: "78, 232, 128",
            selectedIndex: 3, // starts on BLUE
            bandCycle,
            lines: [0.25, 0.55, 0.8],
            matched: false,
            warningTimer: 0,
            label: "Vital Lock",
          },
          {
            id: "aether",
            x: WORLD_WIDTH - 118,
            y: 495,
            requiredBand: "BLUE",
            requiredRgb: "82, 178, 255",
            selectedIndex: 0, // starts on RED
            bandCycle,
            lines: [0.15, 0.36, 0.62, 0.86],
            matched: false,
            warningTimer: 0,
            label: "Aether Lock",
          },
        ];

        // Moving amber-powered conveyor belts transporting objects toward the spectroscope
        conveyors = [
          { x: 155, y: PLAYER_GROUND_Y - 10, w: 265, h: 14, dir: 1, speed: 68 },
          { x: WORLD_WIDTH - 420, y: PLAYER_GROUND_Y - 10, w: 265, h: 14, dir: -1, speed: 68 },
        ];

        beltObjects = [
          { beltIndex: 0, x: 205, r: 10, phase: 0 },
          { beltIndex: 0, x: 335, r: 10, phase: 1.8 },
          { beltIndex: 1, x: WORLD_WIDTH - 205, r: 10, phase: 0.9 },
          { beltIndex: 1, x: WORLD_WIDTH - 335, r: 10, phase: 2.7 },
        ];

        // Falling amber-resin hazard drops from selected cave ceiling locations
        resinDrops = [
          { x: 245, y: 82, startY: 82, vy: 0, speed: 255, delay: 0.6, timer: 0.6, active: false, r: 9 },
          { x: 515, y: 74, startY: 74, vy: 0, speed: 290, delay: 1.8, timer: 1.8, active: false, r: 10 },
          { x: 765, y: 76, startY: 76, vy: 0, speed: 275, delay: 2.6, timer: 2.6, active: false, r: 9 },
          { x: 1020, y: 82, startY: 82, vy: 0, speed: 265, delay: 1.2, timer: 1.2, active: false, r: 10 },
        ];

        // Hidden collectible amber crystals scattered in the cavern (+75 pts each)
        hiddenCrystals = [
          { x: 235, y: WORLD_HEIGHT - 232, collected: false, phase: 0.4 },
          { x: WORLD_WIDTH * 0.5, y: WORLD_HEIGHT - 338, collected: false, phase: 1.7 },
          { x: WORLD_WIDTH - 235, y: WORLD_HEIGHT - 232, collected: false, phase: 2.9 },
        ];

        // Drifting glowing particles
        dustMotes = [];
        for (let i = 0; i < 90; i++) {
          dustMotes.push({
            x: rand() * WORLD_WIDTH,
            y: rand() * WORLD_HEIGHT,
            radius: 0.9 + rand() * 2.5,
            vy: -(7 + rand() * 18),
            vx: (rand() - 0.5) * 12,
            phase: rand() * Math.PI * 2,
            alpha: 0.25 + rand() * 0.72,
            warmth: rand() > 0.3 ? 1 : 0,
          });
        }
      }

      function resizeCanvas() {
        state.dpr = Math.min(window.devicePixelRatio || 1, 2);
        state.width = window.innerWidth;
        state.height = window.innerHeight;
        canvas.width = Math.floor(state.width * state.dpr);
        canvas.height = Math.floor(state.height * state.dpr);

        const scaleX = state.width / WORLD_WIDTH;
        const scaleY = state.height / WORLD_HEIGHT;
        // Contain scaling keeps the entire single-screen level, player, and puzzle objects visible
        state.scale = Math.min(scaleX, scaleY);
        state.offsetX = (state.width - WORLD_WIDTH * state.scale) * 0.5;
        state.offsetY = (state.height - WORLD_HEIGHT * state.scale) * 0.5;
      }

      function update(dt) {
        state.time += dt;
        state.pulseBoost = Math.max(0, state.pulseBoost - dt * 0.85);
        if (beltReversalFlash > 0) {
          beltReversalFlash = Math.max(0, beltReversalFlash - dt);
        }
        // Timer update: countdown on Level 4, elapsed on other levels
        if (state.inGame && !state.doorUnlocked) {
          if (currentLevel === 4) {
            levelTimeLeft = Math.max(0, levelTimeLeft - dt);
            if (timerDisplay) timerDisplay.textContent = `${Math.ceil(levelTimeLeft)}s`;
            if (levelTimeLeft <= 0) {
              playChime(170, 0.45);
              resetLevelState();
              if (levelGuide) levelGuide.textContent = "Time's up! Resin Rush reset — try again faster!";
            }
          } else {
            elapsedTime += dt;
            if (timerDisplay) timerDisplay.textContent = `${Math.floor(elapsedTime)}s`;
          }
        }
        // Moving upper platform in Level 3 (Spectrum Maze)
        for (const p of platforms) {
          if (currentLevel === 3 && p.moveRange > 0) {
            p.x = p.baseX + Math.sin(state.time * p.moveSpeed) * p.moveRange;
          } else if (p.baseX !== undefined) {
            p.x = p.baseX;
          }
        }
        if (playerHitTimer > 0) {
          playerHitTimer = Math.max(0, playerHitTimer - dt);
        }

        // Update falling amber-resin hazard drops & player collision (disabled in Level 1)
        if (currentLevel > 1) {
          for (const d of resinDrops) {
          if (!d.active) {
            d.timer -= dt;
            if (d.timer <= 0) {
              d.active = true;
              d.y = d.startY;
              d.vy = d.speed * 0.45;
            }
          } else {
            d.vy += 420 * dt;
            d.y += d.vy * dt;

            // Player collision check (capsule approximated around torso)
            if (state.inGame && playerHitTimer <= 0) {
              const hitX = Math.abs(d.x - player.x) < 20 + d.r;
              const hitY = d.y + d.r > player.y - 62 && d.y - d.r < player.y;
              if (hitX && hitY) {
                playerHitTimer = 1.0;
                lives = Math.max(0, lives - 1);
                updateHudExtras();
                player.vx = (player.x < d.x ? -1 : 1) * 240;
                player.vy = -210;
                player.onGround = false;
                d.active = false;
                d.timer = 1.6 + Math.random() * 1.1;
                playChime(180, 0.28);
                if (lives <= 0) {
                  state.inGame = false;
                  keys.left = false;
                  keys.right = false;
                  keys.jump = false;
                  if (gameOverScore) gameOverScore.textContent = `SCORE: ${score}`;
                  if (gameOverModal) gameOverModal.classList.add("open");
                }
                continue;
              }
            }

            // Land on a platform or cavern floor and harden into a temporary obstacle
            let landedY = null;
            for (const plat of platforms) {
              if (d.x > plat.x + 12 && d.x < plat.x + plat.w - 12 && d.y + d.r >= plat.y && d.y - d.r <= plat.y + 16) {
                landedY = plat.y;
                break;
              }
            }
            if (landedY === null && d.y > PLAYER_GROUND_Y) {
              landedY = PLAYER_GROUND_Y;
            }
            if (landedY !== null) {
              hardenedResin.push({
                x: d.x,
                y: landedY,
                w: 36,
                h: 22,
                age: 0,
                life: 4.5, // disappears after 4.5 seconds
              });
              d.active = false;
              d.timer = 1.6 + Math.random() * 1.4;
            }
          }
        }
        } // end currentLevel > 1 guard

        // Update hardened amber resin obstacles
        for (let i = hardenedResin.length - 1; i >= 0; i--) {
          const r = hardenedResin[i];
          r.age += dt;
          if (r.age >= r.life) {
            hardenedResin.splice(i, 1);
            continue;
          }
          // Solid obstacle bump if explorer walks into it on the same vertical level
          if (state.inGame) {
            const sameHeight = player.y > r.y - r.h + 4 && player.y - 10 < r.y + 8;
            if (sameHeight) {
              const dist = player.x - r.x;
              const minSep = r.w * 0.5 + 12;
              if (Math.abs(dist) < minSep) {
                player.x = r.x + Math.sign(dist || 1) * minSep;
                player.vx = 0;
              }
            }
          }
        }
        for (const lock of elementalLocks) {
          if (lock.warningTimer > 0) lock.warningTimer = Math.max(0, lock.warningTimer - dt);
        }
        // Collectible hidden amber crystals
        if (state.inGame) {
          for (const hc of hiddenCrystals) {
            if (hc.collected) continue;
            if (Math.hypot(player.x - hc.x, (player.y - 30) - hc.y) < 34) {
              hc.collected = true;
              score += 75;
              state.pulseBoost = 0.6;
              spawnBurst(hc.x, hc.y, "255, 224, 110", 16);
              playChime(880, 0.24);
              updateHudExtras();
              if (levelGuide) levelGuide.textContent = "Hidden Amber Crystal collected! +75 pts";
            }
          }
        }

        // Smooth elemental door opening animation
        if (state.doorUnlocked && state.doorOpenProgress < 1) {
          state.doorOpenProgress = Math.min(1, state.doorOpenProgress + dt * 0.65);
        }

        // Update burst spark particles
        for (let i = sparkParticles.length - 1; i >= 0; i--) {
          const sp = sparkParticles[i];
          sp.age += dt;
          if (sp.age >= sp.life) {
            sparkParticles.splice(i, 1);
            continue;
          }
          sp.vy += 180 * dt;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
        }

        // Move amber resin cores along conveyor belts
        for (const obj of beltObjects) {
          const belt = conveyors[obj.beltIndex];
          if (!belt) continue;
          obj.x += belt.dir * belt.speed * dt;
          if (belt.dir > 0 && obj.x > belt.x + belt.w - 14) {
            obj.x = belt.x + 14;
            state.pulseBoost = Math.max(state.pulseBoost, 0.25);
          } else if (belt.dir < 0 && obj.x < belt.x + 14) {
            obj.x = belt.x + belt.w - 14;
            state.pulseBoost = Math.max(state.pulseBoost, 0.25);
          }
        }

        // Smooth pointer tracking
        state.pointer.x += (state.pointer.targetX - state.pointer.x) * Math.min(1, dt * 6);
        state.pointer.y += (state.pointer.targetY - state.pointer.y) * Math.min(1, dt * 6);

        updatePlayer(dt);

        for (const m of dustMotes) {
          m.x += m.vx * dt + Math.sin(state.time * 0.8 + m.phase) * 7 * dt;
          m.y += m.vy * dt * (1 + state.pulseBoost * 0.8);

          if (m.y < -12) {
            m.y = WORLD_HEIGHT + 12;
            m.x = (m.x + WORLD_WIDTH * 0.41) % WORLD_WIDTH;
          }
          if (m.x < -12) m.x = WORLD_WIDTH + 12;
          if (m.x > WORLD_WIDTH + 12) m.x = -12;
        }
      }

      function parallaxOffset(strength) {
        const dx = (state.pointer.x - WORLD_WIDTH * 0.5) / WORLD_WIDTH;
        const dy = (state.pointer.y - WORLD_HEIGHT * 0.5) / WORLD_HEIGHT;
        return { x: -dx * strength, y: -dy * strength * 0.6 };
      }

      function drawBackground() {
        const bg = ctx.createRadialGradient(
          WORLD_WIDTH * 0.5,
          WORLD_HEIGHT * 0.46,
          40,
          WORLD_WIDTH * 0.5,
          WORLD_HEIGHT * 0.5,
          WORLD_WIDTH * 0.72
        );
        bg.addColorStop(0, "#442208");
        bg.addColorStop(0.28, "#291405");
        bg.addColorStop(0.62, "#140902");
        bg.addColorStop(1, "#060301");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

        // Distant carved stone archway in the deep cavern
        const pBack = parallaxOffset(10);
        ctx.save();
        ctx.translate(pBack.x, pBack.y);

        const cx = WORLD_WIDTH * 0.5;
        const archW = 340;
        const archH = 385;
        const archY = WORLD_HEIGHT - 125;

        // Warm sanctuary mist inside the archway
        const mist = ctx.createRadialGradient(cx, archY - 175, 25, cx, archY - 150, 260);
        mist.addColorStop(0, `rgba(255, 200, 82, ${0.26 + state.pulseBoost * 0.18})`);
        mist.addColorStop(0.55, "rgba(195, 105, 12, 0.09)");
        mist.addColorStop(1, "rgba(195, 105, 12, 0)");
        ctx.fillStyle = mist;
        ctx.fillRect(cx - 280, archY - 430, 560, 440);

        // Outer carved arch frame
        ctx.strokeStyle = "rgba(128, 82, 34, 0.45)";
        ctx.lineWidth = 24;
        ctx.beginPath();
        ctx.moveTo(cx - archW * 0.5, archY);
        ctx.lineTo(cx - archW * 0.5, archY - archH * 0.52);
        ctx.arc(cx, archY - archH * 0.52, archW * 0.5, Math.PI, 0, false);
        ctx.lineTo(cx + archW * 0.5, archY);
        ctx.stroke();

        // Inner bevel arch line
        ctx.strokeStyle = "rgba(255, 200, 90, 0.2)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - archW * 0.5 + 14, archY);
        ctx.lineTo(cx - archW * 0.5 + 14, archY - archH * 0.52);
        ctx.arc(cx, archY - archH * 0.52, archW * 0.5 - 14, Math.PI, 0, false);
        ctx.lineTo(cx + archW * 0.5 - 14, archY);
        ctx.stroke();

        ctx.restore();
      }

      function drawLightShafts() {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < lightShafts.length; i++) {
          const s = lightShafts[i];
          const shimmer = 0.8 + Math.sin(state.time * 0.55 + i * 2.1) * 0.2 + state.pulseBoost * 0.35;
          const grad = ctx.createLinearGradient(s.x, 0, s.x + s.tilt, WORLD_HEIGHT);
          grad.addColorStop(0, `rgba(255, 214, 108, ${s.alpha * shimmer})`);
          grad.addColorStop(0.58, `rgba(245, 152, 24, ${s.alpha * 0.42 * shimmer})`);
          grad.addColorStop(1, "rgba(245, 152, 24, 0)");

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(s.x - s.width * 0.32, 0);
          ctx.lineTo(s.x + s.width * 0.32, 0);
          ctx.lineTo(s.x + s.tilt + s.width * 0.82, WORLD_HEIGHT);
          ctx.lineTo(s.x + s.tilt - s.width * 0.52, WORLD_HEIGHT);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      function drawPillar(p) {
        const isFront = p.layer === "front";
        const grad = ctx.createLinearGradient(p.x, 0, p.x + p.w, 0);
        if (isFront) {
          grad.addColorStop(0, "#120904");
          grad.addColorStop(0.35, "#2b1709");
          grad.addColorStop(0.75, "#1e1006");
          grad.addColorStop(1, "#0d0603");
        } else {
          grad.addColorStop(0, "#170c04");
          grad.addColorStop(0.5, "#2d1809");
          grad.addColorStop(1, "#120903");
        }

        ctx.fillStyle = grad;
        ctx.fillRect(p.x, p.y, p.w, p.h);

        // Stone block seams
        ctx.strokeStyle = isFront ? "rgba(0,0,0,0.48)" : "rgba(0,0,0,0.32)";
        ctx.lineWidth = 1.5;
        for (let by = p.y + 52; by < p.y + p.h; by += 56) {
          ctx.beginPath();
          ctx.moveTo(p.x, by);
          ctx.lineTo(p.x + p.w, by);
          ctx.stroke();
        }

        // Pillar capital & base trim
        ctx.fillStyle = isFront ? "#331c0b" : "#281508";
        ctx.fillRect(p.x - 10, p.y, p.w + 20, 18);
        ctx.fillRect(p.x - 12, p.y + p.h - 20, p.w + 24, 22);

        // Warm rim edge facing center
        const facingLeft = p.x > WORLD_WIDTH * 0.5;
        const rimX = facingLeft ? p.x : p.x + p.w;
        ctx.strokeStyle = isFront ? "rgba(255, 190, 68, 0.34)" : "rgba(255, 180, 60, 0.18)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(rimX, p.y + 18);
        ctx.lineTo(rimX, p.y + p.h - 20);
        ctx.stroke();
      }

      function drawRunes() {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (const r of runes) {
          const glow = (0.42 + Math.sin(state.time * 1.4 + r.phase) * 0.28 + state.pulseBoost * 0.45) * r.alpha;
          ctx.strokeStyle = `rgba(255, 206, 86, ${glow})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          if (r.type === 0) {
            ctx.moveTo(r.x, r.y - r.size);
            ctx.lineTo(r.x + r.size * 0.72, r.y);
            ctx.lineTo(r.x, r.y + r.size);
            ctx.lineTo(r.x - r.size * 0.72, r.y);
            ctx.closePath();
          } else if (r.type === 1) {
            ctx.moveTo(r.x, r.y - r.size);
            ctx.lineTo(r.x, r.y + r.size);
            ctx.moveTo(r.x - r.size * 0.65, r.y - r.size * 0.25);
            ctx.lineTo(r.x, r.y + r.size * 0.45);
            ctx.lineTo(r.x + r.size * 0.65, r.y - r.size * 0.25);
          } else {
            ctx.arc(r.x, r.y, r.size * 0.58, 0, Math.PI * 2);
            ctx.moveTo(r.x, r.y - r.size);
            ctx.lineTo(r.x, r.y + r.size);
          }
          ctx.stroke();
        }
        ctx.restore();
      }


      function drawRockRidge(points, isTop, fillStyle, strokeStyle) {
        ctx.beginPath();
        if (isTop) {
          ctx.moveTo(0, 0);
          for (const p of points) ctx.lineTo(p.x, p.y);
          ctx.lineTo(WORLD_WIDTH, 0);
        } else {
          ctx.moveTo(0, WORLD_HEIGHT);
          for (const p of points) ctx.lineTo(p.x, p.y);
          ctx.lineTo(WORLD_WIDTH, WORLD_HEIGHT);
        }
        ctx.closePath();
        ctx.fillStyle = fillStyle;
        ctx.fill();

        if (strokeStyle) {
          ctx.beginPath();
          points.forEach((p, idx) => {
            if (idx === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          });
          ctx.strokeStyle = strokeStyle;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      function drawWallVeins() {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (const v of wallVeins) {
          const glow = 0.4 + Math.sin(state.time * 1.3 + v.phase) * 0.25 + state.pulseBoost * 0.3;
          ctx.beginPath();
          ctx.moveTo(v.startX, v.startY);
          for (const seg of v.segments) ctx.lineTo(seg.x, seg.y);
          ctx.strokeStyle = `rgba(255, 165, 28, ${glow * 0.42})`;
          ctx.lineWidth = v.width * 3.1;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.stroke();

          ctx.strokeStyle = `rgba(255, 224, 130, ${glow})`;
          ctx.lineWidth = v.width;
          ctx.stroke();
        }
        ctx.restore();
      }

      function drawVines() {
        ctx.strokeStyle = "rgba(28, 17, 7, 0.9)";
        ctx.lineWidth = 2.4;
        for (const v of vines) {
          const sway = Math.sin(state.time * 0.9 + v.phase) * 9 + v.sway;
          ctx.beginPath();
          ctx.moveTo(v.x, v.y);
          ctx.quadraticCurveTo(v.x + sway * 0.6, v.y + v.len * 0.55, v.x + sway, v.y + v.len);
          ctx.stroke();
        }
      }

      function drawCrystalShard(x, y, c) {
        const pulse = 0.8 + Math.sin(state.time * c.speed + c.phase) * 0.2 + state.pulseBoost * 0.35;
        const h = c.size;
        const w = c.width;

        ctx.save();
        ctx.translate(x + c.offsetX, y);
        ctx.rotate(c.angle);

        const halo = ctx.createRadialGradient(0, -h * 0.48, 2, 0, -h * 0.48, h * 1.15);
        halo.addColorStop(0, `rgba(255, 196, 68, ${0.32 * pulse})`);
        halo.addColorStop(0.5, `rgba(245, 145, 12, ${0.12 * pulse})`);
        halo.addColorStop(1, "rgba(245, 145, 12, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, -h * 0.48, h * 1.15, 0, Math.PI * 2);
        ctx.fill();

        const body = ctx.createLinearGradient(-w, 0, w, -h);
        body.addColorStop(0, `hsl(${30 + c.hueShift}, 92%, 26%)`);
        body.addColorStop(0.46, `hsl(${38 + c.hueShift}, 96%, 52%)`);
        body.addColorStop(1, `hsl(${46 + c.hueShift}, 100%, 80%)`);

        ctx.beginPath();
        ctx.moveTo(-w * 0.54, 0);
        ctx.lineTo(-w * 0.72, -h * 0.62);
        ctx.lineTo(0, -h);
        ctx.lineTo(w * 0.72, -h * 0.62);
        ctx.lineTo(w * 0.54, 0);
        ctx.closePath();
        ctx.fillStyle = body;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(0, -h);
        ctx.lineTo(-w * 0.72, -h * 0.62);
        ctx.lineTo(-w * 0.14, -h * 0.56);
        ctx.lineTo(0, 0);
        ctx.lineTo(w * 0.2, -h * 0.6);
        ctx.closePath();
        ctx.fillStyle = `rgba(255, 244, 195, ${0.32 * pulse})`;
        ctx.fill();

        ctx.strokeStyle = `rgba(255, 236, 172, ${0.58 * pulse})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(-w * 0.72, -h * 0.62);
        ctx.lineTo(0, -h);
        ctx.lineTo(w * 0.72, -h * 0.62);
        ctx.stroke();

        ctx.restore();
      }

      function drawAmberStones() {
        for (const s of amberStones) {
          const glow = 0.7 + Math.sin(state.time * 1.6 + s.phase) * 0.25 + state.pulseBoost * 0.35;
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.rotate(s.rot);

          const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, s.rx * 2.2);
          halo.addColorStop(0, `rgba(255, 192, 58, ${0.38 * glow})`);
          halo.addColorStop(1, "rgba(255, 160, 20, 0)");
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(0, 0, s.rx * 2.2, 0, Math.PI * 2);
          ctx.fill();

          const grad = ctx.createRadialGradient(-s.rx * 0.25, -s.ry * 0.3, 1, 0, 0, s.rx);
          grad.addColorStop(0, "#fff0ad");
          grad.addColorStop(0.5, "#f59e0b");
          grad.addColorStop(1, "#7c3203");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.ellipse(0, 0, s.rx, s.ry, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        }
      }

      function drawDustMotes() {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (const m of dustMotes) {
          const twinkle = 0.6 + Math.sin(state.time * 2.3 + m.phase) * 0.4;
          const alpha = m.alpha * twinkle;
          const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.radius * 3.4);
          if (m.warmth) {
            g.addColorStop(0, `rgba(255, 232, 152, ${alpha})`);
            g.addColorStop(0.5, `rgba(245, 160, 25, ${alpha * 0.38})`);
            g.addColorStop(1, "rgba(245, 160, 25, 0)");
          } else {
            g.addColorStop(0, `rgba(255, 248, 214, ${alpha})`);
            g.addColorStop(0.5, `rgba(255, 206, 95, ${alpha * 0.32})`);
            g.addColorStop(1, "rgba(255, 206, 95, 0)");
          }
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.radius * 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      function drawCursorLantern() {
        if (!state.pointer.active) return;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(
          state.pointer.x,
          state.pointer.y,
          4,
          state.pointer.x,
          state.pointer.y,
          170
        );
        g.addColorStop(0, "rgba(255, 216, 112, 0.16)");
        g.addColorStop(0.5, "rgba(245, 158, 11, 0.06)");
        g.addColorStop(1, "rgba(245, 158, 11, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(state.pointer.x, state.pointer.y, 170, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      function drawVignette() {
        const vig = ctx.createRadialGradient(
          WORLD_WIDTH * 0.5,
          WORLD_HEIGHT * 0.5,
          WORLD_HEIGHT * 0.34,
          WORLD_WIDTH * 0.5,
          WORLD_HEIGHT * 0.5,
          WORLD_WIDTH * 0.68
        );
        vig.addColorStop(0, "rgba(0, 0, 0, 0)");
        vig.addColorStop(1, "rgba(3, 2, 1, 0.78)");
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      }


      function drawSparkParticles() {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (const sp of sparkParticles) {
          const alpha = Math.max(0, 1 - sp.age / sp.life);
          ctx.fillStyle = `rgba(${sp.rgb}, ${alpha})`;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r * alpha + 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      function render() {
        ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
        ctx.clearRect(0, 0, state.width, state.height);

        ctx.save();
        ctx.translate(state.offsetX, state.offsetY);
        ctx.scale(state.scale, state.scale);

        drawBackground();
        drawLightShafts();

        // Far cave silhouettes
        const pFar = parallaxOffset(8);
        ctx.save();
        ctx.translate(pFar.x, pFar.y);
        drawRockRidge(farCeiling, true, "#1b0d04");
        drawRockRidge(farFloor, false, "#1a0d04");
        ctx.restore();

        // Back ancient pillars
        const pMid = parallaxOffset(16);
        ctx.save();
        ctx.translate(pMid.x, pMid.y);
        for (const p of ruinsPillars) {
          if (p.layer === "back") drawPillar(p);
        }
        ctx.restore();

        // Elemental sanctuary door (opens when all locks are matched)
        drawElementalDoor();

        // Animated light beam & spectral bands (Phase 6)
        drawLightBeams();

        // Centerpiece Spectroscope Pedestal
        drawSpectroscopePedestal();

        // Single-screen platforms, conveyor belts, interactive amber nodes & elemental locks
        drawPlatforms();
        drawConveyors();
        drawInteractives();
        drawElementalLocks();

        // Playable explorer character, hidden crystals, falling drops & hardened resin obstacles
        drawHiddenCrystals();
        drawHardenedResin();
        drawPlayer();
        drawResinDrops();

        // Foreground ancient pillars & glowing runes
        const pFront = parallaxOffset(24);
        ctx.save();
        ctx.translate(pFront.x, pFront.y);
        for (const p of ruinsPillars) {
          if (p.layer === "front") drawPillar(p);
        }
        drawRunes();
        drawVines();
        ctx.restore();

        // Framing cavern walls & glowing veins
        drawRockRidge(midCeiling, true, "#0e0602", "rgba(255, 178, 52, 0.24)");
        drawRockRidge(midFloor, false, "#0c0502", "rgba(255, 178, 52, 0.28)");
        drawWallVeins();

        // Crystal formations & glowing golden amber stones
        for (const cluster of crystalClusters) {
          for (const shard of cluster.items) {
            drawCrystalShard(cluster.x, cluster.y, shard);
          }
        }
        drawAmberStones();

        // Atmospheric particles, burst sparks, interactive lantern & vignette
        drawDustMotes();
        drawSparkParticles();
        drawCursorLantern();
        drawVignette();

        ctx.restore();
      }

      function gameLoop(timestamp) {
        if (!state.lastTimestamp) state.lastTimestamp = timestamp;
        const dt = Math.min((timestamp - state.lastTimestamp) / 1000, 0.05);
        state.lastTimestamp = timestamp;

        update(dt);
        render();
        requestAnimationFrame(gameLoop);
      }

      function updatePointer(clientX, clientY) {
        state.pointer.targetX = (clientX - state.offsetX) / state.scale;
        state.pointer.targetY = (clientY - state.offsetY) / state.scale;
        state.pointer.active = true;

        // Show pointer cursor over clickable puzzle objects
        let hovering = Math.hypot(state.pointer.targetX - WORLD_WIDTH * 0.5, state.pointer.targetY - (WORLD_HEIGHT - 218)) < 56;
        if (!hovering) {
          hovering = interactives.some((o) => (!o.levelMin || currentLevel >= o.levelMin) && Math.hypot(state.pointer.targetX - o.x, state.pointer.targetY - o.y) < 42);
        }
        if (!hovering) {
          hovering = elementalLocks.some((l) => Math.abs(state.pointer.targetX - l.x) < 46 && Math.abs(state.pointer.targetY - l.y) < 38);
        }
        canvas.style.cursor = hovering ? "pointer" : "default";
      }

      function init() {
        buildScene();
        resizeCanvas();
        refreshLevelLocksUI();

        window.addEventListener("resize", resizeCanvas);
        document.addEventListener("visibilitychange", () => {
          if (!document.hidden) state.lastTimestamp = 0;
        });
        window.addEventListener("pointermove", (e) => updatePointer(e.clientX, e.clientY));
        window.addEventListener("pointerleave", () => { state.pointer.active = false; });

        canvas.addEventListener("pointerdown", (e) => {
          const wx = (e.clientX - state.offsetX) / state.scale;
          const wy = (e.clientY - state.offsetY) / state.scale;
          // Click central spectroscope prism to toggle light dispersion
          if (Math.hypot(wx - WORLD_WIDTH * 0.5, wy - (WORLD_HEIGHT - 218)) < 56) {
            state.spectroscopeActive = !state.spectroscopeActive;
            state.pulseBoost = 1;
            incrementActivations();
            playChime(state.spectroscopeActive ? 660 : 440, 0.36);
            return;
          }
          for (const obj of interactives) {
            if (obj.levelMin && currentLevel < obj.levelMin) continue;
            if (Math.hypot(wx - obj.x, wy - obj.y) < 42) {
              activateNode(obj);
              break;
            }
          }
          // Click elemental locks to cycle & match absorption line color bands
          for (let li = 0; li < elementalLocks.length; li++) {
            const lock = elementalLocks[li];
            if (Math.abs(wx - lock.x) < 46 && Math.abs(wy - lock.y) < 38) {
              if (!state.spectroscopeActive) {
                lock.warningTimer = 0.65;
                playChime(210, 0.25);
                return;
              }
              if (lock.matched) return;
              // Levels 3 & 5 require matching in exact sequence: Ember (RED) -> Vital (GREEN) -> Aether (BLUE)
              if (currentLevel === 3 || currentLevel === 5) {
                const prevUnmatched = elementalLocks.slice(0, li).some((p) => !p.matched);
                if (prevUnmatched) {
                  lock.warningTimer = 0.7;
                  playChime(190, 0.28);
                  return;
                }
              }
              lock.selectedIndex = (lock.selectedIndex + 1) % lock.bandCycle.length;
              const chosen = lock.bandCycle[lock.selectedIndex];
              if (chosen === lock.requiredBand) {
                lock.matched = true;
                state.pulseBoost = 0.9;
                spawnBurst(lock.x, lock.y, "92, 245, 148", 18);
                playChime(784, 0.35);
                const count = elementalLocks.filter((l) => l.matched).length;
                score += 100;
                if (shardCounter) shardCounter.textContent = `${count} / ${elementalLocks.length}`;
                if (progressFill) progressFill.style.width = `${Math.round((count / elementalLocks.length) * 100)}%`;
                updateHudExtras();
                if (count === elementalLocks.length && !state.doorUnlocked) {
                  const flawlessBonus = lives === 3 ? 200 : 0;
                  score += 250 + flawlessBonus;
                  updateHudExtras();
                  state.doorUnlocked = true;
                  state.pulseBoost = 1.2;
                  spawnBurst(WORLD_WIDTH * 0.5, WORLD_HEIGHT - 205, "255, 228, 120", 36);
                  playChime(523, 0.25);
                  setTimeout(() => playChime(659, 0.28), 140);
                  setTimeout(() => playChime(784, 0.45), 290);
                  updateLevelGuide();
                  if (flawlessBonus > 0 && levelGuide) {
                    levelGuide.textContent += ` (+${flawlessBonus} Flawless Bonus!)`;
                  }
                  if (currentLevel < 5 && currentLevel + 1 > maxUnlockedLevel) {
                    maxUnlockedLevel = currentLevel + 1;
                    try {
                      localStorage.setItem(STORAGE_KEY, String(maxUnlockedLevel));
                    } catch (_) {}
                    refreshLevelLocksUI();
                    if (levelGuide) {
                      levelGuide.textContent = `Level ${currentLevel} Complete! Level ${maxUnlockedLevel} UNLOCKED!`;
                    }
                  }
                  // Show Victory Screen after the door finishes opening
                  const crystalsFound = hiddenCrystals.filter((c) => c.collected).length;
                  setTimeout(() => {
                    if (!state.doorUnlocked) return;
                    if (victoryLevelText) victoryLevelText.textContent = `${hudChamberLabel.textContent}: ${hudChamberName.textContent}`;
                    if (victoryMessage) {
                      victoryMessage.textContent = currentLevel === 5
                        ? "Congratulations! You have mastered the Amber Spectroscope!"
                        : `The elemental door has opened! Level ${currentLevel + 1} is unlocked.`;
                    }
                    if (victoryRewards) {
                      const bonusTxt = flawlessBonus > 0 ? `Flawless +${flawlessBonus}` : "Door +250";
                      victoryRewards.textContent = `Rewards: ${bonusTxt} · Crystals ${crystalsFound}/3`;
                    }
                    if (victoryScore) victoryScore.textContent = `SCORE: ${score}`;
                    if (nextLevelBtn) nextLevelBtn.style.display = currentLevel < 5 ? "flex" : "none";
                    if (victoryModal) victoryModal.classList.add("open");
                  }, 1250);
                }
              } else {
                lock.warningTimer = 0.65;
                playChime(220, 0.22);
              }
              break;
            }
          }
        });

        window.addEventListener("keydown", (e) => {
          if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(e.code)) {
            e.preventDefault();
          }
          if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = true;
          if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = true;
          if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Space") keys.jump = true;
          if (e.code === "Digit1" && state.inGame) activateNode(interactives[0]);
          if (e.code === "Digit2" && state.inGame) activateNode(interactives[1]);
          if (e.code === "Digit3" && state.inGame && currentLevel >= 3) activateNode(interactives[2]);
          if (e.code === "Digit4" && state.inGame && currentLevel >= 4) activateNode(interactives[3]);
          if (e.code === "Digit5" && state.inGame && currentLevel >= 5) activateNode(interactives[4]);
          if (e.code === "KeyF" && state.inGame) {
            state.spectroscopeActive = !state.spectroscopeActive;
            state.pulseBoost = 1;
            incrementActivations();
            playChime(state.spectroscopeActive ? 660 : 440, 0.36);
          }
          if (e.code === "KeyE" && state.inGame) {
            for (const obj of interactives) {
              const dist = Math.hypot(player.x - obj.x, (player.y - 30) - obj.y);
              if (dist < 86) activateNode(obj);
            }
          }
        });

        window.addEventListener("keyup", (e) => {
          if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = false;
          if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = false;
          if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Space") keys.jump = false;
        });

        pulseBtn.addEventListener("click", () => {
          state.spectroscopeActive = !state.spectroscopeActive;
          state.pulseBoost = 1;
          incrementActivations();
          playChime(state.spectroscopeActive ? 660 : 440, 0.36);
        });

        startGameBtn.addEventListener("click", () => {
          startCaveMusic();
          playChime(528, 0.28);
          state.pulseBoost = 0.9;
          state.inGame = true;
          menuOverlay.classList.add("hidden");
          hudLayer.classList.remove("dimmed");
        });

        backToMenuBtn.addEventListener("click", () => {
          playChime(396, 0.2);
          state.inGame = false;
          keys.left = false;
          keys.right = false;
          keys.jump = false;
          hudLayer.classList.add("dimmed");
          menuOverlay.classList.remove("hidden");
        });

        if (hintBtn) {
          hintBtn.addEventListener("click", () => {
            playChime(587, 0.18);
            if (!levelGuide) return;
            if (!state.spectroscopeActive) {
              levelGuide.textContent = "Hint: Press [F] or click the central glowing Prism to split the white light into colored bands!";
            } else {
              const nextLock = elementalLocks.find((l) => !l.matched);
              if (nextLock) {
                levelGuide.textContent = `Hint: Click ${nextLock.label} until it displays ${nextLock.requiredBand} to match its absorption lines!`;
              } else {
                levelGuide.textContent = "Hint: All locks are matched and the Elemental Door is unlocked! Open Level Selection for the next level.";
              }
            }
          });
        }

        if (retryLevelBtn) {
          retryLevelBtn.addEventListener("click", () => {
            playChime(528, 0.22);
            if (gameOverModal) gameOverModal.classList.remove("open");
            resetLevelState();
            state.inGame = true;
          });
        }

        if (defeatMenuBtn) {
          defeatMenuBtn.addEventListener("click", () => {
            playChime(396, 0.2);
            if (gameOverModal) gameOverModal.classList.remove("open");
            hudLayer.classList.add("dimmed");
            menuOverlay.classList.remove("hidden");
          });
        }

        if (nextLevelBtn) {
          nextLevelBtn.addEventListener("click", () => {
            playChime(659, 0.26);
            if (victoryModal) victoryModal.classList.remove("open");
            const nextCard = document.querySelector(`.level-card[data-level="${currentLevel + 1}"]`);
            if (nextCard) {
              nextCard.click();
              state.inGame = true;
            }
          });
        }

        if (victoryRetryBtn) {
          victoryRetryBtn.addEventListener("click", () => {
            playChime(528, 0.22);
            if (victoryModal) victoryModal.classList.remove("open");
            resetLevelState();
            state.inGame = true;
          });
        }

        if (victoryMenuBtn) {
          victoryMenuBtn.addEventListener("click", () => {
            playChime(396, 0.2);
            if (victoryModal) victoryModal.classList.remove("open");
            state.inGame = false;
            hudLayer.classList.add("dimmed");
            menuOverlay.classList.remove("hidden");
          });
        }

        howToPlayBtn.addEventListener("click", () => {
          playChime(440, 0.16);
          howToPlayModal.classList.add("open");
        });

        levelSelectBtn.addEventListener("click", () => {
          playChime(480, 0.16);
          levelSelectModal.classList.add("open");
        });

        soundToggleBtn.addEventListener("click", () => {
          soundEnabled = !soundEnabled;
          syncSoundUI();
          if (soundEnabled) {
            startCaveMusic();
            playChime(587, 0.16);
          }
        });

        if (hudMuteBtn) {
          hudMuteBtn.addEventListener("click", () => {
            soundEnabled = !soundEnabled;
            syncSoundUI();
            if (soundEnabled) {
              startCaveMusic();
              playChime(587, 0.16);
            }
          });
        }

        document.querySelectorAll("[data-close]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const target = document.getElementById(btn.getAttribute("data-close"));
            if (target) target.classList.remove("open");
          });
        });

        [howToPlayModal, levelSelectModal].forEach((modal) => {
          modal.addEventListener("click", (e) => {
            if (e.target === modal) modal.classList.remove("open");
          });
        });

        document.querySelectorAll(".level-card").forEach((card) => {
          card.addEventListener("click", () => {
            const lvl = parseInt(card.getAttribute("data-level"), 10) || 1;
            if (lvl > maxUnlockedLevel) return;
            document.querySelectorAll(".level-card").forEach((c) => c.classList.remove("selected"));
            card.classList.add("selected");
            currentLevel = lvl;
            hudChamberLabel.textContent = card.getAttribute("data-chamber");
            hudChamberName.textContent = card.getAttribute("data-name");
            resetLevelState();
            playChime(554, 0.2);
            levelSelectModal.classList.remove("open");
          });
        });

        requestAnimationFrame(gameLoop);
      }

      init();
    
