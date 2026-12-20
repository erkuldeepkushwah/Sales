'use client';

import type { DealerRecord, CallLogRecord, ExpenseRecord } from './types';

export type PdfKind =
  | 'dealers' | 'visits' | 'expenses'
  | 'sales-overview' | 'state-performance' | 'salesman-performance'
  | 'daily-visit' | 'new-dealer' | 'live-demo' | 'order-report'
  | 'collection-report' | 'expense-report' | 'travel-distance' | 'followup-report';

type Row = [string, string | number | undefined | null][];
type Inputs = { dealers: DealerRecord[]; callLogs: CallLogRecord[]; expenses: ExpenseRecord[]; targets?: Record<string, number> };

const number = (value: unknown) => Number(value) || 0;
const money = (value: unknown) => 'Rs ' + number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const distance = (e: ExpenseRecord) => e.odoStartKm != null && e.odoEndKm != null && e.odoEndKm >= e.odoStartKm ? e.odoEndKm - e.odoStartKm : 0;
const row = (...values: Row): Row => values;
const group = <T,>(items: T[], getKey: (item: T) => string) => {
  const map = new Map<string, T[]>();
  for (const item of items) { const key = getKey(item) || 'Unassigned'; map.set(key, [...(map.get(key) || []), item]); }
  return map;
};

