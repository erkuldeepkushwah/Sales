import { CallLogRecord, DealerRecord, ExpenseRecord } from './types';
import { parseFollowUpStatus } from './follow-ups';

export const SPREADSHEET_ID_STORAGE_KEY = 'sales_exec_spreadsheet_id_v1';
export const SPREADSHEET_NAME_STORAGE_KEY = 'sales_exec_spreadsheet_name_v1';

export const SHEET_TABS = {
  DEALERS: 'Dealers',
  CALLS: 'Daily_Visits',
  EXPENSES: 'Expenses',
} as const;

export const DEALER_HEADERS = [
  'id',
  'Dealer_ID',
  'Shop_Name',
  'Contact_Person',
  'Address',
  'State_Code',
  'City_District',
  'Salesman_Name',
  'Phone_Number',
  'GSTIN',
  'Buyer_Category',
  'Dealer_Tier',
  'Opening_Outstanding',
  'Shop_LatLong',
  'Last_Visit_Date',
  'Updated_At',
  'Salesman_Mobile',
  'Shop_Photo_URL',
  'Verified_At',
  'Location_Label',
];

export const CALL_HEADERS = [
  'id',
  'Call_ID',
  'Visit_Date',
  'Tour_Route_Name',
  'Salesman_Name',
  'Shop_Name',
  'State_Code',
  'City_District',
  'Dealer_Type',
  'Buyer_Category',
  'Live_Demo_Shown',
  'Items_Ordered',
  'Order_Value_PreGST',
  'Payment_Collected',
  'Call_Outcome',
  'Payment_Mode',
  'Follow_Up_Date',
  'Comments',
  'Next_Action',
  'Geo_Location',
  'Remarks',
  'Dispatch_Sent',
  'Created_At',
  'Follow_Up_Status',
];

export const EXPENSE_HEADERS = [
  'id',
  'Expense_ID',
  'Salesman_Name',
  'Expense_Category',
  'Amount',
  'Expense_Date',
  'Tour_Route_Name',
  'State_Code',
  'Odo_Start_KM',
  'Odo_End_KM',
  'Fuel_Expense',
  'Hotel_Food_Expense',
  'GPS_CheckIn',
  'Remarks',
  'Created_At',
];

export interface DriveSpreadsheetFile {
  id: string;
  name: string;
  modifiedTime?: string;
}

export class SheetsAuthError extends Error {
  constructor(message = 'Google session expired. Please sign in again.') {
    super(message);
    this.name = 'SheetsAuthError';
  }
}

async function googleFetch<T>(
  url: string,
  accessToken: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers || {}),
    },
  });

  if (res.status === 401) {
    throw new SheetsAuthError();
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(
      `Google API error (${res.status}): ${errText || res.statusText}`
    );
  }

  return (await res.json()) as T;
}

