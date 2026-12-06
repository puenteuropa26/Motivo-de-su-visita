
export class StampController {
  /**
   * @param {Object} config
   * @param {HTMLElement} config.stampBarEl
   * @param {HTMLElement} config.toggleBtnEl
   * @param {HTMLElement} config.approveBtnEl
   * @param {HTMLElement} config.denyBtnEl
   * @param {HTMLElement} config.deskEl
   * @param {import('./AudioController.js').AudioController} config.audio
   * @param {Function} config.onStamped
   */
  constructor({ stampBarEl, toggleBtnEl, approveBtnEl, denyBtnEl, deskEl, audio, onStamped }) {
    this.stampBarEl = stampBarEl;
    this.toggleBtnEl = toggleBtnEl;
    this.approveBtnEl = approveBtnEl;
    this.denyBtnEl = denyBtnEl;
    this.deskEl = deskEl;
    this.audio = audio;
    this.onStamped = onStamped;
    this.isOpen = false;
    this.isAnimating = false;

    this.bindEvents();
  }

  bindEvents() {
    this.toggleBtnEl.addEventListener('click', () => this.toggle());
    this.approveBtnEl.addEventListener('click', () => this.tryStamp('APPROVED'));
    this.denyBtnEl.addEventListener('click', () => this.tryStamp('DENIED'));
  }

  /**
   * @param {boolean} [forceState]
   */
  toggle(forceState) {
    this.isOpen = typeof forceState === 'boolean' ? forceState : !this.isOpen;
    this.stampBarEl.classList.toggle('open', this.isOpen);
    this.audio.playClick();
  }

  /**
   * @param {'APPROVED'|'DENIED'} verdict
   */
  tryStamp(verdict) {
    if (!this.isOpen || this.isAnimating) return;

    const stampBtn = verdict === 'APPROVED' ? this.approveBtnEl : this.denyBtnEl;
    this.animateStampPress(stampBtn);

    const passportEl = this.deskEl.querySelector('.doc-passport');
    if (!passportEl) {
      this.audio.playNoMatch();
      this.flashHint('No hay ningún pasaporte en el escritorio');
      return;
    }

    const visaZone = passportEl.querySelector('[data-visa-zone="true"]');
    const stampsLayer = passportEl.querySelector('[data-stamps-layer="true"]');
    if (!visaZone || !stampsLayer) return;

    const stampRect = stampBtn.getBoundingClientRect();
    const visaRect = visaZone.getBoundingClientRect();
    const passportRect = passportEl.getBoundingClientRect();


    const stampCenterX = stampRect.left + stampRect.width / 2;
    const stampCenterY = stampRect.bottom + 24;

    const withinHorizontal =
      stampCenterX >= passportRect.left - 35 && stampCenterX <= passportRect.right + 35;
    const withinVertical =
      stampCenterY >= visaRect.top - 45 && stampCenterY <= visaRect.bottom + 55;

    if (!withinHorizontal || !withinVertical) {
      this.audio.playNoMatch();
      this.flashHint('Coloque la página de VISADO del pasaporte bajo el sello');
      return;
    }

    this.audio.playStamp();


    const relX = Math.max(
      24,
      Math.min(passportEl.offsetWidth - 155, stampCenterX - passportRect.left - 70)
    );
    const relY = Math.max(
      34,
      Math.min(54, stampCenterY - passportRect.top - 50)
    );

    const ink = document.createElement('div');
    ink.className = `stamp-ink ${verdict === 'APPROVED' ? 'ink-approved' : 'ink-denied'}`;
    ink.style.left = `${relX}px`;
    ink.style.top = `${relY}px`;
    stampsLayer.appendChild(ink);

    if (this.onStamped) {
      this.onStamped(verdict);
    }
  }

  animateStampPress(btnEl) {
    this.isAnimating = true;
    btnEl.classList.add('pressing');
    setTimeout(() => {
      btnEl.classList.remove('pressing');
      this.isAnimating = false;
    }, 180);
  }

  flashHint(text) {
    const hint = this.stampBarEl.querySelector('.stamp-hint');
    if (!hint) return;
    hint.textContent = text;
    hint.classList.add('visible');
    clearTimeout(this._hintTimer);
    this._hintTimer = setTimeout(() => hint.classList.remove('visible'), 1800);
  }
}