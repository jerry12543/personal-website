(() => {
  const canvas = document.getElementById("clockGlyphCanvas");
  const timeElement = document.getElementById("time");
  const clockStage = document.getElementById("clockScrollStage");
  const clockSection = document.getElementById("clockSection");
  const copySection = document.querySelector(".waste-time-section");
  const context = canvas.getContext("2d", { alpha: true });
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const glyphSource = "lorem ipsum dolor sit amet, consectetur adipiscing elit. ";
  const glyphFont = '12px "Courier New", monospace';
  const lineHeight = 17;
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let cellWidth = 8;
  let columns = 0;
  let rows = 0;
  let grid = [];
  let timeCells = [];
  const segmentGrids = {
    A: [".###.", "#....", ".....", ".....", ".....", ".....", ".....", ".....", "....."],
    B: [".....", "....#", "....#", "...#.", "...#.", ".....", ".....", ".....", "....."],
    C: [".....", "#....", "#....", ".#...", "..#..", ".....", ".....", ".....", "....."],
    D: [".....", "...#.", "...#.", "..#..", "..#..", ".....", ".....", ".....", "....."],
    E: [".....", ".....", ".....", ".....", ".....", "..#..", ".#...", ".#...", "....."],
    F: [".....", ".....", ".....", ".....", ".....", "..#..", ".#...", "#....", "....."],
    G: [".....", ".....", ".....", ".....", ".....", "...##", "....#", "....#", "....."],
    H: [".....", ".....", ".....", ".....", ".....", ".....", ".....", "#...#", "####."],
  };
  let lastVisibleTime = "";
  let animationFrame = 0;
  let scrollProgress = 0;
  let lastAccessibleTime = "";
  let clockTimer = 0;

  function clamp(value, min = 0, max = 1) {
    return Math.min(max, Math.max(min, value));
  }

  function smoothstep(edge0, edge1, value) {
    const t = clamp((value - edge0) / (edge1 - edge0));
    return t * t * (3 - 2 * t);
  }

  function getTimeParts() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    const seconds = String(now.getSeconds()).padStart(2, "0");
    const tenth = Math.floor(now.getMilliseconds() / 100);
    return {
      accessible: `${hours}:${minutes}:${seconds}`,
      hours,
      minuteDigits: minutes,
      secondDigits: seconds,
      tenth,
    };
  }

  function getVisibleTime(parts) {
    if (scrollProgress < 0.18) return `${parts.hours} ${parts.minuteDigits}`;
    if (scrollProgress < 0.36) {
      return `${parts.hours} ${parts.minuteDigits} ${parts.secondDigits}`;
    }
    return `${parts.hours} ${parts.minuteDigits} ${parts.secondDigits}.${parts.tenth}`;
  }

  function getRandom(seed) {
    const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return value - Math.floor(value);
  }

  function buildGrid() {
    context.font = glyphFont;
    context.textBaseline = "middle";
    cellWidth = context.measureText("M").width;
    columns = Math.ceil(width / cellWidth) + 1;
    rows = Math.ceil(height / lineHeight) + 1;
    grid = [];

    for (let row = 0; row < rows; row += 1) {
      const offset = (row * 13) % glyphSource.length;
      const characters = Array.from({ length: columns }, (_, column) =>
        glyphSource[(column + offset) % glyphSource.length],
      );
      grid.push(characters);
    }
  }

  function buildTimeCells(visibleTime) {
    if (visibleTime === lastVisibleTime) return;
    lastVisibleTime = visibleTime;

    const headingStyle = getComputedStyle(timeElement);
    const fontSize = parseFloat(headingStyle.fontSize);
    const digitHeight = fontSize * 0.86;
    const naturalDigitWidth = digitHeight * 0.48;
    const naturalDigitGap = digitHeight * 0.12;
    const characters = Array.from(visibleTime.replaceAll(" ", ""));
    const requestedWidth =
      characters.length * (naturalDigitWidth + naturalDigitGap) - naturalDigitGap;
    const scale = Math.min(1, (width - 32) / requestedWidth);
    timeCells = [];
    const gridPairWidth = cellWidth * 2;
    const gridColumns = Math.ceil(columns / 2);
    const gridTopRow = Math.max(0, Math.floor((rows - 9) / 2));
    const availablePairColumns = Math.max(1, Math.floor((width - 32) / gridPairWidth));
    const gapPairColumns =
      availablePairColumns >= characters.length * 3 - 2
        ? 2
        : availablePairColumns >= characters.length * 2 - 1
          ? 1
          : 0;
    const digitPairColumns = Math.max(
      1,
      Math.min(
        Math.round((naturalDigitWidth * scale) / gridPairWidth),
        Math.floor(
          (availablePairColumns - (characters.length - 1) * gapPairColumns) /
          characters.length,
        ),
      ),
    );
    const totalPairColumns =
      characters.length * digitPairColumns + (characters.length - 1) * gapPairColumns;
    const firstPairColumn = Math.floor((gridColumns - totalPairColumns) / 2);
    const litCells = new Map();
    // Segment masks follow the supplied A-H table exactly.
    const segmentsByDigit = {
      A: ["A"],
      B: ["B"],
      C: ["C"],
      D: ["D"],
      E: ["E"],
      F: ["F"],
      G: ["G"],
      H: ["H"],
      0: ["F", "G", "H"],
      1: ["D", "E"],
      2: ["A", "B", "F", "H"],
      3: ["A", "B", "G", "H"],
      4: ["C", "D", "E"],
      5: ["A", "C", "G", "H"],
      6: ["B", "F", "G", "H"],
      7: ["A", "B", "F"],
      8: ["A", "B", "C", "F", "G", "H"],
      9: ["A", "B", "C", "F"],
    };

    function markCell(row, column, isDecimal = false) {
      column = clamp(column, 0, gridColumns - 1);
      row = clamp(row, 0, rows - 1);
      litCells.set(row * gridColumns + column, [row, column, isDecimal]);
    }

    characters.forEach((character, characterIndex) => {
      const pairColumn =
        firstPairColumn + characterIndex * (digitPairColumns + gapPairColumns);
      if (character === ".") {
        markCell(gridTopRow + 8, pairColumn + digitPairColumns - 1, true);
        return;
      }

      for (const segment of segmentsByDigit[character]) {
        const segmentGrid = segmentGrids[segment];
        for (let row = 0; row < segmentGrid.length; row += 1) {
          for (let column = 0; column < segmentGrid[row].length; column += 1) {
            if (segmentGrid[row][column] !== "#") continue;
            const pairOffset = Math.min(
              digitPairColumns - 1,
              Math.floor(((column + 0.5) / 5) * digitPairColumns),
            );
            markCell(gridTopRow + row, pairColumn + pairOffset);
          }
        }
      }
    });

    timeCells = Array.from(litCells.values());
  }

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.ceil(width * pixelRatio);
    canvas.height = Math.ceil(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.textBaseline = "middle";
    buildGrid();
    lastVisibleTime = "";
    render();
  }

  function render() {
    animationFrame = 0;
    const parts = getTimeParts();
    if (parts.accessible !== lastAccessibleTime) {
      timeElement.textContent = parts.accessible;
      lastAccessibleTime = parts.accessible;
    }
    const visibleTime = getVisibleTime(parts);
    const dissolveTimeline = clamp((scrollProgress - 0.3) / 0.72);
    const dissolveProgress =
      dissolveTimeline * dissolveTimeline * (3 - 2 * dissolveTimeline);
    buildTimeCells(visibleTime);

    context.clearRect(0, 0, width, height);
    context.font = glyphFont;
    context.textBaseline = "middle";
    context.fillStyle = "rgba(255, 230, 232, 0.2)";

    for (let row = 0; row < rows; row += 1) {
      context.fillText(grid[row].join(""), 0, row * lineHeight + lineHeight / 2);
    }

    const intensityLevels = [0.3, 0.58, 0.9];
    for (let row = 0; row < rows; row += 1) {
      const layers = Array.from({ length: intensityLevels.length }, () => ({
        rose: Array(columns).fill(" "),
        gold: Array(columns).fill(" "),
      }));

      for (let column = 0; column < columns; column += 1) {
        const grain = getRandom(row * columns + column + 73);
        if (grain < 0.61) continue;

        const seed = row * columns + column + 73;
        const trigger = 0.04 + getRandom(seed + 983) * 0.82;
        const brighten = smoothstep(trigger - 0.045, trigger + 0.045, dissolveProgress);
        const fade = smoothstep(trigger + 0.12, trigger + 0.28, dissolveProgress);
        const alpha = brighten * (1 - fade);
        if (alpha < 0.03) continue;

        const level = Math.min(
          intensityLevels.length - 1,
          Math.floor(alpha * intensityLevels.length),
        );
        const color = getRandom(seed + 197) > 0.86 ? "gold" : "rose";
        layers[level][color][column] = grid[row][column];
      }

      for (let level = 0; level < layers.length; level += 1) {
        for (const [color, characters] of Object.entries(layers[level])) {
          if (characters.every((character) => character === " ")) continue;
          context.fillStyle = color === "gold" ? "#e8b98d" : "#ffe6e8";
          context.globalAlpha = intensityLevels[level];
          context.fillText(characters.join(""), 0, row * lineHeight + lineHeight / 2);
        }
      }
    }

    const timeLayers = [new Map(), new Map(), new Map()];
    const gridColumns = Math.ceil(columns / 2);
    for (const [row, pairColumn, isDecimal] of timeCells) {
      const seed = row * gridColumns + pairColumn + 1531;
      const threshold = (isDecimal ? 0.3 : 0.24) + getRandom(seed + 431) * 0.72;
      const fade = smoothstep(threshold, threshold + 0.24, dissolveProgress);
      if (fade >= 0.96) continue;

      const level = fade < 0.28 ? 2 : fade < 0.68 ? 1 : 0;
      let characters = timeLayers[level].get(row);
      if (!characters) {
        characters = Array(columns).fill(" ");
        timeLayers[level].set(row, characters);
      }

      const firstColumn = pairColumn * 2;
      if (isDecimal) {
        characters[firstColumn + 1] = ".";
      } else {
        characters[firstColumn] = grid[row][firstColumn];
        if (firstColumn + 1 < columns) {
          characters[firstColumn + 1] = grid[row][firstColumn + 1];
        }
      }
    }

    context.save();
    context.shadowColor = "#ffe6e8";
    context.shadowBlur = cellWidth * 1.2;
    context.fillStyle = "#ffe6e8";
    for (const [row, characters] of timeLayers[2]) {
      context.fillText(characters.join(""), 0, row * lineHeight + lineHeight / 2);
    }
    context.shadowBlur = 0;
    context.fillStyle = "#e8b98d";
    for (const [row, characters] of timeLayers[1]) {
      context.fillText(characters.join(""), 0, row * lineHeight + lineHeight / 2);
    }
    context.fillStyle = "#ffe6e8";
    for (const [row, characters] of timeLayers[0]) {
      context.fillText(characters.join(""), 0, row * lineHeight + lineHeight / 2);
    }
    context.restore();

    context.globalAlpha = 1;
  }

  function queueRender() {
    if (!animationFrame) animationFrame = window.requestAnimationFrame(render);
  }

  function updateScroll() {
    const stageTop = clockStage.getBoundingClientRect().top + window.scrollY;
    const scrollDistance = Math.max(clockStage.offsetHeight - window.innerHeight, 1);
    const stageProgress = clamp((window.scrollY - stageTop) / scrollDistance);
    scrollProgress = reducedMotion.matches
      ? 0
      : clamp((window.scrollY - stageTop) / Math.max(window.innerHeight, 1));
    const pageFade = reducedMotion.matches ? 0 : smoothstep(0.4, 1, scrollProgress);
    clockSection.style.setProperty("--clock-opacity", 1 - pageFade);
    copySection.style.setProperty(
      "--transition-reveal",
      reducedMotion.matches ? 1 : pageFade,
    );
    copySection.classList.toggle(
      "is-transition-fixed",
      !reducedMotion.matches && stageProgress < 1,
    );
    copySection.style.pointerEvents = reducedMotion.matches || pageFade > 0 ? "auto" : "none";
    scheduleClockTick();
    queueRender();
  }

  function scheduleClockTick() {
    window.clearTimeout(clockTimer);
    const interval = scrollProgress >= 0.36 ? 100 : 1000;
    clockTimer = window.setTimeout(() => {
      queueRender();
      scheduleClockTick();
    }, interval);
  }

  window.addEventListener("scroll", updateScroll, { passive: true });
  window.addEventListener("resize", resize);
  window.addEventListener("resize", updateScroll);
  reducedMotion.addEventListener("change", updateScroll);
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  if (window.scrollY > 0) window.scrollTo(0, 0);
  updateScroll();
  resize();
})();
