import {
  MENU_ITEMS,
  EMPANADA_FLAVORS,
  EMPANADA_PRICING,
  GARNISH_OPTIONS,
  MEAT_OPTIONS,
  STORE_INFO,
  formatARS,
  type MenuItem,
} from '../data/menu';
import { SVG_ICONS } from '../data/icons';

interface CartLine {
  key: string;
  itemId: string;
  title: string;
  detail?: string;
  unitPrice: number; // 0 when priceConfirmRequired is true
  qty: number;
  priceConfirmRequired?: boolean;
  refMin?: number;
  refMax?: number;
}

interface PersistedState {
  lines: CartLine[];
  empanadas: Record<string, number>;
  customerName?: string;
  deliveryMode?: 'delivery' | 'retiro';
  address?: string;
  addressExtra?: string;
}

const STORAGE_KEY = 'la_cautiva_cart_v1';

// Live mutable dictionary of items & availability (updated if Google Sheets CSV is connected)
const itemsById = new Map<string, MenuItem & { available: boolean }>();
for (const item of MENU_ITEMS) {
  itemsById.set(item.id, { ...item, available: true });
}

const empPricing = {
  unitPrice: EMPANADA_PRICING.unitPrice,
  dozenPrice: EMPANADA_PRICING.dozenPrice,
};

let state: PersistedState = loadState();

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        lines: Array.isArray(parsed.lines) ? parsed.lines : [],
        empanadas: parsed.empanadas && typeof parsed.empanadas === 'object' ? parsed.empanadas : {},
        customerName: parsed.customerName ?? '',
        deliveryMode: parsed.deliveryMode === 'retiro' ? 'retiro' : 'delivery',
        address: parsed.address ?? '',
        addressExtra: parsed.addressExtra ?? '',
      };
    }
  } catch {
    // ignore storage errors
  }
  return { lines: [], empanadas: {}, deliveryMode: 'delivery' };
}

function saveState(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

// ================= TOP-LAYER DIALOG HELPERS (Modern Web Guidance) =================
let supportsDisplayTransition: boolean | undefined;

function canTransitionDisplay(): boolean {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit(): boolean {
  return Boolean(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay());
}

async function closeTopLayer(dialog: HTMLDialogElement): Promise<void> {
  if (!dialog.open) return;
  if (!supportsTopLayerExit()) {
    dialog.setAttribute('data-closing', '');
    const animations = dialog.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((r) => setTimeout(r, 450)),
      ]);
    }
    if (!dialog.hasAttribute('data-closing')) return;
    dialog.removeAttribute('data-closing');
  }
  dialog.close();
}

function setupDialog(dialog: HTMLDialogElement): void {
  // Route Esc / native cancel through animated closeTopLayer
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    void closeTopLayer(dialog);
  });

  // Mandatory fallback for browsers without native `closedby` support (e.g. Safari)
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const isDialogContent =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (isDialogContent) return;
      void closeTopLayer(dialog);
    });
  }
}

// ================= TOAST FEEDBACK =================
let toastTimer: number | undefined;
function showToast(msg: string): void {
  const toast = document.getElementById('app-toast');
  if (!toast) return;
  toast.innerHTML = `${SVG_ICONS.check}<span>${escapeHtml(msg)}</span>`;
  toast.setAttribute('data-show', 'true');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.setAttribute('data-show', 'false');
  }, 2000);
}

// ================= STORE HOURS IN BUENOS AIRES TIME =================
function updateStoreStatus(): void {
  const pill = document.getElementById('store-status-pill');
  const textEl = document.getElementById('store-status-text');
  if (!pill || !textEl) return;

  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Argentina/Buenos_Aires',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);

    const weekday = parts.find((p) => p.type === 'weekday')?.value ?? 'Mon';
    const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '12') % 24;
    const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
    const mins = hour * 60 + minute;

    const isSunday = weekday === 'Sun';
    // Mon-Sat: 11:00 (660) to 16:00 (960) and 19:00 (1140) to 24:00 (1440)
    // Sun: 19:00 (1140) to 24:00 (1440)
    let isOpen = false;
    let statusMsg = '';

    if (!isSunday && mins >= 660 && mins < 960) {
      isOpen = true;
      statusMsg = 'Abierto ahora · Mediodía hasta 16:00 hs';
    } else if (mins >= 1140 && mins < 1440) {
      isOpen = true;
      statusMsg = 'Abierto ahora · Noche hasta 00:00 hs';
    } else if (!isSunday && mins < 660) {
      isOpen = false;
      statusMsg = 'Cerrado ahora · Abre hoy 11:00 hs';
    } else if (mins < 1140) {
      isOpen = false;
      statusMsg = 'Cerrado ahora · Abre hoy 19:00 hs';
    } else {
      isOpen = false;
      statusMsg = 'Cerrado · Podés dejar armado tu pedido';
    }

    pill.setAttribute('data-open', isOpen ? 'true' : 'false');
    textEl.textContent = statusMsg;
  } catch {
    textEl.textContent = 'Lun a Sáb 11-16 y 19-00 hs · Dom 19-00 hs';
  }
}

// ================= EMPANADAS MATH =================
function getTotalEmpanadasCount(): number {
  return Object.values(state.empanadas).reduce((acc, n) => acc + (n > 0 ? n : 0), 0);
}

function calculateEmpanadasTotal(count: number): {
  total: number;
  dozens: number;
  singles: number;
  savings: number;
} {
  const dozens = Math.floor(count / 12);
  const singles = count % 12;
  const total = dozens * empPricing.dozenPrice + singles * empPricing.unitPrice;
  const withoutPromo = count * empPricing.unitPrice;
  return { total, dozens, singles, savings: Math.max(0, withoutPromo - total) };
}

function getEmpanadasBreakdownText(): string {
  const parts: string[] = [];
  for (const flavor of EMPANADA_FLAVORS) {
    const qty = state.empanadas[flavor.id] ?? 0;
    if (qty > 0) {
      parts.push(`${qty} ${flavor.name}`);
    }
  }
  return parts.join(', ');
}

// ================= CART MUTATIONS & TOTALS =================
function addOrIncrementLine(newLine: Omit<CartLine, 'qty'>, qtyToAdd = 1): void {
  const existing = state.lines.find((l) => l.key === newLine.key);
  if (existing) {
    existing.qty += qtyToAdd;
  } else {
    state.lines.push({ ...newLine, qty: qtyToAdd });
  }
  saveState();
  renderCartUI();
}

function updateLineQty(key: string, delta: number): void {
  const idx = state.lines.findIndex((l) => l.key === key);
  if (idx === -1) return;
  state.lines[idx].qty += delta;
  if (state.lines[idx].qty <= 0) {
    state.lines.splice(idx, 1);
  }
  saveState();
  renderCartUI();
}

