from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import Category, Palette, PaletteColor, PaletteLike, PasswordResetToken, SavedTheme, ThemeRule, User, utcnow
from schemas import CategoryIn, RoleIn, RuleIn
from security import admin_user, user_out

router = APIRouter(prefix="/api/admin", tags=["admin"], dependencies=[Depends(admin_user)])


@router.get("/stats")
def stats(db: Session = Depends(get_db)):
    today = utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    week = []
    for i in range(6, -1, -1):
        d = today - timedelta(days=i)
        week.append({"label": d.strftime("%a"), "n": db.query(User).filter(User.created_at >= d, User.created_at < d + timedelta(days=1)).count()})
    by_style = {}
    for (cfg,) in db.query(Palette.generation_config).join(SavedTheme, SavedTheme.palette_id == Palette.palette_id):
        s = (cfg or {}).get("style") or "Other"
        by_style[s] = by_style.get(s, 0) + 1
    return {"users": db.query(User).count(), "admins": db.query(User).filter(User.role == "ADMIN").count(), "themes": db.query(SavedTheme).count(),
            "likes": db.query(PaletteLike).count(), "categories": db.query(Category).count(), "rules": db.query(ThemeRule).count(),
            "signups": week, "by_style": sorted(by_style.items(), key=lambda x: -x[1])}


@router.get("/users")
def users(db: Session = Depends(get_db)):
    return [user_out(u) for u in db.query(User).order_by(User.created_at.desc())]


@router.patch("/users/{user_id}")
def set_role(user_id: int, data: RoleIn, db: Session = Depends(get_db)):
    u = db.get(User, user_id)
    if not u:
        raise HTTPException(404, "User not found.")
    if u.role == "ADMIN" and data.role == "USER" and db.query(User).filter(User.role == "ADMIN").count() == 1:
        raise HTTPException(400, "You cannot remove the last admin.")
    u.role = data.role
    db.commit()
    return user_out(u)


@router.delete("/users/{user_id}")
def delete_user(user_id: int, admin=Depends(admin_user), db: Session = Depends(get_db)):
    u = db.get(User, user_id)
    if not u:
        raise HTTPException(404, "User not found.")
    if u.user_id == admin.user_id:
        raise HTTPException(400, "You cannot delete your own account.")
    if u.role == "ADMIN" and db.query(User).filter(User.role == "ADMIN").count() == 1:
        raise HTTPException(400, "You cannot delete the last admin.")
    ids = [p.palette_id for p in db.query(Palette).filter(Palette.user_id == u.user_id)]
    db.query(SavedTheme).filter(SavedTheme.user_id == u.user_id).delete()
    if ids:
        db.query(PaletteColor).filter(PaletteColor.palette_id.in_(ids)).delete(synchronize_session=False)
        db.query(Palette).filter(Palette.palette_id.in_(ids)).delete(synchronize_session=False)
    db.query(PaletteLike).filter(PaletteLike.user_id == u.user_id).delete()
    db.query(PasswordResetToken).filter(PasswordResetToken.user_id == u.user_id).delete()
    db.delete(u)
    db.commit()
    return {"ok": True}


@router.post("/categories")
def add_category(data: CategoryIn, db: Session = Depends(get_db)):
    if db.query(Category).filter(Category.category_name == data.category_name.strip()).first():
        raise HTTPException(409, "That category already exists.")
    c = Category(category_name=data.category_name.strip(), description=data.description)
    db.add(c)
    db.commit()
    return {"id": c.category_id, "name": c.category_name, "description": c.description}


@router.delete("/categories/{category_id}")
def delete_category(category_id: int, db: Session = Depends(get_db)):
    db.query(Palette).filter(Palette.category_id == category_id).update({"category_id": None, "rule_id": None})
    rule_ids = [r.rule_id for r in db.query(ThemeRule).filter(ThemeRule.category_id == category_id)]
    if rule_ids:
        db.query(Palette).filter(Palette.rule_id.in_(rule_ids)).update({"rule_id": None}, synchronize_session=False)
    db.query(ThemeRule).filter(ThemeRule.category_id == category_id).delete()
    db.query(Category).filter(Category.category_id == category_id).delete()
    db.commit()
    return {"ok": True}


@router.post("/rules")
def add_rule(data: RuleIn, db: Session = Depends(get_db)):
    if not db.get(Category, data.category_id):
        raise HTTPException(400, "Choose a category first.")
    if db.query(ThemeRule).filter(ThemeRule.category_id == data.category_id, ThemeRule.rule_name == data.rule_name.strip()).first():
        raise HTTPException(409, "This category already has a rule with that name.")
    r = ThemeRule(category_id=data.category_id, rule_name=data.rule_name.strip(), harmony_type=data.harmony_type, rule_description=data.rule_description)
    db.add(r)
    db.commit()
    return {"id": r.rule_id, "category_id": r.category_id, "name": r.rule_name, "harmony": r.harmony_type, "description": r.rule_description}


@router.delete("/rules/{rule_id}")
def delete_rule(rule_id: int, db: Session = Depends(get_db)):
    db.query(Palette).filter(Palette.rule_id == rule_id).update({"rule_id": None})
    db.query(ThemeRule).filter(ThemeRule.rule_id == rule_id).delete()
    db.commit()
    return {"ok": True}
