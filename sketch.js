// ============================================
// INPUT PARAMETERS - Configure these at the top
// ============================================

// Joint settings
let JOINT_THICKNESS = 0.375; // inches
let JOINT_COLOR = [191, 196, 196]; // RGB color for joint (light gray)

// Module dimensions (in inches)
let MODULE_WIDTH = 7.625;
let MODULE_HEIGHT = 3.625;

// Coursing offset percentage (0-100, 50 = standard running bond, 0 = stack bond)
let COURSING_OFFSET_PERCENTAGE = 50; // Percentage of module width to offset

// Pattern dimensions (mutable for UI controls)
let NUM_COURSES = 12; // Number of courses (rows) high (must be even)
let NUM_MODULES_ACROSS = 6; // Number of modules across for pattern array

// Random seed for reproducible patterns (will be set by slider)
let RANDOM_SEED = 123; // Change this to get different random module arrangements

// Module colors (RGB values) - 9 options (now mutable for UI changes)
let MODULE_COLOR_1 = [215, 205, 205];   
let MODULE_COLOR_2 = [128, 128, 128];   
let MODULE_COLOR_3 = [90, 90, 90];   
let MODULE_COLOR_4 = [227, 218, 218];   
let MODULE_COLOR_5 = [160, 82, 45];   
let MODULE_COLOR_6 = [210, 180, 140]; 
let MODULE_COLOR_7 = [184, 134, 11];  
let MODULE_COLOR_8 = [128, 128, 128]; 
let MODULE_COLOR_9 = [101, 67, 33];   

// Module percentages (should total 100%)
// All 9 colors are always active
let activeColorIndices = [0, 1, 2, 3, 4, 5, 6, 7, 8]; // All colors (0-8)
let MODULE_PERCENTAGE_1 = 80;
let MODULE_PERCENTAGE_2 = 10;
let MODULE_PERCENTAGE_3 = 5;
let MODULE_PERCENTAGE_4 = 5;
let MODULE_PERCENTAGE_5 = 0;
let MODULE_PERCENTAGE_6 = 0;
let MODULE_PERCENTAGE_7 = 0;
let MODULE_PERCENTAGE_8 = 0;
let MODULE_PERCENTAGE_9 = 0;

// Scale factor for display (pixels per inch)
const SCALE = 10; // Adjust this to make the pattern larger/smaller on screen

// Tiling visualization settings
let TILES_HORIZONTAL = 15; // Number of pattern tiles to show horizontally
let TILES_VERTICAL = 15; // Number of pattern tiles to show vertically
const TILE_SCALE = 3; // Base scale factor for tiled view (smaller = more tiles fit on screen)
const SHOW_BASE_PATTERN = true; // Show the base repeating pattern
const SHOW_PATTERN_ARRAY = true; // Show the pattern array view
const PATTERN_SPACING = 20; // Spacing between the two views in pixels

// Zoom control for pattern array (can be adjusted via UI)
let patternArrayZoom = 1.0; // Zoom multiplier for pattern array
let patternArrayPanX = 0; // Pan offset X for pattern array
let patternArrayPanY = 0; // Pan offset Y for pattern array
let isDragging = false; // Whether user is currently dragging
let wasDragging = false; // Whether user just finished dragging (to prevent click after drag)
let lastMouseX = 0; // Last mouse X position for dragging
let lastMouseY = 0; // Last mouse Y position for dragging
let patternArrayStartX = 0; // X position where pattern array starts on canvas
let patternArrayStartY = 0; // Y position where pattern array starts on canvas

// ============================================
// END OF INPUT PARAMETERS
// ============================================

let patternWidth; // Width of the repeating pattern in inches
let patternHeight; // Height of the repeating pattern in inches
let moduleData = []; // Array to store module positions and colors

function setup() {
    // Set random seed for reproducible patterns
    randomSeed(RANDOM_SEED);
    
    // Calculate pattern dimensions
    // Pattern width is based on the number of modules across
    patternWidth = NUM_MODULES_ACROSS * (MODULE_WIDTH + JOINT_THICKNESS) - JOINT_THICKNESS;
    patternHeight = NUM_COURSES * (MODULE_HEIGHT + JOINT_THICKNESS) - JOINT_THICKNESS;
    
    // Initialize color table UI (must be before generateModulePattern to set up color refs)
    initializeColorTable();
    
    // Initialize joint color picker
    initializeJointColorPicker();
    
    // Generate the module pattern (patternWidth is now defined)
    generateModulePattern();
    
    // Calculate responsive canvas size
    setupCanvas();
    
    // Update percentages after pattern generation
    updateColorPercentages();
    
    // Draw both patterns
    drawBothPatterns();
    
    // Initialize zoom display
    updateZoomDisplay();
    
    // Initialize pattern dimensions display
    updatePatternDimensions();
    // Initialize pattern array dimensions display
    updatePatternArrayDimensions();
}

