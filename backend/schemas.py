import re
from typing import Any, Optional

from pydantic import BaseModel, Field, field_validator

HEX = re.compile(r"^#[0-9a-fA-F]{6}$")


def _email(v: str) -> str:
    v = v.strip().lower()
    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", v) or len(v) > 150:
        raise ValueError("Enter a valid email address.")
    return v


class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str
    password: str = Field(min_length=8, max_length=72)
    _e = field_validator("email")(_email)


class LoginIn(BaseModel):
    email: str
    password: str = Field(max_length=72)
    _e = field_validator("email")(_email)


class ForgotIn(BaseModel):
    email: str
    _e = field_validator("email")(_email)


class ResetIn(BaseModel):
    token: str
    password: str = Field(min_length=8, max_length=72)


class ColorIn(BaseModel):
    hex: str
    name: Optional[str] = Field(default=None, max_length=100)
    usage: Optional[str] = Field(default=None, max_length=100)

    @field_validator("hex")
    @classmethod
    def _hex(cls, v):
        if not HEX.match(v):
            raise ValueError("Colours must look like #7357E8.")
        return v.upper()


class ThemeIn(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    colors: list[ColorIn] = Field(min_length=2, max_length=10)
    style: Optional[str] = Field(default=None, max_length=30)
    harmony: Optional[str] = Field(default=None, max_length=50)
    generation_type: str = Field(default="generator", max_length=30)
    category_id: Optional[int] = None
    rule_id: Optional[int] = None
    suitability_score: Optional[float] = None
    preview_layout: Optional[str] = Field(default=None, max_length=100)
    design_config: Optional[dict[str, Any]] = None


class RenameIn(BaseModel):
    name: str = Field(min_length=1, max_length=100)


class LikeIn(BaseModel):
    palette_key: str = Field(min_length=3, max_length=80)
    name: Optional[str] = Field(default=None, max_length=100)
    colors: list[str] = Field(default=[], max_length=10)
    style: Optional[str] = Field(default=None, max_length=30)
    harmony: Optional[str] = Field(default=None, max_length=50)


class CategoryIn(BaseModel):
    category_name: str = Field(min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=255)


class RuleIn(BaseModel):
    category_id: int
    rule_name: str = Field(min_length=1, max_length=100)
    harmony_type: str = Field(min_length=1, max_length=50)
    rule_description: Optional[str] = None


class RoleIn(BaseModel):
    role: str

    @field_validator("role")
    @classmethod
    def _role(cls, v):
        v = v.upper()
        if v not in ("USER", "ADMIN"):
            raise ValueError("Role must be USER or ADMIN.")
        return v
