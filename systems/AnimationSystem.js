import { GameConfig } from '../config/GameConfig.js';
import { audioInstance } from '../managers/AudioManager.js';

export class AnimationSystem {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    
    this.particles = [];
    this.shakeIntensity = 0;
    this.shakeDuration = 0;
  }

  // Set screen shake
  triggerShake(duration = 12, intensity = 6) {
    this.shakeDuration = duration;
    this.shakeIntensity = intensity;
  }

  // Update screen shake and return current translation offsets
  updateShake() {
    if (this.shakeDuration > 0) {
      this.shakeDuration--;
      const dx = (Math.random() * 2 - 1) * this.shakeIntensity;
      const dy = (Math.random() * 2 - 1) * this.shakeIntensity;
      return { x: dx, y: dy };
    }
    return { x: 0, y: 0 };
  }

  // Create impact sparks at a coordinate
  spawnImpactParticles(x, y, colors) {
    const count = GameConfig.physics.particleCount;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 3.5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 3 + Math.random() * 4,
        alpha: 1.0,
        decay: 0.02 + Math.random() * 0.02,
        gravity: 0.08
      });
    }
  }

  // Create confetti burst (e.g. on level win)
  spawnConfetti() {
    const colors = ['#f43f5e', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#d946ef'];
    const dpi = window.devicePixelRatio || 1;
    const w = this.canvas.width / dpi;
    const h = this.canvas.height / dpi;
    
    // Spawn from bottom corners
    const leftSource = { x: 0, y: h };
    const rightSource = { x: w, y: h };

    for (let i = 0; i < 40; i++) {
      // Left burst
      let angle = -Math.PI / 4 - Math.random() * (Math.PI / 6);
      let speed = 8 + Math.random() * 8;
      this.particles.push({
        x: leftSource.x,
        y: leftSource.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 5 + Math.random() * 6,
        alpha: 1.0,
        decay: 0.01 + Math.random() * 0.01,
        gravity: 0.15
      });

      // Right burst
      angle = -Math.PI * 3 / 4 + Math.random() * (Math.PI / 6);
      speed = 8 + Math.random() * 8;
      this.particles.push({
        x: rightSource.x,
        y: rightSource.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 5 + Math.random() * 6,
        alpha: 1.0,
        decay: 0.01 + Math.random() * 0.01,
        gravity: 0.15
      });
    }
  }

  // Update active particles
  updateParticles() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      if (p.gravity) p.vy += p.gravity;
      p.alpha -= p.decay;
      
      if (p.alpha <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  // Draw active particles
  drawParticles() {
    this.ctx.save();
    this.particles.forEach(p => {
      this.ctx.globalAlpha = p.alpha;
      this.ctx.fillStyle = p.color;
      this.ctx.beginPath();
      // Draw small circles/rects
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fill();
    });
    this.ctx.restore();
  }

  // Update sliding snakes
  updateSnakes(snakes, gridSystem, onCollision, onCleared) {
    const slideSpeed = GameConfig.physics.slideSpeed;
    const recoilSpeed = GameConfig.physics.recoilSpeed;
    
    snakes.forEach(snake => {
      if (snake.state === 'sliding') {
        // Slide forward
        snake.animOffset += slideSpeed;
        
        // Check if collision is pre-calculated and reached
        if (snake.hasCollision && snake.animOffset >= snake.collisionLimit) {
          snake.animOffset = snake.collisionLimit;
          snake.state = 'collided';
          
          // Trigger screen shake and sound
          this.triggerShake(10, 6);
          audioInstance.playCollide();
          
          // Calculate screen position of collision for particles
          const headIndex = Math.min(
            Math.floor(snake.collisionLimit + snake.length), 
            snake.trajectory.length - 1
          );
          const collisionCell = snake.trajectory[headIndex];
          const pxCoords = gridSystem.gridToPixel(collisionCell.x, collisionCell.y);
          this.spawnImpactParticles(pxCoords.x, pxCoords.y, ['#ef4444', '#f59e0b', '#ffffff']);
          
          if (onCollision) onCollision(snake);
        } 
        // If no collision, check if exited screen
        else if (!snake.hasCollision && snake.animOffset >= snake.trajectory.length - snake.length - 1) {
          snake.state = 'cleared';
          if (onCleared) onCleared(snake);
        }
      } 
      else if (snake.state === 'collided') {
        // Wait a few frames, then transition to recoiling
        if (!snake.collisionDelay) snake.collisionDelay = 0;
        snake.collisionDelay++;
        if (snake.collisionDelay > 8) {
          snake.collisionDelay = 0;
          snake.state = 'recoiling';
        }
      }
      else if (snake.state === 'recoiling') {
        // Slide backward to starting point
        snake.animOffset -= recoilSpeed;
        if (snake.animOffset <= 0) {
          snake.animOffset = 0;
          snake.state = 'idle';
        }
      }
    });
  }
}
export default AnimationSystem;
