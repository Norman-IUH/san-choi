export default function ActivitiesLoading() {
  return <div className="page"><section className="panel stack" aria-busy="true" aria-label="Không gian hoạt động">
    <p role="status">Đang mở không gian hoạt động…</p>
    <div className="loading-skeleton" aria-hidden="true"><span/><span/><span/></div>
  </section></div>;
}
