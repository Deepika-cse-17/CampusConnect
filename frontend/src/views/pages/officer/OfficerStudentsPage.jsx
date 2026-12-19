import { useEffect, useState } from "react";
import { CheckCircle2, Search, ShieldOff } from "lucide-react";
import { DEPARTMENTS, PLACEMENT_BADGE_MAP } from "../../../models/profileModel";
import { useOfficerController } from "../../../controllers/useOfficerController";
import { StatusBadge } from "../../components/StatusBadge";

export function OfficerStudentsPage() {
  const {
    students,
    loading,
    error,
    success,
    fetchStudents,
    toggleStudentVerify,
    updateStudentAccount,
  } = useOfficerController();

  const [filters, setFilters] = useState({
    search: "",
    department: "",
    is_verified: "",
    placement_status: "",
  });

  useEffect(() => {
    fetchStudents(filters);
  }, [fetchStudents]);

  function handleApplyFilters(event) {
    event.preventDefault();
    fetchStudents(filters);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Student Directory &amp; Verification</h1>
          <p className="page-subtitle">
            Verify student academic records, manage account status, and track placement status.
          </p>
        </div>
        <StatusBadge label={`${students.length} Students`} variant="primary" />
      </div>

      {error && (
        <div className="alert alert-danger" style={{ marginBottom: "16px" }}>
          {error}
        </div>
      )}
      {success && (
        <div className="alert alert-success" style={{ marginBottom: "16px" }}>
          {success}
        </div>
      )}

      <div className="card">
        <form className="filter-bar" onSubmit={handleApplyFilters}>
          <input
            className="form-input"
            placeholder="Search name, email, roll no..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
          <select
            className="form-select"
            value={filters.department}
            onChange={(e) => setFilters({ ...filters, department: e.target.value })}
          >
            <option value="">All Departments</option>
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
          <select
            className="form-select"
            value={filters.is_verified}
            onChange={(e) => setFilters({ ...filters, is_verified: e.target.value })}
          >
            <option value="">All Verification States</option>
            <option value="true">Verified</option>
            <option value="false">Pending Verification</option>
          </select>
          <select
            className="form-select"
            value={filters.placement_status}
            onChange={(e) => setFilters({ ...filters, placement_status: e.target.value })}
          >
            <option value="">All Placement States</option>
            <option value="UNPLACED">Unplaced</option>
            <option value="PLACED">Placed</option>
          </select>
          <button type="submit" className="btn btn-primary btn-sm">
            <Search size={15} />
            Filter
          </button>
        </form>

        {loading ? (
          <div className="empty-state">Loading student records...</div>
        ) : students.length === 0 ? (
          <div className="empty-state">
            No student profiles match the current filters.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Roll No.</th>
                  <th>Department</th>
                  <th>CGPA / Backlogs</th>
                  <th>Resumes</th>
                  <th>Verification</th>
                  <th>Placement</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => {
                  const placementBadge = PLACEMENT_BADGE_MAP[student.placement_status] || {
                    label: student.placement_status,
                    variant: "neutral",
                  };

                  return (
                    <tr key={student.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{student.full_name}</div>
                        <div className="text-subtle" style={{ fontSize: "0.8rem" }}>
                          {student.email}
                        </div>
                      </td>
                      <td style={{ fontWeight: 600 }}>{student.roll_number}</td>
                      <td>
                        <div>{student.department}</div>
                        <div className="text-subtle" style={{ fontSize: "0.8rem" }}>
                          Class of {student.graduation_year}
                        </div>
                      </td>
                      <td>
                        <strong>{student.cgpa}</strong> CGPA
                        <div className="text-subtle" style={{ fontSize: "0.8rem" }}>
                          {student.active_backlogs} active backlogs
                        </div>
                      </td>
                      <td>{student.resume_count}</td>
                      <td>
                        <StatusBadge
                          label={student.is_verified ? "Verified" : "Pending"}
                          variant={student.is_verified ? "success" : "warning"}
                        />
                        {!student.is_active && (
                          <div style={{ marginTop: "4px" }}>
                            <StatusBadge label="Inactive" variant="danger" />
                          </div>
                        )}
                      </td>
                      <td>
                        <StatusBadge
                          label={placementBadge.label}
                          variant={placementBadge.variant}
                        />
                      </td>
                      <td>
                        <div className="action-row">
                          <button
                            type="button"
                            className={`btn btn-sm ${
                              student.is_verified ? "btn-outline" : "btn-success"
                            }`}
                            onClick={() => toggleStudentVerify(student)}
                          >
                            {student.is_verified ? (
                              <>
                                <ShieldOff size={14} /> Unverify
                              </>
                            ) : (
                              <>
                                <CheckCircle2 size={14} /> Verify
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() =>
                              updateStudentAccount(student.id, {
                                placement_status:
                                  student.placement_status === "PLACED" ? "UNPLACED" : "PLACED",
                              })
                            }
                          >
                            {student.placement_status === "PLACED"
                              ? "Mark Unplaced"
                              : "Mark Placed"}
                          </button>

                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() =>
                              updateStudentAccount(student.id, {
                                is_active: !student.is_active,
                              })
                            }
                          >
                            {student.is_active ? "Deactivate" : "Activate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
