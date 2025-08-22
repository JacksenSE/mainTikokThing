// src/utils/animations.ts
import confetti from 'canvas-confetti';

export class AnimationManager {
  private activeAnimations = new Set<string>();

  // 🆕 Critical hit animation
  triggerCriticalHit(element?: HTMLElement) {
    const id = `critical-${Date.now()}`;
    this.activeAnimations.add(id);

    // Screen flash
    const flash = document.createElement('div');
    flash.className = 'fixed inset-0 bg-red-500 opacity-50 pointer-events-none z-50';
    flash.style.animation = 'flash 0.3s ease-out';
    document.body.appendChild(flash);

    // Confetti burst
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#ff0000', '#ff4444', '#ff8888']
    });

    // Screen shake
    document.body.style.animation = 'shake 0.5s ease-in-out';

    setTimeout(() => {
      document.body.removeChild(flash);
      document.body.style.animation = '';
      this.activeAnimations.delete(id);
    }, 500);

    return id;
  }

  // 🆕 Boss attack animation
  triggerBossAttack(bossElement?: HTMLElement) {
    const id = `boss-attack-${Date.now()}`;
    this.activeAnimations.add(id);

    // Boss glow and shake
    if (bossElement) {
      bossElement.classList.add('animate-pulse', 'animate-bounce');
      setTimeout(() => {
        bossElement.classList.remove('animate-pulse', 'animate-bounce');
      }, 1000);
    }

    // Dark screen flash
    const flash = document.createElement('div');
    flash.className = 'fixed inset-0 bg-black opacity-30 pointer-events-none z-50';
    flash.style.animation = 'flash 0.4s ease-out';
    document.body.appendChild(flash);

    setTimeout(() => {
      document.body.removeChild(flash);
      this.activeAnimations.delete(id);
    }, 400);

    return id;
  }

  // 🆕 Gift storm animation
  triggerGiftStorm() {
    const id = `gift-storm-${Date.now()}`;
    this.activeAnimations.add(id);

    // Rainbow confetti
    const colors = ['#ff0000', '#ff8800', '#ffff00', '#00ff00', '#0088ff', '#8800ff'];
    
    const burst = () => {
      confetti({
        particleCount: 50,
        spread: 100,
        origin: { x: Math.random(), y: Math.random() * 0.5 },
        colors
      });
    };

    // Multiple bursts
    for (let i = 0; i < 10; i++) {
      setTimeout(burst, i * 200);
    }

    // Sparkle overlay
    const sparkles = document.createElement('div');
    sparkles.className = 'fixed inset-0 pointer-events-none z-40';
    sparkles.innerHTML = Array.from({ length: 20 }, () => 
      `<div class="absolute animate-ping" style="
        left: ${Math.random() * 100}%; 
        top: ${Math.random() * 100}%; 
        animation-delay: ${Math.random() * 2}s;
      ">✨</div>`
    ).join('');
    document.body.appendChild(sparkles);

    setTimeout(() => {
      document.body.removeChild(sparkles);
      this.activeAnimations.delete(id);
    }, 3000);

    return id;
  }

  // 🆕 Victory animation
  triggerVictory() {
    const id = `victory-${Date.now()}`;
    this.activeAnimations.add(id);

    // Massive confetti
    const duration = 3000;
    const animationEnd = Date.now() + duration;

    const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

    const interval: any = setInterval(() => {
      const timeLeft = animationEnd - Date.now();
      if (timeLeft <= 0) {
        clearInterval(interval);
        this.activeAnimations.delete(id);
        return;
      }

      const particleCount = 50 * (timeLeft / duration);
      confetti({
        particleCount,
        startVelocity: 30,
        spread: 360,
        origin: {
          x: randomInRange(0.1, 0.3),
          y: Math.random() - 0.2
        }
      });
      confetti({
        particleCount,
        startVelocity: 30,
        spread: 360,
        origin: {
          x: randomInRange(0.7, 0.9),
          y: Math.random() - 0.2
        }
      });
    }, 250);

    return id;
  }

  // 🆕 Combo animation
  triggerCombo(multiplier: number, element?: HTMLElement) {
    const id = `combo-${Date.now()}`;
    this.activeAnimations.add(id);

    if (element) {
      element.style.transform = 'scale(1.2)';
      element.style.transition = 'transform 0.3s ease-out';
      
      setTimeout(() => {
        element.style.transform = 'scale(1)';
      }, 300);
    }

    // Combo-specific confetti
    const colors = multiplier >= 5 ? ['#ffd700', '#ffaa00'] : ['#00ff00', '#88ff88'];
    confetti({
      particleCount: 30 * multiplier,
      spread: 60,
      origin: { y: 0.7 },
      colors
    });

    setTimeout(() => {
      this.activeAnimations.delete(id);
    }, 1000);

    return id;
  }

  // 🆕 Player highlight animation
  highlightPlayer(username: string) {
    const playerElements = document.querySelectorAll(`[data-player="${username}"]`);
    playerElements.forEach(element => {
      element.classList.add('animate-pulse', 'ring-2', 'ring-yellow-400');
      setTimeout(() => {
        element.classList.remove('animate-pulse', 'ring-2', 'ring-yellow-400');
      }, 2000);
    });
  }

  // 🆕 Health bar animation
  animateHealthBar(element: HTMLElement, fromPercent: number, toPercent: number) {
    const id = `health-${Date.now()}`;
    this.activeAnimations.add(id);

    let current = fromPercent;
    const step = (toPercent - fromPercent) / 30; // 30 frames
    
    const animate = () => {
      current += step;
      if ((step > 0 && current >= toPercent) || (step < 0 && current <= toPercent)) {
        current = toPercent;
        element.style.width = `${current}%`;
        this.activeAnimations.delete(id);
        return;
      }
      
      element.style.width = `${current}%`;
      requestAnimationFrame(animate);
    };

    animate();
    return id;
  }

  // Clean up all animations
  cleanup() {
    this.activeAnimations.clear();
  }
}

export const animationManager = new AnimationManager();

// Add CSS animations to the document
const style = document.createElement('style');
style.textContent = `
  @keyframes flash {
    0% { opacity: 0; }
    50% { opacity: 0.8; }
    100% { opacity: 0; }
  }
  
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    10%, 30%, 50%, 70%, 90% { transform: translateX(-2px); }
    20%, 40%, 60%, 80% { transform: translateX(2px); }
  }
  
  @keyframes glow {
    0%, 100% { box-shadow: 0 0 5px currentColor; }
    50% { box-shadow: 0 0 20px currentColor, 0 0 30px currentColor; }
  }
  
  .animate-glow {
    animation: glow 2s ease-in-out infinite;
  }
`;
document.head.appendChild(style);