"""add_is_testnet_to_exchange_accounts

Revision ID: a1026abea885
Revises: 91efd9cc61f4
Create Date: 2026-05-05 11:02:03.044456

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a1026abea885'
down_revision: Union[str, None] = '91efd9cc61f4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('exchange_accounts', sa.Column('is_testnet', sa.Boolean(), nullable=False, server_default=sa.text('true')))


def downgrade() -> None:
    op.drop_column('exchange_accounts', 'is_testnet')