function computeCartTotals(): {
  fixedSubtotal: number;
  totalUnitsDisplay: number;
  confirmLinesCount: number;
  empCount: number;
  empCalc: ReturnType<typeof calculateEmpanadasTotal>;
} {
  let fixedSubtotal = 0;
  let lineUnits = 0;
  let confirmLinesCount = 0;

  for (const line of state.lines) {
    lineUnits += line.qty;
    if (line.priceConfirmRequired) {
      confirmLinesCount += line.qty;
    } else {
      fixedSubtotal += line.unitPrice * line.qty;
    }
  }

  const empCount = getTotalEmpanadasCount();
  const empCalc = calculateEmpanadasTotal(empCount);
  fixedSubtotal += empCalc.total;

  // Count a whole pack of empanadas as the number of empanadas or items
  const totalUnitsDisplay = lineUnits + (empCount > 0 ? empCount : 0);

  return { fixedSubtotal, totalUnitsDisplay, confirmLinesCount, empCount, empCalc };
}

// ================= UI RENDERING =================
function renderCartUI(): void {
  const { fixedSubtotal, totalUnitsDisplay, confirmLinesCount, empCount, empCalc } =
    computeCartTotals();

  // 1. Update Empanadas section UI
  for (const flavor of EMPANADA_FLAVORS) {
    const qty = state.empanadas[flavor.id] ?? 0;
    const countEl = document.querySelector<HTMLElement>(`[data-emp-count="${flavor.id}"]`);
    const rowEl = document.querySelector<HTMLElement>(`[data-emp-row="${flavor.id}"]`);
    const minusBtn = document.querySelector<HTMLButtonElement>(
      `[data-emp-step="-1"][data-flavor-id="${flavor.id}"]`
    );
    if (countEl) countEl.textContent = String(qty);
    if (rowEl) rowEl.setAttribute('data-active', qty > 0 ? 'true' : 'false');
    if (minusBtn) minusBtn.disabled = qty <= 0;
  }

  const empClearBtn = document.getElementById('btn-emp-clear');
  if (empClearBtn) empClearBtn.style.display = empCount > 0 ? 'inline-block' : 'none';

  const empText = document.getElementById('emp-progress-text');
  const empFill = document.getElementById('emp-progress-fill');
  if (empText && empFill) {
    if (empCount === 0) {
      empText.innerHTML =
        'Tocá <strong>+</strong> en cada gusto para armar tus empanadas. Al llegar a 12 se aplica solo el precio de Docena.';
      empFill.style.width = '0%';
    } else {
      const rem = empCount % 12;
      const pct = rem === 0 ? 100 : Math.round((rem / 12) * 100);
      empFill.style.width = `${pct}%`;
      if (rem === 0) {
        empText.innerHTML = `<span style="display:inline-flex;align-items:center;gap:6px;">${SVG_ICONS.sparkles}<span><strong>¡${empCalc.dozens} ${
          empCalc.dozens === 1 ? 'Docena armada' : 'Docenas armadas'
        } (${empCount} empanadas) por ${formatARS(empCalc.total)}!</strong> Ahorrás ${formatARS(
          empCalc.savings
        )}.</span></span>`;
      } else {
        const missing = 12 - rem;
        empText.innerHTML = `Llevás <strong>${empCount} ${
          empCount === 1 ? 'empanada' : 'empanadas'
        }</strong> (${formatARS(
          empCalc.total
        )}) · Sumá <strong>${missing} más</strong> para completar docena a ${formatARS(
          empPricing.dozenPrice
        )}.`;
      }
    }
  }

  // 2. Update per-item quantity badges on cards
  const qtyByItemId = new Map<string, number>();
  for (const line of state.lines) {
    qtyByItemId.set(line.itemId, (qtyByItemId.get(line.itemId) ?? 0) + line.qty);
  }
  document.querySelectorAll<HTMLElement>('[data-qty-badge]').forEach((badge) => {
    const id = badge.getAttribute('data-qty-badge') ?? '';
    const q = qtyByItemId.get(id) ?? 0;
    badge.textContent = String(q);
    badge.setAttribute('data-has-qty', q > 0 ? 'true' : 'false');
  });

  // 3. Update floating bottom bar
  const hasAnything = state.lines.length > 0 || empCount > 0;
  const floatWrap = document.getElementById('floating-cart-wrap');
  const floatCount = document.getElementById('floating-cart-count');
  const floatTotal = document.getElementById('floating-cart-total');

  if (floatWrap) floatWrap.setAttribute('data-visible', hasAnything ? 'true' : 'false');
  if (floatCount) floatCount.textContent = String(totalUnitsDisplay);
  if (floatTotal) {
    if (fixedSubtotal > 0 && confirmLinesCount > 0) {
      floatTotal.textContent = `${formatARS(fixedSubtotal)} + combinada`;
    } else if (fixedSubtotal === 0 && confirmLinesCount > 0) {
      floatTotal.textContent = 'Precio a confirmar';
    } else {
      floatTotal.textContent = formatARS(fixedSubtotal);
    }
  }

  // 4. Render Cart Dialog content
  renderCartDialogContents();
}

