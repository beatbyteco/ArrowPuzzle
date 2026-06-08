import { LevelGenerator } from '../systems/LevelGenerator.js';
import { GameConfig } from '../config/GameConfig.js';

// Setup Mock for import compatibility
console.log("Running solver checks for 100 procedurally generated levels...");

const generator = new LevelGenerator();
let totalLevels = 100;
let successCount = 0;

for (let lvl = 1; lvl <= totalLevels; lvl++) {
  // 1. Generate level board
  const board = generator.generate(lvl);
  const w = board.width;
  const h = board.height;
  let activeSnakes = [...board.snakes];
  
  // 2. Solve level greedily
  let solved = true;
  while (activeSnakes.length > 0) {
    let clearedAny = false;
    
    // Scan all active snakes to see if any has a clear exit trajectory
    for (let sIdx = 0; sIdx < activeSnakes.length; sIdx++) {
      const snake = activeSnakes[sIdx];
      let hasCollision = false;
      const length = snake.length;
      
      // Check its exit path
      for (let i = length + 1; i < snake.trajectory.length; i++) {
        const cell = snake.trajectory[i];
        
        // Overlaps with any OTHER active snake?
        const hitsOther = activeSnakes.some(other => {
          if (other.id === snake.id) return false;
          return other.points.some(pt => pt.x === cell.x && pt.y === cell.y);
        });
        
        if (hitsOther) {
          hasCollision = true;
          break;
        }
      }
      
      // If exit is clear, we can remove this snake from the board!
      if (!hasCollision) {
        activeSnakes.splice(sIdx, 1);
        clearedAny = true;
        break; // Break loop to restart scan with updated board state
      }
    }
    
    // If we scanned all snakes and couldn't clear any, it's a deadlock!
    if (!clearedAny) {
      solved = false;
      break;
    }
  }
  
  if (solved) {
    successCount++;
  } else {
    console.error(`❌ Deadlock detected in Level ${lvl}! Grid size: ${w}x${h}`);
  }
}

console.log(`\n========================================`);
console.log(`Verification Complete: ${successCount} / ${totalLevels} levels solved successfully!`);
console.log(`Success Rate: ${(successCount / totalLevels * 100).toFixed(2)}%`);
console.log(`========================================`);

if (successCount === totalLevels) {
  console.log("✅ SUCCESS: Procedural level generator is 100% solvable!");
  process.exit(0);
} else {
  console.log("❌ FAILURE: Level generator produced unsolvable levels!");
  process.exit(1);
}
