from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.controllers import phase4_controller
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.views.announcement_schema import AnnouncementResponse

router = APIRouter(prefix="/common", tags=["Announcements"])


@router.get("/announcements", response_model=list[AnnouncementResponse])
def announcements(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AnnouncementResponse]:
    return phase4_controller.list_announcements(current_user, db)