function renderCartDialogContents(): void {
  const linesContainer = document.getElementById('cart-lines-container');
  const summaryContainer = document.getElementById('cart-summary-container');
  if (!linesContainer || !summaryContainer) return;

  const { fixedSubtotal, confirmLinesCount, empCount, empCalc } = computeCartTotals();

  if (state.lines.length === 0 && empCount === 0) {
    linesContainer.innerHTML = `
      <div style="text-align:center; padding:18px 10px; color:var(--text-secondary);">
        Todavía no agregaste productos a tu pedido.
      </div>
    `;
    summaryContainer.innerHTML = '';
    return;
  }

  const htmlParts: string[] = [];

  for (const line of state.lines) {
    const priceDisplay = line.priceConfirmRequired
      ? `Precio a confirmar por el local${
          line.refMin && line.refMax
            ? ` (Ref: ${formatARS(line.refMin)} a ${formatARS(line.refMax)})`
            : ''
        }`
      : formatARS(line.unitPrice * line.qty);

    htmlParts.push(`
      <div class="cart-line">
        <div style="flex:1; min-width:0;">
          <p class="cart-line-title">${escapeHtml(line.title)}</p>
          ${line.detail ? `<p class="cart-line-detail">${escapeHtml(line.detail)}</p>` : ''}
          <div class="cart-line-price">${escapeHtml(priceDisplay)}</div>
        </div>
        <div class="stepper">
          <button type="button" class="stepper-btn" data-cart-key="${escapeAttr(line.key)}" data-cart-delta="-1" aria-label="Quitar uno">${SVG_ICONS.minus}</button>
          <span class="stepper-val">${line.qty}</span>
          <button type="button" class="stepper-btn stepper-btn--plus" data-cart-key="${escapeAttr(line.key)}" data-cart-delta="1" aria-label="Sumar uno">${SVG_ICONS.plus}</button>
        </div>
      </div>
    `);
  }

  if (empCount > 0) {
    const labelParts: string[] = [];
    if (empCalc.dozens > 0) {
      labelParts.push(`${empCalc.dozens} ${empCalc.dozens === 1 ? 'docena' : 'docenas'}`);
    }
    if (empCalc.singles > 0) {
      labelParts.push(`${empCalc.singles} ${empCalc.singles === 1 ? 'unidad' : 'unidades'}`);
    }

    htmlParts.push(`
      <div class="cart-line">
        <div style="flex:1; min-width:0;">
          <p class="cart-line-title">Empanadas (${empCount} — ${labelParts.join(' + ')})</p>
          <p class="cart-line-detail">${escapeHtml(getEmpanadasBreakdownText())}</p>
          <div class="cart-line-price">
            ${formatARS(empCalc.total)}
            ${
              empCalc.savings > 0
                ? `<span style="color:#15803d; font-size:0.76rem; margin-left:6px;">(Ahorrás ${formatARS(
                    empCalc.savings
                  )})</span>`
                : ''
            }
          </div>
        </div>
        <button
          type="button"
          class="cat-pill"
          data-edit-empanadas="true"
          style="font-size:0.76rem; padding:6px 10px;"
        >
          Editar gustos
        </button>
      </div>
    `);
  }

  linesContainer.innerHTML = htmlParts.join('');

  summaryContainer.innerHTML = `
    <div class="summary-row summary-row--total">
      <span>${confirmLinesCount > 0 ? 'Subtotal productos fijos' : 'Total estimado'}</span>
      <span>${formatARS(fixedSubtotal)}</span>
    </div>
    ${
      confirmLinesCount > 0
        ? `<div class="half-notice-box" style="margin-top:6px; display:flex; align-items:flex-start; gap:8px;">
            ${SVG_ICONS.pizza}
            <span>Incluye <strong>${confirmLinesCount} ${
            confirmLinesCount === 1 ? 'pizza mitad y mitad' : 'pizzas mitad y mitad'
          }</strong> cuyo valor exacto te lo confirma <strong>La Cautiva</strong> al recibir el WhatsApp según la combinación elegida.</span>
          </div>`
        : ''
    }
  `;
}

// ================= CUSTOMIZER DIALOG BUILDERS =================
type CustomizerMode =
  | { type: 'half'; defaultCategory?: 'pizzas' | 'fugazzetas' }
  | { type: 'item'; item: MenuItem };

let currentCustomizerMode: CustomizerMode | null = null;
let promo5Counts: Record<string, number> = {};

