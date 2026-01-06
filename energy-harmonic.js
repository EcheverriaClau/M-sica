// Energy Field Visualizer 3D - HARMONIC PURPLE & CYAN
// Morado armonico con Verde Agua
class EnergyFieldHarmonic {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2000);
        this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
        
        this.camera.position.z = 15;
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        
        this.gridSize = 100;
        this.spacing = 0.35;
        this.points = [];
        this.originalPositions = [];
        this.mesh = null;
        this.clicks = [];
        
        this.mouseX = 0;
        this.mouseY = 0;
        this.analyser = null;
        this.dataArray = null;
        this.animationId = null;
        
        this.createGrid();
        this.attachMouseListener();
        this.onWindowResize();
        window.addEventListener('resize', () => this.onWindowResize());
    }

    createGrid() {
        const size = this.gridSize;
        const spacing = this.spacing;
        const positions = new Float32Array(size * size * 3);
        const colors = new Float32Array(size * size * 3);

        for (let i = 0; i < size; i++) {
            for (let j = 0; j < size; j++) {
                const x = (i - size / 2) * spacing;
                const y = (j - size / 2) * spacing;
                const z = 0;
                const idx = (i * size + j) * 3;
                
                positions[idx] = x;
                positions[idx + 1] = y;
                positions[idx + 2] = z;
                
                this.originalPositions.push({ x, y, z });
                
                // Colores armónicos: morado a verde agua
                // Crear patrón que transicione entre purple y cyan
                const ratio = (i + j) / (size * 2);
                let hue;
                if (ratio < 0.5) {
                    // Purple range (0.75 - 0.85)
                    hue = 0.75 + (ratio * 0.2);
                } else {
                    // Cyan range (0 - 0.5)
                    hue = (ratio - 0.5) * 0.5;
                }
                
                const color = new THREE.Color().setHSL(hue, 0.85, 0.55);
                colors[idx] = color.r;
                colors[idx + 1] = color.g;
                colors[idx + 2] = color.b;
                
                this.points.push({ x, y, z });
            }
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        const material = new THREE.PointsMaterial({
            size: 0.06,
            vertexColors: true,
            transparent: true,
            opacity: 0.85,
            blending: THREE.AdditiveBlending,
            sizeAttenuation: true
        });

        this.mesh = new THREE.Points(geo, material);
        this.scene.add(this.mesh);
    }

    attachMouseListener() {
        document.addEventListener('mousemove', (e) => {
            this.mouseX = (e.clientX / window.innerWidth - 0.5) * this.gridSize * this.spacing;
            this.mouseY = (e.clientY / window.innerHeight - 0.5) * this.gridSize * this.spacing;
        });

        document.addEventListener('click', (e) => {
            this.clicks.push({
                x: this.mouseX,
                y: this.mouseY,
                time: performance.now(),
                energy: Math.random() * 0.5 + 0.5
            });
            // Limpiar clicks antiguos
            if (this.clicks.length > 15) {
                this.clicks.shift();
            }
        });
    }

    setAudioAnalyser(analyser) {
        this.analyser = analyser;
        const bufferLength = this.analyser.frequencyBinCount;
        this.dataArray = new Uint8Array(bufferLength);
    }

    animate() {
        this.animationId = requestAnimationFrame(() => this.animate());

        if (this.analyser && this.dataArray) {
            this.analyser.getByteFrequencyData(this.dataArray);
        }

        const posAttr = this.mesh.geometry.attributes.position.array;
        const colorAttr = this.mesh.geometry.attributes.color.array;
        const now = performance.now();

        let audioInfluence = 0;
        let bassInfluence = 0;
        if (this.dataArray) {
            audioInfluence = this.dataArray.reduce((a, b) => a + b) / this.dataArray.length / 255;
            const bassFreq = this.dataArray.slice(0, 5).reduce((a, b) => a + b) / 5 / 255;
            bassInfluence = bassFreq;
        }

        for (let i = 0; i < this.points.length; i++) {
            const original = this.originalPositions[i];
            const dx = original.x - this.mouseX;
            const dy = original.y - this.mouseY;
            const dist = Math.sqrt(dx * dx + dy * dy);

            // Wave effect from mouse
            let z = Math.sin(dist * 0.4 + now * 0.004) * 0.6;
            
            // Audio reactivity - bass
            z += Math.sin(dist * 0.2 + now * 0.006 * audioInfluence) * bassInfluence * 1.0;
            
            // Audio reactivity - treble
            z += Math.cos(dist * 0.8 + now * 0.008 * audioInfluence) * (audioInfluence - bassInfluence) * 0.5;

            // Click effects (remolino amplificado)
            this.clicks.forEach(c => {
                const ddx = original.x - c.x;
                const ddy = original.y - c.y;
                const d2 = Math.sqrt(ddx * ddx + ddy * ddy);
                if (d2 < 6) {
                    z += Math.sin((6 - d2) * Math.PI / 6 + (now - c.time) * 0.012) * 0.8 * c.energy;
                }
            });

            const idx = i * 3;
            posAttr[idx] = original.x;
            posAttr[idx + 1] = original.y;
            posAttr[idx + 2] = z;

            // Dynamic color shifting between purple and cyan based on audio
            const distNorm = Math.min(dist / 15, 0.5);
            const audioShift = audioInfluence * 0.25;
            
            let baseHue;
            const ratio = (i % this.gridSize + Math.floor(i / this.gridSize)) / (this.gridSize * 2);
            if (ratio < 0.5) {
                baseHue = 0.75 + (ratio * 0.2);
            } else {
                baseHue = (ratio - 0.5) * 0.5;
            }
            
            // Shift hue based on audio
            let h = (baseHue + audioShift + distNorm * 0.1) % 1;
            
            // Increase saturation and brightness on audio
            const saturation = 0.85 + audioInfluence * 0.15;
            const brightness = 0.55 + audioInfluence * 0.25;
            
            const col = new THREE.Color().setHSL(h, Math.min(saturation, 1), Math.min(brightness, 0.9));
            colorAttr[idx] = col.r;
            colorAttr[idx + 1] = col.g;
            colorAttr[idx + 2] = col.b;
        }

        this.mesh.geometry.attributes.position.needsUpdate = true;
        this.mesh.geometry.attributes.color.needsUpdate = true;
        
        // Rotation influenced by audio
        this.mesh.rotation.y += 0.0008 + audioInfluence * 0.0015;
        this.mesh.rotation.x += audioInfluence * 0.0008;
        this.mesh.rotation.z += bassInfluence * 0.0005;

        this.renderer.render(this.scene, this.camera);
    }

    start() {
        this.animate();
    }

    stop() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }
}
