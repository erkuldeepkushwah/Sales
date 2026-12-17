'use client';

import React, { useRef, useState } from 'react';
import { Calendar, Minus, Plus } from 'lucide-react';
import { ExpenseCategory, ExpenseRecord } from '@/lib/types';
import {
  EXPENSE_CATEGORY_OPTIONS,
  formatAppSheetDateTime,
  toDatetimeLocalValue,
} from '@/lib/seed-data';

interface ExpenseFormProps {
  formData: ExpenseRecord;
  onChange: (updated: ExpenseRecord) => void;
  onOpenSalesmanPicker: () => void;
  validationErrors: { salesmanName?: boolean; amount?: boolean };
}

export default function ExpenseForm({
  formData,
  onChange,
  onOpenSalesmanPicker,
  validationErrors,
}: ExpenseFormProps) {
  const [amountInput, setAmountInput] = useState<string>(
    formData.amount.toFixed(2)
  );
  const [isEditing, setIsEditing] = useState(false);
  const dateRef = useRef<HTMLInputElement>(null);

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
            value={formatAppSheetDateTime(formData.expenseDate)}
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
            type="datetime-local"
            value={toDatetimeLocalValue(formData.expenseDate)}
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
