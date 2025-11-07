// ============================================
// INPUT PARAMETERS - Configure these at the top
// ============================================

// Grout settings
let GROUT_THICKNESS = 0.375; // inches
let GROUT_COLOR = [191, 196, 196]; // RGB color for grout (light gray)

// Brick dimensions (in inches)
let BRICK_WIDTH = 7.625;
let BRICK_HEIGHT = 3.625;

// Coursing offset percentage (0-100, 50 = standard running bond, 0 = stack bond)
let COURSING_OFFSET_PERCENTAGE = 50; // Percentage of brick width to offset

// Pattern dimensions (mutable for UI controls)
let NUM_COURSES = 12; // Number of courses (rows) high (must be even)
let NUM_BRICKS_ACROSS = 6; // Number of bricks across for tiling pattern

// Random seed for reproducible patterns (will be set by slider)
let RANDOM_SEED = 123; // Change this to get different random brick arrangements

// Brick colors (RGB values) - 9 options (now mutable for UI changes)
let BRICK_COLOR_1 = [215, 205, 205];   
let BRICK_COLOR_2 = [128, 128, 128];   
let BRICK_COLOR_3 = [90, 90, 90];   
let BRICK_COLOR_4 = [227, 218, 218];   
let BRICK_COLOR_5 = [160, 82, 45];   
let BRICK_COLOR_6 = [210, 180, 140]; 
let BRICK_COLOR_7 = [184, 134, 11];  
let BRICK_COLOR_8 = [128, 128, 128]; 
let BRICK_COLOR_9 = [101, 67, 33];   

// Brick percentages (should total 100%)
// All 9 colors are always active
let activeColorIndices = [0, 1, 2, 3, 4, 5, 6, 7, 8]; // All colors (0-8)
let BRICK_PERCENTAGE_1 = 80;
let BRICK_PERCENTAGE_2 = 10;
let BRICK_PERCENTAGE_3 = 5;
let BRICK_PERCENTAGE_4 = 5;
let BRICK_PERCENTAGE_5 = 0;
let BRICK_PERCENTAGE_6 = 0;
let BRICK_PERCENTAGE_7 = 0;
let BRICK_PERCENTAGE_8 = 0;
let BRICK_PERCENTAGE_9 = 0;

// Scale factor for display (pixels per inch)
const SCALE = 10; // Adjust this to make the pattern larger/smaller on screen

// Tiling visualization settings
let TILES_HORIZONTAL = 15; // Number of pattern tiles to show horizontally
let TILES_VERTICAL = 15; // Number of pattern tiles to show vertically
const TILE_SCALE = 3; // Base scale factor for tiled view (smaller = more tiles fit on screen)
const SHOW_SINGLE_PATTERN = true; // Show the large single repeating pattern
const SHOW_TILED_PATTERN = true; // Show the tiled pattern view
const PATTERN_SPACING = 20; // Spacing between the two views in pixels

// Zoom control for tiled pattern (can be adjusted via UI)
let tiledPatternZoom = 1.0; // Zoom multiplier for tiled pattern
let tiledPatternPanX = 0; // Pan offset X for tiled pattern
let tiledPatternPanY = 0; // Pan offset Y for tiled pattern
let isDragging = false; // Whether user is currently dragging
let wasDragging = false; // Whether user just finished dragging (to prevent click after drag)
let lastMouseX = 0; // Last mouse X position for dragging
let lastMouseY = 0; // Last mouse Y position for dragging
let tiledPatternStartX = 0; // X position where tiled pattern starts on canvas
let tiledPatternStartY = 0; // Y position where tiled pattern starts on canvas

// ============================================
// END OF INPUT PARAMETERS
// ============================================

let patternWidth; // Width of the repeating pattern in inches
let patternHeight; // Height of the repeating pattern in inches
let brickData = []; // Array to store brick positions and colors

function setup() {
    // Set random seed for reproducible patterns
    randomSeed(RANDOM_SEED);
    
    // Calculate pattern dimensions
    // Pattern width is based on the number of bricks across
    patternWidth = NUM_BRICKS_ACROSS * (BRICK_WIDTH + GROUT_THICKNESS) - GROUT_THICKNESS;
    patternHeight = NUM_COURSES * (BRICK_HEIGHT + GROUT_THICKNESS) - GROUT_THICKNESS;
    
    // Initialize color table UI (must be before generateBrickPattern to set up color refs)
    initializeColorTable();
    
    // Initialize grout color picker
    initializeGroutColorPicker();
    
    // Generate the brick pattern (patternWidth is now defined)
    generateBrickPattern();
    
    // Calculate responsive canvas size
    setupCanvas();
    
    // Update percentages after pattern generation
    updateColorPercentages();
    
    // Draw both patterns
    drawBothPatterns();
    
    // Initialize zoom display
    updateZoomDisplay();
    
    // Initialize tiled pattern dimensions display
    updateTiledPatternDimensions();
}

function calculateCanvasSize() {
    // Get available space (full viewport)
    const availHeight = window.innerHeight;
    const SINGLE_PATTERN_PADDING = 50; 
    
    // Single pattern: fixed 500px width container, but pattern area is 500 - 40 (20px padding each side)
    let singlePatternWidth = 0;
    let singlePatternHeight = 0;
    
    if (SHOW_SINGLE_PATTERN) {
        const COURSING_OFFSET = COURSING_OFFSET_PERCENTAGE / 100;
        const maxExtension = COURSING_OFFSET > 0 ? (NUM_BRICKS_ACROSS * (BRICK_WIDTH + GROUT_THICKNESS) + COURSING_OFFSET * BRICK_WIDTH) - patternWidth : 0;
        const baseWidth = (patternWidth + maxExtension) * SCALE;
        const baseHeight = patternHeight * SCALE;
        
        // Available width for pattern is 500px container minus 40px padding (20px each side)
        const availablePatternWidth = 500 - (SINGLE_PATTERN_PADDING * 2);
        
        // Scale to fit available width
        const scaleX = availablePatternWidth / baseWidth;
        singlePatternWidth = availablePatternWidth;
        singlePatternHeight = baseHeight * scaleX;
        
        // Available height is viewport height minus 40px padding (20px top and bottom)
        const availablePatternHeight = availHeight - (SINGLE_PATTERN_PADDING * 2);
        
        // If height exceeds available space, scale down
        if (singlePatternHeight > availablePatternHeight) {
            const scaleY = availablePatternHeight / singlePatternHeight;
            singlePatternWidth = singlePatternWidth * scaleY;
            singlePatternHeight = availablePatternHeight;
        }
    }
    
    // Tiled pattern: fills remaining width, scale height to fit
    let tiledPatternWidth = 0;
    let tiledPatternHeight = 0;
    
    if (SHOW_TILED_PATTERN) {
        const baseTiledWidth = (patternWidth + GROUT_THICKNESS) * TILE_SCALE * TILES_HORIZONTAL - GROUT_THICKNESS * TILE_SCALE;
        const baseTiledHeight = (patternHeight + GROUT_THICKNESS) * TILE_SCALE * TILES_VERTICAL - GROUT_THICKNESS * TILE_SCALE;
        
        // Available width for tiled pattern (total width - left column - single pattern container)
        // Make sure it fills the entire remaining space
        const availWidth = window.innerWidth - 300 - (SHOW_SINGLE_PATTERN ? 500 : 0);
        
        // Scale to fit available width
        const scaleX = availWidth / baseTiledWidth;
        tiledPatternWidth = availWidth;
        tiledPatternHeight = baseTiledHeight * scaleX;
        
        // If height exceeds available space, scale down
        if (tiledPatternHeight > availHeight) {
            const scaleY = availHeight / tiledPatternHeight;
            tiledPatternWidth = tiledPatternWidth * scaleY;
            tiledPatternHeight = availHeight;
        }
    }
    
    // Canvas spans both patterns side by side
    // For tiled pattern, use full available width to ensure it fills the container
    // For single pattern, use full container width (500px) to include padding area
    const fullTiledWidth = window.innerWidth - 300 - (SHOW_SINGLE_PATTERN ? 500 : 0);
    const singlePatternContainerWidth = SHOW_SINGLE_PATTERN ? 500 : 0; // Full container width including padding
    const canvasWidth = singlePatternContainerWidth + 
                        (SHOW_TILED_PATTERN ? fullTiledWidth : 0);
    const canvasHeight = Math.max(
        SHOW_SINGLE_PATTERN ? singlePatternHeight : 0,
        SHOW_TILED_PATTERN ? tiledPatternHeight : 0
    );
    
    return { 
        width: canvasWidth, 
        height: canvasHeight,
        singleWidth: singlePatternWidth,
        singleHeight: singlePatternHeight,
        tiledWidth: tiledPatternWidth,
        tiledHeight: tiledPatternHeight
    };
}

function setupCanvas() {
    const size = calculateCanvasSize();
    
    // Create canvas and position it in the patterns container
    createCanvas(size.width, size.height);
    const canvasElement = document.querySelector('canvas');
    if (canvasElement) {
        canvasElement.style.position = 'absolute';
        canvasElement.style.left = '300px'; // After left column
        canvasElement.style.top = '0px'; // No header
    }
}

function windowResized() {
    // Recalculate canvas size when window is resized
    const size = calculateCanvasSize();
    resizeCanvas(size.width, size.height);
    // Ensure canvas stays positioned correctly
    const canvasElement = document.querySelector('canvas');
    if (canvasElement) {
        canvasElement.style.position = 'absolute';
        canvasElement.style.left = '300px';
        canvasElement.style.top = '0px';
    }
    drawBothPatterns();
}

