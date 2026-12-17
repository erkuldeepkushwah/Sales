'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus } from 'lucide-react';

interface SelectionModalProps {
  isOpen: boolean;
  title: string;
  options: string[];
  value: string;
  searchable?: boolean;
  allowCustomAdd?: boolean;
  onConfirm: (selected: string) => void;
  onAddCustom?: (newOption: string) => void;
  onClose: () => void;
}

export default function SelectionModal(props: SelectionModalProps) {
  const { isOpen, onClose, title } = props;

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="selection-modal-title"
        >
          <SelectionModalDialog key={title} {...props} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function SelectionModalDialog({
  title,
  options,
  value,
  searchable = false,
  allowCustomAdd = false,
  onConfirm,
  onAddCustom,
}: SelectionModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingValue, setPendingValue] = useState(value);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!searchable) return;
    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 80);
    return () => clearTimeout(timer);
  }, [searchable]);

  const filteredOptions = useMemo(() => {
    if (!searchable || !searchQuery.trim()) return options;
    const q = searchQuery.trim().toLowerCase();
    return options.filter((opt) => opt.toLowerCase().includes(q));
  }, [options, searchQuery, searchable]);

  const trimmedQuery = searchQuery.trim();
  const hasExactMatch = useMemo(() => {
    if (!trimmedQuery) return true;
    const lower = trimmedQuery.toLowerCase();
    return options.some((o) => o.toLowerCase() === lower);
  }, [options, trimmedQuery]);

  const handleAddAndSelect = () => {
    if (!trimmedQuery || hasExactMatch || !onAddCustom) return;
    onAddCustom(trimmedQuery);
    setPendingValue(trimmedQuery);
    onConfirm(trimmedQuery);
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, y: 8 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      onClick={(e) => e.stopPropagation()}
      className="bg-white w-full max-w-[400px] h-[84vh] max-h-[680px] rounded-[4px] shadow-2xl flex flex-col overflow-hidden"
    >
      {/* Modal Title */}
      <div className="px-6 pt-5 pb-3 shrink-0">
        <h2
          id="selection-modal-title"
          className="text-[20px] font-bold text-[#202124] leading-tight tracking-[-0.01em]"
        >
          {title}
        </h2>
      </div>

      {/* Search Input (when searchable) */}
      {searchable && (
        <div className="px-6 pb-2 shrink-0">
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search"
            aria-label={`Search ${title}`}
            className="w-full h-[44px] px-3.5 bg-white border border-[#C4C7CC] rounded-[4px] text-[15px] text-[#202124] placeholder:text-[#757575] focus:outline-none focus:border-[#2B73C7] transition-colors"
          />
        </div>
      )}

      {/* Radio Options List */}
      <div className="flex-1 overflow-y-auto px-6 py-1">
        {filteredOptions.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-[14px] text-[#5F6368]">
              No matching options found.
            </p>
            {allowCustomAdd && trimmedQuery && !hasExactMatch && onAddCustom && (
              <button
                type="button"
                onClick={handleAddAndSelect}
                className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 text-[14px] font-medium text-[#2B73C7] hover:bg-[#EBF3FC] rounded-[4px] min-h-[44px] transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add &ldquo;{trimmedQuery}&rdquo;</span>
              </button>
            )}
          </div>
        ) : (
          filteredOptions.map((option) => {
            const isSelected = pendingValue === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setPendingValue(option)}
                onDoubleClick={() => onConfirm(option)}
                className="w-full flex items-start gap-5 py-3 text-left min-h-[48px] hover:bg-[#F8F9FA] active:bg-[#F1F3F4] -mx-2 px-2 rounded-[4px] transition-colors"
              >
                <span
                  className={`w-[22px] h-[22px] rounded-full border-2 shrink-0 mt-[1px] flex items-center justify-center transition-colors ${
                    isSelected ? 'border-[#2B73C7]' : 'border-[#5F6368]'
                  }`}
                  aria-hidden="true"
                >
                  {isSelected && (
                    <span className="w-[11px] h-[11px] rounded-full bg-[#2B73C7]" />
                  )}
                </span>
                <span className="text-[15.5px] leading-[1.35] text-[#202124] font-normal break-words">
                  {option}
                </span>
              </button>
            );
          })
        )}
      </div>

      {/* Sticky Bottom Footer with Done */}
      <div className="px-6 py-3 flex items-center justify-between bg-white shrink-0 border-t border-[#F1F3F4]">
        <div>
          {allowCustomAdd &&
            trimmedQuery &&
            !hasExactMatch &&
            filteredOptions.length > 0 &&
            onAddCustom && (
              <button
                type="button"
                onClick={handleAddAndSelect}
                className="inline-flex items-center gap-1 px-2.5 py-2 text-[14px] font-medium text-[#2B73C7] hover:bg-[#EBF3FC] rounded-[4px] min-h-[44px] transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add new</span>
              </button>
            )}
        </div>
        <button
          type="button"
          onClick={() => onConfirm(pendingValue)}
          className="px-4 py-2 text-[15.5px] font-medium text-[#2B73C7] hover:bg-[#EBF3FC] active:bg-[#DCEAF9] rounded-[4px] min-h-[44px] transition-colors whitespace-nowrap shrink-0"
        >
          Done
        </button>
      </div>
    </motion.div>
  );
}
