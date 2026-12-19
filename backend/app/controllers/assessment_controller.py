from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.core.exceptions import AppException
from app.models.assessment import (
    Assessment,
    AssessmentAnswer,
    AssessmentAttempt,
    AssessmentQuestion,
    AssessmentStatus,
    AttemptStatus,
    QuestionType,
)
from app.models.student_profile import StudentProfile
from app.models.user import User
from app.views.assessment_schema import (
    AssessmentAnswerResult,
    AssessmentAttemptResponse,
    AssessmentCreateRequest,
    AssessmentDetailResponse,
    AssessmentProgrammingGradeRequest,
    AssessmentQuestionResponse,
    AssessmentRankingEntry,
    AssessmentResponse,
    AssessmentReviewAnswer,
    AssessmentReviewSubmission,
    AssessmentSubmitRequest,
)


def _utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        # SQLAlchemy's timezone-naive MySQL/SQLite columns return wall-clock UTC
        # after aware ISO values are normalized in create_assessment().
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def _total_marks(assessment: Assessment) -> float:
    return float(sum(float(question.marks) for question in assessment.questions))


def _pending_review(attempt: AssessmentAttempt) -> bool:
    return any(answer.coding_answer and not answer.is_graded for answer in attempt.answers)


def _serialize_review_submission(attempt: AssessmentAttempt) -> AssessmentReviewSubmission:
    assessment = attempt.assessment
    answer_map = {answer.question_id: answer for answer in attempt.answers}
    programming_answers = []
    for question in sorted(assessment.questions, key=lambda item: item.sort_order):
        if question.question_type != QuestionType.PROGRAMMING:
            continue
        answer = answer_map.get(question.id)
        programming_answers.append(
            AssessmentReviewAnswer(
                question_id=question.id,
                prompt=question.prompt,
                coding_answer=answer.coding_answer if answer else None,
                language=answer.programming_language if answer else None,
                marks=float(question.marks),
                points=float(answer.points) if answer else 0,
                is_graded=answer.is_graded if answer else True,
                test_cases=question.test_cases or [],
            )
        )
    profile = attempt.student_profile
    return AssessmentReviewSubmission(
        attempt_id=attempt.id,
        student_name=profile.user.full_name,
        roll_number=profile.roll_number,
        department=profile.department,
        score=float(attempt.score),
        total_marks=_total_marks(assessment),
        pending_review=_pending_review(attempt),
        submitted_at=_utc(attempt.submitted_at) if attempt.submitted_at else None,
        answers=programming_answers,
    )


def _serialize_assessment(assessment: Assessment, include_questions: bool = False):
    base = AssessmentResponse(
        id=assessment.id,
        title=assessment.title,
        description=assessment.description,
        category=assessment.category,
        duration_minutes=assessment.duration_minutes,
        starts_at=_utc(assessment.starts_at),
        ends_at=_utc(assessment.ends_at),
        status=assessment.status,
        created_at=_utc(assessment.created_at),
        total_marks=_total_marks(assessment),
        question_count=len(assessment.questions),
    )
    if not include_questions:
        return base
    return AssessmentDetailResponse(
        **base.model_dump(),
        questions=[
            AssessmentQuestionResponse(
                id=question.id,
                question_type=question.question_type.value,
                prompt=question.prompt,
                options=question.options,
                sample_tests=[
                    test_case
                    for test_case in (question.test_cases or [])
                    if test_case.get("is_sample", False)
                ],
                marks=float(question.marks),
                sort_order=question.sort_order,
            )
            for question in sorted(assessment.questions, key=lambda item: item.sort_order)
        ],
    )


def list_assessments_for_officer(db: Session) -> list[AssessmentResponse]:
    assessments = db.query(Assessment).order_by(Assessment.starts_at.desc()).all()
    return [_serialize_assessment(item) for item in assessments]