function generateBrickPattern() {
    // Collect all brick colors and percentages
    const brickColors = [
        BRICK_COLOR_1, BRICK_COLOR_2, BRICK_COLOR_3, BRICK_COLOR_4, BRICK_COLOR_5,
        BRICK_COLOR_6, BRICK_COLOR_7, BRICK_COLOR_8, BRICK_COLOR_9
    ];
    
    const brickPercentages = [
        BRICK_PERCENTAGE_1, BRICK_PERCENTAGE_2, BRICK_PERCENTAGE_3, BRICK_PERCENTAGE_4,
        BRICK_PERCENTAGE_5, BRICK_PERCENTAGE_6, BRICK_PERCENTAGE_7, BRICK_PERCENTAGE_8,
        BRICK_PERCENTAGE_9
    ];
    
    // Only use active colors for pattern generation
    const activePercentages = [];
    for (let i = 0; i < 9; i++) {
        if (activeColorIndices.includes(i)) {
            activePercentages.push(brickPercentages[i]);
        } else {
            activePercentages.push(0); // Inactive colors get 0%
        }
    }
    
    // Calculate total number of bricks needed
    // For offset rows with wrapping, we still use NUM_BRICKS_ACROSS per course
    // The wrapping will handle bricks that extend beyond the pattern width
    const totalBricks = NUM_COURSES * NUM_BRICKS_ACROSS;
    
    // Calculate how many bricks of each color we need (only active colors)
    const brickCounts = [];
    let assignedBricks = 0;
    
    for (let i = 0; i < 9; i++) {
        // Only count bricks for active colors
        if (activeColorIndices.includes(i)) {
            const count = Math.round((activePercentages[i] / 100) * totalBricks);
            brickCounts.push(count);
            assignedBricks += count;
        } else {
            brickCounts.push(0); // Inactive colors get 0 bricks
        }
    }
    
    // Adjust for rounding errors - add/subtract from the largest active color
    const difference = totalBricks - assignedBricks;
    if (difference !== 0 && activeColorIndices.length > 0) {
        let maxIndex = activeColorIndices[0];
        let maxPercentage = activePercentages[activeColorIndices[0]];
        for (let i = 1; i < activeColorIndices.length; i++) {
            const idx = activeColorIndices[i];
            if (activePercentages[idx] > maxPercentage) {
                maxPercentage = activePercentages[idx];
                maxIndex = idx;
            }
        }
        brickCounts[maxIndex] += difference;
    }
    
    // Create array of all bricks with their colors (only active colors)
    const allBricks = [];
    for (let i = 0; i < 9; i++) {
        // Only create bricks for active colors
        if (activeColorIndices.includes(i) && brickCounts[i] > 0) {
            for (let j = 0; j < brickCounts[i]; j++) {
                allBricks.push({
                    color: brickColors[i],
                    colorIndex: i
                });
            }
        }
    }
    
    // Use distributed placement to spread colors evenly (dithering-like approach)
    const distributedBricks = distributeColorsEvenly(allBricks, brickCounts, totalBricks);
    
    // Apply controlled local jitter for natural variation while maintaining seed
    const jitteredBricks = applyLocalJitter(distributedBricks);
    
    // Now place bricks in the pattern with running bond offset
    // Store both unwrapped positions (for jagged edges) and wrapped positions (for tiling)
    brickData = [];
    let brickIndex = 0;
    
    // Convert offset percentage to actual offset value (0-1)
    const COURSING_OFFSET = COURSING_OFFSET_PERCENTAGE / 100;
    
    for (let course = 0; course < NUM_COURSES; course++) {
        const isOffset = course % 2 !== 0 && COURSING_OFFSET > 0;
        const offset = isOffset ? COURSING_OFFSET * BRICK_WIDTH : 0;
        
        // Place exactly NUM_BRICKS_ACROSS bricks per course
        for (let brick = 0; brick < NUM_BRICKS_ACROSS; brick++) {
            if (brickIndex >= jitteredBricks.length) break;
            
            // Store the unwrapped position (for jagged edges in single pattern view)
            const xUnwrapped = (brick * (BRICK_WIDTH + GROUT_THICKNESS)) + offset;
            
            // Calculate wrapped position (for seamless tiling)
            let xWrapped = xUnwrapped;
            if (xWrapped + BRICK_WIDTH > patternWidth + 0.01) {
                xWrapped = xWrapped - patternWidth - GROUT_THICKNESS;
            }
            
            const y = course * (BRICK_HEIGHT + GROUT_THICKNESS);
            
            brickData.push({
                x: xUnwrapped,  // Unwrapped position for jagged edges
                xWrapped: xWrapped,  // Wrapped position for tiling
                y: y,
                color: jitteredBricks[brickIndex].color,
                colorIndex: jitteredBricks[brickIndex].colorIndex  // Store color index for cycling
            });
            brickIndex++;
        }
    }
}

function distributeColorsEvenly(bricks, brickCounts, totalBricks) {
    // Use error diffusion dithering to distribute colors evenly
    // This prevents clumping while maintaining the correct percentages
    
    // Create error accumulator for each color
    const errors = new Array(9).fill(0);
    const result = new Array(totalBricks);
    const available = [...bricks]; // Copy of available bricks
    const usedCount = new Array(9).fill(0);
    
    // Calculate ideal spacing for each color
    const idealSpacing = [];
    for (let i = 0; i < 9; i++) {
        idealSpacing.push(brickCounts[i] > 0 ? totalBricks / brickCounts[i] : Infinity);
    }
    
    // Place bricks one by one using error diffusion
    for (let pos = 0; pos < totalBricks; pos++) {
        let bestColorIndex = -1;
        let bestScore = Infinity;
        
        // Find the color that "should" be placed here based on error
        for (let i = 0; i < 9; i++) {
            if (usedCount[i] < brickCounts[i]) {
                // Calculate how "overdue" this color is
                const expectedCount = (pos + 1) / idealSpacing[i];
                const actualCount = usedCount[i];
                const error = errors[i] + (expectedCount - actualCount);
                
                // Score based on error (higher error = more likely to be placed)
                const score = -error;
                
                if (score < bestScore) {
                    bestScore = score;
                    bestColorIndex = i;
                }
            }
        }
        
        // Find a brick of the selected color
        let brickIndex = -1;
        for (let i = 0; i < available.length; i++) {
            if (available[i].colorIndex === bestColorIndex) {
                brickIndex = i;
                break;
            }
        }
        
        if (brickIndex >= 0) {
            result[pos] = available[brickIndex];
            usedCount[bestColorIndex]++;
            
            // Update error for this color
            const expectedCount = (pos + 1) / idealSpacing[bestColorIndex];
            errors[bestColorIndex] = expectedCount - usedCount[bestColorIndex];
            
            // Remove used brick
            available.splice(brickIndex, 1);
        } else {
            // Fallback: use any available brick
            result[pos] = available.shift();
            if (result[pos]) {
                usedCount[result[pos].colorIndex]++;
            }
        }
    }
    
    return result;
}

function applyLocalJitter(bricks) {
    // Apply controlled random swaps within local neighborhoods
    // This adds natural variation while maintaining overall distribution
    const result = [...bricks];
    const neighborhoodSize = 3; // Swap within 3 positions
    const swapProbability = 0.3; // 30% chance to swap
    
    // Perform multiple passes with different random seeds for variation
    for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < result.length - 1; i++) {
            if (random() < swapProbability) {
                // Find a nearby position to swap with
                const offset = Math.floor(random(-neighborhoodSize, neighborhoodSize + 1));
                const j = i + offset;
                
                if (j >= 0 && j < result.length && j !== i) {
                    // Only swap if colors are different (maintains distribution better)
                    if (result[i].colorIndex !== result[j].colorIndex) {
                        [result[i], result[j]] = [result[j], result[i]];
                    }
                }
            }
        }
    }
    
    return result;
}

// Convert inches to feet and fractional inches (e.g., "5' - 7 2/8"")
function inchesToFeetAndFractionalInches(inches) {
    const feet = Math.floor(inches / 12);
    const remainingInches = inches % 12;
    
    // Convert to fractional inches (using 8ths as the denominator)
    const eighths = Math.round(remainingInches * 8);
    const wholeInches = Math.floor(eighths / 8);
    const fractionalEighths = eighths % 8;
    
    let result = "";
    if (feet > 0) {
        result += feet + "'";
    }
    
    if (wholeInches > 0 || fractionalEighths > 0) {
        if (feet > 0) {
            result += " - ";
        }
        
        if (wholeInches > 0) {
            result += wholeInches;
        }
        
        if (fractionalEighths > 0) {
            if (wholeInches > 0) {
                result += " ";
            }
            // Keep as 8ths (don't simplify) to match the format shown in the image
            result += fractionalEighths + "/8";
        }
        
        result += '"';
    }
    
    return result || '0"';
}

// Draw pattern dimensions below and to the right of the single pattern
function drawPatternDimensions(offsetX, offsetY, scale, size) {
    // Calculate pattern dimensions using the user's formula: num bricks * (brick width + grout size)
    const calculatedWidth = NUM_BRICKS_ACROSS * (BRICK_WIDTH + GROUT_THICKNESS);
    const calculatedHeight = NUM_COURSES * (BRICK_HEIGHT + GROUT_THICKNESS);
    
    // Convert to feet and fractional inches
    const widthText = inchesToFeetAndFractionalInches(calculatedWidth);
    const heightText = inchesToFeetAndFractionalInches(calculatedHeight);
    
    // Calculate pattern dimensions in pixels
    const COURSING_OFFSET = COURSING_OFFSET_PERCENTAGE / 100;
    const maxExtension = COURSING_OFFSET > 0 ? (NUM_BRICKS_ACROSS * (BRICK_WIDTH + GROUT_THICKNESS) + COURSING_OFFSET * BRICK_WIDTH) - patternWidth : 0;
    const patternWidthPixels = (patternWidth + maxExtension) * scale;
    const patternHeightPixels = patternHeight * scale;
    
    // Set text properties for better visibility
    textSize(16);
    fill(50, 50, 50); // Dark gray text for better contrast
    
    // Draw width text below the pattern (centered horizontally)
    textAlign(CENTER, TOP);
    const widthTextX = offsetX + patternWidthPixels / 2;
    const widthTextY = offsetY + patternHeightPixels + 15;
    text(widthText, widthTextX, widthTextY);
    
    // Draw height text to the right of the pattern (centered vertically)
    // Make sure it's within the container bounds (accounting for padding)
    textAlign(LEFT, CENTER);
    const heightTextX = offsetX + patternWidthPixels + 15;
    const heightTextY = offsetY + patternHeightPixels / 2;
    text(heightText, heightTextX, heightTextY);
}

// Draw tiled pattern dimensions below and to the right of the tiled pattern area
function drawTiledPatternDimensions(offsetX, offsetY, scale, patternWidthPixels, patternHeightPixels) {
    // Calculate total dimensions of the tiled pattern in inches
    // Total width = number of tiles horizontally * pattern width (including grout between tiles)
    const singlePatternWidth = NUM_BRICKS_ACROSS * (BRICK_WIDTH + GROUT_THICKNESS);
    const singlePatternHeight = NUM_COURSES * (BRICK_HEIGHT + GROUT_THICKNESS);
    
    // Total dimensions = tiles * pattern size - grout thickness (last tile doesn't need grout after it)
    const totalWidth = TILES_HORIZONTAL * singlePatternWidth - GROUT_THICKNESS;
    const totalHeight = TILES_VERTICAL * singlePatternHeight - GROUT_THICKNESS;
    
    // Convert to feet and fractional inches
    const widthText = inchesToFeetAndFractionalInches(totalWidth);
    const heightText = inchesToFeetAndFractionalInches(totalHeight);
    
    // Set text properties for better visibility
    textSize(16);
    fill(50, 50, 50); // Dark gray text for better contrast
    
    // Draw width text below the tiled pattern (centered horizontally)
    textAlign(CENTER, TOP);
    const widthTextX = offsetX + patternWidthPixels / 2;
    const widthTextY = offsetY + patternHeightPixels + 15;
    text(widthText, widthTextX, widthTextY);
    
    // Draw height text to the right of the tiled pattern (centered vertically)
    textAlign(LEFT, CENTER);
    const heightTextX = offsetX + patternWidthPixels + 15;
    const heightTextY = offsetY + patternHeightPixels / 2;
    text(heightText, heightTextX, heightTextY);
}

