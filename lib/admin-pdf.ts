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
    case 'expense-report': return { title: kind === 'expenses' ? 'Expenses & Travel Report' : 'Expense Report', entries: [row(['Total expenses', money(expenses.reduce((s,e) => s + number(e.amount), 0))]), ...expenses.map(e => row(['Expense ID', e.expenseId], ['Date', e.expenseDate], ['Salesman', e.salesmanName], ['Category', e.category], ['Amount', money(e.amount)], ['Fuel', money(e.fuelExpense)], ['Hotel / food', money(e.hotelFoodExpense)], ['Route', e.tourRouteName], ['Distance KM', distance(e)], ['Remarks', readableRemarks(e.remarks)]))] };
    case 'travel-distance': return { title: 'Travel & Distance Report', entries: [row(['Total distance KM', expenses.reduce((s,e) => s + distance(e), 0)], ['Fuel expense', money(expenses.reduce((s,e) => s + number(e.fuelExpense), 0))]), ...expenses.filter(e => distance(e) || number(e.fuelExpense)).map(e => row(['Date', e.expenseDate], ['Salesman', e.salesmanName], ['Route', e.tourRouteName], ['Start KM', e.odoStartKm], ['End KM', e.odoEndKm], ['Distance KM', distance(e)], ['Fuel', money(e.fuelExpense)]))] };
    case 'followup-report': return { title: 'Follow-up Report', entries: callLogs.filter(c => c.callOutcome === 'Follow-Up Needed' || c.callOutcome === 'Hot Lead / Quote Sent' || Boolean(c.nextAction) || Boolean(c.followUpDate && c.followUpDate !== '1970-01-01')).map(c => row(['Visit', c.visitDate], ['Follow-up', c.followUpDate], ['Shop', c.shopName], ['Salesman', c.salesmanName], ['Outcome', c.callOutcome], ['Next action', c.nextAction], ['Notes', c.callNotes])) };
  }
}

function readableRemarks(value: unknown): string {
  const raw = String(value ?? '').trim();
  if (!raw.startsWith('{')) return raw || '-';
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    const note = data.Remarks ?? data.remarks ?? data.Description ?? data.description ?? data.Note ?? data.note;
    return note ? String(note) : '-';
  } catch { return raw; }
}

function ascii(value: unknown): string {
  return String(value ?? '').normalize('NFKD').replace(/[^\x20-\x7e]/g, '?');
}
function pdfEscape(value: string): string { return value.replace(/[\\()]/g, '\\$&'); }
function splitCell(value: string, width: number): string[] {
  const maxChars = Math.max(7, Math.floor((width - 10) / 4.8));
  const words = ascii(value).split(/\s+/);
  const lines: string[] = []; let line = '';
  for (const word of words) {
    if (word.length > maxChars) {
      if (line) { lines.push(line); line = ''; }
      for (let i = 0; i < word.length; i += maxChars) lines.push(word.slice(i, i + maxChars));
    } else if ((line + ' ' + word).trim().length > maxChars) {
      if (line) lines.push(line);
      line = word;
    } else line = (line + ' ' + word).trim();
  }
  if (line) lines.push(line);
  return lines.length ? lines : ['-'];
}

