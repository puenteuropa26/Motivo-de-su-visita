import { FamilyMember } from '../types/FamilyMember.js';


export class EconomyController {
  /**
   * @param {Object} economyConfig
   */
  constructor(economyConfig) {
    this.config = economyConfig;
    this.credits = economyConfig.startingCredits;
    this.family = [
      new FamilyMember({ id: 'wife', name: 'Isabel', relation: 'Esposa' }),
      new FamilyMember({ id: 'son', name: 'Lucas', relation: 'Hijo' }),
      new FamilyMember({ id: 'mother', name: 'Abuela Rosa', relation: 'Madre' })
    ];
    this.allocations = {
      food: true,
      heat: true,
      medicine: false
    };
  }

  /**
   */
  reset() {
    this.credits = this.config.startingCredits;
    this.family = [
      new FamilyMember({ id: 'wife', name: 'Isabel', relation: 'Esposa' }),
      new FamilyMember({ id: 'son', name: 'Lucas', relation: 'Hijo' }),
      new FamilyMember({ id: 'mother', name: 'Abuela Rosa', relation: 'Madre' })
    ];
    this.allocations = { food: true, heat: true, medicine: false };
  }

  livingMembersCount() {
    return this.family.filter((m) => !m.isDead).length;
  }

  anyMemberSick() {
    return this.family.some((m) => !m.isDead && m.isSick);
  }

  /**
   * @param {{ correct: number, penalties: number, bribes: number }} dayStats
   */
  computeNightSummary(dayStats) {
    const salary = dayStats.correct * this.config.salaryPerCorrect;
    const rent = this.config.dailyRent;
    const foodCost = this.livingMembersCount() * this.config.foodPerMember;
    const heatCost = this.config.heatCost;
    const medicineCost = this.anyMemberSick() ? this.config.medicineCost : 0;

    const netEarned = salary + dayStats.bribes - dayStats.penalties;
    const optionalExpenses =
      (this.allocations.food ? foodCost : 0) +
      (this.allocations.heat ? heatCost : 0) +
      (this.allocations.medicine && medicineCost > 0 ? medicineCost : 0);

    const projectedBalance = this.credits + netEarned - rent - optionalExpenses;

    return {
      previousCredits: this.credits,
      salary,
      bribes: dayStats.bribes,
      penalties: dayStats.penalties,
      rent,
      foodCost,
      heatCost,
      medicineCost,
      projectedBalance
    };
  }

  /**
   * @param {{ correct: number, penalties: number, bribes: number }} dayStats
   * @returns {{ bankrupt: boolean, allDead: boolean, finalBalance: number }}
   */
  commitNight(dayStats) {
    const summary = this.computeNightSummary(dayStats);
    this.credits = summary.projectedBalance;

    const hasMedicine = this.allocations.medicine && summary.medicineCost > 0;
    this.family.forEach((member) => {
      member.applyNightUpdate(this.allocations.food, this.allocations.heat, hasMedicine);
    });

    this.allocations.medicine = false;

    return {
      bankrupt: this.credits < 0,
      allDead: this.livingMembersCount() === 0,
      finalBalance: this.credits
    };
  }
}