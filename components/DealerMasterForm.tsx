'use client';

import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  Camera,
  Check,
  IndianRupee,
  MapPin,
  Minus,
  Plus,
  Save,
  Store,
} from 'lucide-react';
import PhotoVerificationBlock from './PhotoVerificationBlock';
import { BuyerCategory, DealerRecord, DealerTier, StateCode } from '@/lib/types';
import {
  BUYER_CATEGORY_OPTIONS,
  DEALER_TIER_OPTIONS,
  STATE_CODES,
  STATE_LABELS,
  formatAppSheetDateTime,
  formatINR,
  toDatetimeLocalValue,
} from '@/lib/seed-data';

interface DealerMasterFormProps {
  formData: DealerRecord;
  onChange: React.Dispatch<React.SetStateAction<DealerRecord>>;
  requireVerification?: boolean;
  onOpenCityPicker: () => void;
  onNotify: (message: string) => void;
  onSave?: () => void;
  validationErrors: {
    dealerId?: boolean;
    shopName?: boolean;
    openingOutstanding?: boolean;
  };
}

export default function DealerMasterForm({
  formData,
  onChange,
  onOpenCityPicker,
  onNotify,
  requireVerification = false,
  onSave,
  validationErrors,
}: DealerMasterFormProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [outstandingInput, setOutstandingInput] = useState<string>(
    formData.openingOutstanding.toFixed(2)
  );
  const [isEditingAmount, setIsEditingAmount] = useState(false);
  const dateInputRef = useRef<HTMLInputElement>(null);

  const displayedOutstanding = isEditingAmount
    ? outstandingInput
    : formData.openingOutstanding.toFixed(2);

  const isVerified = Boolean(formData.shopLatLong && formData.shopPhoto);
  const cityStateLabel = [
    formData.cityDistrict,
    formData.stateCode ? STATE_LABELS[formData.stateCode] || formData.stateCode : '',
  ]
    .filter(Boolean)
    .join(', ');

  const handleStepAmount = (delta: number) => {
    const next = Math.max(
      0,
      Number((formData.openingOutstanding + delta).toFixed(2))
    );
    setOutstandingInput(next.toFixed(2));
    onChange({ ...formData, openingOutstanding: next });
  };

  const handleOpenDatePicker = () => {
    const el = dateInputRef.current;
    if (!el) return;
    if (typeof el.showPicker === 'function') {
      try {
        el.showPicker();
        return;
      } catch {
        // Fallback
      }
    }
    el.focus();
    el.click();
  };

  const handleNextFromStep1 = () => {
    if (!formData.shopName.trim()) {
      onNotify('Please enter Shop Name.');
      return;
    }
    setStep(2);
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Compact 4-Step Indicator (matching Expenses & Visit) */}
      <div className="grid grid-cols-4 gap-1.5">
        {(
          [
            { n: 1, label: 'Shop' },
            { n: 2, label: 'Address' },
            { n: 3, label: 'Business' },
            { n: 4, label: 'Verify' },
          ] as const
        ).map((s) => {
          const active = step === s.n;
          const done = step > s.n;
          return (
            <button
              key={s.n}
              type="button"
              onClick={() => setStep(s.n)}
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

      {/* STEP 1: Shop & Contact Details */}
      {step === 1 && (
        <div className="space-y-4">
          <div className="px-3.5 py-3 rounded-2xl bg-[#EAF2FF] border border-[#CFE0FF] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white text-[#0B6EF3] flex items-center justify-center shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-[16px] font-bold text-[#0A2E6E] leading-tight">
                Shop &amp; Contact Details
              </h3>
              <p className="text-[12px] text-[#476088]">
                Dealer ID, shop name, owner &amp; mobile
              </p>
            </div>
          </div>

          <div className="space-y-3.5">
            {/* Dealer ID */}
            <div>
              <label
                htmlFor="field-dealer-id"
                className="block text-[13px] font-bold text-[#0A2E6E] mb-1.5"
              >
                Dealer ID <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="field-dealer-id"
                type="text"
                value={formData.dealerId}
                onChange={(e) => onChange({ ...formData, dealerId: e.target.value })}
                className={`w-full h-[46px] px-3.5 bg-white border rounded-xl text-[14.5px] font-medium text-[#0A2E6E] tabular-nums focus:outline-none focus:border-[#0B6EF3] ${
                  validationErrors.dealerId ? 'border-[#DC2626]' : 'border-[#CED9EA]'
                }`}
              />
            </div>

            {/* Shop Name */}
            <div>
              <label
                htmlFor="field-shop-name"
                className="block text-[13px] font-bold text-[#0A2E6E] mb-1.5"
              >
                Shop Name <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="field-shop-name"
                type="text"
                value={formData.shopName}
                onChange={(e) => onChange({ ...formData, shopName: e.target.value })}
                placeholder="Enter shop or dealer name"
                className={`w-full h-[46px] px-3.5 bg-white border rounded-xl text-[14.5px] font-medium text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3] ${
                  validationErrors.shopName ? 'border-[#DC2626]' : 'border-[#CED9EA]'
                }`}
              />
              {validationErrors.shopName && (
                <p className="mt-1 text-[12px] text-[#DC2626]">Shop Name is required</p>
              )}
            </div>

            {/* Contact Person */}
            <div>
              <label
                htmlFor="field-contact-person"
                className="block text-[13px] font-bold text-[#0A2E6E] mb-1.5"
              >
                Contact Person
              </label>
              <input
                id="field-contact-person"
                type="text"
                value={formData.contactPerson}
                onChange={(e) =>
                  onChange({ ...formData, contactPerson: e.target.value })
                }
                placeholder="Owner / manager name"
                className="w-full h-[46px] px-3.5 bg-white border border-[#CED9EA] rounded-xl text-[14.5px] text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
              />
            </div>

            {/* Phone Number */}
            <div>
              <label
                htmlFor="field-contact-phone"
                className="block text-[13px] font-bold text-[#0A2E6E] mb-1.5"
              >
                Phone Number
              </label>
              <input
                id="field-contact-phone"
                type="tel"
                value={formData.contactPhone}
                onChange={(e) =>
                  onChange({ ...formData, contactPhone: e.target.value })
                }
                placeholder="10-digit mobile"
                className="w-full h-[46px] px-3.5 bg-white border border-[#CED9EA] rounded-xl text-[14.5px] text-[#0A2E6E] tabular-nums focus:outline-none focus:border-[#0B6EF3]"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleNextFromStep1}
            className="w-full h-[50px] rounded-xl bg-[#0B357A] hover:bg-[#082860] active:scale-[0.99] text-white text-[15px] font-bold flex items-center justify-center gap-2 fs-cta-shadow cursor-pointer transition-all"
          >
            <span>Next: Address &amp; Location</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* STEP 2: Address, State & City */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="px-3.5 py-3 rounded-2xl bg-[#EAF2FF] border border-[#CFE0FF] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white text-[#0B6EF3] flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-[16px] font-bold text-[#0A2E6E] leading-tight">
                Address &amp; Location
              </h3>
              <p className="text-[12px] text-[#476088]">
                Street address, state, city &amp; last visit date
              </p>
            </div>
          </div>

          <div className="space-y-3.5">
            {/* Address */}
            <div>
              <label
                htmlFor="field-address"
                className="block text-[13px] font-bold text-[#0A2E6E] mb-1.5"
              >
                Address
              </label>
              <input
                id="field-address"
                type="text"
                value={formData.address}
                onChange={(e) => onChange({ ...formData, address: e.target.value })}
                placeholder="Market, road, landmark"
                className="w-full h-[46px] px-3.5 bg-white border border-[#CED9EA] rounded-xl text-[14.5px] text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
              />
            </div>

            {/* State Code */}
            <div>
              <label className="block text-[13px] font-bold text-[#0A2E6E] mb-1.5">
                State Code
              </label>
              <div className="grid grid-cols-6 gap-2">
                {STATE_CODES.map((code) => {
                  const isSelected = formData.stateCode === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...formData,
                          stateCode: (isSelected ? '' : code) as StateCode,
                        })
                      }
                      className={`h-[44px] rounded-xl border text-[13.5px] font-bold transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#0B6EF3] border-[#0B6EF3] text-white'
                          : 'bg-[#F5F8FD] border-[#DCE6F5] text-[#0A2E6E] hover:bg-[#EAF2FF]'
                      }`}
                    >
                      {code}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* City / District */}
            <div>
              <label
                htmlFor="field-city-district"
                className="block text-[13px] font-bold text-[#0A2E6E] mb-1.5"
              >
                City / District
              </label>
              <div className="w-full h-[46px] bg-white border border-[#CED9EA] focus-within:border-[#0B6EF3] rounded-xl flex items-center overflow-hidden">
                <input
                  id="field-city-district"
                  type="text"
                  value={formData.cityDistrict}
                  onChange={(e) =>
                    onChange({
                      ...formData,
                      cityDistrict: e.target.value.toUpperCase(),
                    })
                  }
                  placeholder="e.g. INDORE"
                  className="flex-1 h-full px-3.5 text-[14.5px] text-[#0A2E6E] bg-transparent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={onOpenCityPicker}
                  aria-label="Pick or add City"
                  className="w-[46px] h-full flex items-center justify-center text-[#0B6EF3] hover:bg-[#EAF2FF] cursor-pointer"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Last Visit Date */}
            <div>
              <label
                htmlFor="field-last-visit-date"
                className="block text-[13px] font-bold text-[#0A2E6E] mb-1.5"
              >
                Last Visit Date
              </label>
              <div className="relative w-full h-[46px] bg-white border border-[#CED9EA] rounded-xl flex items-center overflow-hidden">
                <input
                  id="field-last-visit-date"
                  type="text"
                  readOnly
                  onClick={handleOpenDatePicker}
                  value={formatAppSheetDateTime(formData.lastVisitDate)}
                  className="flex-1 h-full px-3.5 text-[14px] text-[#0A2E6E] tabular-nums cursor-pointer focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleOpenDatePicker}
                  className="w-[46px] h-full flex items-center justify-center text-[#0B6EF3] hover:bg-[#EAF2FF] cursor-pointer"
                >
                  <Calendar className="w-5 h-5" />
                </button>
                <input
                  ref={dateInputRef}
                  type="datetime-local"
                  value={toDatetimeLocalValue(formData.lastVisitDate)}
                  onChange={(e) => {
                    if (e.target.value) {
                      onChange({ ...formData, lastVisitDate: e.target.value });
                    }
                  }}
                  aria-hidden="true"
                  tabIndex={-1}
                  className="sr-only"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-[auto_1fr] gap-2.5">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="h-[50px] px-4 rounded-xl bg-[#EAF2FF] hover:bg-[#DCEAFF] text-[#0A2E6E] text-[14px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="h-[50px] rounded-xl bg-[#0B357A] hover:bg-[#082860] active:scale-[0.99] text-white text-[15px] font-bold flex items-center justify-center gap-2 fs-cta-shadow cursor-pointer transition-all"
            >
              <span>Next: Business Details</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: GST, Category, Tier & Opening Balance */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="px-3.5 py-3 rounded-2xl bg-[#EAF2FF] border border-[#CFE0FF] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white text-[#0B6EF3] flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-[16px] font-bold text-[#0A2E6E] leading-tight">
                Business &amp; Account Details
              </h3>
              <p className="text-[12px] text-[#476088]">
                GSTIN, category, tier &amp; opening balance
              </p>
            </div>
          </div>

          <div className="space-y-3.5">
            {/* GSTIN */}
            <div>
              <label
                htmlFor="field-gstin"
                className="block text-[13px] font-bold text-[#0A2E6E] mb-1.5"
              >
                GSTIN
              </label>
              <input
                id="field-gstin"
                type="text"
                maxLength={15}
                value={formData.gstin}
                onChange={(e) =>
                  onChange({ ...formData, gstin: e.target.value.toUpperCase() })
                }
                placeholder="15-character GST number"
                className="w-full h-[46px] px-3.5 bg-white border border-[#CED9EA] rounded-xl text-[14px] text-[#0A2E6E] font-mono tracking-wide focus:outline-none focus:border-[#0B6EF3]"
              />
            </div>

            {/* Buyer Category */}
            <div>
              <label
                htmlFor="field-buyer-category"
                className="block text-[13px] font-bold text-[#0A2E6E] mb-1.5"
              >
                Buyer Category
              </label>
              <select
                id="field-buyer-category"
                value={formData.buyerCategory}
                onChange={(e) =>
                  onChange({
                    ...formData,
                    buyerCategory: e.target.value as BuyerCategory,
                  })
                }
                className="w-full h-[46px] px-3.5 bg-white border border-[#CED9EA] rounded-xl text-[14.5px] font-medium text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
              >
                <option value="">Select Category</option>
                {BUYER_CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Dealer Tier */}
            <div>
              <label className="block text-[13px] font-bold text-[#0A2E6E] mb-1.5">
                Dealer Tier
              </label>
              <div className="grid grid-cols-3 gap-2">
                {DEALER_TIER_OPTIONS.map((tier) => {
                  const isSelected = formData.dealerTier === tier;
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...formData,
                          dealerTier: (isSelected ? '' : tier) as DealerTier,
                        })
                      }
                      className={`h-[44px] px-2 rounded-xl border text-[12.5px] font-bold transition-colors whitespace-nowrap truncate cursor-pointer ${
                        isSelected
                          ? 'bg-[#0B6EF3] border-[#0B6EF3] text-white'
                          : 'bg-[#F5F8FD] border-[#DCE6F5] text-[#0A2E6E] hover:bg-[#EAF2FF]'
                      }`}
                    >
                      {tier}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Opening Outstanding */}
            <div>
              <label
                htmlFor="field-opening-outstanding"
                className="flex items-center gap-1.5 text-[13px] font-bold text-[#0A2E6E] mb-1.5"
              >
                <IndianRupee className="w-4 h-4" />
                <span>Opening Outstanding</span>
                <span className="text-[#DC2626]">*</span>
              </label>
              <div
                className={`w-full h-[46px] bg-white border rounded-xl flex items-center overflow-hidden ${
                  validationErrors.openingOutstanding
                    ? 'border-[#DC2626]'
                    : 'border-[#CED9EA] focus-within:border-[#0B6EF3]'
                }`}
              >
                <span className="pl-3.5 text-[#0A2E6E] font-bold">₹</span>
                <input
                  id="field-opening-outstanding"
                  type="number"
                  step="0.01"
                  min="0"
                  value={displayedOutstanding}
                  onFocus={() => {
                    setIsEditingAmount(true);
                    setOutstandingInput(
                      formData.openingOutstanding === 0
                        ? ''
                        : String(formData.openingOutstanding)
                    );
                  }}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setOutstandingInput(raw);
                    const parsed = parseFloat(raw);
                    onChange({
                      ...formData,
                      openingOutstanding: Number.isNaN(parsed)
                        ? 0
                        : Math.max(0, parsed),
                    });
                  }}
                  onBlur={() => {
                    setIsEditingAmount(false);
                    setOutstandingInput(formData.openingOutstanding.toFixed(2));
                  }}
                  className="flex-1 h-full px-2.5 text-[14.5px] font-semibold text-[#0A2E6E] tabular-nums bg-transparent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleStepAmount(-100)}
                  className="w-[42px] h-full flex items-center justify-center text-[#0A2E6E] hover:bg-[#EAF2FF] cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStepAmount(100)}
                  className="w-[42px] h-full flex items-center justify-center text-[#0A2E6E] hover:bg-[#EAF2FF] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Warm Amber Balance Summary Bar */}
            <div className="px-4 py-3 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-between">
              <span className="text-[14.5px] font-bold text-[#0A2E6E]">
                Opening Balance
              </span>
              <span className="text-[18px] font-extrabold text-[#0A2E6E] tabular-nums">
                {formatINR(formData.openingOutstanding)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-[auto_1fr] gap-2.5">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="h-[50px] px-4 rounded-xl bg-[#EAF2FF] hover:bg-[#DCEAFF] text-[#0A2E6E] text-[14px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="h-[50px] rounded-xl bg-[#0B357A] hover:bg-[#082860] active:scale-[0.99] text-white text-[15px] font-bold flex items-center justify-center gap-2 fs-cta-shadow cursor-pointer transition-all"
            >
              <span>Next: Verification</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: Shop / Dealer Verification + Summary + Save */}
      {step === 4 && (
        <div className="space-y-4">
          <div className="px-3.5 py-3 rounded-2xl bg-[#EAF2FF] border border-[#CFE0FF] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white text-[#0B6EF3] flex items-center justify-center shrink-0">
                <Camera className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-[16px] font-bold text-[#0A2E6E] leading-tight">
                  Shop / Dealer Verification
                </h3>
                <p className="text-[12px] text-[#476088]">
                  Capture GPS location &amp; shop photo
                </p>
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-bold shrink-0 ${
                isVerified
                  ? 'bg-[#DCFCE7] text-[#15803D]'
                  : formData.shopLatLong || formData.shopPhoto
                  ? 'bg-[#FEF3C7] text-[#92400E]'
                  : 'bg-white text-[#475569] border border-[#CFE0FF]'
              }`}
            >
              {isVerified
                ? 'Verified'
                : formData.shopLatLong || formData.shopPhoto
                ? 'Partial'
                : 'Pending'}
            </span>
          </div>

          <PhotoVerificationBlock
            gpsValue={formData.shopLatLong}
            locationLabel={formData.locationLabel}
            onGpsChange={(coords, label) =>
              onChange((prev) => ({
                ...prev,
                shopLatLong: coords,
                locationLabel: label,
                verifiedAt: new Date().toISOString(),
              }))
            }
            photoLabel="Shop Photo"
            photoValue={formData.shopPhoto || ''}
            photoAlt={formData.shopName || 'Shop photo'}
            onPhotoChange={(photo) =>
              onChange((prev) => ({ ...prev, shopPhoto: photo }))
            }
            onNotify={onNotify}
            requiredGps={requireVerification}
            requiredPhoto={requireVerification}
          />
          {requireVerification && (
            <p className="text-[12px] text-[#52698E]">
              Capture the current GPS location and add a shop photo before saving.
            </p>
          )}

          {/* Quick Review Summary Card */}
          <div className="p-3.5 rounded-2xl bg-[#F5F8FD] border border-[#DCE6F5] space-y-1.5 text-[12.5px]">
            <p className="font-bold text-[#0A2E6E] mb-1">Dealer Summary</p>
            <div className="flex justify-between gap-2">
              <span className="text-[#52698E]">Dealer ID</span>
              <span className="font-semibold text-[#0A2E6E] tabular-nums">
                {formData.dealerId || '—'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#52698E]">Shop Name</span>
              <span className="font-semibold text-[#0A2E6E] truncate max-w-[60%]">
                {formData.shopName || '—'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#52698E]">Contact / Phone</span>
              <span className="font-semibold text-[#0A2E6E] truncate max-w-[60%] tabular-nums">
                {formData.contactPerson || '—'}
                {formData.contactPhone ? ` · ${formData.contactPhone}` : ''}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#52698E]">City / State</span>
              <span className="font-semibold text-[#0A2E6E] truncate max-w-[60%]">
                {cityStateLabel || '—'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#52698E]">Tier / Balance</span>
              <span className="font-bold text-[#0A2E6E] tabular-nums">
                {formData.dealerTier || '—'} · {formatINR(formData.openingOutstanding)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-[auto_1fr] gap-2.5">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="h-[50px] px-4 rounded-xl bg-[#EAF2FF] hover:bg-[#DCEAFF] text-[#0A2E6E] text-[14px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            {onSave && (
              <button
                type="button"
                onClick={onSave}
                className="h-[50px] rounded-xl bg-[#0B357A] hover:bg-[#082860] active:scale-[0.99] text-white text-[15.5px] font-bold flex items-center justify-center gap-2 fs-cta-shadow cursor-pointer transition-all"
              >
                <Save className="w-5 h-5" />
                <span>Save Dealer</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
