/**
 * Real-time Graphing Module for Davisson-Germer Simulation
 * IB Physics HL Internal Assessment
 * 
 * Handles the intensity vs angle plot
 */

class IntensityGraph {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');

        // Graph configuration
        this.padding = { top: 40, right: 30, bottom: 50, left: 65 };
        this.angleMin = 20;
        this.angleMax = 90;
        this.intensityMin = 0;
        this.intensityMax = 1.2;

        // Data storage
        this.realtimePoints = [];      // Points as detector moves
        this.recordedPoints = [];      // Explicitly recorded measurements

        // Colors
        this.colors = {
            background: '#1a1a2e',
            grid: '#2d2d44',
            axis: '#e0e0e0',
            realtimeLine: '#4fc3f7',
            recordedPoint: '#ff6b6b',
            currentPoint: '#ffd93d',
            text: '#ffffff'
        };

        // Current position marker
        this.currentAngle = null;
        this.currentIntensity = null;

        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        const container = this.canvas.parentElement;
        const rect = container.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
        this.draw();
    }

    // Convert data coordinates to canvas coordinates
    dataToCanvas(angle, intensity) {
        const plotWidth = this.canvas.width - this.padding.left - this.padding.right;
        const plotHeight = this.canvas.height - this.padding.top - this.padding.bottom;

        const x = this.padding.left + ((angle - this.angleMin) / (this.angleMax - this.angleMin)) * plotWidth;
        const y = this.canvas.height - this.padding.bottom - ((intensity - this.intensityMin) / (this.intensityMax - this.intensityMin)) * plotHeight;

        return { x, y };
    }

    // Add a point to the realtime trace
    addRealtimePoint(angle, intensity) {
        this.realtimePoints.push({ angle, intensity });
        // Keep only last 200 points for performance
        if (this.realtimePoints.length > 200) {
            this.realtimePoints.shift();
        }
        this.currentAngle = angle;
        this.currentIntensity = intensity;
        this.draw();
    }

    // Add a recorded measurement point
    addRecordedPoint(angle, intensity) {
        this.recordedPoints.push({ angle, intensity });
        this.draw();
    }

    // Clear all data
    clear() {
        this.realtimePoints = [];
        this.recordedPoints = [];
        this.currentAngle = null;
        this.currentIntensity = null;
        this.draw();
    }

    // Clear only realtime trace (keep recorded points)
    clearRealtimeTrace() {
        this.realtimePoints = [];
        this.draw();
    }

    draw() {
        const ctx = this.ctx;
        const width = this.canvas.width;
        const height = this.canvas.height;

        // Clear canvas
        ctx.fillStyle = this.colors.background;
        ctx.fillRect(0, 0, width, height);

        this.drawGrid();
        this.drawAxes();
        this.drawRealtimeLine();
        this.drawRecordedPoints();
        this.drawCurrentPosition();
        this.drawLabels();
    }

    drawGrid() {
        const ctx = this.ctx;
        ctx.strokeStyle = this.colors.grid;
        ctx.lineWidth = 1;

        // Vertical grid lines (angle)
        for (let angle = 20; angle <= 90; angle += 10) {
            const { x } = this.dataToCanvas(angle, 0);
            ctx.beginPath();
            ctx.moveTo(x, this.padding.top);
            ctx.lineTo(x, this.canvas.height - this.padding.bottom);
            ctx.stroke();
        }

        // Horizontal grid lines (intensity)
        for (let intensity = 0; intensity <= 1.2; intensity += 0.2) {
            const { y } = this.dataToCanvas(20, intensity);
            ctx.beginPath();
            ctx.moveTo(this.padding.left, y);
            ctx.lineTo(this.canvas.width - this.padding.right, y);
            ctx.stroke();
        }
    }

    drawAxes() {
        const ctx = this.ctx;
        ctx.strokeStyle = this.colors.axis;
        ctx.lineWidth = 2;

        // X-axis
        ctx.beginPath();
        ctx.moveTo(this.padding.left, this.canvas.height - this.padding.bottom);
        ctx.lineTo(this.canvas.width - this.padding.right, this.canvas.height - this.padding.bottom);
        ctx.stroke();

        // Y-axis
        ctx.beginPath();
        ctx.moveTo(this.padding.left, this.padding.top);
        ctx.lineTo(this.padding.left, this.canvas.height - this.padding.bottom);
        ctx.stroke();
    }

    drawRealtimeLine() {
        if (this.realtimePoints.length < 2) return;

        const ctx = this.ctx;

        // Sort points by angle for proper line drawing
        const sortedPoints = [...this.realtimePoints].sort((a, b) => a.angle - b.angle);

        ctx.strokeStyle = this.colors.realtimeLine;
        ctx.lineWidth = 2;
        ctx.beginPath();

        const first = this.dataToCanvas(sortedPoints[0].angle, sortedPoints[0].intensity);
        ctx.moveTo(first.x, first.y);

        for (let i = 1; i < sortedPoints.length; i++) {
            const point = this.dataToCanvas(sortedPoints[i].angle, sortedPoints[i].intensity);
            ctx.lineTo(point.x, point.y);
        }

        ctx.stroke();
    }

    drawRecordedPoints() {
        const ctx = this.ctx;

        this.recordedPoints.forEach(point => {
            const { x, y } = this.dataToCanvas(point.angle, point.intensity);

            // Outer glow
            ctx.beginPath();
            ctx.arc(x, y, 10, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 107, 107, 0.3)';
            ctx.fill();

            // Main point
            ctx.beginPath();
            ctx.arc(x, y, 6, 0, Math.PI * 2);
            ctx.fillStyle = this.colors.recordedPoint;
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.stroke();
        });
    }

    drawCurrentPosition() {
        if (this.currentAngle === null) return;

        const ctx = this.ctx;
        const { x, y } = this.dataToCanvas(this.currentAngle, this.currentIntensity);

        // Pulsing glow effect
        ctx.beginPath();
        ctx.arc(x, y, 15, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 217, 61, 0.2)';
        ctx.fill();

        // Current position marker
        ctx.beginPath();
        ctx.arc(x, y, 8, 0, Math.PI * 2);
        ctx.fillStyle = this.colors.currentPoint;
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    drawLabels() {
        const ctx = this.ctx;
        ctx.fillStyle = this.colors.text;
        ctx.font = '13px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';

        // X-axis tick labels
        for (let angle = 20; angle <= 90; angle += 10) {
            const { x } = this.dataToCanvas(angle, 0);
            ctx.fillText(`${angle}°`, x, this.canvas.height - this.padding.bottom + 20);
        }

        // Y-axis tick labels
        ctx.textAlign = 'right';
        for (let intensity = 0; intensity <= 1.2; intensity += 0.2) {
            const { y } = this.dataToCanvas(20, intensity);
            ctx.fillText(intensity.toFixed(1), this.padding.left - 10, y + 4);
        }

        // Axis titles
        ctx.font = 'bold 14px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Detector Angle φ (degrees)', this.canvas.width / 2, this.canvas.height - 8);

        // Y-axis title (rotated)
        ctx.save();
        ctx.translate(18, this.canvas.height / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText('Intensity (a.u.)', 0, 0);
        ctx.restore();

        // Title
        ctx.font = 'bold 16px "Segoe UI", sans-serif';
        ctx.fillText('Electron Intensity vs. Scattering Angle', this.canvas.width / 2, 22);
    }
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { IntensityGraph };
}
