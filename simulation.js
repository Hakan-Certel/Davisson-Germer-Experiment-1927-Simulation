/**
 * Davisson-Germer Experiment Simulation
 * IB Physics HL Internal Assessment
 * 
 * Main simulation controller - handles UI, canvas rendering, and user interaction
 */

class DavissonGermerSimulation {
    constructor() {
        // Canvas setup
        this.canvas = document.getElementById('simulationCanvas');
        this.ctx = this.canvas.getContext('2d');

        // Simulation state
        this.voltage = 54;          // Initial voltage (V)
        this.noiseLevel = 0.1;      // Noise sensitivity (0-1)
        this.detectorAngle = 50;    // Current detector angle (degrees)
        this.detectorWidth = 5;     // Angular width of detector

        // Recorded data for export
        this.recordedData = [];

        // UI element references
        this.voltageSlider = document.getElementById('voltageSlider');
        this.voltageDisplay = document.getElementById('voltageDisplay');
        this.noiseSlider = document.getElementById('noiseSlider');
        this.noiseDisplay = document.getElementById('noiseDisplay');
        this.angleDisplay = document.getElementById('angleDisplay');
        this.intensityDisplay = document.getElementById('intensityDisplay');
        this.recordBtn = document.getElementById('recordBtn');
        this.exportBtn = document.getElementById('exportBtn');
        this.clearBtn = document.getElementById('clearBtn');

        // Graph reference (set externally)
        this.graph = null;

        // Dragging state
        this.isDragging = false;

        // Animation
        this.electronParticles = [];
        this.diffractedParticles = [];
        this.animationId = null;

        // Geometry constants (canvas coordinates)
        this.centerX = 0;
        this.centerY = 0;
        this.arcRadius = 0;
        this.targetRadius = 0;

        this.init();
    }

    init() {
        this.resize();
        this.setupEventListeners();
        this.startAnimation();
        this.updateDisplay();
    }

    resize() {
        const container = this.canvas.parentElement;
        const rect = container.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;

        // Recalculate geometry
        this.centerX = this.canvas.width * 0.5;
        this.centerY = this.canvas.height * 0.55;
        this.arcRadius = Math.min(this.canvas.width, this.canvas.height) * 0.35;
        this.targetRadius = this.arcRadius * 0.15;

        this.render();
    }

