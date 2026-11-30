export default function ActivitiesLoading() {
  return <div className="page"><section className="panel stack" aria-busy="true">
    <p role="status">Đang tải hoạt động…</p>
    <div className="loading-skeleton" aria-hidden="true"><span/><span/><span/></div>
  </section></div>;
}
