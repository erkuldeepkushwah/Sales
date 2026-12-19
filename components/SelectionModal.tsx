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
      className="bg-white w-full max-w-[400px] h-[84vh] max-h-[680px] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
    >
      {/* Modal Title */}
      <div className="px-6 pt-5 pb-3 shrink-0">
        <h2
          id="selection-modal-title"
          className="text-[19px] font-bold text-[#0A2E6E] leading-tight tracking-[-0.01em]"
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
            placeholder="Search..."
            aria-label={`Search ${title}`}
            className="w-full h-[44px] px-3.5 bg-[#F8FAFD] border border-[#CED9EA] rounded-xl text-[14.5px] text-[#0A2E6E] placeholder:text-[#7A8FA8] focus:outline-none focus:border-[#0B6EF3] transition-colors"
          />
        </div>
      )}

      {/* Radio Options List */}
      <div className="flex-1 overflow-y-auto fs-scroll px-6 py-1">
        {filteredOptions.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-[14px] text-[#52698E]">
              No matching options found.
            </p>
            {allowCustomAdd && trimmedQuery && !hasExactMatch && onAddCustom && (
              <button
                type="button"
                onClick={handleAddAndSelect}
                className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 text-[14px] font-semibold text-[#0B6EF3] hover:bg-[#EAF2FF] rounded-xl min-h-[44px] transition-colors cursor-pointer"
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
                className={`w-full flex items-center gap-4 py-3 text-left min-h-[48px] -mx-2 px-3 rounded-xl transition-colors cursor-pointer ${
                  isSelected ? 'bg-[#EAF2FF]' : 'hover:bg-[#F5F8FD]'
                }`}
              >
                <span
                  className={`w-[20px] h-[20px] rounded-full border-2 shrink-0 flex items-center justify-center transition-colors ${
                    isSelected ? 'border-[#0B6EF3]' : 'border-[#8FA3C2]'
                  }`}
                  aria-hidden="true"
                >
                  {isSelected && (
                    <span className="w-[10px] h-[10px] rounded-full bg-[#0B6EF3]" />
                  )}
                </span>
                <span className="text-[14.5px] leading-[1.35] text-[#0A2E6E] font-medium break-words">
                  {option}
                </span>
              </button>
            );
          })
        )}
      </div>

      {/* Sticky Bottom Footer with Done */}
      <div className="px-6 py-3 flex items-center justify-between bg-white shrink-0 border-t border-[#E6ECF5]">
        <div>
          {allowCustomAdd &&
            trimmedQuery &&
            !hasExactMatch &&
            filteredOptions.length > 0 &&
            onAddCustom && (
              <button
                type="button"
                onClick={handleAddAndSelect}
                className="inline-flex items-center gap-1 px-2.5 py-2 text-[13.5px] font-semibold text-[#0B6EF3] hover:bg-[#EAF2FF] rounded-xl min-h-[44px] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add new</span>
              </button>
            )}
        </div>
        <button
          type="button"
          onClick={() => onConfirm(pendingValue)}
          className="px-5 py-2 text-[14.5px] font-bold text-white bg-[#0B357A] hover:bg-[#082860] rounded-xl min-h-[42px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Done
        </button>
      </div>
    </motion.div>
  );
}
