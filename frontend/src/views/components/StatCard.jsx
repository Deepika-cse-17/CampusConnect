export function StatCard({ title, value, meta, icon: Icon }) {
  return (
    <div className="card stat-card">
      <div className="stat-card-top">
        <span>{title}</span>
        {Icon && (
          <span className="stat-icon">
            <Icon size={17} />
          </span>
        )}
      </div>
      <div className="stat-value">{value}</div>
      {meta && <div className="stat-meta">{meta}</div>}
    </div>
  );
}
