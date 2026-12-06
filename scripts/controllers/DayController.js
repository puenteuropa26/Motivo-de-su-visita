import { Traveler } from '../types/Traveler.js';

export class DayController {
  constructor({ daysData, rulesData, charactersData, onClockTick, onShiftEnd }) {
    this.daysData = daysData;
    this.rulesData = rulesData;
    this.charactersData = charactersData;
    this.onClockTick = onClockTick;
    this.onShiftEnd = onShiftEnd;

    this.currentDayConfig = null;
    this.queue = [];
    this.currentTraveler = null;
    this.elapsedSeconds = 0;
    this.clockInterval = null;
    this.shiftEnded = false;

    this.stats = {
      processed: 0,
      correct: 0,
      citations: 0,
      penalties: 0,
      bribes: 0
    };
  }

  startDay(dayNumber) {
    const dayCfg = this.daysData.days.find((d) => d.day === dayNumber) || this.daysData.days[0];
    this.currentDayConfig = dayCfg;
    this.queue = dayCfg.queue.map((entry) => this.buildTravelerFromQueueEntry(entry, dayCfg));
    this.currentTraveler = null;
    this.elapsedSeconds = 0;
    this.shiftEnded = false;
    this.stats = {
      processed: 0,
      correct: 0,
      citations: 0,
      penalties: 0,
      bribes: 0
    };

    this.startClock();
    return dayCfg;
  }

  startClock() {
    this.stopClock();
    this.emitClock();
    this.clockInterval = setInterval(() => {
      this.elapsedSeconds += 1;
      this.emitClock();
      if (this.elapsedSeconds >= this.currentDayConfig.shiftDurationSeconds) {
        this.shiftEnded = true;
        this.stopClock();
        if (!this.currentTraveler && this.onShiftEnd) {
          this.onShiftEnd();
        }
      }
    }, 1000);
  }

  stopClock() {
    if (this.clockInterval) {
      clearInterval(this.clockInterval);
      this.clockInterval = null;
    }
  }

