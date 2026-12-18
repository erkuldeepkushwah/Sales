'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { User } from 'firebase/auth';
import {
  Check,
  ChevronDown,
  ChevronUp,
  CloudUpload,
  Copy,
  FilePlus2,
  FileSpreadsheet,
  LogOut,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import {
  APPS_SCRIPT_TEMPLATE,
  isValidSheetWebhookUrl,
} from '@/lib/google-sheets';
import { DriveSpreadsheetFile } from '@/lib/google-sheets-api';

interface GoogleSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  // OAuth Google Sheets API props
  googleUser: User | null;
  googleToken: string | null;
  isSigningIn: boolean;
  authNotice: string | null;
  spreadsheets: DriveSpreadsheetFile[];
  loadingSheets: boolean;
  selectedSpreadsheetId: string;
  selectedSpreadsheetName: string;
  onSignInGoogle: () => Promise<void>;
  onSignOutGoogle: () => Promise<void>;
  onRefreshSpreadsheets: () => Promise<void>;
  onSelectSpreadsheet: (sheet: DriveSpreadsheetFile) => Promise<void>;
  onCreateSpreadsheet: (title: string) => Promise<void>;
  onPullFromGoogleApi: () => Promise<void>;
  onRequestPushToGoogleApi: () => void;
  onDisconnectSpreadsheet: () => void;
  // Apps Script Webhook fallback props
  currentWebhookUrl: string;
  onSaveAndPullWebhook: (url: string) => Promise<void>;
  onPushAllWebhook: (url: string) => Promise<void>;
  onDisconnectWebhook: () => void;
}

