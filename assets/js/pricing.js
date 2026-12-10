// Price calculation shared by the cart, checkout and preview backend.
// The live database recalculates everything itself in place_order(),
// so prices can never be changed from the browser.

export function indexCatalog(cat) {
  return {
    design: Object.fromEntries(cat.designs.map(d => [d.id, d])),
    category: Object.fromEntries(cat.categories.map(c => [c.id, c])),
    bundle: Object.fromEntries(cat.bundles.map(b => [b.id, b])),
  };
}

export const bundleRegular = (b, idx) => b.slots.reduce((a, s) => a + (idx.category[s]?.price || 0), 0);

// Design fee for a custom bookmark we design for the customer: one price for the whole bookmark (both sides),
// set by its most detailed side. Customers who upload their own design pay no design fee.
// Staff set the three prices in the dashboard (settings.design_fees); these are the starting values.
export const LEVELS = ['simple', 'medium', 'detail'];
export const LEVEL_NAME = { simple: 'Simple', medium: 'Medium', detail: 'Detailed' };
export const designFees = s => ({ simple: 2000, medium: 4000, detail: 7000, ...(s?.design_fees || {}) });
const needsLevel = (d, file) => !!d?.is_custom && !file;
// fee for one bookmark, or null when a level still has to be picked
const feeOf = (d, pick, fees) => !needsLevel(d, pick.file || pick.own) ? 0 : LEVELS.includes(pick.level) ? +fees[pick.level] || 0 : null;
// A custom design needs a description and a level, or the customer's own design file.
const noteOk = (d, note, file) => !d.is_custom || !!file || (note || '').trim().length >= 3;
const customProblem = (d, p, fees) => !noteOk(d, p.note, p.file || p.own) ? 'Describe your custom design or upload it.'
  : feeOf(d, p, fees) == null ? 'Pick how detailed your design is.' : '';

// Returns one row per cart line plus totals and a list of problems.
export function priceCart(lines, cat) {
  const idx = indexCatalog(cat);
  const fees = designFees(cat.settings);
  const rows = [];
  let regular = 0, total = 0, count = 0;
  for (const line of lines) {
    if (line.kind === 'single') {
      const d = idx.design[line.design];
      const c = d && idx.category[d.category];
      if (!d || !c) { rows.push({ line, problem: 'This design is no longer available.', regular: 0, total: 0 }); continue; }
      const qty = Math.max(1, line.qty | 0);
      const fee = feeOf(d, line, fees) || 0;
      const r = (c.price + fee) * qty;
      let problem = '';
      if (!d.available) problem = 'Sold out, please remove it.';
      else problem = customProblem(d, line, fees);
      rows.push({ line, design: d, category: c, unit: c.price, fee, level: fee ? line.level : '', qty, regular: r, total: r, problem });
      regular += r; total += r; count += qty;
    } else if (line.kind === 'bundle') {
      const b = idx.bundle[line.bundle];
      if (!b) { rows.push({ line, problem: 'This bundle is no longer available.', regular: 0, total: 0 }); continue; }
      const qty = line.sets.length;
      let problem = b.available ? '' : 'This bundle is no longer available.', feeSum = 0;
      const sets = line.sets.map(set => b.slots.map((slot, i) => {
        const pick = set[i] || {};
        const d = idx.design[pick.design];
        const custom = d && d.category === slot && d.available ? customProblem(d, pick, fees) : '';
        const bad = !d || d.category !== slot || !d.available || !!custom;
        if (bad && !problem) problem = !d ? 'Pick a design for every slot.' : !d.available ? `${d.title} is sold out, edit this bundle.` : custom;
        const fee = d ? feeOf(d, pick, fees) || 0 : 0;
        feeSum += fee;
        return { slot, category: idx.category[slot], design: d, note: pick.note || '', file: pick.file || null, fee, level: fee ? pick.level : '' };
      }));
      // design fees are added on top: the bundle saving stays the same
      const reg = bundleRegular(b, idx) * qty + feeSum;
      const tot = b.price * qty + feeSum;
      rows.push({ line, bundle: b, unit: b.price, unitRegular: bundleRegular(b, idx), qty, regular: reg, total: tot, fees: feeSum, sets, problem });
      regular += reg; total += tot; count += qty * b.slots.length;
    }
  }
  return { rows, regular, total, savings: regular - total, count, ok: rows.length > 0 && rows.every(r => !r.problem) };
}

// Snapshot stored with an order (same shape the database produces).
export function orderItems(priced) {
  return priced.rows.map(r => r.line.kind === 'single'
    ? { kind: 'single', design_id: r.design.id, name: r.design.title, category: r.category.id, category_name: r.category.name,
        qty: r.qty, unit_price: r.unit, regular: r.regular, total: r.total, note: (r.line.note || '').trim(),
        ...(r.fee ? { design_level: r.level, design_fee: r.fee } : {}) }
    : { kind: 'bundle', bundle_id: r.bundle.id, name: r.bundle.name, qty: r.qty, unit_price: r.unit, regular: r.regular, total: r.total,
        sets: r.sets.map(set => set.map(p => ({ category: p.slot, category_name: p.category?.name || p.slot, design_id: p.design.id, design: p.design.title, note: (p.note || '').trim(),
          ...(p.fee ? { design_level: p.level, design_fee: p.fee } : {}) }))) });
}

// "Design: Medium +Rp4.000" for an order item or a bundle pick (empty when there's no design fee).
export const feeLabel = (it, rp) => it?.design_fee ? `Design: ${LEVEL_NAME[it.design_level] || it.design_level} +${rp(it.design_fee)}` : '';

// Plain-text summary used for WhatsApp messages.
export function orderText(o, rp) {
  const out = [`ORDER ${o.code}`, `Customer: ${o.customer_name}`, `Contact: ${o.contact}`];
  out.push(o.fulfillment === 'delivery' ? `Delivery: ${o.address}` : 'Self pick-up');
  out.push(`Payment: ${o.payment_method === 'cod' ? 'Cash on pick-up/delivery' : 'QRIS / transfer'}`, '', 'Items:');
  for (const it of o.items) {
    if (it.kind === 'single') {
      out.push(`• ${it.qty} × ${it.category_name}: ${it.name} (${rp(it.total)})${it.design_fee ? `\n   ${feeLabel(it, rp)}` : ''}${it.note ? `\n   custom: ${it.note}` : ''}`);
    } else {
      out.push(`• ${it.qty} × ${it.name} bundle (${rp(it.total)})`);
      it.sets.forEach((s, i) => out.push(`   ${i + 1}) ${s.map(p => p.design + (p.design_fee ? ` (${feeLabel(p, rp)})` : '') + (p.note ? ` [${p.note}]` : '')).join(' + ')}`));
    }
  }
  out.push('');
  if (o.discount > 0) out.push(`Bundle savings: ${rp(o.discount)}`);
  out.push(`TOTAL: ${rp(o.total)}`);
  if (o.notes) out.push(`Notes: ${o.notes}`);
  return out.join('\n');
}
