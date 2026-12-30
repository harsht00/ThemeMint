from datetime import datetime, timezone

from sqlalchemy import JSON, BigInteger, CheckConstraint, Column, DateTime, ForeignKey, Integer, Numeric, String, Text, UniqueConstraint
from sqlalchemy.dialects import mysql

from database import Base

ID = BigInteger().with_variant(mysql.BIGINT(unsigned=True), "mysql").with_variant(Integer, "sqlite")


def utcnow():
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(Base):
    __tablename__ = "users"
    user_id = Column(ID, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False, default="USER", server_default="USER")
    created_at = Column(DateTime, nullable=False, default=utcnow)
    updated_at = Column(DateTime, nullable=True, onupdate=utcnow)
    __table_args__ = (CheckConstraint("role IN ('USER','ADMIN')", name="ck_users_role"),)


class Category(Base):
    __tablename__ = "categories"
    category_id = Column(ID, primary_key=True, autoincrement=True)
    category_name = Column(String(100), unique=True, nullable=False)
    description = Column(String(255), nullable=True)


class ThemeRule(Base):
    __tablename__ = "theme_rules"
    rule_id = Column(ID, primary_key=True, autoincrement=True)
    category_id = Column(ID, ForeignKey("categories.category_id"), nullable=False)
    rule_name = Column(String(100), nullable=False)
    harmony_type = Column(String(50), nullable=False)
    rule_description = Column(Text, nullable=True)
    __table_args__ = (UniqueConstraint("category_id", "rule_name", name="uq_rule_category_name"),)


class Palette(Base):
    __tablename__ = "palettes"
    palette_id = Column(ID, primary_key=True, autoincrement=True)
    user_id = Column(ID, ForeignKey("users.user_id"), nullable=True)
    category_id = Column(ID, ForeignKey("categories.category_id"), nullable=True)
    rule_id = Column(ID, ForeignKey("theme_rules.rule_id"), nullable=True)
    palette_name = Column(String(100), nullable=True)
    generation_type = Column(String(30), nullable=False)
    suitability_score = Column(Numeric(5, 2), nullable=True)
    source_image_path = Column(String(500), nullable=True)
    generation_config = Column(JSON, nullable=True)
    created_at = Column(DateTime, nullable=False, default=utcnow)


class PaletteColor(Base):
    __tablename__ = "palette_colors"
    color_id = Column(ID, primary_key=True, autoincrement=True)
    palette_id = Column(ID, ForeignKey("palettes.palette_id"), nullable=False)
    hex_code = Column(String(7), nullable=False)
    rgb_value = Column(String(20), nullable=True)
    hsl_value = Column(String(30), nullable=True)
    color_name = Column(String(100), nullable=True)
    suggested_usage = Column(String(100), nullable=True)
    color_position = Column(Integer, nullable=False)
    __table_args__ = (UniqueConstraint("palette_id", "color_position", name="uq_palette_position"),)


class SavedTheme(Base):
    __tablename__ = "saved_themes"
    saved_theme_id = Column(ID, primary_key=True, autoincrement=True)
    user_id = Column(ID, ForeignKey("users.user_id"), nullable=False)
    palette_id = Column(ID, ForeignKey("palettes.palette_id"), nullable=False)
    custom_name = Column(String(100), nullable=True)
    preview_layout = Column(String(100), nullable=True)
    design_config = Column(JSON, nullable=True)
    saved_at = Column(DateTime, nullable=False, default=utcnow)


class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"
    token_id = Column(ID, primary_key=True, autoincrement=True)
    user_id = Column(ID, ForeignKey("users.user_id"), nullable=False)
    token_hash = Column(String(255), unique=True, nullable=False)
    expires_at = Column(DateTime, nullable=False)
    used_at = Column(DateTime, nullable=True)


# extra table (not in the design document): likes on Explore palettes
class PaletteLike(Base):
    __tablename__ = "palette_likes"
    like_id = Column(ID, primary_key=True, autoincrement=True)
    user_id = Column(ID, ForeignKey("users.user_id"), nullable=False)
    palette_key = Column(String(80), nullable=False)
    palette_name = Column(String(100), nullable=True)
    colors = Column(JSON, nullable=True)
    style = Column(String(30), nullable=True)
    harmony = Column(String(50), nullable=True)
    created_at = Column(DateTime, nullable=False, default=utcnow)
    __table_args__ = (UniqueConstraint("user_id", "palette_key", name="uq_like_user_palette"),)
