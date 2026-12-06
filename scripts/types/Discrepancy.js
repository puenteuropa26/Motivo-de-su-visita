
export class Discrepancy {
  /**
   * @param {Object} config
   * @param {string} config.type 
   * @param {string} config.reasonId 
   * @param {string|string[]} config.fieldA 
   * @param {string|string[]} config.fieldB 
   * @param {string} config.description 
   */
  constructor({ type, reasonId, fieldA, fieldB, description }) {
    this.type = type;
    this.reasonId = reasonId || 'data_mismatch';
    this.fieldsA = Array.isArray(fieldA) ? fieldA : [fieldA];
    this.fieldsB = Array.isArray(fieldB) ? fieldB : [fieldB];
    this.description = description;
    this.isHighlighted = false;
  }

  /**
   * @param {string} keyOne
   * @param {string} keyTwo
   * @returns {boolean}
   */
  matchesKeys(keyOne, keyTwo) {
    if (!keyOne || !keyTwo || keyOne === keyTwo) return false;
    return (
      (this.fieldsA.includes(keyOne) && this.fieldsB.includes(keyTwo)) ||
      (this.fieldsB.includes(keyOne) && this.fieldsA.includes(keyTwo))
    );
  }
}


export class DiscrepancyMatcher {
  /**
   * @param {Object} travelerData
   * @param {Object} dayConfig
   * @param {Object} rulesConfig
   * @returns {Discrepancy[]}
   */
  static buildForTraveler(travelerData, dayConfig, rulesConfig) {
    const list = [];
    const rules = dayConfig.rules;

    if (travelerData.noPassport) {
      list.push(
        new Discrepancy({
          type: 'missing_doc',
          reasonId: 'missing_doc',
          fieldA: ['booth:traveler', 'desk:empty'],
          fieldB: 'rule:passport',
          description: 'No presenta pasaporte.'
        })
      );
      return list;
    }

    if (rules.citizensOnly && travelerData.region !== 'ANDALUCIA') {
      list.push(
        new Discrepancy({
          type: 'citizens_only',
          reasonId: 'citizens_only',
          fieldA: 'passport:region',
          fieldB: 'rule:citizensOnly',
          description: 'Solo se admiten ciudadanos de Andalucía hoy.'
        })
      );
    }

    if (rules.checkExpiry && travelerData.expiryIso && travelerData.expiryIso < dayConfig.dateIso) {
      list.push(
        new Discrepancy({
          type: 'expired',
          reasonId: 'expired',
          fieldA: 'passport:expiry',
          fieldB: 'booth:clock',
          description: `Pasaporte caducado (${travelerData.expiryDate}).`
        })
      );
    }

    if (travelerData.permitExpiryIso && travelerData.permitExpiryIso < dayConfig.dateIso) {
      list.push(
        new Discrepancy({
          type: 'expired',
          reasonId: 'expired',
          fieldA: 'permit:expiry',
          fieldB: 'booth:clock',
          description: `Permiso de entrada caducado (${travelerData.permitExpiryDate}).`
        })
      );
    }

    if (rules.checkIssuingCity) {
      const regionDef = rulesConfig.regions.find((r) => r.id === travelerData.region);
      const isValidCity = regionDef && regionDef.cities.includes(travelerData.city);
      if (!isValidCity) {
        list.push(
          new Discrepancy({
            type: 'invalid_city',
            reasonId: 'invalid_city',
            fieldA: 'passport:city',
            fieldB: `rule:region_${travelerData.region}`,
            description: `La ciudad emisora "${travelerData.city}" no pertenece a ${regionDef ? regionDef.name : travelerData.region}.`
          })
        );
      }
    }

    if (travelerData.mismatchedPhoto) {
      list.push(
        new Discrepancy({
          type: 'photo_mismatch',
          reasonId: 'data_mismatch',
          fieldA: 'passport:photo',
          fieldB: 'booth:traveler',
          description: 'La fotografía del pasaporte no coincide con la persona en cabina.'
        })
      );
    }

    if (rules.requireIdCard && travelerData.region === 'ANDALUCIA') {
      if (travelerData.missingIdCard) {
        list.push(
          new Discrepancy({
            type: 'missing_doc',
            reasonId: 'missing_doc',
            fieldA: ['passport:region', 'desk:empty', 'booth:traveler'],
            fieldB: 'rule:idCard',
            description: 'Falta la Tarjeta de Identidad (DNI) obligatoria.'
          })
        );
      } else {
        if (Math.abs((travelerData.actualWeightKg ?? travelerData.weightKg) - travelerData.weightKg) >= 8) {
          list.push(
            new Discrepancy({
              type: 'weight_mismatch',
              reasonId: 'data_mismatch',
              fieldA: 'idcard:weight',
              fieldB: 'booth:scale',
              description: `Peso en báscula (${travelerData.actualWeightKg} kg) distinto al DNI (${travelerData.weightKg} kg).`
            })
          );
        }
        if (Math.abs((travelerData.actualHeightCm ?? travelerData.heightCm) - travelerData.heightCm) >= 8) {
          list.push(
            new Discrepancy({
              type: 'height_mismatch',
              reasonId: 'data_mismatch',
              fieldA: 'idcard:height',
              fieldB: 'booth:height',
              description: `Estatura en cabina (${travelerData.actualHeightCm} cm) distinta al DNI (${travelerData.heightCm} cm).`
            })
          );
        }
      }
    }

    if (rules.requireEntryPermit && travelerData.region !== 'ANDALUCIA' && !travelerData.isDiplomat) {
      if (travelerData.missingPermit) {
        list.push(
          new Discrepancy({
            type: 'missing_permit',
            reasonId: 'missing_doc',
            fieldA: ['passport:region', 'desk:empty', 'booth:traveler'],
            fieldB: 'rule:entryPermit',
            description: 'Falta el Permiso de Entrada para extranjero.'
          })
        );
      } else {
        if (travelerData.permitPassportNumber && travelerData.permitPassportNumber !== travelerData.passportNumber) {
          list.push(
            new Discrepancy({
              type: 'passport_num_mismatch',
              reasonId: 'data_mismatch',
              fieldA: 'passport:number',
              fieldB: 'permit:number',
              description: 'El número de pasaporte difiere del indicado en el Permiso de Entrada.'
            })
          );
        }
        if (travelerData.permitName && travelerData.permitName !== travelerData.name) {
          list.push(
            new Discrepancy({
              type: 'name_mismatch',
              reasonId: 'data_mismatch',
              fieldA: 'passport:name',
              fieldB: 'permit:name',
              description: 'El nombre difiere entre el pasaporte y el Permiso de Entrada.'
            })
          );
        }
      }
    }

    if (rules.requireWorkPass && travelerData.region !== 'ANDALUCIA' && travelerData.purpose === 'Trabajo') {
      if (travelerData.missingWorkPass) {
        list.push(
          new Discrepancy({
            type: 'missing_work_pass',
            reasonId: 'missing_doc',
            fieldA: ['permit:purpose', 'desk:empty', 'booth:traveler'],
            fieldB: 'rule:workPass',
            description: 'Viaja por trabajo pero carece de Permiso de Trabajo.'
          })
        );
      }
    }

    if (rules.requireVaccine && travelerData.missingVaccine) {
      list.push(
        new Discrepancy({
          type: 'missing_vaccine',
          reasonId: 'missing_doc',
          fieldA: ['booth:traveler', 'desk:empty', 'passport:region'],
          fieldB: 'rule:vaccine',
          description: 'Carece del Certificado de Vacunación (Fiebre del Estrecho).'
        })
      );
    }

    if (travelerData.hasContraband) {
      list.push(
        new Discrepancy({
          type: 'contraband',
          reasonId: 'contraband',
          fieldA: 'scanner:contraband',
          fieldB: 'rule:contraband',
          description: `Contrabando detectado: ${travelerData.hasContraband}.`
        })
      );
    }

    return list;
  }
}