function openCustomizer(mode: CustomizerMode): void {
  const dialog = document.getElementById('customizer-dialog') as HTMLDialogElement | null;
  const titleEl = document.getElementById('customizer-title');
  const formEl = document.getElementById('customizer-form') as HTMLFormElement | null;
  const submitBtn = document.getElementById('customizer-submit-btn') as HTMLButtonElement | null;
  if (!dialog || !titleEl || !formEl || !submitBtn) return;

  currentCustomizerMode = mode;

  if (mode.type === 'half') {
    titleEl.innerHTML = `${SVG_ICONS.pizza}<span>Armar Pizza Mitad y Mitad</span>`;
    submitBtn.textContent = 'Agregar Pizza Combinada';

    const combinable = Array.from(itemsById.values()).filter(
      (i) => i.allowHalfAndHalf && i.available
    );
    const pizzasOpts = combinable
      .filter((i) => i.category === 'pizzas')
      .map(
        (i) =>
          `<option value="${i.id}" data-ch="${i.priceCh ?? 0}" data-gr="${i.priceGr ?? 0}">${escapeHtml(
            i.name
          )} (Gr. ${formatARS(i.priceGr ?? 0)})</option>`
      )
      .join('');
    const fugOpts = combinable
      .filter((i) => i.category === 'fugazzetas')
      .map(
        (i) =>
          `<option value="${i.id}" data-ch="${i.priceCh ?? 0}" data-gr="${i.priceGr ?? 0}">${escapeHtml(
            i.name
          )} (Gr. ${formatARS(i.priceGr ?? 0)})</option>`
      )
      .join('');

    const secondDefaultId =
      mode.defaultCategory === 'fugazzetas' ? 'fug-fugazzeta' : 'piz-napolitana';

    formEl.innerHTML = `
      <div class="half-notice-box">
        Elegí el tamaño y las dos mitades que quieras combinar. Como el precio varía según los ingredientes combinados, <strong>el local te confirma el valor exacto por WhatsApp</strong>.
      </div>

      <div class="field-group">
        <span class="field-label">Tamaño de la pizza</span>
        <div class="radio-pills">
          <label class="radio-pill-label">
            <input type="radio" name="halfSize" value="Grande" checked />
            <span>Grande (8 porc.)</span>
          </label>
          <label class="radio-pill-label">
            <input type="radio" name="halfSize" value="Chica" />
            <span>Chica</span>
          </label>
        </div>
      </div>

      <div class="field-group">
        <label class="field-label" for="half-select-1">1ª Mitad</label>
        <select id="half-select-1" name="half1" class="form-select">
          <optgroup label="Pizzas">${pizzasOpts}</optgroup>
          <optgroup label="Fugazzas y Fugazzetas">${fugOpts}</optgroup>
        </select>
      </div>

      <div class="field-group">
        <label class="field-label" for="half-select-2">2ª Mitad</label>
        <select id="half-select-2" name="half2" class="form-select">
          <optgroup label="Pizzas">${pizzasOpts}</optgroup>
          <optgroup label="Fugazzas y Fugazzetas">${fugOpts}</optgroup>
        </select>
      </div>

      <div class="cart-summary-box" id="half-ref-box"></div>

      <div class="field-group">
        <label class="field-label" for="half-note">Aclaración opcional</label>
        <input type="text" id="half-note" name="note" class="form-input" placeholder="Ej: Bien cocida, sin aceitunas..." />
      </div>
    `;

    const sel2 = formEl.querySelector<HTMLSelectElement>('#half-select-2');
    if (sel2 && itemsById.has(secondDefaultId)) {
      sel2.value = secondDefaultId;
    }

    const updateHalfReference = () => {
      const size =
        (formEl.querySelector<HTMLInputElement>('input[name="halfSize"]:checked')?.value as
          | 'Grande'
          | 'Chica') ?? 'Grande';
      const id1 = (formEl.querySelector<HTMLSelectElement>('#half-select-1')?.value) ?? '';
      const id2 = (formEl.querySelector<HTMLSelectElement>('#half-select-2')?.value) ?? '';
      const it1 = itemsById.get(id1);
      const it2 = itemsById.get(id2);
      const refBox = document.getElementById('half-ref-box');
      if (!it1 || !it2 || !refBox) return;

      const p1 = size === 'Grande' ? (it1.priceGr ?? 0) : (it1.priceCh ?? 0);
      const p2 = size === 'Grande' ? (it2.priceGr ?? 0) : (it2.priceCh ?? 0);
      const minP = Math.min(p1, p2);
      const maxP = Math.max(p1, p2);

      // Also update option labels for Chica vs Grande clarity
      refBox.innerHTML = `
        <div style="font-size:0.84rem; color:var(--text-secondary);">
          <strong>Combinación:</strong> ½ ${escapeHtml(it1.name)} + ½ ${escapeHtml(it2.name)} (${size})
        </div>
        <div style="font-size:0.86rem; font-weight:800; color:var(--brand-burgundy);">
          Referencia en carta: entre ${formatARS(minP)} y ${formatARS(maxP)} · Precio final a confirmar por WhatsApp
        </div>
      `;
    };

    formEl.addEventListener('change', updateHalfReference);
    updateHalfReference();

    dialog.showModal();
    return;
  }

  // Item customization
  const { item } = mode;
  titleEl.textContent = item.name;
  submitBtn.textContent = `Agregar · ${formatARS(item.price ?? 0)}`;

  if (item.promoEmpanadasCount) {
    // Promo 5: choose 6 empanadas!
    const targetCount = item.promoEmpanadasCount;
    promo5Counts = {};

    const rowsHtml = EMPANADA_FLAVORS.map(
      (f) => `
      <div class="emp-flavor-row" data-p5-row="${f.id}">
        <span class="emp-flavor-name">${escapeHtml(f.name)}</span>
        <div class="stepper">
          <button type="button" class="stepper-btn" data-p5-delta="-1" data-p5-id="${f.id}" disabled>${SVG_ICONS.minus}</button>
          <span class="stepper-val" data-p5-val="${f.id}">0</span>
          <button type="button" class="stepper-btn stepper-btn--plus" data-p5-delta="1" data-p5-id="${f.id}">${SVG_ICONS.plus}</button>
        </div>
      </div>
    `
    ).join('');

    formEl.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
        <span class="field-label" id="p5-counter-label">Elegí las ${targetCount} empanadas (0 / ${targetCount})</span>
        <button type="button" class="cat-pill" id="btn-p5-variadas">Surtidas a elección del local</button>
      </div>
      <div style="display:grid; gap:7px;">${rowsHtml}</div>
    `;

    const syncP5UI = () => {
      const sum = Object.values(promo5Counts).reduce((a, b) => a + b, 0);
      const lbl = document.getElementById('p5-counter-label');
      if (lbl) {
        lbl.innerHTML =
          sum === targetCount
            ? `<span style="display:inline-flex;align-items:center;gap:5px;color:#15803d;">${SVG_ICONS.check}<span>¡Listas las ${targetCount} empanadas! (${sum} / ${targetCount})</span></span>`
            : `Elegí las ${targetCount} empanadas (${sum} / ${targetCount})`;
      }
      for (const f of EMPANADA_FLAVORS) {
        const q = promo5Counts[f.id] ?? 0;
        const valEl = formEl.querySelector<HTMLElement>(`[data-p5-val="${f.id}"]`);
        const minusBtn = formEl.querySelector<HTMLButtonElement>(
          `[data-p5-delta="-1"][data-p5-id="${f.id}"]`
        );
        const plusBtn = formEl.querySelector<HTMLButtonElement>(
          `[data-p5-delta="1"][data-p5-id="${f.id}"]`
        );
        if (valEl) valEl.textContent = String(q);
        if (minusBtn) minusBtn.disabled = q <= 0;
        if (plusBtn) plusBtn.disabled = sum >= targetCount;
      }
      submitBtn.disabled = sum !== targetCount;
      submitBtn.style.opacity = sum === targetCount ? '1' : '0.55';
    };

    formEl.onclick = (ev) => {
      const target = ev.target as HTMLElement;
      const stepBtn = target.closest<HTMLButtonElement>('[data-p5-delta]');
      if (stepBtn) {
        const fid = stepBtn.getAttribute('data-p5-id') ?? '';
        const delta = Number(stepBtn.getAttribute('data-p5-delta') ?? '0');
        const currentSum = Object.values(promo5Counts).reduce((a, b) => a + b, 0);
        const nextVal = (promo5Counts[fid] ?? 0) + delta;
        if (nextVal < 0 || (delta > 0 && currentSum >= targetCount)) return;
        promo5Counts[fid] = nextVal;
        syncP5UI();
        return;
      }
      if (target.closest('#btn-p5-variadas')) {
        addOrIncrementLine({
          key: `${item.id}::surtidas`,
          itemId: item.id,
          title: `Promo ${item.promoNumber}: ${item.name}`,
          detail: 'Empanadas: 6 surtidas a elección del local',
          unitPrice: item.price ?? 0,
        });
        submitBtn.disabled = false;
        submitBtn.style.opacity = '1';
        void closeTopLayer(dialog);
        showToast(`Promo ${item.promoNumber} agregada`);
      }
    };

    syncP5UI();
    dialog.showModal();
    return;
  }

  // Reset custom onclick handler from Promo 5
  formEl.onclick = null;
  submitBtn.disabled = false;
  submitBtn.style.opacity = '1';

  if (item.kind === 'sandwich') {
    formEl.innerHTML = `
      <div class="field-group">
        <span class="field-label">¿De qué lo preferís?</span>
        <div class="radio-pills">
          ${MEAT_OPTIONS.map(
            (m, i) => `
            <label class="radio-pill-label">
              <input type="radio" name="meat" value="${m}" ${i === 0 ? 'checked' : ''} />
              <span>De ${m}</span>
            </label>
          `
          ).join('')}
        </div>
      </div>
      <div class="field-group">
        <label class="field-label" for="item-note">Aclaración opcional</label>
        <input type="text" id="item-note" name="note" class="form-input" placeholder="Ej: Sin mayonesa, bien tostado..." />
      </div>
    `;
  } else if (item.kind === 'milanesa') {
    formEl.innerHTML = `
      <div class="field-group">
        <span class="field-label">1. Elegí Carne o Pollo</span>
        <div class="radio-pills">
          ${MEAT_OPTIONS.map(
            (m, i) => `
            <label class="radio-pill-label">
              <input type="radio" name="meat" value="${m}" ${i === 0 ? 'checked' : ''} />
              <span>De ${m}</span>
            </label>
          `
          ).join('')}
        </div>
      </div>
      <div class="field-group">
        <span class="field-label">2. Guarnición incluida</span>
        <div class="radio-pills">
          ${GARNISH_OPTIONS.map(
            (g, i) => `
            <label class="radio-pill-label">
              <input type="radio" name="garnish" value="${g}" ${i === 0 ? 'checked' : ''} />
              <span>${g}</span>
            </label>
          `
          ).join('')}
        </div>
      </div>
      <div class="field-group">
        <label class="field-label" for="item-note">Aclaración opcional</label>
        <input type="text" id="item-note" name="note" class="form-input" placeholder="Ej: Fritas sin sal..." />
      </div>
    `;
  } else if (item.kind === 'pollo_guarn') {
    formEl.innerHTML = `
      <div class="field-group">
        <span class="field-label">Elegí la guarnición incluida</span>
        <div class="radio-pills">
          ${GARNISH_OPTIONS.map(
            (g, i) => `
            <label class="radio-pill-label">
              <input type="radio" name="garnish" value="${g}" ${i === 0 ? 'checked' : ''} />
              <span>${g}</span>
            </label>
          `
          ).join('')}
        </div>
      </div>
      <div class="field-group">
        <label class="field-label" for="item-note">Aclaración opcional</label>
        <input type="text" id="item-note" name="note" class="form-input" placeholder="Ej: Bien dorado..." />
      </div>
    `;
  } else if (item.kind === 'pasta') {
    const sauces = Array.from(itemsById.values()).filter(
      (s) => s.category === 'salsas' && s.available
    );
    formEl.innerHTML = `
      <div class="field-group">
        <span class="field-label">¿Con qué salsa acompañás tus ${escapeHtml(item.name)}?</span>
        <div style="display:grid; gap:7px;">
          ${sauces
            .map(
              (s, idx) => `
            <label class="radio-pill-label" style="justify-content:space-between; padding-inline:14px;">
              <span>
                <input type="radio" name="sauceId" value="${s.id}" ${idx === 0 ? 'checked' : ''} />
                <span style="margin-left:6px;">${escapeHtml(s.name)}</span>
              </span>
              <strong>+${formatARS(s.price ?? 0)}</strong>
            </label>
          `
            )
            .join('')}
          <label class="radio-pill-label" style="justify-content:space-between; padding-inline:14px;">
            <span>
              <input type="radio" name="sauceId" value="none" />
              <span style="margin-left:6px;">Sin salsa (solo la pasta)</span>
            </span>
            <strong>+$0</strong>
          </label>
        </div>
      </div>
    `;

    const updatePastaBtnPrice = () => {
      const sauceId =
        formEl.querySelector<HTMLInputElement>('input[name="sauceId"]:checked')?.value ?? 'none';
      const sauce = sauceId !== 'none' ? itemsById.get(sauceId) : undefined;
      const total = (item.price ?? 0) + (sauce?.price ?? 0);
      submitBtn.textContent = `Agregar · ${formatARS(total)}`;
    };
    formEl.onchange = updatePastaBtnPrice;
    updatePastaBtnPrice();
  }

  dialog.showModal();
}

// ================= GOOGLE SHEETS LIVE CSV SYNC =================
function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let current: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    if (inQuotes) {
      if (ch === '"') {
        if (csvText[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      current.push(field.trim());
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && csvText[i + 1] === '\n') i++;
      current.push(field.trim());
      if (current.some((cell) => cell.length > 0)) {
        rows.push(current);
      }
      current = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || current.length > 0) {
    current.push(field.trim());
    if (current.some((cell) => cell.length > 0)) {
      rows.push(current);
    }
  }
  return rows;
}

function parseCleanPrice(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return undefined;
  const num = Number(digits);
  return Number.isFinite(num) && num > 0 ? num : undefined;
}

async function syncPricesFromGoogleSheet(csvUrl: string): Promise<void> {
  try {
    const sep = csvUrl.includes('?') ? '&' : '?';
    const res = await fetch(`${csvUrl}${sep}_t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return;
    const text = (await res.text()).replace(/^\uFEFF/, '');
    const rows = parseCsvRows(text);
    if (rows.length < 2) return;

    const header = rows[0].map((h) => h.toLowerCase().trim());
    const idxId = header.indexOf('id');
    const idxUnico = header.indexOf('precio_unico');
    const idxCh = header.indexOf('precio_chica');
    const idxGr = header.indexOf('precio_grande');
    const idxDisp = header.indexOf('disponible');
    if (idxId === -1) return;

    let updatedAny = false;

    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      const id = row[idxId];
      if (!id) continue;

      const pUnico = idxUnico >= 0 ? parseCleanPrice(row[idxUnico]) : undefined;
      const pCh = idxCh >= 0 ? parseCleanPrice(row[idxCh]) : undefined;
      const pGr = idxGr >= 0 ? parseCleanPrice(row[idxGr]) : undefined;
      const dispVal = idxDisp >= 0 ? (row[idxDisp] ?? 'SI').toUpperCase() : 'SI';
      const isAvailable = dispVal !== 'NO' && dispVal !== 'FALSE' && dispVal !== '0';

      if (id === EMPANADA_PRICING.unitId && pUnico) {
        empPricing.unitPrice = pUnico;
        document.querySelectorAll('[data-emp-unit-display]').forEach((el) => {
          el.textContent = formatARS(pUnico);
        });
        updatedAny = true;
        continue;
      }
      if (id === EMPANADA_PRICING.dozenId && pUnico) {
        empPricing.dozenPrice = pUnico;
        document.querySelectorAll('[data-emp-dozen-display]').forEach((el) => {
          el.textContent = formatARS(pUnico);
        });
        updatedAny = true;
        continue;
      }

      const item = itemsById.get(id);
      if (!item) continue;

      if (pUnico !== undefined) {
        item.price = pUnico;
        document.querySelectorAll(`[data-price-single="${id}"]`).forEach((el) => {
          el.textContent = formatARS(pUnico);
        });
      }
      if (pCh !== undefined) {
        item.priceCh = pCh;
        document.querySelectorAll(`[data-price-ch="${id}"]`).forEach((el) => {
          el.textContent = formatARS(pCh);
        });
      }
      if (pGr !== undefined) {
        item.priceGr = pGr;
        document.querySelectorAll(`[data-price-gr="${id}"]`).forEach((el) => {
          el.textContent = formatARS(pGr);
        });
      }

      item.available = isAvailable;
      const cardEl = document.querySelector<HTMLElement>(`[data-menu-item="${id}"]`);
      if (cardEl) {
        cardEl.setAttribute('data-out-of-stock', isAvailable ? 'false' : 'true');
      }
      updatedAny = true;
    }

    if (updatedAny) {
      const badge = document.getElementById('sheets-sync-badge');
      if (badge) badge.setAttribute('data-visible', 'true');
      renderCartUI();
    }
  } catch {
    // Fallback silently to static prices if offline or Sheet URL unreachable
  }
}

