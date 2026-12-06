export class FamilyMember {
  /**
   * @param {Object} config
   * @param {string} config.id
   * @param {string} config.name
   * @param {string} config.relation
   */
  constructor({ id, name, relation }) {
    this.id = id;
    this.name = name;
    this.relation = relation;
    this.isHungry = false;
    this.isCold = false;
    this.isSick = false;
    this.isDead = false;
  }

  /**
   * @returns {string}
   */
  getStatusLabel() {
    if (this.isDead) return 'FALLECIDO';
    const flags = [];
    if (this.isSick) flags.push('ENFERMO');
    if (this.isHungry) flags.push('HAMBRIENTO');
    if (this.isCold) flags.push('FRÍO');
    return flags.length > 0 ? flags.join(' / ') : 'BIEN';
  }

  /**
   * @returns {'dead'|'sick'|'warn'|'ok'}
   */
  getStatusSeverity() {
    if (this.isDead) return 'dead';
    if (this.isSick) return 'sick';
    if (this.isHungry || this.isCold) return 'warn';
    return 'ok';
  }

  /**
   * @param {boolean} hasFood
   * @param {boolean} hasHeat
   * @param {boolean} hasMedicine
   */
  applyNightUpdate(hasFood, hasHeat, hasMedicine) {
    if (this.isDead) return;

    if (this.isSick) {
      if (hasMedicine) {
        this.isSick = false;
      } else if (!hasFood && !hasHeat) {
        this.isDead = true;
        return;
      } else if (this.isHungry || this.isCold) {
        this.isDead = true;
        return;
      }
    }

    if (!hasFood) {
      if (this.isHungry) {
        this.isSick = true;
      } else {
        this.isHungry = true;
      }
    } else {
      this.isHungry = false;
    }

    if (!hasHeat) {
      if (this.isCold) {
        this.isSick = true;
      } else {
        this.isCold = true;
      }
    } else {
      this.isCold = false;
    }
  }

  /**
   * @param {Object} data
   */
  restore(data) {
    if (!data) return;
    this.isHungry = Boolean(data.isHungry);
    this.isCold = Boolean(data.isCold);
    this.isSick = Boolean(data.isSick);
    this.isDead = Boolean(data.isDead);
  }
}