import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Sparkles, AlertCircle, Copy, Share2 } from 'lucide-react';
import Markdown from 'react-markdown';
import { Report } from '../types';

interface ReportViewerModalProps {
  report: Report | null;
  onClose: () => void;
}

export default function ReportViewerModal({ report, onClose }: ReportViewerModalProps) {
  if (!report) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(report.reportMarkdown);
    alert('Financial Advice Report copied to clipboard!');
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop Scrim */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-[#111118]/80 backdrop-blur-md"
        />

        {/* Modal Main Frame */}
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="relative z-10 flex h-full max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-[#2a2a36] bg-[#151521] shadow-modal overflow-hidden"
        >
          {/* Decorative Glowing Head */}
          <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-[#7931dd] via-[#fb7185] to-[#1fd76d]" />

          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#2a2a36] px-6 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#7931dd]/15 text-[#7931dd]">
                <Sparkles size={18} className="animate-pulse" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-white">AI Habit Advisor</h3>
                <p className="text-sans text-xs text-[#a1a1aa]">Real-time Insights • {new Date(report.generatedAt).toLocaleDateString()}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="rounded-full bg-[#13131d] p-2 text-[#a1a1aa] hover:bg-[#1e1e28] hover:text-white"
            >
              <X size={18} />
            </button>
          </div>

          {/* Content Body */}
          <div className="flex-1 overflow-y-auto px-6 py-6 scroll-smooth">
            <div className="markdown-body text-sm leading-relaxed text-[#e4e4e7] space-y-4">
              <Markdown>{report.reportMarkdown}</Markdown>
            </div>
          </div>

          {/* Footer Controls */}
          <div className="flex items-center justify-between border-t border-[#2a2a36] bg-[#13131d] px-6 py-4">
            <div className="flex items-center gap-1.5 text-xs text-[#71717a]">
              <AlertCircle size={14} className="text-[#fb7185]" />
              Non-binding financial guidance
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleCopy}
                className="flex items-center gap-2 rounded-xl bg-[#1e1e28] border border-[#2a2a36] px-4 py-2.5 font-display text-xs font-semibold text-white transition-all hover:bg-[#2a2a36]"
              >
                <Copy size={14} />
                Copy Text
              </button>
              <button
                onClick={onClose}
                className="rounded-xl bg-[#7931dd] px-6 py-2.5 font-display text-xs font-bold text-white transition-all shadow-cta hover:bg-[#6366f1]"
              >
                Done
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
