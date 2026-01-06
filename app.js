// PWA Music Player 4.0 - Harmonic Edition
class MusicPlayer {
    constructor() {
        this.audio = new Audio();
        this.playlist = [];
        this.currentIndex = 0;
        this.isPlaying = false;
        this.isShuffle = false;
        this.repeatMode = 0;
        this.audioContext = null;
        this.energyField = null;
        
        this.initializeElements();
        this.attachEventListeners();
        this.registerServiceWorker();
        this.setupInstallPrompt();
        this.initEnergyField();
    }

    initializeElements() {
        this.elements = {
            playBtn: document.getElementById('playBtn'),
            prevBtn: document.getElementById('prevBtn'),
            nextBtn: document.getElementById('nextBtn'),
            shuffleBtn: document.getElementById('shuffleBtn'),
            repeatBtn: document.getElementById('repeatBtn'),
            uploadBtn: document.getElementById('uploadBtn'),
            fileInput: document.getElementById('fileInput'),
            progressBar: document.getElementById('progressBar'),
            volumeControl: document.getElementById('volumeControl'),
            songTitle: document.getElementById('songTitle'),
            songArtist: document.getElementById('songArtist'),
            currentTime: document.getElementById('currentTime'),
            duration: document.getElementById('duration'),
            playlistContainer: document.getElementById('playlistContainer'),
            installBtn: document.getElementById('installBtn')
        };
    }

    attachEventListeners() {
        this.elements.playBtn.addEventListener('click', () => this.togglePlay());
        this.elements.prevBtn.addEventListener('click', () => this.previousTrack());
        this.elements.nextBtn.addEventListener('click', () => this.nextTrack());
        this.elements.shuffleBtn.addEventListener('click', () => this.toggleShuffle());
        this.elements.repeatBtn.addEventListener('click', () => this.toggleRepeat());
        this.elements.uploadBtn.addEventListener('click', () => this.elements.fileInput.click());
        this.elements.fileInput.addEventListener('change', (e) => this.handleFileUpload(e));
        this.elements.progressBar.addEventListener('change', (e) => this.seek(e));
        this.elements.volumeControl.addEventListener('change', (e) => this.setVolume(e));

        this.audio.addEventListener('timeupdate', () => this.updateProgress());
        this.audio.addEventListener('ended', () => this.handleTrackEnd());
        this.audio.addEventListener('loadedmetadata', () => this.updateDuration());
    }

    registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('service-worker.js')
                .then(reg => console.log('✅ Service Worker registrado'))
                .catch(err => console.log('❌ Error registrando Service Worker:', err));
        }
    }

    setupInstallPrompt() {
        let deferredPrompt;
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            deferredPrompt = e;
            this.elements.installBtn.classList.remove('hidden');
        });

        this.elements.installBtn.addEventListener('click', async () => {
            if (deferredPrompt) {
                deferredPrompt.prompt();
                const { outcome } = await deferredPrompt.userChoice;
                console.log(`Instalación: ${outcome}`);
                deferredPrompt = null;
                this.elements.installBtn.classList.add('hidden');
            }
        });
    }

    initEnergyField() {
        this.energyField = new EnergyFieldHarmonic('canvas3d');
        this.energyField.start();
    }

    handleFileUpload(event) {
        const files = event.target.files;
        for (let file of files) {
            const url = URL.createObjectURL(file);
            const track = {
                id: Date.now() + Math.random(),
                name: file.name.replace(/\.[^/.]+$/, ''),
                url: url,
                duration: 0,
                artist: 'Artista'
            };
            this.playlist.push(track);
        }
        this.renderPlaylist();
        this.elements.fileInput.value = '';
    }

    renderPlaylist() {
        this.elements.playlistContainer.innerHTML = '';
        
        if (this.playlist.length === 0) {
            return;
        }

        this.playlist.forEach((track, index) => {
            const div = document.createElement('div');
            div.className = `playlist-item ${index === this.currentIndex ? 'active' : ''}`;
            div.textContent = track.name;
            div.addEventListener('click', () => this.playTrack(index));
            this.elements.playlistContainer.appendChild(div);
        });
    }

    togglePlay() {
        if (this.playlist.length === 0) return;

        if (this.isPlaying) {
            this.audio.pause();
            this.isPlaying = false;
            this.elements.playBtn.textContent = '▶️';
        } else {
            if (this.audio.src === '') {
                this.playTrack(this.currentIndex);
            } else {
                this.audio.play();
                this.isPlaying = true;
                this.elements.playBtn.textContent = '⏸️';
                this.initAudioContext();
            }
        }
    }

    playTrack(index) {
        if (index < 0 || index >= this.playlist.length) return;

        this.currentIndex = index;
        const track = this.playlist[index];
        
        this.audio.src = track.url;
        this.audio.play();
        this.isPlaying = true;
        
        this.elements.playBtn.textContent = '⏸️';
        this.elements.songTitle.textContent = track.name;
        this.elements.songArtist.textContent = track.artist;
        
        this.renderPlaylist();
        this.initAudioContext();
    }

    previousTrack() {
        let newIndex = this.currentIndex - 1;
        if (newIndex < 0) newIndex = this.playlist.length - 1;
        this.playTrack(newIndex);
    }

    nextTrack() {
        let newIndex = this.currentIndex + 1;
        if (newIndex >= this.playlist.length) newIndex = 0;
        this.playTrack(newIndex);
    }

    toggleShuffle() {
        this.isShuffle = !this.isShuffle;
        this.elements.shuffleBtn.classList.toggle('active', this.isShuffle);
    }

    toggleRepeat() {
        this.repeatMode = (this.repeatMode + 1) % 3;
        this.elements.repeatBtn.classList.toggle('active', this.repeatMode > 0);
        const repeatText = this.repeatMode === 2 ? '🔂' : '🔁';
        this.elements.repeatBtn.textContent = repeatText;
    }

    handleTrackEnd() {
        if (this.repeatMode === 2) {
            this.audio.currentTime = 0;
            this.audio.play();
        } else if (this.isShuffle) {
            const randomIndex = Math.floor(Math.random() * this.playlist.length);
            this.playTrack(randomIndex);
        } else if (this.currentIndex < this.playlist.length - 1) {
            this.nextTrack();
        } else if (this.repeatMode === 1) {
            this.playTrack(0);
        } else {
            this.isPlaying = false;
            this.elements.playBtn.textContent = '▶️';
        }
    }

    updateProgress() {
        const percentage = (this.audio.currentTime / this.audio.duration) * 100;
        this.elements.progressBar.value = percentage;
        this.elements.currentTime.textContent = this.formatTime(this.audio.currentTime);
    }

    updateDuration() {
        if (this.playlist[this.currentIndex]) {
            this.playlist[this.currentIndex].duration = this.audio.duration;
        }
        this.elements.duration.textContent = this.formatTime(this.audio.duration);
    }

    seek(event) {
        const percentage = event.target.value;
        this.audio.currentTime = (percentage / 100) * this.audio.duration;
    }

    setVolume(event) {
        const volume = event.target.value / 100;
        this.audio.volume = volume;
    }

    initAudioContext() {
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const analyser = this.audioContext.createAnalyser();
            analyser.fftSize = 256;
            
            const source = this.audioContext.createMediaElementAudioSource(this.audio);
            source.connect(analyser);
            analyser.connect(this.audioContext.destination);
            
            this.energyField.setAudioAnalyser(analyser);
        }
    }

    formatTime(seconds) {
        if (!seconds || isNaN(seconds)) return '0:00';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    window.musicPlayer = new MusicPlayer();
    console.log('🎵 Music Player 4.0 - Harmonic Edition iniciado');
});