export default function GoogleSheetModal(props: GoogleSheetModalProps) {
  const { isOpen, onClose } = props;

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
          aria-labelledby="sheet-modal-title"
        >
          <GoogleSheetDialogContent key={props.selectedSpreadsheetId || props.currentWebhookUrl || 'modal'} {...props} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function GoogleSheetDialogContent({
  onClose,
  googleUser,
  googleToken,
  isSigningIn,
  authNotice,
  spreadsheets,
  loadingSheets,
  selectedSpreadsheetId,
  selectedSpreadsheetName,
  onSignInGoogle,
  onSignOutGoogle,
  onRefreshSpreadsheets,
  onSelectSpreadsheet,
  onCreateSpreadsheet,
  onPullFromGoogleApi,
  onRequestPushToGoogleApi,
  onDisconnectSpreadsheet,
  currentWebhookUrl,
  onSaveAndPullWebhook,
  onPushAllWebhook,
  onDisconnectWebhook,
}: GoogleSheetModalProps) {
  const [mode, setMode] = useState<'oauth' | 'script'>(
    currentWebhookUrl && !selectedSpreadsheetId ? 'script' : 'oauth'
  );
  const [newSheetTitle, setNewSheetTitle] = useState(
    'SalesExecutive Dealer & Call Data'
  );
  const [apiBusy, setApiBusy] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  // Apps Script state
  const [urlInput, setUrlInput] = useState(currentWebhookUrl);
  const [showSetup, setShowSetup] = useState(!currentWebhookUrl);
  const [copied, setCopied] = useState(false);

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_TEMPLATE);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setApiError('Copy failed — please select and copy the script manually.');
    }
  };

  const handleCreate = async () => {
    const title = newSheetTitle.trim() || 'SalesExecutive Dealer & Call Data';
    setApiError(null);
    setApiBusy('create');
    try {
      await onCreateSpreadsheet(title);
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Failed to create spreadsheet.'
      );
    } finally {
      setApiBusy(null);
    }
  };

  const handleSelect = async (sheet: DriveSpreadsheetFile) => {
    setApiError(null);
    setApiBusy(sheet.id);
    try {
      await onSelectSpreadsheet(sheet);
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Failed to load spreadsheet.'
      );
    } finally {
      setApiBusy(null);
    }
  };

  const handlePullApi = async () => {
    setApiError(null);
    setApiBusy('pull');
    try {
      await onPullFromGoogleApi();
      onClose();
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Failed to read Google Sheet.'
      );
    } finally {
      setApiBusy(null);
    }
  };

  const handlePullWebhook = async () => {
    const trimmed = urlInput.trim();
    if (!isValidSheetWebhookUrl(trimmed)) {
      setApiError('Enter a valid https:// Google Apps Script Web App URL.');
      return;
    }
    setApiError(null);
    setApiBusy('pull-hook');
    try {
      await onSaveAndPullWebhook(trimmed);
      onClose();
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : 'Could not reach Google Sheet. Check deployment access ("Anyone").'
      );
    } finally {
      setApiBusy(null);
    }
  };

  const handlePushWebhook = async () => {
    const trimmed = urlInput.trim();
    if (!isValidSheetWebhookUrl(trimmed)) {
      setApiError('Enter a valid https:// Google Apps Script Web App URL.');
      return;
    }
    setApiError(null);
    setApiBusy('push-hook');
    try {
      await onPushAllWebhook(trimmed);
      onClose();
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : 'Failed to push records to Google Sheet.'
      );
    } finally {
      setApiBusy(null);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, y: 8 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      onClick={(e) => e.stopPropagation()}
      className="bg-white w-full max-w-[500px] max-h-[88vh] rounded-[6px] shadow-2xl flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <FileSpreadsheet className="w-5 h-5 text-[#188038]" />
          <h2
            id="sheet-modal-title"
            className="text-[18px] font-semibold text-[#202124]"
          >
            Google Sheets Integration
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Google Sheets settings"
          className="w-[36px] h-[36px] flex items-center justify-center text-[#5F6368] hover:text-[#202124] hover:bg-[#F1F3F4] rounded-full transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Mode Switcher */}
      <div className="px-5 pt-3 border-b border-[#E5E7EB] flex items-center gap-6 shrink-0">
        <button
          type="button"
          onClick={() => {
            setMode('oauth');
            setApiError(null);
          }}
          className={`relative pb-2.5 text-[14px] font-medium transition-colors ${
            mode === 'oauth'
              ? 'text-[#2B73C7]'
              : 'text-[#5F6368] hover:text-[#202124]'
          }`}
        >
          Google Account
          {mode === 'oauth' && (
            <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#2B73C7] rounded-t-full" />
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('script');
            setApiError(null);
          }}
          className={`relative pb-2.5 text-[14px] font-medium transition-colors ${
            mode === 'script'
              ? 'text-[#2B73C7]'
              : 'text-[#5F6368] hover:text-[#202124]'
          }`}
        >
          Apps Script URL
          {mode === 'script' && (
            <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#2B73C7] rounded-t-full" />
          )}
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {mode === 'oauth' ? (
          !googleToken ? (
            <div className="py-4 space-y-4 text-center">
              <p className="text-[14px] text-[#5F6368] leading-relaxed">
                Connect your Google Account to pick or create a Google Sheet and
                sync your Dealers, Daily Visits, and Expenses directly.
              </p>

              {/* Official-style Sign in with Google button */}
              <div className="flex justify-center">
                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={() => void onSignInGoogle()}
                  className="inline-flex items-center gap-3 h-[44px] px-5 bg-white hover:bg-[#F8F9FA] active:bg-[#F1F3F4] border border-[#747775] rounded-[4px] text-[14.5px] font-medium text-[#1F1F1F] shadow-xs disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 48 48"
                    aria-hidden="true"
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                  <span>
                    {isSigningIn ? 'Signing in...' : 'Sign in with Google'}
                  </span>
                </button>
              </div>

              {authNotice && (
                <p className="text-[13px] text-[#D93025]">{authNotice}</p>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Connected User Strip */}
              <div className="p-3 bg-[#F8F9FA] border border-[#E2E4E8] rounded-[4px] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[13.5px] font-medium text-[#202124] truncate">
                    {googleUser?.displayName || googleUser?.email || 'Google Account'}
                  </p>
                  {googleUser?.email && (
                    <p className="text-[12px] text-[#5F6368] truncate">
                      {googleUser.email}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void onSignOutGoogle()}
                  className="px-2.5 py-1.5 text-[12.5px] font-medium text-[#3C4043] hover:bg-[#ECEEF1] rounded-[4px] inline-flex items-center gap-1.5 shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Disconnect</span>
                </button>
              </div>

              {/* Active Connected Spreadsheet */}
              {selectedSpreadsheetId && (
                <div className="p-3.5 bg-[#EBF3FC] border border-[#2B73C7]/30 rounded-[4px] space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[12px] font-medium text-[#1E5AA8]">
                        Active Google Sheet
                      </p>
                      <p className="text-[14.5px] font-semibold text-[#202124] truncate">
                        {selectedSpreadsheetName || selectedSpreadsheetId}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onDisconnectSpreadsheet}
                      className="text-[12px] text-[#5F6368] hover:text-[#D93025] shrink-0"
                    >
                      Change
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={apiBusy !== null}
                      onClick={() => void handlePullApi()}
                      className="h-[40px] px-3 bg-[#2B73C7] hover:bg-[#2362AC] text-white rounded-[4px] text-[13px] font-medium flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${
                          apiBusy === 'pull' ? 'animate-spin' : ''
                        }`}
                      />
                      <span>Pull from Sheet</span>
                    </button>
                    <button
                      type="button"
                      disabled={apiBusy !== null}
                      onClick={() => {
                        onClose();
                        onRequestPushToGoogleApi();
                      }}
                      className="h-[40px] px-3 bg-white hover:bg-[#F8F9FA] border border-[#C4C7CC] text-[#202124] rounded-[4px] text-[13px] font-medium flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <CloudUpload className="w-3.5 h-3.5 text-[#2B73C7]" />
                      <span>Push Local</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Create New Spreadsheet */}
              <div className="space-y-2">
                <label
                  htmlFor="new-sheet-title"
                  className="block text-[13px] font-medium text-[#3C4043]"
                >
                  Create a new Google Sheet
                </label>
                <div className="flex gap-2">
                  <input
                    id="new-sheet-title"
                    type="text"
                    value={newSheetTitle}
                    onChange={(e) => setNewSheetTitle(e.target.value)}
                    className="flex-1 h-[40px] px-3 bg-white border border-[#C4C7CC] rounded-[4px] text-[14px] text-[#202124] focus:outline-none focus:border-[#2B73C7]"
                  />
                  <button
                    type="button"
                    disabled={apiBusy !== null}
                    onClick={() => void handleCreate()}
                    className="h-[40px] px-3.5 bg-[#188038] hover:bg-[#146C2E] disabled:opacity-60 text-white rounded-[4px] text-[13.5px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <FilePlus2 className="w-4 h-4" />
                    <span>{apiBusy === 'create' ? 'Creating...' : 'Create'}</span>
                  </button>
                </div>
              </div>

              {/* Pick Existing Spreadsheet */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-medium text-[#3C4043]">
                    Or select an existing Google Sheet
                  </span>
                  <button
                    type="button"
                    disabled={loadingSheets}
                    onClick={() => void onRefreshSpreadsheets()}
                    className="text-[12.5px] text-[#2B73C7] hover:underline inline-flex items-center gap-1"
                  >
                    <RefreshCw
                      className={`w-3 h-3 ${loadingSheets ? 'animate-spin' : ''}`}
                    />
                    <span>Refresh</span>
                  </button>
                </div>

                <div className="border border-[#E2E4E8] rounded-[4px] divide-y divide-[#ECEEF1] max-h-44 overflow-y-auto">
                  {loadingSheets ? (
                    <div className="p-4 text-center text-[13px] text-[#5F6368]">
                      Loading your Google Sheets...
                    </div>
                  ) : spreadsheets.length === 0 ? (
                    <div className="p-4 text-center text-[13px] text-[#5F6368]">
                      No spreadsheets found in Drive. Create one above.
                    </div>
                  ) : (
                    spreadsheets.map((file) => {
                      const active = file.id === selectedSpreadsheetId;
                      return (
                        <button
                          key={file.id}
                          type="button"
                          disabled={apiBusy !== null}
                          onClick={() => void handleSelect(file)}
                          className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 hover:bg-[#F8F9FA] transition-colors ${
                            active ? 'bg-[#EBF3FC]' : ''
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <FileSpreadsheet className="w-4 h-4 text-[#188038] shrink-0" />
                            <span className="text-[13.5px] text-[#202124] truncate">
                              {file.name}
                            </span>
                          </span>
                          <span className="text-[12px] text-[#2B73C7] font-medium shrink-0">
                            {apiBusy === file.id
                              ? 'Loading...'
                              : active
                              ? 'Active'
                              : 'Connect'}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )
        ) : (
          /* Apps Script Webhook Mode (Zero-Login Option) */
          <div className="space-y-4">
            <p className="text-[13.5px] text-[#5F6368] leading-relaxed">
              Connect via Google Apps Script Web App URL to read and write
              Dealers, Daily Visits, and Expenses without signing in.
            </p>

            <div>
              <label
                htmlFor="gsheet-url-input"
                className="block text-[14px] font-medium text-[#3C4043] mb-1.5"
              >
                Google Apps Script Web App URL
              </label>
              <input
                id="gsheet-url-input"
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="w-full h-[44px] px-3.5 bg-white border border-[#C4C7CC] rounded-[4px] text-[14px] text-[#202124] focus:outline-none focus:border-[#2B73C7]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={apiBusy !== null}
                onClick={() => void handlePullWebhook()}
                className="h-[44px] px-3.5 bg-[#2B73C7] hover:bg-[#2362AC] disabled:opacity-60 text-white rounded-[4px] text-[14px] font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <RefreshCw
                  className={`w-4 h-4 ${
                    apiBusy === 'pull-hook' ? 'animate-spin' : ''
                  }`}
                />
                <span>
                  {apiBusy === 'pull-hook' ? 'Pulling...' : 'Connect & Pull'}
                </span>
              </button>

              <button
                type="button"
                disabled={apiBusy !== null}
                onClick={() => void handlePushWebhook()}
                className="h-[44px] px-3.5 bg-[#F5F6F7] hover:bg-[#ECEEF1] border border-[#C4C7CC] disabled:opacity-60 text-[#202124] rounded-[4px] text-[14px] font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <CloudUpload className="w-4 h-4 text-[#2B73C7]" />
                <span>
                  {apiBusy === 'push-hook' ? 'Pushing...' : 'Push Local to Sheet'}
                </span>
              </button>
            </div>

            {currentWebhookUrl && (
              <div className="flex items-center justify-between pt-1">
                <span className="text-[12.5px] text-[#188038] font-medium">
                  Webhook URL active
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onDisconnectWebhook();
                    setUrlInput('');
                    onClose();
                  }}
                  className="text-[13px] text-[#D93025] hover:underline inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Disconnect</span>
                </button>
              </div>
            )}

            <div className="border border-[#E2E4E8] rounded-[4px] overflow-hidden">
              <button
                type="button"
                onClick={() => setShowSetup((prev) => !prev)}
                className="w-full px-3.5 py-2.5 bg-[#F8F9FA] flex items-center justify-between text-[13.5px] font-medium text-[#202124]"
              >
                <span>Setup Steps &amp; Apps Script Code</span>
                {showSetup ? (
                  <ChevronUp className="w-4 h-4 text-[#5F6368]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#5F6368]" />
                )}
              </button>

              {showSetup && (
                <div className="p-3.5 space-y-3 bg-white border-t border-[#E2E4E8]">
                  <ol className="text-[12.5px] text-[#3C4043] space-y-1 list-decimal list-inside leading-relaxed">
                    <li>Open your Google Sheet &rarr; Extensions &rarr; Apps Script.</li>
                    <li>Paste the script below into Code.gs and Save.</li>
                    <li>Deploy &rarr; New deployment &rarr; Web app (&ldquo;Anyone&rdquo;).</li>
                    <li>Paste the Web App URL above.</li>
                  </ol>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => void handleCopyScript()}
                      className="px-3 py-1.5 bg-[#EBF3FC] hover:bg-[#DCEAF9] text-[#2B73C7] rounded-[4px] text-[12.5px] font-medium inline-flex items-center gap-1.5 transition-colors"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Script</span>
                        </>
                      )}
                    </button>
                  </div>

                  <pre className="p-2.5 bg-[#F5F6F8] border border-[#E2E4E8] rounded-[4px] text-[11px] font-mono text-[#202124] overflow-x-auto max-h-40">
                    {APPS_SCRIPT_TEMPLATE}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}

        {apiError && (
          <p className="text-[13px] text-[#D93025] bg-[#FCE8E6]/60 px-3 py-2 rounded-[4px]">
            {apiError}
          </p>
        )}
      </div>

      {/* Footer */}
      <div className="px-5 py-3 border-t border-[#E5E7EB] bg-white flex justify-end shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-[14.5px] font-medium text-[#2B73C7] hover:bg-[#EBF3FC] rounded-[4px] transition-colors"
        >
          Done
        </button>
      </div>
    </motion.div>
  );
}
