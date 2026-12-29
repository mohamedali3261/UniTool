export function ScanStatus({ ar }: { ar: boolean }) {
  return (
    <div role="status" aria-live="polite" className="bgr-status">
      <span className="bgr-status-dot" aria-hidden="true" />
      <span className="bgr-status-text">{ar ? 'جاري إزالة الخلفية' : 'Removing background'}</span>
      <span className="bgr-status-track" aria-hidden="true"><i /></span>
    </div>
  );
}
