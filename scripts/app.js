import {
  BrothelFlyerDocument,
  BulletinDocument,
  CitationDocument,
  DiplomaticAuthDocument,
  EntryPermitDocument,
  HelpNoteDocument,
  IdCardDocument,
  PassportDocument,
  SecretNoteDocument,
  VaccineCertDocument,
  WorkPassDocument
} from './types/Document.js';
import { RulebookDocument } from './types/Rulebook.js';
import { AudioController } from './controllers/AudioController.js';
import { PortraitController } from './controllers/PortraitController.js';
import { DeskController } from './controllers/DeskController.js';
import { InspectionController } from './controllers/InspectionController.js';
import { StampController } from './controllers/StampController.js';
import { DayController } from './controllers/DayController.js';
import { EconomyController } from './controllers/EconomyController.js';

const SAVE_STORAGE_KEY = 'paso_despenaperros_save_v1';

class Game {
  constructor() {
    this.rulesData = null;
    this.daysData = null;
    this.charactersData = null;
    this.dialoguesData = null;

    this.currentDay = 1;
    this.totalStats = {
      processed: 0,
      correct: 0,
      citations: 0,
      bribes: 0
    };
    this.storyFlags = {
      helpedLucia: false,
      detainedVictor: false,
      helpedElena: false,
      curroPassCount: 0
    };

    this.audio = new AudioController();
    this.portraits = new PortraitController();
    this.rulebook = null;
    this.desk = null;
    this.inspection = null;
    this.stamps = null;
    this.dayCtrl = null;
    this.economy = null;

    this.cacheDom();
  }

  cacheDom() {
    this.screens = {
      title: document.getElementById('screen-title'),
      morning: document.getElementById('screen-morning'),
      booth: document.getElementById('screen-booth'),
      night: document.getElementById('screen-night'),
      ending: document.getElementById('screen-ending')
    };

    this.els = {
      stage: document.getElementById('game-stage'),
      btnNewGame: document.getElementById('btn-new-game'),
      btnContinue: document.getElementById('btn-continue-game'),
      continueDayNum: document.getElementById('continue-day-num'),
      btnHowTo: document.getElementById('btn-how-to-play'),
      modalHowTo: document.getElementById('modal-howto'),
      btnCloseHowTo: document.getElementById('btn-close-howto'),

      morningDayLabel: document.getElementById('morning-day-label'),
      morningHeadline: document.getElementById('morning-headline'),
      morningSummary: document.getElementById('morning-summary'),
      morningDirectives: document.getElementById('morning-directives'),
      btnStartShift: document.getElementById('btn-start-shift'),

      exteriorQueue: document.getElementById('exterior-queue'),
      hudDay: document.getElementById('hud-day'),
      hudDate: document.getElementById('hud-date'),
      hudClock: document.getElementById('hud-clock'),
      hudCredits: document.getElementById('hud-credits'),
      hudQueue: document.getElementById('hud-queue'),
      hudCitations: document.getElementById('hud-citations'),
      btnMute: document.getElementById('btn-mute'),

      boothPortraitCanvas: document.getElementById('booth-portrait-canvas'),
      boothShutter: document.getElementById('booth-shutter'),
      boothTranscript: document.getElementById('booth-transcript'),
      transcriptLines: document.getElementById('transcript-lines'),
      boothReturnZone: document.getElementById('booth-return-zone'),
      btnReturnDocs: document.getElementById('btn-return-docs'),
      scaleValue: document.getElementById('scale-value'),
      btnNextTraveler: document.getElementById('btn-next-traveler'),

      btnInspect: document.getElementById('btn-inspect'),
      btnInterrogate: document.getElementById('btn-interrogate'),
      btnScan: document.getElementById('btn-scan'),
      btnFingerprint: document.getElementById('btn-fingerprint'),
      btnDetain: document.getElementById('btn-detain'),
      inspectStatusBar: document.getElementById('inspect-status-bar'),
      guardBanner: document.getElementById('guard-banner'),
      scannerModal: document.getElementById('scanner-modal'),

      deskSurface: document.getElementById('desk-surface'),
      stampBar: document.getElementById('stamp-bar'),
      btnToggleStamps: document.getElementById('btn-toggle-stamps'),
      btnStampApprove: document.getElementById('btn-stamp-approve'),
      btnStampDeny: document.getElementById('btn-stamp-deny'),

      nightDayLabel: document.getElementById('night-day-label'),
      nightLedgerRows: document.getElementById('night-ledger-rows'),
      nightFamilyRows: document.getElementById('night-family-rows'),
      btnNextDay: document.getElementById('btn-next-day'),

      endingBadge: document.getElementById('ending-badge'),
      endingTitle: document.getElementById('ending-title'),
      endingDesc: document.getElementById('ending-desc'),
      endingStats: document.getElementById('ending-stats'),
      btnRestartGame: document.getElementById('btn-restart-game')
    };
  }