  emitClock() {
    if (!this.onClockTick || !this.currentDayConfig) return;
    const total = this.currentDayConfig.shiftDurationSeconds;
    const progress = Math.min(1, this.elapsedSeconds / total);
    const totalMinutes = Math.floor(progress * 9 * 60);
    const hour = 9 + Math.floor(totalMinutes / 60);
    const min = Math.floor((totalMinutes % 60) / 5) * 5;
    const timeStr = `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
    this.onClockTick(timeStr, this.currentDayConfig.dateDisplay, this.queue.length);
  }

  callNextTraveler() {
    if (this.currentTraveler) return this.currentTraveler;
    if (this.queue.length === 0 || this.shiftEnded) {
      this.stopClock();
      if (this.onShiftEnd) this.onShiftEnd();
      return null;
    }
    this.currentTraveler = this.queue.shift();
    this.emitClock();
    return this.currentTraveler;
  }

  finishCurrentTraveler(action) {
    if (!this.currentTraveler) {
      return { correct: true, citationMessage: null, fine: 0 };
    }

    const result = this.currentTraveler.evaluateDecision(action);
    this.stats.processed += 1;

    let fine = 0;
    if (result.correct) {
      this.stats.correct += 1;
    } else {
      this.stats.citations += 1;
      if (this.stats.citations > this.rulesData.economy.freeCitationsPerDay) {
        fine = this.rulesData.economy.citationPenalty;
        this.stats.penalties += fine;
      }
    }

    if (action === 'APPROVED' && this.currentTraveler.bribeAmount > 0) {
      this.stats.bribes += this.currentTraveler.bribeAmount;
    }

    this.currentTraveler = null;

    if (this.queue.length === 0 || this.shiftEnded) {
      this.stopClock();
      setTimeout(() => {
        if (this.onShiftEnd) this.onShiftEnd();
      }, 950);
    }

    return {
      correct: result.correct,
      citationMessage: result.citationMessage,
      fine
    };
  }

  buildTravelerFromQueueEntry(entry, dayCfg) {
    if (entry.type === 'scripted') {
      const charData = this.charactersData.scripted[entry.id];
      return new Traveler({ ...charData, id: entry.id }, dayCfg, this.rulesData);
    }

    const pools = this.charactersData.pools;
    const gender = Math.random() < 0.5 ? 'M' : 'F';
    const firstNames = gender === 'M' ? pools.maleNames : pools.femaleNames;
    const firstName = this.pickRandom(firstNames);
    const lastName = this.pickRandom(pools.lastNames);
    const fullName = `${firstName} ${lastName}`;

    const portraitPool = gender === 'M' ? pools.malePortraits : pools.femalePortraits;
    const portrait = this.pickRandom(portraitPool);
    let passportPortrait = portrait;
    let mismatchedPhoto = false;

    const regionId = entry.forceRegion || this.pickRandom(this.rulesData.regions).id;
    const regionDef = this.rulesData.regions.find((r) => r.id === regionId);
    let city = this.pickRandom(regionDef.cities);

    const heightCm = 158 + Math.floor(Math.random() * 28);
    let actualHeightCm = heightCm;
    const weightKg = 56 + Math.floor(Math.random() * 34);
    let actualWeightKg = weightKg;

    const birthYear = 40 + Math.floor(Math.random() * 27);
    const birthDay = String(1 + Math.floor(Math.random() * 28)).padStart(2, '0');
    const birthMonth = String(1 + Math.floor(Math.random() * 12)).padStart(2, '0');
    const birthDate = `${birthDay}.${birthMonth}.${birthYear}`;

    const passportPrefix = regionId.slice(0, 2);
    const passportNumber = `${passportPrefix}-${10000 + Math.floor(Math.random() * 89999)}`;

    let expiryDate = '18.09.89';
    let expiryIso = '1989-09-18';
    let permitPassportNumber = passportNumber;
    let missingPermit = false;
    let missingWorkPass = false;
    let missingVaccine = false;
    let purpose = this.pickRandom(pools.purposes.filter((p) => p !== 'Trabajo'));
    const occupation = this.pickRandom(pools.occupations);

    const discrepancy = entry.discrepancy || 'none';
    if (discrepancy === 'expired') {
      expiryDate = '14.07.86';
      expiryIso = '1986-07-14';
    } else if (discrepancy === 'invalid_city') {
      city = this.pickRandom(this.rulesData.fakeCities);
    } else if (discrepancy === 'weight_mismatch') {
      actualWeightKg = weightKg + 14;
    } else if (discrepancy === 'height_mismatch') {
      actualHeightCm = heightCm - 12;
    } else if (discrepancy === 'photo_mismatch') {
      mismatchedPhoto = true;
      const altPool = portraitPool.filter(
        (p) => p.sheet !== portrait.sheet || p.index !== portrait.index
      );
      passportPortrait = this.pickRandom(altPool);
    } else if (discrepancy === 'passport_num_mismatch') {
      permitPassportNumber = `${passportPrefix}-${10000 + Math.floor(Math.random() * 89999)}`;
    } else if (discrepancy === 'missing_permit') {
      missingPermit = true;
    } else if (discrepancy === 'missing_work_pass') {
      purpose = 'Trabajo';
      missingWorkPass = true;
    } else if (discrepancy === 'missing_vaccine') {
      missingVaccine = true;
    }

    const greetings = [
      'Buenos días, inspector. Aquí tiene mi documentación.',
      'Buenas. Espero que todo esté en orden.',
      'Vengo con el tiempo justo para coger el autobús en Bailén.',
      'Aquí tiene mis papeles, inspector.'
    ];

    return new Traveler(
      {
        name: fullName,
        gender,
        birthDate,
        heightCm,
        actualHeightCm,
        weightKg,
        actualWeightKg,
        region: regionId,
        city,
        passportNumber,
        permitPassportNumber,
        expiryDate,
        expiryIso,
        purpose,
        duration: '15 días',
        occupation,
        portrait,
        passportPortrait,
        mismatchedPhoto,
        missingPermit,
        missingWorkPass,
        missingVaccine,
        greeting: this.pickRandom(greetings)
      },
      dayCfg,
      this.rulesData
    );
  }

  pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }
}