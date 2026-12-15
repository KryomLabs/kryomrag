from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from apps.api.kryomrag_api.core.passwords import InvalidPasswordError
from apps.api.kryomrag_api.core.tokens import create_access_token
from apps.api.kryomrag_api.db.session import get_db
from apps.api.kryomrag_api.schemas.auth import (
    LoginRequest,
    LoginResponse,
    RegistrationRequest,
    RegistrationResponse,
    UserResponse,
)
from apps.api.kryomrag_api.services.authentication import (
    AuthenticationError,
    RegistrationError,
    authenticate_user,
    register_user,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _invalid_credentials() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail={
            "code": "invalid_credentials",
            "message": "Invalid email or password.",
        },
        headers={"WWW-Authenticate": "Bearer"},
    )


@router.post(
    "/register",
    response_model=RegistrationResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a user",
)
def register(
    payload: RegistrationRequest,
    session: Annotated[Session, Depends(get_db)],
) -> RegistrationResponse:
    try:
        user = register_user(
            session,
            email=str(payload.email),
            password=payload.password,
            full_name=payload.full_name,
        )
        session.commit()
    except RegistrationError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "registration_failed",
                "message": "Registration could not be completed.",
            },
        ) from None
    except InvalidPasswordError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "invalid_password",
                "message": "Password does not meet requirements.",
            },
        ) from None

    session.refresh(user)

    return RegistrationResponse.model_validate(user)


@router.post(
    "/login",
    response_model=LoginResponse,
    summary="Authenticate and issue an access token",
)
def login(
    payload: LoginRequest,
    session: Annotated[Session, Depends(get_db)],
) -> LoginResponse:
    try:
        user = authenticate_user(
            session,
            email=str(payload.email),
            password=payload.password,
        )
    except AuthenticationError:
        raise _invalid_credentials() from None

    access_token = create_access_token(user.id)

    return LoginResponse(
        access_token=access_token.token,
        expires_in=access_token.expires_in,
        user=UserResponse.model_validate(user),
    )