function drawBothPatterns() {
    // Draw white background for left column area (canvas starts at left column edge)
    background(255, 255, 255);
    
    const size = calculateCanvasSize();
    const SINGLE_PATTERN_PADDING = 20; // 20px padding on all sides
    let currentX = 0;
    let currentY = 0;
    
    // Calculate scale factors for single pattern (needed for drawing)
    let singlePatternScale = SCALE;
    if (SHOW_SINGLE_PATTERN) {
        const COURSING_OFFSET = COURSING_OFFSET_PERCENTAGE / 100;
        const maxExtension = COURSING_OFFSET > 0 ? (NUM_BRICKS_ACROSS * (BRICK_WIDTH + GROUT_THICKNESS) + COURSING_OFFSET * BRICK_WIDTH) - patternWidth : 0;
        const baseWidth = (patternWidth + maxExtension) * SCALE;
        singlePatternScale = SCALE * (size.singleWidth / baseWidth);
    }
    
    // Draw grout-colored background for entire canvas (single pattern area)
    // Include padding area - the container is 500px wide, so we need to draw background for full width
    fill(GROUT_COLOR[0], GROUT_COLOR[1], GROUT_COLOR[2]);
    noStroke();
    if (SHOW_SINGLE_PATTERN) {
        // Draw background for the full container width (500px) including padding
        // The canvas starts at the left edge of the pattern area, but we need to account for padding
        const SINGLE_PATTERN_PADDING = 20;
        const containerWidth = 500; // Full container width
        rect(0, 0, containerWidth, size.height);
    }
    
    // Draw tiled pattern first (behind single pattern) if enabled
    if (SHOW_TILED_PATTERN) {
        // Store the position where tiled pattern starts (for mouse interaction)
        // Use full container width (500px) for single pattern area
        const singlePatternContainerWidth = SHOW_SINGLE_PATTERN ? 500 : 0;
        tiledPatternStartX = singlePatternContainerWidth;
        
        // Calculate the full width available for tiled pattern (to fill entire container)
        const fullTiledWidth = window.innerWidth - 300 - (SHOW_SINGLE_PATTERN ? 500 : 0);
        
        // Center vertically
        currentY = (size.height - size.tiledHeight) / 2;
        tiledPatternStartY = currentY;
        
        // Draw grout-colored background for entire tiled pattern area (fill full width)
        fill(GROUT_COLOR[0], GROUT_COLOR[1], GROUT_COLOR[2]);
        noStroke();
        rect(tiledPatternStartX, 0, fullTiledWidth, size.height);
        
        // Use clipping to restrict tiled pattern to its area only
        push();
        // Set clipping region for tiled pattern area (full width)
        drawingContext.beginPath();
        drawingContext.rect(tiledPatternStartX, 0, fullTiledWidth, size.height);
        drawingContext.clip();
        
        // Draw tiled pattern with transformations for zoom and pan
        drawTiledPatternWithTransform(tiledPatternStartX, currentY);
        
        pop(); // Restore clipping
    }
    
    // Draw single large pattern on top (with jagged edges - no wrapping)
    if (SHOW_SINGLE_PATTERN) {
        const SINGLE_PATTERN_PADDING = 20;
        const containerWidth = 500; // Full container width
        
        // Calculate pattern dimensions in pixels for centering
        const COURSING_OFFSET = COURSING_OFFSET_PERCENTAGE / 100;
        const maxExtension = COURSING_OFFSET > 0 ? (NUM_BRICKS_ACROSS * (BRICK_WIDTH + GROUT_THICKNESS) + COURSING_OFFSET * BRICK_WIDTH) - patternWidth : 0;
        const patternWidthPixels = (patternWidth + maxExtension) * singlePatternScale;
        const patternHeightPixels = patternHeight * singlePatternScale;
        
        // Calculate available space (container minus padding)
        const availableWidth = containerWidth - (SINGLE_PATTERN_PADDING * 2);
        const availableHeight = size.height - (SINGLE_PATTERN_PADDING * 2);
        
        // Center the pattern vertically and horizontally within the padded area
        currentX = SINGLE_PATTERN_PADDING + (availableWidth - patternWidthPixels) / 2;
        currentY = SINGLE_PATTERN_PADDING + (availableHeight - patternHeightPixels) / 2;
        
        drawPatternAtPosition(currentX, currentY, singlePatternScale, false); // false = no wrapping for jagged edges
        
        // Draw dimension text below and to the right of the pattern
        drawPatternDimensions(currentX, currentY, singlePatternScale, size);
    }
    
    // Draw a mask rectangle above the repeating pattern to prevent it from showing behind single pattern when zoomed
    // This must be drawn AFTER the tiled pattern but ensures it stays on top
    if (SHOW_SINGLE_PATTERN && SHOW_TILED_PATTERN) {
        const SINGLE_PATTERN_PADDING = 20;
        const containerWidth = 500; // Full container width
        
        // Draw a grout-colored rectangle that covers the single pattern area including padding
        // This ensures the tiled pattern doesn't bleed through when zoomed
        fill(GROUT_COLOR[0], GROUT_COLOR[1], GROUT_COLOR[2]);
        noStroke();
        rect(0, 0, containerWidth, size.height);
        
        // Redraw the single pattern on top of the mask
        const COURSING_OFFSET = COURSING_OFFSET_PERCENTAGE / 100;
        const maxExtension = COURSING_OFFSET > 0 ? (NUM_BRICKS_ACROSS * (BRICK_WIDTH + GROUT_THICKNESS) + COURSING_OFFSET * BRICK_WIDTH) - patternWidth : 0;
        const patternWidthPixels = (patternWidth + maxExtension) * singlePatternScale;
        const patternHeightPixels = patternHeight * singlePatternScale;
        
        const availableWidth = containerWidth - (SINGLE_PATTERN_PADDING * 2);
        const availableHeight = size.height - (SINGLE_PATTERN_PADDING * 2);
        
        const maskX = SINGLE_PATTERN_PADDING + (availableWidth - patternWidthPixels) / 2;
        const maskY = SINGLE_PATTERN_PADDING + (availableHeight - patternHeightPixels) / 2;
        
        drawPatternAtPosition(maskX, maskY, singlePatternScale, false);
        drawPatternDimensions(maskX, maskY, singlePatternScale, size);
    }
}

function drawPatternAtPosition(offsetX, offsetY, scale, useWrapping = true) {
    // Draw the pattern at a specific position and scale
    // useWrapping: if true, uses wrapped positions for seamless tiling; if false, uses unwrapped for jagged edges
    for (let brick of brickData) {
        fill(brick.color[0], brick.color[1], brick.color[2]);
        noStroke();
        
        // Use wrapped or unwrapped position based on parameter
        const brickX = useWrapping ? brick.xWrapped : brick.x;
        let x = offsetX + brickX * scale;
        const y = offsetY + brick.y * scale;
        const w = BRICK_WIDTH * scale;
        const h = BRICK_HEIGHT * scale;
        
        // Draw the brick at its position
        rect(x, y, w, h);
        
        // If wrapping is enabled, also draw wrapped bricks at their alternate positions
        if (useWrapping) {
            // If brick has negative x (wraps from end to beginning), also draw it wrapped at the end
            if (brickX < 0) {
                x = offsetX + (brickX + patternWidth + GROUT_THICKNESS) * scale;
                rect(x, y, w, h);
            }
            
            // If brick extends beyond pattern width (wraps from beginning to end), also draw it wrapped at the start
            if (brickX + BRICK_WIDTH > patternWidth + 0.01) {
                x = offsetX + (brickX - patternWidth - GROUT_THICKNESS) * scale;
                rect(x, y, w, h);
            }
        }
    }
}

function drawTiledPatternWithTransform(offsetX, offsetY) {
    // Draw the pattern tiled multiple times with zoom and pan transformations
    const size = calculateCanvasSize();
    
    // Calculate scale factor for tiled pattern based on actual display size
    const baseTiledWidth = (patternWidth + GROUT_THICKNESS) * TILE_SCALE * TILES_HORIZONTAL - GROUT_THICKNESS * TILE_SCALE;
    const baseTiledHeight = (patternHeight + GROUT_THICKNESS) * TILE_SCALE * TILES_VERTICAL - GROUT_THICKNESS * TILE_SCALE;
    const tiledPatternScale = TILE_SCALE * (size.tiledWidth / baseTiledWidth);
    
    push(); // Save current transformation state
    
    // Move to the tiled pattern area
    translate(offsetX, offsetY);
    
    // Apply zoom first (scale from origin)
    scale(tiledPatternZoom);
    
    // Then apply pan (pan is already in world coordinates, so it works with zoom)
    translate(tiledPatternPanX, tiledPatternPanY);
    
    // Draw the tiled pattern at calculated scale
    drawTiledPatternAtPosition(0, 0, tiledPatternScale);
    
    pop(); // Restore transformation state
    
}

function drawTiledPatternAtPosition(offsetX, offsetY, scale) {
    // Draw the pattern tiled multiple times at a specific position
    // Add grout thickness between tiles for proper spacing
    // scale: the scale factor to use for drawing the tiled pattern
    
    for (let tileY = 0; tileY < TILES_VERTICAL; tileY++) {
        for (let tileX = 0; tileX < TILES_HORIZONTAL; tileX++) {
            // Calculate offset for this tile, accounting for grout between tiles
            const tileOffsetX = offsetX + tileX * (patternWidth + GROUT_THICKNESS) * scale;
            const tileOffsetY = offsetY + tileY * (patternHeight + GROUT_THICKNESS) * scale;
            
            // Draw all bricks for this tile with wrapping enabled for seamless tiling
            drawPatternAtPosition(tileOffsetX, tileOffsetY, scale, true);
        }
    }
}

function drawTiledPattern() {
    // Draw grout (background)
    background(GROUT_COLOR[0], GROUT_COLOR[1], GROUT_COLOR[2]);
    
    // Draw the pattern tiled multiple times
    drawTiledPatternAtPosition(0, 0);
}

function drawPattern() {
    // Draw grout (background)
    background(GROUT_COLOR[0], GROUT_COLOR[1], GROUT_COLOR[2]);
    
    // Draw all bricks (with jagged edges - no wrapping)
    drawPatternAtPosition(0, 0, SCALE, false);
}

function draw() {
    // Redraw continuously for smooth interactions
    drawBothPatterns();
}

function mousePressed() {
    // Only allow dragging if mouse is over tiled pattern AND not over left column
    if (SHOW_TILED_PATTERN && isMouseOverTiledPattern() && !isMouseOverLeftColumn()) {
        isDragging = true;
        lastMouseX = mouseX;
        lastMouseY = mouseY;
    }
}

function mouseClicked() {
    // Don't process clicks if user was dragging
    if (isDragging || wasDragging) {
        return; // Don't process clicks if user was dragging
    }
    
    // Don't process clicks if mouse is over left column
    if (isMouseOverLeftColumn()) {
        return;
    }
    
    const brickIndex = getBrickUnderMouse();
    if (brickIndex >= 0) {
        // Cycle to next available color
        cycleBrickColor(brickIndex);
        updateColorPercentages(); // Update percentages display
        drawBothPatterns();
    }
}

function keyPressed() {
    // Check if a number key (1-9) was pressed
    // p5.js key codes: '1' through '9' are 49-57, or we can check the key directly
    if (key >= '1' && key <= '9') {
        const colorIndex = parseInt(key) - 1; // Convert '1'-'9' to 0-8
        
        // Get the brick under the mouse cursor
        const brickIndex = getBrickUnderMouse();
        if (brickIndex >= 0) {
            // Set the brick to the specified color
            setBrickColor(brickIndex, colorIndex);
            updateColorPercentages(); // Update percentages display
            drawBothPatterns();
        }
    }
}

function mouseReleased() {
    isDragging = false;
    // Reset wasDragging after a short delay to allow mouseClicked to check it
    setTimeout(() => {
        wasDragging = false;
    }, 10);
}

function mouseDragged() {
    if (isDragging && SHOW_TILED_PATTERN) {
        wasDragging = true; // Mark that dragging occurred
        // Calculate pan delta (inverse of zoom so panning speed stays consistent)
        const deltaX = (mouseX - lastMouseX) / tiledPatternZoom;
        const deltaY = (mouseY - lastMouseY) / tiledPatternZoom;
        
        tiledPatternPanX += deltaX;
        tiledPatternPanY += deltaY;
        
        lastMouseX = mouseX;
        lastMouseY = mouseY;
    }
}

