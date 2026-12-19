import {
  BuyerCategory,
  CallLogRecord,
  CallOutcome,
  DealerRecord,
  DealerTier,
  ExpenseCategory,
  ExpenseRecord,
  PaymentMode,
  StateCode,
} from './types';

export const INITIAL_SHOPS: string[] = [
  'ASHOK INDUSTRIES',
  'B.R.ELECTRONIC AND ELECTRICALS',
  'BALAJI TRADERS',
  'BALAJI WAREHOUSE',
  'GAWALI ELECTRIC SALES AND SERVICE',
  'M/S RITESH ELECTRICS',
  'M/s Soni Electric And System',
  '(K.S. Rastogi(Shri Sadguru Enterprises )',
  '2 INFOTECH SALES AND SERVICE',
  '3RD EYE SOLUTIONS',
  '3S ELECTRO SECURE',
  '4D COMPASS INFOSOLUTIONS PVT LTD., INDORE',
  '007 COMPUTECH,',
  '7 MANGOES SPORT ARENA',
  '9 TELECOM AND SECURITY',
  '21st CENTURY COMPUTERS',
  '99 CARE ENTERPRISES',
  '360 SECURITY AND AUTOMATION',
  '360TechMart Security and Smart Solutions',
];

export const INITIAL_SALESMEN: string[] = [
  ': NA',
  'DEEPAKMAL : DMAL',
  'HUZEF SHER KHAN : HSKHB',
  'Jaya Vishwakarma : JAYA',
  'KIRTI MISHRA : KMKB1',
  'Krish Shriwas',
  'MANJU PATEL : MANJU',
  'Mr Deepak Jain : DEEPAK',
  'Mr. Ashutosh Jain : ASHUTOSH',
  'Mr. Nitin Jain : NITIN',
  'NANDANI KUSHWAHA : NANDANI',
  'NIKITA YADAV : NYNB',
  'PRATIKSHA SHARMA : SMSB1',
];

export const INITIAL_CITIES: string[] = [
  'AGAR MALWA',
  'INDORE',
  'BHOPAL',
  'UJJAIN',
  'DEWAS',
  'RATLAM',
  'JABALPUR',
  'GWALIOR',
];

export const STATE_CODES: Exclude<StateCode, ''>[] = [
  'MP',
  'CG',
  'UP',
  'RJ',
  'MH',
  'DL',
];

export const CALL_OUTCOME_OPTIONS: Exclude<CallOutcome, ''>[] = [
  'Order Booked',
  'Payment Only',
  'Hot Lead / Quote Sent',
  'Follow-Up Needed',
  'Not Interested',
];

export const PAYMENT_MODE_OPTIONS: Exclude<PaymentMode, ''>[] = [
  'UPI / NEFT',
  'Cheque / PDC',
  'Cash',
  'Credit',
];

export const BUYER_CATEGORY_OPTIONS: Exclude<BuyerCategory, ''>[] = [
  'Distributor',
  'System Integrator',
  'Retailer',
  'Sub-Dealer',
  'Corporate / End User',
  'Government / Institutional',
];

export const DEALER_TIER_OPTIONS: Exclude<DealerTier, ''>[] = [
  'A (Platinum)',
  'B (Gold)',
  'C (Regular)',
];

export const EXPENSE_CATEGORY_OPTIONS: Exclude<ExpenseCategory, ''>[] = [
  'Travel / Fuel',
  'Food / DA',
  'Lodging',
  'Courier / Misc',
];

export function generateShortId(): string {
  return Math.random().toString(16).slice(2, 10);
}

/**
 * Formats an ISO string into AppSheet style: "17/12/2026, 12:00:00 am"
 */
export function formatAppSheetDateTime(isoString: string): string {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;

  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();

  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const seconds = String(d.getSeconds()).padStart(2, '0');
  const ampm = hours >= 12 ? 'pm' : 'am';
  hours = hours % 12;
  if (hours === 0) hours = 12;

  return `${day}/${month}/${year}, ${hours}:${minutes}:${seconds} ${ampm}`;
}

