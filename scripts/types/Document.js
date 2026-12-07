export class GameDocument {
  /**
   * @param {Object} config
   * @param {string} config.id
   * @param {string} config.type
   * @param {string} config.title
   * @param {number} config.width
   * @param {number} config.height
   * @param {number} [config.x=40]
   * @param {number} [config.y=40]
   */
  constructor({ id, type, title, width, height, x = 40, y = 40 }) {
    this.id = id;
    this.type = type;
    this.title = title;
    this.width = width;
    this.height = height;
    this.x = x;
    this.y = y;
    this.zIndex = 10;
    this.isStampable = false;
    this.isReturnable = true;
    this.stamps = [];
    this.element = null;
  }

  /**
   * @returns {HTMLElement}
   */
  createElement() {
    const el = document.createElement('div');
    el.className = `desk-doc doc-${this.type} ${this.extraClass || ''}`.trim();
    el.dataset.docId = this.id;
    el.style.width = `${this.width}px`;
    el.style.height = `${this.height}px`;
    el.style.left = `${this.x}px`;
    el.style.top = `${this.y}px`;
    el.style.zIndex = String(this.zIndex);
    el.innerHTML = this.renderInnerHtml();
    this.element = el;
    return el;
  }

  /**
   * @returns {string}
   */
  renderInnerHtml() {
    return '';
  }

  /**
   * @param {number} x
   * @param {number} y
   */
  setPosition(x, y) {
    this.x = x;
    this.y = y;
    if (this.element) {
      this.element.style.left = `${x}px`;
      this.element.style.top = `${y}px`;
    }
  }

  /**
   * @param {number} zIndex
   */
  setZIndex(zIndex) {
    this.zIndex = zIndex;
    if (this.element) {
      this.element.style.zIndex = String(zIndex);
    }
  }
}


export class PassportDocument extends GameDocument {
  /**
   * @param {Object} config
   * @param {import('./Traveler.js').Traveler} config.traveler
   * @param {Object} config.regionDef
   * @param {number} [config.x]
   * @param {number} [config.y]
   */
  constructor({ traveler, regionDef, x = 80, y = 40 }) {
    super({
      id: `doc_passport_${traveler.id}`,
      type: 'passport',
      title: 'Pasaporte',
      width: 260,
      height: 324,
      x,
      y
    });
    this.traveler = traveler;
    this.regionDef = regionDef;
    this.extraClass = `region-${regionDef.id.toLowerCase()}`;
    this.isStampable = true;
  }

  renderInnerHtml() {
    const t = this.traveler;
    const regionName = t.fakePassport ? t.fakeLabel : this.regionDef.name.toUpperCase();
    const spritePath = `assets/images/es/papers/${this.regionDef.passportSprite}`;

    return `
      <div class="doc-sprite-bg" style="background-image: url('${spritePath}')"></div>
      <div class="passport-visa-zone" data-visa-zone="true"></div>
      <div class="passport-stamps-layer" data-stamps-layer="true"></div>
      <div class="passport-region-banner ${t.fakePassport ? 'is-fake' : ''}"
           data-inspect-key="passport:region"
           data-inspect-label="Región: ${regionName}">
        ${regionName}
      </div>
      <canvas class="passport-photo-canvas" width="76" height="92"
              data-passport-photo="true"
              data-inspect-key="passport:photo"
              data-inspect-label="Foto del pasaporte"></canvas>
      <div class="passport-fields">
        <div class="doc-field passport-birth"
             data-inspect-key="passport:birth"
             data-inspect-label="Nac.: ${t.birthDate}">${t.birthDate}</div>
        <div class="doc-field passport-sex"
             data-inspect-key="passport:sex"
             data-inspect-label="Sexo: ${t.gender === 'F' ? 'MUJER' : 'HOMBRE'}">${t.gender === 'F' ? 'F (MUJER)' : 'M (HOMBRE)'}</div>
        <div class="doc-field passport-city"
             data-inspect-key="passport:city"
             data-inspect-label="Exp.: ${t.city}">${t.city}</div>
        <div class="doc-field passport-expiry"
             data-inspect-key="passport:expiry"
             data-inspect-label="Cad.: ${t.expiryDate}">${t.expiryDate}</div>
      </div>
      <div class="doc-field passport-fullname"
           data-inspect-key="passport:name"
           data-inspect-label="Nombre: ${t.name}">${t.name.toUpperCase()}</div>
      <div class="doc-field passport-number"
           data-inspect-key="passport:number"
           data-inspect-label="Nº Pasaporte: ${t.passportNumber}">${t.passportNumber}</div>
    `;
  }
}


export class EntryPermitDocument extends GameDocument {
  constructor({ traveler, x = 220, y = 26 }) {
    super({
      id: `doc_permit_${traveler.id}`,
      type: 'entry-permit',
      title: 'Permiso de Entrada',
      width: 264,
      height: 354,
      x,
      y
    });
    this.traveler = traveler;
  }

