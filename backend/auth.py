"""
EDU-45: Role-based access control for EquiMatch.

Reads the `X-User-Role` header sent by the frontend (EDU-42) and enforces
role-based permissions on protected FastAPI routes.
"""

from collections.abc import Callable

from fastapi import Depends, Header, HTTPException, status

VALID_ROLES = frozenset({"student", "coordinator"})


def get_current_role(
    x_user_role: str | None = Header(default=None, alias="X-User-Role"),
) -> str:
    """Extract and validate the user role from the X-User-Role request header."""
    if not x_user_role or not x_user_role.strip():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing X-User-Role header.",
        )

    role = x_user_role.strip().lower()
    if role not in VALID_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Invalid role '{role}'. Expected one of: {', '.join(sorted(VALID_ROLES))}.",
        )

    return role


def require_role(*allowed_roles: str) -> Callable[[str], str]:
    """Dependency factory that restricts an endpoint to the given role(s)."""
    allowed = frozenset(r.strip().lower() for r in allowed_roles)

    def _checker(role: str = Depends(get_current_role)) -> str:
        if role not in allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions for this action.",
            )
        return role

    return _checker


require_coordinator = require_role("coordinator")
require_student = require_role("student")