// Amber Spectroscope - Playable explorer character & animations

      function updatePlayer(dt) {
        player.animTime += dt;

        // Allow movement once the player enters the game from the main menu
        const moveInput = state.inGame ? (keys.right ? 1 : 0) - (keys.left ? 1 : 0) : 0;

        if (moveInput !== 0) {
          player.vx += moveInput * player.accel * dt;
          if (Math.abs(player.vx) > player.speed) {
            player.vx = Math.sign(player.vx) * player.speed;
          }
          player.facing = moveInput;
        } else {
          // Smooth deceleration
          const decel = player.friction * dt;
          if (Math.abs(player.vx) <= decel) player.vx = 0;
          else player.vx -= Math.sign(player.vx) * decel;
        }

        // Jump
        if (state.inGame && keys.jump && player.onGround) {
          player.vy = player.jumpForce;
          player.onGround = false;
          playChime(330, 0.14);
        }

        // Apply gravity & motion
        const prevY = player.y;
        player.vy += player.gravity * dt;
        player.x += player.vx * dt;
        player.y += player.vy * dt;

        // One-way platform landing collision
        player.onGround = false;
        if (player.vy >= 0) {
          for (const plat of platforms) {
            const withinX = player.x > plat.x + 8 && player.x < plat.x + plat.w - 8;
            const crossedTop = prevY <= plat.y + 4 && player.y >= plat.y;
            if (withinX && crossedTop) {
              player.y = plat.y;
              player.vy = 0;
              player.onGround = true;
              break;
            }
          }
        }

        // Floor collision
        if (player.y >= PLAYER_GROUND_Y) {
          player.y = PLAYER_GROUND_Y;
          player.vy = 0;
          player.onGround = true;
        }

        // Conveyor belt carry effect when explorer stands on a belt
        if (player.onGround && player.y === PLAYER_GROUND_Y) {
          for (const belt of conveyors) {
            if (player.x >= belt.x && player.x <= belt.x + belt.w) {
              player.x += belt.dir * belt.speed * 0.85 * dt;
              break;
            }
          }
        }

        // Keep explorer strictly inside cavern boundaries
        if (player.x < PLAYER_MIN_X) {
          player.x = PLAYER_MIN_X;
          player.vx = 0;
        } else if (player.x > PLAYER_MAX_X) {
          player.x = PLAYER_MAX_X;
          player.vx = 0;
        }

        // Animation state machine
        if (!player.onGround) {
          player.animState = "jump";
        } else if (Math.abs(player.vx) > 18) {
          player.animState = "walk";
        } else {
          player.animState = "idle";
        }
      }

      function drawPlayer() {
        const px = player.x;
        const py = player.y;
        const dir = player.facing;

        // Animation pose values
        const t = player.animTime;
        let bobY = 0;
        let legSwing = 0;
        let armSwing = 0;
        let cloakTilt = 0;

        if (player.animState === "idle") {
          bobY = Math.sin(t * 2.8) * 2.2;
          cloakTilt = Math.sin(t * 2.1) * 0.08;
        } else if (player.animState === "walk") {
          const speedRatio = Math.min(1, Math.abs(player.vx) / player.speed);
          bobY = -Math.abs(Math.sin(t * 10)) * 5.5 * speedRatio;
          legSwing = Math.sin(t * 10) * 0.52 * speedRatio;
          armSwing = -Math.sin(t * 10) * 0.42 * speedRatio;
          cloakTilt = -0.22 * speedRatio + Math.sin(t * 10) * 0.08;
        } else {
          // Jumping pose
          bobY = -4;
          legSwing = player.vy < 0 ? 0.36 : -0.26;
          armSwing = -0.58;
          cloakTilt = -0.34;
        }

        // Ground contact shadow (shrinks as player jumps higher)
        const heightAboveFloor = Math.max(0, PLAYER_GROUND_Y - py);
        const shadowScale = Math.max(0.45, 1 - heightAboveFloor / 260);
        ctx.save();
        ctx.fillStyle = `rgba(0, 0, 0, ${0.46 * shadowScale})`;
        ctx.beginPath();
        ctx.ellipse(px, PLAYER_GROUND_Y + 4, 24 * shadowScale, 6.5 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        if (playerHitTimer > 0 && Math.floor(state.time * 18) % 2 === 0) {
          ctx.globalAlpha = 0.45;
        }
        ctx.translate(px, py + bobY);
        ctx.scale(dir, 1);

        // Soft headlamp beam casting forward
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const beam = ctx.createLinearGradient(12, -56, 155, -24);
        beam.addColorStop(0, "rgba(255, 224, 130, 0.34)");
        beam.addColorStop(0.55, "rgba(245, 168, 36, 0.1)");
        beam.addColorStop(1, "rgba(245, 168, 36, 0)");
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(10, -56);
        ctx.lineTo(155, -96);
        ctx.lineTo(155, 8);
        ctx.lineTo(10, -50);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Back leg
        ctx.save();
        ctx.translate(-3, -24);
        ctx.rotate(-legSwing);
        ctx.fillStyle = "#2b1d12";
        ctx.fillRect(-4.5, 0, 9, 22);
        ctx.fillStyle = "#4c321d";
        ctx.fillRect(-4.5, 18, 12, 6);
        ctx.restore();

        // Back arm
        ctx.save();
        ctx.translate(-2, -42);
        ctx.rotate(-armSwing);
        ctx.fillStyle = "#5c391e";
        ctx.fillRect(-3.5, 0, 7, 19);
        ctx.restore();

        // Flowing explorer cloak / scarf
        ctx.save();
        ctx.translate(-6, -44);
        ctx.rotate(cloakTilt);
        ctx.fillStyle = "#923d13";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-18, 18);
        ctx.lineTo(-12, 34);
        ctx.lineTo(4, 24);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Front leg
        ctx.save();
        ctx.translate(4, -24);
        ctx.rotate(legSwing);
        ctx.fillStyle = "#3b2717";
        ctx.fillRect(-4.5, 0, 9, 22);
        ctx.fillStyle = "#5e3d23";
        ctx.fillRect(-4.5, 18, 13, 6);
        ctx.restore();

        // Torso / explorer coat
        const coatGrad = ctx.createLinearGradient(-12, -48, 12, -18);
        coatGrad.addColorStop(0, "#7c4b25");
        coatGrad.addColorStop(1, "#4a2a13");
        ctx.fillStyle = coatGrad;
        ctx.beginPath();
        ctx.roundRect(-11, -46, 22, 26, 6);
        ctx.fill();

        // Belt & glowing amber vial
        ctx.fillStyle = "#26160a";
        ctx.fillRect(-11, -28, 22, 5);
        ctx.fillStyle = "#ffd36b";
        ctx.shadowColor = "#f59e0b";
        ctx.shadowBlur = 8;
        ctx.fillRect(4, -29, 5, 7);
        ctx.shadowBlur = 0;

        // Head
        ctx.fillStyle = "#f2c6a0";
        ctx.beginPath();
        ctx.arc(1, -55, 10.5, 0, Math.PI * 2);
        ctx.fill();

        // Eye
        ctx.fillStyle = "#1d120a";
        ctx.beginPath();
        ctx.arc(6, -56, 1.7, 0, Math.PI * 2);
        ctx.fill();

        // Explorer wide-brim hat
        ctx.fillStyle = "#4d2f18";
        ctx.beginPath();
        ctx.ellipse(0, -62, 18, 4.5, -0.05, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(-10, -73, 20, 12, 4);
        ctx.fill();
        ctx.fillStyle = "#c98524";
        ctx.fillRect(-10, -65, 20, 3);

        // Glowing headlamp crystal on hat
        ctx.fillStyle = "#fff2bd";
        ctx.shadowColor = "#ffb830";
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(10, -66, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Front arm
        ctx.save();
        ctx.translate(4, -42);
        ctx.rotate(armSwing);
        ctx.fillStyle = "#7a4c28";
        ctx.fillRect(-3.5, 0, 7, 19);
        ctx.fillStyle = "#f2c6a0";
        ctx.beginPath();
        ctx.arc(0, 20, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.restore();
      }

