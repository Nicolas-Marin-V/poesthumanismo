class SoundFX {
  constructor() {
    this.ctx = null;
    this.silenciado = false;
  }

  _iniciar() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  alternarSilencio() {
    this.silenciado = !this.silenciado;
    return this.silenciado;
  }

  _tono(freq, tipo = 'sine', dur = 0.1, vol = 0.06, retardo = 0) {
    if (this.silenciado) return;
    this._iniciar();
    if (!this.ctx) return;

    const ahora = this.ctx.currentTime + retardo;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = tipo;
    osc.frequency.setValueAtTime(freq, ahora);
    gain.gain.setValueAtTime(vol, ahora);
    gain.gain.exponentialRampToValueAtTime(0.0001, ahora + dur);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(ahora);
    osc.stop(ahora + dur);
  }

  clic() {
    this._tono(480, 'triangle', 0.05, 0.05);
  }

  tecla() {
    this._tono(720, 'sine', 0.025, 0.018);
  }

  moneda() {
    this._tono(880, 'sine', 0.08, 0.06, 0);
    this._tono(1174.66, 'sine', 0.14, 0.06, 0.06);
  }

  alerta() {
    this._tono(210, 'sawtooth', 0.18, 0.05, 0);
    this._tono(175, 'sawtooth', 0.22, 0.05, 0.13);
  }

  cambioMes() {
    this._tono(330, 'triangle', 0.12, 0.06, 0);
    this._tono(440, 'triangle', 0.12, 0.06, 0.1);
    this._tono(554.37, 'triangle', 0.2, 0.06, 0.2);
  }

  miau() {
    if (this.silenciado) return;
    this._iniciar();
    if (!this.ctx) return;

    const ahora = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(600, ahora);
    osc.frequency.exponentialRampToValueAtTime(850, ahora + 0.12);
    osc.frequency.exponentialRampToValueAtTime(460, ahora + 0.35);

    gain.gain.setValueAtTime(0.06, ahora);
    gain.gain.exponentialRampToValueAtTime(0.0001, ahora + 0.36);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(ahora);
    osc.stop(ahora + 0.36);
  }
}

export const soundFX = new SoundFX();