  renderInnerHtml() {
    const t = this.traveler;
    return `
      <div class="doc-sprite-bg" style="background-image: url('assets/images/es/papers/EntryPermitInner.png')"></div>
      <div class="permit-country-patch">ANDALUCÍA</div>
      <div class="permit-body-patch">acceso temporal al territorio de Andalucía a:</div>
      <div class="doc-field permit-name"
           data-inspect-key="permit:name"
           data-inspect-label="Nombre permiso: ${t.permitName}">${t.permitName.toUpperCase()}</div>
      <div class="doc-field permit-passport"
           data-inspect-key="permit:number"
           data-inspect-label="Pasaporte permiso: ${t.permitPassportNumber}">${t.permitPassportNumber}</div>
      <div class="doc-field permit-purpose"
           data-inspect-key="permit:purpose"
           data-inspect-label="Motivo: ${t.purpose}">${t.purpose}</div>
      <div class="doc-field permit-duration"
           data-inspect-key="permit:duration"
           data-inspect-label="Duración: ${t.duration}">${t.duration}</div>
      <div class="doc-field permit-expiry"
           data-inspect-key="permit:expiry"
           data-inspect-label="Válido hasta: ${t.permitExpiryDate}">${t.permitExpiryDate}</div>
    `;
  }
}


export class IdCardDocument extends GameDocument {
  constructor({ traveler, x = 140, y = 230 }) {
    super({
      id: `doc_idcard_${traveler.id}`,
      type: 'id-card',
      title: 'Tarjeta de Identidad',
      width: 252,
      height: 142,
      x,
      y
    });
    this.traveler = traveler;
  }

  renderInnerHtml() {
    const t = this.traveler;
    return `
      <div class="doc-sprite-bg" style="background-image: url('assets/images/es/papers/IdCardInner.png')"></div>
      <div class="idcard-header-patch">D.A.I. Gobierno de Andalucía</div>
      <canvas class="idcard-photo-canvas" width="66" height="78" data-passport-photo="true"></canvas>
      <div class="doc-field idcard-city">${t.city.toUpperCase()}</div>
      <div class="doc-field idcard-name"
           data-inspect-key="idcard:name"
           data-inspect-label="Nombre DNI: ${t.name}">${t.name.toUpperCase()}</div>
      <div class="doc-field idcard-sex">${t.gender === 'F' ? 'SEXO: MUJER' : 'SEXO: HOMBRE'}</div>
           data-inspect-label="Nombre DNI: ${t.name}">${t.name.toUpperCase()}</div>
      <div class="doc-field idcard-birth">${t.birthDate}</div>
      <div class="doc-field idcard-height"
           data-inspect-key="idcard:height"
           data-inspect-label="Estatura DNI: ${t.heightCm} cm">${t.heightCm} cm</div>
      <div class="doc-field idcard-weight"
           data-inspect-key="idcard:weight"
           data-inspect-label="Peso DNI: ${t.weightKg} kg">${t.weightKg} kg</div>
    `;
  }
}


export class WorkPassDocument extends GameDocument {
  constructor({ traveler, x = 350, y = 80 }) {
    super({
      id: `doc_work_${traveler.id}`,
      type: 'work-pass',
      title: 'Permiso de Trabajo',
      width: 250,
      height: 230,
      x,
      y
    });
    this.traveler = traveler;
  }

  renderInnerHtml() {
    const t = this.traveler;
    return `
      <div class="doc-sprite-bg" style="background-image: url('assets/images/es/papers/WorkPermitInner.png')"></div>
      <div class="doc-field work-name">${t.name.toUpperCase()}</div>
      <div class="doc-field work-field">${t.occupation}</div>
      <div class="doc-field work-until">${t.permitExpiryDate}</div>
    `;
  }
}


export class VaccineCertDocument extends GameDocument {
  constructor({ traveler, x = 320, y = 40 }) {
    super({
      id: `doc_vaccine_${traveler.id}`,
      type: 'vaccine-cert',
      title: 'Certificado de Vacunación',
      width: 240,
      height: 278,
      x,
      y
    });
    this.traveler = traveler;
  }

  renderInnerHtml() {
    const t = this.traveler;
    return `
      <div class="doc-sprite-bg" style="background-image: url('assets/images/es/papers/VaccineCertInner.png')"></div>
      <div class="doc-field vac-name">${t.name.toUpperCase()}</div>
      <div class="doc-field vac-num">${t.passportNumber}</div>
      <div class="doc-field vac-date">${t.vaccineDate}</div>
      <div class="doc-field vac-type"
           data-inspect-key="vaccine:type"
           data-inspect-label="Vacuna: ${t.vaccine}">${t.vaccine}</div>
    `;
  }
}


