const elements = {
  runLength: document.getElementById("runLength"),
  padAzimuth: document.getElementById("padAzimuth"),
  sideSlope: document.getElementById("sideSlope"),
  ditchGrade: document.getElementById("ditchGrade"),
  padGrade: document.getElementById("padGrade"),
  initialDepth: document.getElementById("initialDepth"),
  initialOffset: document.getElementById("initialOffset"),
  assumeOffset: document.getElementById("assumeOffset"),
  snapOffset: document.getElementById("snapOffset"),
  loadExample: document.getElementById("loadExample"),
  resetForm: document.getElementById("resetForm"),
  depthRate: document.getElementById("depthRate"),
  driftRate: document.getElementById("driftRate"),
  deflectionDeg: document.getElementById("deflectionDeg"),
  deflectionDms: document.getElementById("deflectionDms"),
  ditchAzimuthDeg: document.getElementById("ditchAzimuthDeg"),
  ditchAzimuthDms: document.getElementById("ditchAzimuthDms"),
  startDepth: document.getElementById("startDepth"),
  endDepth: document.getElementById("endDepth"),
  startOffset: document.getElementById("startOffset"),
  endOffset: document.getElementById("endOffset"),
  deltaOffset: document.getElementById("deltaOffset"),
  ditchLength: document.getElementById("ditchLength"),
  extraLength: document.getElementById("extraLength"),
  warnings: document.getElementById("warnings"),
};

const form = document.getElementById("calculator");

const exampleValues = {
  runLength: 100,
  padAzimuth: 0,
  sideSlope: 3,
  ditchGrade: -0.5,
  padGrade: 0,
  initialDepth: 0.45,
  initialOffset: 1.35,
};

const formatNumber = (value, decimals = 4) => {
  if (!Number.isFinite(value)) {
    return "—";
  }
  return value.toFixed(decimals);
};

const toDegrees = (radians) => (radians * 180) / Math.PI;

const normalizeAzimuth = (angle) => {
  let normalized = angle % 360;
  if (normalized < 0) {
    normalized += 360;
  }
  return normalized;
};

const toDms = (angle) => {
  if (!Number.isFinite(angle)) {
    return "—";
  }
  let normalized = normalizeAzimuth(angle);
  let degrees = Math.floor(normalized);
  let minutesFloat = (normalized - degrees) * 60;
  let minutes = Math.floor(minutesFloat);
  let seconds = (minutesFloat - minutes) * 60;

  seconds = Math.round(seconds * 10) / 10;
  if (seconds >= 60) {
    seconds -= 60;
    minutes += 1;
  }
  if (minutes >= 60) {
    minutes -= 60;
    degrees += 1;
  }
  if (degrees >= 360) {
    degrees -= 360;
  }

  const degreeText = String(degrees).padStart(1, "0");
  const minuteText = String(minutes).padStart(2, "0");
  const secondText = seconds.toFixed(1).padStart(4, "0");

  return `${degreeText}°${minuteText}'${secondText}"`;
};

const getSide = () => {
  const selection = document.querySelector("input[name='side']:checked");
  return selection ? selection.value : "right";
};

const updateOffsetFromDepth = () => {
  const m = parseFloat(elements.sideSlope.value);
  const d0 = parseFloat(elements.initialDepth.value);
  if (!Number.isFinite(m) || !Number.isFinite(d0)) {
    return;
  }
  elements.initialOffset.value = (m * d0).toFixed(3);
};