function mouseWheel(event) {
    // Only zoom if mouse is over the tiled pattern area AND not over left column
    if (SHOW_TILED_PATTERN && isMouseOverTiledPattern() && !isMouseOverLeftColumn()) {
        const zoomFactor = event.delta > 0 ? 0.9 : 1.1;
        const newZoom = tiledPatternZoom * zoomFactor;
        
        // Clamp zoom between min and max
        const clampedZoom = Math.max(0.1, Math.min(10.0, newZoom));
        
        if (clampedZoom !== tiledPatternZoom) {
            // Calculate mouse position relative to tiled pattern
            const mouseXRelative = mouseX - tiledPatternStartX;
            const mouseYRelative = mouseY - tiledPatternStartY;
            
            // Convert to world coordinates (before zoom)
            const worldX = (mouseXRelative - tiledPatternPanX) / tiledPatternZoom;
            const worldY = (mouseYRelative - tiledPatternPanY) / tiledPatternZoom;
            
            // Update zoom
            tiledPatternZoom = clampedZoom;
            
            // Adjust pan to zoom at mouse position
            tiledPatternPanX = mouseXRelative - worldX * tiledPatternZoom;
            tiledPatternPanY = mouseYRelative - worldY * tiledPatternZoom;
            
            updateZoomDisplay();
        }
        
        return false; // Prevent default scrolling
    }
}

function isMouseOverTiledPattern() {
    if (!SHOW_TILED_PATTERN) return false;
    
    const size = calculateCanvasSize();
    const fullTiledWidth = window.innerWidth - 300 - (SHOW_SINGLE_PATTERN ? 500 : 0);
    
    // Check if mouse is within the tiled pattern area on canvas
    // Mouse position relative to canvas
    const mouseXRelative = mouseX - tiledPatternStartX;
    const mouseYRelative = mouseY - tiledPatternStartY;
    
    // Check if within tiled pattern bounds (with generous bounds for zoom/pan)
    return mouseXRelative >= -fullTiledWidth && mouseXRelative <= fullTiledWidth * 2 &&
           mouseYRelative >= -size.tiledHeight && mouseYRelative <= size.tiledHeight * 2;
}

// Check if mouse is over the left column (inputs section)
function isMouseOverLeftColumn() {
    // Left column is 0-300px from left edge, starts at top
    const leftColumnWidth = 300;
    
    // Get mouse position relative to window
    // In p5.js, mouseX and mouseY are relative to the canvas, but we need window coordinates
    // We need to account for canvas position
    const canvas = document.querySelector('canvas');
    if (!canvas) return false;
    
    const canvasRect = canvas.getBoundingClientRect();
    const windowX = mouseX + canvasRect.left;
    const windowY = mouseY + canvasRect.top;
    
    // Check if mouse is over left column area
    return windowX >= 0 && windowX <= leftColumnWidth;
}

// Functions to control zoom (called from HTML buttons)
function zoomInTiledPattern() {
    if (!SHOW_TILED_PATTERN) return;
    
    const zoomFactor = 1.2;
    const newZoom = Math.min(tiledPatternZoom * zoomFactor, 10.0); // Max 10x zoom
    
    if (newZoom !== tiledPatternZoom) {
        const size = calculateCanvasSize();
        const centerX = size.tiledWidth / 2;
        const centerY = size.tiledHeight / 2;
        
        // Adjust pan to zoom at center
        tiledPatternPanX = centerX - (centerX - tiledPatternPanX) * (newZoom / tiledPatternZoom);
        tiledPatternPanY = centerY - (centerY - tiledPatternPanY) * (newZoom / tiledPatternZoom);
        
        tiledPatternZoom = newZoom;
        updateZoomDisplay();
    }
}

function zoomOutTiledPattern() {
    if (!SHOW_TILED_PATTERN) return;
    
    const zoomFactor = 1.2;
    const newZoom = Math.max(tiledPatternZoom / zoomFactor, 0.1); // Min 0.1x zoom
    
    if (newZoom !== tiledPatternZoom) {
        const size = calculateCanvasSize();
        const centerX = size.tiledWidth / 2;
        const centerY = size.tiledHeight / 2;
        
        // Adjust pan to zoom at center
        tiledPatternPanX = centerX - (centerX - tiledPatternPanX) * (newZoom / tiledPatternZoom);
        tiledPatternPanY = centerY - (centerY - tiledPatternPanY) * (newZoom / tiledPatternZoom);
        
        tiledPatternZoom = newZoom;
        updateZoomDisplay();
    }
}

function resetTiledPatternView() {
    // Reset zoom and pan to defaults
    tiledPatternZoom = 1.0;
    tiledPatternPanX = 0;
    tiledPatternPanY = 0;
    updateZoomDisplay();
}

function updateZoomDisplay() {
    const zoomDisplay = document.getElementById('zoom-display');
    if (zoomDisplay) {
        zoomDisplay.textContent = `Zoom: ${Math.round(tiledPatternZoom * 100)}%`;
    }
}

// Update the total width and height displays for the tiled pattern
function updateTiledPatternDimensions() {
    // Calculate total dimensions of the tiled pattern in inches
    const singlePatternWidth = NUM_BRICKS_ACROSS * (BRICK_WIDTH + GROUT_THICKNESS);
    const singlePatternHeight = NUM_COURSES * (BRICK_HEIGHT + GROUT_THICKNESS);
    
    // Total dimensions = tiles * pattern size - grout thickness (last tile doesn't need grout after it)
    const totalWidth = TILES_HORIZONTAL * singlePatternWidth - GROUT_THICKNESS;
    const totalHeight = TILES_VERTICAL * singlePatternHeight - GROUT_THICKNESS;
    
    // Convert to feet and fractional inches
    const widthText = inchesToFeetAndFractionalInches(totalWidth);
    const heightText = inchesToFeetAndFractionalInches(totalHeight);
    
    // Update the display elements
    const widthDisplay = document.getElementById('total-width-display');
    const heightDisplay = document.getElementById('total-height-display');
    
    if (widthDisplay) {
        widthDisplay.textContent = widthText;
    }
    if (heightDisplay) {
        heightDisplay.textContent = heightText;
    }
}

// Initialize grout color picker with current value
function initializeGroutColorPicker() {
    const groutColorInput = document.getElementById('grout-color-input');
    if (groutColorInput) {
        const hexColor = rgbToHex(GROUT_COLOR[0], GROUT_COLOR[1], GROUT_COLOR[2]);
        groutColorInput.value = hexColor;
    }
}

// Function to update grout color from color picker
function updateGroutColor(hexValue) {
    const rgb = hexToRgb(hexValue);
    if (!rgb) return;
    
    // Update the grout color
    GROUT_COLOR = rgb;
    
    // Redraw patterns to show new grout color
    drawBothPatterns();
}

// Function to update random seed from slider
function updateRandomSeed(value) {
    RANDOM_SEED = parseInt(value);
    const seedDisplay = document.getElementById('random-seed-display');
    if (seedDisplay) {
        seedDisplay.textContent = RANDOM_SEED;
    }
    
    // Regenerate the pattern with new seed
    randomSeed(RANDOM_SEED);
    generateBrickPattern();
    updateColorPercentages(); // Update percentages display
    drawBothPatterns();
}

// Function to update brick width
function updateBrickWidth(value) {
    const newValue = parseFloat(value);
    if (isNaN(newValue) || newValue < 0.1 || newValue > 20) {
        // Invalid input, restore current value
        const input = document.getElementById('brick-width-input');
        if (input) {
            input.value = BRICK_WIDTH;
        }
        return;
    }
    
    BRICK_WIDTH = newValue;
    
    // Recalculate pattern dimensions and regenerate
    patternWidth = NUM_BRICKS_ACROSS * (BRICK_WIDTH + GROUT_THICKNESS) - GROUT_THICKNESS;
    patternHeight = NUM_COURSES * (BRICK_HEIGHT + GROUT_THICKNESS) - GROUT_THICKNESS;
    
    randomSeed(RANDOM_SEED);
    generateBrickPattern();
    updateColorPercentages();
    
    // Recalculate canvas size for new pattern dimensions
    setupCanvas();
    drawBothPatterns();
    
    // Update tiled pattern dimensions display
    updateTiledPatternDimensions();
}

// Function to update brick height
function updateBrickHeight(value) {
    const newValue = parseFloat(value);
    if (isNaN(newValue) || newValue < 0.1 || newValue > 20) {
        // Invalid input, restore current value
        const input = document.getElementById('brick-height-input');
        if (input) {
            input.value = BRICK_HEIGHT;
        }
        return;
    }
    
    BRICK_HEIGHT = newValue;
    
    // Recalculate pattern dimensions and regenerate
    patternWidth = NUM_BRICKS_ACROSS * (BRICK_WIDTH + GROUT_THICKNESS) - GROUT_THICKNESS;
    patternHeight = NUM_COURSES * (BRICK_HEIGHT + GROUT_THICKNESS) - GROUT_THICKNESS;
    
    randomSeed(RANDOM_SEED);
    generateBrickPattern();
    updateColorPercentages();
    
    // Recalculate canvas size for new pattern dimensions
    setupCanvas();
    drawBothPatterns();
    
    // Update tiled pattern dimensions display
    updateTiledPatternDimensions();
}

// Function to update grout thickness
function updateGroutThickness(value) {
    const newValue = parseFloat(value);
    if (isNaN(newValue) || newValue < 0 || newValue > 5) {
        // Invalid input, restore current value
        const input = document.getElementById('grout-thickness-input');
        if (input) {
            input.value = GROUT_THICKNESS;
        }
        return;
    }
    
    GROUT_THICKNESS = newValue;
    
    // Recalculate pattern dimensions and regenerate
    patternWidth = NUM_BRICKS_ACROSS * (BRICK_WIDTH + GROUT_THICKNESS) - GROUT_THICKNESS;
    patternHeight = NUM_COURSES * (BRICK_HEIGHT + GROUT_THICKNESS) - GROUT_THICKNESS;
    
    randomSeed(RANDOM_SEED);
    generateBrickPattern();
    updateColorPercentages();
    
    // Recalculate canvas size for new pattern dimensions
    setupCanvas();
    drawBothPatterns();
}

// Function to update number of bricks across
function updateBricksAcross(value) {
    const newValue = parseInt(value);
    if (isNaN(newValue) || newValue < 1 || newValue > 50) {
        // Invalid input, restore current value
        const input = document.getElementById('bricks-across-input');
        if (input) {
            input.value = NUM_BRICKS_ACROSS;
        }
        return;
    }
    
    NUM_BRICKS_ACROSS = newValue;
    
    // Recalculate pattern dimensions and regenerate
    patternWidth = NUM_BRICKS_ACROSS * (BRICK_WIDTH + GROUT_THICKNESS) - GROUT_THICKNESS;
    patternHeight = NUM_COURSES * (BRICK_HEIGHT + GROUT_THICKNESS) - GROUT_THICKNESS;
    
    randomSeed(RANDOM_SEED);
    generateBrickPattern();
    updateColorPercentages();
    
    // Recalculate canvas size for new pattern dimensions
    setupCanvas();
    drawBothPatterns();
    
    // Update tiled pattern dimensions display
    updateTiledPatternDimensions();
}