function report(kind: PdfKind, { dealers, callLogs, expenses, targets = {} }: Inputs): { title: string; entries: Row[] } {
  const orders = callLogs.filter(c => number(c.orderValuePreGst) > 0 || c.callOutcome === 'Order Booked');
  const paid = callLogs.filter(c => number(c.paymentCollected) > 0);
  const visits = callLogs.filter(c => c.visitStatus !== 'planned');
  const totals = row(
    ['Dealers', dealers.length], ['Visits', callLogs.length], ['Orders', orders.length],
    ['Order value', money(callLogs.reduce((s,c) => s + number(c.orderValuePreGst), 0))],
    ['Collection', money(callLogs.reduce((s,c) => s + number(c.paymentCollected), 0))],
    ['Expenses', money(expenses.reduce((s,e) => s + number(e.amount), 0))]
  );
  switch (kind) {
    case 'sales-overview': return { title: 'Sales Overview', entries: [totals, ...Array.from(group(callLogs, c => (c.visitDate || '').slice(0, 7)).entries()).map(([month, list]) => row(['Month', month], ['Visits', list.length], ['Orders', list.filter(c => number(c.orderValuePreGst) > 0).length], ['Order value', money(list.reduce((s,c) => s + number(c.orderValuePreGst), 0))], ['Collection', money(list.reduce((s,c) => s + number(c.paymentCollected), 0))]))] };
    case 'state-performance': return { title: 'State-wise Performance', entries: Array.from(new Set([...dealers.map(d => d.stateCode), ...callLogs.map(c => c.stateCode || ''), ...expenses.map(e => e.stateCode || '')])).sort().map(state => {
      const d = dealers.filter(x => x.stateCode === state), c = callLogs.filter(x => (x.stateCode || '') === state), e = expenses.filter(x => (x.stateCode || '') === state);
      return row(['State', state || 'Unassigned'], ['Dealers', d.length], ['Visits', c.length], ['Orders', c.filter(x => number(x.orderValuePreGst) > 0).length], ['Order value', money(c.reduce((s,x) => s + number(x.orderValuePreGst), 0))], ['Collection', money(c.reduce((s,x) => s + number(x.paymentCollected), 0))], ['Expenses', money(e.reduce((s,x) => s + number(x.amount), 0))]);
    }) };
    case 'salesman-performance': return { title: 'Salesman Performance', entries: Array.from(new Set([...dealers.map(d => d.salesmanName), ...callLogs.map(c => c.salesmanName), ...expenses.map(e => e.salesmanName)])).sort().map(name => {
      const d = dealers.filter(x => x.salesmanName === name), c = callLogs.filter(x => x.salesmanName === name), e = expenses.filter(x => x.salesmanName === name);
      const sales = c.reduce((s,x) => s + number(x.orderValuePreGst), 0), target = number(targets[name]);
      return row(['Salesman', name || 'Unassigned'], ['Dealers', d.length], ['Visits', c.length], ['Orders', c.filter(x => number(x.orderValuePreGst) > 0).length], ['Order value', money(sales)], ['Collection', money(c.reduce((s,x) => s + number(x.paymentCollected), 0))], ['Expenses', money(e.reduce((s,x) => s + number(x.amount), 0))], ['Target', money(target)], ['Achievement', target ? Math.round(sales * 100 / target) + '%' : 'N/A']);
    }) };
    case 'dealers':
    case 'new-dealer': return { title: kind === 'dealers' ? 'Dealer Master Report' : 'New Dealer Report', entries: dealers.map(d => row(['Dealer ID', d.dealerId], ['Shop', d.shopName], ['Contact', d.contactPerson], ['Phone', d.contactPhone], ['City', d.cityDistrict], ['State', d.stateCode], ['Salesman', d.salesmanName], ['Tier', d.dealerTier], ['Created / updated', d.updatedAt])) };
    case 'visits':
    case 'daily-visit': return { title: kind === 'visits' ? 'Visits & Orders Report' : 'Daily Visit Report', entries: callLogs.map(c => row(['Call ID', c.callId], ['Date', c.visitDate], ['Shop', c.shopName], ['Salesman', c.salesmanName], ['Status', c.visitStatus || 'completed'], ['Route', c.tourRouteName], ['Outcome', c.callOutcome], ['Order', money(c.orderValuePreGst)], ['Collection', money(c.paymentCollected)], ['Follow-up', c.followUpDate])) };
    case 'live-demo': return { title: 'Live Demo Report', entries: [row(['Demos shown', callLogs.filter(c => c.liveDemoShown === 'Yes').length], ['Converted', callLogs.filter(c => c.liveDemoShown === 'Yes' && number(c.orderValuePreGst) > 0).length]), ...callLogs.filter(c => c.liveDemoShown === 'Yes').map(c => row(['Date', c.visitDate], ['Shop', c.shopName], ['Salesman', c.salesmanName], ['Outcome', c.callOutcome], ['Order', money(c.orderValuePreGst)]))] };
    case 'order-report': return { title: 'Order Report', entries: [row(['Orders', orders.length], ['Total value', money(orders.reduce((s,c) => s + number(c.orderValuePreGst), 0))]), ...orders.map(c => row(['Date', c.visitDate], ['Shop', c.shopName], ['Salesman', c.salesmanName], ['Items', c.itemsOrdered], ['Value', money(c.orderValuePreGst)], ['Dispatch', c.dispatchSent]))] };
    case 'collection-report': return { title: 'Collection Report', entries: [row(['Collected', money(paid.reduce((s,c) => s + number(c.paymentCollected), 0))], ['Pending', money(Math.max(0, orders.reduce((s,c) => s + number(c.orderValuePreGst), 0) - paid.reduce((s,c) => s + number(c.paymentCollected), 0)))]), ...paid.map(c => row(['Date', c.visitDate], ['Shop', c.shopName], ['Salesman', c.salesmanName], ['Amount', money(c.paymentCollected)], ['Mode', c.paymentMode]))] };
    case 'expenses':
    case 'expense-report': return { title: kind === 'expenses' ? 'Expenses & Travel Report' : 'Expense Report', entries: [row(['Total expenses', money(expenses.reduce((s,e) => s + number(e.amount), 0))]), ...expenses.map(e => row(['Expense ID', e.expenseId], ['Date', e.expenseDate], ['Salesman', e.salesmanName], ['Category', e.category], ['Amount', money(e.amount)], ['Fuel', money(e.fuelExpense)], ['Hotel / food', money(e.hotelFoodExpense)], ['Route', e.tourRouteName], ['Distance KM', distance(e)], ['Remarks', e.remarks]))] };
    case 'travel-distance': return { title: 'Travel & Distance Report', entries: [row(['Total distance KM', expenses.reduce((s,e) => s + distance(e), 0)], ['Fuel expense', money(expenses.reduce((s,e) => s + number(e.fuelExpense), 0))]), ...expenses.filter(e => distance(e) || number(e.fuelExpense)).map(e => row(['Date', e.expenseDate], ['Salesman', e.salesmanName], ['Route', e.tourRouteName], ['Start KM', e.odoStartKm], ['End KM', e.odoEndKm], ['Distance KM', distance(e)], ['Fuel', money(e.fuelExpense)]))] };
    case 'followup-report': return { title: 'Follow-up Report', entries: callLogs.filter(c => c.callOutcome === 'Follow-Up Needed' || c.callOutcome === 'Hot Lead / Quote Sent' || Boolean(c.nextAction) || Boolean(c.followUpDate && c.followUpDate !== '1970-01-01')).map(c => row(['Visit', c.visitDate], ['Follow-up', c.followUpDate], ['Shop', c.shopName], ['Salesman', c.salesmanName], ['Outcome', c.callOutcome], ['Next action', c.nextAction], ['Notes', c.callNotes])) };
  }
}

