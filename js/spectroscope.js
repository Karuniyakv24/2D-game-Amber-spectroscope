// Amber Spectroscope - Spectroscope pedestal, nodes, light dispersion, locks & door

      function drawSpectroscopePedestal() {
        const cx = WORLD_WIDTH * 0.5;
        const baseY = WORLD_HEIGHT - 96;
        const hover = Math.sin(state.time * 1.8) * 6;
        const prismY = baseY - 122 + hover;
        const energy = 0.85 + Math.sin(state.time * 2.2) * 0.15 + state.pulseBoost * 0.55;

        // Soft floor bounce light
        const pool = ctx.createRadialGradient(cx, baseY + 6, 12, cx, baseY + 6, 260);
        pool.addColorStop(0, `rgba(255, 192, 58, ${0.28 * energy})`);
        pool.addColorStop(0.55, `rgba(220, 120, 12, ${0.09 * energy})`);
        pool.addColorStop(1, "rgba(220, 120, 12, 0)");
        ctx.fillStyle = pool;
        ctx.beginPath();
        ctx.ellipse(cx, baseY + 6, 260, 52, 0, 0, Math.PI * 2);
        ctx.fill();

        // Stepped carved stone altar
        const stoneGrad = ctx.createLinearGradient(cx - 88, baseY - 68, cx + 88, baseY);
        stoneGrad.addColorStop(0, "#3b2210");
        stoneGrad.addColorStop(0.5, "#281609");
        stoneGrad.addColorStop(1, "#160b04");
        ctx.fillStyle = stoneGrad;
        ctx.fillRect(cx - 88, baseY - 18, 176, 22);
        ctx.fillRect(cx - 62, baseY - 40, 124, 24);
        ctx.fillRect(cx - 38, baseY - 68, 76, 30);

        ctx.strokeStyle = "rgba(255, 200, 92, 0.28)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(cx - 88, baseY - 18, 176, 22);
        ctx.strokeRect(cx - 62, baseY - 40, 124, 24);
        ctx.strokeRect(cx - 38, baseY - 68, 76, 30);

        // Rotating brass spectroscope rings
        ctx.save();
        ctx.translate(cx, prismY);
        ctx.strokeStyle = `rgba(235, 176, 68, ${0.55 * energy})`;
        ctx.lineWidth = 2.4;

        ctx.save();
        ctx.rotate(state.time * 0.35);
        ctx.beginPath();
        ctx.ellipse(0, 0, 64, 22, 0.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.rotate(-state.time * 0.28);
        ctx.beginPath();
        ctx.ellipse(0, 0, 56, 20, -0.45, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Prism radiant halo
        const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 118);
        halo.addColorStop(0, `rgba(255, 238, 175, ${0.65 * energy})`);
        halo.addColorStop(0.35, `rgba(255, 178, 38, ${0.28 * energy})`);
        halo.addColorStop(1, "rgba(245, 150, 10, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, 118, 0, Math.PI * 2);
        ctx.fill();

        // Floating fossilized amber prism
        const pGrad = ctx.createLinearGradient(-22, -36, 22, 36);
        pGrad.addColorStop(0, "#fff8d6");
        pGrad.addColorStop(0.45, "#ffd059");
        pGrad.addColorStop(1, "#c46205");
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.moveTo(0, -40);
        ctx.lineTo(24, 0);
        ctx.lineTo(0, 38);
        ctx.lineTo(-24, 0);
        ctx.closePath();
        ctx.fill();

        // Inner prism facet
        ctx.fillStyle = "rgba(255, 248, 210, 0.45)";
        ctx.beginPath();
        ctx.moveTo(0, -40);
        ctx.lineTo(24, 0);
        ctx.lineTo(0, 2);
        ctx.lineTo(-10, -4);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = "rgba(255, 242, 190, 0.85)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -40);
        ctx.lineTo(24, 0);
        ctx.lineTo(0, 38);
        ctx.lineTo(-24, 0);
        ctx.closePath();
        ctx.stroke();

        ctx.restore();
      }


      function drawInteractives() {
        for (const obj of interactives) {
          if (obj.levelMin && currentLevel < obj.levelMin) continue;
          const dist = Math.hypot(player.x - obj.x, (player.y - 30) - obj.y);
          const near = state.inGame && dist < 86;
          const pulse = 0.78 + Math.sin(state.time * 2.6) * 0.22;
          const vaneAngle = (obj.mode - 1) * 0.42;

          // Base socket
          ctx.fillStyle = "#2b180a";
          ctx.fillRect(obj.x - 18, obj.y + 18, 36, 14);
          ctx.strokeStyle = "rgba(255, 200, 92, 0.45)";
          ctx.lineWidth = 1.2;
          ctx.strokeRect(obj.x - 18, obj.y + 18, 36, 14);

          // Outer glow halo
          const halo = ctx.createRadialGradient(obj.x, obj.y, 4, obj.x, obj.y, obj.active ? 72 : 46);
          halo.addColorStop(0, obj.active ? `rgba(255, 232, 140, ${0.62 * pulse})` : `rgba(245, 168, 36, ${0.3 * pulse})`);
          halo.addColorStop(1, "rgba(245, 150, 10, 0)");
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(obj.x, obj.y, obj.active ? 72 : 46, 0, Math.PI * 2);
          ctx.fill();

          // Rotating brass mirror ring & diamond amber prism
          ctx.save();
          ctx.translate(obj.x, obj.y);
          ctx.rotate(vaneAngle);

          ctx.strokeStyle = obj.active ? "rgba(255, 240, 180, 0.85)" : "rgba(220, 165, 65, 0.55)";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, 26, -0.9, 0.9);
          ctx.stroke();

          ctx.fillStyle = obj.active ? "#fff0a8" : "#c87510";
          ctx.strokeStyle = near || obj.active ? "#fff5c8" : "#f5b041";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, -22);
          ctx.lineTo(15, 0);
          ctx.lineTo(0, 22);
          ctx.lineTo(-15, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          // Keybind / mode prompt for easy keyboard & mouse activation
          ctx.font = "600 11px 'Segoe UI', system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = near || obj.active ? "rgba(255, 238, 180, 0.95)" : "rgba(245, 200, 118, 0.65)";
          const prompt = near ? `[${obj.keyHint}/E] ${obj.label}` : `[${obj.keyHint}] ${obj.label}`;
          ctx.fillText(prompt, obj.x, obj.y - 35);
        }
      }

      function activateNode(obj) {
        if (!obj) return;
        obj.mode = (obj.mode + 1) % 3;
        obj.active = obj.mode !== 0;
        state.pulseBoost = 0.85;
        spawnBurst(obj.x, obj.y, "255, 212, 92", 14);
        incrementActivations();
        playChime(obj.active ? 540 + obj.mode * 110 : 390, 0.24);
      }

      function drawLightBeams() {
        const srcX = 138;
        const srcY = 235;
        const node1 = interactives[0];
        const node2 = interactives[1];
        const prismX = WORLD_WIDTH * 0.5;
        const prismY = WORLD_HEIGHT - 218;
        const pulse = 0.86 + Math.sin(state.time * 3.4) * 0.14 + state.pulseBoost * 0.35;

        // Node 1 steers the incoming beam vertically before reaching the spectroscope
        const n1ShiftY = node1 ? (node1.mode - 0) * -42 : 0;
        const midX = node1 && node1.active ? node1.x : prismX;
        const midY = node1 && node1.active ? node1.y : prismY;

        // Node 2 steers the outgoing spectral fan angle
        const n2ShiftY = node2 ? node2.mode * -58 : 0;

        ctx.save();
        ctx.globalCompositeOperation = "lighter";

        // Helper for glowing beam segment
        const drawBeamSegment = (x1, y1, x2, y2, rgb, coreWidth, glowWidth, speed, phase) => {
          ctx.strokeStyle = `rgba(${rgb}, ${0.24 * pulse})`;
          ctx.lineWidth = glowWidth * pulse;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          ctx.strokeStyle = `rgba(${rgb}, ${0.9 * pulse})`;
          ctx.lineWidth = coreWidth;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          const bt = (state.time * speed + phase) % 1;
          const sx = x1 + (x2 - x1) * bt;
          const sy = y1 + (y2 - y1) * bt;
          const spark = ctx.createRadialGradient(sx, sy, 1, sx, sy, 20);
          spark.addColorStop(0, "rgba(255, 255, 255, 0.95)");
          spark.addColorStop(0.45, `rgba(${rgb}, 0.72)`);
          spark.addColorStop(1, `rgba(${rgb}, 0)`);
          ctx.fillStyle = spark;
          ctx.beginPath();
          ctx.arc(sx, sy, 20, 0, Math.PI * 2);
          ctx.fill();
        };

        // 1. Incoming white-amber source beam -> Node 1 (if active) -> Spectroscope Prism
        if (node1 && node1.active) {
          drawBeamSegment(srcX, srcY, midX, midY, "255, 224, 130", 4.2, 18, 0.55, 0);
          drawBeamSegment(midX, midY, prismX, prismY + n1ShiftY * 0.2, "255, 232, 150", 4.2, 16, 0.7, 0.2);
        } else {
          drawBeamSegment(srcX, srcY, prismX, prismY, "255, 224, 130", 4.2, 18, 0.55, 0);
        }

        // 2. Spectral dispersion exiting the spectroscope (only when activated)
        const originY = node1 && node1.active ? prismY + n1ShiftY * 0.2 : prismY;
        const bands = [
          { color: "255, 78, 72", label: "RED", targetY: originY - 120 + n2ShiftY, speed: 0.62, phase: 0.0 },
          { color: "255, 222, 68", label: "YELLOW", targetY: originY - 40 + n2ShiftY, speed: 0.72, phase: 0.25 },
          { color: "78, 232, 128", label: "GREEN", targetY: originY + 40 + n2ShiftY, speed: 0.8, phase: 0.5 },
          { color: "82, 178, 255", label: "BLUE", targetY: originY + 120 + n2ShiftY, speed: 0.9, phase: 0.75 },
        ];
        const endX = WORLD_WIDTH - 132;

        if (state.spectroscopeActive) {
          if (node2 && node2.active) {
            drawBeamSegment(prismX, originY, node2.x, node2.y, "255, 236, 160", 4, 15, 0.75, 0.1);
            for (const b of bands) {
              drawBeamSegment(node2.x, node2.y, endX, b.targetY, b.color, 3.8, 16, b.speed, b.phase);
            }
          } else {
            for (const b of bands) {
              drawBeamSegment(prismX, originY, endX, b.targetY, b.color, 3.8, 16, b.speed, b.phase);
            }
          }
        }

        // Light source emitter orb on left wall
        const orbHalo = ctx.createRadialGradient(srcX, srcY, 4, srcX, srcY, 46);
        orbHalo.addColorStop(0, "rgba(255, 250, 224, 0.95)");
        orbHalo.addColorStop(0.4, "rgba(255, 198, 72, 0.45)");
        orbHalo.addColorStop(1, "rgba(255, 160, 20, 0)");
        ctx.fillStyle = orbHalo;
        ctx.beginPath();
        ctx.arc(srcX, srcY, 46, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // Brass emitter ring around light source
        ctx.save();
        ctx.strokeStyle = "rgba(255, 212, 108, 0.75)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(srcX, srcY, 13, 0, Math.PI * 2);
        ctx.stroke();

        if (state.inGame && !state.spectroscopeActive) {
          ctx.font = "600 12px 'Segoe UI', system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "rgba(255, 236, 175, 0.9)";
          ctx.fillText("[F] or Click Prism to Disperse Light", prismX, prismY - 64);
        }
        ctx.restore();
      }

      function getBandRgb(name) {
        if (name === "RED") return "255, 78, 72";
        if (name === "YELLOW") return "255, 222, 68";
        if (name === "GREEN") return "78, 232, 128";
        return "82, 178, 255";
      }

      function drawElementalLocks() {
        for (const lock of elementalLocks) {
          const shakeX = lock.warningTimer > 0 ? Math.sin(state.time * 55) * 5 * (lock.warningTimer / 0.65) : 0;
          const lx = lock.x + shakeX;
          const ly = lock.y;
          const selectedBand = lock.bandCycle[lock.selectedIndex];
          const selectedRgb = getBandRgb(selectedBand);

          ctx.save();
          // Green glow when matched, red warning glow when incorrect
          if (lock.matched) {
            const g = ctx.createRadialGradient(lx, ly, 8, lx, ly, 58);
            g.addColorStop(0, "rgba(72, 235, 130, 0.62)");
            g.addColorStop(1, "rgba(72, 235, 130, 0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(lx, ly, 58, 0, Math.PI * 2);
            ctx.fill();
          } else if (lock.warningTimer > 0) {
            const w = ctx.createRadialGradient(lx, ly, 8, lx, ly, 58);
            w.addColorStop(0, `rgba(255, 72, 64, ${0.72 * (lock.warningTimer / 0.65)})`);
            w.addColorStop(1, "rgba(255, 72, 64, 0)");
            ctx.fillStyle = w;
            ctx.beginPath();
            ctx.arc(lx, ly, 58, 0, Math.PI * 2);
            ctx.fill();
          }

          // Lock housing
          ctx.fillStyle = lock.matched ? "rgba(18, 44, 24, 0.92)" : "rgba(26, 15, 7, 0.92)";
          ctx.strokeStyle = lock.matched
            ? "rgba(92, 245, 148, 0.9)"
            : lock.warningTimer > 0
              ? "rgba(255, 92, 82, 0.95)"
              : `rgba(${lock.requiredRgb}, 0.62)`;
          ctx.lineWidth = lock.matched || lock.warningTimer > 0 ? 2.6 : 1.8;
          ctx.beginPath();
          ctx.roundRect(lx - 42, ly - 34, 84, 68, 8);
          ctx.fill();
          ctx.stroke();

          // Absorption spectrum strip (colored bar with dark vertical absorption lines)
          const stripX = lx - 32;
          const stripY = ly - 10;
          const stripW = 64;
          const stripH = 16;
          ctx.fillStyle = `rgb(${lock.requiredRgb})`;
          ctx.fillRect(stripX, stripY, stripW, stripH);

          ctx.fillStyle = "rgba(10, 6, 4, 0.9)";
          for (const pos of lock.lines) {
            ctx.fillRect(stripX + stripW * pos, stripY, 3, stripH);
          }

          // Selected band dot & label
          ctx.fillStyle = `rgb(${selectedRgb})`;
          ctx.beginPath();
          ctx.arc(lx - 22, ly + 18, 5, 0, Math.PI * 2);
          ctx.fill();

          ctx.font = "700 10px 'Segoe UI', system-ui, sans-serif";
          ctx.textAlign = "left";
          ctx.fillStyle = lock.matched ? "#9effc0" : "rgba(255, 236, 180, 0.88)";
          ctx.fillText(lock.matched ? "MATCHED" : selectedBand, lx - 12, ly + 22);

          // Lock title above box
          ctx.textAlign = "center";
          ctx.font = "600 10px 'Segoe UI', system-ui, sans-serif";
          ctx.fillStyle = lock.matched ? "#8ef5b5" : `rgba(${lock.requiredRgb}, 0.9)`;
          ctx.fillText(lock.label, lx, ly - 18);

          ctx.restore();
        }
      }

      function drawElementalDoor() {
        const cx = WORLD_WIDTH * 0.5;
        const doorW = 148;
        const doorH = 210;
        const doorTop = WORLD_HEIGHT - 306;
        const slide = state.doorOpenProgress * (doorW * 0.48);
        const pulse = 0.8 + Math.sin(state.time * 2.5) * 0.2;

        ctx.save();

        // Radiant sanctuary glow revealed behind the doors as they slide open
        if (state.doorOpenProgress > 0.01) {
          const portal = ctx.createRadialGradient(
            cx,
            doorTop + doorH * 0.5,
            8,
            cx,
            doorTop + doorH * 0.5,
            doorH * 0.65
          );
          portal.addColorStop(0, `rgba(255, 248, 200, ${0.9 * state.doorOpenProgress})`);
          portal.addColorStop(0.5, `rgba(255, 192, 62, ${0.55 * state.doorOpenProgress})`);
          portal.addColorStop(1, "rgba(255, 150, 12, 0)");
          ctx.fillStyle = portal;
          ctx.fillRect(cx - doorW * 0.5, doorTop, doorW, doorH);
        }

        // Clip doors cleanly inside the frame
        ctx.beginPath();
        ctx.rect(cx - doorW * 0.5, doorTop, doorW, doorH);
        ctx.clip();

        // Left door leaf
        ctx.fillStyle = "#261408";
        ctx.strokeStyle = state.doorUnlocked ? "rgba(92, 245, 148, 0.72)" : "rgba(245, 179, 66, 0.45)";
        ctx.lineWidth = 2;
        ctx.fillRect(cx - doorW * 0.5 - slide, doorTop, doorW * 0.5, doorH);
        ctx.strokeRect(cx - doorW * 0.5 - slide, doorTop, doorW * 0.5, doorH);

        // Right door leaf
        ctx.fillRect(cx + slide, doorTop, doorW * 0.5, doorH);
        ctx.strokeRect(cx + slide, doorTop, doorW * 0.5, doorH);

        // 3 elemental sigils centered on the seam
        const sigilColors = elementalLocks.map((l) => (l.matched ? l.requiredRgb : "110, 72, 34"));
        sigilColors.forEach((rgb, idx) => {
          const sy = doorTop + 56 + idx * 48;
          ctx.fillStyle = `rgb(${rgb})`;
          ctx.beginPath();
          ctx.arc(cx - slide, sy, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(cx + slide, sy, 6, 0, Math.PI * 2);
          ctx.fill();
        });

        ctx.restore();

        // Outer door frame & visible status plaque
        ctx.save();
        ctx.strokeStyle = state.doorUnlocked
          ? `rgba(92, 245, 148, ${0.88 * pulse})`
          : "rgba(245, 179, 66, 0.5)";
        ctx.lineWidth = 3;
        ctx.strokeRect(cx - doorW * 0.5, doorTop, doorW, doorH);

        const badgeW = 112;
        const badgeH = 22;
        const badgeY = doorTop - 30;
        ctx.fillStyle = state.doorUnlocked ? "rgba(18, 52, 28, 0.92)" : "rgba(28, 15, 6, 0.88)";
        ctx.strokeStyle = state.doorUnlocked ? "rgba(92, 245, 148, 0.9)" : "rgba(245, 179, 66, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(cx - badgeW * 0.5, badgeY, badgeW, badgeH, 6);
        ctx.fill();
        ctx.stroke();

        ctx.font = "700 10px 'Segoe UI', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = state.doorUnlocked ? "#9effc0" : "rgba(255, 224, 150, 0.8)";
        ctx.fillText(
          state.doorUnlocked ? "DOOR UNLOCKED" : "DOOR SEALED",
          cx,
          badgeY + 14.5
        );
        ctx.restore();
      }

