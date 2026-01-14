# Davisson-Germer Electron Diffraction Simulation

An interactive browser-based simulation of the historic Davisson-Germer experiment, demonstrating electron wave-particle duality through diffraction from a nickel crystal lattice.

**Built for IB Physics HL Internal Assessment**
---

## Features

- 🔬 **Accurate Physics Model**: Implements de Broglie wavelength and Bragg diffraction equations
- 📊 **Real-time Graphing**: Live intensity vs. scattering angle plot
- 🎯 **Interactive Detector**: Drag the Faraday cup along the detection arc (20°-90°)
- 📈 **Noise Simulation**: Gaussian noise for Type A uncertainty analysis
- 💾 **Data Export**: CSV export with voltage, angle, intensity, and timestamp
- ✨ **Animated Particles**: Visual electron beam and diffraction effects

---

## Quick Start

1. Open `index.html` in any modern browser
2. Adjust the **Accelerating Voltage** (10-150V)
3. Drag the detector to find the intensity peak
4. Record measurements and export to CSV

---

## Physics Background

### The Davisson-Germer Experiment (1927)

Clinton Davisson and Lester Germer demonstrated that electrons exhibit wave-like behavior by observing diffraction patterns when an electron beam struck a nickel crystal.

### Key Equations

**de Broglie Wavelength:**
```
λ = h / √(2·mₑ·e·V)
```

**Bragg Diffraction Condition:**
```
λ = 2d·cos(φ/2)
```

Where:
- λ = electron wavelength (nm)
- h = Planck's constant (6.626 × 10⁻³⁴ J·s)
- mₑ = electron mass (9.109 × 10⁻³¹ kg)
- e = electron charge (1.602 × 10⁻¹⁹ C)
- V = accelerating voltage (V)
- d = lattice spacing (0.091 nm for nickel)
- φ = scattering angle

### Historical Verification

At **54V**, the simulation produces maximum intensity at **50°**, matching the original experimental result.

---

## File Structure

```
├── index.html      # Main HTML structure
├── physics.js      # Physics engine (de Broglie + Bragg)
├── simulation.js   # Canvas rendering & user interaction
├── graph.js        # Real-time intensity plotting
├── styles.css      # PhET-inspired dark theme UI
└── README.md       # This file
```

---

## Technical Details

| Parameter | Value |
|-----------|-------|
| Voltage Range | 10 - 150 V |
| Detector Range | 20° - 90° |
| Lattice Spacing | 0.091 nm |
| Angular Resolution | 0.1° |
| Noise Model | Gaussian (Box-Muller) |

---

## For IB Physics IA

This simulation supports data collection for investigating:
- The relationship λ ∝ V⁻¹/²
- Verification of de Broglie's hypothesis
- Type A uncertainty analysis through repeated trials

### Recommended Procedure
1. Set noise to 10-15%
2. Collect 5 trials at each voltage level (40-100V in 5V steps)
3. Export data to CSV for processing
4. Plot λ vs V⁻¹/² to verify linear relationship

---

## License

Created for educational purposes. Free to use and modify.

---

## Acknowledgments

- Original experiment: Clinton Davisson & Lester Germer (1927)
- UI inspiration: PhET Interactive Simulations