// Function to update number of courses (must be even)
function updateCourses(value) {
    let newValue = parseInt(value);
    if (isNaN(newValue) || newValue < 2 || newValue > 50) {
        // Invalid input, restore current value
        const input = document.getElementById('courses-input');
        if (input) {
            input.value = NUM_COURSES;
        }
        return;
    }
    
    // Ensure it's even
    if (newValue % 2 !== 0) {
        newValue = newValue - 1; // Round down to nearest even
        if (newValue < 2) newValue = 2; // Minimum is 2
        const input = document.getElementById('courses-input');
        if (input) {
            input.value = newValue;
        }
    }
    
    NUM_COURSES = newValue;
    
    // Recalculate pattern dimensions and regenerate
    patternWidth = NUM_BRICKS_ACROSS * (BRICK_WIDTH + GROUT_THICKNESS) - GROUT_THICKNESS;
    patternHeight = NUM_COURSES * (BRICK_HEIGHT + GROUT_THICKNESS) - GROUT_THICKNESS;
    
    randomSeed(RANDOM_SEED);
    generateBrickPattern();
    updateColorPercentages();
    
    // Recalculate canvas size for new pattern dimensions
    setupCanvas();
    drawBothPatterns();
    
    // Update tiled pattern dimensions display
    updateTiledPatternDimensions();
}

// Function to update offset percentage
function updateOffsetPercentage(value) {
    COURSING_OFFSET_PERCENTAGE = parseInt(value);
    const offsetDisplay = document.getElementById('offset-display');
    if (offsetDisplay) {
        offsetDisplay.textContent = COURSING_OFFSET_PERCENTAGE + '%';
    }
    
    // Regenerate pattern with new offset
    randomSeed(RANDOM_SEED);
    generateBrickPattern();
    updateColorPercentages();
    drawBothPatterns();
}

// Function to update number of tiles horizontally
function updateTilesHorizontal(value) {
    const newValue = parseInt(value);
    if (isNaN(newValue) || newValue < 1 || newValue > 100) {
        // Invalid input, restore current value
        const input = document.getElementById('tiles-horizontal-input');
        if (input) {
            input.value = TILES_HORIZONTAL;
        }
        return;
    }
    
    TILES_HORIZONTAL = newValue;
    
    // Update total width display
    updateTiledPatternDimensions();
    
    // Recalculate canvas size and redraw
    setupCanvas();
    drawBothPatterns();
}

// Function to update number of tiles vertically
function updateTilesVertical(value) {
    const newValue = parseInt(value);
    if (isNaN(newValue) || newValue < 1 || newValue > 100) {
        // Invalid input, restore current value
        const input = document.getElementById('tiles-vertical-input');
        if (input) {
            input.value = TILES_VERTICAL;
        }
        return;
    }
    
    TILES_VERTICAL = newValue;
    
    // Update total height display
    updateTiledPatternDimensions();
    
    // Recalculate canvas size and redraw
    setupCanvas();
    drawBothPatterns();
}

// Initialize the color table UI
function initializeColorTable() {
    updateColorTable();
}

// Update the color table to show only active colors
function updateColorTable() {
    const tableBody = document.getElementById('color-table-body');
    if (!tableBody) return;
    
    const brickColors = [
        BRICK_COLOR_1, BRICK_COLOR_2, BRICK_COLOR_3, BRICK_COLOR_4, BRICK_COLOR_5,
        BRICK_COLOR_6, BRICK_COLOR_7, BRICK_COLOR_8, BRICK_COLOR_9
    ];
    
    tableBody.innerHTML = '';
    
    // Show all 9 colors
    for (let i = 0; i < 9; i++) {
        const row = document.createElement('tr');
        const colorNum = i + 1;
        
        // Convert RGB array to hex string for color input
        const rgb = brickColors[i];
        const hexColor = rgbToHex(rgb[0], rgb[1], rgb[2]);
        
        row.innerHTML = `
            <td>${colorNum}</td>
            <td><input type="color" id="color-input-${i}" value="${hexColor}" onchange="updateBrickColor(${i}, this.value)"></td>
            <td><input type="number" id="percentage-input-${i}" class="percentage-input" min="0" max="100" step="0.1" value="0.0" onchange="updatePercentageFromInput(${i}, this.value)" onblur="updatePercentageFromInput(${i}, this.value)"></td>
        `;
        
        tableBody.appendChild(row);
    }
    
    // Update percentages
    updateColorPercentages();
}

// Convert RGB to hex string
function rgbToHex(r, g, b) {
    return "#" + [r, g, b].map(x => {
        const hex = x.toString(16);
        return hex.length === 1 ? "0" + hex : hex;
    }).join("");
}

// Convert hex string to RGB array
function hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? [
        parseInt(result[1], 16),
        parseInt(result[2], 16),
        parseInt(result[3], 16)
    ] : null;
}

// Update a brick color from the UI
function updateBrickColor(colorIndex, hexValue) {
    const rgb = hexToRgb(hexValue);
    if (!rgb) return;
    
    // Update the color constant
    const colorVars = [
        'BRICK_COLOR_1', 'BRICK_COLOR_2', 'BRICK_COLOR_3', 'BRICK_COLOR_4', 'BRICK_COLOR_5',
        'BRICK_COLOR_6', 'BRICK_COLOR_7', 'BRICK_COLOR_8', 'BRICK_COLOR_9'
    ];
    
    // Update the global color variable
    switch(colorIndex) {
        case 0: BRICK_COLOR_1 = rgb; break;
        case 1: BRICK_COLOR_2 = rgb; break;
        case 2: BRICK_COLOR_3 = rgb; break;
        case 3: BRICK_COLOR_4 = rgb; break;
        case 4: BRICK_COLOR_5 = rgb; break;
        case 5: BRICK_COLOR_6 = rgb; break;
        case 6: BRICK_COLOR_7 = rgb; break;
        case 7: BRICK_COLOR_8 = rgb; break;
        case 8: BRICK_COLOR_9 = rgb; break;
    }
    
    // Update all bricks with this color index
    for (let brick of brickData) {
        if (brick.colorIndex === colorIndex) {
            brick.color = rgb;
        }
    }
    
    // Update percentages display
    updateColorPercentages();
    
    // Redraw patterns
    drawBothPatterns();
}

// Calculate percentages from brickData and update the percentage variables
// This is used when importing to ensure percentages match the actual pattern
function calculatePercentagesFromBrickData() {
    if (!brickData || brickData.length === 0) return;
    
    // Count bricks of each color by colorIndex
    const colorCounts = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let brick of brickData) {
        if (brick.colorIndex >= 0 && brick.colorIndex < 9) {
            colorCounts[brick.colorIndex]++;
        }
    }
    
    // Calculate percentages
    const totalBricks = brickData.length;
    
    // Update the percentage variables (not just the UI)
    if (totalBricks > 0) {
        BRICK_PERCENTAGE_1 = (colorCounts[0] / totalBricks) * 100;
        BRICK_PERCENTAGE_2 = (colorCounts[1] / totalBricks) * 100;
        BRICK_PERCENTAGE_3 = (colorCounts[2] / totalBricks) * 100;
        BRICK_PERCENTAGE_4 = (colorCounts[3] / totalBricks) * 100;
        BRICK_PERCENTAGE_5 = (colorCounts[4] / totalBricks) * 100;
        BRICK_PERCENTAGE_6 = (colorCounts[5] / totalBricks) * 100;
        BRICK_PERCENTAGE_7 = (colorCounts[6] / totalBricks) * 100;
        BRICK_PERCENTAGE_8 = (colorCounts[7] / totalBricks) * 100;
        BRICK_PERCENTAGE_9 = (colorCounts[8] / totalBricks) * 100;
    }
}

// Calculate and update color percentages based on actual brick data
function updateColorPercentages() {
    if (!brickData || brickData.length === 0) return;
    
    // Count bricks of each color
    const colorCounts = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let brick of brickData) {
        if (brick.colorIndex >= 0 && brick.colorIndex < 9) {
            colorCounts[brick.colorIndex]++;
        }
    }
    
    // Calculate percentages
    const totalBricks = brickData.length;
    
    // Update percentages for all 9 colors
    for (let colorIndex = 0; colorIndex < 9; colorIndex++) {
        const percentage = totalBricks > 0 ? (colorCounts[colorIndex] / totalBricks) * 100 : 0;
        const percentageInput = document.getElementById(`percentage-input-${colorIndex}`);
        if (percentageInput) {
            // Only update if the input doesn't have focus (to avoid interrupting user editing)
            if (document.activeElement !== percentageInput) {
                percentageInput.value = percentage.toFixed(1);
            }
        }
    }
}

// Update percentage and regenerate pattern when user edits the input
function updatePercentageFromInput(colorIndex, value) {
    const newPercentage = parseFloat(value);
    if (isNaN(newPercentage) || newPercentage < 0 || newPercentage > 100) {
        // Invalid input, restore actual percentage
        updateColorPercentages();
        return;
    }
    
    // Get current percentages for all colors
    const currentPercentages = {};
    let totalPercentage = 0;
    
    // Get current actual percentages from brick data
    const colorCounts = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let brick of brickData) {
        if (brick.colorIndex >= 0 && brick.colorIndex < 9) {
            colorCounts[brick.colorIndex]++;
        }
    }
    const totalBricks = brickData.length;
    
    for (let idx = 0; idx < 9; idx++) {
        if (idx === colorIndex) {
            currentPercentages[idx] = newPercentage;
        } else {
            const actualPercentage = totalBricks > 0 ? (colorCounts[idx] / totalBricks) * 100 : 0;
            currentPercentages[idx] = actualPercentage;
        }
        totalPercentage += currentPercentages[idx];
    }
    
    // Normalize percentages if they don't sum to 100%
    if (totalPercentage !== 100 && totalPercentage > 0) {
        const scale = 100 / totalPercentage;
        for (let idx = 0; idx < 9; idx++) {
            currentPercentages[idx] = currentPercentages[idx] * scale;
        }
    }
    
    // Update the percentage variables
    for (let idx = 0; idx < 9; idx++) {
        switch(idx) {
            case 0: BRICK_PERCENTAGE_1 = currentPercentages[idx]; break;
            case 1: BRICK_PERCENTAGE_2 = currentPercentages[idx]; break;
            case 2: BRICK_PERCENTAGE_3 = currentPercentages[idx]; break;
            case 3: BRICK_PERCENTAGE_4 = currentPercentages[idx]; break;
            case 4: BRICK_PERCENTAGE_5 = currentPercentages[idx]; break;
            case 5: BRICK_PERCENTAGE_6 = currentPercentages[idx]; break;
            case 6: BRICK_PERCENTAGE_7 = currentPercentages[idx]; break;
            case 7: BRICK_PERCENTAGE_8 = currentPercentages[idx]; break;
            case 8: BRICK_PERCENTAGE_9 = currentPercentages[idx]; break;
        }
    }
    
    // Regenerate pattern with new percentages
    randomSeed(RANDOM_SEED);
    generateBrickPattern();
    
    // Update all percentage inputs to show new actual percentages
    updateColorPercentages();
    drawBothPatterns();
}