export class DiplomaticAuthDocument extends GameDocument {
  constructor({ traveler, regionDef, x = 240, y = 30 }) {
    super({
      id: `doc_diplo_${traveler.id}`,
      type: 'diplomatic-auth',
      title: 'Autorización Diplomática',
      width: 260,
      height: 346,
      x,
      y
    });
    this.traveler = traveler;
    this.regionDef = regionDef;
  }

  renderInnerHtml() {
    const t = this.traveler;
    return `
      <div class="doc-sprite-bg" style="background-image: url('assets/images/es/papers/DiplomaticAuthInner.png')"></div>
      <div class="doc-field diplo-region">${this.regionDef.name.toUpperCase()}</div>
      <div class="doc-field diplo-agent">${t.name.toUpperCase()}</div>
      <div class="doc-field diplo-passport">${t.passportNumber}</div>
      <div class="diplo-seal-badge" style="border-color: ${this.regionDef.badgeColor}; color: ${this.regionDef.badgeColor}">
        SELLO OFICIAL<br>${this.regionDef.name.toUpperCase()}
      </div>
    `;
  }
}


export class BulletinDocument extends GameDocument {
  constructor({ dayConfig, x = 40, y = 26 }) {
    super({
      id: `doc_bulletin_day_${dayConfig.day}`,
      type: 'bulletin',
      title: `Boletín Día ${dayConfig.day}`,
      width: 260,
      height: 346,
      x,
      y
    });
    this.dayConfig = dayConfig;
    this.isReturnable = false;
  }

  renderInnerHtml() {
    const items = this.dayConfig.bulletinDirectives
      .map((line) => `<li>${line}</li>`)
      .join('');
    return `
      <div class="doc-sprite-bg" style="background-image: url('assets/images/es/papers/BulletinInnerNews.png')"></div>
      <div class="bulletin-content">
        <div class="bulletin-date">DÍA ${this.dayConfig.day} — ${this.dayConfig.dateDisplay}</div>
        <h4>${this.dayConfig.headline}</h4>
        <p class="bulletin-news">${this.dayConfig.newsSummary}</p>
        <div class="bulletin-divider">DIRECTIVAS DEL DÍA</div>
        <ul class="bulletin-list">${items}</ul>
      </div>
    `;
  }
}


export class CitationDocument extends GameDocument {
  constructor({ message, penalty, index, x = 40, y = 240 }) {
    super({
      id: `doc_citation_${Date.now()}_${index}`,
      type: 'citation',
      title: 'Amonestación',
      width: 310,
      height: 136,
      x,
      y
    });
    this.message = message;
    this.penalty = penalty;
    this.index = index;
    this.isReturnable = false;
  }

  renderInnerHtml() {
    const penaltyText = this.penalty > 0 ? `SANCIÓN: -${this.penalty} CRÉDITOS` : 'AVISO (SIN SANCIÓN)';
    return `
      <div class="doc-sprite-bg" style="background-image: url('assets/images/es/papers/CitationInner.png')"></div>
      <div class="citation-body">
        <div class="citation-msg">${this.message}</div>
        <div class="citation-penalty ${this.penalty > 0 ? 'has-fine' : ''}">${penaltyText}</div>
      </div>
    `;
  }
}


export class SecretNoteDocument extends GameDocument {
  constructor({ noteData, x = 280, y = 50 }) {
    super({
      id: `doc_note_${Date.now()}`,
      type: 'secret-note',
      title: noteData.title,
      width: 264,
      height: 280,
      x,
      y
    });
    this.noteData = noteData;
  }

  renderInnerHtml() {
    return `
      <div class="doc-sprite-bg" style="background-image: url('assets/images/es/papers/EzicNoteInnerOpen.png')"></div>
      <div class="secret-note-body">
        <div class="secret-note-emblem">☀ RED TARTESSOS ☀</div>
        <div class="secret-note-title">${this.noteData.title}</div>
        <pre class="secret-note-text">${this.noteData.body}</pre>
      </div>
    `;
  }
}
export class HelpNoteDocument extends GameDocument {
  constructor({ x = 310, y = 40 } = {}) {
    super({
      id: `doc_help_note_${Date.now()}`,
      type: 'help-note',
      title: 'Nota de auxilio',
      width: 240,
      height: 240,
      x,
      y
    });
  }

  renderInnerHtml() {
    return `<div class="doc-sprite-bg" style="background-image: url('assets/images/es/papers/ayuda_pepino.png')"></div>`;
  }
}

export class BrothelFlyerDocument extends GameDocument {
  constructor({ x = 310, y = 60 } = {}) {
    super({
      id: `doc_brothel_flyer_${Date.now()}`,
      type: 'brothel-flyer',
      title: 'Tarjeta Los Lagos',
      width: 240,
      height: 160,
      x,
      y
    });
  }

  renderInnerHtml() {
    return `<div class="doc-sprite-bg" style="background-image: url('assets/images/es/papers/los_lagos.png')"></div>`;
  }
}