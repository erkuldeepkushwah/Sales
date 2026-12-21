import { CallLogRecord, DealerRecord, ExpenseRecord } from './types';
import { parseFollowUpStatus } from './follow-ups';

export const GOOGLE_SHEET_URL_STORAGE_KEY = 'sales_exec_google_sheet_url_v1';

export const APPS_SCRIPT_TEMPLATE = `// Paste this in Google Sheets -> Extensions -> Apps Script
// Deploy as Web App: Execute as "Me", Who has access: "Anyone"

const TABS = {
  DEALERS: 'Dealers',
  CALLS: 'Daily_Visits',
  EXPENSES: 'Expenses',
};

const HEADERS = {
  DEALERS: [
    'id', 'Dealer_ID', 'Shop_Name', 'Contact_Person', 'Address',
    'State_Code', 'City_District', 'Salesman_Name', 'Phone_Number',
    'GSTIN', 'Buyer_Category', 'Dealer_Tier', 'Opening_Outstanding',
    'Shop_LatLong', 'Last_Visit_Date', 'Updated_At'
  ],
  CALLS: [
    'id', 'Call_ID', 'Visit_Date', 'Tour_Route_Name', 'Salesman_Name',
    'Shop_Name', 'State_Code', 'City_District', 'Dealer_Type',
    'Buyer_Category', 'Live_Demo_Shown', 'Items_Ordered',
    'Order_Value_PreGST', 'Payment_Collected', 'Call_Outcome',
    'Payment_Mode', 'Follow_Up_Date', 'Comments', 'Next_Action',
    'Geo_Location', 'Remarks', 'Dispatch_Sent', 'Created_At', 'Follow_Up_Status'
  ],
  EXPENSES: [
    'id', 'Expense_ID', 'Salesman_Name', 'Expense_Category',
    'Amount', 'Expense_Date', 'Tour_Route_Name', 'State_Code',
    'Odo_Start_KM', 'Odo_End_KM', 'Fuel_Expense', 'Hotel_Food_Expense',
    'GPS_CheckIn', 'Remarks', 'Created_At'
  ],
};

function getOrCreateSheet(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
  } else if (name === TABS.CALLS && sheet.getLastColumn() === headers.length - 1) {
    const existing = sheet.getRange(1, 1, 1, headers.length - 1).getValues()[0];
    if (existing.every((header, i) => String(header) === headers[i])) {
      sheet.getRange(1, headers.length).setValue(headers[headers.length - 1]);
    }
  }
  return sheet;
}

function sheetToObjects(sheet) {
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];
  const headers = values[0];
  return values.slice(1).map((row) => {
    const obj = {};
    headers.forEach((h, i) => {
      obj[String(h)] = row[i];
    });
    return obj;
  });
}

function upsertRow(sheet, id, rowArray) {
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(id)) {
        sheet.getRange(i + 2, 1, 1, rowArray.length).setValues([rowArray]);
        return;
      }
    }
  }
  sheet.appendRow(rowArray);
}

function deleteRowById(sheet, id) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return;
  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (let i = ids.length - 1; i >= 0; i--) {
    if (String(ids[i][0]) === String(id)) {
      sheet.deleteRow(i + 2);
    }
  }
}

function jsonOut(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  const dSheet = getOrCreateSheet(TABS.DEALERS, HEADERS.DEALERS);
  const cSheet = getOrCreateSheet(TABS.CALLS, HEADERS.CALLS);
  const eSheet = getOrCreateSheet(TABS.EXPENSES, HEADERS.EXPENSES);

  return jsonOut({
    ok: true,
    dealers: sheetToObjects(dSheet),
    callLogs: sheetToObjects(cSheet),
    expenses: sheetToObjects(eSheet),
  });
}

function dealerToRow(d) {
  return [
    d.id, d.dealerId, d.shopName, d.contactPerson, d.address,
    d.stateCode, d.cityDistrict, d.salesmanName, d.contactPhone,
    d.gstin, d.buyerCategory, d.dealerTier, Number(d.openingOutstanding || 0),
    d.shopLatLong, d.lastVisitDate, d.updatedAt
  ];
}

function callToRow(c) {
  return [
    c.id, c.callId, c.visitDate, c.tourRouteName, c.salesmanName,
    c.shopName, c.stateCode || '', c.cityDistrict, c.dealerType,
    c.buyerCategory, c.liveDemoShown, c.itemsOrdered,
    Number(c.orderValuePreGst || 0), Number(c.paymentCollected || 0),
    c.callOutcome, c.paymentMode, c.followUpDate, c.callNotes,
    c.nextAction, c.gpsLocation, c.remarks || '', c.dispatchSent || '', c.createdAt, c.followUpStatus || ''
  ];
}

function expenseToRow(x) {
  return [
    x.id, x.expenseId, x.salesmanName, x.category,
    Number(x.amount || 0), x.expenseDate, x.tourRouteName || '',
    x.stateCode || '', x.odoStartKm ?? '', x.odoEndKm ?? '',
    Number(x.fuelExpense || 0), Number(x.hotelFoodExpense || 0),
    x.gpsCheckIn || '', x.remarks, x.createdAt
  ];
}

function doPost(e) {
  const payload = JSON.parse(e.postData.contents || '{}');
  const action = payload.action;

  if (action === 'upsertDealer' && payload.record) {
    const s = getOrCreateSheet(TABS.DEALERS, HEADERS.DEALERS);
    upsertRow(s, payload.record.id, dealerToRow(payload.record));
  } else if (action === 'deleteDealer' && payload.id) {
    const s = getOrCreateSheet(TABS.DEALERS, HEADERS.DEALERS);
    deleteRowById(s, payload.id);
  } else if (action === 'upsertCall' && payload.record) {
    const s = getOrCreateSheet(TABS.CALLS, HEADERS.CALLS);
    upsertRow(s, payload.record.id, callToRow(payload.record));
  } else if (action === 'deleteCall' && payload.id) {
    const s = getOrCreateSheet(TABS.CALLS, HEADERS.CALLS);
    deleteRowById(s, payload.id);
  } else if (action === 'upsertExpense' && payload.record) {
    const s = getOrCreateSheet(TABS.EXPENSES, HEADERS.EXPENSES);
    upsertRow(s, payload.record.id, expenseToRow(payload.record));
  } else if (action === 'deleteExpense' && payload.id) {
    const s = getOrCreateSheet(TABS.EXPENSES, HEADERS.EXPENSES);
    deleteRowById(s, payload.id);
  } else if (action === 'syncAll') {
    const dSheet = getOrCreateSheet(TABS.DEALERS, HEADERS.DEALERS);
    const cSheet = getOrCreateSheet(TABS.CALLS, HEADERS.CALLS);
    const eSheet = getOrCreateSheet(TABS.EXPENSES, HEADERS.EXPENSES);
    (payload.dealers || []).forEach((d) => upsertRow(dSheet, d.id, dealerToRow(d)));
    (payload.callLogs || []).forEach((c) => upsertRow(cSheet, c.id, callToRow(c)));
    (payload.expenses || []).forEach((x) => upsertRow(eSheet, x.id, expenseToRow(x)));
  }

  return jsonOut({ ok: true });
}`;