// Add a new color (up to 9 total)
function addColor() {
    if (activeColorIndices.length >= 9) return;
    
    // Find the next available color index (0-8)
    for (let i = 0; i < 9; i++) {
        if (!activeColorIndices.includes(i)) {
            activeColorIndices.push(i);
            activeColorIndices.sort(); // Keep sorted
            
            // Set a default percentage (distribute evenly)
            const brickPercentages = [
                BRICK_PERCENTAGE_1, BRICK_PERCENTAGE_2, BRICK_PERCENTAGE_3, BRICK_PERCENTAGE_4,
                BRICK_PERCENTAGE_5, BRICK_PERCENTAGE_6, BRICK_PERCENTAGE_7, BRICK_PERCENTAGE_8,
                BRICK_PERCENTAGE_9
            ];
            
            // Update the percentage for the new color
            switch(i) {
                case 0: BRICK_PERCENTAGE_1 = 100 / activeColorIndices.length; break;
                case 1: BRICK_PERCENTAGE_2 = 100 / activeColorIndices.length; break;
                case 2: BRICK_PERCENTAGE_3 = 100 / activeColorIndices.length; break;
                case 3: BRICK_PERCENTAGE_4 = 100 / activeColorIndices.length; break;
                case 4: BRICK_PERCENTAGE_5 = 100 / activeColorIndices.length; break;
                case 5: BRICK_PERCENTAGE_6 = 100 / activeColorIndices.length; break;
                case 6: BRICK_PERCENTAGE_7 = 100 / activeColorIndices.length; break;
                case 7: BRICK_PERCENTAGE_8 = 100 / activeColorIndices.length; break;
                case 8: BRICK_PERCENTAGE_9 = 100 / activeColorIndices.length; break;
            }
            
            // Redistribute percentages evenly across all active colors
            const equalPercentage = 100 / activeColorIndices.length;
            for (let idx of activeColorIndices) {
                switch(idx) {
                    case 0: BRICK_PERCENTAGE_1 = equalPercentage; break;
                    case 1: BRICK_PERCENTAGE_2 = equalPercentage; break;
                    case 2: BRICK_PERCENTAGE_3 = equalPercentage; break;
                    case 3: BRICK_PERCENTAGE_4 = equalPercentage; break;
                    case 4: BRICK_PERCENTAGE_5 = equalPercentage; break;
                    case 5: BRICK_PERCENTAGE_6 = equalPercentage; break;
                    case 6: BRICK_PERCENTAGE_7 = equalPercentage; break;
                    case 7: BRICK_PERCENTAGE_8 = equalPercentage; break;
                    case 8: BRICK_PERCENTAGE_9 = equalPercentage; break;
                }
            }
            
            // Regenerate pattern with new color
            randomSeed(RANDOM_SEED);
            generateBrickPattern();
            
            // Update UI
            updateColorTable();
            drawBothPatterns();
            break;
        }
    }
}

// Remove a color (minimum 1 color)
function removeColor(colorIndex) {
    if (activeColorIndices.length <= 1) return;
    if (!activeColorIndices.includes(colorIndex)) return;
    
    // Get the first remaining active color (to convert removed bricks to)
    const remainingColors = activeColorIndices.filter(idx => idx !== colorIndex);
    const convertToColor = remainingColors[0];
    
    // Convert all bricks of this color to the first remaining color
    const brickColors = [
        BRICK_COLOR_1, BRICK_COLOR_2, BRICK_COLOR_3, BRICK_COLOR_4, BRICK_COLOR_5,
        BRICK_COLOR_6, BRICK_COLOR_7, BRICK_COLOR_8, BRICK_COLOR_9
    ];
    
    for (let brick of brickData) {
        if (brick.colorIndex === colorIndex) {
            brick.colorIndex = convertToColor;
            brick.color = brickColors[convertToColor];
        }
    }
    
    // Remove from active colors
    activeColorIndices = remainingColors;
    
    // Set percentage to 0 for removed color
    switch(colorIndex) {
        case 0: BRICK_PERCENTAGE_1 = 0; break;
        case 1: BRICK_PERCENTAGE_2 = 0; break;
        case 2: BRICK_PERCENTAGE_3 = 0; break;
        case 3: BRICK_PERCENTAGE_4 = 0; break;
        case 4: BRICK_PERCENTAGE_5 = 0; break;
        case 5: BRICK_PERCENTAGE_6 = 0; break;
        case 6: BRICK_PERCENTAGE_7 = 0; break;
        case 7: BRICK_PERCENTAGE_8 = 0; break;
        case 8: BRICK_PERCENTAGE_9 = 0; break;
    }
    
    // Redistribute percentages evenly across remaining active colors
    const equalPercentage = 100 / activeColorIndices.length;
    for (let idx of activeColorIndices) {
        switch(idx) {
            case 0: BRICK_PERCENTAGE_1 = equalPercentage; break;
            case 1: BRICK_PERCENTAGE_2 = equalPercentage; break;
            case 2: BRICK_PERCENTAGE_3 = equalPercentage; break;
            case 3: BRICK_PERCENTAGE_4 = equalPercentage; break;
            case 4: BRICK_PERCENTAGE_5 = equalPercentage; break;
            case 5: BRICK_PERCENTAGE_6 = equalPercentage; break;
            case 6: BRICK_PERCENTAGE_7 = equalPercentage; break;
            case 7: BRICK_PERCENTAGE_8 = equalPercentage; break;
            case 8: BRICK_PERCENTAGE_9 = equalPercentage; break;
        }
    }
    
    // Update UI
    updateColorTable();
    updateColorPercentages();
    drawBothPatterns();
}

// Get list of available color indices (colors with non-zero percentages)
function getAvailableColorIndices() {
    const brickPercentages = [
        BRICK_PERCENTAGE_1, BRICK_PERCENTAGE_2, BRICK_PERCENTAGE_3, BRICK_PERCENTAGE_4,
        BRICK_PERCENTAGE_5, BRICK_PERCENTAGE_6, BRICK_PERCENTAGE_7, BRICK_PERCENTAGE_8,
        BRICK_PERCENTAGE_9
    ];
    
    const available = [];
    for (let i = 0; i < 9; i++) {
        if (brickPercentages[i] > 0) {
            available.push(i);
        }
    }
    return available;
}

// Cycle a brick to the next available color
function cycleBrickColor(brickIndex) {
    if (brickIndex < 0 || brickIndex >= brickData.length) {
        return;
    }
    
    const brick = brickData[brickIndex];
    const availableColors = getAvailableColorIndices();
    
    if (availableColors.length === 0) {
        return; // No available colors
    }
    
    // Find current color index in available colors list
    let currentIndexInList = availableColors.indexOf(brick.colorIndex);
    
    // If current color is not in available list (shouldn't happen, but handle it), start from first
    if (currentIndexInList === -1) {
        currentIndexInList = 0;
    }
    
    // Get next color index (wrap around)
    const nextIndexInList = (currentIndexInList + 1) % availableColors.length;
    const nextColorIndex = availableColors[nextIndexInList];
    
    // Set the brick to the new color
    setBrickColor(brickIndex, nextColorIndex);
}

// Set a brick to a specific color index (0-8)
function setBrickColor(brickIndex, colorIndex) {
    if (brickIndex < 0 || brickIndex >= brickData.length) {
        return;
    }
    
    if (colorIndex < 0 || colorIndex >= 9) {
        return;
    }
    
    // Check if this color has a non-zero percentage (for cycling purposes)
    const brickPercentages = [
        BRICK_PERCENTAGE_1, BRICK_PERCENTAGE_2, BRICK_PERCENTAGE_3, BRICK_PERCENTAGE_4,
        BRICK_PERCENTAGE_5, BRICK_PERCENTAGE_6, BRICK_PERCENTAGE_7, BRICK_PERCENTAGE_8,
        BRICK_PERCENTAGE_9
    ];
    
    if (brickPercentages[colorIndex] === 0) {
        return; // Don't allow setting to colors with 0% percentage
    }
    
    const brick = brickData[brickIndex];
    
    // Get the color array for the new color index
    const brickColors = [
        BRICK_COLOR_1, BRICK_COLOR_2, BRICK_COLOR_3, BRICK_COLOR_4, BRICK_COLOR_5,
        BRICK_COLOR_6, BRICK_COLOR_7, BRICK_COLOR_8, BRICK_COLOR_9
    ];
    
    // Update the brick
    brick.color = brickColors[colorIndex];
    brick.colorIndex = colorIndex;
    
    // Update the color input in the UI to reflect the current color
    const hexColor = rgbToHex(brick.color[0], brick.color[1], brick.color[2]);
    const colorInput = document.getElementById(`color-input-${colorIndex}`);
    if (colorInput) {
        colorInput.value = hexColor;
    }
}