  async init() {
    const [rulesRes, daysRes, charsRes, dlgRes] = await Promise.all([
      fetch('data/rules.json'),
      fetch('data/days.json'),
      fetch('data/characters.json'),
      fetch('data/dialogues.json')
    ]);

    this.rulesData = await rulesRes.json();
    this.daysData = await daysRes.json();
    this.charactersData = await charsRes.json();
    this.dialoguesData = await dlgRes.json();

    this.economy = new EconomyController(this.rulesData.economy);

    this.dayCtrl = new DayController({
      daysData: this.daysData,
      rulesData: this.rulesData,
      charactersData: this.charactersData,
      onClockTick: (timeStr, dateDisplay, queueCount) => {
        this.els.hudClock.textContent = timeStr;
        this.els.hudDate.textContent = dateDisplay;
        this.els.hudQueue.textContent = String(queueCount);
        this.renderExteriorQueue(queueCount);
      },
      onShiftEnd: () => this.handleShiftEnd()
    });

    this.inspection = new InspectionController({
      rootEl: this.screens.booth,
      inspectBtnEl: this.els.btnInspect,
      interrogateBtnEl: this.els.btnInterrogate,
      scanBtnEl: this.els.btnScan,
      fingerprintBtnEl: this.els.btnFingerprint,
      detainBtnEl: this.els.btnDetain,
      statusBarEl: this.els.inspectStatusBar,
      scannerModalEl: this.els.scannerModal,
      audio: this.audio,
      dialogues: this.dialoguesData,
      onTranscript: (lines) => {
        this.appendTranscript(lines);
        this.updateReturnButtonVisibility();
      },
      onDetain: () => this.handleDetainTraveler()
    });

    this.desk = new DeskController({
      deskEl: this.els.deskSurface,
      returnZoneEl: this.els.boothReturnZone,
      portraitController: this.portraits,
      audio: this.audio,
      isInspectMode: () => this.inspection.active,
      onDocumentReturned: () => this.handleReturnAllDocuments()
    });

    this.stamps = new StampController({
      stampBarEl: this.els.stampBar,
      toggleBtnEl: this.els.btnToggleStamps,
      approveBtnEl: this.els.btnStampApprove,
      denyBtnEl: this.els.btnStampDeny,
      deskEl: this.els.deskSurface,
      audio: this.audio,
      onStamped: (verdict) => this.handlePassportStamped(verdict)
    });

    this.bindScreenEvents();
    this.setupResponsiveStage();
    this.checkSavedProgress();
  }

  setupResponsiveStage() {
    const resize = () => {
      const vw = window.innerWidth - 16;
      const vh = window.innerHeight - 16;
      const scale = Math.min(1, vw / 1140, vh / 640);
      this.els.stage.style.transform = `scale(${scale})`;
    };
    window.addEventListener('resize', resize);
    resize();
  }

