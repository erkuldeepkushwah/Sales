'use client';

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onCancel}
          className="fixed inset-0 z-[60] bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-[380px] rounded-[6px] shadow-2xl overflow-hidden"
          >
            <div className="px-5 pt-5 pb-3">
              <h3
                id="confirm-dialog-title"
                className="text-[17px] font-semibold text-[#202124]"
              >
                {title}
              </h3>
              <p className="mt-2 text-[14px] text-[#5F6368] leading-relaxed">
                {message}
              </p>
            </div>
            <div className="px-5 py-3 bg-[#F8F9FA] border-t border-[#E5E7EB] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onCancel}
                className="h-[40px] px-4 rounded-[4px] text-[14px] font-medium text-[#3C4043] hover:bg-[#ECEEF1] transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className={`h-[40px] px-4 rounded-[4px] text-[14px] font-medium text-white transition-colors ${
                  destructive
                    ? 'bg-[#D93025] hover:bg-[#B3261E]'
                    : 'bg-[#2B73C7] hover:bg-[#2362AC]'
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
