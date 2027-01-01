import colorsys

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import Category, Palette, PaletteColor, SavedTheme, ThemeRule
from schemas import RenameIn, ThemeIn
from security import current_user

router = APIRouter(prefix="/api/themes", tags=["themes"])


def rgb_hsl(hex_code: str):
    r, g, b = (int(hex_code[i:i + 2], 16) for i in (1, 3, 5))
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    return f"{r}, {g}, {b}", f"{round(h * 360)}, {round(s * 100)}%, {round(l * 100)}%"


def theme_out(st: SavedTheme, p: Palette, colors):
    cfg = p.generation_config or {}
    return {"id": st.saved_theme_id, "palette_id": p.palette_id, "name": st.custom_name or p.palette_name, "colors": [c.hex_code for c in colors],
            "style": cfg.get("style"), "harmony": cfg.get("harmony"), "category_id": p.category_id, "rule_id": p.rule_id,
            "score": float(p.suitability_score) if p.suitability_score is not None else None, "generation_type": p.generation_type,
            "preview_layout": st.preview_layout, "design_config": st.design_config, "saved_at": st.saved_at.isoformat()}


def load(db, st):
    p = db.get(Palette, st.palette_id)
    colors = db.query(PaletteColor).filter(PaletteColor.palette_id == p.palette_id).order_by(PaletteColor.color_position).all()
    return theme_out(st, p, colors)


@router.get("")
def list_themes(user=Depends(current_user), db: Session = Depends(get_db)):
    rows = db.query(SavedTheme).filter(SavedTheme.user_id == user.user_id).order_by(SavedTheme.saved_at.desc()).all()
    return [load(db, st) for st in rows]


# one saved theme = a row in palettes + its rows in palette_colors + a row in saved_themes
@router.post("")
def save_theme(data: ThemeIn, user=Depends(current_user), db: Session = Depends(get_db)):
    category_id = data.category_id if data.category_id and db.get(Category, data.category_id) else None
    rule_id = data.rule_id if data.rule_id and db.get(ThemeRule, data.rule_id) else None
    p = Palette(user_id=user.user_id, category_id=category_id, rule_id=rule_id, palette_name=data.name, generation_type=data.generation_type,
                suitability_score=data.suitability_score, generation_config={"style": data.style, "harmony": data.harmony})
    db.add(p)
    db.flush()
    for i, c in enumerate(data.colors, start=1):
        rgb, hsl = rgb_hsl(c.hex)
        db.add(PaletteColor(palette_id=p.palette_id, hex_code=c.hex, rgb_value=rgb, hsl_value=hsl, color_name=c.name, suggested_usage=c.usage, color_position=i))
    st = SavedTheme(user_id=user.user_id, palette_id=p.palette_id, custom_name=data.name, preview_layout=data.preview_layout, design_config=data.design_config)
    db.add(st)
    db.commit()
    return load(db, st)


def mine(db, user, theme_id) -> SavedTheme:
    st = db.get(SavedTheme, theme_id)
    if not st or st.user_id != user.user_id:
        raise HTTPException(404, "Theme not found.")
    return st


@router.patch("/{theme_id}")
def rename(theme_id: int, data: RenameIn, user=Depends(current_user), db: Session = Depends(get_db)):
    st = mine(db, user, theme_id)
    st.custom_name = data.name.strip()
    db.commit()
    return load(db, st)


@router.delete("/{theme_id}")
def delete(theme_id: int, user=Depends(current_user), db: Session = Depends(get_db)):
    st = mine(db, user, theme_id)
    pid = st.palette_id
    db.delete(st)
    db.flush()
    if not db.query(SavedTheme).filter(SavedTheme.palette_id == pid).count():
        db.query(PaletteColor).filter(PaletteColor.palette_id == pid).delete()
        db.query(Palette).filter(Palette.palette_id == pid).delete()
    db.commit()
    return {"ok": True}
