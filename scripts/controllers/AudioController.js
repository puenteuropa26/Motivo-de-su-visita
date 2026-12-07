export class AudioController {
  constructor() {
    this.muted = false;
    this.sounds = {
      click: 'assets/sounds/click.mp3',
      paper: 'assets/sounds/paper.mp3',
      stamp: 'assets/sounds/stamp.mp3',
      speaker: 'assets/sounds/speaker.mp3',
      speech: 'assets/sounds/speech.mp3',
      match: 'assets/sounds/match.mp3',
      nomatch: 'assets/sounds/nomatch.mp3',
      citation: 'assets/sounds/citation.mp3',
      scanner: 'assets/sounds/scanner.mp3',
      siren: 'assets/sounds/siren.mp3'
    };
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playSound(name) {
    if (this.muted) return;
    const path = this.sounds[name];
    if (!path) return;
    const audio = new Audio(path);
    audio.volume = 0.5;
    audio.play().catch(() => {});
  }

  playClick() {
    this.playSound('click');
  }

  playPaper() {
    this.playSound('paper');
  }

  playStamp() {
    this.playSound('stamp');
  }

  playSpeechBlip() {
    this.playSound('speech');
  }

  playMatch() {
    this.playSound('match');
  }

  playNoMatch() {
    this.playSound('nomatch');
  }

  playCitation() {
    this.playSound('citation');
  }

  playScanner() {
    this.playSound('scanner');
  }

  playSiren() {
    this.playSound('siren');
  }
}