export async function listUserSpreadsheets(
  accessToken: string
): Promise<DriveSpreadsheetFile[]> {
  const query = encodeURIComponent(
    "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false"
  );
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,modifiedTime)&orderBy=modifiedTime%20desc&pageSize=25`;
  const data = await googleFetch<{ files?: DriveSpreadsheetFile[] }>(
    url,
    accessToken
  );
  return data.files || [];
}

export async function createDealerSpreadsheet(
  accessToken: string,
  title = 'SalesExecutive Dealer & Call Data'
): Promise<DriveSpreadsheetFile> {
  const created = await googleFetch<{
    spreadsheetId: string;
    properties?: { title?: string };
  }>('https://sheets.googleapis.com/v4/spreadsheets', accessToken, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title },
      sheets: [
        { properties: { title: SHEET_TABS.DEALERS } },
        { properties: { title: SHEET_TABS.CALLS } },
        { properties: { title: SHEET_TABS.EXPENSES } },
      ],
    }),
  });

  const spreadsheetId = created.spreadsheetId;
  await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: [
          { range: `'${SHEET_TABS.DEALERS}'!A1`, values: [DEALER_HEADERS] },
          { range: `'${SHEET_TABS.CALLS}'!A1`, values: [CALL_HEADERS] },
          { range: `'${SHEET_TABS.EXPENSES}'!A1`, values: [EXPENSE_HEADERS] },
        ],
      }),
    }
  );

  return {
    id: spreadsheetId,
    name: created.properties?.title || title,
  };
}

interface SpreadsheetMetadata {
  spreadsheetId: string;
  properties?: { title?: string };
  sheets?: Array<{ properties?: { sheetId?: number; title?: string } }>;
}

export async function ensureSpreadsheetTabs(
  accessToken: string,
  spreadsheetId: string
): Promise<{ title: string; tabTitles: string[] }> {
  const meta = await googleFetch<SpreadsheetMetadata>(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=spreadsheetId,properties.title,sheets.properties`,
    accessToken
  );

  const existingTitles = (meta.sheets || [])
    .map((s) => s.properties?.title)
    .filter((t): t is string => Boolean(t));

  const requiredTabs = [
    SHEET_TABS.DEALERS,
    SHEET_TABS.CALLS,
    SHEET_TABS.EXPENSES,
  ];
  const missingTabs = requiredTabs.filter((t) => !existingTitles.includes(t));

  if (missingTabs.length > 0) {
    await googleFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: missingTabs.map((t) => ({
            addSheet: { properties: { title: t } },
          })),
        }),
      }
    );
  }

  return {
    title: meta.properties?.title || 'Connected Spreadsheet',
    tabTitles: [...existingTitles, ...missingTabs],
  };
}

function rowsToObjects(values?: string[][]): Record<string, string>[] {
  if (!values || values.length <= 1) return [];
  const headers = values[0].map((h) => String(h).trim());
  return values.slice(1).map((row) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      if (h) obj[h] = row[i] !== undefined ? String(row[i]) : '';
    });
    return obj;
  });
}

