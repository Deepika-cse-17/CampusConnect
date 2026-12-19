from pydantic import BaseModel


class DepartmentPlacementMetric(BaseModel):
    department: str
    total_students: int
    placed_students: int
    placement_rate: float


class CompanyPlacementMetric(BaseModel):
    company_id: int
    company_name: str
    applications: int
    offers: int
    average_ctc_lpa: float | None


class PlacementAnalyticsResponse(BaseModel):
    total_students: int
    verified_students: int
    placed_students: int
    placement_rate: float
    total_applications: int
    total_offers: int
    average_offer_ctc_lpa: float | None
    department_breakdown: list[DepartmentPlacementMetric]
    company_breakdown: list[CompanyPlacementMetric]
