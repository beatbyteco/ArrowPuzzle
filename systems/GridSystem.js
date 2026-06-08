import { GameConfig } from '../config/GameConfig.js';

export class GridSystem {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    
    this.gridWidth = 6;
    this.gridHeight = 6;
    this.zoomScale = 1.0;
    
    // Layout parameters (stored in logical CSS pixels)
    this.padding = 40;        // Padding around grid in pixels
    this.cellSize = 48;       // Spacing between dots in pixels
    this.offsetX = 0;         // Calculated center offset X
    this.offsetY = 0;         // Calculated center offset Y
  }

  // Set grid size and calculate cell dimensions to fit canvas
  resize(width, height) {
    this.gridWidth = width;
    this.gridHeight = height;
    
    this.calculateLayout();
  }

  calculateLayout() {
    // Calculate layout using logical CSS dimensions (not physical device pixels)
    const dpi = window.devicePixelRatio || 1;
    const w = this.canvas.width / dpi;
    const h = this.canvas.height / dpi;
    
    // Responsive padding based on width
    this.padding = w < 480 ? 20 : 40;
    
    // Dynamic cellSize based on grid dimensions to fit canvas nicely
    const maxAvailableWidth = w - this.padding * 2;
    const maxAvailableHeight = h - this.padding * 4.5; // Extra space for HUD and bottom bar
    
    const sizeX = maxAvailableWidth / (this.gridWidth - 1 || 1);
    const sizeY = maxAvailableHeight / (this.gridHeight - 1 || 1);
    
    // Responsive min cell size (down to 15px) so it never overflows narrow viewports
    this.cellSize = Math.min(Math.max(Math.min(sizeX, sizeY), 15), 75);
    
    // Calculate top-left starting position to keep grid centered
    const totalGridWidth = (this.gridWidth - 1) * this.cellSize;
    const totalGridHeight = (this.gridHeight - 1) * this.cellSize;
    
    this.offsetX = (w - totalGridWidth) / 2;
    this.offsetY = (h - totalGridHeight) / 2 - 15; // Centered with bias
  }

  // Convert grid coordinates to screen logical CSS pixel coordinates
  gridToPixel(gx, gy) {
    const px = this.offsetX + gx * this.cellSize;
    const py = this.offsetY + gy * this.cellSize;
    return { x: px, y: py };
  }

  // Convert screen logical CSS pixel coordinates back to grid coordinates
  pixelToGrid(px, py) {
    const gx = (px - this.offsetX) / this.cellSize;
    const gy = (py - this.offsetY) / this.cellSize;
    return { x: gx, y: gy };
  }

  // Render the background grid of dots
  drawGrid(isDarkMode) {
    this.ctx.save();
    
    // Apply zoom about the logical center of the canvas
    const dpi = window.devicePixelRatio || 1;
    const cx = this.canvas.width / (2 * dpi);
    const cy = this.canvas.height / (2 * dpi);
    this.ctx.translate(cx, cy);
    this.ctx.scale(this.zoomScale, this.zoomScale);
    this.ctx.translate(-cx, -cy);

    // 1. Draw distinct Card Background for the active puzzle board
    const totalGridWidth = (this.gridWidth - 1) * this.cellSize;
    const totalGridHeight = (this.gridHeight - 1) * this.cellSize;
    const boardPadding = this.cellSize * 0.7; // Padding around the dots border
    
    const boardX = this.offsetX - boardPadding;
    const boardY = this.offsetY - boardPadding;
    const boardW = totalGridWidth + boardPadding * 2;
    const boardH = totalGridHeight + boardPadding * 2;
    
    const boardBg = isDarkMode ? '#1e293b' : '#ffffff';
    const boardStroke = isDarkMode ? 'rgba(51, 65, 85, 0.4)' : 'rgba(226, 232, 240, 0.8)';
    
    // Smooth card drop shadow for premium appearance
    this.ctx.shadowColor = isDarkMode ? 'rgba(0, 0, 0, 0.3)' : 'rgba(15, 23, 42, 0.04)';
    this.ctx.shadowBlur = 24;
    this.ctx.shadowOffsetY = 8;
    
    this.drawRoundedRect(boardX, boardY, boardW, boardH, 20, boardBg, boardStroke, 1.5);
    
    // Reset shadow state
    this.ctx.shadowColor = 'transparent';
    this.ctx.shadowBlur = 0;
    this.ctx.shadowOffsetY = 0;

    // 2. Draw Grid Dots (darkened and made distinct as requested)
    const dotColor = isDarkMode ? 'rgba(226, 232, 240, 0.28)' : 'rgba(15, 23, 42, 0.22)';
    
    for (let x = 0; x < this.gridWidth; x++) {
      for (let y = 0; y < this.gridHeight; y++) {
        const pos = this.gridToPixel(x, y);
        this.ctx.beginPath();
        this.ctx.arc(pos.x, pos.y, 2.5, 0, Math.PI * 2);
        this.ctx.fillStyle = dotColor;
        this.ctx.fill();
      }
    }

    this.ctx.restore();
  }

  // Draw rounded rectangle helper
  drawRoundedRect(x, y, w, h, r, fill, stroke, strokeWidth) {
    this.ctx.beginPath();
    this.ctx.moveTo(x + r, y);
    this.ctx.lineTo(x + w - r, y);
    this.ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    this.ctx.lineTo(x + w, y + h - r);
    this.ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    this.ctx.lineTo(x + r, y + h);
    this.ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    this.ctx.lineTo(x, y + r);
    this.ctx.quadraticCurveTo(x, y, x + r, y);
    this.ctx.closePath();
    
    if (fill) {
      this.ctx.fillStyle = fill;
      this.ctx.fill();
    }
    if (stroke) {
      this.ctx.strokeStyle = stroke;
      this.ctx.lineWidth = strokeWidth || 1;
      this.ctx.stroke();
    }
  }

  // Render a single snake/arrow path on the grid matching the Play Store reference
  drawSnake(snake, isDarkMode, skinColors) {
    this.ctx.save();
    
    // Apply zoom about the logical center of the canvas
    const dpi = window.devicePixelRatio || 1;
    const cx = this.canvas.width / (2 * dpi);
    const cy = this.canvas.height / (2 * dpi);
    this.ctx.translate(cx, cy);
    this.ctx.scale(this.zoomScale, this.zoomScale);
    this.ctx.translate(-cx, -cy);

    // Get interpolated screen points along the trajectory
    const renderPoints = this.getRenderPoints(snake);
    if (renderPoints.length < 2) {
      this.ctx.restore();
      return;
    }

    // Resolve contrast overrides for the default skin in dark mode
    let colors = [...skinColors];
    if (snake.skinId === 'default' || (colors[0] === '#1e293b' && colors[1] === '#1e293b')) {
      if (isDarkMode) {
        colors = ['#f1f5f9', '#f1f5f9']; // crisp white/silver in dark mode
      } else {
        colors = ['#0f172a', '#0f172a']; // solid charcoal-black in light mode
      }
    }

    // Proportions: Shaft width (approx 35-40% of total arrow width)
    const shaftWidth = this.cellSize * 0.18;

    // 1. Draw Path Line (Shaft)
    this.ctx.beginPath();
    this.ctx.moveTo(renderPoints[0].x, renderPoints[0].y);
    for (let i = 1; i < renderPoints.length; i++) {
      this.ctx.lineTo(renderPoints[i].x, renderPoints[i].y);
    }

    this.ctx.lineWidth = shaftWidth;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    
    // Create modern linear gradient along path
    let gradient = this.ctx.createLinearGradient(
      renderPoints[0].x, renderPoints[0].y,
      renderPoints[renderPoints.length - 1].x, renderPoints[renderPoints.length - 1].y
    );
    
    colors.forEach((color, idx) => {
      gradient.addColorStop(idx / (colors.length - 1), color);
    });
    
    this.ctx.strokeStyle = gradient;
    this.ctx.stroke();

    // 2. Draw Arrow Head symbol at the lead cell
    const headIndex = renderPoints.length - 1;
    const head = renderPoints[headIndex];
    const prev = renderPoints[headIndex - 1];
    
    // Calculate heading direction
    const dx = head.x - prev.x;
    const dy = head.y - prev.y;
    const angle = Math.atan2(dy, dx);
    
    // Use the final color (head color) for the arrowhead symbol
    const headColor = colors[colors.length - 1];
    this.drawArrowHead(head.x, head.y, angle, shaftWidth, headColor);

    this.ctx.restore();
  }

  // Draw arrow head at coordinates with rotation, seamless connection, and rounded corners
  drawArrowHead(x, y, angle, shaftWidth, color) {
    this.ctx.save();
    this.ctx.translate(x, y);
    this.ctx.rotate(angle);
    
    this.ctx.fillStyle = color;
    this.ctx.strokeStyle = color;
    
    // Proportions:
    // - Triangle width: 2.2x to 2.5x the shaft width
    // - Triangle height: 1.2x to 1.5x the shaft width
    const triWidth = shaftWidth * 2.5;
    const triHeight = shaftWidth * 1.35;
    
    // Base overlap to connect directly to the shaft with no gap
    const overlap = shaftWidth * 0.15;
    const xBase = -overlap;
    
    const x1 = xBase;
    const y1 = -triWidth / 2;
    
    const x2 = triHeight - overlap;
    const y2 = 0;
    
    const x3 = xBase;
    const y3 = triWidth / 2;
    
    // Soften corners (2-4px radius equivalent)
    const cornerRadius = 3.5;
    
    this.ctx.beginPath();
    this.ctx.moveTo((x1 + x2) / 2, (y1 + y2) / 2);
    this.ctx.arcTo(x2, y2, x3, y3, cornerRadius);
    this.ctx.arcTo(x3, y3, x1, y1, cornerRadius);
    this.ctx.arcTo(x1, y1, x2, y2, cornerRadius);
    this.ctx.closePath();
    this.ctx.fill();
    
    this.ctx.restore();
  }

  // Interpolates vertices along the snake's slide trajectory
  getRenderPoints(snake) {
    const traj = snake.trajectory;
    const s = snake.animOffset;
    const len = snake.length;

    const start = s;
    const end = s + len;
    
    const points = [];
    
    // Sample start point (interpolated)
    const startPt = this.getPointOnTrajectory(traj, start);
    points.push(this.gridToPixel(startPt.x, startPt.y));
    
    // Sample intermediate integer points
    const firstInteger = Math.ceil(start);
    const lastInteger = Math.floor(end);
    
    for (let k = firstInteger; k <= lastInteger; k++) {
      if (k > start && k < end && k < traj.length) {
        points.push(this.gridToPixel(traj[k].x, traj[k].y));
      }
    }
    
    // Sample end point (interpolated)
    if (end > start && end < traj.length) {
      const endPt = this.getPointOnTrajectory(traj, end);
      points.push(this.gridToPixel(endPt.x, endPt.y));
    }
    
    return points;
  }

  // Interpolate a coordinate along trajectory indices
  getPointOnTrajectory(trajectory, t) {
    if (t <= 0) return { x: trajectory[0].x, y: trajectory[0].y };
    if (t >= trajectory.length - 1) {
      const last = trajectory[trajectory.length - 1];
      return { x: last.x, y: last.y };
    }
    
    const idx = Math.floor(t);
    const f = t - idx;
    
    const p1 = trajectory[idx];
    const p2 = trajectory[idx + 1];
    
    return {
      x: p1.x * (1 - f) + p2.x * f,
      y: p1.y * (1 - f) + p2.y * f
    };
  }
}
export default GridSystem;
