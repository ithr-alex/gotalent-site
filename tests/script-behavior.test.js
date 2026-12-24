'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SCRIPT_SOURCE = fs.readFileSync(path.resolve(__dirname, '..', 'script.js'), 'utf8');

function createClassList(initial = []) {
  const set = new Set(initial);
  return {
    add: (...items) => items.forEach((item) => set.add(item)),
    remove: (...items) => items.forEach((item) => set.delete(item)),
    contains: (item) => set.has(item),
    toggle: (item, force) => {
      if (force === undefined) {
        if (set.has(item)) {
          set.delete(item);
          return false;
        }
        set.add(item);
        return true;
      }
      if (force) set.add(item);
      else set.delete(item);
      return force;
    },
  };
}

function setupApp(options = {}) {
  const docListeners = {};
  const winListeners = {};
  const warns = [];
  const fetchCalls = [];
  const bodyStyle = { overflow: '' };
  let doc;

  function makeEl(id, opts = {}) {
    let text = opts.text || '';
    const el = {
      id,
      classList: createClassList(opts.classes || []),
      attrs: { ...(opts.attrs || {}) },
      dataset: { ...(opts.dataset || {}) },
      style: {},
      value: opts.value || '',
      checked: Boolean(opts.checked),
      disabled: false,
      inert: false,
      src: opts.src || '',
      complete: Boolean(opts.complete),
      naturalWidth: opts.naturalWidth ?? 48,
      parent: null,
      children: [],
      listeners: {},
      get textContent() {
        return text;
      },
      set textContent(val) {
        text = String(val);
        el.children = [];
      },
      appendChild(child) {
        el.children.push(child);
      },
      addEventListener(type, fn) {
        (el.listeners[type] = el.listeners[type] || []).push(fn);
      },
      dispatch(type, event = {}) {
        const ev = { currentTarget: el, target: el, preventDefault() {}, ...event };
        (el.listeners[type] || []).forEach((fn) => fn(ev));
        return ev;
      },
      getAttribute(name) {
        return el.attrs[name] ?? null;
      },
      setAttribute(name, val) {
        el.attrs[name] = String(val);
      },
      focus() {
        doc.activeElement = el;
      },
      contains(target) {
        return target === el || (target && target.parent === el);
      },
      querySelector: () => null,
      querySelectorAll: (sel) => doc.querySelectorAll(sel),
      closest(sel) {
        if (sel !== '.hidden') return null;
        let cur = el;
        while (cur) {
          if (cur.classList.contains('hidden')) return cur;
          cur = cur.parent;
        }
        return null;
      },
      reset() {
        company.value = '';
        website.value = '';
        contact.value = '';
        message.value = '';
        consent.checked = false;
        gotcha.value = '';
      },
    };
    return el;
  }

  // Mobile menu
  const menuBtn = makeEl('mobile-menu-toggle', { attrs: { 'aria-expanded': 'false' } });
  const menu = makeEl('mobile-menu', { classes: ['hidden'] });
  const hamburger = makeEl('hamburger-icon');
  const closeIcon = makeEl('close-icon', { classes: ['hidden'] });
  const outside = makeEl('outside');

  // Service modal
  const trigger = makeEl('trigger', {
    attrs: { 'data-service': 'recruitment', 'data-service-title': 'Recruitment' },
  });
  const modal = makeEl('serviceModal', { classes: ['hidden'], attrs: { 'aria-hidden': 'true' } });
  const modalContainer = makeEl('modalContainer', { classes: ['scale-95', 'opacity-0'] });
  const modalTitle = makeEl('modalTitle');
  const modalClose = makeEl('modalClose');
  const modalLink = makeEl('modalLink');
  const modalDismiss = makeEl('modalDismiss');
  const paneRec = makeEl('paneRec', {
    classes: ['hidden'],
    attrs: { 'data-service-pane': 'recruitment' },
  });
  const paneExec = makeEl('paneExec', {
    classes: ['hidden'],
    attrs: { 'data-service-pane': 'executive' },
  });
  const hiddenPaneLink = makeEl('hiddenPaneLink');
  [modalContainer, modalClose, modalLink, modalDismiss, paneRec, paneExec].forEach((c) => {
    c.parent = modal;
  });
  hiddenPaneLink.parent = paneExec;
  const header = makeEl('header');
  const main = makeEl('main');
  const footer = makeEl('footer');

  // Interactive map
  const mapViewport = makeEl('map-viewport');
  const vectorMapView = makeEl('vector-map-view');
  const liveMapView = makeEl('live-map-view', { classes: ['hidden'] });
  const osmIframe = makeEl('osm-iframe', { dataset: { src: 'https://osm.example/embed' } });
  const btnVectorMap = makeEl('btn-vector-map', { attrs: { 'aria-pressed': 'true' } });
  const btnLiveMap = makeEl('btn-live-map', { attrs: { 'aria-pressed': 'false' } });
  const zoomIn = makeEl('map-zoom-in');
  const zoomOut = makeEl('map-zoom-out');
  const fsLabel = makeEl('fsLabel', { text: 'Fullscreen' });
  const fsBtn = makeEl('map-fullscreen', { attrs: { 'aria-pressed': 'false' } });
  fsBtn.querySelector = (sel) => (sel === 'span' ? fsLabel : null);
  const mapParent = makeEl('map-parent');
  const mapHqBadge = makeEl('map-hq-badge');

  // Testimonial avatars
  const avOk = makeEl('avOk', { src: 'avatar-mark.jpg', complete: true, naturalWidth: 48 });
  const avBroken = makeEl('avBroken', { src: 'broken.jpg', complete: true, naturalWidth: 0 });
  const avErr = makeEl('avErr', { src: 'later.jpg', complete: false, naturalWidth: 0 });

  // Inquiry form
  const form = makeEl('inquiry-form', { attrs: { action: 'https://formspree.io/f/mrerwvrk' } });
  const submitBtn = makeEl('inquiry-submit');
  const submitLabel = makeEl('submitLabel', { text: 'Submit' });
  submitBtn.querySelector = (sel) => (sel === 'span' ? submitLabel : null);
  const statusBox = makeEl('inquiry-status', { classes: ['hidden'] });
  const company = makeEl('inquiry-company');
  const website = makeEl('inquiry-website');
  const contact = makeEl('inquiry-contact');
  const message = makeEl('inquiry-request');
  const consent = makeEl('inquiry-consent');
  const subjectInput = makeEl('subject', { value: 'New hiring inquiry — GoTalent.agency' });
  const gotcha = makeEl('gotcha', { value: '' });
  form.querySelector = (sel) => {
    if (sel === 'input[name="_subject"]') return subjectInput;
    if (sel === 'input[name="_gotcha"]') return gotcha;
    return null;
  };

  const byId = {
    'mobile-menu-toggle': menuBtn,
    'mobile-menu': menu,
    'hamburger-icon': hamburger,
    'close-icon': closeIcon,
    serviceModal: modal,
    modalContainer,
    modalTitle,
    modalClose,
    modalDismiss,
    'map-viewport': mapViewport,
    'vector-map-view': vectorMapView,
    'live-map-view': liveMapView,
    'osm-iframe': osmIframe,
    'btn-vector-map': btnVectorMap,
    'btn-live-map': btnLiveMap,
    'map-zoom-in': zoomIn,
    'map-zoom-out': zoomOut,
    'map-fullscreen': fsBtn,
    'map-parent': mapParent,
    'map-hq-badge': mapHqBadge,
    'inquiry-form': form,
    'inquiry-submit': submitBtn,
    'inquiry-status': statusBox,
    'inquiry-company': company,
    'inquiry-website': website,
    'inquiry-contact': contact,
    'inquiry-request': message,
    'inquiry-consent': consent,
  };

  doc = {
    activeElement: trigger,
    fullscreenElement: null,
    exitFullscreen: () => {
      doc.fullscreenElement = null;
      return Promise.resolve();
    },
    body: { style: bodyStyle },
    addEventListener(type, fn) {
      (docListeners[type] = docListeners[type] || []).push(fn);
    },
    getElementById: (id) => byId[id] || null,
    querySelectorAll(sel) {
      if (sel === '.service-modal-trigger') return [trigger];
      if (sel === '.service-detail-pane') return [paneRec, paneExec];
      if (sel === '.mobile-link') return [];
      if (sel === '.testimonial-avatar') return [avOk, avBroken, avErr];
      if (sel.includes('header') && sel.includes('main')) return [header, main, footer];
      if (sel.includes('a[href]')) return [modalClose, hiddenPaneLink, modalLink, modalDismiss];
      return [];
    },
    createElement: (tag) => makeEl(tag),
    createTextNode: (text) => ({ nodeType: 3, textContent: text }),
  };

  const win = {
    addEventListener(type, fn) {
      (winListeners[type] = winListeners[type] || []).push(fn);
    },
  };

  const mockFetch = async (url, opts) => {
    fetchCalls.push({ url, body: JSON.parse(opts.body), headers: opts.headers });
    if (options.fetchImpl) return options.fetchImpl(url, opts);
    return { ok: true, status: 200, json: async () => ({ ok: true }) };
  };

  vm.runInNewContext(SCRIPT_SOURCE, {
    document: doc,
    window: win,
    fetch: mockFetch,
    setTimeout,
    clearTimeout,
    Promise,
    encodeURIComponent,
    console: {
      warn: (...args) => warns.push(args.join(' ')),
      error: console.error,
    },
  });

  (docListeners.DOMContentLoaded || []).forEach((fn) => fn());

  const emitDoc = (type, ev = {}) => {
    const e = { preventDefault() {}, ...ev };
    (docListeners[type] || []).forEach((fn) => fn(e));
    return e;
  };
  const emitWin = (type, ev = {}) => {
    (winListeners[type] || []).forEach((fn) => fn(ev));
  };

  return {
    doc,
    bodyStyle,
    warns,
    fetchCalls,
    emitDoc,
    emitWin,
    els: {
      menuBtn, menu, outside,
      trigger, modal, modalClose, modalDismiss, header, main, footer,
      mapViewport, vectorMapView, osmIframe, btnVectorMap, btnLiveMap,
      zoomIn, zoomOut, fsBtn, fsLabel, mapParent, mapHqBadge,
      avOk, avBroken, avErr,
      form, submitBtn, submitLabel, statusBox, company, website, contact, message, consent, gotcha,
    },
  };
}

