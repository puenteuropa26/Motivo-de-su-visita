import { DiscrepancyMatcher } from './Discrepancy.js';


export class Traveler {
  /**
   * @param {Object} data 
   * @param {Object} dayConfig 
   * @param {Object} rulesConfig 
   */
  constructor(data, dayConfig, rulesConfig) {
    this.id = data.id || `trav_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    this.name = data.name;
    this.alias = data.alias || null;
    this.gender = data.gender;
    this.birthDate = data.birthDate;
    this.heightCm = data.heightCm;
    this.actualHeightCm = data.actualHeightCm ?? data.heightCm;
    this.weightKg = data.weightKg;
    this.actualWeightKg = data.actualWeightKg ?? data.weightKg;
    this.region = data.region;
    this.city = data.city;
    this.passportNumber = data.passportNumber;
    this.expiryDate = data.expiryDate || '';
    this.expiryIso = data.expiryIso || '';
    this.purpose = data.purpose || 'Turismo';
    this.duration = data.duration || '15 días';
    this.occupation = data.occupation || 'Comercio';

    this.portrait = data.portrait;
    this.passportPortrait = data.passportPortrait || data.portrait;
    this.mismatchedPhoto = Boolean(data.mismatchedPhoto);

    this.noPassport = Boolean(data.noPassport);
    this.fakePassport = Boolean(data.fakePassport);
    this.fakeLabel = data.fakeLabel || null;
    this.missingIdCard = Boolean(data.missingIdCard);
    this.missingPermit = Boolean(data.missingPermit);
    this.missingWorkPass = Boolean(data.missingWorkPass);
    this.missingVaccine = Boolean(data.missingVaccine);
    this.isDiplomat = Boolean(data.isDiplomat);
    this.isAuditor = Boolean(data.isAuditor);

    this.permitPassportNumber = data.permitPassportNumber || data.passportNumber;
    this.permitName = data.permitName || data.name;
    this.permitExpiryDate = data.permitExpiryDate || data.expiryDate || '31.12.88';
    this.permitExpiryIso = data.permitExpiryIso || data.expiryIso || '1988-12-31';

    this.vaccine = data.vaccine || 'Fiebre del Estrecho';
    this.vaccineDate = data.vaccineDate || '10.11.86';
    this.hasContraband = data.hasContraband || null;
    this.secretNote = data.secretNote || null;
    this.helpNote = Boolean(data.helpNote);
    this.brothelFlyer = Boolean(data.brothelFlyer);
    this.bribeAmount = data.bribeAmount || 0;
    this.storyTag = data.storyTag || null;
    this.greeting = data.greeting || 'Buenos días, inspector. Aquí tiene mis documentos.';

    this.discrepancies = DiscrepancyMatcher.buildForTraveler(data, dayConfig, rulesConfig);
    this.interrogatedTypes = new Set();
    this.isScanned = false;
    this.isFingerprinted = false;
    this.isDetained = false;
    this.stampedVerdict = null; 
    this.stampedReason = null;
    this.documentsReturned = false;
  }

  /**
   * @returns {boolean}
   */
  isLegallyValid() {
    return this.discrepancies.length === 0;
  }

  /**
   * @returns {boolean}
   */
  canBeDetained() {
    if (this.hasContraband && this.isScanned) return true;
    return this.interrogatedTypes.size > 0;
  }

  /**
   * @param {'APPROVED'|'DENIED'|'DETAINED'} action
   * @returns {{ correct: boolean, citationMessage: string|null }}
   */
  evaluateDecision(action) {
    const valid = this.isLegallyValid();

    if (action === 'DETAINED') {
      if (!valid) {
        return { correct: true, citationMessage: null };
      }
      return {
        correct: false,
        citationMessage: 'Detención injustificada: el ciudadano cumplía la normativa.'
      };
    }

    if (action === 'APPROVED') {
      if (valid) {
        return { correct: true, citationMessage: null };
      }
      return {
        correct: false,
        citationMessage: `Infracción al aprobar: ${this.discrepancies[0].description}`
      };
    }

    if (action === 'DENIED') {
      if (!valid) {
        return { correct: true, citationMessage: null };
      }
      return {
        correct: false,
        citationMessage: 'Denegación improcedente: todos los documentos eran válidos.'
      };
    }

    return { correct: false, citationMessage: 'Decisión no registrada.' };
  }
}