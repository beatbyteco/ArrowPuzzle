export class InputSystem {
  constructor(canvas, gridSystem, onSnakeClicked) {
    this.canvas = canvas;
    this.gridSystem = gridSystem;
    this.onSnakeClicked = onSnakeClicked; // Callback function: (snake) => {}
    
    this.bindEvents();
  }

  bindEvents() {
    // Mouse clicks
    this.canvas.addEventListener('mousedown', (e) => this.handlePress(e.clientX, e.clientY));
    
    // Touch taps
    this.canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length > 0) {
        const touch = e.touches[0];
        this.handlePress(touch.clientX, touch.clientY);
      }
    }, { passive: true });
  }

  handlePress(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;

    // Adjust for camera scale (zoomScale) about the logical center of the canvas
    const dpi = window.devicePixelRatio || 1;
    const cx = this.canvas.width / (2 * dpi);
    const cy = this.canvas.height / (2 * dpi);
    
    const zoomedPx = cx + (px - cx) / this.gridSystem.zoomScale;
    const zoomedPy = cy + (py - cy) / this.gridSystem.zoomScale;

    // Convert pixel to grid coordinates
    const gridPos = this.gridSystem.pixelToGrid(zoomedPx, zoomedPy);
    
    // Check if player clicked near any snake
    if (this.onSnakeClicked) {
      this.onSnakeClicked(gridPos);
    }
  }

  // Calculate distance from point P to line segment AB in grid coordinates
  getDistanceToSegment(p, a, b) {
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const apx = p.x - a.x;
    const apy = p.y - a.y;

    const ab2 = abx * abx + aby * aby;
    if (ab2 === 0) return Math.sqrt(apx * apx + apy * apy);

    // Project point P onto segment AB
    let t = (apx * abx + apy * aby) / ab2;
    t = Math.max(0, Math.min(1, t)); // Clamp to segment boundaries

    const nearestX = a.x + t * abx;
    const nearestY = a.y + t * aby;
    
    const dx = p.x - nearestX;
    const dy = p.y - nearestY;
    
    return Math.sqrt(dx * dx + dy * dy);
  }

  // Find which snake was clicked
  findClickedSnake(gridPos, snakes) {
    const clickRadius = 0.45; // Touch threshold in grid units
    let bestSnake = null;
    let minDistance = clickRadius;

    // Check distance to all active snakes
    snakes.forEach(snake => {
      if (snake.state !== 'idle') return;

      // Check distance to each segment of the snake path
      for (let i = 0; i < snake.points.length - 1; i++) {
        const a = snake.points[i];
        const b = snake.points[i + 1];
        
        const dist = this.getDistanceToSegment(gridPos, a, b);
        if (dist < minDistance) {
          minDistance = dist;
          bestSnake = snake;
        }
      }
      
      // Also check near the endpoints (in case it is length 0 / single point, though all snakes are length >= 1)
      snake.points.forEach(pt => {
        const dx = gridPos.x - pt.x;
        const dy = gridPos.y - pt.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < minDistance) {
          minDistance = dist;
          bestSnake = snake;
        }
      });
    });

    return bestSnake;
  }
}
export default InputSystem;
