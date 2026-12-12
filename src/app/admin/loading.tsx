export default function AdminLoading() {
  return (
    <div className="admin-loading" role="status" aria-live="polite">
      <div className="admin-loading-label">
        <span className="admin-loading-spinner" aria-hidden="true" />
        <span>Loading dashboard…</span>
      </div>
      <div className="admin-loading-skeleton" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}
