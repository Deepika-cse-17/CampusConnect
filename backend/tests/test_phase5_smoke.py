import unittest
from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.security import hash_password
from app.main import app
from app.models.application import Application
from app.models.company import Company, VerificationStatus
from app.models.opportunity import (
    ApprovalStatus,
    Opportunity,
    OpportunityType,
    WorkMode,
)
from app.models.resume import Resume
from app.models.student_profile import PlacementStatus, StudentProfile
from app.models.user import User, UserRole


class CampusConnectApiSmokeTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        self.session_factory = sessionmaker(bind=self.engine, autoflush=False)
        Base.metadata.create_all(bind=self.engine)
        app.dependency_overrides[get_db] = self._override_get_db
        self.client = TestClient(app)
        self._create_demo_records()

    def tearDown(self):
        app.dependency_overrides.pop(get_db, None)
        Base.metadata.drop_all(bind=self.engine)
        self.engine.dispose()

    def _override_get_db(self):
        db = self.session_factory()
        try:
            yield db
        finally:
            db.close()

    def _create_demo_records(self):
        db = self.session_factory()
        self.password = "SmokeTest@123"
        self.officer = User(
            full_name="Test Officer",
            email="officer@test-campusconnect.edu",
            password_hash=hash_password(self.password),
            role=UserRole.OFFICER,
            is_active=True,
        )
        self.company_user = User(
            full_name="Test Recruiter",
            email="recruiter@test-campusconnect.com",
            password_hash=hash_password(self.password),
            role=UserRole.COMPANY,
            is_active=True,
        )
        self.other_company_user = User(
            full_name="Other Recruiter",
            email="other@test-campusconnect.com",
            password_hash=hash_password(self.password),
            role=UserRole.COMPANY,
            is_active=True,
        )
        self.student_user = User(
            full_name="Test Student",
            email="student@test-campusconnect.edu",
            password_hash=hash_password(self.password),
            role=UserRole.STUDENT,
            is_active=True,
        )
        self.ineligible_user = User(
            full_name="Ineligible Student",
            email="ineligible@test-campusconnect.edu",
            password_hash=hash_password(self.password),
            role=UserRole.STUDENT,
            is_active=True,
        )
        db.add_all(
            [
                self.officer,
                self.company_user,
                self.other_company_user,
                self.student_user,
                self.ineligible_user,
            ]
        )
        db.flush()

        company = Company(
            user_id=self.company_user.id,
            name="Test Company",
            industry="Software",
            location="Bengaluru",
            hr_name="Test HR",
            hr_email="hr@test-campusconnect.com",
            verification_status=VerificationStatus.VERIFIED,
            verified_by=self.officer.id,
        )
        other_company = Company(
            user_id=self.other_company_user.id,
            name="Other Company",
            industry="Software",
            location="Bengaluru",
            hr_name="Other HR",
            hr_email="other-hr@test-campusconnect.com",
            verification_status=VerificationStatus.VERIFIED,
            verified_by=self.officer.id,
        )
        profile = StudentProfile(
            user_id=self.student_user.id,
            roll_number="TEST-001",
            department="Computer Science & Engineering",
            graduation_year=datetime.now().year + 1,
            cgpa=8.50,
            active_backlogs=0,
            skills=["Python"],
            placement_status=PlacementStatus.UNPLACED,
            is_verified=True,
        )
        ineligible_profile = StudentProfile(
            user_id=self.ineligible_user.id,
            roll_number="TEST-002",
            department="Mechanical Engineering",
            graduation_year=datetime.now().year + 1,
            cgpa=6.00,
            active_backlogs=2,
            skills=[],
            placement_status=PlacementStatus.UNPLACED,
            is_verified=True,
        )
        db.add_all([company, other_company, profile, ineligible_profile])
        db.flush()

        resume = Resume(
            student_id=profile.id,
            title="Test Resume",
            file_name="test-resume.pdf",
            file_path="unused-in-api-test.pdf",
            file_size=10,
            is_default=True,
        )
        ineligible_resume = Resume(
            student_id=ineligible_profile.id,
            title="Ineligible Student Resume",
            file_name="ineligible-resume.pdf",
            file_path="unused-in-api-test.pdf",
            file_size=10,
            is_default=True,
        )
        opportunity = Opportunity(
            company_id=company.id,
            created_by=self.company_user.id,
            title="Graduate Software Engineer",
            opportunity_type=OpportunityType.FULL_TIME,
            description="Build and maintain software products.",
            location="Bengaluru",
            work_mode=WorkMode.HYBRID,
            ctc_lpa=12,
            min_cgpa=7,
            allowed_departments=["Computer Science & Engineering"],
            max_backlogs=0,
            graduation_year=profile.graduation_year,
            application_deadline=datetime.now(timezone.utc) + timedelta(days=30),
            approval_status=ApprovalStatus.PUBLISHED,
        )
        db.add_all([resume, ineligible_resume, opportunity])
        db.commit()
        self.company_id = company.id
        self.student_profile_id = profile.id
        self.resume_id = resume.id
        self.ineligible_resume_id = ineligible_resume.id
        self.opportunity_id = opportunity.id
        db.close()

    def _login(self, email):
        response = self.client.post(
            "/api/v1/auth/login",
            json={"email": email, "password": self.password},
        )
        self.assertEqual(response.status_code, 200, response.text)
        return {"Authorization": f"Bearer {response.json()['access_token']}"}

    def test_end_to_end_student_company_officer_workflow(self):
        student_headers = self._login("student@test-campusconnect.edu")
        company_headers = self._login("recruiter@test-campusconnect.com")
        officer_headers = self._login("officer@test-campusconnect.edu")
        other_company_headers = self._login("other@test-campusconnect.com")

        opportunities = self.client.get(
            "/api/v1/student/opportunities", headers=student_headers
        )
        self.assertEqual(opportunities.status_code, 200, opportunities.text)
        self.assertTrue(opportunities.json()[0]["is_eligible"])

        ineligible_headers = self._login("ineligible@test-campusconnect.edu")
        ineligible_opportunities = self.client.get(
            "/api/v1/student/opportunities", headers=ineligible_headers
        )
        self.assertFalse(ineligible_opportunities.json()[0]["is_eligible"])
        rejected_application = self.client.post(
            "/api/v1/student/applications",
            headers=ineligible_headers,
            json={
                "opportunity_id": self.opportunity_id,
                "resume_id": self.ineligible_resume_id,
            },
        )
        self.assertEqual(rejected_application.status_code, 403)

        applied = self.client.post(
            "/api/v1/student/applications",
            headers=student_headers,
            json={"opportunity_id": self.opportunity_id, "resume_id": self.resume_id},
        )
        self.assertEqual(applied.status_code, 201, applied.text)
        application_id = applied.json()["id"]
        duplicate = self.client.post(
            "/api/v1/student/applications",
            headers=student_headers,
            json={"opportunity_id": self.opportunity_id, "resume_id": self.resume_id},
        )
        self.assertEqual(duplicate.status_code, 409)

        schedule = self.client.post(
            "/api/v1/officer/interviews",
            headers=officer_headers,
            json={
                "application_id": application_id,
                "round_name": "Technical Interview",
                "interview_mode": "ONLINE",
                "scheduled_at": (datetime.now(timezone.utc) + timedelta(days=2)).isoformat(),
                "duration_minutes": 60,
                "location_or_link": "https://meet.example.com/test",
            },
        )
        self.assertEqual(schedule.status_code, 201, schedule.text)
        self.assertEqual(schedule.json()["student_name"], "Test Student")
        student_interviews = self.client.get(
            "/api/v1/student/interviews", headers=student_headers
        )
        self.assertEqual(len(student_interviews.json()), 1)

        company_interviews = self.client.get(
            "/api/v1/company/interviews", headers=company_headers
        )
        self.assertEqual(len(company_interviews.json()), 1)
        company_schedule = self.client.post(
            "/api/v1/company/interviews",
            headers=company_headers,
            json={
                "application_id": application_id,
                "round_name": "Hiring Manager Round",
                "interview_mode": "OFFLINE",
                "scheduled_at": (datetime.now(timezone.utc) + timedelta(days=4)).isoformat(),
                "duration_minutes": 45,
                "location_or_link": "Campus office, Room 10",
            },
        )
        self.assertEqual(company_schedule.status_code, 201, company_schedule.text)
        self.assertEqual(
            len(self.client.get("/api/v1/student/interviews", headers=student_headers).json()),
            2,
        )
        forbidden_schedule = self.client.post(
            "/api/v1/company/interviews",
            headers=other_company_headers,
            json={
                "application_id": application_id,
                "round_name": "Unauthorized Round",
                "interview_mode": "ONLINE",
                "scheduled_at": (datetime.now(timezone.utc) + timedelta(days=3)).isoformat(),
                "duration_minutes": 30,
                "location_or_link": "https://meet.example.com/other",
            },
        )
        self.assertEqual(forbidden_schedule.status_code, 403)

        announcement = self.client.post(
            "/api/v1/officer/announcements",
            headers=officer_headers,
            json={
                "title": "Student-only test notice",
                "content": "This notice is visible to students only.",
                "target_role": "STUDENT",
            },
        )
        self.assertEqual(announcement.status_code, 201, announcement.text)
        self.assertEqual(
            len(self.client.get("/api/v1/common/announcements", headers=student_headers).json()),
            1,
        )
        self.assertEqual(
            len(self.client.get("/api/v1/common/announcements", headers=company_headers).json()),
            0,
        )

        selected = self.client.patch(
            f"/api/v1/company/applications/{application_id}/status",
            headers=company_headers,
            json={"status": "SELECTED", "remarks": "Demo offer"},
        )
        self.assertEqual(selected.status_code, 200, selected.text)
        analytics = self.client.get(
            "/api/v1/officer/analytics/summary", headers=officer_headers
        )
        self.assertEqual(analytics.status_code, 200, analytics.text)
        self.assertEqual(analytics.json()["total_offers"], 1)
        self.assertEqual(analytics.json()["placed_students"], 1)

        forbidden_analytics = self.client.get(
            "/api/v1/officer/analytics/summary", headers=student_headers
        )
        self.assertEqual(forbidden_analytics.status_code, 403)

    def test_online_assessment_mcq_scoring_and_ranking(self):
        officer_headers = self._login("officer@test-campusconnect.edu")
        student_headers = self._login("student@test-campusconnect.edu")

        assessment = self.client.post(
            "/api/v1/officer/assessments",
            headers=officer_headers,
            json={
                "title": "Aptitude Screening",
                "description": "MCQ scoring and manual programming review.",
                "category": "Aptitude",
                "duration_minutes": 30,
                "starts_at": (datetime.now(timezone.utc) - timedelta(minutes=5)).isoformat(),
                "ends_at": (datetime.now(timezone.utc) + timedelta(hours=2)).isoformat(),
                "questions": [
                    {
                        "question_type": "MCQ",
                        "prompt": "Which data structure uses FIFO?",
                        "options": ["Stack", "Queue", "Tree"],
                        "correct_option": 1,
                        "marks": 2,
                    },
                    {
                        "question_type": "PROGRAMMING",
                        "prompt": "Return 42.",
                        "marks": 1,
                        "test_cases": [
                            {"stdin": "", "expected_output": "42", "is_sample": True},
                            {"stdin": "1", "expected_output": "42", "is_sample": False},
                            {"stdin": "2", "expected_output": "42", "is_sample": False},
                            {"stdin": "3", "expected_output": "42", "is_sample": False},
                        ],
                    },
                ],
            },
        )
        self.assertEqual(assessment.status_code, 201, assessment.text)
        assessment_id = assessment.json()["id"]

        student_assessments = self.client.get(
            "/api/v1/student/assessments", headers=student_headers
        )
        self.assertEqual(student_assessments.status_code, 200, student_assessments.text)
        self.assertEqual(len(student_assessments.json()), 1)

        started = self.client.post(
            f"/api/v1/student/assessments/{assessment_id}/start",
            headers=student_headers,
        )
        self.assertEqual(started.status_code, 200, started.text)
        detail = self.client.get(
            f"/api/v1/student/assessments/{assessment_id}",
            headers=student_headers,
        )
        self.assertEqual(detail.status_code, 200, detail.text)
        question_ids = [question["id"] for question in detail.json()["questions"]]

        submitted = self.client.post(
            f"/api/v1/student/assessments/{assessment_id}/submit",
            headers=student_headers,
            json={
                "answers": [
                    {"question_id": question_ids[0], "selected_option": 1},
                    {
                        "question_id": question_ids[1],
                        "coding_answer": "print(42)",
                        "language": "python",
                    },
                ],
            },
        )
        self.assertEqual(submitted.status_code, 200, submitted.text)
        self.assertEqual(submitted.json()["score"], 2)
        self.assertTrue(submitted.json()["pending_review"])

        ranking = self.client.get(
            f"/api/v1/officer/assessments/{assessment_id}/ranking",
            headers=officer_headers,
        )
        self.assertEqual(ranking.status_code, 200, ranking.text)
        self.assertEqual(ranking.json(), [])

        review = self.client.get(
            f"/api/v1/officer/assessments/{assessment_id}/submissions",
            headers=officer_headers,
        )
        self.assertEqual(review.status_code, 200, review.text)
        self.assertEqual(review.json()[0]["answers"][0]["coding_answer"], "print(42)")
        self.assertEqual(len(review.json()[0]["answers"][0]["test_cases"]), 4)
        self.assertEqual(review.json()[0]["answers"][0]["test_cases"][1]["expected_output"], "42")

        over_limit_grade = self.client.patch(
            f"/api/v1/officer/assessments/{assessment_id}/attempts/{submitted.json()['id']}"
            f"/questions/{question_ids[1]}/grade",
            headers=officer_headers,
            json={"points": 1.01},
        )
        self.assertEqual(over_limit_grade.status_code, 400, over_limit_grade.text)

        grade = self.client.patch(
            f"/api/v1/officer/assessments/{assessment_id}/attempts/{submitted.json()['id']}"
            f"/questions/{question_ids[1]}/grade",
            headers=officer_headers,
            json={"points": 1},
        )
        self.assertEqual(grade.status_code, 200, grade.text)
        self.assertFalse(grade.json()["pending_review"])
        self.assertEqual(grade.json()["score"], 3)

        student_result = self.client.get(
            f"/api/v1/student/assessment-attempts/{submitted.json()['id']}",
            headers=student_headers,
        )
        self.assertEqual(student_result.status_code, 200, student_result.text)
        self.assertFalse(student_result.json()["pending_review"])
        self.assertEqual(student_result.json()["answers"][1]["points"], 1)

        ranking = self.client.get(
            f"/api/v1/officer/assessments/{assessment_id}/ranking",
            headers=officer_headers,
        )
        self.assertEqual(ranking.status_code, 200, ranking.text)
        self.assertEqual(ranking.json()[0]["roll_number"], "TEST-001")
        self.assertEqual(ranking.json()[0]["score"], 3)

    def test_programming_submission_waits_for_manual_review(self):
        officer_headers = self._login("officer@test-campusconnect.edu")
        student_headers = self._login("student@test-campusconnect.edu")
        assessment = self.client.post(
            "/api/v1/officer/assessments",
            headers=officer_headers,
            json={
                "title": "Python Sandbox",
                "description": "Submit code for officer review against four tests.",
                "duration_minutes": 30,
                "starts_at": (datetime.now(timezone.utc) - timedelta(minutes=5)).isoformat(),
                "ends_at": (datetime.now(timezone.utc) + timedelta(hours=2)).isoformat(),
                "questions": [
                    {
                        "question_type": "PROGRAMMING",
                        "prompt": "Print the uppercase input.",
                        "marks": 2,
                        "test_cases": [
                            {
                                "stdin": "sample",
                                "expected_output": "SAMPLE",
                                "is_sample": True,
                            },
                            {
                                "stdin": "sample two",
                                "expected_output": "SAMPLE TWO",
                                "is_sample": True,
                            },
                            {
                                "stdin": "hidden",
                                "expected_output": "HIDDEN",
                                "is_sample": False,
                            },
                            {
                                "stdin": "hidden two",
                                "expected_output": "HIDDEN TWO",
                                "is_sample": False,
                            },
                        ],
                    }
                ],
            },
        )
        self.assertEqual(assessment.status_code, 201, assessment.text)
        assessment_id = assessment.json()["id"]
        started = self.client.post(
            f"/api/v1/student/assessments/{assessment_id}/start",
            headers=student_headers,
        )
        self.assertEqual(started.status_code, 200, started.text)

        detail = self.client.get(
            f"/api/v1/student/assessments/{assessment_id}",
            headers=student_headers,
        )
        self.assertEqual(detail.status_code, 200, detail.text)
        question = detail.json()["questions"][0]
        self.assertEqual(len(question["sample_tests"]), 2)
        self.assertEqual(question["sample_tests"][0]["stdin"], "sample")
        self.assertNotIn("test_cases", question)

        submitted = self.client.post(
            f"/api/v1/student/assessments/{assessment_id}/submit",
            headers=student_headers,
            json={
                "answers": [
                    {
                        "question_id": question["id"],
                        "coding_answer": "class Main { public static void main(String[] args) {} }",
                        "language": "java",
                    }
                ]
            },
        )
        self.assertEqual(submitted.status_code, 200, submitted.text)
        self.assertEqual(submitted.json()["score"], 0)
        self.assertTrue(submitted.json()["pending_review"])
        self.assertIsNone(submitted.json()["answers"][0]["expected_answer"])
        self.assertEqual(submitted.json()["answers"][0]["language"], "java")
        review = self.client.get(
            f"/api/v1/officer/assessments/{assessment_id}/submissions",
            headers=student_headers,
        )
        self.assertEqual(review.status_code, 403)
        review = self.client.get(
            f"/api/v1/officer/assessments/{assessment_id}/submissions",
            headers=self._login("officer@test-campusconnect.edu"),
        )
        self.assertEqual(review.status_code, 200, review.text)
        self.assertEqual(review.json()[0]["answers"][0]["language"], "java")
        self.assertFalse(review.json()[0]["answers"][0]["is_graded"])

        grade = self.client.patch(
            f"/api/v1/officer/assessments/{assessment_id}/attempts/{submitted.json()['id']}"
            f"/questions/{question['id']}/grade",
            headers=self._login("officer@test-campusconnect.edu"),
            json={"points": 2},
        )
        self.assertEqual(grade.status_code, 200, grade.text)
        self.assertEqual(grade.json()["score"], 2)
        self.assertFalse(grade.json()["pending_review"])

    def test_programming_questions_require_exactly_four_test_cases(self):
        officer_headers = self._login("officer@test-campusconnect.edu")
        payload = {
            "title": "Invalid Test Count",
            "description": "A programming question with too few test cases.",
            "duration_minutes": 30,
            "starts_at": (datetime.now(timezone.utc) - timedelta(minutes=5)).isoformat(),
            "ends_at": (datetime.now(timezone.utc) + timedelta(hours=2)).isoformat(),
            "questions": [
                {
                    "question_type": "PROGRAMMING",
                    "prompt": "Print the input.",
                    "test_cases": [
                        {"stdin": "sample", "expected_output": "sample", "is_sample": True},
                        {"stdin": "hidden", "expected_output": "hidden", "is_sample": False},
                    ],
                }
            ],
        }
        response = self.client.post(
            "/api/v1/officer/assessments",
            headers=officer_headers,
            json=payload,
        )
        self.assertEqual(response.status_code, 422, response.text)


if __name__ == "__main__":
    unittest.main()