function ascii(value: unknown): string {
  return String(value ?? '').normalize('NFKD').replace(/[^\x20-\x7e]/g, '?');
}
function pdfEscape(value: string): string { return value.replace(/[\\()]/g, '\\$&'); }
function wrap(value: string, max: number): string[] {
  const words = ascii(value).split(/\s+/); const lines: string[] = []; let line = '';
  for (const word of words) {
    if (word.length > max) {
      if (line) { lines.push(line); line = ''; }
      for (let i = 0; i < word.length; i += max) lines.push(word.slice(i, i + max));
    } else if ((line + ' ' + word).trim().length > max) { lines.push(line); line = word; }
    else line = (line + ' ' + word).trim();
  }
  if (line) lines.push(line);
  return lines.length ? lines : ['-'];
}
function createPdf(title: string, entries: Row[]): Blob {
  const pages: string[][] = [[]]; let y = 748;
  const addPage = () => { pages.push([]); y = 748; heading(); };
  const draw = (text: string, fontSize = 10, x = 45) => {
    if (y < 58) addPage();
    pages[pages.length - 1].push(`BT /F1 ${fontSize} Tf ${x} ${y} Td (${pdfEscape(text)}) Tj ET`);
    y -= fontSize + 6;
  };
  const heading = () => { draw(ascii(title), 17); draw('Sales Executive  |  ' + new Date().toLocaleString('en-IN'), 9); y -= 10; };
  heading();
  if (!entries.length) draw('No records for this report.');
  entries.forEach((entry, index) => {
    if (y < 115) addPage();
    draw(`Record ${index + 1}`, 11);
    for (const [label, value] of entry) {
      const lines = wrap(`${label}: ${value ?? '-'}`, 91);
      for (const line of lines) draw(line);
    }
    y -= 8;
  });
  const objects: string[] = [''];
  const add = (s: string) => { objects.push(s); return objects.length - 1; };
  const catalog = add(''); const root = add(''); const font = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const refs: number[] = [];
  for (const page of pages) {
    const data = page.join('\n') + '\n';
    const content = add(`<< /Length ${data.length} >>\nstream\n${data}endstream`);
    refs.push(add(`<< /Type /Page /Parent ${root} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${font} 0 R >> >> /Contents ${content} 0 R >>`));
  }
  objects[root] = `<< /Type /Pages /Count ${refs.length} /Kids [${refs.map(ref => `${ref} 0 R`).join(' ')}] >>`;
  objects[catalog] = `<< /Type /Catalog /Pages ${root} 0 R >>`;
  let result = '%PDF-1.4\n'; const offsets = [0];
  for (let i = 1; i < objects.length; i++) { offsets.push(result.length); result += `${i} 0 obj\n${objects[i]}\nendobj\n`; }
  const xref = result.length;
  result += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) result += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  result += `trailer\n<< /Size ${objects.length} /Root ${catalog} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new Blob([result], { type: 'application/pdf' });
}

export function downloadAdminPdf(kind: PdfKind, inputs: Inputs): void {
  const { title, entries } = report(kind, inputs);
  const url = URL.createObjectURL(createPdf(title, entries));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `sales-${kind}-${new Date().toISOString().slice(0, 10)}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}