def create_assessment(user: User, payload: AssessmentCreateRequest, db: Session) -> AssessmentResponse:
    starts_at = _utc(payload.starts_at)
    ends_at = _utc(payload.ends_at)
    if ends_at <= starts_at:
        raise AppException("Assessment end time must be after the start time.")

    assessment = Assessment(
        title=payload.title,
        description=payload.description,
        category=payload.category,
        duration_minutes=payload.duration_minutes,
        starts_at=starts_at,
        ends_at=ends_at,
        status=AssessmentStatus.PUBLISHED,
        created_by=user.id,
        created_at=datetime.now(timezone.utc),
    )
    db.add(assessment)
    db.flush()

    for index, question_payload in enumerate(payload.questions):
        if question_payload.question_type == "MCQ":
            if not question_payload.options or len(question_payload.options) < 2:
                raise AppException("MCQ questions require at least two options.")
            if question_payload.correct_option is None:
                raise AppException("MCQ questions require a correct option.")
            if question_payload.correct_option < 0 or question_payload.correct_option >= len(question_payload.options):
                raise AppException("The MCQ correct option index is invalid.")

        db.add(
            AssessmentQuestion(
                assessment_id=assessment.id,
                question_type=QuestionType(question_payload.question_type),
                prompt=question_payload.prompt,
                options=question_payload.options,
                correct_option=question_payload.correct_option,
                test_cases=(
                    [test_case.model_dump() for test_case in question_payload.test_cases]
                    if question_payload.test_cases
                    else None
                ),
                marks=question_payload.marks,
                sort_order=index,
            )
        )
    db.commit()
    db.refresh(assessment)
    return _serialize_assessment(assessment)


def get_assessment_detail(assessment_id: int, db: Session) -> AssessmentDetailResponse:
    assessment = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if assessment is None:
        raise AppException("Assessment not found.", 404)
    return _serialize_assessment(assessment, include_questions=True)


def list_assessments_for_student(user: User, db: Session) -> list[AssessmentResponse]:
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    if profile is None:
        raise AppException("Complete your student profile first.")
    now = datetime.now(timezone.utc)
    assessments = (
        db.query(Assessment)
        .filter(Assessment.status == AssessmentStatus.PUBLISHED)
        .order_by(Assessment.starts_at.desc())
        .all()
    )
    return [
        _serialize_assessment(item)
        for item in assessments
        if _utc(item.ends_at) >= now
    ]


def start_assessment(user: User, assessment_id: int, db: Session) -> AssessmentAttemptResponse:
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    if profile is None:
        raise AppException("Complete your student profile first.")
    assessment = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if assessment is None:
        raise AppException("Assessment not found.", 404)
    now = datetime.now(timezone.utc)
    if assessment.status != AssessmentStatus.PUBLISHED:
        raise AppException("This assessment is not available.")
    if now > _utc(assessment.ends_at):
        raise AppException("This assessment has ended.")

    attempt = (
        db.query(AssessmentAttempt)
        .filter(
            AssessmentAttempt.assessment_id == assessment_id,
            AssessmentAttempt.student_profile_id == profile.id,
        )
        .first()
    )
    if attempt is None:
        attempt = AssessmentAttempt(
            assessment_id=assessment.id,
            student_profile_id=profile.id,
            status=AttemptStatus.IN_PROGRESS,
            score=0,
            started_at=now,
        )
        db.add(attempt)
        db.commit()
        db.refresh(attempt)
    elif attempt.status != AttemptStatus.IN_PROGRESS:
        raise AppException("You have already submitted this assessment.")

    return AssessmentAttemptResponse(
        id=attempt.id,
        assessment_id=assessment.id,
        assessment_title=assessment.title,
        status=attempt.status,
        score=float(attempt.score),
        total_marks=_total_marks(assessment),
        started_at=_utc(attempt.started_at),
        submitted_at=None,
        answers=[],
    )


