import { useEffect, useState } from "react";
import { announcementService } from "../../services/announcementService";

export function AnnouncementFeed() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    announcementService.list()
      .then((data) => { if (active) setItems(data); })
      .catch(() => { if (active) setError("Announcements could not be loaded."); });
    return () => { active = false; };
  }, []);

  return (
    <section className="card">
      <div className="card-header"><h2 className="card-title">Placement Announcements</h2></div>
      {error ? <div className="alert alert-danger">{error}</div> : items.length === 0 ? (
        <div className="empty-state">No announcements at this time.</div>
      ) : items.map((item) => (
        <article key={item.id} style={{ padding: "12px 0", borderTop: "1px solid var(--color-border)" }}>
          <div className="card-header" style={{ marginBottom: "6px" }}>
            <h3 style={{ fontSize: "0.98rem", fontWeight: 700 }}>{item.title}</h3>
            <span className="text-subtle" style={{ fontSize: "0.8rem" }}>
              {new Date(item.created_at).toLocaleString()}
            </span>
          </div>
          <p className="text-muted">{item.content}</p>
        </article>
      ))}
    </section>
  );
}