// Get the brick index under the mouse cursor (in single pattern or tiled pattern area), or -1 if none
function getBrickUnderMouse() {
    const size = calculateCanvasSize();
    
    // First check single pattern area
    if (SHOW_SINGLE_PATTERN) {
        const SINGLE_PATTERN_PADDING = 20;
        const containerWidth = 500; // Full container width
        // Check if mouse is within single pattern area
        if (mouseX >= 0 && mouseX <= containerWidth && mouseY >= 0 && mouseY <= size.height) {
            // Calculate scale factor for single pattern
            const COURSING_OFFSET = COURSING_OFFSET_PERCENTAGE / 100;
            const maxExtension = COURSING_OFFSET > 0 ? (NUM_BRICKS_ACROSS * (BRICK_WIDTH + GROUT_THICKNESS) + COURSING_OFFSET * BRICK_WIDTH) - patternWidth : 0;
            const baseWidth = (patternWidth + maxExtension) * SCALE;
            const singlePatternScale = SCALE * (size.singleWidth / baseWidth);
            
            // Calculate pattern dimensions and centering (same as in drawBothPatterns)
            const patternWidthPixels = (patternWidth + maxExtension) * singlePatternScale;
            const patternHeightPixels = patternHeight * singlePatternScale;
            const availableWidth = containerWidth - (SINGLE_PATTERN_PADDING * 2);
            const availableHeight = size.height - (SINGLE_PATTERN_PADDING * 2);
            
            // Pattern is centered within the padded area
            const offsetX = SINGLE_PATTERN_PADDING + (availableWidth - patternWidthPixels) / 2;
            const offsetY = SINGLE_PATTERN_PADDING + (availableHeight - patternHeightPixels) / 2;
            
            // Convert mouse coordinates to pattern coordinates (inches)
            const patternX = (mouseX - offsetX) / singlePatternScale;
            const patternY = (mouseY - offsetY) / singlePatternScale;
            
            // Find which brick the mouse is over
            for (let i = 0; i < brickData.length; i++) {
                const brick = brickData[i];
                const brickX = brick.x; // Use unwrapped position for single pattern
                const brickY = brick.y;
                
                // Check if mouse is within this brick's bounds
                if (patternX >= brickX && patternX <= brickX + BRICK_WIDTH &&
                    patternY >= brickY && patternY <= brickY + BRICK_HEIGHT) {
                    return i;
                }
            }
        }
    }
    
    // Then check tiled pattern area - use a simpler approach
    // Since the tiled pattern is just repeated copies, we can find which tile
    // and then use the same coordinate system as the single pattern
    if (SHOW_TILED_PATTERN) {
        // Check if mouse is within tiled pattern area
        const singlePatternContainerWidth = SHOW_SINGLE_PATTERN ? 500 : 0;
        const tiledStartX = singlePatternContainerWidth;
        const fullTiledWidth = window.innerWidth - 300 - (SHOW_SINGLE_PATTERN ? 500 : 0);
        if (mouseX >= tiledStartX && mouseX <= tiledStartX + fullTiledWidth && 
            mouseY >= 0 && mouseY <= size.height) {
            
            // Calculate scale factor for tiled pattern (same as in drawTiledPatternWithTransform)
            const baseTiledWidth = (patternWidth + GROUT_THICKNESS) * TILE_SCALE * TILES_HORIZONTAL - GROUT_THICKNESS * TILE_SCALE;
            const baseTiledHeight = (patternHeight + GROUT_THICKNESS) * TILE_SCALE * TILES_VERTICAL - GROUT_THICKNESS * TILE_SCALE;
            const tiledPatternScale = TILE_SCALE * (size.tiledWidth / baseTiledWidth);
            
            // Get vertical offset (centering)
            const tiledOffsetY = (size.height - size.tiledHeight) / 2;
            
            // Mouse position relative to tiled pattern start
            let mouseXRelative = mouseX - tiledStartX;
            let mouseYRelative = mouseY - tiledOffsetY;
            
            // Reverse the transformations in the same order they were applied:
            // 1. Reverse pan (pan is in world coords, applied after zoom, so in screen it's zoom * pan)
            // 2. Reverse zoom
            // 3. Reverse offset (already done above)
            
            // Convert to world coordinates
            const worldX = (mouseXRelative / tiledPatternZoom) - tiledPatternPanX;
            const worldY = (mouseYRelative / tiledPatternZoom) - tiledPatternPanY;
            
            // Find which tile the mouse is over
            const tileWidth = (patternWidth + GROUT_THICKNESS) * tiledPatternScale;
            const tileHeight = (patternHeight + GROUT_THICKNESS) * tiledPatternScale;
            
            const tileX = Math.floor(worldX / tileWidth);
            const tileY = Math.floor(worldY / tileHeight);
            
            // Check if tile is within bounds
            if (tileX >= 0 && tileX < TILES_HORIZONTAL && tileY >= 0 && tileY < TILES_VERTICAL) {
                // Calculate position within the specific tile
                const tileOffsetX = tileX * tileWidth;
                const tileOffsetY = tileY * tileHeight;
                
                // Position relative to this tile's origin
                const localX = worldX - tileOffsetX;
                const localY = worldY - tileOffsetY;
                
                // Convert to pattern coordinates (inches) - this is the key step
                const patternX = localX / tiledPatternScale;
                const patternY = localY / tiledPatternScale;
                
                // Wrap X coordinate to pattern dimensions (for seamless tiling)
                let wrappedX = patternX;
                if (wrappedX < 0) {
                    wrappedX = wrappedX % (patternWidth + GROUT_THICKNESS);
                    if (wrappedX < 0) wrappedX += patternWidth + GROUT_THICKNESS;
                } else if (wrappedX >= patternWidth + GROUT_THICKNESS) {
                    wrappedX = wrappedX % (patternWidth + GROUT_THICKNESS);
                }
                
                // Find which brick the mouse is over (using wrapped positions)
                for (let i = 0; i < brickData.length; i++) {
                    const brick = brickData[i];
                    const brickX = brick.xWrapped; // Use wrapped position for tiled pattern
                    const brickY = brick.y;
                    
                    // Check if mouse is within this brick's bounds
                    if (wrappedX >= brickX && wrappedX < brickX + BRICK_WIDTH &&
                        patternY >= brickY && patternY < brickY + BRICK_HEIGHT) {
                        return i;
                    }
                    
                    // Also check wrapped positions (bricks that wrap around tile boundaries)
                    if (brickX < 0) {
                        // Brick wraps from end to beginning
                        const wrappedBrickX = brickX + patternWidth + GROUT_THICKNESS;
                        if (wrappedX >= wrappedBrickX && wrappedX < wrappedBrickX + BRICK_WIDTH &&
                            patternY >= brickY && patternY < brickY + BRICK_HEIGHT) {
                            return i;
                        }
                    }
                    if (brickX + BRICK_WIDTH > patternWidth + 0.01) {
                        // Brick wraps from beginning to end
                        const wrappedBrickX = brickX - patternWidth - GROUT_THICKNESS;
                        if (wrappedX >= wrappedBrickX && wrappedX < wrappedBrickX + BRICK_WIDTH &&
                            patternY >= brickY && patternY < brickY + BRICK_HEIGHT) {
                            return i;
                        }
                    }
                }
            }
        }
    }
    
    return -1; // No brick under mouse
}

// Export functions
function exportSinglePattern(format) {
    if (format === 'jpg') {
        // Create a temporary canvas for the single pattern
        const size = calculateCanvasSize();
        const SINGLE_PATTERN_PADDING = 20;
        // Export with padding included
        const exportWidth = size.singleWidth + (SINGLE_PATTERN_PADDING * 2);
        const exportHeight = size.singleHeight + (SINGLE_PATTERN_PADDING * 2);
        const tempCanvas = createGraphics(exportWidth, exportHeight);
        
        // Draw single pattern to temp canvas
        tempCanvas.background(GROUT_COLOR[0], GROUT_COLOR[1], GROUT_COLOR[2]);
        
        let singlePatternScale = SCALE;
        if (SHOW_SINGLE_PATTERN) {
            const COURSING_OFFSET = COURSING_OFFSET_PERCENTAGE / 100;
            const maxExtension = COURSING_OFFSET > 0 ? (NUM_BRICKS_ACROSS * (BRICK_WIDTH + GROUT_THICKNESS) + COURSING_OFFSET * BRICK_WIDTH) - patternWidth : 0;
            const baseWidth = (patternWidth + maxExtension) * SCALE;
            singlePatternScale = SCALE * (size.singleWidth / baseWidth);
        }
        
        const currentX = SINGLE_PATTERN_PADDING;
        const currentY = SINGLE_PATTERN_PADDING;
        
        for (let brick of brickData) {
            tempCanvas.fill(brick.color[0], brick.color[1], brick.color[2]);
            tempCanvas.noStroke();
            
            const brickX = brick.x; // Unwrapped for jagged edges
            const x = currentX + brickX * singlePatternScale;
            const y = currentY + brick.y * singlePatternScale;
            const w = BRICK_WIDTH * singlePatternScale;
            const h = BRICK_HEIGHT * singlePatternScale;
            
            tempCanvas.rect(x, y, w, h);
        }
        
        // Save as JPG
        tempCanvas.save('single-pattern.jpg');
    } else if (format === 'svg') {
        exportSinglePatternSVG();
    }
}

function exportTiledPattern(format) {
    if (format === 'jpg') {
        // Export the full tiled pattern (all tiles) at a fixed resolution
        // Calculate full pattern dimensions
        const fullTiledWidth = (patternWidth + GROUT_THICKNESS) * TILE_SCALE * TILES_HORIZONTAL - GROUT_THICKNESS * TILE_SCALE;
        const fullTiledHeight = (patternHeight + GROUT_THICKNESS) * TILE_SCALE * TILES_VERTICAL - GROUT_THICKNESS * TILE_SCALE;
        
        // Create a temporary canvas for the full tiled pattern
        const tempCanvas = createGraphics(fullTiledWidth, fullTiledHeight);
        
        // Draw grout background
        tempCanvas.background(GROUT_COLOR[0], GROUT_COLOR[1], GROUT_COLOR[2]);
        
        // Draw all tiles at base TILE_SCALE
        for (let tileY = 0; tileY < TILES_VERTICAL; tileY++) {
            for (let tileX = 0; tileX < TILES_HORIZONTAL; tileX++) {
                const tileOffsetX = tileX * (patternWidth + GROUT_THICKNESS) * TILE_SCALE;
                const tileOffsetY = tileY * (patternHeight + GROUT_THICKNESS) * TILE_SCALE;
                
                // Draw all bricks for this tile (with wrapping)
                for (let brick of brickData) {
                    const brickX = brick.xWrapped;
                    let x = tileOffsetX + brickX * TILE_SCALE;
                    const y = tileOffsetY + brick.y * TILE_SCALE;
                    const w = BRICK_WIDTH * TILE_SCALE;
                    const h = BRICK_HEIGHT * TILE_SCALE;
                    
                    tempCanvas.fill(brick.color[0], brick.color[1], brick.color[2]);
                    tempCanvas.noStroke();
                    tempCanvas.rect(x, y, w, h);
                    
                    // Handle wrapping
                    if (brickX < 0) {
                        x = tileOffsetX + (brickX + patternWidth + GROUT_THICKNESS) * TILE_SCALE;
                        tempCanvas.rect(x, y, w, h);
                    }
                    if (brickX + BRICK_WIDTH > patternWidth + 0.01) {
                        x = tileOffsetX + (brickX - patternWidth - GROUT_THICKNESS) * TILE_SCALE;
                        tempCanvas.rect(x, y, w, h);
                    }
                }
            }
        }
        
        // Save as JPG
        tempCanvas.save('tiled-pattern.jpg');
    } else if (format === 'svg') {
        exportTiledPatternSVG();
    }
}

function exportSinglePatternSVG() {
    const size = calculateCanvasSize();
    const SINGLE_PATTERN_PADDING = 20;
    let singlePatternScale = SCALE;
    if (SHOW_SINGLE_PATTERN) {
        const COURSING_OFFSET = COURSING_OFFSET_PERCENTAGE / 100;
        const maxExtension = COURSING_OFFSET > 0 ? (NUM_BRICKS_ACROSS * (BRICK_WIDTH + GROUT_THICKNESS) + COURSING_OFFSET * BRICK_WIDTH) - patternWidth : 0;
        const baseWidth = (patternWidth + maxExtension) * SCALE;
        singlePatternScale = SCALE * (size.singleWidth / baseWidth);
    }
    
    const exportWidth = size.singleWidth + (SINGLE_PATTERN_PADDING * 2);
    const exportHeight = size.singleHeight + (SINGLE_PATTERN_PADDING * 2);
    const currentX = SINGLE_PATTERN_PADDING;
    const currentY = SINGLE_PATTERN_PADDING;
    
    let svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${exportWidth}" height="${exportHeight}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${exportWidth}" height="${exportHeight}" fill="rgb(${GROUT_COLOR[0]}, ${GROUT_COLOR[1]}, ${GROUT_COLOR[2]})"/>
`;
    
    for (let brick of brickData) {
        const brickX = brick.x; // Unwrapped for jagged edges
        const x = currentX + brickX * singlePatternScale;
        const y = currentY + brick.y * singlePatternScale;
        const w = BRICK_WIDTH * singlePatternScale;
        const h = BRICK_HEIGHT * singlePatternScale;
        
        svg += `  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="rgb(${brick.color[0]}, ${brick.color[1]}, ${brick.color[2]})"/>\n`;
    }
    
    svg += `</svg>`;
    
    // Download SVG
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'single-pattern.svg';
    link.click();
    URL.revokeObjectURL(url);
}

function exportTiledPatternSVG() {
    // Export the full tiled pattern (all tiles) at base TILE_SCALE
    // Calculate full pattern dimensions
    const fullTiledWidth = (patternWidth + GROUT_THICKNESS) * TILE_SCALE * TILES_HORIZONTAL - GROUT_THICKNESS * TILE_SCALE;
    const fullTiledHeight = (patternHeight + GROUT_THICKNESS) * TILE_SCALE * TILES_VERTICAL - GROUT_THICKNESS * TILE_SCALE;
    
    let svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${fullTiledWidth}" height="${fullTiledHeight}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${fullTiledWidth}" height="${fullTiledHeight}" fill="rgb(${GROUT_COLOR[0]}, ${GROUT_COLOR[1]}, ${GROUT_COLOR[2]})"/>
`;
    
    // Draw all tiles at base TILE_SCALE
    for (let tileY = 0; tileY < TILES_VERTICAL; tileY++) {
        for (let tileX = 0; tileX < TILES_HORIZONTAL; tileX++) {
            const tileOffsetX = tileX * (patternWidth + GROUT_THICKNESS) * TILE_SCALE;
            const tileOffsetY = tileY * (patternHeight + GROUT_THICKNESS) * TILE_SCALE;
            
            // Draw all bricks for this tile (with wrapping)
            for (let brick of brickData) {
                const brickX = brick.xWrapped;
                let x = tileOffsetX + brickX * TILE_SCALE;
                const y = tileOffsetY + brick.y * TILE_SCALE;
                const w = BRICK_WIDTH * TILE_SCALE;
                const h = BRICK_HEIGHT * TILE_SCALE;
                
                svg += `  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="rgb(${brick.color[0]}, ${brick.color[1]}, ${brick.color[2]})"/>\n`;
                
                // Handle wrapping
                if (brickX < 0) {
                    x = tileOffsetX + (brickX + patternWidth + GROUT_THICKNESS) * TILE_SCALE;
                    svg += `  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="rgb(${brick.color[0]}, ${brick.color[1]}, ${brick.color[2]})"/>\n`;
                }
                if (brickX + BRICK_WIDTH > patternWidth + 0.01) {
                    x = tileOffsetX + (brickX - patternWidth - GROUT_THICKNESS) * TILE_SCALE;
                    svg += `  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="rgb(${brick.color[0]}, ${brick.color[1]}, ${brick.color[2]})"/>\n`;
                }
            }
        }
    }
    
    svg += `</svg>`;
    
    // Download SVG
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'tiled-pattern.svg';
    link.click();
    URL.revokeObjectURL(url);
}