    setupEventListeners() {
        // Resize handler
        window.addEventListener('resize', () => this.resize());

        // Voltage slider
        this.voltageSlider.addEventListener('input', (e) => {
            this.voltage = parseFloat(e.target.value);
            this.voltageDisplay.textContent = `${this.voltage.toFixed(0)} V`;
            this.updateDisplay();
            if (this.graph) this.graph.clearRealtimeTrace();
        });

        // Noise slider
        this.noiseSlider.addEventListener('input', (e) => {
            this.noiseLevel = parseFloat(e.target.value);
            this.noiseDisplay.textContent = `${(this.noiseLevel * 100).toFixed(0)}%`;
            this.updateDisplay();
        });

        // Canvas mouse/touch events for detector dragging
        this.canvas.addEventListener('mousedown', (e) => this.onPointerDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.onPointerMove(e));
        this.canvas.addEventListener('mouseup', () => this.onPointerUp());
        this.canvas.addEventListener('mouseleave', () => this.onPointerUp());

        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.onPointerDown(e.touches[0]);
        });
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            this.onPointerMove(e.touches[0]);
        });
        this.canvas.addEventListener('touchend', () => this.onPointerUp());

        // Record button
        this.recordBtn.addEventListener('click', () => this.recordReading());

        // Export button
        this.exportBtn.addEventListener('click', () => this.exportToCSV());

        // Clear button
        this.clearBtn.addEventListener('click', () => this.clearData());
    }

    getPointerPosition(e) {
        const rect = this.canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    }

    getDetectorPosition() {
        const angleRad = degToRad(180 - this.detectorAngle);
        return {
            x: this.centerX + this.arcRadius * Math.cos(angleRad),
            y: this.centerY - this.arcRadius * Math.sin(angleRad)
        };
    }

    onPointerDown(e) {
        const pos = this.getPointerPosition(e);
        const detector = this.getDetectorPosition();

        // Check if clicking on detector
        const dx = pos.x - detector.x;
        const dy = pos.y - detector.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < 30) {
            this.isDragging = true;
            this.canvas.style.cursor = 'grabbing';
        }
    }

    onPointerMove(e) {
        const pos = this.getPointerPosition(e);

        if (this.isDragging) {
            // Calculate angle from center to pointer
            const dx = pos.x - this.centerX;
            const dy = this.centerY - pos.y;
            let angle = radToDeg(Math.atan2(dy, dx));

            // Convert to scattering angle (from beam direction)
            angle = 180 - angle;

            // Clamp to valid range
            this.detectorAngle = Math.max(20, Math.min(90, angle));

            this.updateDisplay();
            this.render();
        } else {
            // Update cursor based on hover
            const detector = this.getDetectorPosition();
            const dx = pos.x - detector.x;
            const dy = pos.y - detector.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            this.canvas.style.cursor = distance < 30 ? 'grab' : 'default';
        }
    }

    onPointerUp() {
        this.isDragging = false;
        this.canvas.style.cursor = 'default';
    }

    updateDisplay() {
        const intensity = calculateIntensity(
            this.voltage,
            this.detectorAngle,
            this.noiseLevel,
            this.detectorWidth
        );

        this.angleDisplay.textContent = `${this.detectorAngle.toFixed(1)}°`;
        this.intensityDisplay.textContent = intensity.toFixed(3);

        // Update graph
        if (this.graph) {
            this.graph.addRealtimePoint(this.detectorAngle, intensity);
        }
    }

    recordReading() {
        const intensity = calculateIntensity(
            this.voltage,
            this.detectorAngle,
            this.noiseLevel,
            this.detectorWidth
        );

        const reading = {
            voltage: this.voltage,
            angle: this.detectorAngle,
            intensity: intensity,
            timestamp: new Date().toISOString()
        };

        this.recordedData.push(reading);

        // Add to graph
        if (this.graph) {
            this.graph.addRecordedPoint(this.detectorAngle, intensity);
        }

        // Update data table
        this.updateDataTable();

        // Visual feedback
        this.recordBtn.classList.add('recorded');
        setTimeout(() => this.recordBtn.classList.remove('recorded'), 300);
    }

    updateDataTable() {
        const tbody = document.getElementById('dataTableBody');
        tbody.innerHTML = '';

        // Show last 10 readings
        const recentData = this.recordedData.slice(-10);
        recentData.forEach((reading, index) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${this.recordedData.length - recentData.length + index + 1}</td>
                <td>${reading.voltage.toFixed(0)}</td>
                <td>${reading.angle.toFixed(1)}°</td>
                <td>${reading.intensity.toFixed(4)}</td>
            `;
            tbody.appendChild(row);
        });
    }

    clearData() {
        this.recordedData = [];
        this.updateDataTable();
        if (this.graph) {
            this.graph.clear();
        }
    }

    exportToCSV() {
        if (this.recordedData.length === 0) {
            alert('No data to export. Record some measurements first!');
            return;
        }

        let csv = 'Voltage (V),Angle (degrees),Intensity (a.u.),Timestamp\n';
        this.recordedData.forEach(reading => {
            csv += `${reading.voltage},${reading.angle.toFixed(2)},${reading.intensity.toFixed(6)},${reading.timestamp}\n`;
        });

        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `davisson_germer_data_${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    }

    // =====================================
    // RENDERING
    // =====================================

    render() {
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;

        // Clear canvas
        ctx.fillStyle = '#0a0a14';
        ctx.fillRect(0, 0, w, h);

        // Draw components
        this.drawVacuumChamber();
        this.drawDetectorArc();
        this.drawNickelTarget();
        this.drawElectronGun();
        this.drawElectronBeam();
        this.drawDiffractedBeam();
        this.drawDetector();
        this.drawAngleIndicator();
        this.drawParticles();
    }

    drawVacuumChamber() {
        const ctx = this.ctx;

        // Outer glow
        const gradient = ctx.createRadialGradient(
            this.centerX, this.centerY, this.arcRadius * 0.8,
            this.centerX, this.centerY, this.arcRadius * 1.3
        );
        gradient.addColorStop(0, 'rgba(30, 30, 60, 0.3)');
        gradient.addColorStop(1, 'rgba(10, 10, 20, 0)');

        ctx.beginPath();
        ctx.arc(this.centerX, this.centerY, this.arcRadius * 1.2, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();
    }

    drawDetectorArc() {
        const ctx = this.ctx;

        // Valid arc range (20° to 90° from beam direction)
        const startAngle = degToRad(180 - 90);
        const endAngle = degToRad(180 - 20);

        ctx.beginPath();
        ctx.arc(this.centerX, this.centerY, this.arcRadius, startAngle, endAngle);
        ctx.strokeStyle = 'rgba(100, 150, 200, 0.4)';
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Tick marks every 10°
        ctx.strokeStyle = 'rgba(150, 180, 220, 0.6)';
        ctx.lineWidth = 2;

        for (let angle = 20; angle <= 90; angle += 10) {
            const angleRad = degToRad(180 - angle);
            const innerR = this.arcRadius - 12;
            const outerR = this.arcRadius + 12;

            ctx.beginPath();
            ctx.moveTo(
                this.centerX + innerR * Math.cos(angleRad),
                this.centerY - innerR * Math.sin(angleRad)
            );
            ctx.lineTo(
                this.centerX + outerR * Math.cos(angleRad),
                this.centerY - outerR * Math.sin(angleRad)
            );
            ctx.stroke();
        }
    }

    drawNickelTarget() {
        const ctx = this.ctx;

        // Rectangular nickel crystal block (historically accurate - thin profile)
        const blockWidth = this.targetRadius * 0.6;  // Thinner block
        const blockHeight = this.targetRadius * 2.2;
        const blockX = this.centerX - blockWidth / 2;
        const blockY = this.centerY - blockHeight / 2;

        ctx.save();

        // Clipping rectangle for lattice pattern
        ctx.beginPath();
        ctx.rect(blockX, blockY, blockWidth, blockHeight);
        ctx.clip();

        // Background gradient
        const gradient = ctx.createLinearGradient(blockX, blockY, blockX + blockWidth, blockY + blockHeight);
        gradient.addColorStop(0, '#8b9dc3');
        gradient.addColorStop(0.5, '#6d7d9e');
        gradient.addColorStop(1, '#5d6d8e');
        ctx.fillStyle = gradient;
        ctx.fillRect(blockX, blockY, blockWidth, blockHeight);

        // Lattice dots (crystal structure hint)
        ctx.fillStyle = 'rgba(200, 210, 230, 0.5)';
        const spacing = this.targetRadius / 4;
        for (let x = blockX; x <= blockX + blockWidth; x += spacing) {
            for (let y = blockY; y <= blockY + blockHeight; y += spacing) {
                ctx.beginPath();
                ctx.arc(x, y, 2, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        ctx.restore();

        // Border with metallic effect
        ctx.strokeStyle = '#a0b0d0';
        ctx.lineWidth = 3;
        ctx.strokeRect(blockX, blockY, blockWidth, blockHeight);

        // Highlight edge (3D effect)
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(blockX, blockY + blockHeight);
        ctx.lineTo(blockX, blockY);
        ctx.lineTo(blockX + blockWidth, blockY);
        ctx.stroke();

        // Label
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Ni', this.centerX, this.centerY + 4);
    }

    drawElectronGun() {
        const ctx = this.ctx;

        // Gun body
        const gunX = this.centerX - this.arcRadius - 60;
        const gunY = this.centerY;
        const gunWidth = 60;
        const gunHeight = 40;

        // Main body gradient
        const bodyGradient = ctx.createLinearGradient(
            gunX, gunY - gunHeight / 2,
            gunX, gunY + gunHeight / 2
        );
        bodyGradient.addColorStop(0, '#4a5568');
        bodyGradient.addColorStop(0.5, '#2d3748');
        bodyGradient.addColorStop(1, '#1a202c');

        ctx.fillStyle = bodyGradient;
        ctx.fillRect(gunX, gunY - gunHeight / 2, gunWidth, gunHeight);

        // Filament glow
        ctx.beginPath();
        ctx.arc(gunX + 15, gunY, 8, 0, Math.PI * 2);
        const filamentGradient = ctx.createRadialGradient(
            gunX + 15, gunY, 0,
            gunX + 15, gunY, 12
        );
        filamentGradient.addColorStop(0, '#ff6b35');
        filamentGradient.addColorStop(0.5, '#ff4500');
        filamentGradient.addColorStop(1, 'transparent');
        ctx.fillStyle = filamentGradient;
        ctx.fill();

        // Aperture
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(gunX + gunWidth - 8, gunY - 5, 8, 10);

        // Label
        ctx.fillStyle = '#a0aec0';
        ctx.font = '11px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Electron Gun', gunX + gunWidth / 2, gunY + gunHeight / 2 + 18);
    }

    drawElectronBeam() {
        const ctx = this.ctx;

        const startX = this.centerX - this.arcRadius - 10;
        // Extend beam to reach the thinner nickel block
        const blockWidth = this.targetRadius * 0.6;
        const endX = this.centerX - blockWidth / 2;  // Reach the edge of the block
        const beamY = this.centerY;

        // Beam glow
        const beamGradient = ctx.createLinearGradient(startX, 0, endX, 0);
        beamGradient.addColorStop(0, 'rgba(0, 200, 255, 0.1)');
        beamGradient.addColorStop(0.5, 'rgba(0, 200, 255, 0.6)');
        beamGradient.addColorStop(1, 'rgba(0, 200, 255, 0.4)');

        ctx.beginPath();
        ctx.moveTo(startX, beamY - 4);
        ctx.lineTo(endX, beamY - 2);
        ctx.lineTo(endX, beamY + 2);
        ctx.lineTo(startX, beamY + 4);
        ctx.closePath();
        ctx.fillStyle = beamGradient;
        ctx.fill();

        // Core beam
        ctx.beginPath();
        ctx.moveTo(startX, beamY);
        ctx.lineTo(endX, beamY);
        ctx.strokeStyle = '#00d4ff';
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    drawDiffractedBeam() {
        const ctx = this.ctx;
        const detector = this.getDetectorPosition();
        const intensity = calculateIntensity(this.voltage, this.detectorAngle, 0, this.detectorWidth);

        // Beam from center of target to detector
        const startX = this.centerX;
        const startY = this.centerY;

        const gradient = ctx.createLinearGradient(startX, startY, detector.x, detector.y);
        gradient.addColorStop(0, `rgba(255, 100, 100, ${intensity * 0.6})`);
        gradient.addColorStop(1, `rgba(255, 100, 100, ${intensity * 0.2})`);

        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(detector.x, detector.y);
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 3 + intensity * 4;
        ctx.lineCap = 'round';
        ctx.stroke();
    }

    drawDetector() {
        const ctx = this.ctx;
        const pos = this.getDetectorPosition();

        // Detector body
        const angleRad = degToRad(180 - this.detectorAngle);

        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.rotate(-angleRad + Math.PI / 2);

        // Main body
        const detectorGradient = ctx.createLinearGradient(-15, -20, 15, -20);
        detectorGradient.addColorStop(0, '#ffd700');
        detectorGradient.addColorStop(0.5, '#ffec8b');
        detectorGradient.addColorStop(1, '#daa520');

        ctx.fillStyle = detectorGradient;
        ctx.fillRect(-15, -25, 30, 35);

        // Aperture
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(-8, -28, 16, 6);

        // Highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.fillRect(-12, -22, 5, 25);

        ctx.restore();

        // Label
        ctx.fillStyle = '#ffd700';
        ctx.font = 'bold 11px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        const labelOffset = 45;
        ctx.fillText(
            'Detector',
            pos.x + Math.cos(angleRad) * labelOffset,
            pos.y - Math.sin(angleRad) * labelOffset
        );
    }

    drawAngleIndicator() {
        const ctx = this.ctx;
        const arcR = this.arcRadius * 0.25;

        // Manually draw arc from beam direction to detector on UPPER side
        // Using the same coordinate system as detector positioning (Y flipped with -sin)

        // Start at beam direction (left, 180°) and end at detector angle
        // Draw arc segments going through upper half
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(255, 215, 0, 0.6)';
        ctx.lineWidth = 2;

        // Draw arc from 180° to (180-phi)° stepping through upper angles
        const startDeg = 180;
        const endDeg = 180 - this.detectorAngle;
        const steps = 30;

        for (let i = 0; i <= steps; i++) {
            const deg = startDeg - (i / steps) * this.detectorAngle;
            const rad = degToRad(deg);
            const x = this.centerX + arcR * Math.cos(rad);
            const y = this.centerY - arcR * Math.sin(rad);  // -sin for upper side

            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.stroke();

        // Line toward electron gun (reference) - pointing left
        ctx.beginPath();
        ctx.moveTo(this.centerX - arcR, this.centerY);
        ctx.lineTo(this.centerX - arcR - 15, this.centerY);
        ctx.strokeStyle = 'rgba(0, 212, 255, 0.5)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Line toward detector
        const visualDetAngle = degToRad(180 - this.detectorAngle);
        ctx.beginPath();
        ctx.moveTo(
            this.centerX + arcR * Math.cos(visualDetAngle),
            this.centerY - arcR * Math.sin(visualDetAngle)
        );
        ctx.lineTo(
            this.centerX + (arcR + 15) * Math.cos(visualDetAngle),
            this.centerY - (arcR + 15) * Math.sin(visualDetAngle)
        );
        ctx.strokeStyle = 'rgba(255, 100, 100, 0.5)';
        ctx.stroke();

        // Angle label - positioned in the middle of the arc (upper side)
        const midAngle = degToRad(180 - this.detectorAngle / 2);
        const labelR = this.arcRadius * 0.35;
        ctx.fillStyle = '#ffd700';
        ctx.font = 'bold 13px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
            `φ = ${this.detectorAngle.toFixed(1)}°`,
            this.centerX + labelR * Math.cos(midAngle),
            this.centerY - labelR * Math.sin(midAngle)
        );
    }

    // =====================================
    // PARTICLE ANIMATION
    // =====================================

    startAnimation() {
        const animate = () => {
            this.updateParticles();
            this.render();
            this.updateDisplay();
            this.animationId = requestAnimationFrame(animate);
        };
        animate();
    }

    updateParticles() {
        // Spawn new electrons from gun
        if (Math.random() < 0.3) {
            this.electronParticles.push({
                x: this.centerX - this.arcRadius - 10,
                y: this.centerY + (Math.random() - 0.5) * 6,
                vx: 3 + Math.random() * 2
            });
        }

        // Update electron particles
        this.electronParticles = this.electronParticles.filter(p => {
            p.x += p.vx;

            // Check if hit target
            const dx = p.x - this.centerX;
            const dy = p.y - this.centerY;
            if (Math.sqrt(dx * dx + dy * dy) < this.targetRadius) {
                // Scatter toward detector
                const intensity = calculateIntensity(this.voltage, this.detectorAngle, 0, this.detectorWidth);
                if (Math.random() < intensity * 0.5) {
                    const detector = this.getDetectorPosition();
                    const angle = Math.atan2(detector.y - this.centerY, detector.x - this.centerX);
                    this.diffractedParticles.push({
                        x: this.centerX,
                        y: this.centerY,
                        vx: Math.cos(angle) * 4,
                        vy: Math.sin(angle) * 4,
                        life: 60
                    });
                }
                return false;
            }

            return p.x < this.centerX + this.arcRadius + 50;
        });

        // Update diffracted particles
        this.diffractedParticles = this.diffractedParticles.filter(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.life--;
            return p.life > 0;
        });
    }

    drawParticles() {
        const ctx = this.ctx;

        // Incoming electrons
        ctx.fillStyle = '#00d4ff';
        this.electronParticles.forEach(p => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
            ctx.fill();
        });

        // Diffracted electrons
        this.diffractedParticles.forEach(p => {
            const alpha = p.life / 60;
            ctx.fillStyle = `rgba(255, 100, 100, ${alpha})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
            ctx.fill();
        });
    }
}

// Initialize simulation when DOM is ready
let simulation;
let graph;

document.addEventListener('DOMContentLoaded', () => {
    simulation = new DavissonGermerSimulation();
    graph = new IntensityGraph('graphCanvas');
    simulation.graph = graph;
});
