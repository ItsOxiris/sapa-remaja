"""Add staff-owned service profiles."""
from alembic import op
import sqlalchemy as sa

revision = "af20261130"
down_revision = "af20261129"
branch_labels = None
depends_on = None

def upgrade():
    op.create_table("staff_profiles",
        sa.Column("user_id", sa.String(32), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("bio", sa.Text(), nullable=False),
        sa.Column("location", sa.String(160), nullable=False),
        sa.Column("topics", sa.JSON(), nullable=False),
        sa.Column("availability", sa.JSON(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False))

def downgrade():
    op.drop_table("staff_profiles")
