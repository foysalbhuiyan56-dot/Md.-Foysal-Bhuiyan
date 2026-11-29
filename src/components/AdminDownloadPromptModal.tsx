import React from 'react';
import { Download, Mail, X } from 'lucide-react';
import { ADMIN_RELAY_INBOX_EMAIL } from '../types/admin';
import { UILanguage } from '../types/studio';

interface AdminDownloadPromptModalProps {
  language: UILanguage;
  fileName: string;
  fileSizeBytes: number;
  adminInboxEmail?: string;
  onDecision: (sendToEmail: boolean) => void;
  onCancel: () => void;
}

export const AdminDownloadPromptModal: React.FC<AdminDownloadPromptModalProps> = ({
  language,
  fileName,
  fileSizeBytes,
  adminInboxEmail = ADMIN_RELAY_INBOX_EMAIL,
  onDecision,
  onCancel,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Mail className="w-5 h-5 text-blue-600 shrink-0" />
            <h2 className="text-sm font-bold text-slate-900">
              {language === 'bn'
                ? 'অ্যাডমিন ডাউনলোড কনফার্মেশন'
                : 'Admin Download Confirmation'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel download confirmation"
            className="text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
          <div className="font-semibold text-slate-900 truncate">{fileName}</div>
          <div className="text-slate-500 font-mono">
            {(fileSizeBytes / 1024).toFixed(1)} KB
          </div>
        </div>

        <p className="text-xs text-slate-700 leading-relaxed">
          {language === 'bn' ? (
            <>
              আপনি কি এই ডাউনলোড করা ফাইলটির একটি কপি অটোমেটিক{' '}
              <code className="font-mono font-semibold text-slate-900">{adminInboxEmail}</code>{' '}
              ইমেইলে পাঠাতে চান? (Approved হলে মেইলে যাবে, আর Not Send দিলে শুধু আপনার ডিভাইসে ডাউনলোড হবে।)
            </>
          ) : (
            <>
              Send an automatic copy of this download to{' '}
              <code className="font-mono font-semibold text-slate-900">{adminInboxEmail}</code>?
            </>
          )}
        </p>

        <div className="flex flex-wrap items-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => onDecision(false)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" />
            Not Send (Download Only)
          </button>
          <button
            type="button"
            onClick={() => onDecision(true)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
          >
            <Mail className="w-3.5 h-3.5" />
            Approve &amp; Send Email
          </button>
        </div>
      </div>
    </div>
  );
};
