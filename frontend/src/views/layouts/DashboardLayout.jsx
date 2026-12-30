import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Navbar } from "../components/Navbar";
import { Sidebar } from "../components/Sidebar";

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [assessmentMode, setAssessmentMode] = useState(false);

  return (
    <div className="dashboard-shell">
      {!assessmentMode && (
        <Navbar
          showSidebarToggle
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        />
      )}
      <div className={`dashboard-body${assessmentMode ? " assessment-mode" : ""}`}>
        {!assessmentMode && <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />}
        <main className={`dashboard-main${assessmentMode ? " assessment-mode-main" : ""}`}>
          <Outlet context={{ setAssessmentMode }} />
        </main>
      </div>
    </div>
  );
}
