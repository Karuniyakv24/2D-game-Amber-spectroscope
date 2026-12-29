// Amber Spectroscope - Platforms, conveyor belts, resin hazards & hidden crystals

      function drawPlatforms() {
        for (const p of platforms) {
          // Underside drop shadow
          ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
          ctx.fillRect(p.x + 6, p.y + p.h, p.w - 12, 10);

          // Carved stone platform body
          const grad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
          grad.addColorStop(0, "#4a2c15");
          grad.addColorStop(0.45, "#2b180a");
          grad.addColorStop(1, "#160c04");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.roundRect(p.x, p.y, p.w, p.h, 5);
          ctx.fill();

          // Glowing amber top rim for clear visibility
          ctx.strokeStyle = "rgba(255, 206, 95, 0.52)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(p.x + 4, p.y + 1);
          ctx.lineTo(p.x + p.w - 4, p.y + 1);
          ctx.stroke();

          // Stone block seams
          ctx.strokeStyle = "rgba(0, 0, 0, 0.42)";
          ctx.lineWidth = 1.2;
          for (let sx = p.x + 52; sx < p.x + p.w - 20; sx += 52) {
            ctx.beginPath();
            ctx.moveTo(sx, p.y + 2);
            ctx.lineTo(sx, p.y + p.h - 2);
            ctx.stroke();
          }
        }
      }


      function drawConveyors() {
        const flashRatio = beltReversalFlash > 0 ? beltReversalFlash / 1.4 : 0;

        for (const belt of conveyors) {
          // Reversal flash halo when direction flips on every 3rd activation
          if (flashRatio > 0) {
            ctx.save();
            ctx.strokeStyle = `rgba(255, 118, 64, ${0.85 * flashRatio})`;
            ctx.lineWidth = 6 * flashRatio;
            ctx.beginPath();
            ctx.roundRect(belt.x - 4, belt.y - 4, belt.w + 8, belt.h + 8, 9);
            ctx.stroke();
            ctx.restore();
          }

          // Belt frame
          ctx.fillStyle = "#1b1007";
          ctx.strokeStyle = flashRatio > 0
            ? `rgba(255, 145, 72, ${0.5 + 0.5 * flashRatio})`
            : "rgba(245, 179, 66, 0.5)";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(belt.x, belt.y, belt.w, belt.h, 7);
          ctx.fill();
          ctx.stroke();

          // Visible direction indicator badge above each belt
          ctx.save();
          ctx.font = "700 11px 'Segoe UI', system-ui, sans-serif";
          ctx.textAlign = "center";
          const arrow = belt.dir > 0 ? ">>> RIGHT" : "LEFT <<<";
          ctx.fillStyle = flashRatio > 0 ? "#ffae66" : "rgba(255, 224, 140, 0.72)";
          ctx.fillText(
            flashRatio > 0 ? `REVERSED! ${arrow}` : arrow,
            belt.x + belt.w * 0.5,
            belt.y - 18
          );
          ctx.restore();

          // Animated moving tread chevrons
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(belt.x + 6, belt.y + 1, belt.w - 12, belt.h - 2, 6);
          ctx.clip();

          const spacing = 22;
          const offset = (state.time * belt.speed * belt.dir) % spacing;
          ctx.strokeStyle = "rgba(255, 206, 95, 0.55)";
          ctx.lineWidth = 2;
          for (let tx = belt.x - spacing; tx < belt.x + belt.w + spacing; tx += spacing) {
            const cx = tx + offset;
            ctx.beginPath();
            ctx.moveTo(cx - belt.dir * 5, belt.y + 3);
            ctx.lineTo(cx + belt.dir * 4, belt.y + belt.h * 0.5);
            ctx.lineTo(cx - belt.dir * 5, belt.y + belt.h - 3);
            ctx.stroke();
          }
          ctx.restore();

          // Brass rollers at both ends
          const ends = [belt.x + 7, belt.x + belt.w - 7];
          for (const ex of ends) {
            ctx.save();
            ctx.translate(ex, belt.y + belt.h * 0.5);
            ctx.rotate(state.time * 4 * belt.dir);
            ctx.fillStyle = "#7a4d22";
            ctx.beginPath();
            ctx.arc(0, 0, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#ffd36b";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(-4, 0);
            ctx.lineTo(4, 0);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Glowing amber resin cores transported on the belts
        for (const obj of beltObjects) {
          const belt = conveyors[obj.beltIndex];
          if (!belt) continue;
          const cy = belt.y - obj.r + 1;
          const glow = 0.78 + Math.sin(state.time * 3.2 + obj.phase) * 0.22;

          const halo = ctx.createRadialGradient(obj.x, cy, 2, obj.x, cy, 24);
          halo.addColorStop(0, `rgba(255, 214, 98, ${0.55 * glow})`);
          halo.addColorStop(1, "rgba(255, 160, 20, 0)");
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(obj.x, cy, 24, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#ffd66b";
          ctx.strokeStyle = "#fff2bd";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(obj.x, cy - obj.r);
          ctx.lineTo(obj.x + obj.r, cy);
          ctx.lineTo(obj.x, cy + obj.r);
          ctx.lineTo(obj.x - obj.r, cy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }

      function drawResinDrops() {
        if (currentLevel === 1) return;
        for (const d of resinDrops) {
          // Subtle warning drip bead at ceiling when charging
          if (!d.active) {
            const charge = Math.max(0.2, 1 - d.timer / 2.2);
            ctx.save();
            ctx.fillStyle = `rgba(255, 138, 28, ${0.45 + charge * 0.45})`;
            ctx.beginPath();
            ctx.arc(d.x, d.startY + 4, 3 + charge * 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            continue;
          }

          // Falling glowing teardrop hazard
          ctx.save();
          const halo = ctx.createRadialGradient(d.x, d.y, 2, d.x, d.y, 24);
          halo.addColorStop(0, "rgba(255, 148, 32, 0.65)");
          halo.addColorStop(1, "rgba(255, 92, 16, 0)");
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(d.x, d.y, 24, 0, Math.PI * 2);
          ctx.fill();

          const grad = ctx.createLinearGradient(d.x, d.y - d.r * 1.6, d.x, d.y + d.r);
          grad.addColorStop(0, "#ffe484");
          grad.addColorStop(0.55, "#ff7b14");
          grad.addColorStop(1, "#a62a03");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y - d.r * 1.8);
          ctx.quadraticCurveTo(d.x + d.r * 1.25, d.y + d.r * 0.15, d.x, d.y + d.r);
          ctx.quadraticCurveTo(d.x - d.r * 1.25, d.y + d.r * 0.15, d.x, d.y - d.r * 1.8);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      function drawHiddenCrystals() {
        for (const hc of hiddenCrystals) {
          if (hc.collected) continue;
          const bob = Math.sin(state.time * 3 + hc.phase) * 5;
          const cy = hc.y + bob;

          ctx.save();
          const halo = ctx.createRadialGradient(hc.x, cy, 2, hc.x, cy, 22);
          halo.addColorStop(0, "rgba(255, 232, 125, 0.72)");
          halo.addColorStop(1, "rgba(255, 175, 32, 0)");
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(hc.x, cy, 22, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#fff0a6";
          ctx.strokeStyle = "#f59e0b";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(hc.x, cy - 11);
          ctx.lineTo(hc.x + 8, cy);
          ctx.lineTo(hc.x, cy + 11);
          ctx.lineTo(hc.x - 8, cy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      function drawHardenedResin() {
        for (const r of hardenedResin) {
          // Smooth transition: 0 -> 1 over first 0.5s (liquid orange -> solid amber)
          const harden = Math.min(1, r.age / 0.5);
          // Fade out over last 0.8s before disappearing
          const fade = r.age > r.life - 0.8 ? Math.max(0, (r.life - r.age) / 0.8) : 1;

          ctx.save();
          ctx.globalAlpha = fade;

          // Glow halo shifts from hot liquid orange to cool golden amber
          const halo = ctx.createRadialGradient(r.x, r.y - r.h * 0.5, 4, r.x, r.y - r.h * 0.5, 34);
          halo.addColorStop(0, harden < 1 ? "rgba(255, 138, 28, 0.55)" : "rgba(255, 206, 86, 0.32)");
          halo.addColorStop(1, "rgba(255, 150, 20, 0)");
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(r.x, r.y - r.h * 0.5, 34, 0, Math.PI * 2);
          ctx.fill();

          // Liquid mound flattens slightly then crystallizes into a solid faceted amber block
          const hw = r.w * (0.58 - harden * 0.08);
          const hh = r.h * (0.55 + harden * 0.45);
          const bodyGrad = ctx.createLinearGradient(r.x, r.y - hh, r.x, r.y);
          if (harden < 0.7) {
            bodyGrad.addColorStop(0, "#ffe484");
            bodyGrad.addColorStop(0.55, "#ff7b14");
            bodyGrad.addColorStop(1, "#a62a03");
          } else {
            bodyGrad.addColorStop(0, "#ffe7a0");
            bodyGrad.addColorStop(0.55, "#d98214");
            bodyGrad.addColorStop(1, "#6b3305");
          }

          ctx.fillStyle = bodyGrad;
          ctx.strokeStyle = harden < 1 ? "#ffd36b" : "#fff0b3";
          ctx.lineWidth = harden < 1 ? 1.5 : 2;
          ctx.beginPath();
          ctx.moveTo(r.x - hw, r.y);
          ctx.lineTo(r.x - hw * 0.65, r.y - hh * 0.88);
          ctx.lineTo(r.x, r.y - hh);
          ctx.lineTo(r.x + hw * 0.68, r.y - hh * 0.84);
          ctx.lineTo(r.x + hw, r.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.restore();
        }
      }