test('mobile menu toggles, closes on outside click, and restores focus on Escape', () => {
  const { doc, emitDoc, els } = setupApp();
  els.menuBtn.dispatch('click');
  assert.equal(els.menu.classList.contains('hidden'), false);
  assert.equal(els.menuBtn.getAttribute('aria-expanded'), 'true');

  emitDoc('click', { target: els.outside });
  assert.equal(els.menu.classList.contains('hidden'), true);
  assert.equal(els.menuBtn.getAttribute('aria-expanded'), 'false');

  els.menuBtn.dispatch('click');
  emitDoc('keydown', { key: 'Escape' });
  assert.equal(els.menu.classList.contains('hidden'), true);
  assert.equal(doc.activeElement, els.menuBtn);
});

test('service modal traps Tab, cancels rapid close/open timers, sets inert, and restores focus', async () => {
  const { doc, bodyStyle, emitDoc, els } = setupApp();
  els.trigger.dispatch('click');
  assert.equal(els.modal.classList.contains('hidden'), false);
  assert.equal(doc.activeElement, els.modalClose);
  assert.equal(els.header.inert, true);
  assert.equal(els.main.inert, true);
  assert.equal(els.footer.inert, true);

  // Rapid close then reopen must cancel pending 200ms hide timer
  els.modalClose.dispatch('click');
  els.trigger.dispatch('click');
  await new Promise((r) => setTimeout(r, 250));
  assert.equal(els.modal.classList.contains('hidden'), false);

  // Tab wraps last -> first; Shift+Tab wraps first -> last
  doc.activeElement = els.modalDismiss;
  let prevented = false;
  emitDoc('keydown', { key: 'Tab', shiftKey: false, preventDefault: () => { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(doc.activeElement, els.modalClose);

  prevented = false;
  emitDoc('keydown', { key: 'Tab', shiftKey: true, preventDefault: () => { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(doc.activeElement, els.modalDismiss);

  // Escape closes and restores focus & inert
  emitDoc('keydown', { key: 'Escape' });
  await new Promise((r) => setTimeout(r, 250));
  assert.equal(els.modal.classList.contains('hidden'), true);
  assert.equal(els.header.inert, false);
  assert.equal(bodyStyle.overflow, '');
  assert.equal(doc.activeElement, els.trigger);
});

test('interactive map zooms around center, clamps pan, toggles Live Map, and handles fullscreen', async () => {
  const { doc, warns, emitDoc, emitWin, els } = setupApp();
  for (let i = 0; i < 4; i += 1) els.zoomIn.dispatch('click');
  assert.equal(els.mapViewport.getAttribute('transform'), 'translate(500, 300) scale(2) translate(-500, -300)');

  els.vectorMapView.dispatch('mousedown', { clientX: 0, clientY: 0 });
  emitWin('mousemove', { clientX: 5000, clientY: 5000 });
  emitWin('mouseup');
  assert.equal(els.mapViewport.getAttribute('transform'), 'translate(1200, 740) scale(2) translate(-500, -300)');

  els.btnLiveMap.dispatch('click');
  assert.equal(els.osmIframe.getAttribute('src'), 'https://osm.example/embed');
  assert.equal(els.zoomIn.classList.contains('hidden'), true);
  assert.equal(els.zoomOut.classList.contains('hidden'), true);
  assert.equal(els.mapHqBadge.classList.contains('hidden'), true);
  assert.equal(els.btnLiveMap.getAttribute('aria-pressed'), 'true');
  assert.equal(els.btnVectorMap.getAttribute('aria-pressed'), 'false');

  els.btnVectorMap.dispatch('click');
  assert.equal(els.zoomIn.classList.contains('hidden'), false);
  assert.equal(els.mapHqBadge.classList.contains('hidden'), false);
  assert.equal(els.btnVectorMap.getAttribute('aria-pressed'), 'true');

  let shouldReject = true;
  els.mapParent.requestFullscreen = () => {
    if (shouldReject) return Promise.reject(new Error('denied'));
    doc.fullscreenElement = els.mapParent;
    return Promise.resolve();
  };
  els.fsBtn.dispatch('click');
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(warns.length, 1);

  shouldReject = false;
  els.fsBtn.dispatch('click');
  await new Promise((r) => setTimeout(r, 10));
  emitDoc('fullscreenchange');
  assert.equal(els.fsLabel.textContent, 'Exit Fullscreen');
  assert.equal(els.fsBtn.getAttribute('aria-pressed'), 'true');

  els.fsBtn.dispatch('click');
  emitDoc('fullscreenchange');
  assert.equal(els.fsLabel.textContent, 'Fullscreen');
  assert.equal(els.fsBtn.getAttribute('aria-pressed'), 'false');
});

test('testimonial avatar fallback replaces broken images once', () => {
  const { els } = setupApp();
  assert.equal(els.avOk.src, 'avatar-mark.jpg');
  assert.ok(els.avBroken.src.startsWith('data:image/svg+xml,'));
  els.avErr.dispatch('error');
  assert.ok(els.avErr.src.startsWith('data:image/svg+xml,'));
});

test('inquiry form validates, handles email Reply-To, honeypot, success, and failure fallback', async () => {
  let failMode = false;
  const { doc, warns, fetchCalls, els } = setupApp({
    fetchImpl: async () => {
      if (failMode) {
        return { ok: false, status: 422, json: async () => ({ ok: false, errors: [{ message: 'Invalid' }] }) };
      }
      return { ok: true, status: 200, json: async () => ({ ok: true }) };
    },
  });

  // Missing company
  els.form.dispatch('submit');
  assert.equal(doc.activeElement, els.company);
  assert.equal(fetchCalls.length, 0);

  // Missing consent
  els.company.value = 'Acme';
  els.contact.value = 'cto@acme.com';
  els.message.value = 'Need VP Eng';
  els.form.dispatch('submit');
  assert.equal(doc.activeElement, els.consent);
  assert.equal(fetchCalls.length, 0);

  // Email contact sends Reply-To `email` and resets form
  els.consent.checked = true;
  els.website.value = 'https://acme.com';
  els.form.dispatch('submit');
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(fetchCalls.length, 1);
  assert.equal(fetchCalls[0].url, 'https://formspree.io/f/mrerwvrk');
  assert.equal(fetchCalls[0].body.email, 'cto@acme.com');
  assert.equal(els.statusBox.classList.contains('border-emerald-500/40'), true);
  assert.equal(els.company.value, '');

  // Non-email contact omits `email` field
  els.company.value = 'Beta';
  els.contact.value = '@alex_tg';
  els.message.value = 'Hiring engineers';
  els.consent.checked = true;
  els.form.dispatch('submit');
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(fetchCalls.length, 2);
  assert.equal('email' in fetchCalls[1].body, false);

  // Honeypot suppresses fetch
  els.company.value = 'Bot';
  els.contact.value = '@bot';
  els.message.value = 'spam';
  els.consent.checked = true;
  els.gotcha.value = 'filled';
  els.form.dispatch('submit');
  assert.equal(fetchCalls.length, 2);

  // HTTP failure warns and offers prefilled mailto fallback
  els.company.value = 'Gamma';
  els.contact.value = 'hr@gamma.io';
  els.message.value = 'Need CFO';
  els.consent.checked = true;
  els.gotcha.value = '';
  failMode = true;
  els.form.dispatch('submit');
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(warns.length, 1);
  assert.equal(els.submitBtn.disabled, false);
  assert.equal(els.statusBox.classList.contains('border-red-500/40'), true);
  assert.ok(els.statusBox.children.some((ch) => ch.attrs?.href?.startsWith('mailto:info@gotalent.agency')));
});
