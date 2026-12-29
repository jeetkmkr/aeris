export function getWindowDimensions(length: number, height: number) {
  const width = Math.min(length * 0.58, 2.5);
  const windowHeight = Math.min(height * 0.52, 1.65);

  return {
    width,
    height: windowHeight,
    area: width * windowHeight,
  };
}

export function calculateSolarGain(
  irradiance: number,
  windowArea: number,
  openness: number,
  closedFactor: number,
) {
  const glazingSHGC = 0.7;

  const openFraction = Math.min(1, Math.max(0, openness / 100));

  const shadingFactor = openFraction + (1 - openFraction) * closedFactor;

  return irradiance * windowArea * glazingSHGC * shadingFactor;
}

export function getAutomaticCurtainPosition(irradiance: number, currentOpenness: number) {
  if (irradiance >= 700) return 0;

  if (irradiance >= 500) return 25;

  if (irradiance >= 350) return 50;

  if (irradiance <= 200) return 100;

  return currentOpenness;
}
