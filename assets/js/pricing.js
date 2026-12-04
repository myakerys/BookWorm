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

// A custom design needs a description, or the customer's own design file.
const noteOk = (d, note, file) => !d.is_custom || !!file || (note || '').trim().length >= 3;

// Returns one row per cart line plus totals and a list of problems.
export function priceCart(lines, cat) {
  const idx = indexCatalog(cat);
  const rows = [];
  let regular = 0, total = 0, count = 0;
  for (const line of lines) {
    if (line.kind === 'single') {
      const d = idx.design[line.design];
      const c = d && idx.category[d.category];
      if (!d || !c) { rows.push({ line, problem: 'This design is no longer available.', regular: 0, total: 0 }); continue; }
      const qty = Math.max(1, line.qty | 0);
      const r = c.price * qty;
      let problem = '';
      if (!d.available) problem = 'Sold out — please remove it.';
      else if (!noteOk(d, line.note, line.file)) problem = 'Describe your custom design or upload it.';
      rows.push({ line, design: d, category: c, unit: c.price, qty, regular: r, total: r, problem });
      regular += r; total += r; count += qty;
    } else if (line.kind === 'bundle') {
      const b = idx.bundle[line.bundle];
      if (!b) { rows.push({ line, problem: 'This bundle is no longer available.', regular: 0, total: 0 }); continue; }
      const qty = line.sets.length;
      const reg = bundleRegular(b, idx) * qty;
      const tot = b.price * qty;
      let problem = b.available ? '' : 'This bundle is no longer available.';
      const sets = line.sets.map(set => b.slots.map((slot, i) => {
        const pick = set[i] || {};
        const d = idx.design[pick.design];
        const bad = !d || d.category !== slot || !d.available || !noteOk(d, pick.note, pick.file);
        if (bad && !problem) problem = !d ? 'Pick a design for every slot.' : !d.available ? `${d.title} is sold out — edit this bundle.` : 'Describe your custom design or upload it.';
        return { slot, category: idx.category[slot], design: d, note: pick.note || '', file: pick.file || null };
      }));
      rows.push({ line, bundle: b, unit: b.price, unitRegular: bundleRegular(b, idx), qty, regular: reg, total: tot, sets, problem });
      regular += reg; total += tot; count += qty * b.slots.length;
    }
  }
  return { rows, regular, total, savings: regular - total, count, ok: rows.length > 0 && rows.every(r => !r.problem) };
}

// Snapshot stored with an order (same shape the database produces).
export function orderItems(priced) {
  return priced.rows.map(r => r.line.kind === 'single'
    ? { kind: 'single', design_id: r.design.id, name: r.design.title, category: r.category.id, category_name: r.category.name,
        qty: r.qty, unit_price: r.unit, regular: r.regular, total: r.total, note: (r.line.note || '').trim() }
    : { kind: 'bundle', bundle_id: r.bundle.id, name: r.bundle.name, qty: r.qty, unit_price: r.unit, regular: r.regular, total: r.total,
        sets: r.sets.map(set => set.map(p => ({ category: p.slot, category_name: p.category?.name || p.slot, design_id: p.design.id, design: p.design.title, note: (p.note || '').trim() }))) });
}

// Plain-text summary used for WhatsApp messages.
export function orderText(o, rp) {
  const out = [`ORDER ${o.code}`, `Customer: ${o.customer_name}`, `Contact: ${o.contact}`];
  out.push(o.fulfillment === 'delivery' ? `Delivery: ${o.address}` : 'Self pick-up');
  out.push(`Payment: ${o.payment_method === 'cod' ? 'Cash on pick-up/delivery' : 'QRIS / transfer'}`, '', 'Items:');
  for (const it of o.items) {
    if (it.kind === 'single') {
      out.push(`• ${it.qty} × ${it.category_name} — ${it.name} (${rp(it.total)})${it.note ? `\n   custom: ${it.note}` : ''}`);
    } else {
      out.push(`• ${it.qty} × ${it.name} bundle (${rp(it.total)})`);
      it.sets.forEach((s, i) => out.push(`   ${i + 1}) ${s.map(p => p.design + (p.note ? ` [${p.note}]` : '')).join(' + ')}`));
    }
  }
  out.push('');
  if (o.discount > 0) out.push(`Bundle savings: ${rp(o.discount)}`);
  out.push(`TOTAL: ${rp(o.total)}`);
  if (o.notes) out.push(`Notes: ${o.notes}`);
  return out.join('\n');
}
