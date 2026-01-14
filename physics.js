/**
 * Davisson-Germer Experiment Physics Engine
 * IB Physics HL Internal Assessment
 * 
 * This module handles all physics calculations for electron diffraction
 */

// ============================================
// PHYSICAL CONSTANTS (SI Units - CODATA 2018)
// ============================================
const PHYSICS = {
    h: 6.62607015e-34,      // Planck's constant (J·s) - exact value
    m_e: 9.1093837015e-31,  // Electron mass (kg)
    e: 1.602176634e-19,     // Elementary charge (C) - exact value
    // Lattice spacing calibrated to produce 50° peak at 54V
    // Historical D-G result: d_eff accounts for the specific crystal orientation
    // Back-calculation: λ(54V) = 0.1667nm, φ = 50° → d = λ/(2·cos(25°)) = 0.0920nm
    // Fine-tuned to match exactly 50°
    d: 0.0920e-9            // Effective lattice spacing (m)
};

// ============================================
// CORE PHYSICS FUNCTIONS
// ============================================

/**
 * Calculate de Broglie wavelength for accelerated electrons
 * λ = h / √(2·m_e·e·V)
 * @param {number} voltage - Accelerating voltage in Volts
 * @returns {number} Wavelength in meters
 */
function calculateWavelength(voltage) {
    if (voltage <= 0) return Infinity;
    const momentum = Math.sqrt(2 * PHYSICS.m_e * PHYSICS.e * voltage);
    return PHYSICS.h / momentum;
}

/**
 * Calculate the scattering angle φ where maximum diffraction occurs
 * From Bragg's law: nλ = 2d·cos(φ/2) for n=1
 * Solving: φ = 2·arccos(λ / (2d))
 * @param {number} voltage - Accelerating voltage in Volts
 * @returns {number} Peak angle in degrees, or null if no peak in valid range
 */
function calculatePeakAngle(voltage) {
    const wavelength = calculateWavelength(voltage);
    const ratio = wavelength / (2 * PHYSICS.d);

    // Check if diffraction is possible (ratio must be ≤ 1)
    if (ratio > 1) return null;

    const halfAngleRad = Math.acos(ratio);
    const phiDegrees = 2 * halfAngleRad * (180 / Math.PI);

    return phiDegrees;
}

/**
 * Calculate electron intensity at a given angle
 * Models the diffraction peak as a Gaussian function
 * @param {number} voltage - Accelerating voltage in Volts
 * @param {number} phi - Detector angle in degrees
 * @param {number} noiseLevel - Noise intensity (0-1)
 * @param {number} detectorWidth - Angular width of detector in degrees
 * @returns {number} Intensity value (0-1 range, may exceed with noise)
 */
function calculateIntensity(voltage, phi, noiseLevel = 0, detectorWidth = 5) {
    const peakAngle = calculatePeakAngle(voltage);

    // Base background intensity (scattered electrons, thermal noise)
    let intensity = 0.05;

    if (peakAngle !== null && peakAngle >= 0 && peakAngle <= 180) {
        // Gaussian peak centered at diffraction maximum
        // Sigma is related to detector angular resolution
        const sigma = detectorWidth * 1.5;
        const exponent = -0.5 * Math.pow((phi - peakAngle) / sigma, 2);
        const diffractedIntensity = Math.exp(exponent);

        // Add voltage-dependent scaling (higher V = more electrons = higher signal)
        const voltageScale = Math.min(1, voltage / 100);

        intensity += diffractedIntensity * 0.95 * voltageScale;
    }

    // Apply Gaussian noise
    if (noiseLevel > 0) {
        const noise = gaussianRandom(0, noiseLevel * 0.15);
        intensity += noise;
    }

    // Clamp to reasonable range (allow slight negative for realistic noise)
    return Math.max(0, intensity);
}

/**
 * Generate Gaussian (normally distributed) random numbers
 * Using Box-Muller transform
 * @param {number} mean - Mean of distribution
 * @param {number} stdev - Standard deviation
 * @returns {number} Random value from normal distribution
 */
function gaussianRandom(mean = 0, stdev = 1) {
    const u1 = Math.random();
    const u2 = Math.random();
    const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    return z0 * stdev + mean;
}

/**
 * Convert angle in degrees to radians
 * @param {number} degrees
 * @returns {number} radians
 */
function degToRad(degrees) {
    return degrees * (Math.PI / 180);
}

/**
 * Convert angle in radians to degrees
 * @param {number} radians
 * @returns {number} degrees
 */
function radToDeg(radians) {
    return radians * (180 / Math.PI);
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        PHYSICS,
        calculateWavelength,
        calculatePeakAngle,
        calculateIntensity,
        gaussianRandom,
        degToRad,
        radToDeg
    };
}
