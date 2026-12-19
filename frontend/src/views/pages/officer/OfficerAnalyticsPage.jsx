import { useEffect, useState } from "react";
import { BarChart3, Briefcase, CheckCircle2, GraduationCap } from "lucide-react";
import { officerService } from "../../../services/officerService";
import { StatCard } from "../../components/StatCard";

export function OfficerAnalyticsPage() {
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const maxDepartmentRate = Math.max(
    ...(report?.department_breakdown.map((row) => row.placement_rate) || [0]),
    1,
  );
  const maxCompanyOffers = Math.max(
    ...(report?.company_breakdown.map((row) => row.offers) || [0]),
    1,
  );

  useEffect(() => {
    officerService
      .getAnalytics()
      .then(setReport)
      .catch((requestError) =>
        setError(requestError.response?.data?.detail || "Could not load placement analytics."),
      );
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Placement Analytics</h1>
          <p className="page-subtitle">
            Placement outcomes, department breakdown, and company offer statistics.
          </p>
        </div>
      </div>
      {error && <div className="alert alert-danger" style={{ marginBottom: "16px" }}>{error}</div>}
      {!report ? (
        !error && <div className="card">Loading placement report...</div>
      ) : (
        <>
          <div className="stats-grid">
            <StatCard
              title="Students Placed"
              value={report.placed_students}
              meta={`${report.placement_rate}% of ${report.total_students} students`}
              icon={GraduationCap}
            />
            <StatCard
              title="Verified Students"
              value={report.verified_students}
              meta="Profiles approved by Placement Cell"
              icon={CheckCircle2}
            />
            <StatCard
              title="Applications"
              value={report.total_applications}
              meta="Across all published opportunities"
              icon={Briefcase}
            />
            <StatCard
              title="Offers"
              value={report.total_offers}
              meta={`Average CTC: ${report.average_offer_ctc_lpa == null ? "—" : `${report.average_offer_ctc_lpa} LPA`}`}
              icon={BarChart3}
            />
          </div>
          <div className="grid-2">
            <section className="card">
              <div className="card-header">
                <h2 className="card-title">Department-wise Placement</h2>
              </div>
              {report.department_breakdown.length === 0 ? (
                <div className="empty-state">No student records available.</div>
              ) : (
                <>
                  <div className="table-wrap">
                    <table className="table">
                      <thead><tr><th>Department</th><th>Students</th><th>Placed</th><th>Placement Rate</th></tr></thead>
                      <tbody>
                        {report.department_breakdown.map((row) => (
                          <tr key={row.department}>
                            <td>{row.department}</td>
                            <td>{row.total_students}</td>
                            <td>{row.placed_students}</td>
                            <td>{row.placement_rate}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="metric-chart" aria-label="Placement rate by department">
                    {report.department_breakdown.map((row) => (
                      <div className="metric-chart-row" key={row.department}>
                        <div className="metric-chart-label">
                          <span>{row.department}</span><strong>{row.placement_rate}%</strong>
                        </div>
                        <div className="metric-chart-track">
                          <div
                            className="metric-chart-fill"
                            style={{ width: `${(row.placement_rate / maxDepartmentRate) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
            <section className="card">
              <div className="card-header">
                <h2 className="card-title">Company &amp; Offer Statistics</h2>
              </div>
              {report.company_breakdown.length === 0 ? (
                <div className="empty-state">No company records available.</div>
              ) : (
                <>
                  <div className="table-wrap">
                    <table className="table">
                      <thead><tr><th>Company</th><th>Applications</th><th>Offers</th><th>Avg. CTC</th></tr></thead>
                      <tbody>
                        {report.company_breakdown.map((row) => (
                          <tr key={row.company_id}>
                            <td>{row.company_name}</td>
                            <td>{row.applications}</td>
                            <td>{row.offers}</td>
                            <td>{row.average_ctc_lpa == null ? "—" : `${row.average_ctc_lpa} LPA`}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="metric-chart" aria-label="Offers by company">
                    {report.company_breakdown.map((row) => (
                      <div className="metric-chart-row" key={row.company_id}>
                        <div className="metric-chart-label">
                          <span>{row.company_name}</span><strong>{row.offers} offers</strong>
                        </div>
                        <div className="metric-chart-track">
                          <div
                            className="metric-chart-fill"
                            style={{ width: `${(row.offers / maxCompanyOffers) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