export interface SheetFetchResult {
  dealers: DealerRecord[];
  callLogs: CallLogRecord[];
  expenses: ExpenseRecord[];
}

export function getConfiguredSheetUrl(): string {
  if (typeof window === 'undefined') {
    return process.env.NEXT_PUBLIC_GOOGLE_SHEET_URL || '';
  }
  try {
    const saved = window.localStorage.getItem(GOOGLE_SHEET_URL_STORAGE_KEY);
    if (saved && saved.trim()) return saved.trim();
  } catch {
    // Ignore storage read errors
  }
  return (process.env.NEXT_PUBLIC_GOOGLE_SHEET_URL || '').trim();
}

export function saveConfiguredSheetUrl(url: string) {
  if (typeof window === 'undefined') return;
  try {
    const clean = url.trim();
    if (clean) {
      window.localStorage.setItem(GOOGLE_SHEET_URL_STORAGE_KEY, clean);
    } else {
      window.localStorage.removeItem(GOOGLE_SHEET_URL_STORAGE_KEY);
    }
  } catch {
    // Ignore storage write errors
  }
}

export function isValidSheetWebhookUrl(url: string): boolean {
  const clean = url.trim();
  if (!clean) return false;
  try {
    const parsed = new URL(clean);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function mapRawDealer(row: Record<string, unknown>): DealerRecord {
  return {
    id: String(row.id || `dlr-${Date.now()}`),
    dealerId: String(row.Dealer_ID ?? row.dealerId ?? ''),
    shopName: String(row.Shop_Name ?? row.shopName ?? ''),
    contactPerson: String(row.Contact_Person ?? row.contactPerson ?? ''),
    address: String(row.Address ?? row.address ?? ''),
    stateCode: String(row.State_Code ?? row.stateCode ?? '') as DealerRecord['stateCode'],
    cityDistrict: String(row.City_District ?? row.cityDistrict ?? 'AGAR MALWA'),
    salesmanName: String(row.Salesman_Name ?? row.salesmanName ?? ''),
    contactPhone: String(row.Phone_Number ?? row.contactPhone ?? ''),
    gstin: String(row.GSTIN ?? row.gstin ?? ''),
    buyerCategory: String(
      row.Buyer_Category ?? row.buyerCategory ?? ''
    ) as DealerRecord['buyerCategory'],
    dealerTier: String(
      row.Dealer_Tier ?? row.dealerTier ?? ''
    ) as DealerRecord['dealerTier'],
    openingOutstanding: Number(
      row.Opening_Outstanding ?? row.openingOutstanding ?? 0
    ),
    shopLatLong: String(row.Shop_LatLong ?? row.shopLatLong ?? ''),
    salesmanMobile: String(row.Salesman_Mobile ?? row.salesmanMobile ?? ''),
    shopPhoto: String(row.Shop_Photo_URL ?? row.Shop_Photo ?? row.shopPhoto ?? ''),
    verifiedAt: String(row.Verified_At ?? row.verifiedAt ?? '') || undefined,
    locationLabel: String(row.Location_Label ?? row.locationLabel ?? '') || undefined,
    lastVisitDate: String(row.Last_Visit_Date ?? row.lastVisitDate ?? ''),
    updatedAt: String(row.Updated_At ?? row.updatedAt ?? new Date().toISOString()),
  };
}

function mapRawCall(row: Record<string, unknown>): CallLogRecord {
  return {
    id: String(row.id || `call-${Date.now()}`),
    callId: String(row.Call_ID ?? row.callId ?? ''),
    visitDate: String(row.Visit_Date ?? row.visitDate ?? ''),
    tourRouteName: String(row.Tour_Route_Name ?? row.tourRouteName ?? ''),
    salesmanName: String(row.Salesman_Name ?? row.salesmanName ?? ''),
    shopName: String(row.Shop_Name ?? row.shopName ?? ''),
    stateCode: String(row.State_Code ?? row.stateCode ?? ''),
    cityDistrict: String(row.City_District ?? row.cityDistrict ?? ''),
    dealerType: String(row.Dealer_Type ?? row.dealerType ?? ''),
    buyerCategory: String(row.Buyer_Category ?? row.buyerCategory ?? ''),
    liveDemoShown: String(
      row.Live_Demo_Shown ?? row.liveDemoShown ?? ''
    ) as CallLogRecord['liveDemoShown'],
    itemsOrdered: String(row.Items_Ordered ?? row.itemsOrdered ?? ''),
    orderValuePreGst: Number(
      row.Order_Value_PreGST ?? row.orderValuePreGst ?? 0
    ),
    paymentCollected: Number(
      row.Payment_Collected ?? row.paymentCollected ?? 0
    ),
    callOutcome: String(
      row.Call_Outcome ?? row.callOutcome ?? ''
    ) as CallLogRecord['callOutcome'],
    paymentMode: String(
      row.Payment_Mode ?? row.paymentMode ?? ''
    ) as CallLogRecord['paymentMode'],
    followUpDate: String(row.Follow_Up_Date ?? row.Next_Followup_Date ?? row.followUpDate ?? ''),
    followUpStatus: parseFollowUpStatus(row.Follow_Up_Status ?? row.Followup_Status ?? row.followUpStatus),
    callNotes: String(row.Comments ?? row.callNotes ?? ''),
    nextAction: String(row.Next_Action ?? row.nextAction ?? ''),
    gpsLocation: String(row.Geo_Location ?? row.GPS_Location ?? row.gpsLocation ?? ''),
    shopPhoto: String(row.Shop_Photo ?? row.shopPhoto ?? ''),
    remarks: String(row.Remarks ?? row.remarks ?? ''),
    dispatchSent: String(row.Dispatch_Sent ?? row.dispatchSent ?? ''),
    createdAt: String(row.Created_At ?? row.createdAt ?? new Date().toISOString()),
  };
}

function mapRawExpense(row: Record<string, unknown>): ExpenseRecord {
  return {
    id: String(row.id || `exp-${Date.now()}`),
    expenseId: String(row.Expense_ID ?? row.expenseId ?? ''),
    salesmanName: String(row.Salesman_Name ?? row.salesmanName ?? ''),
    category: String(
      row.Expense_Category ?? row.category ?? ''
    ) as ExpenseRecord['category'],
    amount: Number(row.Amount ?? row.Daily_Total_Expense ?? row.amount ?? 0),
    expenseDate: String(row.Expense_Date ?? row.expenseDate ?? ''),
    tourRouteName: String(row.Tour_Route_Name ?? row.tourRouteName ?? ''),
    stateCode: String(row.State_Code ?? row.stateCode ?? ''),
    odoStartKm: row.Odo_Start_KM == null || row.Odo_Start_KM === '' ? null : Number(row.Odo_Start_KM),
    odoEndKm: row.Odo_End_KM == null || row.Odo_End_KM === '' ? null : Number(row.Odo_End_KM),
    fuelExpense: Number(row.Fuel_Expense ?? row.fuelExpense ?? 0),
    hotelFoodExpense: Number(row.Hotel_Food_Expense ?? row.hotelFoodExpense ?? 0),
    gpsCheckIn: String(row.GPS_CheckIn ?? row.gpsCheckIn ?? ''),
    odoBillPhoto: String(row.Odo_Bill_Photo ?? row.odoBillPhoto ?? ''),
    remarks: String(row.Remarks ?? row.remarks ?? ''),
    createdAt: String(row.Created_At ?? row.createdAt ?? new Date().toISOString()),
  };
}

export async function fetchAllFromGoogleSheet(
  url: string
): Promise<SheetFetchResult> {
  const separator = url.includes('?') ? '&' : '?';
  const res = await fetch(`${url}${separator}action=readAll`, {
    method: 'GET',
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`Sheet request failed (${res.status})`);
  }
  const data = (await res.json()) as {
    ok?: boolean;
    dealers?: Record<string, unknown>[];
    callLogs?: Record<string, unknown>[];
    expenses?: Record<string, unknown>[];
  };
  return {
    dealers: Array.isArray(data.dealers)
      ? data.dealers.map(mapRawDealer).filter((d) => d.shopName)
      : [],
    callLogs: Array.isArray(data.callLogs)
      ? data.callLogs.map(mapRawCall).filter((c) => c.shopName)
      : [],
    expenses: Array.isArray(data.expenses)
      ? data.expenses.map(mapRawExpense).filter((e) => e.salesmanName)
      : [],
  };
}

export async function postToGoogleSheet(
  url: string,
  payload: Record<string, unknown>
): Promise<void> {
  const res = await fetch(url, {
    method: 'POST',
    redirect: 'follow',
    // Use text/plain to avoid CORS preflight OPTIONS on Google Apps Script
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Sheet write failed (${res.status})`);
  }
}

