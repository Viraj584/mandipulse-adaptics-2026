import React, { useEffect } from 'react';
import { CheckCircle2, QrCode, X } from 'lucide-react';
import { t } from '../lib/i18n';
import type { BookingConfirmation, Lang } from '../types/mandipulse';

interface BookingModalProps {
  lang: Lang;
  booking: BookingConfirmation | null;
  onClose: () => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({ lang, booking, onClose }) => {
  useEffect(() => {
    if (!booking) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [booking, onClose]);

  if (!booking) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
    >
      <div
        className="reveal-enter w-full max-w-md rounded-xl border p-6"
        style={{
          backgroundColor: 'var(--surface-1)',
          borderColor: 'var(--accent-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-6 w-6" style={{ color: 'var(--accent-primary)' }} />
            <h2 id="booking-modal-title" className="font-display text-lg font-bold" style={{ color: 'var(--ink-primary)' }}>
              {t(lang, 'bookingConfirmed')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'close')}
            className="flex h-10 w-10 items-center justify-center rounded-lg border"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-primary)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div
          className="mt-4 rounded-xl border p-4"
          style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border-subtle)' }}
        >
          <p className="font-display text-base font-bold" style={{ color: 'var(--ink-primary)' }}>
            {booking.title}
          </p>
          <p className="mt-0.5 text-sm" style={{ color: 'var(--ink-secondary)' }}>
            {booking.subtitle}
          </p>

          <div className="mt-4 flex items-center justify-between border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
            <div>
              <span className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                {t(lang, 'gateOtpLabel')}
              </span>
              <p className="font-mono-num text-2xl font-bold tracking-widest" style={{ color: 'var(--accent-primary)' }}>
                {booking.otp}
              </p>
              <span className="font-mono-num text-xs" style={{ color: 'var(--ink-secondary)' }}>
                {t(lang, 'bookingIdLabel')}: {booking.bookingId} · {booking.qtyKg} kg
              </span>
            </div>
            <div
              className="flex h-16 w-16 items-center justify-center rounded-lg border"
              style={{ backgroundColor: 'var(--surface-1)', borderColor: 'var(--border-strong)', color: 'var(--ink-primary)' }}
              aria-hidden="true"
            >
              <QrCode className="h-11 w-11" />
            </div>
          </div>
        </div>

        <p className="mt-3 text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
          {t(lang, 'showOtpNote')}
        </p>

        <button
          type="button"
          onClick={onClose}
          className="tactile-btn mt-5 min-h-12 w-full rounded-lg text-sm font-bold"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--on-accent-primary)',
          }}
        >
          {t(lang, 'close')}
        </button>
      </div>
    </div>
  );
};
