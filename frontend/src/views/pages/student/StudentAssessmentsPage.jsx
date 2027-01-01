import { useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { studentService } from "../../../services/studentService";
import { StatusBadge } from "../../components/StatusBadge";

export function StudentAssessmentsPage() {
  const { setAssessmentMode } = useOutletContext();
  const [assessments, setAssessments] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [active, setActive] = useState(null);
  const [detail, setDetail] = useState(null);
  const [answers, setAnswers] = useState({});
  const [remaining, setRemaining] = useState(0);
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState("");
  const [showFullscreenWarning, setShowFullscreenWarning] = useState(false);
  const submitting = useRef(false);
  const suppressFullscreenWarning = useRef(false);
  const assessmentRef = useRef(null);

  async function load() {
    try {
      const [assessmentData, attemptData] = await Promise.all([
        studentService.listAssessments(),
        studentService.listAssessmentAttempts(),
      ]);
      setAssessments(assessmentData);
      setAttempts(attemptData);
    } catch (error) {
      setMessage(error.response?.data?.detail || "Could not load assessments.");
    }
  }

  useEffect(() => { load(); }, []);

  useEffect(() => {
    setAssessmentMode(Boolean(active));
    return () => setAssessmentMode(false);
  }, [active, setAssessmentMode]);

  useEffect(() => {
    function updateFullscreenState() {
      const fullscreen = document.fullscreenElement === assessmentRef.current;
      if (fullscreen) {
        setShowFullscreenWarning(false);
      } else if (active && !suppressFullscreenWarning.current) {
        setShowFullscreenWarning(true);
      }
    }

    document.addEventListener("fullscreenchange", updateFullscreenState);
    return () => document.removeEventListener("fullscreenchange", updateFullscreenState);
  }, [active]);

  async function returnToFullscreen() {
    try {
      await assessmentRef.current?.requestFullscreen();
    } catch {
      setMessage("Could not return to fullscreen. Check your browser permissions and try again.");
    }
  }

  async function startAssessment(assessmentId) {
    setMessage("");
    if (!document.fullscreenEnabled || !assessmentRef.current?.requestFullscreen) {
      setMessage("This browser does not support the full-screen mode required for assessments.");
      return;
    }

    try {
      await assessmentRef.current.requestFullscreen();
      const [assessmentDetail, attempt] = await Promise.all([
        studentService.getAssessment(assessmentId),
        studentService.startAssessment(assessmentId),
      ]);
      suppressFullscreenWarning.current = false;
      setShowFullscreenWarning(false);
      setDetail(assessmentDetail);
      setActive(attempt);
      setShowFullscreenWarning(document.fullscreenElement !== assessmentRef.current);
      setAnswers({});
      setRemaining(assessmentDetail.duration_minutes * 60);
      setResult(null);
    } catch (error) {
      setMessage(error.response?.data?.detail || (
        document.fullscreenElement === assessmentRef.current
          ? "Could not start assessment."
          : "Could not enter full-screen mode. Assessments require full screen to start."
      ));
      if (document.fullscreenElement === assessmentRef.current) {
        suppressFullscreenWarning.current = true;
        try {
          await document.exitFullscreen();
        } catch {
          setMessage("Could not start assessment or exit full screen. Please try again.");
        }
      }
    }
  }

  async function submitAssessment(autoSubmitted = false) {
    if (!active || submitting.current) return;
    submitting.current = true;
    try {
      const payload = detail.questions.map((question) => ({
        question_id: question.id,
        selected_option: question.question_type === "MCQ"
          ? (answers[question.id]?.selected_option ?? null)
          : null,
        coding_answer: question.question_type === "PROGRAMMING"
          ? (answers[question.id]?.coding_answer ?? "")
          : null,
        language: question.question_type === "PROGRAMMING"
          ? (answers[question.id]?.language ?? "python")
          : "python",
      }));
      const submitted = await studentService.submitAssessment(active.assessment_id, payload);
      suppressFullscreenWarning.current = true;
      setResult(submitted);
      setActive(null);
      setDetail(null);
      setMessage(autoSubmitted ? "Time expired. Assessment submitted automatically." : "Assessment submitted successfully.");
      if (document.fullscreenElement === assessmentRef.current) {
        try {
          await document.exitFullscreen();
        } catch {
          setMessage("Assessment submitted, but full screen could not be closed.");
        }
      }
      load();
    } catch (error) {
      setMessage(error.response?.data?.detail || "Could not submit assessment.");
    } finally {
      submitting.current = false;
    }
  }

  useEffect(() => {
    if (!active) return undefined;
    const interval = window.setInterval(() => {
      setRemaining((current) => {
        if (current <= 1) {
          window.clearInterval(interval);
          submitAssessment(true);
          return 0;
        }
        return current - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [active, detail, answers]);

  async function viewResult(attemptId) {
    try {
      setResult(await studentService.getAssessmentAttempt(attemptId));
      setActive(null);
      setDetail(null);
    } catch (error) {
      setMessage(error.response?.data?.detail || "Could not load result.");
    }
  }

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const assessmentAvailability = (assessment) => {
    const now = Date.now();
    const endsAt = new Date(assessment.ends_at).getTime();
    if (now > endsAt) {
      return { available: false, label: "Assessment ended" };
    }
    return { available: true, label: "Available now" };
  };

  return (
    <div
      ref={assessmentRef}
      className={active && detail ? "assessment-session" : "assessment-launcher"}
    >
      <div className="page-header">
        <div><h1 className="page-title">Online Assessments</h1><p className="page-subtitle">Attempt published tests and view your results.</p></div>
      </div>
      {message && <div className="alert alert-info" style={{ marginBottom: "16px" }}>{message}</div>}

      {active && detail ? (
        <>
          <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">{detail.title}</h2>
              <p className="text-subtle">{detail.category} · {detail.total_marks} marks</p>
              <p className="text-subtle">Assessment mode hides portal navigation. Full screen is required; leaving it shows a warning.</p>
            </div>
            <div className="assessment-controls">
              <StatusBadge label={`${minutes}:${String(seconds).padStart(2, "0")} remaining`} variant={remaining < 60 ? "danger" : "info"} />
            </div>
          </div>
          <div className="form-stack">
            {detail.questions.map((question, index) => (
              <div className="card" key={question.id} style={{ padding: "16px" }}>
                <strong>{index + 1}. {question.prompt}</strong>
                <span className="text-subtle" style={{ marginLeft: "8px" }}>({question.marks} marks)</span>
                {question.question_type === "MCQ" ? (
                  <div className="form-stack" style={{ marginTop: "12px" }}>
                    {question.options.map((option, optionIndex) => (
                      <label key={optionIndex} style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                        <input type="radio" name={`question-${question.id}`} checked={answers[question.id]?.selected_option === optionIndex} onChange={() => setAnswers((current) => ({ ...current, [question.id]: { selected_option: optionIndex } }))} />
                        {option}
                      </label>
                    ))}
                  </div>
                ) : (
                  <>
                    <p className="text-subtle" style={{ marginTop: "8px" }}>Choose a language. Your code and language will be sent to the placement officer for manual review.</p>
                    <div className="form-field" style={{ marginTop: "8px" }}>
                      <label className="form-label" htmlFor={`language-${question.id}`}>Language</label>
                      <select
                        id={`language-${question.id}`}
                        className="form-select"
                        value={answers[question.id]?.language || "python"}
                        onChange={(event) => setAnswers((current) => ({
                          ...current,
                          [question.id]: {
                            ...current[question.id],
                            language: event.target.value,
                          },
                        }))}
                      >
                        <option value="python">Python 3</option>
                        <option value="cpp">C++</option>
                        <option value="java">Java</option>
                        <option value="javascript">JavaScript (Node.js)</option>
                      </select>
                    </div>
                    <textarea
                      className="form-textarea"
                      style={{ marginTop: "8px", minHeight: "180px", fontFamily: "monospace" }}
                      value={answers[question.id]?.coding_answer || ""}
                      onChange={(event) => setAnswers((current) => ({
                        ...current,
                        [question.id]: {
                          ...current[question.id],
                          coding_answer: event.target.value,
                        },
                      }))}
                      placeholder="Write your solution here"
                      spellCheck="false"
                    />
                    {question.sample_tests?.length > 0 && (
                      <div className="form-stack" style={{ marginTop: "12px" }}>
                        {question.sample_tests.map((test, testIndex) => (
                          <div key={testIndex} className="card" style={{ padding: "12px" }}>
                            <strong>Sample test {testIndex + 1}</strong>
                            <div className="text-subtle" style={{ marginTop: "6px" }}>Input</div>
                            <pre style={{ whiteSpace: "pre-wrap", margin: "4px 0 8px" }}>{test.stdin || "(empty)"}</pre>
                            <div className="text-subtle">Expected output</div>
                            <pre style={{ whiteSpace: "pre-wrap", margin: "4px 0" }}>{test.expected_output}</pre>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>
          <button className="btn btn-primary" style={{ marginTop: "18px" }} onClick={() => submitAssessment(false)}>Submit Assessment</button>
          </div>
          {showFullscreenWarning && (
            <div className="modal-backdrop" role="presentation">
              <div
                className="modal-card"
                role="dialog"
                aria-modal="true"
                aria-labelledby="fullscreen-warning-title"
              >
                <h2 id="fullscreen-warning-title" className="card-title">Leaving full screen?</h2>
                <p style={{ marginTop: "12px" }}>
                  Full screen is required to continue. Your timer will continue while you are outside full screen.
                </p>
                <div className="action-row" style={{ marginTop: "20px", justifyContent: "flex-end" }}>
                  <button type="button" className="btn btn-primary" onClick={returnToFullscreen}>
                    Return to full screen
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      ) : result ? (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">{result.assessment_title} Result</h2>
            {result.pending_review
              ? <StatusBadge label="Awaiting manual review" variant="info" />
              : <StatusBadge label={`${result.score}/${result.total_marks}`} variant="success" />}
          </div>
          {result.pending_review && (
            <p className="text-subtle">Your programming answers are awaiting officer review. The score shown below is provisional.</p>
          )}
          {result.answers?.map((answer, index) => (
            <div key={answer.question_id} style={{ padding: "12px 0", borderBottom: "1px solid var(--color-border)" }}>
              <strong>{index + 1}. {answer.prompt}</strong>
              <p className="text-muted">Your answer: {answer.question_type === "MCQ" ? (answer.selected_option === null ? "Not answered" : answer.selected_option) : (answer.coding_answer || "Not answered")}</p>
              {answer.language && <p className="text-subtle">Language: {answer.language}</p>}
              <p className="text-subtle">{answer.question_type === "PROGRAMMING" && !answer.is_graded ? "Awaiting manual review" : `Score: ${answer.points}/${answer.marks}`}</p>
            </div>
          ))}
          <button className="btn btn-outline" style={{ marginTop: "16px" }} onClick={() => setResult(null)}>Back</button>
        </div>
      ) : (
        <div className="grid-2">
          <div className="card">
            <h2 className="card-title">Available Assessments</h2>
            {assessments.length === 0 ? <div className="empty-state">No assessments available.</div> : assessments.map((item) => (
              <div key={item.id} style={{ padding: "12px 0", borderBottom: "1px solid var(--color-border)" }}>
                <strong>{item.title}</strong><br />
                <span className="text-subtle">{item.category} · {item.duration_minutes} minutes · {item.total_marks} marks</span>
                {(() => {
                  const availability = assessmentAvailability(item);
                  return (
                    <div className="action-row" style={{ marginTop: "8px" }}>
                      <span className="text-subtle">{availability.label}</span>
                      <button
                        className="btn btn-primary btn-sm"
                        disabled={!availability.available || !document.fullscreenEnabled}
                        onClick={() => startAssessment(item.id)}
                      >
                        Start Test
                      </button>
                      {!document.fullscreenEnabled && (
                        <span className="text-subtle">Full-screen mode is required to start.</span>
                      )}
                    </div>
                  );
                })()}
              </div>
            ))}
          </div>
          <div className="card">
            <h2 className="card-title">My Results</h2>
            {attempts.length === 0 ? <div className="empty-state">No attempts yet.</div> : attempts.map((attempt) => (
              <div key={attempt.id} style={{ padding: "12px 0", borderBottom: "1px solid var(--color-border)" }}>
                <strong>{attempt.assessment_title}</strong><br />
                <StatusBadge
                  label={attempt.pending_review
                    ? `${attempt.status}: Awaiting review`
                    : `${attempt.status}: ${attempt.score}/${attempt.total_marks}`}
                  variant={attempt.pending_review ? "info" : "success"}
                />
                {attempt.status !== "IN_PROGRESS" && <button className="btn btn-outline btn-sm" style={{ marginLeft: "8px" }} onClick={() => viewResult(attempt.id)}>View Result</button>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
