// Amber Spectroscope - Level management, progression & unlocking

      function refreshLevelLocksUI() {
        document.querySelectorAll(".level-card").forEach((card) => {
          const lvl = parseInt(card.getAttribute("data-level"), 10) || 1;
          const isLocked = lvl > maxUnlockedLevel;
          card.classList.toggle("locked", isLocked);
          card.disabled = isLocked;
          card.title = isLocked ? `Complete Level ${lvl - 1} to unlock` : "";
        });
      }


      function updateLevelGuide() {
        if (!levelGuide) return;
        if (currentLevel === 2) {
          levelGuide.textContent = "Level 2: Reversing Currents — Watch the resin drops! Every 3rd activation reverses conveyors.";
          return;
        }
        if (currentLevel === 3) {
          levelGuide.textContent = "Level 3: Spectrum Maze — Use Nodes [1][2][3], moving platform & match locks in order: RED → GREEN → BLUE.";
          return;
        }
        if (currentLevel === 4) {
          levelGuide.textContent = "Level 4: Resin Rush — 4 Nodes [1][2][3][4], fast resin drops & reversals! Beat the countdown timer!";
          return;
        }
        if (currentLevel === 5) {
          if (state.doorUnlocked) {
            levelGuide.textContent = "VICTORY! All absorption lines matched — The Elemental Core is UNLOCKED!";
          } else {
            levelGuide.textContent = "Level 5: The Elemental Core — 5 Nodes [1]-[5], rapid reversals & hazards! Match RED → GREEN → BLUE.";
          }
          return;
        }
        if (state.doorUnlocked) {
          levelGuide.textContent = "Level 1 Complete! Elemental Door Unlocked — select Level 2 for more challenge.";
        } else if (!state.spectroscopeActive) {
          levelGuide.textContent = "Step 1: Press [F] or click the central Prism to disperse white light.";
        } else if (spectroscopeActivations < 2) {
          levelGuide.textContent = "Step 2: Press [1] / [2] or click Node I & II to redirect the light beam.";
        } else {
          levelGuide.textContent = "Step 3: Click each Elemental Lock on the right to match RED, GREEN, and BLUE.";
        }
      }

      function resetLevelState() {
        state.spectroscopeActive = false;
        state.doorUnlocked = false;
        state.doorOpenProgress = 0;
        spectroscopeActivations = 0;
        beltReversalFlash = 0;
        elapsedTime = 0;
        lives = 3;
        hardenedResin.length = 0;
        player.x = 340;
        player.y = PLAYER_GROUND_Y;
        player.vx = 0;
        player.vy = 0;

        if (activationCounter) activationCounter.textContent = "ACT: 0";
        if (shardCounter) shardCounter.textContent = "0 / 3";
        if (progressFill) progressFill.style.width = "0%";
        updateHudExtras();

        // Reset nodes
        for (const obj of interactives) {
          obj.mode = 0;
          obj.active = false;
        }

        // Reset hidden collectible amber crystals
        for (const hc of hiddenCrystals) {
          hc.collected = false;
        }

        // Reset elemental locks
        const startIdx = [1, 3, 0];
        elementalLocks.forEach((l, i) => {
          l.matched = false;
          l.warningTimer = 0;
          l.selectedIndex = startIdx[i] ?? 0;
        });

        // Scale difficulty by level
        const beltSpeed = currentLevel === 1 ? 58 : currentLevel === 2 ? 96 : currentLevel === 3 ? 124 : currentLevel === 4 ? 148 : 172;
        conveyors.forEach((b, i) => {
          b.speed = beltSpeed;
          b.dir = i === 0 ? 1 : -1;
        });

        const dropSpeedMult = currentLevel === 2 ? 1.18 : currentLevel === 3 ? 1.38 : currentLevel === 4 ? 1.65 : currentLevel === 5 ? 1.85 : 1;
        resinDrops.forEach((d, idx) => {
          d.active = false;
          d.y = d.startY;
          d.vy = 0;
          d.speed = (255 + idx * 12) * dropSpeedMult;
          d.timer = (currentLevel >= 4 ? 0.42 : 0.7) + idx * 0.38;
        });

        levelTimeLeft = 45;
        if (timerBadge) {
          timerBadge.style.display = "flex";
          timerBadge.style.color = currentLevel === 4 ? "#ffb36b" : "#ffd36b";
          if (timerDisplay) timerDisplay.textContent = currentLevel === 4 ? "45s" : "0s";
        }

        updateLevelGuide();
      }

      function incrementActivations() {
        spectroscopeActivations += 1;
        score += 10;
        if (activationCounter) {
          activationCounter.textContent = `ACT: ${spectroscopeActivations}`;
        }
        updateHudExtras();
        // Level 1 disables reversals; Level 5 reverses every 2nd activation; others every 3rd
        const reversalInterval = currentLevel === 5 ? 2 : 3;
        if (currentLevel > 1 && spectroscopeActivations % reversalInterval === 0) {
          for (const belt of conveyors) {
            belt.dir *= -1;
          }
          beltReversalFlash = 1.4;
          state.pulseBoost = 1.0;
          playChime(320, 0.2);
          setTimeout(() => playChime(480, 0.28), 110);
        }
        updateLevelGuide();
      }
      const hudChamberLabel = document.getElementById("hudChamberLabel");
      const hudChamberName = document.getElementById("hudChamberName");
      const howToPlayModal = document.getElementById("howToPlayModal");
      const levelSelectModal = document.getElementById("levelSelectModal");
      const gameOverModal = document.getElementById("gameOverModal");
      const gameOverScore = document.getElementById("gameOverScore");
      const retryLevelBtn = document.getElementById("retryLevelBtn");
      const defeatMenuBtn = document.getElementById("defeatMenuBtn");
