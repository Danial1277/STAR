from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from backend.users_store import (
    RANKS,
    load_users,
    record_auth_event,
    sanitize_user,
    track_user_telemetry,
    update_user_progress,
)

router = APIRouter(tags=["auth-and-admin"])


class LoginRequest(BaseModel):
    email: str
    password: str
    page: str | None = "/"


class LogoutRequest(BaseModel):
    user_id: int
    page: str | None = None


class TelemetryPingRequest(BaseModel):
    user_id: int
    page: str
    action_label: str | None = None


class ProgressUpdateRequest(BaseModel):
    user_id: int
    add_score: int = 0
    studied_item: str | None = None
    completed_item: str | None = None
    page: str | None = None


@router.post("/auth/login")
def login(payload: LoginRequest):
    users = load_users()
    matched = next(
        (
            u
            for u in users
            if str(u.get("email", "")).lower() == payload.email.lower()
            and str(u.get("password", "")) == payload.password
        ),
        None,
    )
    if not matched:
        raise HTTPException(status_code=401, detail="Неверный email или пароль")

    user_stat = record_auth_event(int(matched["id"]), "login", page=payload.page or "/")
    return {"user": user_stat}


@router.post("/auth/logout")
def logout(payload: LogoutRequest):
    user_stat = record_auth_event(payload.user_id, "logout", page=payload.page)
    if not user_stat:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    return {"user": user_stat}


@router.post("/telemetry/ping")
def telemetry_ping(payload: TelemetryPingRequest):
    user_stat = track_user_telemetry(
        user_id=payload.user_id,
        page=payload.page,
        action_label=payload.action_label,
    )
    if not user_stat:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    return {"user": user_stat}


@router.post("/progress/update")
def progress_update(payload: ProgressUpdateRequest):
    user_stat = update_user_progress(
        user_id=payload.user_id,
        add_score=payload.add_score,
        studied_item=payload.studied_item,
        completed_item=payload.completed_item,
        page=payload.page,
    )
    if not user_stat:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    return {"user": user_stat}


@router.get("/admin/surveillance")
def admin_surveillance():
    users = load_users(persist_normalized=True)
    safe_users = [sanitize_user(u) for u in users]
    safe_users.sort(
        key=lambda u: (
            1 if u.get("is_online") else 0,
            str(u.get("last_seen") or ""),
        ),
        reverse=True,
    )

    feed: list[dict[str, str | int]] = []
    for u in safe_users:
        for log in u.get("activity_log") or []:
            feed.append(
                {
                    "user_id": u["id"],
                    "username": u["username"],
                    "role": u["role"],
                    "action": log.get("action", "track"),
                    "detail": log.get("detail", ""),
                    "page": log.get("page", "/"),
                    "at": log.get("at", ""),
                }
            )
    feed.sort(key=lambda item: str(item["at"]), reverse=True)

    return {
        "online_users": [u for u in safe_users if u.get("is_online")],
        "users": safe_users,
        "feed": feed[:50],
        "ranks": [{"min_level": lvl, "name": name} for lvl, name in reversed(RANKS)],
    }


@router.get("/admin/stats")
def admin_stats():
    users = load_users(persist_normalized=True)
    safe_users = [sanitize_user(u) for u in users]

    online_count = sum(1 for u in safe_users if u.get("is_online"))
    total_logins = sum(int(u.get("login_count") or 0) for u in safe_users)
    total_logouts = sum(int(u.get("logout_count") or 0) for u in safe_users)
    avg_level = round(
        sum(int(u.get("level") or 1) for u in safe_users) / max(len(safe_users), 1),
        1,
    )

    recent_events: list[dict[str, str | int]] = []
    for u in safe_users:
        for log in u.get("activity_log") or []:
            recent_events.append(
                {
                    "user_id": u["id"],
                    "username": u["username"],
                    "action": log["action"],
                    "detail": log.get("detail", ""),
                    "page": log.get("page", "/"),
                    "at": log["at"],
                }
            )
    recent_events.sort(key=lambda item: str(item["at"]), reverse=True)

    return {
        "summary": {
            "total_users": len(safe_users),
            "online_count": online_count,
            "avg_level": avg_level,
            "total_logins": total_logins,
            "total_logouts": total_logouts,
        },
        "ranks": [{"min_level": lvl, "name": name} for lvl, name in reversed(RANKS)],
        "users": safe_users,
        "recent_events": recent_events[:30],
    }