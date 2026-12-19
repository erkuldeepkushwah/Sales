'use client';

import React, { useRef, useState } from 'react';
import { Calendar, MapPin, Minus, Plus, Save, Store } from 'lucide-react';
import { BuyerCategory, DealerRecord, DealerTier, StateCode } from '@/lib/types';
import {
  BUYER_CATEGORY_OPTIONS,
  DEALER_TIER_OPTIONS,
  STATE_CODES,
  formatAppSheetDateTime,
  toDatetimeLocalValue,
} from '@/lib/seed-data';

interface DealerMasterFormProps {
  formData: DealerRecord;
  onChange: (updated: DealerRecord) => void;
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
  onSave,
  validationErrors,
}: DealerMasterFormProps) {
  const [outstandingInput, setOutstandingInput] = useState<string>(
    formData.openingOutstanding.toFixed(2)
  );
  const [isEditingAmount, setIsEditingAmount] = useState(false);
  const [locating, setLocating] = useState(false);
  const dateInputRef = useRef<HTMLInputElement>(null);

  const displayedOutstanding = isEditingAmount
    ? outstandingInput
    : formData.openingOutstanding.toFixed(2);

  const handleStepAmount = (delta: number) => {
    const next = Math.max(
      0,
      Number((formData.openingOutstanding + delta).toFixed(2))
    );
    setOutstandingInput(next.toFixed(2));
    onChange({ ...formData, openingOutstanding: next });
  };

  const handleCaptureLocation = () => {
    if (!navigator.geolocation) {
      const fallback = '23.7118, 76.0154';
      onChange({ ...formData, shopLatLong: fallback });
      onNotify('Location captured from regional preset.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = `${pos.coords.latitude.toFixed(
          6
        )}, ${pos.coords.longitude.toFixed(6)}`;
        onChange({ ...formData, shopLatLong: coords });
        setLocating(false);
        onNotify('GPS coordinates captured.');
      },
      () => {
        const fallback = '23.7118, 76.0154';
        onChange({ ...formData, shopLatLong: fallback });
        setLocating(false);
        onNotify('Location permission blocked — filled regional coordinates.');
      },
      { enableHighAccuracy: true, timeout: 5000 }
    );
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

  return (
    <div className="space-y-4 pb-6">
      <div className="px-3.5 py-3 rounded-2xl bg-[#EAF2FF] border border-[#CFE0FF] flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-white text-[#0B6EF3] flex items-center justify-center shrink-0">
          <Store className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-[16px] font-bold text-[#0A2E6E] leading-tight">
            Dealer Master Details
          </h3>
          <p className="text-[12px] text-[#476088]">
            Create or update dealer profile
          </p>
        </div>
      </div>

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
          className="w-full h-[46px] px-3.5 bg-white border border-[#CED9EA] rounded-xl text-[14.5px] text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
        />
      </div>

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
          className="block text-[13px] font-bold text-[#0A2E6E] mb-1.5"
        >
          Opening Outstanding <span className="text-[#DC2626]">*</span>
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

      {/* Shop GPS */}
      <div>
        <label
          htmlFor="field-shop-latlong"
          className="block text-[13px] font-bold text-[#0A2E6E] mb-1.5"
        >
          Shop GPS Location
        </label>
        <div className="w-full h-[46px] bg-white border border-[#CED9EA] focus-within:border-[#0B6EF3] rounded-xl flex items-center overflow-hidden">
          <input
            id="field-shop-latlong"
            type="text"
            value={formData.shopLatLong}
            onChange={(e) =>
              onChange({ ...formData, shopLatLong: e.target.value })
            }
            className="flex-1 h-full px-3.5 text-[14.5px] text-[#0A2E6E] tabular-nums focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCaptureLocation}
            disabled={locating}
            aria-label="Capture GPS location"
            className="w-[46px] h-full flex items-center justify-center text-[#0B6EF3] hover:bg-[#EAF2FF] cursor-pointer"
          >
            <MapPin className={`w-5 h-5 ${locating ? 'animate-pulse' : ''}`} />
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

      {onSave && (
        <button
          type="button"
          onClick={onSave}
          className="w-full h-[50px] rounded-xl bg-[#0B357A] hover:bg-[#082860] text-white text-[15.5px] font-bold flex items-center justify-center gap-2 fs-cta-shadow cursor-pointer transition-all"
        >
          <Save className="w-5 h-5" />
          <span>Save Dealer</span>
        </button>
      )}
    </div>
  );
}
