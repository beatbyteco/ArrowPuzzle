import { GameConfig } from '../config/GameConfig.js';

export class LevelGenerator {
  constructor() {}

  // Generate a solvable level for a given level index
  generate(level) {
    const config = GameConfig.getLevelConfig(level);
    const w = config.width;
    const h = config.height;
    const snakeCount = config.snakeCount;
    
    let snakes = [];
    let occupiedCells = new Set(); // Stores "x,y" of all snake segments on the board

    // Helper to get key
    const cellKey = (x, y) => `${x},${y}`;

    // Loop in reverse clearing order
    // S_n is generated first, S_1 is generated last.
    // Each new snake's exit path must not hit any already generated snakes.
    for (let sIdx = 0; sIdx < snakeCount; sIdx++) {
      let placed = false;
      
      // Try generating a snake with retries
      for (let retry = 0; retry < 100; retry++) {
        // 1. Choose a random unoccupied starting grid cell
        const startX = Math.floor(Math.random() * w);
        const startY = Math.floor(Math.random() * h);
        if (occupiedCells.has(cellKey(startX, startY))) continue;

        // 2. Perform a random walk to create a winding path
        const length = Math.floor(Math.random() * (config.maxLength - config.minLength + 1)) + config.minLength;
        const path = [{ x: startX, y: startY }];
        let current = { x: startX, y: startY };
        let walkSuccess = true;

        for (let l = 0; l < length; l++) {
          const neighbors = this.getUnoccupiedNeighbors(current.x, current.y, w, h, occupiedCells, path);
          if (neighbors.length === 0) {
            // Cannot grow path to desired length.
            // If it meets minLength, we can still accept it!
            if (path.length >= config.minLength + 1) {
              break;
            } else {
              walkSuccess = false;
              break;
            }
          }
          // Select a random neighbor and add to path
          const next = neighbors[Math.floor(Math.random() * neighbors.length)];
          path.push(next);
          current = next;
        }

        if (!walkSuccess || path.length < 2) continue;

        // 3. Test both end-points as the potential "Head" of the snake
        // Config A: path[path.length - 1] is Head, pointing in direction (path[last] - path[last-1])
        // Config B: path[0] is Head, pointing in direction (path[0] - path[1])
        const headOptions = [
          {
            headIdx: path.length - 1,
            dir: {
              x: path[path.length - 1].x - path[path.length - 2].x,
              y: path[path.length - 1].y - path[path.length - 2].y
            },
            orderedPath: [...path]
          },
          {
            headIdx: 0,
            dir: {
              x: path[0].x - path[1].x,
              y: path[0].y - path[1].y
            },
            orderedPath: [...path].reverse() // Reverse so head is the last element
          }
        ];

        // Shuffle head options to add randomness
        if (Math.random() > 0.5) headOptions.reverse();

        let validConfig = null;
        for (const opt of headOptions) {
          // Calculate exit trajectory
          const head = opt.orderedPath[opt.orderedPath.length - 1];
          const exitTrajectory = this.calculateExitTrajectory(head, opt.dir, w, h);
          
          // Verify that this exit trajectory does not overlap with any EXISTING occupied cells
          let intersects = false;
          for (const exitPt of exitTrajectory) {
            if (occupiedCells.has(cellKey(exitPt.x, exitPt.y))) {
              intersects = true;
              break;
            }
          }

          if (!intersects) {
            validConfig = {
              points: opt.orderedPath,
              direction: opt.dir,
              trajectory: [...opt.orderedPath, ...exitTrajectory]
            };
            break;
          }
        }

        // 4. If we found a valid non-colliding exit trajectory, place the snake!
        if (validConfig) {
          const newSnake = {
            id: `snake_${sIdx}_${Date.now()}_${Math.floor(Math.random()*1000)}`,
            points: validConfig.points,
            trajectory: validConfig.trajectory,
            direction: validConfig.direction,
            length: validConfig.points.length - 1,
            animOffset: 0,
            state: 'idle'
          };
          
          snakes.push(newSnake);
          
          // Mark all points of this snake as occupied
          newSnake.points.forEach(pt => {
            occupiedCells.add(cellKey(pt.x, pt.y));
          });
          
          placed = true;
          break;
        }
      }

      // If we couldn't place a snake after 100 retries, we stop adding to keep it stable
      if (!placed) {
        console.warn(`Could only place ${snakes.length} out of requested ${snakeCount} snakes.`);
        break;
      }
    }

    // Since we generated in reverse clearing order (S_n ... S_1),
    // we should reverse the array so that S_1 is at the end, or it doesn't matter.
    // Reversing makes the rendering order/clearing check standard.
    snakes.reverse();
    return {
      width: w,
      height: h,
      snakes
    };
  }

  // Get neighboring cells that are inside the grid and not occupied
  getUnoccupiedNeighbors(x, y, w, h, occupiedCells, currentPath) {
    const dirs = [
      { x: 0, y: -1 }, // Up
      { x: 0, y: 1 },  // Down
      { x: -1, y: 0 }, // Left
      { x: 1, y: 0 }   // Right
    ];
    const neighbors = [];

    dirs.forEach(d => {
      const nx = x + d.x;
      const ny = y + d.y;
      
      // Check boundaries
      if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
        const key = `${nx},${ny}`;
        // Check if occupied on the board
        if (!occupiedCells.has(key)) {
          // Also check if already in the current snake path being grown
          const inCurrentPath = currentPath.some(pt => pt.x === nx && pt.y === ny);
          if (!inCurrentPath) {
            neighbors.push({ x: nx, y: ny });
          }
        }
      }
    });

    return neighbors;
  }

  // Project a line from the head in direction dir until it leaves the grid boundaries
  calculateExitTrajectory(head, dir, w, h) {
    const trajectory = [];
    let cx = head.x + dir.x;
    let cy = head.y + dir.y;
    
    // Add points in exit direction until out of bounds (plus 2 padding frames outside grid)
    while (cx >= -1 && cx <= w && cy >= -1 && cy <= h) {
      trajectory.push({ x: cx, y: cy });
      cx += dir.x;
      cy += dir.y;
    }
    
    // Extra offscreen points to make sure it slides fully out of view
    trajectory.push({ x: cx, y: cy });
    trajectory.push({ x: cx + dir.x, y: cy + dir.y });
    
    return trajectory;
  }
}
export default LevelGenerator;