const updateOutputs = () => {
  const L = parseFloat(elements.runLength.value);
  const A = parseFloat(elements.padAzimuth.value);
  const m = parseFloat(elements.sideSlope.value);
  const giPercent = parseFloat(elements.ditchGrade.value);
  const gpPercent = parseFloat(elements.padGrade.value);
  const d0 = parseFloat(elements.initialDepth.value);
  const y0 = parseFloat(elements.initialOffset.value);

  const gi = giPercent / 100;
  const gp = gpPercent / 100;

  if (
    ![L, A, m, giPercent, gpPercent, d0, y0].every((value) =>
      Number.isFinite(value)
    )
  ) {
    return;
  }

  const depthRate = gp - gi;
  const driftRate = m * depthRate;
  const deflectionRadians = Math.atan(driftRate);
  const deflection = Math.abs(toDegrees(deflectionRadians));

  const d1 = d0 + depthRate * L;
  const y1 = y0 + driftRate * L;
  const deltaY = driftRate * L;
  const ditchLength = Math.sqrt(L ** 2 + deltaY ** 2);
  const extraLength = ditchLength - L;

  const side = getSide();
  const ditchAzimuth = normalizeAzimuth(side === "right" ? A + deflection : A - deflection);

  elements.depthRate.textContent = `${formatNumber(depthRate)} m/m (${formatNumber(
    depthRate * 100,
    3
  )} m/100m)`;
  elements.driftRate.textContent = `${formatNumber(driftRate)} m/m (${formatNumber(
    driftRate * 100,
    3
  )} m/100m)`;
  elements.deflectionDeg.textContent = `${formatNumber(deflection, 6)}°`;
  elements.deflectionDms.textContent = toDms(deflection);
  elements.ditchAzimuthDeg.textContent = `${formatNumber(ditchAzimuth, 6)}°`;
  elements.ditchAzimuthDms.textContent = toDms(ditchAzimuth);

  elements.startDepth.textContent = `${formatNumber(d0, 3)} m`;
  elements.endDepth.textContent = `${formatNumber(d1, 3)} m`;
  elements.startOffset.textContent = `${formatNumber(y0, 3)} m`;
  elements.endOffset.textContent = `${formatNumber(y1, 3)} m`;
  elements.deltaOffset.textContent = `${formatNumber(deltaY, 3)} m`;
  elements.ditchLength.textContent = `${formatNumber(ditchLength, 5)} m`;
  elements.extraLength.textContent = `${formatNumber(extraLength, 5)} m`;

  const warningMessages = [];
  const expectedOffset = m * d0;
  if (Number.isFinite(expectedOffset) && Math.abs(expectedOffset - y0) > 0.01) {
    warningMessages.push(
      `Initial offset does not match side slope: expected ${formatNumber(expectedOffset, 3)} m.`
    );
  }
  if (d1 < 0) {
    warningMessages.push(
      "Computed end depth is above pad edge (negative depth). Check grades/direction."
    );
  }

  if (warningMessages.length > 0) {
    elements.warnings.classList.add("active");
    elements.warnings.innerHTML = `<strong>Warnings</strong><ul>${warningMessages
      .map((message) => `<li>${message}</li>`)
      .join("")}</ul>`;
  } else {
    elements.warnings.classList.remove("active");
    elements.warnings.textContent = "";
  }
};

form.addEventListener("input", (event) => {
  if (event.target === elements.initialOffset && elements.assumeOffset.checked) {
    return;
  }
  if (
    elements.assumeOffset.checked &&
    (event.target === elements.sideSlope || event.target === elements.initialDepth)
  ) {
    updateOffsetFromDepth();
  }
  updateOutputs();
});

form.addEventListener("change", () => {
  updateOutputs();
});

if (elements.assumeOffset.checked) {
  updateOffsetFromDepth();
}

elements.assumeOffset.addEventListener("change", () => {
  if (elements.assumeOffset.checked) {
    updateOffsetFromDepth();
  }
  updateOutputs();
});

elements.snapOffset.addEventListener("click", () => {
  updateOffsetFromDepth();
  updateOutputs();
});

elements.loadExample.addEventListener("click", () => {
  Object.entries(exampleValues).forEach(([key, value]) => {
    elements[key].value = value;
  });
  elements.assumeOffset.checked = false;
  updateOutputs();
});

elements.resetForm.addEventListener("click", () => {
  setTimeout(() => {
    updateOutputs();
  }, 0);
});

updateOutputs();