export function toDatetimeLocalValue(isoString: string): string {
  const d = isoString ? new Date(isoString) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function formatAppSheetDate(isoString: string): string {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export function toDateInputValue(isoString: string): string {
  const d = isoString ? new Date(isoString) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const DEFAULT_VISIT_ISO = '2026-12-17T00:00:00';

export const TOUR_ROUTE_OPTIONS: string[] = [
  'Indore North',
  'Indore South Route',
  'Agar Malwa Beat 1',
  'Bhopal MP Nagar Beat',
  'Ujjain Central Route',
  'Dewas Industrial Beat',
  'Ratlam City Beat',
  'Gwalior Main Market',
];

export const DISPATCH_STATUS_OPTIONS: string[] = [
  'Pending',
  'Dispatched',
  'Delivered',
  'Partial',
  'On Hold',
];

export const NEXT_ACTION_OPTIONS: string[] = [
  'Share new scheme & confirm order',
  'Send proforma invoice on WhatsApp',
  'Confirm quantity on follow-up call',
  'Collect pending payment',
  'Schedule live product demo',
  'Share updated ledger statement',
  'Revisit next week',
];

export const STATE_LABELS: Record<string, string> = {
  MP: 'Madhya Pradesh',
  CG: 'Chhattisgarh',
  UP: 'Uttar Pradesh',
  RJ: 'Rajasthan',
  MH: 'Maharashtra',
  DL: 'Delhi',
};

export const DEFAULT_PRODUCT_CATALOG: Array<{
  name: string;
  unit: string;
  price: number;
}> = [
  { name: '2MP Dome Camera', unit: 'Pc', price: 950 },
  { name: '2MP Bullet Camera', unit: 'Pc', price: 1050 },
  { name: '4CH DVR Kit', unit: 'Kit', price: 4600 },
  { name: '8CH NVR Recorder', unit: 'Unit', price: 6200 },
  { name: '16CH NVR Recorder', unit: 'Unit', price: 9800 },
  { name: 'Smart Wi-Fi Camera', unit: 'Pc', price: 1450 },
  { name: 'PoE Switch 8-Port', unit: 'Unit', price: 2400 },
  { name: 'CAT6 Cable Roll', unit: 'Box', price: 3800 },
];

export const SALESMAN_AUTOFILL: Record<string, { route: string; stateCode: StateCode }> = {
  'Mr Deepak Jain : DEEPAK': { route: 'Indore South Route', stateCode: 'MP' },
  'DEEPAKMAL : DMAL': { route: 'Agar Malwa Beat 1', stateCode: 'MP' },
  'HUZEF SHER KHAN : HSKHB': { route: 'Indore North', stateCode: 'MP' },
  'KIRTI MISHRA : KMKB1': { route: 'Bhopal MP Nagar Beat', stateCode: 'MP' },
  'Mr. Ashutosh Jain : ASHUTOSH': { route: 'Agar Malwa Beat 1', stateCode: 'MP' },
  'Mr. Nitin Jain : NITIN': { route: 'Ujjain Central Route', stateCode: 'MP' },
  'Jaya Vishwakarma : JAYA': { route: 'Dewas Industrial Beat', stateCode: 'MP' },
  'MANJU PATEL : MANJU': { route: 'Ratlam City Beat', stateCode: 'MP' },
  'NANDANI KUSHWAHA : NANDANI': { route: 'Indore North', stateCode: 'MP' },
  'NIKITA YADAV : NYNB': { route: 'Gwalior Main Market', stateCode: 'MP' },
};

export function formatINR(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `₹${Math.round(safe).toLocaleString('en-IN')}`;
}

export function formatReadableDate(isoString: string): string {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  const day = String(d.getDate()).padStart(2, '0');
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  return `${day} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export function parseItemsOrderedString(raw: string): Array<{
  id: string;
  name: string;
  unit: string;
  qty: number;
  price: number;
}> {
  if (!raw || !raw.trim()) return [];
  return raw
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part, idx) => {
      const m = part.match(/^(.*?)\s*[x×]\s*(\d+)\s*$/i);
      if (m) {
        return {
          id: `item-parsed-${idx}`,
          name: m[1].trim(),
          unit: 'Unit',
          qty: Math.max(1, Number(m[2]) || 1),
          price: 0,
        };
      }
      return {
        id: `item-parsed-${idx}`,
        name: part,
        unit: 'Unit',
        qty: 1,
        price: 0,
      };
    });
}


export const SEED_DEALERS: DealerRecord[] = [
  {
    id: 'dlr-ag-1',
    dealerId: '39e5bde4',
    shopName: 'ASHOK INDUSTRIES',
    contactPerson: 'BABITA SINGHVI',
    address: 'Station Road, Agar Malwa',
    stateCode: 'MP',
    cityDistrict: 'AGAR MALWA',
    salesmanName: 'Mr Deepak Jain : DEEPAK',
    contactPhone: '9826011001',
    gstin: '23AABCA1029F1Z4',
    buyerCategory: 'Retailer',
    dealerTier: 'B (Gold)',
    openingOutstanding: 0,
    shopLatLong: '23.7118, 76.0154',
    lastVisitDate: '2026-12-17T00:00:00',
    updatedAt: '2026-12-17T08:00:00',
  },
  {
    id: 'dlr-ag-2',
    dealerId: '8a12f4c1',
    shopName: 'B.R.ELECTRONIC AND ELECTRICALS',
    contactPerson: 'Santosh',
    address: 'Main Market, Agar Malwa',
    stateCode: 'MP',
    cityDistrict: 'AGAR MALWA',
    salesmanName: 'Mr Deepak Jain : DEEPAK',
    contactPhone: '9826011002',
    gstin: '23ABCPB2041M1Z1',
    buyerCategory: 'Retailer',
    dealerTier: 'B (Gold)',
    openingOutstanding: 0,
    shopLatLong: '23.7125, 76.0161',
    lastVisitDate: '2026-12-17T00:00:00',
    updatedAt: '2026-12-17T08:00:00',
  },
  {
    id: 'dlr-ag-3',
    dealerId: '5c71d9e0',
    shopName: 'BALAJI TRADERS',
    contactPerson: 'BHARAT KUMAR',
    address: 'Ujjain Road, Agar Malwa',
    stateCode: 'MP',
    cityDistrict: 'AGAR MALWA',
    salesmanName: 'DEEPAKMAL : DMAL',
    contactPhone: '9826011003',
    gstin: '23ADFPB4412N1Z9',
    buyerCategory: 'Sub-Dealer',
    dealerTier: 'C (Regular)',
    openingOutstanding: 0,
    shopLatLong: '23.7104, 76.0149',
    lastVisitDate: '2026-12-17T00:00:00',
    updatedAt: '2026-12-17T08:00:00',
  },
  {
    id: 'dlr-ag-4',
    dealerId: '9f44a21b',
    shopName: 'BALAJI WAREHOUSE',
    contactPerson: 'SUDHA KUNVAR TOMAR',
    address: 'Bypass Chowk, Agar Malwa',
    stateCode: 'MP',
    cityDistrict: 'AGAR MALWA',
    salesmanName: 'DEEPAKMAL : DMAL',
    contactPhone: '',
    gstin: '23AFZPT7781K1Z2',
    buyerCategory: 'Distributor',
    dealerTier: 'A (Platinum)',
    openingOutstanding: 0,
    shopLatLong: '23.7152, 76.0203',
    lastVisitDate: '2026-12-17T00:00:00',
    updatedAt: '2026-12-17T08:00:00',
  },
  {
    id: 'dlr-ag-5',
    dealerId: '2e88b73d',
    shopName: 'GAWALI ELECTRIC SALES AND SERVICE',
    contactPerson: 'SHELENDRA GAWALI',
    address: 'Hospital Chauraha, Agar Malwa',
    stateCode: 'MP',
    cityDistrict: 'AGAR MALWA',
    salesmanName: 'KIRTI MISHRA : KMKB1',
    contactPhone: '9826011005',
    gstin: '23AGTPG5120L1Z7',
    buyerCategory: 'Retailer',
    dealerTier: 'B (Gold)',
    openingOutstanding: 0,
    shopLatLong: '23.7098, 76.0172',
    lastVisitDate: '2026-12-17T00:00:00',
    updatedAt: '2026-12-17T08:00:00',
  },
  {
    id: 'dlr-ag-6',
    dealerId: '4d19c88a',
    shopName: 'M/S RITESH ELECTRICS',
    contactPerson: 'HITESH KUMAR JAIN',
    address: 'Sarafa Bazar, Agar Malwa',
    stateCode: 'MP',
    cityDistrict: 'AGAR MALWA',
    salesmanName: 'Mr. Ashutosh Jain : ASHUTOSH',
    contactPhone: '9826011006',
    gstin: '23AHJPJ8821D1Z3',
    buyerCategory: 'Retailer',
    dealerTier: 'B (Gold)',
    openingOutstanding: 0,
    shopLatLong: '23.7111, 76.0138',
    lastVisitDate: '2026-12-17T00:00:00',
    updatedAt: '2026-12-17T08:00:00',
  },
  {
    id: 'dlr-ag-7',
    dealerId: '6b30e15f',
    shopName: 'M/s Soni Electric And System',
    contactPerson: 'Shlok Soni',
    address: 'Chhawani Naka, Agar Malwa',
    stateCode: 'MP',
    cityDistrict: 'AGAR MALWA',
    salesmanName: 'Mr. Nitin Jain : NITIN',
    contactPhone: '9826011007',
    gstin: '23AJKPS3912H1Z8',
    buyerCategory: 'System Integrator',
    dealerTier: 'B (Gold)',
    openingOutstanding: 0,
    shopLatLong: '23.7131, 76.0185',
    lastVisitDate: '2026-12-17T00:00:00',
    updatedAt: '2026-12-17T08:00:00',
  },
  {
    id: 'dlr-ag-8',
    dealerId: '7c21f99e',
    shopName: 'MAA VAISHNO ELECTRICALS',
    contactPerson: 'RAMESH PATIDAR',
    address: 'Susner Road, Agar Malwa',
    stateCode: 'MP',
    cityDistrict: 'AGAR MALWA',
    salesmanName: 'MANJU PATEL : MANJU',
    contactPhone: '9826011008',
    gstin: '23AKLPP1192M1Z5',
    buyerCategory: 'Sub-Dealer',
    dealerTier: 'C (Regular)',
    openingOutstanding: 0,
    shopLatLong: '23.7145, 76.0190',
    lastVisitDate: '2026-12-16T00:00:00',
    updatedAt: '2026-12-16T08:00:00',
  },
  {
    id: 'dlr-ag-9',
    dealerId: '1f54a32c',
    shopName: 'PATIDAR ENTERPRISES',
    contactPerson: 'MUKESH PATIDAR',
    address: 'Nalkheda Road, Agar Malwa',
    stateCode: 'MP',
    cityDistrict: 'AGAR MALWA',
    salesmanName: 'Jaya Vishwakarma : JAYA',
    contactPhone: '9826011009',
    gstin: '23AMNPP9981Q1Z2',
    buyerCategory: 'Retailer',
    dealerTier: 'C (Regular)',
    openingOutstanding: 0,
    shopLatLong: '23.7089, 76.0112',
    lastVisitDate: '2026-12-16T00:00:00',
    updatedAt: '2026-12-16T08:00:00',
  },
  {
    id: 'dlr-ag-10',
    dealerId: '0d87c44b',
    shopName: 'SHREE RAM TRADERS',
    contactPerson: 'GOVIND SHARMA',
    address: 'Bus Stand, Agar Malwa',
    stateCode: 'MP',
    cityDistrict: 'AGAR MALWA',
    salesmanName: 'NANDANI KUSHWAHA : NANDANI',
    contactPhone: '9826011010',
    gstin: '23AOPPS6612R1Z6',
    buyerCategory: 'Sub-Dealer',
    dealerTier: 'C (Regular)',
    openingOutstanding: 0,
    shopLatLong: '23.7120, 76.0160',
    lastVisitDate: '2026-12-15T00:00:00',
    updatedAt: '2026-12-15T08:00:00',
  },
  {
    id: 'dlr-ag-11',
    dealerId: 'a3b9e01d',
    shopName: 'MALWA SECURITY SYSTEMS',
    contactPerson: 'VIVEK VERMA',
    address: 'Tilak Marg, Agar Malwa',
    stateCode: 'MP',
    cityDistrict: 'AGAR MALWA',
    salesmanName: 'HUZEF SHER KHAN : HSKHB',
    contactPhone: '9826011011',
    gstin: '23ARSPV5543T1Z1',
    buyerCategory: 'System Integrator',
    dealerTier: 'B (Gold)',
    openingOutstanding: 0,
    shopLatLong: '23.7107, 76.0141',
    lastVisitDate: '2026-12-15T00:00:00',
    updatedAt: '2026-12-15T08:00:00',
  },
  {
    id: 'dlr-ag-12',
    dealerId: 'b7e2d50f',
    shopName: 'NARMADA INFOTECH',
    contactPerson: 'ANKIT GUPTA',
    address: 'Badod Road, Agar Malwa',
    stateCode: 'MP',
    cityDistrict: 'AGAR MALWA',
    salesmanName: 'NIKITA YADAV : NYNB',
    contactPhone: '9826011012',
    gstin: '23ATUPG2231K1Z4',
    buyerCategory: 'Retailer',
    dealerTier: 'C (Regular)',
    openingOutstanding: 0,
    shopLatLong: '23.7138, 76.0129',
    lastVisitDate: '2026-12-14T00:00:00',
    updatedAt: '2026-12-14T08:00:00',
  },
  {
    id: 'dlr-in-1',
    dealerId: 'c4a18d22',
    shopName: '4D COMPASS INFOSOLUTIONS PVT LTD., INDORE',
    contactPerson: 'Rakesh Tiwari',
    address: 'Sapna Sangeeta Road, Indore',
    stateCode: 'MP',
    cityDistrict: 'INDORE',
    salesmanName: 'Mr Deepak Jain : DEEPAK',
    contactPhone: '9826041200',
    gstin: '23AABCD4921M1Z5',
    buyerCategory: 'System Integrator',
    dealerTier: 'A (Platinum)',
    openingOutstanding: 48500.0,
    shopLatLong: '22.7196, 75.8577',
    lastVisitDate: '2026-12-17T00:00:00',
    updatedAt: '2026-12-17T08:15:00',
  },
  {
    id: 'dlr-in-2',
    dealerId: 'd9e34f11',
    shopName: '3RD EYE SOLUTIONS',
    contactPerson: 'Imran Khan',
    address: 'Silver Mall, RNT Marg, Indore',
    stateCode: 'MP',
    cityDistrict: 'INDORE',
    salesmanName: 'HUZEF SHER KHAN : HSKHB',
    contactPhone: '9893122045',
    gstin: '23AAECT8812K1Z8',
    buyerCategory: 'Distributor',
    dealerTier: 'A (Platinum)',
    openingOutstanding: 19250.0,
    shopLatLong: '22.7244, 75.8839',
    lastVisitDate: '2026-12-16T11:30:00',
    updatedAt: '2026-12-16T11:35:00',
  },
  {
    id: 'dlr-bh-1',
    dealerId: 'e1f67a09',
    shopName: '360TechMart Security and Smart Solutions',
    contactPerson: 'Neha Saxena',
    address: 'MP Nagar Zone II, Bhopal',
    stateCode: 'MP',
    cityDistrict: 'BHOPAL',
    salesmanName: 'KIRTI MISHRA : KMKB1',
    contactPhone: '9755019300',
    gstin: '23AFZPK7190P1Z2',
    buyerCategory: 'Retailer',
    dealerTier: 'B (Gold)',
    openingOutstanding: 12400.0,
    shopLatLong: '23.2599, 77.4126',
    lastVisitDate: '2026-12-15T16:10:00',
    updatedAt: '2026-12-15T16:12:00',
  },
];

export const SEED_CALL_LOGS: CallLogRecord[] = [
  {
    id: 'call-1',
    callId: '21b02cac',
    visitDate: '2026-12-17',
    tourRouteName: 'Indore South Route',
    shopName: '4D COMPASS INFOSOLUTIONS PVT LTD., INDORE',
    salesmanName: 'Mr Deepak Jain : DEEPAK',
    cityDistrict: 'INDORE',
    dealerType: 'A (Platinum)',
    buyerCategory: 'System Integrator',
    liveDemoShown: 'Yes',
    itemsOrdered: '16CH NVR x2, 2MP Dome x24',
    orderValuePreGst: 42500.0,
    paymentCollected: 25000.0,
    callOutcome: 'Order Booked',
    paymentMode: 'UPI / NEFT',
    followUpDate: '2026-12-20T11:00:00',
    callNotes: 'Confirmed NVR and dome cameras order for dispatch.',
    nextAction: 'Send proforma invoice on WhatsApp',
    gpsLocation: '22.7196, 75.8577',
    createdAt: '2026-12-17T08:10:00',
  },
  {
    id: 'call-2',
    callId: '7f48e110',
    visitDate: '2026-12-16',
    tourRouteName: 'Agar Malwa Beat 1',
    shopName: 'ASHOK INDUSTRIES',
    salesmanName: 'Mr Deepak Jain : DEEPAK',
    cityDistrict: 'AGAR MALWA',
    dealerType: 'B (Gold)',
    buyerCategory: 'Retailer',
    liveDemoShown: 'Yes',
    itemsOrdered: '4CH DVR Kit x4',
    orderValuePreGst: 18400.0,
    paymentCollected: 0.0,
    callOutcome: 'Hot Lead / Quote Sent',
    paymentMode: 'Credit',
    followUpDate: '2026-12-18T15:30:00',
    callNotes: 'Demo shown for smart Wi-Fi camera lineup.',
    nextAction: 'Confirm quantity on follow-up call',
    gpsLocation: '23.7118, 76.0154',
    createdAt: '2026-12-16T17:45:00',
  },
  {
    id: 'call-3',
    callId: '9c31a5d2',
    visitDate: '2026-12-15',
    tourRouteName: 'Bhopal MP Nagar Beat',
    shopName: '360TechMart Security and Smart Solutions',
    salesmanName: 'KIRTI MISHRA : KMKB1',
    cityDistrict: 'BHOPAL',
    dealerType: 'B (Gold)',
    buyerCategory: 'Retailer',
    liveDemoShown: 'No',
    itemsOrdered: '',
    orderValuePreGst: 0.0,
    paymentCollected: 12000.0,
    callOutcome: 'Payment Only',
    paymentMode: 'Cheque / PDC',
    followUpDate: '2026-12-22T12:00:00',
    callNotes: 'Cleared November invoice via PDC; next order next week.',
    nextAction: 'Share updated ledger statement',
    gpsLocation: '23.2599, 77.4126',
    createdAt: '2026-12-15T16:05:00',
  },
];

export const SEED_EXPENSES: ExpenseRecord[] = [
  {
    id: 'exp-1',
    expenseId: 'ex91a201',
    salesmanName: 'Mr Deepak Jain : DEEPAK',
    category: 'Travel / Fuel',
    amount: 850.0,
    expenseDate: '2026-12-17T09:30:00',
    remarks: 'Indore to Agar Malwa field visit fuel',
    createdAt: '2026-12-17T09:35:00',
  },
  {
    id: 'exp-2',
    expenseId: 'ex48b904',
    salesmanName: 'HUZEF SHER KHAN : HSKHB',
    category: 'Food / DA',
    amount: 320.0,
    expenseDate: '2026-12-16T14:00:00',
    remarks: 'Daily allowance - Silver Mall dealer visits',
    createdAt: '2026-12-16T14:10:00',
  },
];
