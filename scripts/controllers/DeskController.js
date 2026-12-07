export class DeskController {
  constructor({ deskEl, returnZoneEl, portraitController, audio, isInspectMode, onDocumentReturned }) {
    this.deskEl = deskEl;
    this.returnZoneEl = returnZoneEl;
    this.portraitController = portraitController;
    this.audio = audio;
    this.isInspectMode = isInspectMode;
    this.onDocumentReturned = onDocumentReturned;

    this.documents = new Map();
    this.topZIndex = 20;
    this.dragState = null;

    this.bindGlobalDrag();
  }

  addDocument(doc) {
    this.topZIndex += 1;
    doc.setZIndex(this.topZIndex);
    const el = doc.createElement();
    this.deskEl.appendChild(el);
    this.documents.set(doc.id, doc);

    if (doc.traveler) {
      const canvases = el.querySelectorAll('[data-passport-photo="true"]');
      const photoSpec = doc.type === 'passport' ? doc.traveler.passportPortrait : doc.traveler.portrait;
      canvases.forEach((canvas) => {
        this.portraitController.drawPortrait(canvas, photoSpec, { grayscale: true });
      });
    }

    el.addEventListener('pointerdown', (ev) => this.handleDocPointerDown(ev, doc));
    el.addEventListener('click', (ev) => this.handleDocClick(ev, doc));
    this.audio.playPaper();
  }

  clearTravelerDocuments() {
    for (const [id, doc] of this.documents.entries()) {
      if (doc.isReturnable) {
        if (doc.element && doc.element.parentNode) {
          doc.element.parentNode.removeChild(doc.element);
        }
        this.documents.delete(id);
      }
    }
  }

  clearAllExceptRulebook() {
    for (const [id, doc] of this.documents.entries()) {
      if (doc.type !== 'rulebook') {
        if (doc.element && doc.element.parentNode) {
          doc.element.parentNode.removeChild(doc.element);
        }
        this.documents.delete(id);
      }
    }
  }

  bringToFront(doc) {
    this.topZIndex += 1;
    doc.setZIndex(this.topZIndex);
  }

  handleDocClick(ev, doc) {
    const tabBtn = ev.target.closest('[data-rb-tab]');
    if (tabBtn && doc.type === 'rulebook') {
      ev.stopPropagation();
      this.audio.playPaper();
      doc.setTab(tabBtn.dataset.rbTab);
    }
  }

  handleDocPointerDown(ev, doc) {
    if (ev.button !== 0) return;
    if (ev.target.closest('[data-rb-tab]')) return;
    if (this.isInspectMode() && ev.target.closest('[data-inspect-key]')) {
      return;
    }

    this.bringToFront(doc);
    const rect = doc.element.getBoundingClientRect();
    this.dragState = {
      doc,
      offsetX: ev.clientX - rect.left,
      offsetY: ev.clientY - rect.top
    };
    doc.element.classList.add('dragging');
    doc.element.setPointerCapture(ev.pointerId);
  }

  bindGlobalDrag() {
    window.addEventListener('pointermove', (ev) => {
      if (!this.dragState) return;
      const { doc, offsetX, offsetY } = this.dragState;

      const deskRect = this.deskEl.getBoundingClientRect();
      const scale = deskRect.width / this.deskEl.offsetWidth || 1;
      let newX = (ev.clientX - deskRect.left - offsetX) / scale;
      let newY = (ev.clientY - deskRect.top - offsetY) / scale;

      const minX = doc.isReturnable ? -260 : 0;
      const maxX = Math.max(0, this.deskEl.offsetWidth - 70);
      const minY = doc.isReturnable ? -160 : 0;
      const maxY = Math.max(0, this.deskEl.offsetHeight - 50);

      newX = Math.max(minX, Math.min(maxX, newX));
      newY = Math.max(minY, Math.min(maxY, newY));
      doc.setPosition(newX, newY);

      if (doc.isReturnable) {
        const overReturn = this.isOverReturnZone(ev.clientX, ev.clientY);
        this.returnZoneEl.classList.toggle('drop-active', overReturn);
      }
    });

    window.addEventListener('pointerup', (ev) => {
      if (!this.dragState) return;
      const { doc } = this.dragState;
      doc.element.classList.remove('dragging');
      try {
        doc.element.releasePointerCapture(ev.pointerId);
      } catch {
      }

      this.returnZoneEl.classList.remove('drop-active');

      let returned = false;
      if (doc.isReturnable && this.isOverReturnZone(ev.clientX, ev.clientY)) {
        if (this.onDocumentReturned) {
          returned = this.onDocumentReturned(doc) === true;
        }
      }

      if (returned) {
        this.audio.playPaper();
      } else {
        const clampedX = Math.max(0, Math.min(this.deskEl.offsetWidth - 80, doc.x));
        const clampedY = Math.max(0, Math.min(this.deskEl.offsetHeight - 60, doc.y));
        doc.setPosition(clampedX, clampedY);
      }

      this.dragState = null;
    });
  }

  isOverReturnZone(clientX, clientY) {
    const r = this.returnZoneEl.getBoundingClientRect();
    return clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
  }

  hasReturnableDocuments() {
    for (const doc of this.documents.values()) {
      if (doc.isReturnable) return true;
    }
    return false;
  }
}