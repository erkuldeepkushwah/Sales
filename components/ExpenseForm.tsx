'use client';

import React, { useRef, useState } from 'react';
import { Calendar, Camera, Image as ImageIcon, MapPin, Minus, Plus, Trash2 } from 'lucide-react';
import { ExpenseCategory, ExpenseRecord } from '@/lib/types';
import {
  EXPENSE_CATEGORY_OPTIONS,
  formatAppSheetDate,
  toDateInputValue,
} from '@/lib/seed-data';

interface ExpenseFormProps {
  formData: ExpenseRecord;
  onChange: (updated: ExpenseRecord) => void;
  onOpenSalesmanPicker: () => void;
  onNotify: (message: string) => void;
  validationErrors: { salesmanName?: boolean; amount?: boolean };
}

export default function ExpenseForm({
  formData,
  onChange,
  onOpenSalesmanPicker,
  onNotify,
  validationErrors,
}: ExpenseFormProps) {
  const [amountInput, setAmountInput] = useState<string>(
    formData.amount.toFixed(2)
  );
  const [isEditing, setIsEditing] = useState(false);
  const dateRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [locating, setLocating] = useState(false);

  const handlePhoto = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return onNotify('Please select an image.');
    setProcessingPhoto(true);
    try {
      const photo = await new Promise<string>((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
          URL.revokeObjectURL(url);
          const scale = Math.min(1, 900 / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) return reject(new Error('Canvas unavailable'));
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          let data = canvas.toDataURL('image/jpeg', 0.7);
          if (data.length > 180_000) data = canvas.toDataURL('image/jpeg', 0.4);
          if (data.length > 180_000) return reject(new Error('Image too large'));
          resolve(data);
        };
        img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Invalid image')); };
        img.src = url;
      });
      onChange({ ...formData, odoBillPhoto: photo });
      onNotify('Odometer bill photo selected. Save the form to keep it.');
    } catch {
      onNotify('Could not process photo. Try a smaller image.');
    } finally {
      setProcessingPhoto(false);
    }
  };

  const captureLocation = () => {
    if (!navigator.geolocation) return onNotify('Location unavailable. Enter coordinates manually.');
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        onChange({ ...formData, gpsCheckIn: `${position.coords.latitude.toFixed(6)}, ${position.coords.longitude.toFixed(6)}` });
        setLocating(false);
        onNotify('GPS check-in captured.');
      },
      () => { setLocating(false); onNotify('Location denied or timed out. Enter coordinates manually.'); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const updateExpense = (field: 'fuelExpense' | 'hotelFoodExpense', value: number) => {
    const next = Math.max(0, value || 0);
    onChange({ ...formData, [field]: next, amount: next + (field === 'fuelExpense' ? formData.hotelFoodExpense || 0 : formData.fuelExpense || 0) });
  };

  const displayedAmount = isEditing
    ? amountInput
    : formData.amount.toFixed(2);

  const handleStep = (delta: number) => {
    const next = Math.max(0, Number((formData.amount + delta).toFixed(2)));
    setAmountInput(next.toFixed(2));
    onChange({ ...formData, amount: next });
  };

  return (
    <div className="space-y-5">
      <div>
        <label
          htmlFor="exp-id"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Expense_ID<span className="text-[#2B73C7] ml-0.5">*</span>
        </label>
        <input
          id="exp-id"
          type="text"
          readOnly
          value={formData.expenseId}
          className="w-full h-[48px] px-3.5 bg-[#FAFAFA] border border-[#E2E4E8] rounded-[4px] text-[15.5px] text-[#757575] tabular-nums focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5">
          Salesman_Name<span className="text-[#2B73C7] ml-0.5">*</span>
        </label>
        <button
          type="button"
          onClick={onOpenSalesmanPicker}
          className={`w-full h-[48px] px-3.5 bg-white border rounded-[4px] flex items-center justify-between text-left transition-colors ${
            validationErrors.salesmanName
              ? 'border-[#D93025]'
              : 'border-[#C4C7CC] hover:border-[#80868B] focus:outline-none focus:border-[#2B73C7]'
          }`}
        >
          <span
            className={`text-[15.5px] truncate pr-2 ${
              formData.salesmanName ? 'text-[#202124]' : 'text-[#757575]'
            }`}
          >
            {formData.salesmanName || ''}
          </span>
          <svg width="10" height="6" viewBox="0 0 10 6" fill="none">
            <path d="M0 0.5L5 5.5L10 0.5H0Z" fill="#5F6368" />
          </svg>
        </button>
      </div>

      <div>
        <label className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5">
          Expense_Category
        </label>
        <div className="grid grid-cols-2 gap-2">
          {EXPENSE_CATEGORY_OPTIONS.map((cat) => {
            const isSelected = formData.category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() =>
                  onChange({
                    ...formData,
                    category: (isSelected ? '' : cat) as ExpenseCategory,
                  })
                }
                className={`h-[48px] px-2 rounded-[4px] border text-[14.5px] transition-colors ${
                  isSelected
                    ? 'bg-[#EBF3FC] border-[#2B73C7] text-[#1E5AA8] font-medium'
                    : 'bg-[#F5F6F7] border-[#E2E4E8] text-[#3C4043] hover:bg-[#ECEEF1]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label
          htmlFor="exp-amount"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Amount<span className="text-[#2B73C7] ml-0.5">*</span>
        </label>
        <div
          className={`w-full h-[48px] bg-white border rounded-[4px] flex items-center overflow-hidden transition-colors ${
            validationErrors.amount
              ? 'border-[#D93025]'
              : 'border-[#C4C7CC] focus-within:border-[#2B73C7]'
          }`}
        >
          <input
            id="exp-amount"
            type="number"
            step="0.01"
            min="0"
            value={displayedAmount}
            onFocus={() => {
              setIsEditing(true);
              setAmountInput(
                formData.amount === 0 ? '' : String(formData.amount)
              );
            }}
            onChange={(e) => {
              const raw = e.target.value;
              setAmountInput(raw);
              const parsed = parseFloat(raw);
              onChange({
                ...formData,
                amount: Number.isNaN(parsed) ? 0 : Math.max(0, parsed),
              });
            }}
            onBlur={() => {
              setIsEditing(false);
              setAmountInput(formData.amount.toFixed(2));
            }}
            className="flex-1 h-full px-3.5 text-[15.5px] text-[#202124] tabular-nums bg-transparent focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button
            type="button"
            onClick={() => handleStep(-50)}
            aria-label="Decrease Amount"
            className="w-[44px] h-full flex items-center justify-center text-[#5F6368] hover:bg-[#F5F6F7] transition-colors shrink-0"
          >
            <Minus className="w-[18px] h-[18px] stroke-[2.25]" />
          </button>
          <button
            type="button"
            onClick={() => handleStep(50)}
            aria-label="Increase Amount"
            className="w-[44px] h-full flex items-center justify-center text-[#5F6368] hover:bg-[#F5F6F7] transition-colors shrink-0 mr-0.5"
          >
            <Plus className="w-[18px] h-[18px] stroke-[2.25]" />
          </button>
        </div>
      </div>

      <div>
        <label
          htmlFor="exp-date"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Expense_Date
        </label>
        <div className="relative w-full h-[48px] bg-white border border-[#C4C7CC] rounded-[4px] flex items-center overflow-hidden">
          <input
            id="exp-date"
            type="text"
            readOnly
            onClick={() => dateRef.current?.showPicker?.()}
            value={formatAppSheetDate(formData.expenseDate)}
            className="flex-1 h-full px-3.5 text-[15.5px] text-[#202124] tabular-nums bg-transparent focus:outline-none cursor-pointer"
          />
          <button
            type="button"
            onClick={() => dateRef.current?.showPicker?.()}
            aria-label="Select Expense Date"
            className="w-[46px] h-full flex items-center justify-center text-[#5F6368] hover:text-[#2B73C7] shrink-0"
          >
            <Calendar className="w-[19px] h-[19px]" />
          </button>
          <input
            ref={dateRef}
            type="date"
            value={toDateInputValue(formData.expenseDate)}
            onChange={(e) => {
              if (e.target.value) {
                onChange({ ...formData, expenseDate: e.target.value });
              }
            }}
            aria-hidden="true"
            tabIndex={-1}
            className="sr-only"
          />
        </div>
      </div>

      <div>
        <label htmlFor="exp-route" className="block text-[14.5px] text-[#3C4043] mb-1.5">Tour_Route_Name</label>
        <input id="exp-route" type="text" value={formData.tourRouteName || ''} onChange={(e) => onChange({ ...formData, tourRouteName: e.target.value })} className="w-full h-[48px] px-3.5 border border-[#C4C7CC] rounded-[4px]" />
      </div>
      <div>
        <label className="block text-[14.5px] text-[#3C4043] mb-1.5">State_Code</label>
        <div className="grid grid-cols-6 gap-2">
          {['MP', 'CG', 'UP', 'RJ', 'MH', 'DL'].map((code) => <button key={code} type="button" onClick={() => onChange({ ...formData, stateCode: formData.stateCode === code ? '' : code })} className={`h-[48px] rounded-[4px] border text-[15px] ${formData.stateCode === code ? 'bg-[#EBF3FC] border-[#2B73C7] text-[#1E5AA8]' : 'bg-[#F5F6F7] border-[#E2E4E8]'}`}>{code}</button>)}
        </div>
      </div>
      {(['odoStartKm', 'odoEndKm'] as const).map((field) => <div key={field}>
        <label htmlFor={field} className="block text-[14.5px] text-[#3C4043] mb-1.5">{field === 'odoStartKm' ? 'Odo_Start_KM' : 'Odo_End_KM'}</label>
        <input id={field} type="number" min="0" step="0.1" value={formData[field] ?? ''} onChange={(e) => onChange({ ...formData, [field]: e.target.value === '' ? null : Number(e.target.value) })} className="w-full h-[48px] px-3.5 border border-[#C4C7CC] rounded-[4px]" />
      </div>)}
      {(['fuelExpense', 'hotelFoodExpense'] as const).map((field) => <div key={field}>
        <label htmlFor={field} className="block text-[14.5px] text-[#3C4043] mb-1.5">{field === 'fuelExpense' ? 'Fuel_Expense' : 'Hotel_Food_Expense'}</label>
        <div className="flex items-center h-[48px] border border-[#C4C7CC] rounded-[4px]"><span className="pl-3">₹</span><input id={field} type="number" min="0" step="0.01" value={formData[field] ?? 0} onChange={(e) => updateExpense(field, Number(e.target.value))} className="w-full h-full px-2 outline-none" /></div>
      </div>)}
      <div>
        <label className="block text-[14.5px] text-[#3C4043] mb-1.5">Odo_Bill_Photo</label>
        <div className="flex gap-2">
          <button type="button" disabled={processingPhoto} onClick={() => cameraRef.current?.click()} className="flex-1 h-[48px] border border-[#C4C7CC] rounded-[4px] flex items-center justify-center gap-2"><Camera className="w-5 h-5" /> Camera</button>
          <button type="button" disabled={processingPhoto} onClick={() => galleryRef.current?.click()} className="flex-1 h-[48px] border border-[#C4C7CC] rounded-[4px] flex items-center justify-center gap-2"><ImageIcon className="w-5 h-5" /> Gallery</button>
        </div>
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" aria-label="Take odometer bill photo" className="sr-only" onChange={(e) => { void handlePhoto(e.target.files?.[0]); e.target.value = ''; }} />
        <input ref={galleryRef} type="file" accept="image/*" aria-label="Choose odometer bill photo" className="sr-only" onChange={(e) => { void handlePhoto(e.target.files?.[0]); e.target.value = ''; }} />
        {formData.odoBillPhoto && <div className="relative w-fit mt-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={formData.odoBillPhoto} alt="Odometer bill" className="h-32 max-w-full rounded object-cover" />
          <button type="button" aria-label="Remove bill photo" onClick={() => onChange({ ...formData, odoBillPhoto: '' })} className="absolute top-1 right-1 p-1 bg-white text-[#D93025] rounded"><Trash2 className="w-4 h-4" /></button>
        </div>}
      </div>
      <div>
        <label htmlFor="exp-gps" className="block text-[14.5px] text-[#3C4043] mb-1.5">GPS_CheckIn</label>
        <div className="flex h-[48px] border border-[#C4C7CC] rounded-[4px]"><input id="exp-gps" type="text" value={formData.gpsCheckIn || ''} onChange={(e) => onChange({ ...formData, gpsCheckIn: e.target.value })} className="flex-1 min-w-0 px-3.5 outline-none" /><button type="button" disabled={locating} onClick={captureLocation} aria-label="Capture GPS check-in" className="w-[48px] flex items-center justify-center"><MapPin className={`w-5 h-5 ${locating ? 'animate-pulse' : ''}`} /></button></div>
      </div>

      <div>
        <label
          htmlFor="exp-remarks"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Remarks
        </label>
        <textarea
          id="exp-remarks"
          rows={2}
          value={formData.remarks}
          onChange={(e) => onChange({ ...formData, remarks: e.target.value })}
          className="w-full px-3.5 py-2.5 bg-white border border-[#C4C7CC] rounded-[4px] text-[15px] text-[#202124] focus:outline-none focus:border-[#2B73C7] resize-none"
        />
      </div>
    </div>
  );
}