// ================= WHATSAPP MESSAGE BUILDER =================
function buildWhatsAppMessage(formData: FormData): string {
  const deliveryMode = formData.get('deliveryMode') === 'retiro' ? 'retiro' : 'delivery';
  const customerName = String(formData.get('customerName') ?? '').trim();
  const address = String(formData.get('address') ?? '').trim();
  const addressExtra = String(formData.get('addressExtra') ?? '').trim();
  const paymentMethod = String(formData.get('paymentMethod') ?? 'Efectivo').trim();
  const cashAmount = String(formData.get('cashAmount') ?? '').trim();
  const notes = String(formData.get('notes') ?? '').trim();

  const { fixedSubtotal, confirmLinesCount, empCount, empCalc } = computeCartTotals();

  const lines: string[] = [];
  lines.push(`*NUEVO PEDIDO — ${STORE_INFO.name.toUpperCase()}*`);
  lines.push('━━━━━━━━━━━━━━━━━━');
  lines.push(`*Cliente:* ${customerName}`);

  if (deliveryMode === 'delivery') {
    lines.push('*Entrega:* Envío a domicilio');
    lines.push(`*Dirección:* ${address}${addressExtra ? ` (${addressExtra})` : ''}`);
  } else {
    lines.push(`*Entrega:* Retira por el local (${STORE_INFO.address})`);
  }

  lines.push('');
  lines.push('*DETALLE DEL PEDIDO:*');

  for (const item of state.lines) {
    if (item.priceConfirmRequired) {
      lines.push(`• ${item.qty}x *${item.title}* — _Precio a confirmar_`);
    } else {
      lines.push(`• ${item.qty}x *${item.title}* — ${formatARS(item.unitPrice * item.qty)}`);
    }
    if (item.detail) {
      lines.push(`   ↳ ${item.detail}`);
    }
  }

  if (empCount > 0) {
    const packDesc: string[] = [];
    if (empCalc.dozens > 0) {
      packDesc.push(`${empCalc.dozens} ${empCalc.dozens === 1 ? 'Docena' : 'Docenas'}`);
    }
    if (empCalc.singles > 0) {
      packDesc.push(`${empCalc.singles} ${empCalc.singles === 1 ? 'unidad' : 'unidades'}`);
    }
    lines.push(`• ${empCount}x *Empanadas (${packDesc.join(' + ')})* — ${formatARS(empCalc.total)}`);
    lines.push(`   ↳ ${getEmpanadasBreakdownText()}`);
  }

  lines.push('');
  if (confirmLinesCount > 0) {
    if (fixedSubtotal > 0) {
      lines.push(`*Subtotal productos de carta:* ${formatARS(fixedSubtotal)}`);
    }
    lines.push(
      `*A confirmar:* ${confirmLinesCount} ${
        confirmLinesCount === 1 ? 'pizza mitad y mitad' : 'pizzas mitad y mitad'
      } (según combinación)`
    );
  } else {
    lines.push(`*Total del pedido:* ${formatARS(fixedSubtotal)}`);
  }

  if (paymentMethod === 'Efectivo' && cashAmount) {
    lines.push(`*Pago:* Efectivo (abona con ${cashAmount})`);
  } else {
    lines.push(`*Pago:* ${paymentMethod}`);
  }

  if (notes) {
    lines.push(`*Nota:* ${notes}`);
  }

  return lines.join('\n');
}