// Canvas size is now fixed - zoom/pan uses transformations instead
// Removed updateCanvasSize() as it's no longer needed

// Export all settings and brick pattern data to JSON
function exportSettings() {
    const settings = {
        version: "1.0",
        // Brick dimensions
        brickWidth: BRICK_WIDTH,
        brickHeight: BRICK_HEIGHT,
        groutThickness: GROUT_THICKNESS,
        groutColor: GROUT_COLOR,
        
        // Pattern settings
        numCourses: NUM_COURSES,
        numBricksAcross: NUM_BRICKS_ACROSS,
        coursingOffsetPercentage: COURSING_OFFSET_PERCENTAGE,
        
        // Random seed
        randomSeed: RANDOM_SEED,
        
        // Brick colors (all 9)
        brickColors: [
            BRICK_COLOR_1, BRICK_COLOR_2, BRICK_COLOR_3, BRICK_COLOR_4, BRICK_COLOR_5,
            BRICK_COLOR_6, BRICK_COLOR_7, BRICK_COLOR_8, BRICK_COLOR_9
        ],
        
        // Brick percentages (all 9)
        brickPercentages: [
            BRICK_PERCENTAGE_1, BRICK_PERCENTAGE_2, BRICK_PERCENTAGE_3, BRICK_PERCENTAGE_4,
            BRICK_PERCENTAGE_5, BRICK_PERCENTAGE_6, BRICK_PERCENTAGE_7, BRICK_PERCENTAGE_8,
            BRICK_PERCENTAGE_9
        ],
        
        // Active color indices
        activeColorIndices: activeColorIndices,
        
        // Brick pattern data (positions and colors)
        brickData: brickData
    };
    
    // Log export info for debugging
    console.log('Exporting settings:', {
        brickCount: brickData.length,
        sampleBrick: brickData.length > 0 ? brickData[0] : null
    });
    
    // Convert to JSON string
    const jsonString = JSON.stringify(settings, null, 2);
    
    // Create a blob and download
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'brick-pattern-settings.json';
    link.click();
    URL.revokeObjectURL(url);
}

// Import settings from JSON file
function importSettings() {
    // Create a file input element
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.onchange = function(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const settings = JSON.parse(e.target.result);
                
                // Validate that it's a valid settings file
                if (!settings.version || !settings.brickData) {
                    alert('Invalid settings file. Please select a valid brick pattern settings file.');
                    return;
                }
                
                // Restore brick dimensions
                if (settings.brickWidth !== undefined) BRICK_WIDTH = settings.brickWidth;
                if (settings.brickHeight !== undefined) BRICK_HEIGHT = settings.brickHeight;
                if (settings.groutThickness !== undefined) GROUT_THICKNESS = settings.groutThickness;
                if (settings.groutColor !== undefined) GROUT_COLOR = settings.groutColor;
                
                // Restore pattern settings
                if (settings.numCourses !== undefined) NUM_COURSES = settings.numCourses;
                if (settings.numBricksAcross !== undefined) NUM_BRICKS_ACROSS = settings.numBricksAcross;
                if (settings.coursingOffsetPercentage !== undefined) COURSING_OFFSET_PERCENTAGE = settings.coursingOffsetPercentage;
                
                // Note: We'll restore random seed AFTER restoring brickData
                // This prevents any random operations from affecting the restored pattern
                
                // Restore brick colors
                if (settings.brickColors && settings.brickColors.length === 9) {
                    BRICK_COLOR_1 = settings.brickColors[0];
                    BRICK_COLOR_2 = settings.brickColors[1];
                    BRICK_COLOR_3 = settings.brickColors[2];
                    BRICK_COLOR_4 = settings.brickColors[3];
                    BRICK_COLOR_5 = settings.brickColors[4];
                    BRICK_COLOR_6 = settings.brickColors[5];
                    BRICK_COLOR_7 = settings.brickColors[6];
                    BRICK_COLOR_8 = settings.brickColors[7];
                    BRICK_COLOR_9 = settings.brickColors[8];
                }
                
                // Restore active color indices
                if (settings.activeColorIndices !== undefined) {
                    activeColorIndices = settings.activeColorIndices;
                }
                
                // IMPORTANT: Restore brick pattern data FIRST (before percentages)
                // This preserves exact brick positions and colors
                if (settings.brickData && Array.isArray(settings.brickData) && settings.brickData.length > 0) {
                    // Deep copy the brickData to preserve exact colors and positions
                    brickData = settings.brickData.map(brick => {
                        // Ensure we have all required fields and preserve exact values
                        return {
                            x: typeof brick.x === 'number' ? brick.x : 0,
                            xWrapped: typeof brick.xWrapped === 'number' ? brick.xWrapped : 0,
                            y: typeof brick.y === 'number' ? brick.y : 0,
                            color: Array.isArray(brick.color) && brick.color.length === 3 
                                ? [brick.color[0], brick.color[1], brick.color[2]] // Preserve exact RGB color
                                : [128, 128, 128], // Fallback to gray if invalid
                            colorIndex: typeof brick.colorIndex === 'number' ? brick.colorIndex : 0
                        };
                    });
                    
                    console.log('Imported brickData:', brickData.length, 'bricks');
                    
                    // NOW calculate percentages FROM the restored brickData
                    // This ensures percentages match the actual pattern, not outdated saved values
                    calculatePercentagesFromBrickData();
                    
                    // Restore random seed (for reference, but won't affect the restored pattern)
                    if (settings.randomSeed !== undefined) RANDOM_SEED = settings.randomSeed;
                    
                    // Note: We preserve the exact colors and positions from the saved brickData
                    // This ensures that manually placed bricks keep their exact colors and positions
                    // We do NOT regenerate the pattern - we use the exact brickData that was saved
                } else {
                    // If brickData is missing or invalid, restore percentages and regenerate pattern
                    console.log('Regenerating pattern - brickData missing or invalid');
                    
                    // Restore random seed before regenerating
                    if (settings.randomSeed !== undefined) RANDOM_SEED = settings.randomSeed;
                    
                    // Restore brick percentages only if brickData is missing
                    if (settings.brickPercentages && settings.brickPercentages.length === 9) {
                        BRICK_PERCENTAGE_1 = settings.brickPercentages[0];
                        BRICK_PERCENTAGE_2 = settings.brickPercentages[1];
                        BRICK_PERCENTAGE_3 = settings.brickPercentages[2];
                        BRICK_PERCENTAGE_4 = settings.brickPercentages[3];
                        BRICK_PERCENTAGE_5 = settings.brickPercentages[4];
                        BRICK_PERCENTAGE_6 = settings.brickPercentages[5];
                        BRICK_PERCENTAGE_7 = settings.brickPercentages[6];
                        BRICK_PERCENTAGE_8 = settings.brickPercentages[7];
                        BRICK_PERCENTAGE_9 = settings.brickPercentages[8];
                    }
                    
                    randomSeed(RANDOM_SEED);
                    generateBrickPattern();
                }
                
                // Recalculate pattern dimensions
                patternWidth = NUM_BRICKS_ACROSS * (BRICK_WIDTH + GROUT_THICKNESS) - GROUT_THICKNESS;
                patternHeight = NUM_COURSES * (BRICK_HEIGHT + GROUT_THICKNESS) - GROUT_THICKNESS;
                
                // Update all UI controls
                updateUIFromSettings();
                
                // Update canvas size
                setupCanvas();
                
                // Redraw patterns
                drawBothPatterns();
                
                alert('Settings imported successfully!');
            } catch (error) {
                console.error('Error importing settings:', error);
                alert('Error importing settings: ' + error.message);
            }
        };
        
        reader.readAsText(file);
    };
    
    input.click();
}

// Update all UI controls to match current settings
function updateUIFromSettings() {
    // Update random seed slider
    const seedSlider = document.getElementById('random-seed-slider');
    const seedDisplay = document.getElementById('random-seed-display');
    if (seedSlider) seedSlider.value = RANDOM_SEED;
    if (seedDisplay) seedDisplay.textContent = RANDOM_SEED;
    
    // Update grout color picker
    const groutColorInput = document.getElementById('grout-color-input');
    if (groutColorInput) {
        groutColorInput.value = rgbToHex(GROUT_COLOR[0], GROUT_COLOR[1], GROUT_COLOR[2]);
    }
    
    // Update brick dimensions
    const brickWidthInput = document.getElementById('brick-width-input');
    const brickHeightInput = document.getElementById('brick-height-input');
    const groutThicknessInput = document.getElementById('grout-thickness-input');
    if (brickWidthInput) brickWidthInput.value = BRICK_WIDTH;
    if (brickHeightInput) brickHeightInput.value = BRICK_HEIGHT;
    if (groutThicknessInput) groutThicknessInput.value = GROUT_THICKNESS;
    
    // Update pattern size
    const bricksAcrossInput = document.getElementById('bricks-across-input');
    const coursesInput = document.getElementById('courses-input');
    if (bricksAcrossInput) bricksAcrossInput.value = NUM_BRICKS_ACROSS;
    if (coursesInput) coursesInput.value = NUM_COURSES;
    
    // Update offset slider
    const offsetSlider = document.getElementById('offset-slider');
    const offsetDisplay = document.getElementById('offset-display');
    if (offsetSlider) offsetSlider.value = COURSING_OFFSET_PERCENTAGE;
    if (offsetDisplay) offsetDisplay.textContent = COURSING_OFFSET_PERCENTAGE + '%';
    
    // Update color table
    updateColorTable();
    
    // Update color percentages display
    updateColorPercentages();
    
    // Update zoom display
    updateZoomDisplay();
}

