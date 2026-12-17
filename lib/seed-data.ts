import { BuyerCategory, CallLogRecord, CallOutcome, DealerRecord, DealerTier } from './types';

export const INITIAL_SHOPS: string[] = [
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

export const CALL_OUTCOME_OPTIONS: Exclude<CallOutcome, ''>[] = [
  'Order Booked',
  'Payment Only',
  'Hot Lead / Quote Sent',
  'Follow-Up Needed',
  'Not Interested',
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
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const DEFAULT_VISIT_ISO = '2026-12-17T00:00:00';

export const SEED_DEALERS: DealerRecord[] = [
  {
    id: 'dlr-1',
    shopName: '4D COMPASS INFOSOLUTIONS PVT LTD., INDORE',
    salesmanName: 'Mr Deepak Jain : DEEPAK',
    contactPhone: '9826041200',
    city: 'Indore',
    gstin: '23AABCD4921M1Z5',
    buyerCategory: 'System Integrator',
    dealerTier: 'A (Platinum)',
    openingOutstanding: 48500.0,
    shopLatLong: '22.7196, 75.8577',
    lastVisitDate: '2026-12-17T00:00:00',
    updatedAt: '2026-12-17T08:15:00',
  },
  {
    id: 'dlr-2',
    shopName: '3RD EYE SOLUTIONS',
    salesmanName: 'HUZEF SHER KHAN : HSKHB',
    contactPhone: '9893122045',
    city: 'Indore',
    gstin: '23AAECT8812K1Z8',
    buyerCategory: 'Distributor',
    dealerTier: 'A (Platinum)',
    openingOutstanding: 19250.0,
    shopLatLong: '22.7244, 75.8839',
    lastVisitDate: '2026-12-16T11:30:00',
    updatedAt: '2026-12-16T11:35:00',
  },
  {
    id: 'dlr-3',
    shopName: '360TechMart Security and Smart Solutions',
    salesmanName: 'KIRTI MISHRA : KMKB1',
    contactPhone: '9755019300',
    city: 'Bhopal',
    gstin: '23AFZPK7190P1Z2',
    buyerCategory: 'Retailer',
    dealerTier: 'B (Gold)',
    openingOutstanding: 12400.0,
    shopLatLong: '23.2599, 77.4126',
    lastVisitDate: '2026-12-15T16:10:00',
    updatedAt: '2026-12-15T16:12:00',
  },
  {
    id: 'dlr-4',
    shopName: '2 INFOTECH SALES AND SERVICE',
    salesmanName: 'Jaya Vishwakarma : JAYA',
    contactPhone: '9425067812',
    city: 'Indore',
    gstin: '23ABCPV2204L1Z9',
    buyerCategory: 'Sub-Dealer',
    dealerTier: 'B (Gold)',
    openingOutstanding: 0.0,
    shopLatLong: '22.7051, 75.8621',
    lastVisitDate: '2026-12-14T10:00:00',
    updatedAt: '2026-12-14T10:05:00',
  },
  {
    id: 'dlr-5',
    shopName: '21st CENTURY COMPUTERS',
    salesmanName: 'Mr. Ashutosh Jain : ASHUTOSH',
    contactPhone: '9827211904',
    city: 'Ujjain',
    gstin: '23AAACC9012B1Z1',
    buyerCategory: 'Retailer',
    dealerTier: 'C (Regular)',
    openingOutstanding: 6750.0,
    shopLatLong: '23.1765, 75.7885',
    lastVisitDate: '2026-12-12T14:20:00',
    updatedAt: '2026-12-12T14:22:00',
  },
];

export const SEED_CALL_LOGS: CallLogRecord[] = [
  {
    id: 'call-1',
    shopName: '4D COMPASS INFOSOLUTIONS PVT LTD., INDORE',
    salesmanName: 'Mr Deepak Jain : DEEPAK',
    callOutcome: 'Order Booked',
    paymentCollected: 25000.0,
    followUpDate: '2026-12-20T11:00:00',
    callNotes: 'Confirmed 16-channel NVR and 24 dome cameras order for Jan dispatch.',
    nextAction: 'Send proforma invoice on WhatsApp',
    gpsLocation: '22.7196, 75.8577',
    createdAt: '2026-12-17T08:10:00',
  },
  {
    id: 'call-2',
    shopName: '3RD EYE SOLUTIONS',
    salesmanName: 'HUZEF SHER KHAN : HSKHB',
    callOutcome: 'Hot Lead / Quote Sent',
    paymentCollected: 0.0,
    followUpDate: '2026-12-18T15:30:00',
    callNotes: 'Requested bulk quote for IP CCTV project at warehouse site.',
    nextAction: 'Follow up with revised tier-A pricing',
    gpsLocation: '22.7244, 75.8839',
    createdAt: '2026-12-16T17:45:00',
  },
  {
    id: 'call-3',
    shopName: '360TechMart Security and Smart Solutions',
    salesmanName: 'KIRTI MISHRA : KMKB1',
    callOutcome: 'Payment Only',
    paymentCollected: 12000.0,
    followUpDate: '2026-12-22T12:00:00',
    callNotes: 'Cleared November invoice via NEFT; next order expected next week.',
    nextAction: 'Share updated ledger statement',
    gpsLocation: '23.2599, 77.4126',
    createdAt: '2026-12-15T16:05:00',
  },
];
