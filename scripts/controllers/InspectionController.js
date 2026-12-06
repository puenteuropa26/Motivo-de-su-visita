export class InspectionController {
  constructor({
    rootEl,
    inspectBtnEl,
    interrogateBtnEl,
    scanBtnEl,
    fingerprintBtnEl,
    detainBtnEl,
    statusBarEl,
    scannerModalEl,
    audio,
    dialogues,
    onTranscript,
    onDetain
  }) {
    this.rootEl = rootEl;
    this.inspectBtnEl = inspectBtnEl;
    this.interrogateBtnEl = interrogateBtnEl;
    this.scanBtnEl = scanBtnEl;
    this.fingerprintBtnEl = fingerprintBtnEl;
    this.detainBtnEl = detainBtnEl;
    this.statusBarEl = statusBarEl;
    this.scannerModalEl = scannerModalEl;
    this.audio = audio;
    this.dialogues = dialogues;
    this.onTranscript = onTranscript;
    this.onDetain = onDetain;

    this.active = false;
    this.firstSelection = null;
    this.currentTraveler = null;
    this.currentDayRules = null;
    this.lastMatchedDiscrepancy = null;

    this.bindEvents();
  }

  bindEvents() {
    this.inspectBtnEl.addEventListener('click', () => this.toggleInspectMode());
    this.interrogateBtnEl.addEventListener('click', () => this.interrogate());
    this.scanBtnEl.addEventListener('click', () => this.openBodyScanner());
    this.fingerprintBtnEl.addEventListener('click', () => this.openFingerprintCheck());
    this.detainBtnEl.addEventListener('click', () => this.detain());

    this.rootEl.addEventListener('click', (ev) => {
      if (!this.active) return;
      const target = ev.target.closest('[data-inspect-key]');
      if (!target) return;
      ev.stopPropagation();
      this.handleTokenClick(target);
    });

    window.addEventListener('keydown', (ev) => {
      if (ev.code === 'Space' && this.currentTraveler) {
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        ev.preventDefault();
        this.toggleInspectMode();
      }
    });

    this.scannerModalEl.addEventListener('click', (ev) => {
      if (ev.target.closest('[data-close-modal="true"]')) {
        this.audio.playClick();
        this.scannerModalEl.classList.add('hidden');
      }
    });
  }

  setTraveler(traveler, dayRules) {
    this.currentTraveler = traveler;
    this.currentDayRules = dayRules;
    this.lastMatchedDiscrepancy = null;
    this.clearSelection();
    this.toggleInspectMode(false);
    this.scannerModalEl.classList.add('hidden');
    this.updateActionButtons();
  }

  toggleInspectMode(force) {
    if (!this.currentTraveler && force !== false) return;
    this.active = typeof force === 'boolean' ? force : !this.active;
    this.rootEl.classList.toggle('inspect-mode', this.active);
    this.inspectBtnEl.classList.toggle('active', this.active);
    if (!this.active) {
      this.clearSelection();
      this.setStatus('');
    } else {
      this.audio.playClick();
      this.setStatus('MODO INSPECCIÓN: Haz clic en dos datos para compararlos');
    }
  }

  clearSelection() {
    if (this.firstSelection?.element) {
      this.firstSelection.element.classList.remove('inspect-selected');
    }
    this.firstSelection = null;
  }

  handleTokenClick(element) {
    const key = element.dataset.inspectKey;
    const label = element.dataset.inspectLabel || key;
    this.audio.playClick();

    if (!this.firstSelection) {
      this.firstSelection = { key, label, element };
      element.classList.add('inspect-selected');
      this.setStatus(`1/2: ${label} → selecciona el segundo dato`);
      return;
    }

    if (this.firstSelection.element === element) {
      this.clearSelection();
      this.setStatus('MODO INSPECCIÓN: Selección reiniciada');
      return;
    }

    const first = this.firstSelection;
    this.clearSelection();
    this.evaluatePair(first, { key, label, element });
  }

  evaluatePair(first, second) {
    if (!this.currentTraveler) return;

    const match = this.currentTraveler.discrepancies.find((d) =>
      d.matchesKeys(first.key, second.key)
    );

    if (match) {
      match.isHighlighted = true;
      this.lastMatchedDiscrepancy = match;
      this.audio.playMatch();
      const extraHint =
        match.type === 'missing_doc'
          ? ' Pulsa INTERROGAR para despedirlo.'
          : '';
      this.setStatus(`¡DISCREPANCIA DETECTADA! ${match.description}${extraHint}`, 'alert');
      this.toggleInspectMode(false);
      this.updateActionButtons();
      return;
    }

    this.audio.playNoMatch();
    this.setStatus(`Sin discrepancia entre "${first.label}" y "${second.label}".`, 'ok');
  }

  interrogate() {
    if (!this.currentTraveler || !this.lastMatchedDiscrepancy) return;
    const disc = this.lastMatchedDiscrepancy;
    this.currentTraveler.interrogatedTypes.add(disc.type);
    this.audio.playSpeechBlip(this.currentTraveler.gender === 'F');

    const script = this.dialogues.interrogations[disc.type] || {
      inspector: `Detecto una irregularidad: ${disc.description}`,
      traveler: 'No sé qué ha podido pasar, señor inspector.'
    };

    if (this.onTranscript) {
      this.onTranscript([
        { speaker: 'Inspector', text: script.inspector },
        { speaker: this.currentTraveler.alias || this.currentTraveler.name, text: script.traveler }
      ]);
    }

    this.updateActionButtons();
  }

  openBodyScanner() {
    if (!this.currentTraveler || !this.currentDayRules?.allowScanner) return;
    this.currentTraveler.isScanned = true;
    this.audio.playScanner();

    const t = this.currentTraveler;
    const bodyImg = t.gender === 'F' ? 'BodyF0.png' : 'BodyM0.png';
    const contrabandHtml = t.hasContraband
      ? `
        <div class="scanner-contra-alert">
          <img src="assets/images/general/faces/Contra-Gun0.png" alt="Contrabando" />
          <div class="contra-label"
               data-inspect-key="scanner:contraband"
               data-inspect-label="Objeto oculto detectado">
            ¡OBJETO SOSPECHOSO DETECTADO!<br>${t.hasContraband}
          </div>
        </div>
      `
      : '<div class="scanner-clean">ESCANEO LIMPIO — SIN OBJETOS OCULTOS</div>';

    const content = this.scannerModalEl.querySelector('.scanner-modal-body');
    content.innerHTML = `
      <div class="scanner-title">ESCÁNER CORPORAL DE CABINA</div>
      <div class="scanner-stage">
        <img class="scanner-body-img" src="assets/images/general/faces/${bodyImg}" alt="Escáner" />
        ${contrabandHtml}
      </div>
      <div class="scanner-meta">Peso real registrado: ${t.actualWeightKg} kg</div>
      <button type="button" class="retro-btn" data-close-modal="true">CERRAR ESCÁNER</button>
    `;

    this.scannerModalEl.classList.remove('hidden');

    if (t.hasContraband) {
      const contrabandDisc = t.discrepancies.find((d) => d.type === 'contraband');
      if (contrabandDisc) {
        contrabandDisc.isHighlighted = true;
        this.lastMatchedDiscrepancy = contrabandDisc;
        this.setStatus('¡CONTRABANDO DETECTADO! Puede DETENER al viajero.', 'alert');
      }
    }

    this.updateActionButtons();
  }

  openFingerprintCheck() {
    if (!this.currentTraveler || !this.currentDayRules?.allowFingerprint) return;
    this.currentTraveler.isFingerprinted = true;
    this.audio.playClick();

    const t = this.currentTraveler;
    const matchText = t.mismatchedPhoto
      ? 'HUELLA NO COINCIDE CON ARCHIVO — IDENTIDAD SOSPECHOSA'
      : 'HUELLA VERIFICADA CON REGISTRO';

    const content = this.scannerModalEl.querySelector('.scanner-modal-body');
    content.innerHTML = `
      <div class="scanner-title">REGISTRO DACTILAR</div>
      <div class="fingerprint-panel">
        <img src="assets/images/es/papers/FingerprintsInner.png" alt="Registro de huellas" />
        <div class="fp-status ${t.mismatchedPhoto ? 'fp-fail' : 'fp-ok'}">${matchText}</div>
      </div>
      <button type="button" class="retro-btn" data-close-modal="true">CERRAR</button>
    `;
    this.scannerModalEl.classList.remove('hidden');
  }

  detain() {
    if (!this.currentTraveler || !this.currentTraveler.canBeDetained()) return;
    this.audio.playSpeaker();
    if (this.onDetain) {
      this.onDetain();
    }
  }

  updateActionButtons() {
    const t = this.currentTraveler;
    const r = this.currentDayRules || {};

    this.inspectBtnEl.disabled = !t;
    this.interrogateBtnEl.disabled = !t || !this.lastMatchedDiscrepancy;
    this.scanBtnEl.disabled = !t || !r.allowScanner;
    this.fingerprintBtnEl.disabled = !t || !r.allowFingerprint;
    this.detainBtnEl.disabled = !t || !r.allowDetain || !t.canBeDetained();
  }

  setStatus(text, tone = '') {
    this.statusBarEl.textContent = text;
    this.statusBarEl.className = `inspect-status-bar ${tone}`;
  }
}