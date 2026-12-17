'use client';

import React, { useRef, useState } from 'react';
import { Calendar, MapPin, Minus, Plus } from 'lucide-react';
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
    <div className="space-y-5">
      {/* Dealer_ID* */}
      <div>
        <label
          htmlFor="field-dealer-id"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Dealer_ID<span className="text-[#2B73C7] ml-0.5">*</span>
        </label>
        <input
          id="field-dealer-id"
          type="text"
          value={formData.dealerId}
          onChange={(e) => onChange({ ...formData, dealerId: e.target.value })}
          className={`w-full h-[48px] px-3.5 bg-white border rounded-[4px] text-[16px] text-[#202124] tabular-nums focus:outline-none focus:border-[#2B73C7] transition-colors ${
            validationErrors.dealerId ? 'border-[#D93025]' : 'border-[#C4C7CC]'
          }`}
        />
      </div>

      {/* Shop_Name */}
      <div>
        <label
          htmlFor="field-shop-name"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Shop_Name
        </label>
        <input
          id="field-shop-name"
          type="text"
          value={formData.shopName}
          onChange={(e) => onChange({ ...formData, shopName: e.target.value })}
          className={`w-full h-[48px] px-3.5 bg-white border rounded-[4px] text-[15.5px] text-[#202124] focus:outline-none focus:border-[#2B73C7] transition-colors ${
            validationErrors.shopName ? 'border-[#D93025]' : 'border-[#C4C7CC]'
          }`}
        />
        {validationErrors.shopName && (
          <p className="mt-1 text-[12.5px] text-[#D93025]">
            Shop_Name is required
          </p>
        )}
      </div>

      {/* Contact_Person */}
      <div>
        <label
          htmlFor="field-contact-person"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Contact_Person
        </label>
        <input
          id="field-contact-person"
          type="text"
          value={formData.contactPerson}
          onChange={(e) =>
            onChange({ ...formData, contactPerson: e.target.value })
          }
          className="w-full h-[48px] px-3.5 bg-white border border-[#C4C7CC] rounded-[4px] text-[15.5px] text-[#202124] focus:outline-none focus:border-[#2B73C7] transition-colors"
        />
      </div>

      {/* Address */}
      <div>
        <label
          htmlFor="field-address"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Address
        </label>
        <input
          id="field-address"
          type="text"
          value={formData.address}
          onChange={(e) => onChange({ ...formData, address: e.target.value })}
          className="w-full h-[48px] px-3.5 bg-white border border-[#C4C7CC] rounded-[4px] text-[15.5px] text-[#202124] focus:outline-none focus:border-[#2B73C7] transition-colors"
        />
      </div>

      {/* State_Code */}
      <div>
        <label className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5">
          State_Code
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
                className={`h-[48px] rounded-[4px] border text-[15px] transition-colors ${
                  isSelected
                    ? 'bg-[#EBF3FC] border-[#2B73C7] text-[#1E5AA8] font-medium'
                    : 'bg-[#F5F6F7] border-[#E2E4E8] text-[#3C4043] hover:bg-[#ECEEF1]'
                }`}
              >
                {code}
              </button>
            );
          })}
        </div>
      </div>

      {/* City_District with + button */}
      <div>
        <label
          htmlFor="field-city-district"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          City_District
        </label>
        <div className="w-full h-[48px] bg-white border border-[#C4C7CC] focus-within:border-[#2B73C7] rounded-[4px] flex items-center overflow-hidden transition-colors">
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
            className="flex-1 h-full px-3.5 text-[15.5px] text-[#202124] bg-transparent focus:outline-none"
          />
          <button
            type="button"
            onClick={onOpenCityPicker}
            aria-label="Pick or add City_District"
            className="w-[46px] h-full flex items-center justify-center text-[#5F6368] hover:text-[#2B73C7] hover:bg-[#F5F6F7] transition-colors shrink-0"
          >
            <Plus className="w-[20px] h-[20px] stroke-[2.25]" />
          </button>
        </div>
      </div>

      {/* GSTIN */}
      <div>
        <label
          htmlFor="field-gstin"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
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
          className="w-full h-[48px] px-3.5 bg-white border border-[#C4C7CC] rounded-[4px] text-[15.5px] text-[#202124] font-mono tracking-wide focus:outline-none focus:border-[#2B73C7] transition-colors"
        />
      </div>

      {/* Buyer_Category */}
      <div>
        <label
          htmlFor="field-buyer-category"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Buyer_Category
        </label>
        <div className="relative">
          <select
            id="field-buyer-category"
            value={formData.buyerCategory}
            onChange={(e) =>
              onChange({
                ...formData,
                buyerCategory: e.target.value as BuyerCategory,
              })
            }
            className="w-full h-[48px] pl-3.5 pr-10 bg-white border border-[#C4C7CC] rounded-[4px] text-[15.5px] text-[#202124] appearance-none focus:outline-none focus:border-[#2B73C7] transition-colors cursor-pointer"
          >
            <option value=""></option>
            {BUYER_CATEGORY_OPTIONS.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center">
            <svg
              width="10"
              height="6"
              viewBox="0 0 10 6"
              fill="none"
              aria-hidden="true"
            >
              <path d="M0 0.5L5 5.5L10 0.5H0Z" fill="#5F6368" />
            </svg>
          </span>
        </div>
      </div>

      {/* Dealer_Tier */}
      <div>
        <label className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5">
          Dealer_Tier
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
                className={`h-[48px] px-2 rounded-[4px] border text-[14.5px] transition-colors whitespace-nowrap truncate ${
                  isSelected
                    ? 'bg-[#EBF3FC] border-[#2B73C7] text-[#1E5AA8] font-medium'
                    : 'bg-[#F5F6F7] border-[#E2E4E8] text-[#3C4043] hover:bg-[#ECEEF1]'
                }`}
              >
                {tier}
              </button>
            );
          })}
        </div>
      </div>

      {/* Opening_Outstanding* */}
      <div>
        <label
          htmlFor="field-opening-outstanding"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Opening_Outstanding<span className="text-[#2B73C7] ml-0.5">*</span>
        </label>
        <div
          className={`w-full h-[48px] bg-white border rounded-[4px] flex items-center overflow-hidden transition-colors ${
            validationErrors.openingOutstanding
              ? 'border-[#D93025]'
              : 'border-[#C4C7CC] focus-within:border-[#2B73C7]'
          }`}
        >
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
            placeholder="0.00"
            className="flex-1 h-full px-3.5 text-[15.5px] text-[#202124] tabular-nums bg-transparent focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button
            type="button"
            onClick={() => handleStepAmount(-100)}
            aria-label="Decrease Opening Outstanding"
            className="w-[44px] h-full flex items-center justify-center text-[#5F6368] hover:bg-[#F5F6F7] active:bg-[#E8EAED] transition-colors shrink-0"
          >
            <Minus className="w-[18px] h-[18px] stroke-[2.25]" />
          </button>
          <button
            type="button"
            onClick={() => handleStepAmount(100)}
            aria-label="Increase Opening Outstanding"
            className="w-[44px] h-full flex items-center justify-center text-[#5F6368] hover:bg-[#F5F6F7] active:bg-[#E8EAED] transition-colors shrink-0 mr-0.5"
          >
            <Plus className="w-[18px] h-[18px] stroke-[2.25]" />
          </button>
        </div>
      </div>

      {/* Shop_LatLong */}
      <div>
        <label
          htmlFor="field-shop-latlong"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Shop_LatLong
        </label>
        <div className="w-full h-[48px] bg-white border border-[#C4C7CC] focus-within:border-[#2B73C7] rounded-[4px] flex items-center overflow-hidden transition-colors">
          <input
            id="field-shop-latlong"
            type="text"
            value={formData.shopLatLong}
            onChange={(e) =>
              onChange({ ...formData, shopLatLong: e.target.value })
            }
            className="flex-1 h-full px-3.5 text-[15.5px] text-[#202124] tabular-nums bg-transparent focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCaptureLocation}
            disabled={locating}
            aria-label="Capture GPS location"
            title="Capture current GPS coordinates"
            className="w-[46px] h-full flex items-center justify-center text-[#5F6368] hover:text-[#2B73C7] hover:bg-[#F5F6F7] transition-colors shrink-0"
          >
            <MapPin
              className={`w-[19px] h-[19px] fill-current ${
                locating ? 'animate-pulse text-[#2B73C7]' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* Last_Visit_Date */}
      <div>
        <label
          htmlFor="field-last-visit-date"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Last_Visit_Date
        </label>
        <div className="relative w-full h-[48px] bg-white border border-[#C4C7CC] focus-within:border-[#2B73C7] rounded-[4px] flex items-center overflow-hidden transition-colors">
          <input
            id="field-last-visit-date"
            type="text"
            readOnly
            onClick={handleOpenDatePicker}
            value={formatAppSheetDateTime(formData.lastVisitDate)}
            className="flex-1 h-full px-3.5 text-[15.5px] text-[#202124] tabular-nums bg-transparent focus:outline-none cursor-pointer"
          />
          <button
            type="button"
            onClick={handleOpenDatePicker}
            aria-label="Select Last Visit Date"
            className="w-[46px] h-full flex items-center justify-center text-[#5F6368] hover:text-[#2B73C7] hover:bg-[#F5F6F7] transition-colors shrink-0"
          >
            <Calendar className="w-[19px] h-[19px]" />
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

      {/* Phone_Number */}
      <div>
        <label
          htmlFor="field-contact-phone"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Phone_Number
        </label>
        <input
          id="field-contact-phone"
          type="tel"
          value={formData.contactPhone}
          onChange={(e) =>
            onChange({ ...formData, contactPhone: e.target.value })
          }
          placeholder="10-digit mobile"
          className="w-full h-[48px] px-3.5 bg-white border border-[#C4C7CC] rounded-[4px] text-[15.5px] text-[#202124] tabular-nums placeholder:text-[#9AA0A6] focus:outline-none focus:border-[#2B73C7] transition-colors"
        />
      </div>
    </div>
  );
}
