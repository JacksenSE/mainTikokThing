// src/utils/audio.ts

class AudioManager {
  private audioContext: AudioContext | null = null;
  private musicVolume = 0.3;
  private sfxVolume = 0.6;
  private currentMusic: HTMLAudioElement | null = null;
  private musicEnabled = true;
  private sfxEnabled = true;

  constructor() {
    // Initialize audio context on first user interaction
    document.addEventListener('click', this.initAudioContext.bind(this), { once: true });
  }

  private initAudioContext() {
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (e) {
      console.warn('Audio context not supported');
    }
  }

  setMusicVolume(volume: number) {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    if (this.currentMusic) {
      this.currentMusic.volume = this.musicVolume;
    }
  }

  setSFXVolume(volume: number) {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    if (!this.musicEnabled && this.currentMusic) {
      this.currentMusic.pause();
    }
  }

  toggleSFX() {
    this.sfxEnabled = !this.sfxEnabled;
  }

  playMusic(src: string, loop = true) {
    if (!this.musicEnabled) return;

    // Stop current music
    if (this.currentMusic) {
      this.currentMusic.pause();
      this.currentMusic.currentTime = 0;
    }

    try {
      this.currentMusic = new Audio(src);
      this.currentMusic.volume = this.musicVolume;
      this.currentMusic.loop = loop;
      this.currentMusic.play().catch(() => {
        // Ignore autoplay restrictions
      });
    } catch (e) {
      console.warn('Failed to play music:', src);
    }
  }

  stopMusic() {
    if (this.currentMusic) {
      this.currentMusic.pause();
      this.currentMusic.currentTime = 0;
      this.currentMusic = null;
    }
  }

  playSFX(src: string, volume?: number) {
    if (!this.sfxEnabled) return;

    try {
      const audio = new Audio(src);
      audio.volume = volume !== undefined ? volume : this.sfxVolume;
      audio.play().catch(() => {
        // Ignore autoplay restrictions
      });
    } catch (e) {
      console.warn('Failed to play SFX:', src);
    }
  }

  // 🆕 Voice announcer
  speak(text: string, rate = 1.2, pitch = 1.0) {
    if (!this.sfxEnabled || !('speechSynthesis' in window)) return;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.volume = this.sfxVolume;
    
    // Try to use a more dramatic voice
    const voices = speechSynthesis.getVoices();
    const dramaticVoice = voices.find(voice => 
      voice.name.includes('Daniel') || 
      voice.name.includes('Alex') ||
      voice.name.includes('Samantha')
    );
    if (dramaticVoice) {
      utterance.voice = dramaticVoice;
    }

    speechSynthesis.speak(utterance);
  }

  // 🆕 Dynamic frequency-based SFX
  playTone(frequency: number, duration: number, type: OscillatorType = 'sine') {
    if (!this.sfxEnabled || !this.audioContext) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
    oscillator.type = type;

    gainNode.gain.setValueAtTime(this.sfxVolume * 0.3, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + duration);
  }
}

export const audioManager = new AudioManager();

// 🆕 Predefined sound effects
export const SFX = {
  CORRECT_GUESS: '/audio/correct.mp3',
  WRONG_GUESS: '/audio/wrong.mp3',
  CRITICAL_HIT: '/audio/critical.mp3',
  BOSS_HIT: '/audio/boss-hit.mp3',
  BOSS_ATTACK: '/audio/boss-attack.mp3',
  BOSS_DEATH: '/audio/boss-death.mp3',
  GIFT_RECEIVED: '/audio/gift.mp3',
  GIFT_STORM: '/audio/gift-storm.mp3',
  LEVEL_UP: '/audio/level-up.mp3',
  COMBO: '/audio/combo.mp3',
  EVENT_START: '/audio/event-start.mp3',
  VICTORY: '/audio/victory.mp3',
  DEFEAT: '/audio/defeat.mp3'
};

// 🆕 Voice announcements
export const ANNOUNCEMENTS = {
  CRITICAL_HIT: 'CRITICAL HIT!',
  BOSS_ENRAGED: 'BOSS ENRAGED!',
  VICTORY: 'VICTORY!',
  MEGA_BOSS: 'MEGA BOSS INCOMING!',
  GIFT_STORM: 'GIFT STORM ACTIVATED!',
  COMBO_X3: 'TRIPLE COMBO!',
  COMBO_X5: 'MEGA COMBO!',
  EVENT_LIGHTNING: 'LIGHTNING ROUND!',
  EVENT_STORM: 'WORD STORM!',
  EVENT_MIRROR: 'MIRROR MODE!'
};