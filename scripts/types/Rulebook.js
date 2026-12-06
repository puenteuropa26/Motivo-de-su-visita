import { GameDocument } from './Document.js';

export class RulebookDocument extends GameDocument {
  /**
   * @param {Object} config
   * @param {Object} config.rulesConfig
   * @param {Object} config.dayConfig
   */
  constructor({ rulesConfig, dayConfig }) {
    super({
      id: 'doc_rulebook',
      type: 'rulebook',
      title: 'Reglamento y Normativa',
      width: 410,
      height: 266,
      x: 318,
      y: 152
    });
    this.rulesConfig = rulesConfig;
    this.dayConfig = dayConfig;
    this.activeTab = 'rules'; 
    this.isReturnable = false;
    this.isOpen = true;
  }

  /**
   * @param {'rules'|'regions'|'docs'} tabName
   */
  setTab(tabName) {
    this.activeTab = tabName;
    if (this.element) {
      this.element.innerHTML = this.renderInnerHtml();
    }
  }

  /**
   * @param {Object} dayConfig
   */
  setDayConfig(dayConfig) {
    this.dayConfig = dayConfig;
    if (this.element) {
      this.element.innerHTML = this.renderInnerHtml();
    }
  }

  renderInnerHtml() {
    const r = this.dayConfig.rules;
    const desc = this.rulesConfig.ruleDescriptions;

    let leftHtml = '';
    let rightHtml = '';

    if (this.activeTab === 'rules') {
      leftHtml = `
        <div class="rb-title">NORMATIVA MDA</div>
        <div class="rb-subtitle">Paso de Despeñaperros</div>
        <div class="rb-rule" data-inspect-key="rule:passport" data-inspect-label="Regla: Pasaporte obligatorio">
          • ${desc.passportRequired}
        </div>
        ${r.citizensOnly ? `
        <div class="rb-rule rb-highlight" data-inspect-key="rule:citizensOnly" data-inspect-label="Regla: Solo Andaluces">
          • ${desc.citizensOnly}
        </div>` : ''}
        <div class="rb-rule" data-inspect-key="rule:expiry" data-inspect-label="Regla: Vigencia">
          • ${desc.checkExpiry}
        </div>
        ${r.checkIssuingCity ? `
        <div class="rb-rule" data-inspect-key="rule:issuingCity" data-inspect-label="Regla: Ciudad emisora">
          • ${desc.checkIssuingCity}
        </div>` : ''}
      `;

      rightHtml = `
        <div class="rb-title">REQUISITOS ACTIVOS</div>
        ${r.requireIdCard ? `
        <div class="rb-rule" data-inspect-key="rule:idCard" data-inspect-label="Regla: DNI obligatorio">
          • ${desc.requireIdCard}
        </div>` : ''}
        ${r.requireEntryPermit ? `
        <div class="rb-rule" data-inspect-key="rule:entryPermit" data-inspect-label="Regla: Permiso de Entrada">
          • ${desc.requireEntryPermit}
        </div>` : ''}
        ${r.requireWorkPass ? `
        <div class="rb-rule" data-inspect-key="rule:workPass" data-inspect-label="Regla: Permiso de Trabajo">
          • ${desc.requireWorkPass}
        </div>` : ''}
        ${r.requireVaccine ? `
        <div class="rb-rule" data-inspect-key="rule:vaccine" data-inspect-label="Regla: Vacuna obligatoria">
          • ${desc.requireVaccine}
        </div>` : ''}
        <div class="rb-rule" data-inspect-key="rule:contraband" data-inspect-label="Regla: Sin contrabando">
          • ${desc.noContraband}
        </div>
      `;
    } else if (this.activeTab === 'regions') {
      const regions = this.rulesConfig.regions;
      const half = Math.ceil(regions.length / 2);
      const renderRegionBlock = (reg) => `
        <div class="rb-region"
             data-inspect-key="rule:region_${reg.id}"
             data-inspect-label="Ciudades de ${reg.name}">
          <strong>${reg.name.toUpperCase()}</strong>
          <span>${reg.cities.join(', ')}</span>
        </div>
      `;
      leftHtml = `<div class="rb-title">REGIONES (I)</div>${regions.slice(0, half).map(renderRegionBlock).join('')}`;
      rightHtml = `<div class="rb-title">REGIONES (II)</div>${regions.slice(half).map(renderRegionBlock).join('')}`;
    } else {
      leftHtml = `
        <div class="rb-title">DOCUMENTACIÓN</div>
        <div class="rb-rule"><strong>Pasaporte:</strong> Verifique foto, nombre, nº, ciudad y caducidad.</div>
        <div class="rb-rule"><strong>DNI Andaluz:</strong> Compruebe estatura (regla en pared) y peso (báscula).</div>
        <div class="rb-rule"><strong>Permiso Entrada:</strong> Extranjeros desde el Día 3.</div>
      `;
      rightHtml = `
        <div class="rb-title">CONTROLES</div>
        <div class="rb-rule"><strong>Permiso Trabajo:</strong> Exigido si el motivo es "Trabajo" (Día 4+).</div>
        <div class="rb-rule"><strong>Vacunación:</strong> Obligatoria "Fiebre del Estrecho" (Día 5).</div>
        <div class="rb-rule"><strong>Sellos:</strong> Barra derecha. Coloque el visado bajo el sello.</div>
      `;
    }

    return `
      <div class="rulebook-cover-bg"></div>
      <div class="rulebook-tabs">
        <button type="button" class="rb-tab ${this.activeTab === 'rules' ? 'active' : ''}" data-rb-tab="rules">REGLAS</button>
        <button type="button" class="rb-tab ${this.activeTab === 'regions' ? 'active' : ''}" data-rb-tab="regions">REGIONES</button>
        <button type="button" class="rb-tab ${this.activeTab === 'docs' ? 'active' : ''}" data-rb-tab="docs">DOCS</button>
      </div>
      <div class="rulebook-pages">
        <div class="rb-page rb-page-left">${leftHtml}</div>
        <div class="rb-page rb-page-right">${rightHtml}</div>
      </div>
    `;
  }
}