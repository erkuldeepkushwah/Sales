'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BedDouble,
  Calendar,
  Camera,
  Car,
  Check,
  CheckCircle2,
  CloudCheck,
  FileText,
  Fuel,
  Gauge,
  IndianRupee,
  Info,
  MapPin,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Route,
  Save,
  Trash2,
  User,
  Utensils,
} from 'lucide-react';
import {
  ExpenseCategory,
  ExpenseLineItem,
  ExpenseRecord,
} from '@/lib/types';
import {
  SALESMAN_AUTOFILL,
  STATE_CODES,
  STATE_LABELS,
  TOUR_ROUTE_OPTIONS,
  formatINR,
  toDateInputValue,
} from '@/lib/seed-data';
import PhotoVerificationBlock from './PhotoVerificationBlock';
import RouteGeoPicker from './RouteGeoPicker';

interface ExpenseWizardFormProps {
  formData: ExpenseRecord;
  salesmen: string[];
  onChange: (updated: ExpenseRecord) => void;
  onSave: (record: ExpenseRecord) => void;
  onNotify: (message: string) => void;
  step: 1 | 2 | 3 | 4;
  onStepChange: (step: 1 | 2 | 3 | 4) => void;
  isOnline: boolean;
  salesmanMobile?: string;
  lockSalesman?: boolean;
}

const EXPENSE_CATEGORIES: Array<{
  id: Exclude<ExpenseCategory, ''>;
  shortLabel: string;
  icon: typeof Fuel;
}> = [
  { id: 'Travel / Fuel', shortLabel: 'Travel / Fuel', icon: Fuel },
  { id: 'Food / DA', shortLabel: 'Food / DA', icon: Utensils },
  { id: 'Lodging', shortLabel: 'Lodging', icon: BedDouble },
  { id: 'Courier / Misc', shortLabel: 'Courier / Misc', icon: Package },
];