def submit_assessment(
    user: User,
    assessment_id: int,
    payload: AssessmentSubmitRequest,
    db: Session,
) -> AssessmentAttemptResponse:
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    if profile is None:
        raise AppException("Complete your student profile first.")
    attempt = (
        db.query(AssessmentAttempt)
        .filter(
            AssessmentAttempt.assessment_id == assessment_id,
            AssessmentAttempt.student_profile_id == profile.id,
        )
        .first()
    )
    if attempt is None:
        raise AppException("Start the assessment before submitting.")
    if attempt.status != AttemptStatus.IN_PROGRESS:
        raise AppException("This assessment attempt has already been submitted.")

    assessment = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if assessment is None:
        raise AppException("Assessment not found.", 404)
    now = datetime.now(timezone.utc)
    deadline = min(
        _utc(assessment.ends_at),
        _utc(attempt.started_at).replace(microsecond=0)
        + timedelta(minutes=assessment.duration_minutes),
    )
    status = AttemptStatus.AUTO_SUBMITTED if now > deadline else AttemptStatus.SUBMITTED

    answer_map = {answer.question_id: answer for answer in payload.answers}
    total_score = 0.0
    results: list[AssessmentAnswerResult] = []
    existing_answers = {answer.question_id: answer for answer in attempt.answers}

    for question in sorted(assessment.questions, key=lambda item: item.sort_order):
        submitted = answer_map.get(question.id)
        selected_option = submitted.selected_option if submitted else None
        coding_answer = submitted.coding_answer if submitted else None
        language = submitted.language if submitted else "python"
        points = 0.0

        if question.question_type == QuestionType.MCQ:
            if selected_option is not None and selected_option == question.correct_option:
                points = float(question.marks)

        total_score += points
        answer_record = existing_answers.get(question.id)
        if answer_record is None:
            answer_record = AssessmentAnswer(
                attempt_id=attempt.id,
                question_id=question.id,
            )
            db.add(answer_record)
        answer_record.selected_option = selected_option
        answer_record.coding_answer = coding_answer
        answer_record.programming_language = language if coding_answer else None
        answer_record.is_graded = (
            question.question_type != QuestionType.PROGRAMMING or not coding_answer
        )
        answer_record.points = points
        results.append(
            AssessmentAnswerResult(
                question_id=question.id,
                prompt=question.prompt,
                question_type=question.question_type.value,
                selected_option=selected_option,
                coding_answer=coding_answer,
                language=language if coding_answer else None,
                is_graded=answer_record.is_graded,
                correct_option=question.correct_option,
                expected_answer=None,
                marks=float(question.marks),
                points=points,
            )
        )

    attempt.status = status
    attempt.score = total_score
    attempt.submitted_at = now
    db.commit()
    db.refresh(attempt)

    return AssessmentAttemptResponse(
        id=attempt.id,
        assessment_id=assessment.id,
        assessment_title=assessment.title,
        status=attempt.status,
        score=total_score,
        total_marks=_total_marks(assessment),
        pending_review=any(
            answer.coding_answer and not answer.is_graded for answer in results
        ),
        started_at=_utc(attempt.started_at),
        submitted_at=_utc(attempt.submitted_at),
        answers=results,
    )


def list_attempts_for_student(user: User, db: Session) -> list[AssessmentAttemptResponse]:
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    if profile is None:
        return []
    attempts = (
        db.query(AssessmentAttempt)
        .filter(AssessmentAttempt.student_profile_id == profile.id)
        .order_by(AssessmentAttempt.started_at.desc())
        .all()
    )
    output = []
    for attempt in attempts:
        assessment = attempt.assessment
        output.append(
            AssessmentAttemptResponse(
                id=attempt.id,
                assessment_id=assessment.id,
                assessment_title=assessment.title,
                status=attempt.status,
                score=float(attempt.score),
                total_marks=_total_marks(assessment),
                pending_review=_pending_review(attempt),
                started_at=_utc(attempt.started_at),
                submitted_at=_utc(attempt.submitted_at) if attempt.submitted_at else None,
                answers=[],
            )
        )
    return output


