import { useEffect, useState } from 'react';
import {
  renderCertificateDataUrl,
  triggerPngDownload,
  type CertificateData,
} from '../lib/certificate';

interface Props {
  certificates: CertificateData[];
  initialId?: string;
  onClose: () => void;
}

export function CertificateModal({ certificates, initialId, onClose }: Props) {
  const [selectedId, setSelectedId] = useState(initialId || certificates[0]?.id || '');
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeCert = certificates.find((c) => c.id === selectedId) || certificates[0];

  useEffect(() => {
    if (!activeCert) return;
    let cancelled = false;
    setDataUrl(null);
    setError(null);
    renderCertificateDataUrl(activeCert)
      .then((url) => {
        if (!cancelled) setDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setError('Could not render certificate preview.');
      });
    return () => {
      cancelled = true;
    };
  }, [activeCert]);

  if (!activeCert) return null;

  const handleDownload = () => {
    if (!dataUrl) return;
    triggerPngDownload(dataUrl, `cheers-2027-${activeCert.recipientName}-${activeCert.awardTitle}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="deco-frame w-full max-w-4xl rounded-2xl bg-[#0e242c] p-4 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e7c275]/30 pb-3">
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-[#e7c275]">
              Official Gala Keepsake
            </div>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-[#fff5dc]">
              {activeCert.badge} {activeCert.awardTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-full border border-[#e7c275]/40 text-[#fae3a8] text-xs font-bold hover:bg-[#e7c275]/15 cursor-pointer"
          >
            ✕ Close
          </button>
        </div>

        {certificates.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {certificates.map((cert) => {
              const active = cert.id === activeCert.id;
              return (
                <button
                  key={cert.id}
                  type="button"
                  onClick={() => setSelectedId(cert.id)}
                  className={`text-xs font-bold px-3 py-1.5 rounded-full border transition cursor-pointer ${
                    active
                      ? 'border-[#fae3a8] bg-[#e7c275] text-[#0e242c]'
                      : 'border-[#e7c275]/35 bg-[#08151d]/70 text-[#f3e6c8] hover:border-[#e7c275]/70'
                  }`}
                >
                  {cert.badge} {cert.awardTitle}
                </button>
              );
            })}
          </div>
        )}

        <div className="rounded-xl overflow-hidden border border-[#e7c275]/40 bg-[#08151d] flex items-center justify-center min-h-[260px]">
          {error ? (
            <p className="text-sm text-[#fda4af] p-6">{error}</p>
          ) : dataUrl ? (
            <img
              src={dataUrl}
              alt={`${activeCert.recipientName} — ${activeCert.awardTitle}`}
              className="w-full h-auto block"
            />
          ) : (
            <div className="text-xs uppercase tracking-[0.2em] text-[#e7c275] animate-pulse p-8">
              Stamping gold wax seal…
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-[#c6b793]">
            High-res PNG (1600×1120) — perfect for Slack, Teams, or framing next to your webcam.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              disabled={!dataUrl}
              className="btn-gold text-xs font-extrabold uppercase tracking-wider px-5 py-2.5 rounded-full cursor-pointer disabled:opacity-50"
            >
              ⬇ Download Certificate (PNG)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