function calculateCanvasSize() {
    // Get available space (full viewport)
    const availHeight = window.innerHeight;
    const SINGLE_PATTERN_PADDING = 50; 
    
    // Base pattern: fixed 500px width container, but pattern area is 500 - 40 (20px padding each side)
    let singlePatternWidth = 0;
    let singlePatternHeight = 0;
    
    if (SHOW_BASE_PATTERN) {
        const COURSING_OFFSET = COURSING_OFFSET_PERCENTAGE / 100;
        const maxExtension = COURSING_OFFSET > 0 ? (NUM_MODULES_ACROSS * (MODULE_WIDTH + JOINT_THICKNESS) + COURSING_OFFSET * MODULE_WIDTH) - patternWidth : 0;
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
    
    // Pattern array: fills remaining width, scale height to fit
    let tiledPatternWidth = 0;
    let tiledPatternHeight = 0;
    
    if (SHOW_PATTERN_ARRAY) {
        const baseTiledWidth = (patternWidth + JOINT_THICKNESS) * TILE_SCALE * TILES_HORIZONTAL - JOINT_THICKNESS * TILE_SCALE;
        const baseTiledHeight = (patternHeight + JOINT_THICKNESS) * TILE_SCALE * TILES_VERTICAL - JOINT_THICKNESS * TILE_SCALE;
        
        // Available width for pattern array (total width - left column - base pattern container)
        // Make sure it fills the entire remaining space
        const availWidth = window.innerWidth - 300 - (SHOW_BASE_PATTERN ? 500 : 0);
        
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
    // For pattern array, use full available width to ensure it fills the container
    // For base pattern, use full container width (500px) to include padding area
    const fullTiledWidth = window.innerWidth - 300 - (SHOW_BASE_PATTERN ? 500 : 0);
    const singlePatternContainerWidth = SHOW_BASE_PATTERN ? 500 : 0; // Full container width including padding
    const canvasWidth = singlePatternContainerWidth + 
                        (SHOW_PATTERN_ARRAY ? fullTiledWidth : 0);
    const canvasHeight = Math.max(
        SHOW_BASE_PATTERN ? singlePatternHeight : 0,
        SHOW_PATTERN_ARRAY ? tiledPatternHeight : 0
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

function generateModulePattern() {
    // Collect all module colors and percentages
    const moduleColors = [
        MODULE_COLOR_1, MODULE_COLOR_2, MODULE_COLOR_3, MODULE_COLOR_4, MODULE_COLOR_5,
        MODULE_COLOR_6, MODULE_COLOR_7, MODULE_COLOR_8, MODULE_COLOR_9
    ];
    
    const modulePercentages = [
        MODULE_PERCENTAGE_1, MODULE_PERCENTAGE_2, MODULE_PERCENTAGE_3, MODULE_PERCENTAGE_4,
        MODULE_PERCENTAGE_5, MODULE_PERCENTAGE_6, MODULE_PERCENTAGE_7, MODULE_PERCENTAGE_8,
        MODULE_PERCENTAGE_9
    ];
    
    // Only use active colors for pattern generation
    const activePercentages = [];
    for (let i = 0; i < 9; i++) {
        if (activeColorIndices.includes(i)) {
            activePercentages.push(modulePercentages[i]);
        } else {
            activePercentages.push(0); // Inactive colors get 0%
        }
    }
    
    // Calculate total number of modules needed
    // For offset rows with wrapping, we still use NUM_MODULES_ACROSS per course
    // The wrapping will handle modules that extend beyond the pattern width
    const totalModules = NUM_COURSES * NUM_MODULES_ACROSS;
    
    // Calculate how many modules of each color we need (only active colors)
    const moduleCounts = [];
    let assignedModules = 0;
    
    for (let i = 0; i < 9; i++) {
        // Only count modules for active colors
        if (activeColorIndices.includes(i)) {
            const count = Math.round((activePercentages[i] / 100) * totalModules);
            moduleCounts.push(count);
            assignedModules += count;
        } else {
            moduleCounts.push(0); // Inactive colors get 0 modules
        }
    }
    
    // Adjust for rounding errors - add/subtract from the largest active color
    const difference = totalModules - assignedModules;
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
        moduleCounts[maxIndex] += difference;
    }
    
    // Create array of all modules with their colors (only active colors)
    const allModules = [];
    for (let i = 0; i < 9; i++) {
        // Only create modules for active colors
        if (activeColorIndices.includes(i) && moduleCounts[i] > 0) {
            for (let j = 0; j < moduleCounts[i]; j++) {
                allModules.push({
                    color: moduleColors[i],
                    colorIndex: i
                });
            }
        }
    }
    
    // Use distributed placement to spread colors evenly (dithering-like approach)
    const distributedModules = distributeColorsEvenly(allModules, moduleCounts, totalModules);
    
    // Apply controlled local jitter for natural variation while maintaining seed
    const jitteredModules = applyLocalJitter(distributedModules);
    
    // Now place modules in the pattern with running bond offset
    // Store both unwrapped positions (for jagged edges) and wrapped positions (for tiling)
    moduleData = [];
    let moduleIndex = 0;
    
    // Convert offset percentage to actual offset value (0-1)
    const COURSING_OFFSET = COURSING_OFFSET_PERCENTAGE / 100;
    
    for (let course = 0; course < NUM_COURSES; course++) {
        const isOffset = course % 2 !== 0 && COURSING_OFFSET > 0;
        const offset = isOffset ? COURSING_OFFSET * MODULE_WIDTH : 0;
        
        // Place exactly NUM_MODULES_ACROSS modules per course
        for (let module = 0; module < NUM_MODULES_ACROSS; module++) {
            if (moduleIndex >= jitteredModules.length) break;
            
            // Store the unwrapped position (for jagged edges in base pattern view)
            const xUnwrapped = (module * (MODULE_WIDTH + JOINT_THICKNESS)) + offset;
            
            // Calculate wrapped position (for seamless tiling)
            let xWrapped = xUnwrapped;
            if (xWrapped + MODULE_WIDTH > patternWidth + 0.01) {
                xWrapped = xWrapped - patternWidth - JOINT_THICKNESS;
            }
            
            const y = course * (MODULE_HEIGHT + JOINT_THICKNESS);
            
            moduleData.push({
                x: xUnwrapped,  // Unwrapped position for jagged edges
                xWrapped: xWrapped,  // Wrapped position for tiling
                y: y,
                color: jitteredModules[moduleIndex].color,
                colorIndex: jitteredModules[moduleIndex].colorIndex  // Store color index for cycling
            });
            moduleIndex++;
        }
    }
}

function distributeColorsEvenly(modules, moduleCounts, totalModules) {
    // Use error diffusion dithering to distribute colors evenly
    // This prevents clumping while maintaining the correct percentages
    
    // Create error accumulator for each color
    const errors = new Array(9).fill(0);
    const result = new Array(totalModules);
    const available = [...modules]; // Copy of available modules
    const usedCount = new Array(9).fill(0);
    
    // Calculate ideal spacing for each color
    const idealSpacing = [];
    for (let i = 0; i < 9; i++) {
        idealSpacing.push(moduleCounts[i] > 0 ? totalModules / moduleCounts[i] : Infinity);
    }
    
    // Place modules one by one using error diffusion
    for (let pos = 0; pos < totalModules; pos++) {
        let bestColorIndex = -1;
        let bestScore = Infinity;
        
        // Find the color that "should" be placed here based on error
        for (let i = 0; i < 9; i++) {
            if (usedCount[i] < moduleCounts[i]) {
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
        
        // Find a module of the selected color
        let moduleIndex = -1;
        for (let i = 0; i < available.length; i++) {
            if (available[i].colorIndex === bestColorIndex) {
                moduleIndex = i;
                break;
            }
        }
        
        if (moduleIndex >= 0) {
            result[pos] = available[moduleIndex];
            usedCount[bestColorIndex]++;
            
            // Update error for this color
            const expectedCount = (pos + 1) / idealSpacing[bestColorIndex];
            errors[bestColorIndex] = expectedCount - usedCount[bestColorIndex];
            
            // Remove used module
            available.splice(moduleIndex, 1);
        } else {
            // Fallback: use any available module
            result[pos] = available.shift();
            if (result[pos]) {
                usedCount[result[pos].colorIndex]++;
            }
        }
    }
    
    return result;
}

function applyLocalJitter(modules) {
    // Apply controlled random swaps within local neighborhoods
    // This adds natural variation while maintaining overall distribution
    const result = [...modules];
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

// Draw pattern dimensions below and to the right of the base pattern
function drawPatternDimensions(offsetX, offsetY, scale, size) {
    // Calculate pattern dimensions using the user's formula: num modules * (module width + joint size)
    const calculatedWidth = NUM_MODULES_ACROSS * (MODULE_WIDTH + JOINT_THICKNESS);
    const calculatedHeight = NUM_COURSES * (MODULE_HEIGHT + JOINT_THICKNESS);
    
    // Convert to feet and fractional inches
    const widthText = inchesToFeetAndFractionalInches(calculatedWidth);
    const heightText = inchesToFeetAndFractionalInches(calculatedHeight);
    
    // Calculate pattern dimensions in pixels
    const COURSING_OFFSET = COURSING_OFFSET_PERCENTAGE / 100;
    const maxExtension = COURSING_OFFSET > 0 ? (NUM_MODULES_ACROSS * (MODULE_WIDTH + JOINT_THICKNESS) + COURSING_OFFSET * MODULE_WIDTH) - patternWidth : 0;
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

// Draw pattern array dimensions below and to the right of the pattern array area
function drawPatternArrayDimensions(offsetX, offsetY, scale, patternWidthPixels, patternHeightPixels) {
    // Calculate total dimensions of the tiled pattern in inches
    // Total width = number of tiles horizontally * pattern width (including grout between tiles)
    const singlePatternWidth = NUM_MODULES_ACROSS * (MODULE_WIDTH + JOINT_THICKNESS);
    const singlePatternHeight = NUM_COURSES * (MODULE_HEIGHT + JOINT_THICKNESS);
    
    // Total dimensions = tiles * pattern size - grout thickness (last tile doesn't need grout after it)
    const totalWidth = TILES_HORIZONTAL * singlePatternWidth - JOINT_THICKNESS;
    const totalHeight = TILES_VERTICAL * singlePatternHeight - JOINT_THICKNESS;
    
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
    if (SHOW_BASE_PATTERN) {
        const COURSING_OFFSET = COURSING_OFFSET_PERCENTAGE / 100;
        const maxExtension = COURSING_OFFSET > 0 ? (NUM_MODULES_ACROSS * (MODULE_WIDTH + JOINT_THICKNESS) + COURSING_OFFSET * MODULE_WIDTH) - patternWidth : 0;
        const baseWidth = (patternWidth + maxExtension) * SCALE;
        singlePatternScale = SCALE * (size.singleWidth / baseWidth);
    }
    
    // Draw grout-colored background for entire canvas (single pattern area)
    // Include padding area - the container is 500px wide, so we need to draw background for full width
    fill(JOINT_COLOR[0], JOINT_COLOR[1], JOINT_COLOR[2]);
    noStroke();
    if (SHOW_BASE_PATTERN) {
        // Draw background for the full container width (500px) including padding
        // The canvas starts at the left edge of the pattern area, but we need to account for padding
        const SINGLE_PATTERN_PADDING = 20;
        const containerWidth = 500; // Full container width
        rect(0, 0, containerWidth, size.height);
    }
    
    // Draw tiled pattern first (behind single pattern) if enabled
    if (SHOW_PATTERN_ARRAY) {
        // Store the position where tiled pattern starts (for mouse interaction)
        // Use full container width (500px) for single pattern area
        const singlePatternContainerWidth = SHOW_BASE_PATTERN ? 500 : 0;
        patternArrayStartX = singlePatternContainerWidth;
        
        // Calculate the full width available for tiled pattern (to fill entire container)
        const fullTiledWidth = window.innerWidth - 300 - (SHOW_BASE_PATTERN ? 500 : 0);
        
        // Center vertically
        currentY = (size.height - size.tiledHeight) / 2;
        patternArrayStartY = currentY;
        
        // Draw grout-colored background for entire tiled pattern area (fill full width)
        fill(JOINT_COLOR[0], JOINT_COLOR[1], JOINT_COLOR[2]);
        noStroke();
        rect(patternArrayStartX, 0, fullTiledWidth, size.height);
        
        // Use clipping to restrict tiled pattern to its area only
        push();
        // Set clipping region for tiled pattern area (full width)
        drawingContext.beginPath();
        drawingContext.rect(patternArrayStartX, 0, fullTiledWidth, size.height);
        drawingContext.clip();
        
        // Draw tiled pattern with transformations for zoom and pan
        drawPatternArrayWithTransform(patternArrayStartX, currentY);
        
        pop(); // Restore clipping
    }
    
    // Draw single large pattern on top (with jagged edges - no wrapping)
    if (SHOW_BASE_PATTERN) {
        const SINGLE_PATTERN_PADDING = 20;
        const containerWidth = 500; // Full container width
        
        // Calculate pattern dimensions in pixels for centering
        const COURSING_OFFSET = COURSING_OFFSET_PERCENTAGE / 100;
        const maxExtension = COURSING_OFFSET > 0 ? (NUM_MODULES_ACROSS * (MODULE_WIDTH + JOINT_THICKNESS) + COURSING_OFFSET * MODULE_WIDTH) - patternWidth : 0;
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
    if (SHOW_BASE_PATTERN && SHOW_PATTERN_ARRAY) {
        const SINGLE_PATTERN_PADDING = 20;
        const containerWidth = 500; // Full container width
        
        // Draw a grout-colored rectangle that covers the single pattern area including padding
        // This ensures the tiled pattern doesn't bleed through when zoomed
        fill(JOINT_COLOR[0], JOINT_COLOR[1], JOINT_COLOR[2]);
        noStroke();
        rect(0, 0, containerWidth, size.height);
        
        // Redraw the single pattern on top of the mask
        const COURSING_OFFSET = COURSING_OFFSET_PERCENTAGE / 100;
        const maxExtension = COURSING_OFFSET > 0 ? (NUM_MODULES_ACROSS * (MODULE_WIDTH + JOINT_THICKNESS) + COURSING_OFFSET * MODULE_WIDTH) - patternWidth : 0;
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
    for (let module of moduleData) {
        fill(module.color[0], module.color[1], module.color[2]);
        noStroke();
        
        // Use wrapped or unwrapped position based on parameter
        const moduleX = useWrapping ? module.xWrapped : module.x;
        let x = offsetX + moduleX * scale;
        const y = offsetY + module.y * scale;
        const w = MODULE_WIDTH * scale;
        const h = MODULE_HEIGHT * scale;
        
        // Draw the module at its position
        rect(x, y, w, h);
        
        // If wrapping is enabled, also draw wrapped modules at their alternate positions
        if (useWrapping) {
            // If module has negative x (wraps from end to beginning), also draw it wrapped at the end
            if (moduleX < 0) {
                x = offsetX + (moduleX + patternWidth + JOINT_THICKNESS) * scale;
                rect(x, y, w, h);
            }
            
            // If module extends beyond pattern width (wraps from beginning to end), also draw it wrapped at the start
            if (moduleX + MODULE_WIDTH > patternWidth + 0.01) {
                x = offsetX + (moduleX - patternWidth - JOINT_THICKNESS) * scale;
                rect(x, y, w, h);
            }
        }
    }
}

function drawPatternArrayWithTransform(offsetX, offsetY) {
    // Draw the pattern tiled multiple times with zoom and pan transformations
    const size = calculateCanvasSize();
    
    // Calculate scale factor for tiled pattern based on actual display size
    const baseTiledWidth = (patternWidth + JOINT_THICKNESS) * TILE_SCALE * TILES_HORIZONTAL - JOINT_THICKNESS * TILE_SCALE;
    const baseTiledHeight = (patternHeight + JOINT_THICKNESS) * TILE_SCALE * TILES_VERTICAL - JOINT_THICKNESS * TILE_SCALE;
    const tiledPatternScale = TILE_SCALE * (size.tiledWidth / baseTiledWidth);
    
    push(); // Save current transformation state
    
    // Move to the tiled pattern area
    translate(offsetX, offsetY);
    
    // Apply zoom first (scale from origin)
    scale(patternArrayZoom);
    
    // Then apply pan (pan is already in world coordinates, so it works with zoom)
    translate(patternArrayPanX, patternArrayPanY);
    
    // Draw the tiled pattern at calculated scale
    drawPatternArrayAtPosition(0, 0, tiledPatternScale);
    
    pop(); // Restore transformation state
    
}

function drawPatternArrayAtPosition(offsetX, offsetY, scale) {
    // Draw the pattern tiled multiple times at a specific position
    // Add grout thickness between tiles for proper spacing
    // scale: the scale factor to use for drawing the tiled pattern
    
    for (let tileY = 0; tileY < TILES_VERTICAL; tileY++) {
        for (let tileX = 0; tileX < TILES_HORIZONTAL; tileX++) {
            // Calculate offset for this tile, accounting for grout between tiles
            const tileOffsetX = offsetX + tileX * (patternWidth + JOINT_THICKNESS) * scale;
            const tileOffsetY = offsetY + tileY * (patternHeight + JOINT_THICKNESS) * scale;
            
            // Draw all modules for this tile with wrapping enabled for seamless tiling
            drawPatternAtPosition(tileOffsetX, tileOffsetY, scale, true);
        }
    }
}

function drawPatternArray() {
    // Draw grout (background)
    background(JOINT_COLOR[0], JOINT_COLOR[1], JOINT_COLOR[2]);
    
    // Draw the pattern tiled multiple times
    drawPatternArrayAtPosition(0, 0);
}

function drawPattern() {
    // Draw grout (background)
    background(JOINT_COLOR[0], JOINT_COLOR[1], JOINT_COLOR[2]);
    
    // Draw all modules (with jagged edges - no wrapping)
    drawPatternAtPosition(0, 0, SCALE, false);
}

function draw() {
    // Redraw continuously for smooth interactions
    drawBothPatterns();
}

function mousePressed() {
    // Only allow dragging if mouse is over tiled pattern AND not over left column
    if (SHOW_PATTERN_ARRAY && isMouseOverPatternArray() && !isMouseOverLeftColumn()) {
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
    
    const moduleIndex = getModuleUnderMouse();
    if (moduleIndex >= 0) {
        // Cycle to next available color
        cycleModuleColor(moduleIndex);
        updateColorPercentages(); // Update percentages display
        drawBothPatterns();
    }
}

function keyPressed() {
    // Check if a number key (1-9) was pressed
    // p5.js key codes: '1' through '9' are 49-57, or we can check the key directly
    if (key >= '1' && key <= '9') {
        const colorIndex = parseInt(key) - 1; // Convert '1'-'9' to 0-8
        
        // Get the module under the mouse cursor
        const moduleIndex = getModuleUnderMouse();
        if (moduleIndex >= 0) {
            // Set the module to the specified color
            setModuleColor(moduleIndex, colorIndex);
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
    if (isDragging && SHOW_PATTERN_ARRAY) {
        wasDragging = true; // Mark that dragging occurred
        // Calculate pan delta (inverse of zoom so panning speed stays consistent)
        const deltaX = (mouseX - lastMouseX) / patternArrayZoom;
        const deltaY = (mouseY - lastMouseY) / patternArrayZoom;
        
        patternArrayPanX += deltaX;
        patternArrayPanY += deltaY;
        
        lastMouseX = mouseX;
        lastMouseY = mouseY;
    }
}

function mouseWheel(event) {
    // Only zoom if mouse is over the tiled pattern area AND not over left column
    if (SHOW_PATTERN_ARRAY && isMouseOverPatternArray() && !isMouseOverLeftColumn()) {
        const zoomFactor = event.delta > 0 ? 0.9 : 1.1;
        const newZoom = patternArrayZoom * zoomFactor;
        
        // Clamp zoom between min and max
        const clampedZoom = Math.max(0.1, Math.min(10.0, newZoom));
        
        if (clampedZoom !== patternArrayZoom) {
            // Calculate mouse position relative to tiled pattern
            const mouseXRelative = mouseX - patternArrayStartX;
            const mouseYRelative = mouseY - patternArrayStartY;
            
            // Convert to world coordinates (before zoom)
            const worldX = (mouseXRelative - patternArrayPanX) / patternArrayZoom;
            const worldY = (mouseYRelative - patternArrayPanY) / patternArrayZoom;
            
            // Update zoom
            patternArrayZoom = clampedZoom;
            
            // Adjust pan to zoom at mouse position
            patternArrayPanX = mouseXRelative - worldX * patternArrayZoom;
            patternArrayPanY = mouseYRelative - worldY * patternArrayZoom;
            
            updateZoomDisplay();
        }
        
        return false; // Prevent default scrolling
    }
}

function isMouseOverPatternArray() {
    if (!SHOW_PATTERN_ARRAY) return false;
    
    const size = calculateCanvasSize();
    const fullTiledWidth = window.innerWidth - 300 - (SHOW_BASE_PATTERN ? 500 : 0);
    
    // Check if mouse is within the tiled pattern area on canvas
    // Mouse position relative to canvas
    const mouseXRelative = mouseX - patternArrayStartX;
    const mouseYRelative = mouseY - patternArrayStartY;
    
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
function zoomInPatternArray() {
    if (!SHOW_PATTERN_ARRAY) return;
    
    const zoomFactor = 1.2;
    const newZoom = Math.min(patternArrayZoom * zoomFactor, 10.0); // Max 10x zoom
    
    if (newZoom !== patternArrayZoom) {
        const size = calculateCanvasSize();
        const centerX = size.tiledWidth / 2;
        const centerY = size.tiledHeight / 2;
        
        // Adjust pan to zoom at center
        patternArrayPanX = centerX - (centerX - patternArrayPanX) * (newZoom / patternArrayZoom);
        patternArrayPanY = centerY - (centerY - patternArrayPanY) * (newZoom / patternArrayZoom);
        
        patternArrayZoom = newZoom;
        updateZoomDisplay();
    }
}

function zoomOutPatternArray() {
    if (!SHOW_PATTERN_ARRAY) return;
    
    const zoomFactor = 1.2;
    const newZoom = Math.max(patternArrayZoom / zoomFactor, 0.1); // Min 0.1x zoom
    
    if (newZoom !== patternArrayZoom) {
        const size = calculateCanvasSize();
        const centerX = size.tiledWidth / 2;
        const centerY = size.tiledHeight / 2;
        
        // Adjust pan to zoom at center
        patternArrayPanX = centerX - (centerX - patternArrayPanX) * (newZoom / patternArrayZoom);
        patternArrayPanY = centerY - (centerY - patternArrayPanY) * (newZoom / patternArrayZoom);
        
        patternArrayZoom = newZoom;
        updateZoomDisplay();
    }
}

function resetPatternArrayView() {
    // Reset zoom and pan to defaults
    patternArrayZoom = 1.0;
    patternArrayPanX = 0;
    patternArrayPanY = 0;
    updateZoomDisplay();
}

function updateZoomDisplay() {
    const zoomDisplay = document.getElementById('zoom-display');
    if (zoomDisplay) {
        zoomDisplay.textContent = `Zoom: ${Math.round(patternArrayZoom * 100)}%`;
    }
}

// Update the total width and height displays for the pattern (modules across and courses)
function updatePatternDimensions() {
    // Calculate total dimensions of the pattern in inches
    const totalWidth = NUM_MODULES_ACROSS * (MODULE_WIDTH + JOINT_THICKNESS);
    const totalHeight = NUM_COURSES * (MODULE_HEIGHT + JOINT_THICKNESS);
    
    // Convert to feet and fractional inches
    const widthText = inchesToFeetAndFractionalInches(totalWidth);
    const heightText = inchesToFeetAndFractionalInches(totalHeight);
    
    // Update the display elements
    const widthDisplay = document.getElementById('modules-width-display');
    const heightDisplay = document.getElementById('courses-height-display');
    
    if (widthDisplay) {
        widthDisplay.textContent = widthText;
    }
    if (heightDisplay) {
        heightDisplay.textContent = heightText;
    }
}

// Update the total width and height displays for the tiled pattern
function updatePatternArrayDimensions() {
    // Calculate total dimensions of the tiled pattern in inches
    const singlePatternWidth = NUM_MODULES_ACROSS * (MODULE_WIDTH + JOINT_THICKNESS);
    const singlePatternHeight = NUM_COURSES * (MODULE_HEIGHT + JOINT_THICKNESS);
    
    // Total dimensions = tiles * pattern size
    const totalWidth = TILES_HORIZONTAL * singlePatternWidth;
    const totalHeight = TILES_VERTICAL * singlePatternHeight;
    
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

// Initialize joint color picker with current value
function initializeJointColorPicker() {
    const jointColorInput = document.getElementById('joint-color-input');
    if (jointColorInput) {
        const hexColor = rgbToHex(JOINT_COLOR[0], JOINT_COLOR[1], JOINT_COLOR[2]);
        jointColorInput.value = hexColor;
        // Set CSS variable for lightened background
        document.documentElement.style.setProperty('--joint-color', hexColor);
    }
}

// Function to update grout color from color picker
function updateJointColor(hexValue) {
    const rgb = hexToRgb(hexValue);
    if (!rgb) return;
    
    // Update the joint color
    JOINT_COLOR = rgb;
    
    // Update CSS variable for lightened background
    document.documentElement.style.setProperty('--joint-color', hexValue);
    
    // Redraw patterns to show new joint color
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
    generateModulePattern();
    updateColorPercentages(); // Update percentages display
    drawBothPatterns();
}

// Function to update module width
function updateModuleWidth(value) {
    const newValue = parseFloat(value);
    if (isNaN(newValue) || newValue < 0.1) {
        // Invalid input, restore current value
        const input = document.getElementById('module-width-input');
        if (input) {
            input.value = MODULE_WIDTH;
        }
        return;
    }
    
    MODULE_WIDTH = newValue;
    
    // Recalculate pattern dimensions and regenerate
    patternWidth = NUM_MODULES_ACROSS * (MODULE_WIDTH + JOINT_THICKNESS) - JOINT_THICKNESS;
    patternHeight = NUM_COURSES * (MODULE_HEIGHT + JOINT_THICKNESS) - JOINT_THICKNESS;
    
    randomSeed(RANDOM_SEED);
    generateModulePattern();
    updateColorPercentages();
    
    // Recalculate canvas size for new pattern dimensions
    setupCanvas();
    drawBothPatterns();
    
    // Update tiled pattern dimensions display
    updatePatternArrayDimensions();
}

// Function to update module height
function updateModuleHeight(value) {
    const newValue = parseFloat(value);
    if (isNaN(newValue) || newValue < 0.1) {
        // Invalid input, restore current value
        const input = document.getElementById('module-height-input');
        if (input) {
            input.value = MODULE_HEIGHT;
        }
        return;
    }
    
    MODULE_HEIGHT = newValue;
    
    // Recalculate pattern dimensions and regenerate
    patternWidth = NUM_MODULES_ACROSS * (MODULE_WIDTH + JOINT_THICKNESS) - JOINT_THICKNESS;
    patternHeight = NUM_COURSES * (MODULE_HEIGHT + JOINT_THICKNESS) - JOINT_THICKNESS;
    
    randomSeed(RANDOM_SEED);
    generateModulePattern();
    updateColorPercentages();
    
    // Recalculate canvas size for new pattern dimensions
    setupCanvas();
    drawBothPatterns();
    
    // Update tiled pattern dimensions display
    updatePatternArrayDimensions();
}

// Function to update joint thickness
function updateJointThickness(value) {
    const newValue = parseFloat(value);
    if (isNaN(newValue) || newValue < 0 || newValue > 5) {
        // Invalid input, restore current value
        const input = document.getElementById('joint-thickness-input');
        if (input) {
            input.value = JOINT_THICKNESS;
        }
        return;
    }
    
    JOINT_THICKNESS = newValue;
    
    // Recalculate pattern dimensions and regenerate
    patternWidth = NUM_MODULES_ACROSS * (MODULE_WIDTH + JOINT_THICKNESS) - JOINT_THICKNESS;
    patternHeight = NUM_COURSES * (MODULE_HEIGHT + JOINT_THICKNESS) - JOINT_THICKNESS;
    
    randomSeed(RANDOM_SEED);
    generateModulePattern();
    updateColorPercentages();
    
    // Recalculate canvas size for new pattern dimensions
    setupCanvas();
    drawBothPatterns();
}

// Function to update number of modules across
function updateModulesAcross(value) {
    const newValue = parseInt(value);
    if (isNaN(newValue) || newValue < 1 || newValue > 50) {
        // Invalid input, restore current value
        const input = document.getElementById('modules-across-input');
        if (input) {
            input.value = NUM_MODULES_ACROSS;
        }
        return;
    }
    
    NUM_MODULES_ACROSS = newValue;
    
    // Recalculate pattern dimensions and regenerate
    patternWidth = NUM_MODULES_ACROSS * (MODULE_WIDTH + JOINT_THICKNESS) - JOINT_THICKNESS;
    patternHeight = NUM_COURSES * (MODULE_HEIGHT + JOINT_THICKNESS) - JOINT_THICKNESS;
    
    randomSeed(RANDOM_SEED);
    generateModulePattern();
    updateColorPercentages();
    
    // Recalculate canvas size for new pattern dimensions
    setupCanvas();
    drawBothPatterns();
    
    // Update pattern dimensions display
    updatePatternDimensions();
    // Update tiled pattern dimensions display
    updatePatternArrayDimensions();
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
    patternWidth = NUM_MODULES_ACROSS * (MODULE_WIDTH + JOINT_THICKNESS) - JOINT_THICKNESS;
    patternHeight = NUM_COURSES * (MODULE_HEIGHT + JOINT_THICKNESS) - JOINT_THICKNESS;
    
    randomSeed(RANDOM_SEED);
    generateModulePattern();
    updateColorPercentages();
    
    // Recalculate canvas size for new pattern dimensions
    setupCanvas();
    drawBothPatterns();
    
    // Update pattern dimensions display
    updatePatternDimensions();
    // Update tiled pattern dimensions display
    updatePatternArrayDimensions();
}

// Function to update module positions when offset changes, preserving colors
function updateModulePositionsForOffset() {
    // Convert offset percentage to actual offset value (0-1)
    const COURSING_OFFSET = COURSING_OFFSET_PERCENTAGE / 100;
    
    // Update positions for each module, preserving colors
    let moduleIndex = 0;
    for (let course = 0; course < NUM_COURSES; course++) {
        const isOffset = course % 2 !== 0 && COURSING_OFFSET > 0;
        const offset = isOffset ? COURSING_OFFSET * MODULE_WIDTH : 0;
        
        // Update exactly NUM_MODULES_ACROSS modules per course
        for (let module = 0; module < NUM_MODULES_ACROSS; module++) {
            if (moduleIndex >= moduleData.length) break;
            
            // Store the unwrapped position (for jagged edges in base pattern view)
            const xUnwrapped = (module * (MODULE_WIDTH + JOINT_THICKNESS)) + offset;
            
            // Calculate wrapped position (for seamless tiling)
            let xWrapped = xUnwrapped;
            if (xWrapped + MODULE_WIDTH > patternWidth + 0.01) {
                xWrapped = xWrapped - patternWidth - JOINT_THICKNESS;
            }
            
            // Update only the positions, preserve color and colorIndex
            moduleData[moduleIndex].x = xUnwrapped;
            moduleData[moduleIndex].xWrapped = xWrapped;
            // y position doesn't change, color and colorIndex are preserved
            moduleIndex++;
        }
    }
}

// Function to update offset percentage from slider
function updateOffsetPercentageFromSlider(value) {
    const newPercentage = parseFloat(value);
    if (isNaN(newPercentage) || newPercentage < 0 || newPercentage > 100) {
        return;
    }
    
    COURSING_OFFSET_PERCENTAGE = newPercentage;
    
    // Update the input field (only if it doesn't have focus to avoid interrupting user editing)
    const offsetInput = document.getElementById('offset-input');
    if (offsetInput && document.activeElement !== offsetInput) {
        offsetInput.value = newPercentage.toFixed(1);
    }
    
    // Update only the x positions, preserving existing colors
    updateModulePositionsForOffset();
    drawBothPatterns();
}

// Function to update offset percentage from input field
function updateOffsetPercentageFromInput(value) {
    const newPercentage = parseFloat(value);
    if (isNaN(newPercentage) || newPercentage < 0 || newPercentage > 100) {
        // Invalid input, restore current value
        const offsetInput = document.getElementById('offset-input');
        if (offsetInput) {
            offsetInput.value = COURSING_OFFSET_PERCENTAGE.toFixed(1);
        }
        return;
    }
    
    COURSING_OFFSET_PERCENTAGE = newPercentage;
    
    // Update the slider
    const offsetSlider = document.getElementById('offset-slider');
    if (offsetSlider) {
        offsetSlider.value = newPercentage;
    }
    
    // Update only the x positions, preserving existing colors
    updateModulePositionsForOffset();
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
    updatePatternArrayDimensions();
    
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
    updatePatternArrayDimensions();
    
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
    
    const moduleColors = [
        MODULE_COLOR_1, MODULE_COLOR_2, MODULE_COLOR_3, MODULE_COLOR_4, MODULE_COLOR_5,
        MODULE_COLOR_6, MODULE_COLOR_7, MODULE_COLOR_8, MODULE_COLOR_9
    ];
    
    tableBody.innerHTML = '';
    
    // Show all 9 colors
    for (let i = 0; i < 9; i++) {
        const row = document.createElement('tr');
        const colorNum = i + 1;
        
        // Convert RGB array to hex string for color input
        const rgb = moduleColors[i];
        const hexColor = rgbToHex(rgb[0], rgb[1], rgb[2]);
        
        row.innerHTML = `
            <td>${colorNum}</td>
            <td><input type="color" id="color-input-${i}" value="${hexColor}" onchange="updateModuleColor(${i}, this.value)"></td>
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

// Update a module color from the UI
function updateModuleColor(colorIndex, hexValue) {
    const rgb = hexToRgb(hexValue);
    if (!rgb) return;
    
    // Update the color constant
    const colorVars = [
        'MODULE_COLOR_1', 'MODULE_COLOR_2', 'MODULE_COLOR_3', 'MODULE_COLOR_4', 'MODULE_COLOR_5',
        'MODULE_COLOR_6', 'MODULE_COLOR_7', 'MODULE_COLOR_8', 'MODULE_COLOR_9'
    ];
    
    // Update the global color variable
    switch(colorIndex) {
        case 0: MODULE_COLOR_1 = rgb; break;
        case 1: MODULE_COLOR_2 = rgb; break;
        case 2: MODULE_COLOR_3 = rgb; break;
        case 3: MODULE_COLOR_4 = rgb; break;
        case 4: MODULE_COLOR_5 = rgb; break;
        case 5: MODULE_COLOR_6 = rgb; break;
        case 6: MODULE_COLOR_7 = rgb; break;
        case 7: MODULE_COLOR_8 = rgb; break;
        case 8: MODULE_COLOR_9 = rgb; break;
    }
    
    // Update all modules with this color index
    for (let module of moduleData) {
        if (module.colorIndex === colorIndex) {
            module.color = rgb;
        }
    }
    
    // Update percentages display
    updateColorPercentages();
    
    // Redraw patterns
    drawBothPatterns();
}

// Calculate percentages from moduleData and update the percentage variables
// This is used when importing to ensure percentages match the actual pattern
function calculatePercentagesFromModuleData() {
    if (!moduleData || moduleData.length === 0) return;
    
    // Count modules of each color by colorIndex
    const colorCounts = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let module of moduleData) {
        if (module.colorIndex >= 0 && module.colorIndex < 9) {
            colorCounts[module.colorIndex]++;
        }
    }
    
    // Calculate percentages
    const totalModules = moduleData.length;
    
    // Update the percentage variables (not just the UI)
    if (totalModules > 0) {
        MODULE_PERCENTAGE_1 = (colorCounts[0] / totalModules) * 100;
        MODULE_PERCENTAGE_2 = (colorCounts[1] / totalModules) * 100;
        MODULE_PERCENTAGE_3 = (colorCounts[2] / totalModules) * 100;
        MODULE_PERCENTAGE_4 = (colorCounts[3] / totalModules) * 100;
        MODULE_PERCENTAGE_5 = (colorCounts[4] / totalModules) * 100;
        MODULE_PERCENTAGE_6 = (colorCounts[5] / totalModules) * 100;
        MODULE_PERCENTAGE_7 = (colorCounts[6] / totalModules) * 100;
        MODULE_PERCENTAGE_8 = (colorCounts[7] / totalModules) * 100;
        MODULE_PERCENTAGE_9 = (colorCounts[8] / totalModules) * 100;
    }
}

// Calculate and update color percentages based on actual module data
function updateColorPercentages() {
    if (!moduleData || moduleData.length === 0) return;
    
    // Count modules of each color
    const colorCounts = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let module of moduleData) {
        if (module.colorIndex >= 0 && module.colorIndex < 9) {
            colorCounts[module.colorIndex]++;
        }
    }
    
    // Calculate percentages
    const totalModules = moduleData.length;
    
    // Update percentages for all 9 colors
    for (let colorIndex = 0; colorIndex < 9; colorIndex++) {
        const percentage = totalModules > 0 ? (colorCounts[colorIndex] / totalModules) * 100 : 0;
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
    
    // Get current actual percentages from module data
    const colorCounts = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let module of moduleData) {
        if (module.colorIndex >= 0 && module.colorIndex < 9) {
            colorCounts[module.colorIndex]++;
        }
    }
    const totalModules = moduleData.length;
    
    for (let idx = 0; idx < 9; idx++) {
        if (idx === colorIndex) {
            currentPercentages[idx] = newPercentage;
        } else {
            const actualPercentage = totalModules > 0 ? (colorCounts[idx] / totalModules) * 100 : 0;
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
            case 0: MODULE_PERCENTAGE_1 = currentPercentages[idx]; break;
            case 1: MODULE_PERCENTAGE_2 = currentPercentages[idx]; break;
            case 2: MODULE_PERCENTAGE_3 = currentPercentages[idx]; break;
            case 3: MODULE_PERCENTAGE_4 = currentPercentages[idx]; break;
            case 4: MODULE_PERCENTAGE_5 = currentPercentages[idx]; break;
            case 5: MODULE_PERCENTAGE_6 = currentPercentages[idx]; break;
            case 6: MODULE_PERCENTAGE_7 = currentPercentages[idx]; break;
            case 7: MODULE_PERCENTAGE_8 = currentPercentages[idx]; break;
            case 8: MODULE_PERCENTAGE_9 = currentPercentages[idx]; break;
        }
    }
    
    // Regenerate pattern with new percentages
    randomSeed(RANDOM_SEED);
    generateModulePattern();
    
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
                MODULE_PERCENTAGE_1, MODULE_PERCENTAGE_2, MODULE_PERCENTAGE_3, MODULE_PERCENTAGE_4,
                MODULE_PERCENTAGE_5, MODULE_PERCENTAGE_6, MODULE_PERCENTAGE_7, MODULE_PERCENTAGE_8,
                MODULE_PERCENTAGE_9
            ];
            
            // Update the percentage for the new color
            switch(i) {
                case 0: MODULE_PERCENTAGE_1 = 100 / activeColorIndices.length; break;
                case 1: MODULE_PERCENTAGE_2 = 100 / activeColorIndices.length; break;
                case 2: MODULE_PERCENTAGE_3 = 100 / activeColorIndices.length; break;
                case 3: MODULE_PERCENTAGE_4 = 100 / activeColorIndices.length; break;
                case 4: MODULE_PERCENTAGE_5 = 100 / activeColorIndices.length; break;
                case 5: MODULE_PERCENTAGE_6 = 100 / activeColorIndices.length; break;
                case 6: MODULE_PERCENTAGE_7 = 100 / activeColorIndices.length; break;
                case 7: MODULE_PERCENTAGE_8 = 100 / activeColorIndices.length; break;
                case 8: MODULE_PERCENTAGE_9 = 100 / activeColorIndices.length; break;
            }
            
            // Redistribute percentages evenly across all active colors
            const equalPercentage = 100 / activeColorIndices.length;
            for (let idx of activeColorIndices) {
                switch(idx) {
                    case 0: MODULE_PERCENTAGE_1 = equalPercentage; break;
                    case 1: MODULE_PERCENTAGE_2 = equalPercentage; break;
                    case 2: MODULE_PERCENTAGE_3 = equalPercentage; break;
                    case 3: MODULE_PERCENTAGE_4 = equalPercentage; break;
                    case 4: MODULE_PERCENTAGE_5 = equalPercentage; break;
                    case 5: MODULE_PERCENTAGE_6 = equalPercentage; break;
                    case 6: MODULE_PERCENTAGE_7 = equalPercentage; break;
                    case 7: MODULE_PERCENTAGE_8 = equalPercentage; break;
                    case 8: MODULE_PERCENTAGE_9 = equalPercentage; break;
                }
            }
            
            // Regenerate pattern with new color
            randomSeed(RANDOM_SEED);
            generateModulePattern();
            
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
    
    // Convert all modules of this color to the first remaining color
    const moduleColors = [
        MODULE_COLOR_1, MODULE_COLOR_2, MODULE_COLOR_3, MODULE_COLOR_4, MODULE_COLOR_5,
        MODULE_COLOR_6, MODULE_COLOR_7, MODULE_COLOR_8, MODULE_COLOR_9
    ];
    
    for (let module of moduleData) {
        if (module.colorIndex === colorIndex) {
            module.colorIndex = convertToColor;
            module.color = moduleColors[convertToColor];
        }
    }
    
    // Remove from active colors
    activeColorIndices = remainingColors;
    
    // Set percentage to 0 for removed color
    switch(colorIndex) {
        case 0: MODULE_PERCENTAGE_1 = 0; break;
        case 1: MODULE_PERCENTAGE_2 = 0; break;
        case 2: MODULE_PERCENTAGE_3 = 0; break;
        case 3: MODULE_PERCENTAGE_4 = 0; break;
        case 4: MODULE_PERCENTAGE_5 = 0; break;
        case 5: MODULE_PERCENTAGE_6 = 0; break;
        case 6: MODULE_PERCENTAGE_7 = 0; break;
        case 7: MODULE_PERCENTAGE_8 = 0; break;
        case 8: MODULE_PERCENTAGE_9 = 0; break;
    }
    
    // Redistribute percentages evenly across remaining active colors
    const equalPercentage = 100 / activeColorIndices.length;
    for (let idx of activeColorIndices) {
        switch(idx) {
            case 0: MODULE_PERCENTAGE_1 = equalPercentage; break;
            case 1: MODULE_PERCENTAGE_2 = equalPercentage; break;
            case 2: MODULE_PERCENTAGE_3 = equalPercentage; break;
            case 3: MODULE_PERCENTAGE_4 = equalPercentage; break;
            case 4: MODULE_PERCENTAGE_5 = equalPercentage; break;
            case 5: MODULE_PERCENTAGE_6 = equalPercentage; break;
            case 6: MODULE_PERCENTAGE_7 = equalPercentage; break;
            case 7: MODULE_PERCENTAGE_8 = equalPercentage; break;
            case 8: MODULE_PERCENTAGE_9 = equalPercentage; break;
        }
    }
    
    // Update UI
    updateColorTable();
    updateColorPercentages();
    drawBothPatterns();
}

// Get list of available color indices (colors with non-zero percentages)
function getAvailableColorIndices() {
    // Return all colors 0-8 regardless of percentage
    const available = [];
    for (let i = 0; i < 9; i++) {
        available.push(i);
    }
    return available;
}

// Cycle a module to the next available color
function cycleModuleColor(moduleIndex) {
    if (moduleIndex < 0 || moduleIndex >= moduleData.length) {
        return;
    }
    
    const module = moduleData[moduleIndex];
    const availableColors = getAvailableColorIndices();
    
    if (availableColors.length === 0) {
        return; // No available colors
    }
    
    // Find current color index in available colors list
    let currentIndexInList = availableColors.indexOf(module.colorIndex);
    
    // If current color is not in available list (shouldn't happen, but handle it), start from first
    if (currentIndexInList === -1) {
        currentIndexInList = 0;
    }
    
    // Get next color index (wrap around)
    const nextIndexInList = (currentIndexInList + 1) % availableColors.length;
    const nextColorIndex = availableColors[nextIndexInList];
    
    // Set the module to the new color
    setModuleColor(moduleIndex, nextColorIndex);
}

// Set a module to a specific color index (0-8)
function setModuleColor(moduleIndex, colorIndex) {
    if (moduleIndex < 0 || moduleIndex >= moduleData.length) {
        return;
    }
    
    if (colorIndex < 0 || colorIndex >= 9) {
        return;
    }
    
    const module = moduleData[moduleIndex];
    
    // Get the color array for the new color index
    const moduleColors = [
        MODULE_COLOR_1, MODULE_COLOR_2, MODULE_COLOR_3, MODULE_COLOR_4, MODULE_COLOR_5,
        MODULE_COLOR_6, MODULE_COLOR_7, MODULE_COLOR_8, MODULE_COLOR_9
    ];
    
    // Update the module
    module.color = moduleColors[colorIndex];
    module.colorIndex = colorIndex;
    
    // Update the color input in the UI to reflect the current color
    const hexColor = rgbToHex(module.color[0], module.color[1], module.color[2]);
    const colorInput = document.getElementById(`color-input-${colorIndex}`);
    if (colorInput) {
        colorInput.value = hexColor;
    }
}

// Get the module index under the mouse cursor (in base pattern or pattern array area), or -1 if none
function getModuleUnderMouse() {
    const size = calculateCanvasSize();
    
    // First check single pattern area
    if (SHOW_BASE_PATTERN) {
        const SINGLE_PATTERN_PADDING = 20;
        const containerWidth = 500; // Full container width
        // Check if mouse is within single pattern area
        if (mouseX >= 0 && mouseX <= containerWidth && mouseY >= 0 && mouseY <= size.height) {
            // Calculate scale factor for single pattern
            const COURSING_OFFSET = COURSING_OFFSET_PERCENTAGE / 100;
            const maxExtension = COURSING_OFFSET > 0 ? (NUM_MODULES_ACROSS * (MODULE_WIDTH + JOINT_THICKNESS) + COURSING_OFFSET * MODULE_WIDTH) - patternWidth : 0;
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
            
            // Find which module the mouse is over
            for (let i = 0; i < moduleData.length; i++) {
                const module = moduleData[i];
                const moduleX = module.x; // Use unwrapped position for base pattern
                const moduleY = module.y;
                
                // Check if mouse is within this module's bounds
                if (patternX >= moduleX && patternX <= moduleX + MODULE_WIDTH &&
                    patternY >= moduleY && patternY <= moduleY + MODULE_HEIGHT) {
                    return i;
                }
            }
        }
    }
    
    // Then check tiled pattern area - use a simpler approach
    // Since the tiled pattern is just repeated copies, we can find which tile
    // and then use the same coordinate system as the single pattern
    if (SHOW_PATTERN_ARRAY) {
        // Check if mouse is within tiled pattern area
        const singlePatternContainerWidth = SHOW_BASE_PATTERN ? 500 : 0;
        const tiledStartX = singlePatternContainerWidth;
        const fullTiledWidth = window.innerWidth - 300 - (SHOW_BASE_PATTERN ? 500 : 0);
        if (mouseX >= tiledStartX && mouseX <= tiledStartX + fullTiledWidth && 
            mouseY >= 0 && mouseY <= size.height) {
            
            // Calculate scale factor for tiled pattern (same as in drawPatternArrayWithTransform)
            const baseTiledWidth = (patternWidth + JOINT_THICKNESS) * TILE_SCALE * TILES_HORIZONTAL - JOINT_THICKNESS * TILE_SCALE;
            const baseTiledHeight = (patternHeight + JOINT_THICKNESS) * TILE_SCALE * TILES_VERTICAL - JOINT_THICKNESS * TILE_SCALE;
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
            const worldX = (mouseXRelative / patternArrayZoom) - patternArrayPanX;
            const worldY = (mouseYRelative / patternArrayZoom) - patternArrayPanY;
            
            // Find which tile the mouse is over
            const tileWidth = (patternWidth + JOINT_THICKNESS) * tiledPatternScale;
            const tileHeight = (patternHeight + JOINT_THICKNESS) * tiledPatternScale;
            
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
                    wrappedX = wrappedX % (patternWidth + JOINT_THICKNESS);
                    if (wrappedX < 0) wrappedX += patternWidth + JOINT_THICKNESS;
                } else if (wrappedX >= patternWidth + JOINT_THICKNESS) {
                    wrappedX = wrappedX % (patternWidth + JOINT_THICKNESS);
                }
                
                // Find which module the mouse is over (using wrapped positions)
                for (let i = 0; i < moduleData.length; i++) {
                    const module = moduleData[i];
                    const moduleX = module.xWrapped; // Use wrapped position for pattern array
                    const moduleY = module.y;
                    
                    // Check if mouse is within this module's bounds
                    if (wrappedX >= moduleX && wrappedX < moduleX + MODULE_WIDTH &&
                        patternY >= moduleY && patternY < moduleY + MODULE_HEIGHT) {
                        return i;
                    }
                    
                    // Also check wrapped positions (modules that wrap around tile boundaries)
                    if (moduleX < 0) {
                        // Module wraps from end to beginning
                        const wrappedModuleX = moduleX + patternWidth + JOINT_THICKNESS;
                        if (wrappedX >= wrappedModuleX && wrappedX < wrappedModuleX + MODULE_WIDTH &&
                            patternY >= moduleY && patternY < moduleY + MODULE_HEIGHT) {
                            return i;
                        }
                    }
                    if (moduleX + MODULE_WIDTH > patternWidth + 0.01) {
                        // Module wraps from beginning to end
                        const wrappedModuleX = moduleX - patternWidth - JOINT_THICKNESS;
                        if (wrappedX >= wrappedModuleX && wrappedX < wrappedModuleX + MODULE_WIDTH &&
                            patternY >= moduleY && patternY < moduleY + MODULE_HEIGHT) {
                            return i;
                        }
                    }
                }
            }
        }
    }
    
    return -1; // No module under mouse
}

// Export functions
function exportBasePattern(format) {
    if (format === 'jpg') {
        // Create a temporary canvas for the single pattern
        const size = calculateCanvasSize();
        const SINGLE_PATTERN_PADDING = 20;
        // Export with padding included
        const exportWidth = size.singleWidth + (SINGLE_PATTERN_PADDING * 2);
        const exportHeight = size.singleHeight + (SINGLE_PATTERN_PADDING * 2);
        const tempCanvas = createGraphics(exportWidth, exportHeight);
        
        // Draw single pattern to temp canvas
        tempCanvas.background(JOINT_COLOR[0], JOINT_COLOR[1], JOINT_COLOR[2]);
        
        let singlePatternScale = SCALE;
        if (SHOW_BASE_PATTERN) {
            const COURSING_OFFSET = COURSING_OFFSET_PERCENTAGE / 100;
            const maxExtension = COURSING_OFFSET > 0 ? (NUM_MODULES_ACROSS * (MODULE_WIDTH + JOINT_THICKNESS) + COURSING_OFFSET * MODULE_WIDTH) - patternWidth : 0;
            const baseWidth = (patternWidth + maxExtension) * SCALE;
            singlePatternScale = SCALE * (size.singleWidth / baseWidth);
        }
        
        const currentX = SINGLE_PATTERN_PADDING;
        const currentY = SINGLE_PATTERN_PADDING;
        
        for (let module of moduleData) {
            tempCanvas.fill(module.color[0], module.color[1], module.color[2]);
            tempCanvas.noStroke();
            
            const moduleX = module.x; // Unwrapped for jagged edges
            const x = currentX + moduleX * singlePatternScale;
            const y = currentY + module.y * singlePatternScale;
            const w = MODULE_WIDTH * singlePatternScale;
            const h = MODULE_HEIGHT * singlePatternScale;
            
            tempCanvas.rect(x, y, w, h);
        }
        
        // Save as JPG
        tempCanvas.save('single-pattern.jpg');
    } else if (format === 'svg') {
        exportBasePatternSVG();
    }
}

function exportPatternArray(format) {
    if (format === 'jpg') {
        // Export the full tiled pattern (all tiles) at a fixed resolution
        // Calculate full pattern dimensions
        const fullTiledWidth = (patternWidth + JOINT_THICKNESS) * TILE_SCALE * TILES_HORIZONTAL - JOINT_THICKNESS * TILE_SCALE;
        const fullTiledHeight = (patternHeight + JOINT_THICKNESS) * TILE_SCALE * TILES_VERTICAL - JOINT_THICKNESS * TILE_SCALE;
        
        // Create a temporary canvas for the full tiled pattern
        const tempCanvas = createGraphics(fullTiledWidth, fullTiledHeight);
        
        // Draw grout background
        tempCanvas.background(JOINT_COLOR[0], JOINT_COLOR[1], JOINT_COLOR[2]);
        
        // Draw all tiles at base TILE_SCALE
        for (let tileY = 0; tileY < TILES_VERTICAL; tileY++) {
            for (let tileX = 0; tileX < TILES_HORIZONTAL; tileX++) {
                const tileOffsetX = tileX * (patternWidth + JOINT_THICKNESS) * TILE_SCALE;
                const tileOffsetY = tileY * (patternHeight + JOINT_THICKNESS) * TILE_SCALE;
                
                // Draw all bricks for this tile (with wrapping)
                for (let module of moduleData) {
                    const moduleX = module.xWrapped;
                    let x = tileOffsetX + moduleX * TILE_SCALE;
                    const y = tileOffsetY + module.y * TILE_SCALE;
                    const w = MODULE_WIDTH * TILE_SCALE;
                    const h = MODULE_HEIGHT * TILE_SCALE;
                    
                    tempCanvas.fill(module.color[0], module.color[1], module.color[2]);
                    tempCanvas.noStroke();
                    tempCanvas.rect(x, y, w, h);
                    
                    // Handle wrapping
                    if (moduleX < 0) {
                        x = tileOffsetX + (moduleX + patternWidth + JOINT_THICKNESS) * TILE_SCALE;
                        tempCanvas.rect(x, y, w, h);
                    }
                    if (moduleX + MODULE_WIDTH > patternWidth + 0.01) {
                        x = tileOffsetX + (moduleX - patternWidth - JOINT_THICKNESS) * TILE_SCALE;
                        tempCanvas.rect(x, y, w, h);
                    }
                }
            }
        }
        
        // Save as JPG
        tempCanvas.save('tiled-pattern.jpg');
    } else if (format === 'svg') {
        exportPatternArraySVG();
    }
}

function exportBasePatternSVG() {
    const size = calculateCanvasSize();
    const SINGLE_PATTERN_PADDING = 20;
    let singlePatternScale = SCALE;
    if (SHOW_BASE_PATTERN) {
        const COURSING_OFFSET = COURSING_OFFSET_PERCENTAGE / 100;
        const maxExtension = COURSING_OFFSET > 0 ? (NUM_MODULES_ACROSS * (MODULE_WIDTH + JOINT_THICKNESS) + COURSING_OFFSET * MODULE_WIDTH) - patternWidth : 0;
        const baseWidth = (patternWidth + maxExtension) * SCALE;
        singlePatternScale = SCALE * (size.singleWidth / baseWidth);
    }
    
    const exportWidth = size.singleWidth + (SINGLE_PATTERN_PADDING * 2);
    const exportHeight = size.singleHeight + (SINGLE_PATTERN_PADDING * 2);
    const currentX = SINGLE_PATTERN_PADDING;
    const currentY = SINGLE_PATTERN_PADDING;
    
    let svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${exportWidth}" height="${exportHeight}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${exportWidth}" height="${exportHeight}" fill="rgb(${JOINT_COLOR[0]}, ${JOINT_COLOR[1]}, ${JOINT_COLOR[2]})"/>
`;
    
    for (let module of moduleData) {
        const moduleX = module.x; // Unwrapped for jagged edges
        const x = currentX + moduleX * singlePatternScale;
        const y = currentY + module.y * singlePatternScale;
        const w = MODULE_WIDTH * singlePatternScale;
        const h = MODULE_HEIGHT * singlePatternScale;
        
        svg += `  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="rgb(${module.color[0]}, ${module.color[1]}, ${module.color[2]})"/>\n`;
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

function exportPatternArraySVG() {
    // Export the full tiled pattern (all tiles) at base TILE_SCALE
    // Calculate full pattern dimensions
    const fullTiledWidth = (patternWidth + JOINT_THICKNESS) * TILE_SCALE * TILES_HORIZONTAL - JOINT_THICKNESS * TILE_SCALE;
    const fullTiledHeight = (patternHeight + JOINT_THICKNESS) * TILE_SCALE * TILES_VERTICAL - JOINT_THICKNESS * TILE_SCALE;
    
    let svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${fullTiledWidth}" height="${fullTiledHeight}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${fullTiledWidth}" height="${fullTiledHeight}" fill="rgb(${JOINT_COLOR[0]}, ${JOINT_COLOR[1]}, ${JOINT_COLOR[2]})"/>
`;
    
    // Draw all tiles at base TILE_SCALE
    for (let tileY = 0; tileY < TILES_VERTICAL; tileY++) {
        for (let tileX = 0; tileX < TILES_HORIZONTAL; tileX++) {
            const tileOffsetX = tileX * (patternWidth + JOINT_THICKNESS) * TILE_SCALE;
            const tileOffsetY = tileY * (patternHeight + JOINT_THICKNESS) * TILE_SCALE;
            
            // Draw all bricks for this tile (with wrapping)
            for (let module of moduleData) {
                const moduleX = module.xWrapped;
                let x = tileOffsetX + moduleX * TILE_SCALE;
                const y = tileOffsetY + module.y * TILE_SCALE;
                const w = MODULE_WIDTH * TILE_SCALE;
                const h = MODULE_HEIGHT * TILE_SCALE;
                
                svg += `  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="rgb(${module.color[0]}, ${module.color[1]}, ${module.color[2]})"/>\n`;
                
                // Handle wrapping
                if (moduleX < 0) {
                    x = tileOffsetX + (moduleX + patternWidth + JOINT_THICKNESS) * TILE_SCALE;
                    svg += `  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="rgb(${module.color[0]}, ${module.color[1]}, ${module.color[2]})"/>\n`;
                }
                if (moduleX + MODULE_WIDTH > patternWidth + 0.01) {
                    x = tileOffsetX + (moduleX - patternWidth - JOINT_THICKNESS) * TILE_SCALE;
                    svg += `  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="rgb(${module.color[0]}, ${module.color[1]}, ${module.color[2]})"/>\n`;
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
        // Module dimensions
        moduleWidth: MODULE_WIDTH,
        moduleHeight: MODULE_HEIGHT,
        jointThickness: JOINT_THICKNESS,
        jointColor: JOINT_COLOR,
        // Backward compatibility
        brickWidth: MODULE_WIDTH,
        brickHeight: MODULE_HEIGHT,
        groutThickness: JOINT_THICKNESS,
        groutColor: JOINT_COLOR,
        
        // Pattern settings
        numCourses: NUM_COURSES,
        numModulesAcross: NUM_MODULES_ACROSS,
        // Backward compatibility
        numBricksAcross: NUM_MODULES_ACROSS,
        coursingOffsetPercentage: COURSING_OFFSET_PERCENTAGE,
        
        // Random seed
        randomSeed: RANDOM_SEED,
        
        // Brick colors (all 9)
        brickColors: [
            MODULE_COLOR_1, MODULE_COLOR_2, MODULE_COLOR_3, MODULE_COLOR_4, MODULE_COLOR_5,
            MODULE_COLOR_6, MODULE_COLOR_7, MODULE_COLOR_8, MODULE_COLOR_9
        ],
        
        // Brick percentages (all 9)
        brickPercentages: [
            MODULE_PERCENTAGE_1, MODULE_PERCENTAGE_2, MODULE_PERCENTAGE_3, MODULE_PERCENTAGE_4,
            MODULE_PERCENTAGE_5, MODULE_PERCENTAGE_6, MODULE_PERCENTAGE_7, MODULE_PERCENTAGE_8,
            MODULE_PERCENTAGE_9
        ],
        
        // Active color indices
        activeColorIndices: activeColorIndices,
        
        // Module pattern data (positions and colors)
        moduleData: moduleData
    };
    
    // Log export info for debugging
    console.log('Exporting settings:', {
        brickCount: moduleData.length,
        sampleBrick: moduleData.length > 0 ? moduleData[0] : null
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
                if (!settings.version || !settings.moduleData) {
                    alert('Invalid settings file. Please select a valid pattern settings file.');
                    return;
                }
                
                // Restore module dimensions (with backward compatibility)
                if (settings.moduleWidth !== undefined) MODULE_WIDTH = settings.moduleWidth;
                else if (settings.brickWidth !== undefined) MODULE_WIDTH = settings.brickWidth;
                if (settings.moduleHeight !== undefined) MODULE_HEIGHT = settings.moduleHeight;
                else if (settings.brickHeight !== undefined) MODULE_HEIGHT = settings.brickHeight;
                if (settings.jointThickness !== undefined) JOINT_THICKNESS = settings.jointThickness;
                else if (settings.groutThickness !== undefined) JOINT_THICKNESS = settings.groutThickness;
                if (settings.jointColor !== undefined) JOINT_COLOR = settings.jointColor;
                else if (settings.groutColor !== undefined) JOINT_COLOR = settings.groutColor;
                
                // Restore pattern settings (with backward compatibility)
                if (settings.numCourses !== undefined) NUM_COURSES = settings.numCourses;
                if (settings.numModulesAcross !== undefined) NUM_MODULES_ACROSS = settings.numModulesAcross;
                else if (settings.numBricksAcross !== undefined) NUM_MODULES_ACROSS = settings.numBricksAcross;
                if (settings.coursingOffsetPercentage !== undefined) COURSING_OFFSET_PERCENTAGE = settings.coursingOffsetPercentage;
                
                // Note: We'll restore random seed AFTER restoring moduleData
                // This prevents any random operations from affecting the restored pattern
                
                // Restore module colors (with backward compatibility)
                const colorsToUse = settings.moduleColors || settings.brickColors;
                if (colorsToUse && colorsToUse.length === 9) {
                    MODULE_COLOR_1 = colorsToUse[0];
                    MODULE_COLOR_2 = colorsToUse[1];
                    MODULE_COLOR_3 = colorsToUse[2];
                    MODULE_COLOR_4 = colorsToUse[3];
                    MODULE_COLOR_5 = colorsToUse[4];
                    MODULE_COLOR_6 = colorsToUse[5];
                    MODULE_COLOR_7 = colorsToUse[6];
                    MODULE_COLOR_8 = colorsToUse[7];
                    MODULE_COLOR_9 = colorsToUse[8];
                }
                
                // Restore active color indices
                if (settings.activeColorIndices !== undefined) {
                    activeColorIndices = settings.activeColorIndices;
                }
                
                // IMPORTANT: Restore module pattern data FIRST (before percentages)
                // This preserves exact module positions and colors
                if (settings.moduleData && Array.isArray(settings.moduleData) && settings.moduleData.length > 0) {
                    // Deep copy the moduleData to preserve exact colors and positions
                    moduleData = settings.moduleData.map(module => {
                        // Ensure we have all required fields and preserve exact values
                        return {
                            x: typeof module.x === 'number' ? module.x : 0,
                            xWrapped: typeof module.xWrapped === 'number' ? module.xWrapped : 0,
                            y: typeof module.y === 'number' ? module.y : 0,
                            color: Array.isArray(module.color) && module.color.length === 3 
                                ? [module.color[0], module.color[1], module.color[2]] // Preserve exact RGB color
                                : [128, 128, 128], // Fallback to gray if invalid
                            colorIndex: typeof module.colorIndex === 'number' ? module.colorIndex : 0
                        };
                    });
                    
                    console.log('Imported moduleData:', moduleData.length, 'modules');
                    
                    // NOW calculate percentages FROM the restored moduleData
                    // This ensures percentages match the actual pattern, not outdated saved values
                    calculatePercentagesFromModuleData();
                    
                    // Restore random seed (for reference, but won't affect the restored pattern)
                    if (settings.randomSeed !== undefined) RANDOM_SEED = settings.randomSeed;
                    
                    // Note: We preserve the exact colors and positions from the saved moduleData
                    // This ensures that manually placed modules keep their exact colors and positions
                    // We do NOT regenerate the pattern - we use the exact moduleData that was saved
                } else {
                    // If moduleData is missing or invalid, restore percentages and regenerate pattern
                    console.log('Regenerating pattern - moduleData missing or invalid');
                    
                    // Restore random seed before regenerating
                    if (settings.randomSeed !== undefined) RANDOM_SEED = settings.randomSeed;
                    
                    // Restore module percentages only if moduleData is missing (with backward compatibility)
                    const percentagesToUse = settings.modulePercentages || settings.brickPercentages;
                    if (percentagesToUse && percentagesToUse.length === 9) {
                        MODULE_PERCENTAGE_1 = percentagesToUse[0];
                        MODULE_PERCENTAGE_2 = percentagesToUse[1];
                        MODULE_PERCENTAGE_3 = percentagesToUse[2];
                        MODULE_PERCENTAGE_4 = percentagesToUse[3];
                        MODULE_PERCENTAGE_5 = percentagesToUse[4];
                        MODULE_PERCENTAGE_6 = percentagesToUse[5];
                        MODULE_PERCENTAGE_7 = percentagesToUse[6];
                        MODULE_PERCENTAGE_8 = percentagesToUse[7];
                        MODULE_PERCENTAGE_9 = percentagesToUse[8];
                    }
                    
                    randomSeed(RANDOM_SEED);
                    generateModulePattern();
                }
                
                // Recalculate pattern dimensions
                patternWidth = NUM_MODULES_ACROSS * (MODULE_WIDTH + JOINT_THICKNESS) - JOINT_THICKNESS;
                patternHeight = NUM_COURSES * (MODULE_HEIGHT + JOINT_THICKNESS) - JOINT_THICKNESS;
                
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
    
    // Update joint color picker
    const jointColorInput = document.getElementById('joint-color-input');
    if (jointColorInput) {
        jointColorInput.value = rgbToHex(JOINT_COLOR[0], JOINT_COLOR[1], JOINT_COLOR[2]);
    }
    
    // Update module dimensions
    const moduleWidthInput = document.getElementById('module-width-input');
    const moduleHeightInput = document.getElementById('module-height-input');
    const jointThicknessInput = document.getElementById('joint-thickness-input');
    if (moduleWidthInput) moduleWidthInput.value = MODULE_WIDTH;
    if (moduleHeightInput) moduleHeightInput.value = MODULE_HEIGHT;
    if (jointThicknessInput) jointThicknessInput.value = JOINT_THICKNESS;
    
    // Update pattern size
    const modulesAcrossInput = document.getElementById('modules-across-input');
    const coursesInput = document.getElementById('courses-input');
    if (modulesAcrossInput) modulesAcrossInput.value = NUM_MODULES_ACROSS;
    if (coursesInput) coursesInput.value = NUM_COURSES;
    
    // Update offset slider and input
    const offsetSlider = document.getElementById('offset-slider');
    const offsetInput = document.getElementById('offset-input');
    if (offsetSlider) offsetSlider.value = COURSING_OFFSET_PERCENTAGE;
    if (offsetInput && document.activeElement !== offsetInput) {
        offsetInput.value = COURSING_OFFSET_PERCENTAGE.toFixed(1);
    }
    
    // Update color table
    updateColorTable();
    
    // Update color percentages display
    updateColorPercentages();
    
    // Update zoom display
    updateZoomDisplay();
}