function createPdf(title: string, entries: Row[]): Blob {
  // A4 landscape. Split wide reports into column groups so no cell is clipped.
  const pageWidth = 842, pageHeight = 595, left = 38, right = 804;
  const pages: string[][] = [];
  const columns = Array.from(new Set(entries.flatMap(entry => entry.map(([label]) => label))));
  if (!columns.length) columns.push('Details');
  const columnGroups: string[][] = [];
  for (let index = 0; index < columns.length; index += 7) columnGroups.push(columns.slice(index, index + 7));

  function addPage(): string[] { const page: string[] = []; pages.push(page); return page; }
  const text = (page: string[], value: string, x: number, y: number, size = 8, color = '0.04 0.15 0.32') => {
    page.push(`${color} rg BT /F1 ${size} Tf ${x.toFixed(1)} ${y.toFixed(1)} Td (${pdfEscape(ascii(value))}) Tj ET`);
  };
  const fill = (page: string[], x: number, y: number, width: number, height: number, rgb: string) => {
    page.push(`${rgb} rg ${x.toFixed(1)} ${y.toFixed(1)} ${width.toFixed(1)} ${height.toFixed(1)} re f`);
  };
  const line = (page: string[], x1: number, y1: number, x2: number, y2: number) => {
    page.push(`0.82 0.86 0.93 RG 0.5 w ${x1.toFixed(1)} ${y1.toFixed(1)} m ${x2.toFixed(1)} ${y2.toFixed(1)} l S`);
  };
  const cellSizes = (group: string[]) => {
    const available = right - left - 37;
    const weights = group.map(label => Math.min(2.2, Math.max(1, label.length / 12)));
    const sum = weights.reduce((total, weight) => total + weight, 0);
    return [37, ...weights.map(weight => available * weight / sum)];
  };
  const drawHeader = (page: string[], group: string[], sizes: number[], groupIndex: number) => {
    fill(page, left, 522, right - left, 42, '0.04 0.20 0.47');
    page.push('1 1 1 rg');
    text(page, title, left + 10, 539, 16, '1 1 1');
    text(page, `Sales Executive | ${new Date().toLocaleDateString('en-IN')} | Columns ${groupIndex + 1}/${columnGroups.length}`, left + 10, 527, 8, '1 1 1');
    page.push('0.04 0.15 0.32 rg');
    fill(page, left, 493, right - left, 28, '0.88 0.93 1');
    let x = left;
    ['#', ...group].forEach((label, index) => {
      splitCell(label, sizes[index]).slice(0, 2).forEach((part, n) => text(page, part, x + 5, 509 - n * 9, 8));
      x += sizes[index];
    });
    line(page, left, 493, right, 493);
  };
  columnGroups.forEach((group, groupIndex) => {
    const sizes = cellSizes(group);
    let page = addPage(), y = 493;
    drawHeader(page, group, sizes, groupIndex);
    if (!entries.length) {
      text(page, 'No records for this report.', left + 10, y - 22, 10);
      return;
    }
    entries.forEach((entry, rowIndex) => {
      const fields = new Map(entry.map(([label, value]) => [label, String(value ?? '-')]));
      const values = [String(rowIndex + 1), ...group.map(label => fields.get(label) ?? '-')];
      const cells = values.map((value, col) => splitCell(value, sizes[col]));
      const rowHeight = Math.max(23, Math.max(...cells.map(cell => cell.length)) * 11 + 10);
      if (y - rowHeight < 42) {
        page = addPage();
        drawHeader(page, group, sizes, groupIndex);
        y = 493;
      }
      if (rowIndex % 2 === 0) fill(page, left, y - rowHeight, right - left, rowHeight, '0.97 0.98 1');
      let x = left;
      cells.forEach((cell, col) => {
        cell.forEach((part, lineIndex) => text(page, part, x + 5, y - 14 - lineIndex * 11, 8));
        x += sizes[col];
        line(page, x, y - rowHeight, x, y);
      });
      y -= rowHeight;
      line(page, left, y, right, y);
    });
  });

  const objects: string[] = [''];
  const add = (value: string) => { objects.push(value); return objects.length - 1; };
  const catalog = add(''), root = add(''), font = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const refs: number[] = [];
  pages.forEach((page, index) => {
    text(page, `Page ${index + 1} / ${pages.length}`, right - 75, 23, 8);
    const data = page.join('\n') + '\n';
    const content = add(`<< /Length ${data.length} >>\nstream\n${data}endstream`);
    refs.push(add(`<< /Type /Page /Parent ${root} 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 ${font} 0 R >> >> /Contents ${content} 0 R >>`));
  });
  objects[root] = `<< /Type /Pages /Count ${refs.length} /Kids [${refs.map(ref => `${ref} 0 R`).join(' ')}] >>`;
  objects[catalog] = `<< /Type /Catalog /Pages ${root} 0 R >>`;
  let result = '%PDF-1.4\n'; const offsets = [0];
  for (let index = 1; index < objects.length; index++) {
    offsets.push(result.length);
    result += `${index} 0 obj\n${objects[index]}\nendobj\n`;
  }
  const xref = result.length;
  result += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let index = 1; index < offsets.length; index++) result += `${String(offsets[index]).padStart(10, '0')} 00000 n \n`;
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
