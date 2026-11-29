"""Add referral-linked appointment requests."""
from alembic import op
import sqlalchemy as sa

revision = "af20261129"
down_revision = "8298a4135590"
branch_labels = None
depends_on = None

def upgrade():
    op.create_table("appointments",
        sa.Column("referral_id", sa.String(32), sa.ForeignKey("referrals.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("starts_at", sa.DateTime(), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("location", sa.String(160), nullable=True),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.CheckConstraint("status in ('pending','confirmed','declined','cancelled')", name="ck_appointment_status"))
    op.create_index("ix_appointments_starts_at", "appointments", ["starts_at"])

def downgrade():
    op.drop_index("ix_appointments_starts_at", table_name="appointments")
    op.drop_table("appointments")
