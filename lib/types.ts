export type DealerTier = 'A (Platinum)' | 'B (Gold)' | 'C (Regular)' | '';

export type StateCode = 'MP' | 'CG' | 'UP' | 'RJ' | 'MH' | 'DL' | '';

export type BuyerCategory =
  | ''
  | 'Distributor'
  | 'System Integrator'
  | 'Retailer'
  | 'Sub-Dealer'
  | 'Corporate / End User'
  | 'Government / Institutional';

export type CallOutcome =
  | ''
  | 'Order Booked'
  | 'Payment Only'
  | 'Hot Lead / Quote Sent'
  | 'Follow-Up Needed'
  | 'Not Interested';

export type PaymentMode =
  | ''
  | 'UPI / NEFT'
  | 'Cheque / PDC'
  | 'Cash'
  | 'Credit';

export type ExpenseCategory =
  | ''
  | 'Travel / Fuel'
  | 'Food / DA'
  | 'Lodging'
  | 'Courier / Misc';

export interface DealerRecord {
  id: string;
  dealerId: string;
  shopName: string;
  contactPerson: string;
  address: string;
  stateCode: StateCode;
  cityDistrict: string;
  salesmanName: string;
  contactPhone: string;
  gstin: string;
  buyerCategory: BuyerCategory;
  dealerTier: DealerTier;
  openingOutstanding: number;
  shopLatLong: string;
  lastVisitDate: string; // ISO string
  updatedAt: string;
}

export interface CallLogRecord {
  id: string;
  callId: string;
  visitDate: string; // ISO date string
  tourRouteName: string;
  stateCode?: string;
  shopName: string;
  salesmanName: string;
  cityDistrict: string;
  dealerType: string;
  buyerCategory: string;
  liveDemoShown: 'Yes' | 'No' | '';
  itemsOrdered: string;
  orderValuePreGst: number;
  paymentCollected: number;
  callOutcome: CallOutcome;
  paymentMode: PaymentMode;
  followUpDate: string; // ISO string
  callNotes: string;
  nextAction: string;
  gpsLocation: string;
  shopPhoto?: string; // Compressed JPEG data URL, stored with the D1 call record
  remarks?: string;
  dispatchSent?: string;
  createdAt: string;
}

export interface ExpenseRecord {
  id: string;
  expenseId: string;
  salesmanName: string;
  category: ExpenseCategory;
  amount: number;
  expenseDate: string;
  tourRouteName?: string;
  stateCode?: string;
  odoStartKm?: number | null;
  odoEndKm?: number | null;
  fuelExpense?: number;
  hotelFoodExpense?: number;
  odoBillPhoto?: string;
  gpsCheckIn?: string;
  remarks: string;
  createdAt: string;
}

export type PrimarySection = 'dealers' | 'visits' | 'expenses' | 'assistant';
export type ActiveFormKind = 'dealer' | 'call' | 'expense';