  bindScreenEvents() {
    this.els.btnNewGame.addEventListener('click', () => {
      this.audio.playClick();
      this.startNewCampaign();
    });

    this.els.btnContinue.addEventListener('click', () => {
      this.audio.playClick();
      this.loadSavedCampaign();
    });

    this.els.btnHowTo.addEventListener('click', () => {
      this.audio.playClick();
      this.els.modalHowTo.classList.remove('hidden');
    });

    this.els.btnCloseHowTo.addEventListener('click', () => {
      this.audio.playClick();
      this.els.modalHowTo.classList.add('hidden');
    });

    this.els.btnStartShift.addEventListener('click', () => {
      this.audio.playClick();
      this.beginDayShift(this.currentDay);
    });

    this.els.btnNextTraveler.addEventListener('click', () => {
      this.callNextTraveler();
    });

    this.els.btnReturnDocs.addEventListener('click', () => {
      this.audio.playPaper();
      this.handleReturnAllDocuments();
    });

    this.els.btnMute.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.els.btnMute.textContent = muted ? '🔇' : '🔊';
    });

    this.els.btnNextDay.addEventListener('click', () => {
      this.audio.playClick();
      this.finalizeNightAndProceed();
    });

    this.els.btnRestartGame.addEventListener('click', () => {
      this.audio.playClick();
      this.clearSave();
      this.showScreen('title');
      this.checkSavedProgress();
    });
  }

  showScreen(name) {
    Object.values(this.screens).forEach((s) => s.classList.remove('active'));
    if (this.screens[name]) {
      this.screens[name].classList.add('active');
    }
  }

  startNewCampaign() {
    this.clearSave();
    this.currentDay = 1;
    this.totalStats = { processed: 0, correct: 0, citations: 0, bribes: 0 };
    this.storyFlags = {
      helpedLucia: false,
      detainedVictor: false,
      helpedElena: false,
      curroPassCount: 0
    };
    this.economy.reset();
    this.showMorningNewspaper(this.currentDay);
  }

  showMorningNewspaper(dayNumber) {
    const dayCfg = this.daysData.days.find((d) => d.day === dayNumber);
    if (!dayCfg) return;

    this.els.morningDayLabel.textContent = `DÍA ${dayCfg.day} — ${dayCfg.dateDisplay}`;
    this.els.morningHeadline.textContent = dayCfg.headline;
    this.els.morningSummary.textContent = dayCfg.newsSummary;
    this.els.morningDirectives.innerHTML = dayCfg.bulletinDirectives
      .map((line) => `<li>${line}</li>`)
      .join('');
    this.showScreen('morning');
  }

  beginDayShift(dayNumber) {
    const dayCfg = this.dayCtrl.startDay(dayNumber);
    this.showScreen('booth');

    if (!this.rulebook) {
      this.rulebook = new RulebookDocument({
        rulesConfig: this.rulesData,
        dayConfig: dayCfg
      });
      this.desk.addDocument(this.rulebook);
    } else {
      this.rulebook.setDayConfig(dayCfg);
      this.desk.clearAllExceptRulebook();
    }

    const bulletin = new BulletinDocument({ dayConfig: dayCfg, x: 14, y: 18 });
    this.desk.addDocument(bulletin);

    this.els.hudDay.textContent = `DÍA ${dayCfg.day}`;
    this.els.hudDate.textContent = dayCfg.dateDisplay;
    this.els.hudDate.dataset.inspectLabel = `Fecha de hoy: ${dayCfg.dateDisplay}`;
    this.els.hudCredits.textContent = String(this.economy.credits);
    this.els.hudCitations.textContent = String(this.dayCtrl.stats.citations);

    this.closeBoothWindow();
    this.inspection.setTraveler(null, dayCfg.rules);
    this.stamps.toggle(false);

    if (dayNumber === 1) {
      this.showGuardMessage(this.dialoguesData.guardComments.welcome);
    } else {
      this.els.guardBanner.classList.add('hidden');
    }
  }

  callNextTraveler() {
    if (this.dayCtrl.currentTraveler) return;
    const traveler = this.dayCtrl.callNextTraveler();
    if (!traveler) return;

    this.els.boothShutter.classList.add('open');
    this.els.scaleValue.textContent = `${traveler.actualWeightKg} kg`;
    this.els.scaleValue.parentElement.dataset.inspectLabel = `Báscula: ${traveler.actualWeightKg} kg`;

    const verticalShiftPx = Math.max(-22, Math.min(42, Math.round((180 - traveler.actualHeightCm) * 1.4)));
    this.portraits.drawPortrait(this.els.boothPortraitCanvas, traveler.portrait, {
      verticalShiftPx
    });

    this.els.transcriptLines.innerHTML = '';
    this.appendTranscript([
      { speaker: traveler.alias || traveler.name, text: traveler.greeting }
    ]);
    this.audio.playSpeechBlip(traveler.gender === 'F');

    this.spawnTravelerDocuments(traveler);
    this.inspection.setTraveler(traveler, this.dayCtrl.currentDayConfig.rules);
    this.updateReturnButtonVisibility();
  }

  spawnTravelerDocuments(traveler) {
    const rules = this.dayCtrl.currentDayConfig.rules;
    const regionDef = this.rulesData.regions.find((r) => r.id === traveler.region);

    if (!traveler.noPassport) {
      const passport = new PassportDocument({
        traveler,
        regionDef,
        x: 205,
        y: 18
      });
      this.desk.addDocument(passport);
    }

    if (rules.requireIdCard && traveler.region === 'ANDALUCIA' && !traveler.missingIdCard) {
      const idCard = new IdCardDocument({ traveler, x: 118, y: 242 });
      this.desk.addDocument(idCard);
    }

    if (rules.requireEntryPermit && traveler.region !== 'ANDALUCIA') {
      if (traveler.isDiplomat) {
        const diplo = new DiplomaticAuthDocument({ traveler, regionDef, x: 220, y: 24 });
        this.desk.addDocument(diplo);
      } else if (!traveler.missingPermit) {
        const permit = new EntryPermitDocument({ traveler, x: 220, y: 24 });
        this.desk.addDocument(permit);
      }
    }

    if (
      rules.requireWorkPass &&
      traveler.region !== 'ANDALUCIA' &&
      traveler.purpose === 'Trabajo' &&
      !traveler.missingWorkPass
    ) {
      const workPass = new WorkPassDocument({ traveler, x: 340, y: 80 });
      this.desk.addDocument(workPass);
    }

    if (rules.requireVaccine && !traveler.missingVaccine && !traveler.noPassport) {
      const vaccine = new VaccineCertDocument({ traveler, x: 310, y: 36 });
      this.desk.addDocument(vaccine);
    }

    if (traveler.secretNote) {
      const note = new SecretNoteDocument({ noteData: traveler.secretNote, x: 290, y: 45 });
      this.desk.addDocument(note);
    }
     if (traveler.helpNote) {
   const helpDoc = new HelpNoteDocument({ x: 310, y: 40 });
   this.desk.addDocument(helpDoc);
 }

 if (traveler.brothelFlyer) {
   const flyerDoc = new BrothelFlyerDocument({ x: 310, y: 60 });
   this.desk.addDocument(flyerDoc);
 }
  }

  handlePassportStamped(verdict) {
    const t = this.dayCtrl.currentTraveler;
    if (!t) return;
    t.stampedVerdict = verdict;
    this.updateReturnButtonVisibility();
  }

  updateReturnButtonVisibility() {
    const t = this.dayCtrl.currentTraveler;
    if (!t) {
      this.els.btnReturnDocs.classList.add('hidden');
      return;
    }

    if (t.noPassport) {
      const interrogatedMissing = t.interrogatedTypes.has('missing_doc');
      this.els.btnReturnDocs.classList.toggle('hidden', !interrogatedMissing);
      this.els.btnReturnDocs.querySelector('span').textContent = 'DESPEDIR (SIN PASAPORTE)';
      return;
    }

    this.els.btnReturnDocs.querySelector('span').textContent = 'ENTREGAR';
    this.els.btnReturnDocs.classList.toggle('hidden', !t.stampedVerdict);
  }

  handleReturnAllDocuments() {
    const t = this.dayCtrl.currentTraveler;
    if (!t) return;

    if (t.noPassport) {
      if (!t.interrogatedTypes.has('missing_doc')) return;
      this.completeTravelerOutcome(t, 'DENIED');
      return;
    }

    if (!t.stampedVerdict) {
      this.inspection.setStatus('Sella el pasaporte (APROBADO o DENEGADO) antes de devolverlo.', 'alert');
      this.audio.playNoMatch();
      return;
    }

    this.completeTravelerOutcome(t, t.stampedVerdict);
  }

  handleDetainTraveler() {
    const t = this.dayCtrl.currentTraveler;
    if (!t) return;
    this.showGuardMessage(
      t.hasContraband
        ? this.dialoguesData.guardComments.contraband
        : this.dialoguesData.guardComments.detain
    );
    this.completeTravelerOutcome(t, 'DETAINED');
  }

  completeTravelerOutcome(traveler, action) {
    this.recordStoryOutcome(traveler, action);

    const outcome = this.dayCtrl.finishCurrentTraveler(action);
    this.desk.clearTravelerDocuments();
    this.inspection.setTraveler(null, this.dayCtrl.currentDayConfig.rules);
    this.closeBoothWindow();

    if (!outcome.correct && outcome.citationMessage) {
      this.audio.playCitation();
      const citation = new CitationDocument({
        message: outcome.citationMessage,
        penalty: outcome.fine,
        index: this.dayCtrl.stats.citations,
        x: 34,
        y: 255
      });
      this.desk.addDocument(citation);
    }

    const displayCredits =
      this.economy.credits +
      this.dayCtrl.stats.correct * this.rulesData.economy.salaryPerCorrect +
      this.dayCtrl.stats.bribes -
      this.dayCtrl.stats.penalties;
    this.els.hudCredits.textContent = String(displayCredits);
    this.els.hudCitations.textContent = String(this.dayCtrl.stats.citations);

    if (traveler.storyTag === 'pepino_mesa' && (action === 'DENIED' || action === 'DETAINED')) {
   this.showGuardMessage('Cabo Morales: ¡Bien hecho! Hemos protegido a esas chicas de "La Pepino".');
 }
  }

  recordStoryOutcome(traveler, action) {
    if (traveler.storyTag === 'tartessos_lucia' && action === 'APPROVED') {
      this.storyFlags.helpedLucia = true;
      this.showGuardMessage('Lucía Vega susurra: "La Red Tartessos no olvida. Aquí tienes 15 créditos."');
    }
    if (traveler.storyTag === 'tartessos_victor' && (action === 'DENIED' || action === 'DETAINED')) {
      this.storyFlags.detainedVictor = true;
    }
    if (traveler.storyTag === 'couple_elena' && action === 'APPROVED') {
      this.storyFlags.helpedElena = true;
    }
    if (
      (traveler.storyTag === 'curro_1' || traveler.storyTag === 'curro_2') &&
      action === 'DENIED'
    ) {
      this.storyFlags.curroPassCount += 1;
    }
    if (traveler.storyTag === 'curro_5' && action === 'APPROVED') {
      this.storyFlags.curroPassCount += 1;
    }
  }

  closeBoothWindow() {
    this.els.boothShutter.classList.remove('open');
    this.els.boothTranscript.classList.add('hidden');
    this.els.btnReturnDocs.classList.add('hidden');
    this.els.scaleValue.textContent = '--';
    const ctx = this.els.boothPortraitCanvas.getContext('2d');
    ctx.clearRect(0, 0, this.els.boothPortraitCanvas.width, this.els.boothPortraitCanvas.height);
  }

  appendTranscript(lines) {
    this.els.boothTranscript.classList.remove('hidden');
    lines.forEach((line) => {
      const row = document.createElement('div');
      row.className = 'transcript-line';
      row.innerHTML = `<strong>${line.speaker}:</strong> ${line.text}`;
      this.els.transcriptLines.appendChild(row);
    });
    this.els.boothTranscript.scrollTop = this.els.boothTranscript.scrollHeight;
  }

  showGuardMessage(text) {
    this.els.guardBanner.textContent = text;
    this.els.guardBanner.classList.remove('hidden');
    clearTimeout(this._guardTimer);
    this._guardTimer = setTimeout(() => {
      this.els.guardBanner.classList.add('hidden');
    }, 5500);
  }

  renderExteriorQueue(count) {
    this.els.exteriorQueue.innerHTML = '';
    const visible = Math.min(8, count + (this.dayCtrl.currentTraveler ? 1 : 0));
    for (let i = 0; i < visible; i += 1) {
      const person = document.createElement('div');
      person.className = `queue-person ${i === 0 ? 'front' : ''}`;
      this.els.exteriorQueue.appendChild(person);
    }
  }

  handleShiftEnd() {
    this.dayCtrl.stopClock();
    this.audio.playSiren();
    this.totalStats.processed += this.dayCtrl.stats.processed;
    this.totalStats.correct += this.dayCtrl.stats.correct;
    this.totalStats.citations += this.dayCtrl.stats.citations;
    this.totalStats.bribes += this.dayCtrl.stats.bribes;

    this.els.nightDayLabel.textContent = `DÍA ${this.currentDay}`;
    this.renderNightLedger();
    this.showScreen('night');
  }

  renderNightLedger() {
    const summary = this.economy.computeNightSummary(this.dayCtrl.stats);
    const alloc = this.economy.allocations;

    this.els.nightLedgerRows.innerHTML = `
      <div class="ledger-row"><span>Ahorros anteriores</span><span>${summary.previousCredits} cr</span></div>
      <div class="ledger-row"><span>Sueldo (${this.dayCtrl.stats.correct} trámites correctos)</span><span>+${summary.salary} cr</span></div>
      ${summary.bribes > 0 ? `<div class="ledger-row"><span>Sobornos / Gratificación</span><span>+${summary.bribes} cr</span></div>` : ''}
      <div class="ledger-row"><span>Sanciones por multas</span><span>-${summary.penalties} cr</span></div>
      <div class="ledger-row"><span>Alquiler vivienda (obligatorio)</span><span>-${summary.rent} cr</span></div>
      <div class="ledger-row">
        <label class="expense-toggle">
          <input type="checkbox" id="chk-food" ${alloc.food ? 'checked' : ''} />
          <span>Comida familiar</span>
        </label>
        <span>-${summary.foodCost} cr</span>
      </div>
      <div class="ledger-row">
        <label class="expense-toggle">
          <input type="checkbox" id="chk-heat" ${alloc.heat ? 'checked' : ''} />
          <span>Calefacción</span>
        </label>
        <span>-${summary.heatCost} cr</span>
      </div>
      ${summary.medicineCost > 0 ? `
      <div class="ledger-row">
        <label class="expense-toggle">
          <input type="checkbox" id="chk-medicine" ${alloc.medicine ? 'checked' : ''} />
          <span>Medicina (familiar enfermo)</span>
        </label>
        <span>-${summary.medicineCost} cr</span>
      </div>` : ''}
      <div class="ledger-row total ${summary.projectedBalance < 0 ? 'negative' : 'positive'}">
        <span>SALDO FINAL</span>
        <span>${summary.projectedBalance} cr</span>
      </div>
    `;

    this.els.nightFamilyRows.innerHTML = this.economy.family
      .map(
        (m) => `
        <div class="family-row">
          <div><strong>${m.name}</strong> <small>(${m.relation})</small></div>
          <span class="family-status-pill ${m.getStatusSeverity()}">${m.getStatusLabel()}</span>
        </div>`
      )
      .join('');

    const chkFood = document.getElementById('chk-food');
    const chkHeat = document.getElementById('chk-heat');
    const chkMed = document.getElementById('chk-medicine');

    if (chkFood) {
      chkFood.addEventListener('change', (e) => {
        this.economy.allocations.food = e.target.checked;
        this.audio.playClick();
        this.renderNightLedger();
      });
    }
    if (chkHeat) {
      chkHeat.addEventListener('change', (e) => {
        this.economy.allocations.heat = e.target.checked;
        this.audio.playClick();
        this.renderNightLedger();
      });
    }
    if (chkMed) {
      chkMed.addEventListener('change', (e) => {
        this.economy.allocations.medicine = e.target.checked;
        this.audio.playClick();
        this.renderNightLedger();
      });
    }
  }

  finalizeNightAndProceed() {
    const nightResult = this.economy.commitNight(this.dayCtrl.stats);

    if (nightResult.bankrupt) {
      this.showEnding({
        victory: false,
        badge: 'DERROTA — BANCARROTA',
        title: 'DESAHUCIADO POR DEUDAS',
        desc: 'Terminaste el turno con saldo negativo. El Ministerio embargó tu vivienda de Despeñaperros y fuiste apartado del servicio fronterizo.'
      });
      return;
    }

    if (nightResult.allDead) {
      this.showEnding({
        victory: false,
        badge: 'DERROTA — TRAGEDIA FAMILIAR',
        title: 'SOLO EN LA FRONTERA',
        desc: 'Ningún miembro de tu familia sobrevivió al invierno de 1986. Sin nadie por quien luchar, abandonaste la cabina al amanecer.'
      });
      return;
    }

    if (this.currentDay >= this.daysData.days.length) {
      this.evaluateCampaignEnding();
      return;
    }

    this.currentDay += 1;
    this.saveCampaign();
    this.showMorningNewspaper(this.currentDay);
  }

  evaluateCampaignEnding() {
    const { helpedLucia, detainedVictor, curroPassCount } = this.storyFlags;
    const citations = this.totalStats.citations;

    if (helpedLucia && detainedVictor) {
      this.showEnding({
        victory: true,
        badge: 'VICTORIA — ALZAMIENTO DE TARTESSOS',
        title: 'EL NUEVO AMANECER DE ANDALUCÍA',
        desc: 'Gracias a tu ayuda dejando pasar a Lucía Vega y deteniendo al agente Víctor Sáenz, la Red Tartessos tomó el Paso de Despeñaperros sin derramamiento de sangre. Tu familia está a salvo y la frontera se abre.'
      });
      return;
    }

    if (helpedLucia && !detainedVictor) {
      this.showEnding({
        victory: false,
        badge: 'DERROTA — AUDITORÍA DEL MDA',
        title: 'DETENIDO POR DON RAMIRO',
        desc: 'Durante la auditoría del Día 5, Don Ramiro descubrió que dejaste pasar sin permiso a Lucía Vega tras recibir 15 créditos de la Red Tartessos. Fuiste arrestado por alta traición.'
      });
      return;
    }

    if (citations >= 7) {
      this.showEnding({
        victory: false,
        badge: 'DERROTA — EXPEDIENTE DEFICIENTE',
        title: 'CESADO POR NEGLIGENCIA',
        desc: `Acumulaste ${citations} amonestaciones en 5 días. Don Ramiro consideró tu desempeño indigno del Paso de Despeñaperros y ordenó tu relevo inmediato.`
      });
      return;
    }

    const curroExtra =
      curroPassCount >= 3
        ? ' Además, Curro "El Guasa" cumplió su promesa y os invitó a unos molletes en Sevilla.'
        : '';

    this.showEnding({
      victory: true,
      badge: 'VICTORIA — INSPECTOR EJEMPLAR',
      title: 'GLORIA A ANDALUCÍA',
      desc: `Superaste los 5 días del Paso de Despeñaperros con rigor burocrático, manteniendo a tu familia viva y superando la auditoría de Don Ramiro.${curroExtra}`
    });
  }

  showEnding({ victory, badge, title, desc }) {
    this.clearSave();
    this.els.endingBadge.textContent = badge;
    this.els.endingBadge.className = `ending-badge ${victory ? 'victory' : 'defeat'}`;
    this.els.endingTitle.textContent = title;
    this.els.endingDesc.textContent = desc;

    const living = this.economy.livingMembersCount();
    this.els.endingStats.innerHTML = `
      <div><strong>Viajeros procesados:</strong> ${this.totalStats.processed}</div>
      <div><strong>Trámites correctos:</strong> ${this.totalStats.correct}</div>
      <div><strong>Amonestaciones totales:</strong> ${this.totalStats.citations}</div>
      <div><strong>Créditos finales:</strong> ${this.economy.credits} cr</div>
      <div><strong>Familiares vivos:</strong> ${living} / ${this.economy.family.length}</div>
      <div><strong>Red Tartessos:</strong> ${this.storyFlags.helpedLucia ? 'Colaborador' : 'Leal al MDA'}</div>
    `;
    this.showScreen('ending');
  }

  saveCampaign() {
    const payload = {
      currentDay: this.currentDay,
      credits: this.economy.credits,
      family: this.economy.family.map((m) => ({
        id: m.id,
        isHungry: m.isHungry,
        isCold: m.isCold,
        isSick: m.isSick,
        isDead: m.isDead
      })),
      totalStats: this.totalStats,
      storyFlags: this.storyFlags
    };
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
  }

  loadSavedCampaign() {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) {
      this.startNewCampaign();
      return;
    }
    try {
      const data = JSON.parse(raw);
      this.currentDay = data.currentDay || 1;
      this.economy.reset();
      this.economy.credits = data.credits ?? this.rulesData.economy.startingCredits;
      if (Array.isArray(data.family)) {
        data.family.forEach((savedMember) => {
          const target = this.economy.family.find((m) => m.id === savedMember.id);
          if (target) target.restore(savedMember);
        });
      }
      this.totalStats = data.totalStats || this.totalStats;
      this.storyFlags = data.storyFlags || this.storyFlags;
      this.showMorningNewspaper(this.currentDay);
    } catch {
      this.startNewCampaign();
    }
  }

  checkSavedProgress() {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) {
      this.els.btnContinue.classList.add('hidden');
      return;
    }
    try {
      const data = JSON.parse(raw);
      this.els.continueDayNum.textContent = String(data.currentDay || 1);
      this.els.btnContinue.classList.remove('hidden');
    } catch {
      this.els.btnContinue.classList.add('hidden');
    }
  }

  clearSave() {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const game = new Game();
  game.init().catch((err) => {
    console.error('Failed to initialize game:', err);
  });
});