export async function readAllFromSpreadsheet(
  accessToken: string,
  spreadsheetId: string
): Promise<{
  title: string;
  dealers: DealerRecord[];
  callLogs: CallLogRecord[];
  expenses: ExpenseRecord[];
}> {
  const { title } = await ensureSpreadsheetTabs(accessToken, spreadsheetId);

  const ranges = [
    encodeURIComponent(`'${SHEET_TABS.DEALERS}'!A1:T`),
    encodeURIComponent(`'${SHEET_TABS.CALLS}'!A1:X`),
    encodeURIComponent(`'${SHEET_TABS.EXPENSES}'!A1:O`),
  ]
    .map((r) => `ranges=${r}`)
    .join('&');

  const batch = await googleFetch<{
    valueRanges?: Array<{ range?: string; values?: string[][] }>;
  }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?${ranges}`,
    accessToken
  );

  const vr = batch.valueRanges || [];
  const dealerRows = rowsToObjects(vr[0]?.values);
  const callRows = rowsToObjects(vr[1]?.values);
  const expenseRows = rowsToObjects(vr[2]?.values);

  const dealers: DealerRecord[] = dealerRows
    .filter((r) => r.Shop_Name || r.shopName)
    .map((r, idx) => ({
      id: r.id || `dlr-sheet-${idx}`,
      dealerId: r.Dealer_ID || r.dealerId || '',
      shopName: r.Shop_Name || r.shopName || '',
      contactPerson: r.Contact_Person || r.contactPerson || '',
      address: r.Address || r.address || '',
      stateCode: (r.State_Code || r.stateCode || '') as DealerRecord['stateCode'],
      cityDistrict: r.City_District || r.cityDistrict || 'AGAR MALWA',
      salesmanName: r.Salesman_Name || r.salesmanName || '',
      contactPhone: r.Phone_Number || r.contactPhone || '',
      gstin: r.GSTIN || r.gstin || '',
      buyerCategory: (r.Buyer_Category ||
        r.buyerCategory ||
        '') as DealerRecord['buyerCategory'],
      dealerTier: (r.Dealer_Tier || r.dealerTier || '') as DealerRecord['dealerTier'],
      openingOutstanding: Number(r.Opening_Outstanding || r.openingOutstanding || 0),
      shopLatLong: r.Shop_LatLong || r.shopLatLong || '',
      salesmanMobile: r.Salesman_Mobile || r.salesmanMobile || '',
      shopPhoto: r.Shop_Photo_URL || r.Shop_Photo || r.shopPhoto || '',
      verifiedAt: r.Verified_At || r.verifiedAt || undefined,
      locationLabel: r.Location_Label || r.locationLabel || undefined,
      lastVisitDate: r.Last_Visit_Date || r.lastVisitDate || '',
      updatedAt: r.Updated_At || r.updatedAt || new Date().toISOString(),
    }));

  const callLogs: CallLogRecord[] = callRows
    .filter((r) => r.Shop_Name || r.shopName)
    .map((r, idx) => ({
      id: r.id || `call-sheet-${idx}`,
      callId: r.Call_ID || r.callId || '',
      visitDate: r.Visit_Date || r.visitDate || '',
      tourRouteName: r.Tour_Route_Name || r.tourRouteName || '',
      salesmanName: r.Salesman_Name || r.salesmanName || '',
      shopName: r.Shop_Name || r.shopName || '',
      stateCode: r.State_Code || r.stateCode || '',
      cityDistrict: r.City_District || r.cityDistrict || '',
      dealerType: r.Dealer_Type || r.dealerType || '',
      buyerCategory: r.Buyer_Category || r.buyerCategory || '',
      liveDemoShown: (r.Live_Demo_Shown ||
        r.liveDemoShown ||
        '') as CallLogRecord['liveDemoShown'],
      itemsOrdered: r.Items_Ordered || r.itemsOrdered || '',
      orderValuePreGst: Number(r.Order_Value_PreGST || r.orderValuePreGst || 0),
      paymentCollected: Number(r.Payment_Collected || r.paymentCollected || 0),
      callOutcome: (r.Call_Outcome ||
        r.callOutcome ||
        '') as CallLogRecord['callOutcome'],
      paymentMode: (r.Payment_Mode ||
        r.paymentMode ||
        '') as CallLogRecord['paymentMode'],
      followUpDate: r.Follow_Up_Date || r.Next_Followup_Date || r.followUpDate || '',
      followUpStatus: parseFollowUpStatus(r.Follow_Up_Status || r.Followup_Status || r.followUpStatus),
      callNotes: r.Comments || r.callNotes || '',
      nextAction: r.Next_Action || r.nextAction || '',
      gpsLocation: r.Geo_Location || r.GPS_Location || r.gpsLocation || '',
      shopPhoto: r.Shop_Photo || r.shopPhoto || '',
      remarks: r.Remarks || r.remarks || '',
      dispatchSent: r.Dispatch_Sent || r.dispatchSent || '',
      createdAt: r.Created_At || r.createdAt || new Date().toISOString(),
    }));

  const expenses: ExpenseRecord[] = expenseRows
    .filter((r) => r.Salesman_Name || r.salesmanName)
    .map((r, idx) => ({
      id: r.id || `exp-sheet-${idx}`,
      expenseId: r.Expense_ID || r.expenseId || '',
      salesmanName: r.Salesman_Name || r.salesmanName || '',
      category: (r.Expense_Category ||
        r.category ||
        '') as ExpenseRecord['category'],
      amount: Number(r.Amount || r.Daily_Total_Expense || r.amount || 0),
      expenseDate: r.Expense_Date || r.expenseDate || '',
      tourRouteName: r.Tour_Route_Name || r.tourRouteName || '',
      stateCode: r.State_Code || r.stateCode || '',
      odoStartKm: r.Odo_Start_KM ? Number(r.Odo_Start_KM) : null,
      odoEndKm: r.Odo_End_KM ? Number(r.Odo_End_KM) : null,
      fuelExpense: Number(r.Fuel_Expense || r.fuelExpense || 0),
      hotelFoodExpense: Number(r.Hotel_Food_Expense || r.hotelFoodExpense || 0),
      gpsCheckIn: r.GPS_CheckIn || r.gpsCheckIn || '',
      odoBillPhoto: r.Odo_Bill_Photo || r.odoBillPhoto || '',
      remarks: r.Remarks || r.remarks || '',
      createdAt: r.Created_At || r.createdAt || new Date().toISOString(),
    }));

  return { title, dealers, callLogs, expenses };
}

function dealerToValues(d: DealerRecord): (string | number)[] {
  return [
    d.id,
    d.dealerId,
    d.shopName,
    d.contactPerson,
    d.address,
    d.stateCode,
    d.cityDistrict,
    d.salesmanName,
    d.contactPhone,
    d.gstin,
    d.buyerCategory,
    d.dealerTier,
    Number(d.openingOutstanding || 0),
    d.shopLatLong,
    d.lastVisitDate,
    d.updatedAt,
    d.salesmanMobile || '',
    /^https?:\/\//i.test(d.shopPhoto || '') ? d.shopPhoto! : '',
    d.verifiedAt || '',
    d.locationLabel || '',
  ];
}

function callToValues(c: CallLogRecord): (string | number)[] {
  return [
    c.id,
    c.callId,
    c.visitDate,
    c.tourRouteName,
    c.salesmanName,
    c.shopName,
    c.stateCode || '',
    c.cityDistrict,
    c.dealerType,
    c.buyerCategory,
    c.liveDemoShown,
    c.itemsOrdered,
    Number(c.orderValuePreGst || 0),
    Number(c.paymentCollected || 0),
    c.callOutcome,
    c.paymentMode,
    c.followUpDate,
    c.callNotes,
    c.nextAction,
    c.gpsLocation,
    c.remarks || '',
    c.dispatchSent || '',
    c.createdAt,
    c.followUpStatus || '',
  ];
}

function expenseToValues(e: ExpenseRecord): (string | number)[] {
  return [
    e.id,
    e.expenseId,
    e.salesmanName,
    e.category,
    Number(e.amount || 0),
    e.expenseDate,
    e.tourRouteName || '',
    e.stateCode || '',
    e.odoStartKm ?? '',
    e.odoEndKm ?? '',
    e.fuelExpense || 0,
    e.hotelFoodExpense || 0,
    e.gpsCheckIn || '',
    e.remarks,
    e.createdAt,
  ];
}

export async function writeAllToSpreadsheet(
  accessToken: string,
  spreadsheetId: string,
  dealers: DealerRecord[],
  callLogs: CallLogRecord[],
  expenses: ExpenseRecord[]
): Promise<void> {
  await ensureSpreadsheetTabs(accessToken, spreadsheetId);

  const clearRanges = [
    `'${SHEET_TABS.DEALERS}'!A1:T`,
    `'${SHEET_TABS.CALLS}'!A1:X`,
    `'${SHEET_TABS.EXPENSES}'!A1:O`,
  ];

  await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchClear`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({ ranges: clearRanges }),
    }
  );

  await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: [
          {
            range: `'${SHEET_TABS.DEALERS}'!A1`,
            values: [DEALER_HEADERS, ...dealers.map(dealerToValues)],
          },
          {
            range: `'${SHEET_TABS.CALLS}'!A1`,
            values: [CALL_HEADERS, ...callLogs.map(callToValues)],
          },
          {
            range: `'${SHEET_TABS.EXPENSES}'!A1`,
            values: [EXPENSE_HEADERS, ...expenses.map(expenseToValues)],
          },
        ],
      }),
    }
  );
}

export async function writeTabToSpreadsheet(
  accessToken: string,
  spreadsheetId: string,
  tabName: string,
  headers: string[],
  rows: (string | number)[][]
): Promise<void> {
  await ensureSpreadsheetTabs(accessToken, spreadsheetId);

  await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(
      `'${tabName}'!A1:Z`
    )}:clear`,
    accessToken,
    { method: 'POST' }
  );

  await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(
      `'${tabName}'!A1`
    )}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        values: [headers, ...rows],
      }),
    }
  );
}

export { dealerToValues, callToValues, expenseToValues };