export default function ExpenseWizardForm({
  formData,
  salesmen,
  onChange,
  onSave,
  onNotify,
  step,
  onStepChange,
  isOnline,
  salesmanMobile,
  lockSalesman = false,
}: ExpenseWizardFormProps) {
  const [autoFilledNotice, setAutoFilledNotice] = useState(false);

  // Current line item editor in Step 2
  const [activeCat, setActiveCat] = useState<Exclude<ExpenseCategory, ''>>(
    formData.category || 'Travel / Fuel'
  );
  const [itemAmount, setItemAmount] = useState<string>(
    formData.amount > 0 ? String(formData.amount) : ''
  );
  const [itemFuel, setItemFuel] = useState<string>(
    formData.fuelExpense && formData.fuelExpense > 0
      ? String(formData.fuelExpense)
      : ''
  );
  const [hotelName, setHotelName] = useState(formData.hotelName || '');
  const [stayNights, setStayNights] = useState<string>(
    formData.stayNights ? String(formData.stayNights) : '1'
  );
  const [itemDesc, setItemDesc] = useState('');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  const itemsList: ExpenseLineItem[] = useMemo(
    () => formData.items || [],
    [formData.items]
  );

  const totalExpense = useMemo(() => {
    if (itemsList.length > 0) {
      return itemsList.reduce((acc, i) => acc + (Number(i.amount) || 0), 0);
    }
    const amt = Number(itemAmount) || 0;
    return amt > 0 ? amt : Number(formData.amount) || 0;
  }, [itemsList, itemAmount, formData.amount]);

  const hasOdoReading =
    formData.odoStartKm != null && formData.odoEndKm != null;

  const totalDistanceKm = useMemo(() => {
    if (formData.odoStartKm != null && formData.odoEndKm != null) {
      return Math.max(0, formData.odoEndKm - formData.odoStartKm);
    }
    if (formData.distanceKm != null && formData.distanceKm > 0) {
      return formData.distanceKm;
    }
    return 0;
  }, [formData.odoStartKm, formData.odoEndKm, formData.distanceKm]);

  const distanceSourceLabel = hasOdoReading
    ? 'Odometer'
    : formData.distanceKm != null && formData.distanceKm > 0
    ? 'Map Pins'
    : '';

  const handleSalesmanChange = (name: string) => {
    const mapped = SALESMAN_AUTOFILL[name];
    if (mapped) {
      onChange({
        ...formData,
        salesmanName: name,
        tourRouteName: mapped.route,
        stateCode: mapped.stateCode,
      });
      setAutoFilledNotice(true);
    } else {
      onChange({ ...formData, salesmanName: name });
      setAutoFilledNotice(false);
    }
  };

  const handleAddOrUpdateLineItem = () => {
    const numericAmt = Number(itemAmount) || Number(itemFuel) || 0;
    if (numericAmt <= 0) {
      onNotify('Enter an expense amount greater than 0.');
      return;
    }

    const entry: ExpenseLineItem = {
      id: editingItemId || `exp-item-${Date.now()}`,
      category: activeCat,
      amount: numericAmt,
      fuelExpense: activeCat === 'Travel / Fuel' ? Number(itemFuel) || numericAmt : 0,
      hotelName: activeCat === 'Lodging' ? hotelName.trim() : undefined,
      stayNights:
        activeCat === 'Lodging' ? Math.max(1, Number(stayNights) || 1) : undefined,
      description: itemDesc.trim() || undefined,
    };

    const nextItems = editingItemId
      ? itemsList.map((it) => (it.id === editingItemId ? entry : it))
      : [...itemsList, entry];

    const sumTotal = nextItems.reduce((acc, it) => acc + it.amount, 0);
    const sumFuel = nextItems
      .filter((it) => it.category === 'Travel / Fuel')
      .reduce((acc, it) => acc + (it.fuelExpense || it.amount), 0);
    const sumHotelFood = nextItems
      .filter((it) => it.category === 'Food / DA' || it.category === 'Lodging')
      .reduce((acc, it) => acc + it.amount, 0);

    onChange({
      ...formData,
      items: nextItems,
      category: nextItems[0]?.category || activeCat,
      amount: sumTotal,
      fuelExpense: sumFuel || formData.fuelExpense,
      hotelFoodExpense: sumHotelFood,
      hotelName: entry.hotelName || formData.hotelName,
      stayNights: entry.stayNights || formData.stayNights,
    });

    setItemAmount('');
    setItemFuel('');
    setItemDesc('');
    setHotelName('');
    setEditingItemId(null);
    onNotify(editingItemId ? 'Expense item updated.' : 'Added to expense list.');
  };

  const handleEditItem = (item: ExpenseLineItem) => {
    setEditingItemId(item.id);
    setActiveCat(item.category);
    setItemAmount(String(item.amount));
    setItemFuel(item.fuelExpense ? String(item.fuelExpense) : '');
    setHotelName(item.hotelName || '');
    setStayNights(item.stayNights ? String(item.stayNights) : '1');
    setItemDesc(item.description || '');
  };

  const handleDeleteItem = (id: string) => {
    const nextItems = itemsList.filter((it) => it.id !== id);
    const sumTotal = nextItems.reduce((acc, it) => acc + it.amount, 0);
    const sumFuel = nextItems
      .filter((it) => it.category === 'Travel / Fuel')
      .reduce((acc, it) => acc + (it.fuelExpense || it.amount), 0);
    const sumHotelFood = nextItems
      .filter((it) => it.category === 'Food / DA' || it.category === 'Lodging')
      .reduce((acc, it) => acc + it.amount, 0);
    onChange({
      ...formData,
      items: nextItems,
      amount: sumTotal,
      fuelExpense: sumFuel,
      hotelFoodExpense: sumHotelFood,
    });
  };

  const handleNextFromStep1 = () => {
    if (!formData.salesmanName.trim()) {
      onNotify('Please select Salesman Name.');
      return;
    }
    onStepChange(2);
  };

  const handleNextFromStep2 = () => {
    // Auto-stage current input if list is empty
    if (itemsList.length === 0 && (Number(itemAmount) > 0 || Number(itemFuel) > 0)) {
      const numericAmt = Number(itemAmount) || Number(itemFuel) || 0;
      const single: ExpenseLineItem = {
        id: `exp-item-${Date.now()}`,
        category: activeCat,
        amount: numericAmt,
        fuelExpense: activeCat === 'Travel / Fuel' ? Number(itemFuel) || numericAmt : 0,
        hotelName: activeCat === 'Lodging' ? hotelName.trim() : undefined,
        stayNights: activeCat === 'Lodging' ? Number(stayNights) || 1 : undefined,
        description: itemDesc.trim() || undefined,
      };
      onChange({
        ...formData,
        category: activeCat,
        items: [single],
        amount: numericAmt,
        fuelExpense: single.fuelExpense,
        hotelFoodExpense:
          activeCat === 'Food / DA' || activeCat === 'Lodging' ? numericAmt : 0,
        hotelName: single.hotelName,
        stayNights: single.stayNights,
      });
      setItemAmount('');
      setItemFuel('');
    } else if (itemsList.length === 0 && formData.amount <= 0) {
      onNotify('Add at least one expense item.');
      return;
    }
    onStepChange(3);
  };

  const handleNextFromStep3 = () => {
    if (
      formData.odoStartKm != null &&
      formData.odoEndKm != null &&
      formData.odoEndKm < formData.odoStartKm
    ) {
      onNotify('Ending odometer must be greater than or equal to starting odometer.');
      return;
    }
    onStepChange(4);
  };

  const handleFinalSave = () => {
    const finalTotal =
      itemsList.length > 0
        ? itemsList.reduce((acc, i) => acc + i.amount, 0)
        : Math.max(formData.amount, formData.fuelExpense || 0);

    if (finalTotal <= 0) {
      onNotify('Please add an expense amount before saving.');
      return;
    }

    const hasLodging = itemsList.some((i) => i.category === 'Lodging');
    if (hasLodging && !formData.odoBillPhoto) {
      onNotify('Lodging selected — bill photo is recommended. Saving report.');
    }

    onSave({
      ...formData,
      category: formData.category || activeCat,
      amount: finalTotal,
      isDraft: !isOnline,
    });
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Compact 4-Step Indicator */}
      <div className="grid grid-cols-4 gap-1.5">
        {(
          [
            { n: 1, label: 'Tour' },
            { n: 2, label: 'Items' },
            { n: 3, label: 'Travel' },
            { n: 4, label: 'Verify' },
          ] as const
        ).map((s) => {
          const active = step === s.n;
          const done = step > s.n;
          return (
            <button
              key={s.n}
              type="button"
              onClick={() => onStepChange(s.n)}
              className={`h-8 rounded-lg text-[11.5px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                active
                  ? 'bg-[#0B6EF3] text-white shadow-xs'
                  : done
                  ? 'bg-[#DCFCE7] text-[#15803D]'
                  : 'bg-[#F0F5FC] text-[#52698E]'
              }`}
            >
              {done ? <Check className="w-3.5 h-3.5" /> : <span>{s.n}.</span>}
              <span>{s.label}</span>
            </button>
          );
        })}
      </div>

      {/* STEP 1: Employee & Tour Details */}
      {step === 1 && (
        <div className="space-y-4">
          <div className="px-3.5 py-3 rounded-2xl bg-[#EAF2FF] border border-[#CFE0FF] flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-white text-[#0B6EF3] flex items-center justify-center shrink-0">
              <User className="w-5 h-5" />
            </div>
            <h3 className="text-[16px] font-bold text-[#0A2E6E]">
              Employee &amp; Tour Details
            </h3>
          </div>

          <div className="space-y-3.5">
            <div>
              <label
                htmlFor="exp-salesman"
                className="flex items-center gap-2 text-[13.5px] font-bold text-[#0A2E6E] mb-1.5"
              >
                <User className="w-4 h-4" />
                <span>Salesman Name</span>
                <span className="text-[#DC2626] -ml-1">*</span>
              </label>
              {lockSalesman ? (
                <div className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#F5F8FD] border border-[#CED9EA]">
                  <p className="text-[14.5px] font-semibold text-[#0A2E6E]">{formData.salesmanName}</p>
                  {salesmanMobile && <p className="text-[12.5px] text-[#52698E] tabular-nums">Mobile: +91 {salesmanMobile}</p>}
                </div>
              ) : (
                <select
                  id="exp-salesman"
                  value={formData.salesmanName}
                  onChange={(e) => handleSalesmanChange(e.target.value)}
                  className="w-full h-[46px] px-3.5 rounded-xl bg-white border border-[#CED9EA] text-[14.5px] font-medium text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
                >
                  <option value="">Select Salesman</option>
                  {salesmen.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              )}
            </div>

            <div>
              <label
                htmlFor="exp-date"
                className="flex items-center gap-2 text-[13.5px] font-bold text-[#0A2E6E] mb-1.5"
              >
                <Calendar className="w-4 h-4" />
                <span>Expense Date</span>
                <span className="text-[#DC2626] -ml-1">*</span>
              </label>
              <input
                id="exp-date"
                type="date"
                value={toDateInputValue(formData.expenseDate)}
                onChange={(e) => {
                  if (e.target.value) {
                    onChange({ ...formData, expenseDate: e.target.value });
                  }
                }}
                className="w-full h-[46px] px-3.5 rounded-xl bg-white border border-[#CED9EA] text-[14.5px] font-medium text-[#0A2E6E] tabular-nums focus:outline-none focus:border-[#0B6EF3]"
              />
            </div>

            <div>
              <label
                htmlFor="exp-route"
                className="flex items-center gap-2 text-[13.5px] font-bold text-[#0A2E6E] mb-1.5"
              >
                <Route className="w-4 h-4" />
                <span>Tour Route</span>
                <span className="text-[#DC2626] -ml-1">*</span>
              </label>
              <select
                id="exp-route"
                value={formData.tourRouteName || ''}
                onChange={(e) =>
                  onChange({ ...formData, tourRouteName: e.target.value })
                }
                className="w-full h-[46px] px-3.5 rounded-xl bg-white border border-[#CED9EA] text-[14.5px] font-medium text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
              >
                <option value="">Select Tour Route</option>
                {Array.from(
                  new Set([
                    ...(formData.tourRouteName ? [formData.tourRouteName] : []),
                    ...TOUR_ROUTE_OPTIONS,
                  ])
                ).map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="exp-state"
                className="flex items-center gap-2 text-[13.5px] font-bold text-[#0A2E6E] mb-1.5"
              >
                <MapPin className="w-4 h-4" />
                <span>State</span>
                <span className="text-[#DC2626] -ml-1">*</span>
              </label>
              <select
                id="exp-state"
                value={formData.stateCode || ''}
                onChange={(e) =>
                  onChange({ ...formData, stateCode: e.target.value })
                }
                className="w-full h-[46px] px-3.5 rounded-xl bg-white border border-[#CED9EA] text-[14.5px] font-medium text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
              >
                <option value="">Select State</option>
                {STATE_CODES.map((code) => (
                  <option key={code} value={code}>
                    {STATE_LABELS[code] || code}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Auto Filled Notice Box */}
          <div className="p-3.5 rounded-2xl bg-[#EAF2FF] border border-[#CFE0FF] flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-white text-[#0B6EF3] flex items-center justify-center shrink-0">
              <RefreshCw className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-[#15803D]">
                {autoFilledNotice ? 'Auto Filled' : 'Smart Auto Fill'}
              </p>
              <p className="text-[12px] text-[#3B5680] leading-snug">
                {lockSalesman
                  ? 'Name and mobile are filled automatically from your Firebase signup profile.'
                  : 'Tour Route & State are selected automatically from Salesman Name.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleNextFromStep1}
            className="w-full h-[50px] rounded-xl bg-[#0B357A] hover:bg-[#082860] active:scale-[0.99] text-white text-[15px] font-bold flex items-center justify-center gap-2 fs-cta-shadow cursor-pointer transition-all"
          >
            <span>Next: Expense Details</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* STEP 2: Expense Details (Category Grid + Multi-Expense List) */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="px-3.5 py-3 rounded-2xl bg-[#EAF2FF] border border-[#CFE0FF] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white text-[#0B6EF3] flex items-center justify-center shrink-0">
              <IndianRupee className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-[16px] font-bold text-[#0A2E6E] leading-tight">
                Expense Details
              </h3>
              <p className="text-[12px] text-[#476088]">
                Add one or more expenses
              </p>
            </div>
          </div>

          {/* 4-Category Selector Cards */}
          <div>
            <p className="text-[13px] font-bold text-[#0A2E6E] mb-2">
              Expense Category <span className="text-[#DC2626]">*</span>
            </p>
            <div className="grid grid-cols-4 gap-2">
              {EXPENSE_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const active = activeCat === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCat(cat.id)}
                    className={`relative min-h-[76px] px-1.5 py-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 text-center transition-all cursor-pointer ${
                      active
                        ? 'bg-[#EAF2FF] border-[#0B6EF3] text-[#0A2E6E] shadow-xs'
                        : 'bg-white border-[#DCE6F5] text-[#476088] hover:bg-[#F8FBFF]'
                    }`}
                  >
                    {active && (
                      <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#0B6EF3] text-white flex items-center justify-center shadow-xs">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                    <Icon
                      className={`w-5 h-5 ${
                        active ? 'text-[#0B6EF3]' : 'text-[#0A2E6E]'
                      }`}
                    />
                    <span className="text-[10.5px] font-bold leading-tight">
                      {cat.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dynamic Category Fields */}
          <div className="space-y-3 p-3.5 rounded-2xl bg-[#F8FAFD] border border-[#E1E8F3]">
            <div>
              <label className="block text-[12.5px] font-bold text-[#0A2E6E] mb-1">
                {activeCat === 'Lodging'
                  ? 'Hotel Expense (₹)'
                  : 'Expense Amount (₹)'}{' '}
                <span className="text-[#DC2626]">*</span>
              </label>
              <div className="flex items-center h-11 rounded-xl bg-white border border-[#CED9EA] overflow-hidden">
                <span className="px-3 text-[#0A2E6E] font-bold">₹</span>
                <input
                  type="number"
                  min={0}
                  value={itemAmount}
                  onChange={(e) => setItemAmount(e.target.value)}
                  placeholder="0"
                  className="flex-1 h-full pr-3 text-[14.5px] font-semibold text-[#0A2E6E] tabular-nums focus:outline-none"
                />
              </div>
            </div>

            {activeCat === 'Travel / Fuel' && (
              <div>
                <label className="block text-[12.5px] font-bold text-[#0A2E6E] mb-1">
                  Fuel Expense (₹)
                </label>
                <div className="flex items-center h-11 rounded-xl bg-white border border-[#CED9EA] overflow-hidden">
                  <span className="px-3 text-[#0A2E6E] font-bold">
                    <Fuel className="w-4 h-4" />
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={itemFuel}
                    onChange={(e) => {
                      setItemFuel(e.target.value);
                      if (!itemAmount) setItemAmount(e.target.value);
                    }}
                    placeholder="0"
                    className="flex-1 h-full pr-3 text-[14.5px] font-semibold text-[#0A2E6E] tabular-nums focus:outline-none"
                  />
                </div>
              </div>
            )}

            {activeCat === 'Lodging' && (
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-[12px] font-bold text-[#0A2E6E] mb-1">
                    Hotel Name
                  </label>
                  <input
                    type="text"
                    value={hotelName}
                    onChange={(e) => setHotelName(e.target.value)}
                    placeholder="Hotel name"
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#CED9EA] text-[13px] text-[#0A2E6E]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-bold text-[#0A2E6E] mb-1">
                    Nights
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={stayNights}
                    onChange={(e) => setStayNights(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#CED9EA] text-[13px] text-[#0A2E6E] tabular-nums"
                  />
                </div>
              </div>
            )}

            {(activeCat === 'Food / DA' || activeCat === 'Courier / Misc') && (
              <div>
                <label className="block text-[12px] font-bold text-[#0A2E6E] mb-1">
                  {activeCat === 'Food / DA'
                    ? 'DA / Food Details (Optional)'
                    : 'Expense Description (e.g. Courier, Stationery)'}
                </label>
                <input
                  type="text"
                  value={itemDesc}
                  onChange={(e) => setItemDesc(e.target.value)}
                  placeholder="Enter details"
                  className="w-full h-10 px-3 rounded-xl bg-white border border-[#CED9EA] text-[13px] text-[#0A2E6E]"
                />
              </div>
            )}

            <button
              type="button"
              onClick={handleAddOrUpdateLineItem}
              className="w-full h-10 rounded-xl bg-white hover:bg-[#EAF2FF] border border-[#0B6EF3] text-[#0B6EF3] text-[13.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>
                {editingItemId ? 'Update Expense Item' : 'Add Another Expense'}
              </span>
            </button>
          </div>

          {/* Expense List */}
          <div>
            <p className="text-[13px] font-bold text-[#0A2E6E] mb-2">
              Expense List ({itemsList.length})
            </p>
            {itemsList.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-[#CBD8EC] text-center text-[12.5px] text-[#6B80A0]">
                No items added yet. Tap &ldquo;+ Add Another Expense&rdquo; above.
              </div>
            ) : (
              <div className="rounded-xl border border-[#DCE6F5] divide-y divide-[#EEF3FA] bg-white overflow-hidden">
                {itemsList.map((item) => {
                  const catObj = EXPENSE_CATEGORIES.find(
                    (c) => c.id === item.category
                  );
                  const CatIcon = catObj?.icon || IndianRupee;
                  return (
                    <div
                      key={item.id}
                      className="px-3.5 py-2.5 flex items-center gap-3"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#EAF2FF] text-[#0A2E6E] flex items-center justify-center shrink-0">
                        <CatIcon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13.5px] font-bold text-[#0A2E6E] truncate">
                          {item.category}
                        </p>
                        {(item.hotelName || item.description) && (
                          <p className="text-[11px] text-[#52698E] truncate">
                            {item.hotelName
                              ? `${item.hotelName} (${item.stayNights || 1}n)`
                              : item.description}
                          </p>
                        )}
                      </div>
                      <span className="text-[14px] font-extrabold text-[#0A2E6E] tabular-nums">
                        {formatINR(item.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleEditItem(item)}
                        aria-label="Edit item"
                        className="p-1.5 text-[#52698E] hover:text-[#0B6EF3] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteItem(item.id)}
                        aria-label="Delete item"
                        className="p-1.5 text-[#DC2626] hover:bg-[#FEE2E2] rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Warm Amber Total Expense Bar */}
          <div className="px-4 py-3 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-between">
            <span className="text-[15px] font-bold text-[#0A2E6E]">
              Total Expense
            </span>
            <span className="text-[19px] font-extrabold text-[#0A2E6E] tabular-nums">
              {formatINR(totalExpense)}
            </span>
          </div>

          <button
            type="button"
            onClick={handleNextFromStep2}
            className="w-full h-[50px] rounded-xl bg-[#0B357A] hover:bg-[#082860] active:scale-[0.99] text-white text-[15px] font-bold flex items-center justify-center gap-2 fs-cta-shadow cursor-pointer transition-all"
          >
            <span>Next: Travel Details</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* STEP 3: Travel & Odometer Details */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="px-3.5 py-3 rounded-2xl bg-[#EAF2FF] border border-[#CFE0FF] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white text-[#0B6EF3] flex items-center justify-center shrink-0">
              <Car className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-[16px] font-bold text-[#0A2E6E] leading-tight">
                Travel &amp; Route Map
              </h3>
              <p className="text-[12px] text-[#476088]">
                Pin From &amp; To on map or enter odometer
              </p>
            </div>
          </div>

          {/* Interactive Route Map with draggable From/To pins & auto KM */}
          <RouteGeoPicker
            routeFrom={formData.routeFrom || ''}
            routeFromGeo={formData.routeFromGeo || ''}
            routeTo={formData.routeTo || ''}
            routeToGeo={formData.routeToGeo || ''}
            distanceKm={formData.distanceKm ?? null}
            onNotify={onNotify}
            onChange={(patch) => {
              const nextFrom =
                patch.routeFrom !== undefined ? patch.routeFrom : formData.routeFrom || '';
              const nextTo =
                patch.routeTo !== undefined ? patch.routeTo : formData.routeTo || '';
              const derivedRoute =
                nextFrom.trim() && nextTo.trim()
                  ? `${nextFrom.trim()} → ${nextTo.trim()}`
                  : formData.tourRouteName;
              onChange({
                ...formData,
                ...patch,
                ...(patch.routeFrom !== undefined || patch.routeTo !== undefined
                  ? { tourRouteName: derivedRoute }
                  : {}),
              });
            }}
          />

          <div className="space-y-3.5">
            <div>
              <label
                htmlFor="odo-start"
                className="flex items-center gap-2 text-[13.5px] font-bold text-[#0A2E6E] mb-1.5"
              >
                <Gauge className="w-4 h-4" />
                <span>Starting Odometer (KM)</span>
                <span className="text-[#DC2626] -ml-1">*</span>
              </label>
              <input
                id="odo-start"
                type="number"
                min={0}
                value={formData.odoStartKm ?? ''}
                onChange={(e) =>
                  onChange({
                    ...formData,
                    odoStartKm:
                      e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder="e.g. 12450"
                className="w-full h-[46px] px-3.5 rounded-xl bg-white border border-[#CED9EA] text-[15px] font-semibold text-[#0A2E6E] tabular-nums focus:outline-none focus:border-[#0B6EF3]"
              />
            </div>

            <div>
              <label
                htmlFor="odo-end"
                className="flex items-center gap-2 text-[13.5px] font-bold text-[#0A2E6E] mb-1.5"
              >
                <Gauge className="w-4 h-4" />
                <span>Ending Odometer (KM)</span>
                <span className="text-[#DC2626] -ml-1">*</span>
              </label>
              <input
                id="odo-end"
                type="number"
                min={0}
                value={formData.odoEndKm ?? ''}
                onChange={(e) =>
                  onChange({
                    ...formData,
                    odoEndKm:
                      e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder="e.g. 12570"
                className="w-full h-[46px] px-3.5 rounded-xl bg-white border border-[#CED9EA] text-[15px] font-semibold text-[#0A2E6E] tabular-nums focus:outline-none focus:border-[#0B6EF3]"
              />
            </div>

            {/* Live Total Distance Green Bar */}
            <div className="px-4 py-3 rounded-xl bg-[#DCFCE7] border border-[#BBF7D0] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[14.5px] font-bold text-[#0A2E6E]">
                  Total Distance
                </span>
                {distanceSourceLabel && (
                  <span className="px-1.5 py-0.5 rounded bg-white/80 text-[10.5px] font-bold text-[#166534]">
                    {distanceSourceLabel}
                  </span>
                )}
              </div>
              <span className="text-[17px] font-extrabold text-[#166534] tabular-nums shrink-0">
                {totalDistanceKm} KM
              </span>
            </div>

            <div>
              <label
                htmlFor="step3-fuel"
                className="flex items-center gap-2 text-[13.5px] font-bold text-[#0A2E6E] mb-1.5"
              >
                <Fuel className="w-4 h-4" />
                <span>Fuel Expense (₹)</span>
              </label>
              <input
                id="step3-fuel"
                type="number"
                min={0}
                value={formData.fuelExpense || ''}
                onChange={(e) =>
                  onChange({
                    ...formData,
                    fuelExpense: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                placeholder="e.g. 800"
                className="w-full h-[46px] px-3.5 rounded-xl bg-white border border-[#CED9EA] text-[15px] font-semibold text-[#0A2E6E] tabular-nums focus:outline-none focus:border-[#0B6EF3]"
              />
            </div>

            {/* Formula Info Card */}
            <div className="p-3 rounded-xl bg-[#EAF2FF] border border-[#CFE0FF] flex items-start gap-2.5 text-[12px] text-[#274472]">
              <Info className="w-4 h-4 text-[#0B6EF3] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  Total Distance = Ending KM − Starting KM (or Map Pins if blank)
                </p>
                {hasOdoReading ? (
                  <p className="tabular-nums mt-0.5 text-[#476088]">
                    ({formData.odoEndKm!.toLocaleString('en-IN')} −{' '}
                    {formData.odoStartKm!.toLocaleString('en-IN')} ={' '}
                    {totalDistanceKm} KM)
                  </p>
                ) : formData.distanceKm != null && formData.distanceKm > 0 ? (
                  <p className="tabular-nums mt-0.5 text-[#476088]">
                    Using map pin route distance: {formData.distanceKm} KM
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleNextFromStep3}
            className="w-full h-[50px] rounded-xl bg-[#0B357A] hover:bg-[#082860] active:scale-[0.99] text-white text-[15px] font-bold flex items-center justify-center gap-2 fs-cta-shadow cursor-pointer transition-all"
          >
            <span>Next: Verification</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* STEP 4: Expense Verification */}
      {step === 4 && (
        <div className="space-y-4">
          <div className="px-3.5 py-3 rounded-2xl bg-[#EAF2FF] border border-[#CFE0FF] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white text-[#0B6EF3] flex items-center justify-center shrink-0">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-[16px] font-bold text-[#0A2E6E] leading-tight">
                Expense Verification
              </h3>
              <p className="text-[12px] text-[#476088]">
                Capture location &amp; bill photo
              </p>
            </div>
          </div>

          <PhotoVerificationBlock
            gpsValue={formData.gpsCheckIn || ''}
            locationLabel={formData.locationLabel}
            onGpsChange={(coords, label) =>
              onChange({
                ...formData,
                gpsCheckIn: coords,
                locationLabel: label || formData.locationLabel,
              })
            }
            photoLabel="Take Bill Photo"
            photoValue={formData.odoBillPhoto || ''}
            photoAlt="Expense bill photo"
            onPhotoChange={(photo) =>
              onChange({ ...formData, odoBillPhoto: photo })
            }
            onNotify={onNotify}
            requiredPhoto={itemsList.some((i) => i.category === 'Lodging')}
          />

          {/* Remarks */}
          <div>
            <label
              htmlFor="exp-final-remarks"
              className="flex items-center gap-2 text-[13.5px] font-bold text-[#0A2E6E] mb-1.5"
            >
              <FileText className="w-4 h-4" />
              <span>Remarks</span>
            </label>
            <textarea
              id="exp-final-remarks"
              rows={2}
              maxLength={200}
              value={formData.remarks}
              onChange={(e) =>
                onChange({ ...formData, remarks: e.target.value })
              }
              placeholder="e.g. Indore North tour - Petrol & Food expense."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#CED9EA] text-[14px] text-[#0A2E6E] resize-none focus:outline-none focus:border-[#0B6EF3]"
            />
            <p className="mt-1 text-right text-[11.5px] text-[#6B80A0] tabular-nums">
              {formData.remarks.length} / 200
            </p>
          </div>

          {/* Offline Draft Saved Indicator */}
          <div className="px-3.5 py-2.5 rounded-xl bg-[#EAF2FF] border border-[#CFE0FF] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[12px] text-[#274472] min-w-0">
              <CloudCheck className="w-4 h-4 text-[#0B6EF3] shrink-0" />
              <span className="truncate font-medium">
                {isOnline
                  ? 'Ready to sync automatically'
                  : 'Offline mode — Draft saved locally'}
              </span>
            </div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold shrink-0">
              <CheckCircle2 className="w-3 h-3" />
              Draft Saved
            </span>
          </div>

          <button
            type="button"
            onClick={handleFinalSave}
            className="w-full h-[50px] rounded-xl bg-[#0B357A] hover:bg-[#082860] active:scale-[0.99] text-white text-[15.5px] font-bold flex items-center justify-center gap-2 fs-cta-shadow cursor-pointer transition-all"
          >
            <Save className="w-5 h-5" />
            <span>Save Expense Report</span>
          </button>
        </div>
      )}
    </div>
  );
}