def get_attempt_result(user: User, attempt_id: int, db: Session) -> AssessmentAttemptResponse:
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    attempt = db.query(AssessmentAttempt).filter(AssessmentAttempt.id == attempt_id).first()
    if attempt is None or profile is None or attempt.student_profile_id != profile.id:
        raise AppException("Attempt not found.", 404)
    if attempt.status == AttemptStatus.IN_PROGRESS:
        raise AppException("This assessment attempt is still in progress.")

    assessment = attempt.assessment
    results = []
    answer_map = {answer.question_id: answer for answer in attempt.answers}
    for question in sorted(assessment.questions, key=lambda item: item.sort_order):
        answer = answer_map.get(question.id)
        results.append(
            AssessmentAnswerResult(
                question_id=question.id,
                prompt=question.prompt,
                question_type=question.question_type.value,
                selected_option=answer.selected_option if answer else None,
                coding_answer=answer.coding_answer if answer else None,
                language=answer.programming_language if answer else None,
                is_graded=answer.is_graded if answer else True,
                correct_option=question.correct_option,
                expected_answer=None,
                marks=float(question.marks),
                points=float(answer.points) if answer else 0,
            )
        )
    return AssessmentAttemptResponse(
        id=attempt.id,
        assessment_id=assessment.id,
        assessment_title=assessment.title,
        status=attempt.status,
        score=float(attempt.score),
        total_marks=_total_marks(assessment),
        pending_review=_pending_review(attempt),
        started_at=_utc(attempt.started_at),
        submitted_at=_utc(attempt.submitted_at),
        answers=results,
    )


def list_submissions_for_review(
    assessment_id: int, db: Session
) -> list[AssessmentReviewSubmission]:
    assessment = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if assessment is None:
        raise AppException("Assessment not found.", 404)
    attempts = (
        db.query(AssessmentAttempt)
        .filter(
            AssessmentAttempt.assessment_id == assessment_id,
            AssessmentAttempt.status != AttemptStatus.IN_PROGRESS,
        )
        .order_by(AssessmentAttempt.submitted_at.asc())
        .all()
    )
    return [_serialize_review_submission(attempt) for attempt in attempts]


def grade_programming_answer(
    assessment_id: int,
    attempt_id: int,
    question_id: int,
    payload: AssessmentProgrammingGradeRequest,
    db: Session,
) -> AssessmentReviewSubmission:
    attempt = (
        db.query(AssessmentAttempt)
        .filter(
            AssessmentAttempt.id == attempt_id,
            AssessmentAttempt.assessment_id == assessment_id,
            AssessmentAttempt.status != AttemptStatus.IN_PROGRESS,
        )
        .first()
    )
    if attempt is None:
        raise AppException("Submitted assessment attempt not found.", 404)
    question = next(
        (
            item
            for item in attempt.assessment.questions
            if item.id == question_id and item.question_type == QuestionType.PROGRAMMING
        ),
        None,
    )
    if question is None:
        raise AppException("Programming question not found.", 404)
    if payload.points > float(question.marks):
        raise AppException("Awarded points cannot exceed the question's marks.")

    answer = next(
        (item for item in attempt.answers if item.question_id == question_id),
        None,
    )
    if answer is None:
        raise AppException("Student answer not found.", 404)
    answer.points = payload.points
    answer.is_graded = True
    attempt.score = sum(float(item.points) for item in attempt.answers)
    db.commit()
    db.refresh(attempt)
    return _serialize_review_submission(attempt)


def ranking(assessment_id: int, db: Session) -> list[AssessmentRankingEntry]:
    assessment = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if assessment is None:
        raise AppException("Assessment not found.", 404)
    attempts = (
        db.query(AssessmentAttempt)
        .filter(
            AssessmentAttempt.assessment_id == assessment_id,
            AssessmentAttempt.status != AttemptStatus.IN_PROGRESS,
        )
        .all()
    )
    attempts = [attempt for attempt in attempts if not _pending_review(attempt)]
    attempts.sort(
        key=lambda item: (
            -float(item.score),
            item.submitted_at or datetime.max.replace(tzinfo=timezone.utc),
        )
    )
    output = []
    for index, attempt in enumerate(attempts, start=1):
        profile = attempt.student_profile
        output.append(
            AssessmentRankingEntry(
                rank=index,
                student_name=profile.user.full_name,
                roll_number=profile.roll_number,
                department=profile.department,
                score=float(attempt.score),
                total_marks=_total_marks(assessment),
                status=attempt.status,
                submitted_at=_utc(attempt.submitted_at) if attempt.submitted_at else None,
            )
        )
    return output
