import os

from database import SessionLocal
from models import Category, ThemeRule, User
from security import hash_password

CATEGORIES = {
    "Portfolio": ("Personal and creative showcase sites", [("Creative Contrast", "Complementary", "Two opposite colours make the work stand out."), ("Calm Showcase", "Analogous", "Neighbouring colours keep the focus on the work.")]),
    "E-commerce": ("Online shops and stores", [("Trust & Action", "Split Complementary", "A trusted base with a clear call-to-action colour."), ("Bold Sale", "Triadic", "Three strong colours for promotions.")]),
    "Blog": ("Articles and personal blogs", [("Easy Reading", "Monochromatic", "One hue in many tones for comfortable reading."), ("Warm Editorial", "Analogous", "Warm, friendly neighbouring colours.")]),
    "Corporate": ("Company and business sites", [("Professional Blue", "Monochromatic", "Calm, serious, trustworthy."), ("Reliable Duo", "Complementary", "A steady main colour with one contrast colour.")]),
    "Education": ("Schools, courses and learning", [("Friendly Learning", "Triadic", "Playful but balanced."), ("Focus Calm", "Analogous", "Soft colours that help concentration.")]),
    "Restaurant": ("Cafes, restaurants and food", [("Appetite Warm", "Analogous", "Warm reds, oranges and yellows."), ("Fresh Table", "Split Complementary", "Fresh greens with a warm accent.")]),
    "Photography": ("Galleries and photographers", [("Neutral Gallery", "Monochromatic", "Neutral tones so photos keep their colour."), ("Accent Frame", "Complementary", "Neutral base with one accent.")]),
    "Technology": ("Software, apps and startups", [("Modern Tech", "Tetradic", "Four balanced colours for dashboards and apps."), ("Dark Dev", "Analogous", "Cool, close colours for dark interfaces.")]),
}


# adds the starter categories, theme rules and the first admin when they are missing
def seed():
    db = SessionLocal()
    try:
        if not db.query(Category).count():
            for name, (desc, rules) in CATEGORIES.items():
                c = Category(category_name=name, description=desc)
                db.add(c)
                db.flush()
                for rule_name, harmony, text in rules:
                    db.add(ThemeRule(category_id=c.category_id, rule_name=rule_name, harmony_type=harmony, rule_description=text))
        if not db.query(User).filter(User.role == "ADMIN").count():
            email = os.getenv("ADMIN_EMAIL", "admin@thememint.com").lower()
            if not db.query(User).filter(User.email == email).first():
                db.add(User(name="Administrator", email=email, password_hash=hash_password(os.getenv("ADMIN_PASSWORD", "Admin@123")), role="ADMIN"))
                print(f"[ThemeMint] First admin created: {email}")
        db.commit()
    finally:
        db.close()
