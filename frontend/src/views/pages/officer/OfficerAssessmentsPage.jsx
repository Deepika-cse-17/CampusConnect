import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { officerService } from "../../../services/officerService";
import { Modal } from "../../components/Modal";
import { StatusBadge } from "../../components/StatusBadge";

const EMPTY_QUESTION = {
  question_type: "MCQ",
  prompt: "",
  optionsText: "",
  correct_option: 0,
  testCasesText: '[{"stdin":"1","expected_output":"1","is_sample":true},{"stdin":"2","expected_output":"2","is_sample":true},{"stdin":"3","expected_output":"3","is_sample":false},{"stdin":"4","expected_output":"4","is_sample":false}]',
  marks: 1,
};

export function OfficerAssessmentsPage() {
  const [assessments, setAssessments] = useState([]);
  const [ranking, setRanking] = useState([]);
  const [reviewSubmissions, setReviewSubmissions] = useState([]);
  const [reviewScores, setReviewScores] = useState({});
  const [savingReviewKey, setSavingReviewKey] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "Technical",
    duration_minutes: 30,
    starts_at: "",
    ends_at: "",
    questions: [{ ...EMPTY_QUESTION }],
  });

  async function load() {
    try {
      setAssessments(await officerService.listAssessments());
    } catch (error) {
      setMessage(error.response?.data?.detail || "Could not load assessments.");
    }
  }

  useEffect(() => { load(); }, []);

  function updateQuestion(index, patch) {
    setForm((current) => ({
      ...current,
      questions: current.questions.map((question, questionIndex) =>
        questionIndex === index ? { ...question, ...patch } : question
      ),
    }));
  }

  async function createAssessment(event) {
    event.preventDefault();
    try {
      const toLocalIso = (value) =>
        value ? new Date(value).toISOString() : value;
      const questions = form.questions.map((question) => {
        let testCases = null;
        if (question.question_type === "PROGRAMMING") {
          try {
            testCases = JSON.parse(question.testCasesText);
          } catch {
            throw new Error("Enter valid JSON test cases for each programming question.");
          }
          if (!Array.isArray(testCases)) {
            throw new Error("Programming test cases must be a JSON array.");
          }
          if (testCases.length !== 4) {
            throw new Error("Each programming question must have exactly four test cases.");
          }
          if (!testCases.some((testCase) => testCase.is_sample)) {
            throw new Error("Each programming question needs at least one sample test case.");
          }
          if (testCases.every((testCase) => testCase.is_sample)) {
            throw new Error("Each programming question needs at least one hidden test case.");
          }
        }
        return {
          question_type: question.question_type,
          prompt: question.prompt,
          options: question.question_type === "MCQ"
            ? question.optionsText.split(",").map((option) => option.trim()).filter(Boolean)
            : null,
          correct_option: question.question_type === "MCQ" ? Number(question.correct_option) : null,
          test_cases: testCases,
          marks: Number(question.marks),
        };
      });
      const payload = {
        ...form,
        duration_minutes: Number(form.duration_minutes),
        starts_at: toLocalIso(form.starts_at),
        ends_at: toLocalIso(form.ends_at),
        questions,
      };
      await officerService.createAssessment(payload);
      setOpen(false);
      setMessage("Assessment published successfully.");
      setForm({
        title: "",
        description: "",
        category: "Technical",
        duration_minutes: 30,
        starts_at: "",
        ends_at: "",
        questions: [{ ...EMPTY_QUESTION }],
      });
      load();
    } catch (error) {
      setMessage(error.response?.data?.detail || error.message || "Could not create assessment.");
    }
  }

  async function viewRanking(assessmentId) {
    setSelectedId(assessmentId);
    try {
      const [rankingData, submissionsData] = await Promise.all([
        officerService.getAssessmentRanking(assessmentId),
        officerService.listAssessmentSubmissions(assessmentId),
      ]);
      setRanking(rankingData);
      setReviewSubmissions(submissionsData);
    } catch (error) {
      setMessage(error.response?.data?.detail || "Could not load rankings.");
    }
  }

  async function saveProgrammingGrade(attemptId, answer) {
    const key = `${attemptId}:${answer.question_id}`;
    const points = Number(reviewScores[key] ?? answer.points);
    setSavingReviewKey(key);
    setMessage("");
    try {
      await officerService.gradeProgrammingAnswer(selectedId, attemptId, answer.question_id, points);
      await viewRanking(selectedId);
      setMessage("Programming answer grade saved.");
    } catch (error) {
      setMessage(error.response?.data?.detail || "Could not save grade.");
    } finally {
      setSavingReviewKey("");
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Online Assessments</h1>
          <p className="page-subtitle">Create aptitude and technical tests and review rankings.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setOpen(true)}>
          <Plus size={16} /> Create Assessment
        </button>
      </div>
      {message && <div className="alert alert-info" style={{ marginBottom: "16px" }}>{message}</div>}

      <div className="grid-2">
        <div className="card">
          <h2 className="card-title">Assessments</h2>
          {assessments.length === 0 ? (
            <div className="empty-state">No assessments created yet.</div>
          ) : assessments.map((item) => (
            <div key={item.id} style={{ padding: "12px 0", borderBottom: "1px solid var(--color-border)" }}>
              <strong>{item.title}</strong><br />
              <span className="text-subtle">
                {item.category} · {item.question_count} questions · {item.total_marks} marks
              </span>
              <div className="action-row" style={{ marginTop: "8px" }}>
                <StatusBadge label={item.status} variant="success" />
                <button className="btn btn-outline btn-sm" onClick={() => viewRanking(item.id)}>Review &amp; Rankings</button>
              </div>
            </div>
          ))}
        </div>

        <div className="card">
          <h2 className="card-title">Rankings</h2>
          {!selectedId ? (
            <div className="empty-state">Select an assessment to view rankings.</div>
          ) : ranking.length === 0 ? (
            <div className="empty-state">No submitted attempts yet.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Rank</th><th>Student</th><th>Department</th><th>Score</th></tr></thead>
                <tbody>{ranking.map((item) => (
                  <tr key={item.roll_number}>
                    <td>{item.rank}</td>
                    <td>{item.student_name}<br /><span className="text-subtle">{item.roll_number}</span></td>
                    <td>{item.department}</td>
                    <td>{item.score}/{item.total_marks}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </div>
        <div className="card">
          <h2 className="card-title">Programming submissions</h2>
          {!selectedId ? (
            <div className="empty-state">Select an assessment to review submissions.</div>
          ) : reviewSubmissions.length === 0 ? (
            <div className="empty-state">No submissions yet.</div>
          ) : reviewSubmissions.map((submission) => (
            <div key={submission.attempt_id} style={{ padding: "14px 0", borderBottom: "1px solid var(--color-border)" }}>
              <div className="card-header">
                <div>
                  <strong>{submission.student_name}</strong>
                  <div className="text-subtle">{submission.roll_number} · {submission.department}</div>
                  <div className="text-subtle">Current score: {submission.score}/{submission.total_marks}</div>
                </div>
                <StatusBadge
                  label={submission.pending_review ? "Review pending" : "Reviewed"}
                  variant={submission.pending_review ? "info" : "success"}
                />
              </div>
              {submission.answers.length === 0 ? (
                <div className="text-subtle">No programming questions in this assessment.</div>
              ) : submission.answers.map((answer) => {
                const key = `${submission.attempt_id}:${answer.question_id}`;
                return (
                  <div key={answer.question_id} className="card" style={{ padding: "12px", marginTop: "12px" }}>
                    <strong>{answer.prompt}</strong>
                    <div className="text-subtle" style={{ marginTop: "6px" }}>
                      {answer.language ? `Language: ${answer.language}` : "No code submitted"} · {answer.marks} marks
                    </div>
                    {answer.coding_answer ? (
                      <pre style={{ whiteSpace: "pre-wrap", overflowX: "auto", padding: "12px", background: "var(--color-surface-muted, #f5f5f5)" }}>{answer.coding_answer}</pre>
                    ) : (
                      <p className="text-subtle">No source code was submitted for this question.</p>
                    )}
                    {answer.test_cases.map((testCase, index) => (
                      <details key={index} style={{ marginTop: "8px" }}>
                        <summary>{testCase.is_sample ? "Sample" : "Hidden"} test {index + 1}</summary>
                        <div className="text-subtle" style={{ marginTop: "6px" }}>Input</div>
                        <pre style={{ whiteSpace: "pre-wrap", margin: "4px 0 8px" }}>{testCase.stdin || "(empty)"}</pre>
                        <div className="text-subtle">Expected output</div>
                        <pre style={{ whiteSpace: "pre-wrap", margin: "4px 0" }}>{testCase.expected_output}</pre>
                      </details>
                    ))}
                    <div className="action-row" style={{ marginTop: "12px" }}>
                      <label className="form-field" style={{ maxWidth: "150px" }}>
                        <span className="form-label">Awarded points</span>
                        <input
                          className="form-input"
                          type="number"
                          min="0"
                          max={answer.marks}
                          step="0.25"
                          value={reviewScores[key] ?? answer.points}
                          onChange={(event) => setReviewScores((current) => ({
                            ...current,
                            [key]: event.target.value,
                          }))}
                        />
                      </label>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={savingReviewKey === key}
                        onClick={() => saveProgrammingGrade(submission.attempt_id, answer)}
                      >
                        {savingReviewKey === key ? "Saving..." : answer.is_graded ? "Update grade" : "Save grade"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <Modal isOpen={open} title="Create Online Assessment" onClose={() => setOpen(false)}>
        <form className="form-stack" onSubmit={createAssessment}>
          <div className="form-grid-2">
            <div className="form-field"><label className="form-label">Title</label><input className="form-input" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required /></div>
            <div className="form-field"><label className="form-label">Category</label><input className="form-input" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} required /></div>
          </div>
          <div className="form-field"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} required /></div>
          <div className="form-grid-2">
            <div className="form-field"><label className="form-label">Duration (minutes)</label><input className="form-input" type="number" min="1" max="480" value={form.duration_minutes} onChange={(event) => setForm({ ...form, duration_minutes: event.target.value })} required /></div>
            <div className="form-field"><label className="form-label">Start time</label><input className="form-input" type="datetime-local" value={form.starts_at} onChange={(event) => setForm({ ...form, starts_at: event.target.value })} required /></div>
            <div className="form-field"><label className="form-label">End time</label><input className="form-input" type="datetime-local" value={form.ends_at} onChange={(event) => setForm({ ...form, ends_at: event.target.value })} required /></div>
          </div>

          {form.questions.map((question, index) => (
            <div className="card" key={index} style={{ padding: "16px" }}>
              <div className="card-header"><h3 className="card-title">Question {index + 1}</h3></div>
              <div className="form-grid-2">
                <div className="form-field"><label className="form-label">Type</label><select className="form-select" value={question.question_type} onChange={(event) => updateQuestion(index, { question_type: event.target.value })}><option value="MCQ">MCQ</option><option value="PROGRAMMING">Programming</option></select></div>
                <div className="form-field"><label className="form-label">Marks</label><input className="form-input" type="number" min="0.25" step="0.25" value={question.marks} onChange={(event) => updateQuestion(index, { marks: event.target.value })} /></div>
              </div>
              <div className="form-field"><label className="form-label">Question</label><textarea className="form-textarea" value={question.prompt} onChange={(event) => updateQuestion(index, { prompt: event.target.value })} required /></div>
              {question.question_type === "MCQ" ? (
                <>
                  <div className="form-field"><label className="form-label">Options (comma separated)</label><input className="form-input" value={question.optionsText} onChange={(event) => updateQuestion(index, { optionsText: event.target.value })} required /></div>
                  <div className="form-field"><label className="form-label">Correct option index (0-based)</label><input className="form-input" type="number" min="0" value={question.correct_option} onChange={(event) => updateQuestion(index, { correct_option: event.target.value })} required /></div>
                </>
              ) : (
                <div className="form-field">
                  <label className="form-label">Test cases (JSON)</label>
                  <textarea
                    className="form-textarea"
                    value={question.testCasesText}
                    onChange={(event) => updateQuestion(index, { testCasesText: event.target.value })}
                    required
                    spellCheck="false"
                  />
                  <span className="text-subtle">
                    Add exactly 4 cases with stdin, expected_output, and is_sample. Include at least one sample and one hidden case.
                  </span>
                </div>
              )}
              {form.questions.length > 1 && <button type="button" className="btn btn-danger btn-sm" onClick={() => setForm({ ...form, questions: form.questions.filter((_, i) => i !== index) })}>Remove</button>}
            </div>
          ))}
          <button type="button" className="btn btn-outline" onClick={() => setForm({ ...form, questions: [...form.questions, { ...EMPTY_QUESTION }] })}><Plus size={16} /> Add Question</button>
          <button className="btn btn-primary">Publish Assessment</button>
        </form>
      </Modal>
    </div>
  );
}