// ================= UTILS =================
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(str: string): string {
  return escapeHtml(str).replace(/'/g, '&#39;');
}

function normalizeSearch(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

// ================= BOOTSTRAP & EVENT DELEGATION =================
function init(): void {
  updateStoreStatus();
  window.setInterval(updateStoreStatus, 60_000);

  // Setup all top-layer dialogs
  document.querySelectorAll<HTMLDialogElement>('dialog.app-dialog').forEach(setupDialog);

  // Hydrate persisted customer inputs
  const nameInput = document.getElementById('cust-name') as HTMLInputElement | null;
  const addrInput = document.getElementById('cust-address') as HTMLInputElement | null;
  const addrExtraInput = document.getElementById('cust-address-extra') as HTMLInputElement | null;
  if (nameInput && state.customerName) nameInput.value = state.customerName;
  if (addrInput && state.address) addrInput.value = state.address;
  if (addrExtraInput && state.addressExtra) addrExtraInput.value = state.addressExtra;

  const syncCheckoutVisibility = () => {
    const mode =
      document.querySelector<HTMLInputElement>('input[name="deliveryMode"]:checked')?.value ??
      'delivery';
    const addrWrap = document.getElementById('delivery-address-fields');
    if (addrWrap && addrInput) {
      const isDelivery = mode === 'delivery';
      addrWrap.style.display = isDelivery ? 'grid' : 'none';
      addrInput.required = isDelivery;
    }

    const pay =
      document.querySelector<HTMLInputElement>('input[name="paymentMethod"]:checked')?.value ??
      'Efectivo';
    const cashGroup = document.getElementById('cash-change-group');
    if (cashGroup) {
      cashGroup.style.display = pay === 'Efectivo' ? 'grid' : 'none';
    }
  };

  if (state.deliveryMode === 'retiro') {
    const r = document.querySelector<HTMLInputElement>(
      'input[name="deliveryMode"][value="retiro"]'
    );
    if (r) r.checked = true;
  }
  syncCheckoutVisibility();

  document.getElementById('checkout-form')?.addEventListener('change', syncCheckoutVisibility);

  // Interactive coin glint when tapping the La Cautiva emblem
  const logoCoin = document.getElementById('hero-logo-coin');
  logoCoin?.addEventListener('click', () => {
    const shine = logoCoin.querySelector<HTMLElement>('.coin-shine-layer');
    logoCoin.animate(
      [
        { transform: 'scale(1) rotateY(0deg)' },
        { transform: 'scale(1.05) rotateY(16deg) rotateX(4deg)' },
        { transform: 'scale(0.99) rotateY(-6deg)' },
        { transform: 'scale(1) rotateY(0deg)' },
      ],
      { duration: 650, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
    shine?.animate(
      [{ filter: 'brightness(1)' }, { filter: 'brightness(1.5)' }, { filter: 'brightness(1)' }],
      { duration: 550 }
    );
  });

  // Global delegated clicks
  document.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;

    // Close dialog button
    const closeBtn = target.closest<HTMLElement>('[data-close-dialog]');
    if (closeBtn) {
      const id = closeBtn.getAttribute('data-close-dialog') ?? '';
      const dlg = document.getElementById(id) as HTMLDialogElement | null;
      if (dlg) void closeTopLayer(dlg);
      return;
    }

    // Showcase jump card
    const jumpCard = target.closest<HTMLElement>('[data-jump-item]');
    if (jumpCard) {
      const itemId = jumpCard.getAttribute('data-jump-item') ?? '';
      const el = document.getElementById(`item-${itemId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.animate(
          [
            { boxShadow: '0 0 0 0 rgba(201, 34, 40, 0)' },
            { boxShadow: '0 0 0 4px rgba(201, 34, 40, 0.55)' },
            { boxShadow: '0 0 0 0 rgba(201, 34, 40, 0)' },
          ],
          { duration: 1200 }
        );
      }
      return;
    }

    // Photo lightbox
    const photoBtn = target.closest<HTMLElement>('[data-open-photo]');
    if (photoBtn) {
      const src = photoBtn.getAttribute('data-open-photo') ?? '';
      const cap = photoBtn.getAttribute('data-photo-caption') ?? STORE_INFO.name;
      const dlg = document.getElementById('photo-dialog') as HTMLDialogElement | null;
      const img = document.getElementById('photo-dialog-img') as HTMLImageElement | null;
      const ttl = document.getElementById('photo-dialog-title');
      if (dlg && img && ttl) {
        img.src = src;
        img.alt = cap;
        ttl.textContent = cap;
        dlg.showModal();
      }
      return;
    }

    // Open Half & Half builder
    const halfBtn = target.closest<HTMLElement>('[data-open-half]');
    if (halfBtn) {
      const cat = halfBtn.getAttribute('data-open-half') as 'pizzas' | 'fugazzetas';
      openCustomizer({ type: 'half', defaultCategory: cat });
      return;
    }

    // Quick add sized item (Chica / Grande)
    const sizeBtn = target.closest<HTMLElement>('[data-action="quick-add-size"]');
    if (sizeBtn) {
      const id = sizeBtn.getAttribute('data-item-id') ?? '';
      const size = (sizeBtn.getAttribute('data-size') as 'Chica' | 'Grande') ?? 'Grande';
      const item = itemsById.get(id);
      if (!item || !item.available) return;
      const unitPrice = size === 'Grande' ? (item.priceGr ?? 0) : (item.priceCh ?? 0);
      addOrIncrementLine({
        key: `${item.id}::${size}`,
        itemId: item.id,
        title: `${item.name} (${size})`,
        unitPrice,
      });
      showToast(`${item.name} ${size} agregada`);
      return;
    }

    // Quick add single-price item / promo
    const quickBtn = target.closest<HTMLElement>('[data-action="quick-add"]');
    if (quickBtn) {
      const id = quickBtn.getAttribute('data-item-id') ?? '';
      const item = itemsById.get(id);
      if (!item || !item.available) return;
      const title =
        item.kind === 'promo' ? `Promo ${item.promoNumber}: ${item.name}` : item.name;
      addOrIncrementLine({
        key: item.id,
        itemId: item.id,
        title,
        unitPrice: item.price ?? 0,
      });
      showToast(`${title} agregado`);
      return;
    }

    // Open Customizer for item
    const custBtn = target.closest<HTMLElement>('[data-action="customize"]');
    if (custBtn) {
      const id = custBtn.getAttribute('data-item-id') ?? '';
      const item = itemsById.get(id);
      if (!item || !item.available) return;
      openCustomizer({ type: 'item', item });
      return;
    }

    // Empanada inline +/- stepper
    const empStepBtn = target.closest<HTMLButtonElement>('[data-emp-step]');
    if (empStepBtn) {
      const fid = empStepBtn.getAttribute('data-flavor-id') ?? '';
      const delta = Number(empStepBtn.getAttribute('data-emp-step') ?? '0');
      const next = Math.max(0, (state.empanadas[fid] ?? 0) + delta);
      if (next === 0) {
        delete state.empanadas[fid];
      } else {
        state.empanadas[fid] = next;
      }
      saveState();
      renderCartUI();
      return;
    }

    // Empanadas quick half-dozen
    if (target.closest('#btn-emp-half-dozen')) {
      state.empanadas['carne'] = (state.empanadas['carne'] ?? 0) + 2;
      state.empanadas['jyq'] = (state.empanadas['jyq'] ?? 0) + 2;
      state.empanadas['pollo'] = (state.empanadas['pollo'] ?? 0) + 2;
      saveState();
      renderCartUI();
      showToast('½ Docena clásica sumada');
      return;
    }

    // Empanadas clear
    if (target.closest('#btn-emp-clear')) {
      state.empanadas = {};
      saveState();
      renderCartUI();
      return;
    }

    // Open cart dialog
    if (target.closest('#btn-open-cart')) {
      const cartDlg = document.getElementById('cart-dialog') as HTMLDialogElement | null;
      if (cartDlg) {
        renderCartDialogContents();
        cartDlg.showModal();
      }
      return;
    }

    // Cart line +/- stepper
    const cartDeltaBtn = target.closest<HTMLButtonElement>('[data-cart-key]');
    if (cartDeltaBtn) {
      const key = cartDeltaBtn.getAttribute('data-cart-key') ?? '';
      const delta = Number(cartDeltaBtn.getAttribute('data-cart-delta') ?? '0');
      updateLineQty(key, delta);
      return;
    }

    // Jump back to empanadas section from cart
    if (target.closest('[data-edit-empanadas]')) {
      const cartDlg = document.getElementById('cart-dialog') as HTMLDialogElement | null;
      if (cartDlg) void closeTopLayer(cartDlg);
      document.getElementById('sec-empanadas')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    // Clear entire cart
    if (target.closest('#btn-clear-cart')) {
      state.lines = [];
      state.empanadas = {};
      saveState();
      renderCartUI();
      const cartDlg = document.getElementById('cart-dialog') as HTMLDialogElement | null;
      if (cartDlg) void closeTopLayer(cartDlg);
      showToast('Pedido vaciado');
    }
  });

  // Customizer form submit
  const custForm = document.getElementById('customizer-form') as HTMLFormElement | null;
  custForm?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const dlg = document.getElementById('customizer-dialog') as HTMLDialogElement | null;
    if (!currentCustomizerMode || !dlg) return;

    const fd = new FormData(custForm);

    if (currentCustomizerMode.type === 'half') {
      const size = (fd.get('halfSize') as 'Grande' | 'Chica') ?? 'Grande';
      const id1 = String(fd.get('half1') ?? '');
      const id2 = String(fd.get('half2') ?? '');
      const note = String(fd.get('note') ?? '').trim();
      const it1 = itemsById.get(id1);
      const it2 = itemsById.get(id2);
      if (!it1 || !it2) return;

      const p1 = size === 'Grande' ? (it1.priceGr ?? 0) : (it1.priceCh ?? 0);
      const p2 = size === 'Grande' ? (it2.priceGr ?? 0) : (it2.priceCh ?? 0);

      // If user picked the exact same flavor on both halves, add as regular whole pizza!
      if (it1.id === it2.id) {
        addOrIncrementLine({
          key: `${it1.id}::${size}::${note}`,
          itemId: it1.id,
          title: `${it1.name} (${size})`,
          detail: note || undefined,
          unitPrice: p1,
        });
        void closeTopLayer(dlg);
        showToast(`${it1.name} ${size} agregada`);
        return;
      }

      const detailParts = [`½ ${it1.name} + ½ ${it2.name}`];
      if (note) detailParts.push(`Nota: ${note}`);

      addOrIncrementLine({
        key: `half::${size}::${[it1.id, it2.id].sort().join('+')}::${note}`,
        itemId: 'half-pizza',
        title: `Pizza ${size} Mitad y Mitad`,
        detail: detailParts.join(' · '),
        unitPrice: 0,
        priceConfirmRequired: true,
        refMin: Math.min(p1, p2),
        refMax: Math.max(p1, p2),
      });
      void closeTopLayer(dlg);
      showToast('Pizza Mitad y Mitad agregada');
      return;
    }

    const { item } = currentCustomizerMode;

    if (item.promoEmpanadasCount) {
      const sum = Object.values(promo5Counts).reduce((a, b) => a + b, 0);
      if (sum !== item.promoEmpanadasCount) return;
      const detail = EMPANADA_FLAVORS.filter((f) => (promo5Counts[f.id] ?? 0) > 0)
        .map((f) => `${promo5Counts[f.id]} ${f.name}`)
        .join(', ');

      addOrIncrementLine({
        key: `${item.id}::${detail}`,
        itemId: item.id,
        title: `Promo ${item.promoNumber}: ${item.name}`,
        detail: `Empanadas: ${detail}`,
        unitPrice: item.price ?? 0,
      });
      void closeTopLayer(dlg);
      showToast(`Promo ${item.promoNumber} agregada`);
      return;
    }

    if (item.kind === 'sandwich') {
      const meat = String(fd.get('meat') ?? 'Carne');
      const note = String(fd.get('note') ?? '').trim();
      const detail = [`De ${meat}`, note].filter(Boolean).join(' · ');
      addOrIncrementLine({
        key: `${item.id}::${detail}`,
        itemId: item.id,
        title: item.name,
        detail,
        unitPrice: item.price ?? 0,
      });
    } else if (item.kind === 'milanesa') {
      const meat = String(fd.get('meat') ?? 'Carne');
      const garnish = String(fd.get('garnish') ?? 'Papas fritas');
      const note = String(fd.get('note') ?? '').trim();
      const detail = [`De ${meat}`, `Guarnición: ${garnish}`, note].filter(Boolean).join(' · ');
      addOrIncrementLine({
        key: `${item.id}::${detail}`,
        itemId: item.id,
        title: item.name,
        detail,
        unitPrice: item.price ?? 0,
      });
    } else if (item.kind === 'pollo_guarn') {
      const garnish = String(fd.get('garnish') ?? 'Papas fritas');
      const note = String(fd.get('note') ?? '').trim();
      const detail = [`Guarnición: ${garnish}`, note].filter(Boolean).join(' · ');
      addOrIncrementLine({
        key: `${item.id}::${detail}`,
        itemId: item.id,
        title: item.name,
        detail,
        unitPrice: item.price ?? 0,
      });
    } else if (item.kind === 'pasta') {
      const sauceId = String(fd.get('sauceId') ?? 'none');
      const sauce = sauceId !== 'none' ? itemsById.get(sauceId) : undefined;
      const total = (item.price ?? 0) + (sauce?.price ?? 0);
      addOrIncrementLine({
        key: `${item.id}::${sauceId}`,
        itemId: item.id,
        title: sauce ? `${item.name} + ${sauce.name}` : `${item.name} (sin salsa)`,
        unitPrice: total,
      });
    }

    void closeTopLayer(dlg);
    showToast(`${item.name} agregado`);
  });

  // Checkout submit -> Send to WhatsApp
  const checkoutForm = document.getElementById('checkout-form') as HTMLFormElement | null;
  checkoutForm?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (state.lines.length === 0 && getTotalEmpanadasCount() === 0) return;

    const fd = new FormData(checkoutForm);
    state.customerName = String(fd.get('customerName') ?? '').trim();
    state.deliveryMode = fd.get('deliveryMode') === 'retiro' ? 'retiro' : 'delivery';
    state.address = String(fd.get('address') ?? '').trim();
    state.addressExtra = String(fd.get('addressExtra') ?? '').trim();
    saveState();

    const message = buildWhatsAppMessage(fd);
    const waUrl = `https://wa.me/${STORE_INFO.whatsappPrimary}?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  });

  // Live instant search filter
  const searchInput = document.getElementById('menu-search-input') as HTMLInputElement | null;
  const searchClear = document.getElementById('menu-search-clear');

  const applySearch = () => {
    const q = normalizeSearch(searchInput?.value.trim() ?? '');
    if (searchClear) searchClear.setAttribute('data-visible', q.length > 0 ? 'true' : 'false');

    document.querySelectorAll<HTMLElement>('.menu-section').forEach((sec) => {
      const cards = sec.querySelectorAll<HTMLElement>('[data-search-text]');
      let visibleInSec = 0;

      cards.forEach((card) => {
        const hay = normalizeSearch(card.getAttribute('data-search-text') ?? '');
        const match = q.length === 0 || hay.includes(q);
        card.setAttribute('data-hidden', match ? 'false' : 'true');
        card.style.display = match ? '' : 'none';
        if (match) visibleInSec++;
      });

      sec.setAttribute('data-hidden', visibleInSec === 0 ? 'true' : 'false');
    });
  };

  searchInput?.addEventListener('input', applySearch);
  searchClear?.addEventListener('click', () => {
    if (!searchInput) return;
    searchInput.value = '';
    applySearch();
    searchInput.focus();
  });

  // Active category pill highlight while scrolling
  const catLinks = new Map<string, HTMLElement>();
  document.querySelectorAll<HTMLElement>('[data-cat-link]').forEach((el) => {
    const id = el.getAttribute('data-cat-link');
    if (id) catLinks.set(id, el);
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const catId = entry.target.id.replace(/^sec-/, '');
            catLinks.forEach((pill, id) => {
              const active = id === catId;
              pill.setAttribute('data-active', active ? 'true' : 'false');
              if (active) {
                pill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
              }
            });
            break;
          }
        }
      },
      { rootMargin: '-130px 0px -65% 0px', threshold: 0 }
    );

    document.querySelectorAll('.menu-section').forEach((sec) => observer.observe(sec));
  }

  // Initial cart render
  renderCartUI();

  // Optional Google Sheets CSV live sync (from env var or ?sheet= URL param)
  const params = new URLSearchParams(window.location.search);
  const envSheetUrl = document.body.getAttribute('data-sheet-csv-url') ?? '';
  const sheetUrl = params.get('sheet') || envSheetUrl;
  if (sheetUrl) {
    void syncPricesFromGoogleSheet(sheetUrl);
  }
}

init();
