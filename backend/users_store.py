import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Literal

BASE_DIR = Path(__file__).resolve().parents[1]
USERS_FILE = BASE_DIR / "data" / "users.json"

RANKS: list[tuple[int, str]] = [
    (10, "Магистр звёзд"),
    (7, "Астроном"),
    (5, "Навигатор"),
    (3, "Исследователь"),
    (1, "Новичок"),
]


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def calc_level(score: int) -> int:
    return max(1, 1 + (max(0, score) // 10))


def calc_rank(level: int) -> str:
    for min_level, rank_name in RANKS:
        if level >= min_level:
            return rank_name
    return "Новичок"


def calc_stage(user: dict[str, Any]) -> str:
    studied_count = len(user.get("studied") or [])
    completed_count = len(user.get("completed") or [])
    score = int(user.get("score") or 0)

    if completed_count >= 3 or score >= 50 or studied_count >= 5:
        return "Этап 4: Практика и викторины"
    if studied_count >= 3 or score >= 20:
        return "Этап 2: Изучение созвездий"
    if studied_count >= 1 or completed_count >= 1 or score > 0:
        return "Этап 1: Первые шаги"
    return "Этап 0: Знакомство"


def normalize_user(user: dict[str, Any]) -> dict[str, Any]:
    score = int(user.get("score") or 0)
    studied_list = list(user.get("studied") or [])
    completed_list = list(user.get("completed") or [])
    favorites_list = list(user.get("favorites") or [])

    # Каждое изученное созвездие даёт +10 очков к прогрессу уровня/ранга
    effective_points = score + len(studied_list) * 10
    level = calc_level(effective_points)

    user.setdefault("score", score)
    user["favorites"] = favorites_list
    user["studied"] = studied_list
    user["completed"] = completed_list
    user.setdefault("is_online", False)
    user.setdefault("login_count", 0)
    user.setdefault("logout_count", 0)
    user.setdefault("last_seen", None)
    user.setdefault("current_page", "/")
    user.setdefault("last_action", "Нет активности")
    user.setdefault("activity_log", [])

    user["level"] = level
    user["rank"] = calc_rank(level)
    user["stage"] = calc_stage(user)
    return user


def load_users(persist_normalized: bool = False) -> list[dict[str, Any]]:
    if not USERS_FILE.exists():
        return []
    raw = json.loads(USERS_FILE.read_text(encoding="utf-8"))
    users = [normalize_user(u) for u in raw]
    if persist_normalized:
        save_users(users)
    return users


def save_users(users: list[dict[str, Any]]) -> None:
    USERS_FILE.parent.mkdir(parents=True, exist_ok=True)
    USERS_FILE.write_text(
        json.dumps(users, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def sanitize_user(user: dict[str, Any]) -> dict[str, Any]:
    return {k: v for k, v in user.items() if k != "password"}


def record_auth_event(
    user_id: int,
    action: Literal["login", "logout"],
    page: str | None = None,
) -> dict[str, Any] | None:
    users = load_users()
    timestamp = now_iso()

    for user in users:
        if user["id"] == user_id:
            if action == "login":
                user["login_count"] = int(user.get("login_count") or 0) + 1
                user["is_online"] = True
                user["last_action"] = "Вход в систему"
            elif action == "logout":
                user["logout_count"] = int(user.get("logout_count") or 0) + 1
                user["is_online"] = False
                user["last_action"] = "Выход из системы"

            if page:
                user["current_page"] = page

            user["last_seen"] = timestamp
            logs = list(user.get("activity_log") or [])
            logs.insert(
                0,
                {
                    "action": action,
                    "detail": user["last_action"],
                    "page": user.get("current_page", "/"),
                    "at": timestamp,
                },
            )
            user["activity_log"] = logs[:40]

            updated = normalize_user(user)
            save_users(users)
            return sanitize_user(updated)

    return None


def track_user_telemetry(
    user_id: int,
    page: str,
    action_label: str | None = None,
) -> dict[str, Any] | None:
    users = load_users()
    timestamp = now_iso()

    for user in users:
        if user["id"] == user_id:
            user["is_online"] = True
            user["current_page"] = page
            user["last_seen"] = timestamp
            detail = action_label or f"Открыл {page}"
            user["last_action"] = detail

            logs = list(user.get("activity_log") or [])
            logs.insert(
                0,
                {
                    "action": "track",
                    "detail": detail,
                    "page": page,
                    "at": timestamp,
                },
            )
            user["activity_log"] = logs[:40]

            updated = normalize_user(user)
            save_users(users)
            return sanitize_user(updated)

    return None


def update_user_progress(
    user_id: int,
    add_score: int = 0,
    studied_item: str | None = None,
    completed_item: str | None = None,
    studied_list: list[Any] | None = None,
    favorites_list: list[Any] | None = None,
    page: str | None = None,
) -> dict[str, Any] | None:
    users = load_users()
    timestamp = now_iso()

    for user in users:
        if user["id"] == user_id:
            prev_studied = list(user.get("studied") or [])
            prev_favorites = list(user.get("favorites") or [])
            prev_score = int(user.get("score") or 0)

            if add_score:
                user["score"] = max(0, prev_score + int(add_score))

            if studied_list is not None:
                user["studied"] = list(dict.fromkeys(studied_list))
            elif studied_item is not None:
                key = str(studied_item)
                str_studied = [str(x) for x in prev_studied]
                if key in str_studied:
                    user["studied"] = [x for x in prev_studied if str(x) != key]
                else:
                    user["studied"] = [*prev_studied, studied_item]

            if favorites_list is not None:
                user["favorites"] = list(dict.fromkeys(favorites_list))

            completed = list(user.get("completed") or [])
            if completed_item and completed_item not in completed:
                completed.append(completed_item)
            user["completed"] = completed

            if page:
                user["current_page"] = page

            changed = (
                user.get("studied") != prev_studied
                or user.get("favorites") != prev_favorites
                or int(user.get("score") or 0) != prev_score
            )

            updated = normalize_user(user)

            if changed:
                detail = (
                    f"Изучено: {len(updated['studied'])}, "
                    f"избранное: {len(updated['favorites'])} • "
                    f"{updated['rank']} (Ур. {updated['level']})"
                )
                user["last_action"] = detail
                user["last_seen"] = timestamp
                user["is_online"] = True

                logs = list(user.get("activity_log") or [])
                logs.insert(
                    0,
                    {
                        "action": "progress",
                        "detail": detail,
                        "page": user.get("current_page", "/"),
                        "at": timestamp,
                    },
                )
                user["activity_log"] = logs[:40]
                updated = normalize_user(user)

            save_users(users)
            return sanitize_user(updated)

    return None