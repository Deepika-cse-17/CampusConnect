from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.models.assessment import AssessmentStatus, AttemptStatus


class AssessmentTestCase(BaseModel):
    stdin: str = Field(default="", max_length=2000)
    expected_output: str = Field(max_length=2000)
    is_sample: bool = False


class AssessmentQuestionCreate(BaseModel):
    question_type: Literal["MCQ", "PROGRAMMING"]
    prompt: str = Field(min_length=2, max_length=5000)
    options: list[str] | None = None
    correct_option: int | None = None
    test_cases: list[AssessmentTestCase] | None = Field(default=None, min_length=4, max_length=4)
    marks: float = Field(default=1, ge=0.25, le=100)

    @model_validator(mode="after")
    def validate_programming_tests(self):
        if self.question_type == "PROGRAMMING":
            if not self.test_cases or len(self.test_cases) != 4:
                raise ValueError("Programming questions require exactly four test cases.")
            if not any(item.is_sample for item in self.test_cases):
                raise ValueError("Programming questions require at least one sample test case.")
            if all(item.is_sample for item in self.test_cases):
                raise ValueError("Programming questions require at least one hidden test case.")
        elif self.test_cases:
            raise ValueError("Test cases are only supported for programming questions.")
        return self


class AssessmentCreateRequest(BaseModel):
    title: str = Field(min_length=3, max_length=160)
    description: str = Field(min_length=2, max_length=5000)
    category: str = Field(default="Technical", min_length=2, max_length=80)
    duration_minutes: int = Field(ge=1, le=480)
    starts_at: datetime
    ends_at: datetime
    questions: list[AssessmentQuestionCreate] = Field(min_length=1)


class AssessmentQuestionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    question_type: Literal["MCQ", "PROGRAMMING"]
    prompt: str
    options: list[str] | None = None
    sample_tests: list[AssessmentTestCase] = Field(default_factory=list)
    marks: float
    sort_order: int


class AssessmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str
    category: str
    duration_minutes: int
    starts_at: datetime
    ends_at: datetime
    status: AssessmentStatus
    created_at: datetime
    total_marks: float
    question_count: int


class AssessmentDetailResponse(AssessmentResponse):
    questions: list[AssessmentQuestionResponse]


class AssessmentAnswerSubmit(BaseModel):
    question_id: int
    selected_option: int | None = None
    coding_answer: str | None = Field(default=None, max_length=5000)
    language: Literal["python", "cpp", "java", "javascript"] = "python"


class AssessmentSubmitRequest(BaseModel):
    answers: list[AssessmentAnswerSubmit]


class AssessmentAnswerResult(BaseModel):
    question_id: int
    prompt: str
    question_type: Literal["MCQ", "PROGRAMMING"]
    selected_option: int | None
    coding_answer: str | None
    language: Literal["python", "cpp", "java", "javascript"] | None = None
    is_graded: bool = True
    correct_option: int | None
    expected_answer: str | None
    marks: float
    points: float


class AssessmentAttemptResponse(BaseModel):
    id: int
    assessment_id: int
    assessment_title: str
    status: AttemptStatus
    score: float
    total_marks: float
    pending_review: bool = False
    started_at: datetime
    submitted_at: datetime | None
    answers: list[AssessmentAnswerResult] = Field(default_factory=list)


class AssessmentReviewAnswer(BaseModel):
    question_id: int
    prompt: str
    coding_answer: str | None
    language: Literal["python", "cpp", "java", "javascript"] | None
    marks: float
    points: float
    is_graded: bool
    test_cases: list[AssessmentTestCase]


class AssessmentReviewSubmission(BaseModel):
    attempt_id: int
    student_name: str
    roll_number: str
    department: str
    score: float
    total_marks: float
    pending_review: bool
    submitted_at: datetime | None
    answers: list[AssessmentReviewAnswer]


class AssessmentProgrammingGradeRequest(BaseModel):
    points: float = Field(ge=0)


class AssessmentRankingEntry(BaseModel):
    rank: int
    student_name: str
    roll_number: str
    department: str
    score: float
    total_marks: float
    status: AttemptStatus
    submitted_at: datetime | None
