from datetime import timedelta

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from database import get_db
from models import Category, PaletteLike, ThemeRule, utcnow
from schemas import LikeIn
from security import current_user, optional_user

router = APIRouter(prefix="/api", tags=["public"])


@router.get("/categories")
def categories(db: Session = Depends(get_db)):
    return [{"id": c.category_id, "name": c.category_name, "description": c.description} for c in db.query(Category).order_by(Category.category_name)]


@router.get("/rules")
def rules(category_id: int | None = None, db: Session = Depends(get_db)):
    q = db.query(ThemeRule)
    if category_id:
        q = q.filter(ThemeRule.category_id == category_id)
    return [{"id": r.rule_id, "category_id": r.category_id, "name": r.rule_name, "harmony": r.harmony_type, "description": r.rule_description} for r in q.order_by(ThemeRule.rule_name)]


@router.get("/likes/summary")
def likes_summary(user=Depends(optional_user), db: Session = Depends(get_db)):
    counts = dict(db.query(PaletteLike.palette_key, func.count(PaletteLike.like_id)).group_by(PaletteLike.palette_key).all())
    since = utcnow() - timedelta(days=7)
    recent = dict(db.query(PaletteLike.palette_key, func.count(PaletteLike.like_id)).filter(PaletteLike.created_at >= since).group_by(PaletteLike.palette_key).all())
    mine = [k for (k,) in db.query(PaletteLike.palette_key).filter(PaletteLike.user_id == user.user_id)] if user else []
    return {"counts": counts, "recent": recent, "mine": mine}


@router.get("/likes/mine")
def my_likes(user=Depends(current_user), db: Session = Depends(get_db)):
    rows = db.query(PaletteLike).filter(PaletteLike.user_id == user.user_id).order_by(PaletteLike.created_at.desc())
    return [{"id": r.palette_key, "name": r.palette_name, "colors": r.colors, "style": r.style, "harmony": r.harmony} for r in rows]


@router.post("/likes")
def like(data: LikeIn, user=Depends(current_user), db: Session = Depends(get_db)):
    q = db.query(PaletteLike).filter(PaletteLike.user_id == user.user_id, PaletteLike.palette_key == data.palette_key)
    if not q.first():
        db.add(PaletteLike(user_id=user.user_id, palette_key=data.palette_key, palette_name=data.name, colors=data.colors, style=data.style, harmony=data.harmony))
        db.commit()
    return {"liked": True, "count": db.query(PaletteLike).filter(PaletteLike.palette_key == data.palette_key).count()}


@router.delete("/likes/{palette_key}")
def unlike(palette_key: str, user=Depends(current_user), db: Session = Depends(get_db)):
    db.query(PaletteLike).filter(PaletteLike.user_id == user.user_id, PaletteLike.palette_key == palette_key).delete()
    db.commit()
    return {"liked": False, "count": db.query(PaletteLike).filter(PaletteLike.palette_key == palette_key).count()}
