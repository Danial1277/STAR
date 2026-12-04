from datetime import datetime, timezone
from fastapi import FastAPI, HTTPException, Header, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Any
import json
import os

app = FastAPI(title="Созвездия API", version="6.3")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_PATH = os.path.join(os.path.dirname(__file__), "../data/constellations.json")
STARS_PATH = os.path.join(os.path.dirname(__file__), "../data/standalone_stars.json")
USERS_PATH = os.path.join(os.path.dirname(__file__), "../data/users.json")
QUIZ_PATH = os.path.join(os.path.dirname(__file__), "../data/quiz.json")
NOTES_PATH = os.path.join(os.path.dirname(__file__), "../data/notes.json")

RANKS: list[tuple[int, str]] = [
    (10, "Магистр звёзд"),
    (7, "Астроном"),
    (5, "Навигатор"),
    (3, "Исследователь"),
    (1, "Новичок"),
]

DEFAULT_ZODIAC_DATES = [
    {"name": "Козерог", "latin": "Capricornus", "season": "Зима", "startMonth": 12, "startDay": 22, "endMonth": 1, "endDay": 19},
    {"name": "Водолей", "latin": "Aquarius", "season": "Зима", "startMonth": 1, "startDay": 20, "endMonth": 2, "endDay": 18},
    {"name": "Рыбы", "latin": "Pisces", "season": "Весна", "startMonth": 2, "startDay": 19, "endMonth": 3, "endDay": 20},
    {"name": "Овен", "latin": "Aries", "season": "Весна", "startMonth": 3, "startDay": 21, "endMonth": 4, "endDay": 19},
    {"name": "Телец", "latin": "Taurus", "season": "Весна", "startMonth": 4, "startDay": 20, "endMonth": 5, "endDay": 20},
    {"name": "Близнецы", "latin": "Gemini", "season": "Лето", "startMonth": 5, "startDay": 21, "endMonth": 6, "endDay": 20},
    {"name": "Рак", "latin": "Cancer", "season": "Лето", "startMonth": 6, "startDay": 21, "endMonth": 7, "endDay": 22},
    {"name": "Лев", "latin": "Leo", "season": "Лето", "startMonth": 7, "startDay": 23, "endMonth": 8, "endDay": 22},
    {"name": "Дева", "latin": "Virgo", "season": "Осень", "startMonth": 8, "startDay": 23, "endMonth": 9, "endDay": 22},
    {"name": "Весы", "latin": "Libra", "season": "Осень", "startMonth": 9, "startDay": 23, "endMonth": 10, "endDay": 22},
    {"name": "Скорпион", "latin": "Scorpius", "season": "Осень", "startMonth": 10, "startDay": 23, "endMonth": 11, "endDay": 21},
    {"name": "Стрелец", "latin": "Sagittarius", "season": "Зима", "startMonth": 11, "startDay": 22, "endMonth": 12, "endDay": 21},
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
    score = int(user.get("score") or 0)
    if score >= 50 or studied_count >= 5:
        return "Этап 4: Практика и викторины"
    if studied_count >= 3 or score >= 20:
        return "Этап 2: Изучение созвездий"
    if studied_count >= 1 or score > 0:
        return "Этап 1: Первые шаги"
    return "Этап 0: Знакомство"


def normalize_user(u: dict[str, Any]) -> dict[str, Any]:
    score = int(u.get("score") or 0)
    studied_list = list(u.get("studied") or [])
    effective_points = score + len(studied_list) * 10
    level = calc_level(effective_points)

    u.setdefault("score", score)
    u.setdefault("favorites", [])
    u["studied"] = studied_list
    u.setdefault("completed_quizzes", {})
    u.setdefault("is_online", False)
    u.setdefault("login_count", 0)
    u.setdefault("logout_count", 0)
    u.setdefault("last_seen", None)
    u.setdefault("current_page", "/")
    u.setdefault("last_action", "Нет активности")
    u.setdefault("activity_log", [])
    u.setdefault("sessions", [])
    u["level"] = level
    u["rank"] = calc_rank(level)
    u["stage"] = calc_stage(u)
    return u


def append_log(u: dict[str, Any], action: str, detail: str, page: Optional[str] = None) -> None:
    ts = now_iso()
    if page:
        u["current_page"] = page
    u["last_action"] = detail
    u["last_seen"] = ts

    logs = list(u.get("activity_log") or [])
    logs.insert(
        0,
        {
            "action": action,
            "detail": detail,
            "page": u.get("current_page", "/"),
            "at": ts,
        },
    )
    u["activity_log"] = logs[:60]

    sessions = list(u.get("sessions") or [])
    event_item = {
        "action": action,
        "detail": detail,
        "page": page or u.get("current_page", "/"),
        "at": ts,
    }

    if action == "login":
        sessions.insert(
            0,
            {
                "id": f"sess-{len(sessions) + 1}-{int(datetime.now(timezone.utc).timestamp())}",
                "started_at": ts,
                "ended_at": None,
                "status": "active",
                "entry_page": page or "/auth/login",
                "last_page": page or "/auth/login",
                "last_activity": ts,
                "events": [event_item],
            },
        )
    elif action == "logout":
        if sessions and sessions[0].get("status") == "active":
            sessions[0]["ended_at"] = ts
            sessions[0]["status"] = "closed"
            sessions[0]["last_page"] = page or sessions[0].get("last_page", "/")
            sessions[0]["last_activity"] = ts
            ev = list(sessions[0].get("events") or [])
            ev.insert(0, event_item)
            sessions[0]["events"] = ev[:30]
        else:
            sessions.insert(
                0,
                {
                    "id": f"sess-{len(sessions) + 1}-{int(datetime.now(timezone.utc).timestamp())}",
                    "started_at": ts,
                    "ended_at": ts,
                    "status": "closed",
                    "entry_page": page or "/",
                    "last_page": page or "/",
                    "last_activity": ts,
                    "events": [event_item],
                },
            )
    else:
        if not sessions:
            sessions.insert(
                0,
                {
                    "id": f"sess-{int(datetime.now(timezone.utc).timestamp())}",
                    "started_at": ts,
                    "ended_at": None,
                    "status": "active" if u.get("is_online") else "closed",
                    "entry_page": page or "/",
                    "last_page": page or "/",
                    "last_activity": ts,
                    "events": [],
                },
            )
        sessions[0]["last_page"] = page or sessions[0].get("last_page", "/")
        sessions[0]["last_activity"] = ts
        ev = list(sessions[0].get("events") or [])
        ev.insert(0, event_item)
        sessions[0]["events"] = ev[:30]

    u["sessions"] = sessions[:25]


def get_season_by_month(month: int) -> str:
    if month in (12, 1, 2):
        return "Зима"
    if month in (3, 4, 5):
        return "Весна"
    if month in (6, 7, 8):
        return "Лето"
    return "Осень"


def is_date_in_range(month: int, day: int, sm: int, sd: int, em: int, ed: int) -> bool:
    if sm <= em:
        return (month > sm or (month == sm and day >= sd)) and (month < em or (month == em and day <= ed))
    return (month > sm or (month == sm and day >= sd)) or (month < em or (month == em and day <= ed))


def require_admin(x_user_role: Optional[str] = Header(default="guest")):
    if x_user_role != "admin":
        raise HTTPException(status_code=403, detail="Доступ запрещён: требуются права администратора")


def load_json(path):
    if not os.path.exists(path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            json.dump([], f)
        return []
    with open(path, "r", encoding="utf-8") as f:
        try:
            return json.load(f)
        except json.JSONDecodeError:
            return []


def save_json(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


class UserRegister(BaseModel):
    username: str
    email: str
    password: str
    secret_key: Optional[str] = ""


class UserLogin(BaseModel):
    email: str
    password: str
    page: Optional[str] = "/auth/login"


class UserLogout(BaseModel):
    user_id: Optional[int] = None
    email: Optional[str] = None
    page: Optional[str] = "/dashboard"


class TelemetryPing(BaseModel):
    user_id: Optional[int] = None
    email: Optional[str] = None
    page: str
    action_label: Optional[str] = None


class AdminUserUpdate(BaseModel):
    username: Optional[str] = None
    email: str
    password: Optional[str] = None
    role: Optional[str] = None


class ConstellationModel(BaseModel):
    name: str
    latin: str
    description: str
    season: Optional[str] = "Зима"
    startMonth: Optional[int] = 1
    startDay: Optional[int] = 1
    endMonth: Optional[int] = 12
    endDay: Optional[int] = 31
    stars: Optional[List[Any]] = []
    lines: Optional[List[Any]] = []


class StandaloneStarModel(BaseModel):
    name: str
    latin: Optional[str] = ""
    magnitude: Optional[float] = 1.0
    ra: Optional[str] = ""
    dec: Optional[str] = ""
    season: Optional[str] = "Зима"
    description: Optional[str] = ""
    x: Optional[float] = None
    y: Optional[float] = None

class QuizQuestion(BaseModel):
    quiz_id: Optional[str] = "quiz-1"
    question: str
    options: list[str]
    answer: str
    explanation: Optional[str] = ""


class NoteModel(BaseModel):
    email: str
    title: str
    content: str


class ScoreModel(BaseModel):
    email: str
    score: Any
    quiz_id: Optional[str] = None


class ProgressModel(BaseModel):
    email: str
    favorites: List[Any] = []
    studied: List[Any] = []


@app.get("/api/constellations")
def get_constellations():
    return load_json(DATA_PATH)


@app.get("/api/constellations/by-date")
def get_constellation_by_date(month: int, day: int):
    if not (1 <= month <= 12) or not (1 <= day <= 31):
        raise HTTPException(status_code=400, detail="Некорректная дата")

    items = load_json(DATA_PATH)
    season_name = get_season_by_month(month)

    for c in items:
        if "startMonth" in c and "endMonth" in c:
            if is_date_in_range(
                month,
                day,
                int(c.get("startMonth", 1)),
                int(c.get("startDay", 1)),
                int(c.get("endMonth", 12)),
                int(c.get("endDay", 31)),
            ):
                return {**c, "matchedSeason": season_name}

    matched_zodiac = next(
        (z for z in DEFAULT_ZODIAC_DATES if is_date_in_range(month, day, z["startMonth"], z["startDay"], z["endMonth"], z["endDay"])),
        DEFAULT_ZODIAC_DATES[0],
    )

    existing = next((c for c in items if c.get("name", "").lower() == matched_zodiac["name"].lower()), None)
    if existing:
        return {**existing, "season": existing.get("season") or season_name, "matchedSeason": season_name}

    seasonal_items = [c for c in items if c.get("season") == season_name]
    base_item = seasonal_items[0] if seasonal_items else (items[0] if items else None)

    if base_item:
        return {
            **base_item,
            "dateConstellationName": matched_zodiac["name"],
            "dateConstellationLatin": matched_zodiac["latin"],
            "matchedSeason": season_name,
        }

    return {
        "id": 0,
        "name": matched_zodiac["name"],
        "latin": matched_zodiac["latin"],
        "season": season_name,
        "matchedSeason": season_name,
        "description": f"Созвездие периода {day}.{month:02d} (сезон: {season_name}).",
        "stars": [],
        "lines": [],
    }


@app.post("/api/constellations", dependencies=[Depends(require_admin)])
def add_constellation(item: ConstellationModel):
    items = load_json(DATA_PATH)
    existing_ids = []
    for i in items:
        try:
            existing_ids.append(int(i.get("id", 0)))
        except (ValueError, TypeError):
            pass
    new_id = max(existing_ids, default=0) + 1
    new_item = item.dict()
    new_item["id"] = new_id
    items.append(new_item)
    save_json(DATA_PATH, items)
    return {"message": "Созвездие добавлено", "item": new_item}


@app.put("/api/constellations/{item_id}", dependencies=[Depends(require_admin)])
def update_constellation(item_id: int, item: ConstellationModel):
    items = load_json(DATA_PATH)
    for c in items:
        if c.get("id") == item_id:
            updated_data = item.dict()
            updated_data["id"] = item_id
            c.update(updated_data)
            save_json(DATA_PATH, items)
            return {"message": "Созвездие обновлено"}
    raise HTTPException(status_code=404, detail="Созвездие не найдено")


@app.delete("/api/constellations/{item_id}", dependencies=[Depends(require_admin)])
def delete_constellation(item_id: int):
    items = load_json(DATA_PATH)
    new_items = [c for c in items if c.get("id") != item_id]
    save_json(DATA_PATH, new_items)
    return {"message": "Созвездие удалено"}


@app.get("/api/stars")
def get_standalone_stars():
    return load_json(STARS_PATH)


@app.post("/api/stars", dependencies=[Depends(require_admin)])
def add_standalone_star(star: StandaloneStarModel):
    stars = load_json(STARS_PATH)
    existing_ids = []
    for s in stars:
        try:
            existing_ids.append(int(s.get("id", 0)))
        except (ValueError, TypeError):
            pass
    new_star = {"id": max(existing_ids, default=0) + 1, **star.model_dump()}
    stars.append(new_star)
    save_json(STARS_PATH, stars)
    return {"message": "Звезда добавлена без созвездия", "item": new_star}


@app.put("/api/stars/{star_id}", dependencies=[Depends(require_admin)])
def update_standalone_star(star_id: int, star: StandaloneStarModel):
    stars = load_json(STARS_PATH)
    for item in stars:
        if item.get("id") == star_id:
            updated = star.model_dump()
            updated["id"] = star_id
            item.update(updated)
            save_json(STARS_PATH, stars)
            return {"message": "Звезда обновлена", "item": item}
    raise HTTPException(status_code=404, detail="Звезда не найдена")

@app.delete("/api/stars/{star_id}", dependencies=[Depends(require_admin)])
def delete_standalone_star(star_id: int):
    stars = load_json(STARS_PATH)
    new_stars = [s for s in stars if s.get("id") != star_id]
    save_json(STARS_PATH, new_stars)
    return {"message": "Звезда удалена"}


@app.get("/api/quiz")
def get_quiz():
    return load_json(QUIZ_PATH)


@app.post("/api/quiz", dependencies=[Depends(require_admin)])
def add_quiz(q: QuizQuestion):
    quiz = load_json(QUIZ_PATH)
    existing_ids = []
    for i in quiz:
        try:
            existing_ids.append(int(i.get("id", 0)))
        except (ValueError, TypeError):
            pass
    new_id = max(existing_ids, default=0) + 1
    new_q = {
        "id": new_id,
        "quiz_id": q.quiz_id or "quiz-1",
        "question": q.question,
        "options": q.options,
        "answer": q.answer,
        "explanation": q.explanation or "",
    }
    quiz.append(new_q)
    save_json(QUIZ_PATH, quiz)
    return {"message": "Вопрос добавлен", "item": new_q}


@app.put("/api/quiz/{q_id}", dependencies=[Depends(require_admin)])
def update_quiz(q_id: int, q: QuizQuestion):
    quiz = load_json(QUIZ_PATH)
    for idx, item in enumerate(quiz):
        if item.get("id") == q_id:
            quiz[idx] = {
                "id": q_id,
                "quiz_id": q.quiz_id or "quiz-1",
                "question": q.question,
                "options": q.options,
                "answer": q.answer,
                "explanation": q.explanation or "",
            }
            save_json(QUIZ_PATH, quiz)
            return {"message": "Вопрос обновлён"}
    raise HTTPException(status_code=404, detail="Вопрос не найден")


@app.delete("/api/quiz/{q_id}", dependencies=[Depends(require_admin)])
def delete_quiz(q_id: int):
    quiz = load_json(QUIZ_PATH)
    new_quiz = [item for item in quiz if item.get("id") != q_id]
    save_json(QUIZ_PATH, new_quiz)
    return {"message": "Вопрос удалён"}


@app.post("/api/quiz/score")
def save_score(data: ScoreModel):
    users = [normalize_user(u) for u in load_json(USERS_PATH)]
    try:
        incoming_score = int(data.score or 0)
    except (ValueError, TypeError):
        incoming_score = 0

    for u in users:
        if u.get("email") == data.email:
            completed = dict(u.get("completed_quizzes") or {})
            if data.quiz_id:
                if data.quiz_id in completed:
                    raise HTTPException(
                        status_code=400,
                        detail="Эта викторина уже пройдена — повторное прохождение недоступно",
                    )
                completed[data.quiz_id] = incoming_score
                u["completed_quizzes"] = completed
                u["score"] = int(u.get("score") or 0) + incoming_score
            else:
                if incoming_score > int(u.get("score") or 0):
                    u["score"] = incoming_score

            normalize_user(u)
            label = (
                f"Викторина ({data.quiz_id}): +{incoming_score} очков"
                if data.quiz_id
                else f"Рекорд викторины: {u['score']}"
            )
            append_log(u, "progress", label, "/quiz")
            save_json(USERS_PATH, users)
            return {"message": "Счёт обновлён", "user": u}
    raise HTTPException(status_code=404, detail="Пользователь не найден")


@app.get("/api/quiz/leaderboard")
def leaderboard():
    users = load_json(USERS_PATH)
    sorted_users = sorted(users, key=lambda x: x.get("score", 0), reverse=True)
    return [{"username": u.get("username"), "score": u.get("score", 0)} for u in sorted_users[:5]]


@app.get("/api/users", dependencies=[Depends(require_admin)])
def get_users():
    users = [normalize_user(u) for u in load_json(USERS_PATH)]
    save_json(USERS_PATH, users)
    result = []
    for u in users:
        sessions = u.get("sessions") or []
        logs = u.get("activity_log") or []
        timestamps = [
            str(x)
            for x in [
                u.get("last_seen"),
                *[s.get("started_at") for s in sessions if s.get("started_at")],
                *[e.get("at") for e in logs if e.get("at")],
            ]
            if x
        ]
        first_seen = min(timestamps) if timestamps else ""
        last_seen = max(timestamps) if timestamps else (u.get("last_seen") or "")
        result.append(
            {
                "id": u.get("id"),
                "username": u.get("username"),
                "email": u.get("email"),
                "password": u.get("password", ""),
                "role": u.get("role", "user"),
                "score": u.get("score", 0),
                "level": u.get("level", 1),
                "rank": u.get("rank", "Новичок"),
                "stage": u.get("stage", "Этап 0: Знакомство"),
                "is_online": u.get("is_online", False),
                "login_count": u.get("login_count", 0),
                "logout_count": u.get("logout_count", 0),
                "last_seen": last_seen,
                "first_seen": first_seen,
                "studied": u.get("studied", []),
                "favorites": u.get("favorites", []),
                "studied_count": len(u.get("studied", [])),
                "favorites_count": len(u.get("favorites", [])),
            }
        )
    return result


@app.put("/api/users/{user_id}", dependencies=[Depends(require_admin)])
def admin_update_user(user_id: int, payload: AdminUserUpdate):
    users = [normalize_user(u) for u in load_json(USERS_PATH)]
    target = next((u for u in users if u.get("id") == user_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Пользователь не найден")

    if any(u.get("email") == payload.email and u.get("id") != user_id for u in users):
        raise HTTPException(status_code=400, detail="Этот email уже используется другим аккаунтом")

    target["email"] = payload.email
    if payload.username:
        target["username"] = payload.username
    if payload.password:
        target["password"] = payload.password
    if payload.role in ("admin", "user"):
        target["role"] = payload.role

    normalize_user(target)
    save_json(USERS_PATH, users)
    return {"message": "Данные пользователя обновлены", "user": target}


@app.post("/api/users/progress")
def update_progress(data: ProgressModel):
    users = [normalize_user(u) for u in load_json(USERS_PATH)]
    fav_ids: list[int] = []
    studied_ids: list[int] = []

    for x in (data.favorites or []):
        if x is not None:
            try:
                fav_ids.append(int(x))
            except (ValueError, TypeError):
                pass

    for x in (data.studied or []):
        if x is not None:
            try:
                studied_ids.append(int(x))
            except (ValueError, TypeError):
                pass

    fav_ids = list(dict.fromkeys(fav_ids))
    studied_ids = list(dict.fromkeys(studied_ids))

    for u in users:
        if u.get("email") == data.email:
            changed = (u.get("favorites") != fav_ids) or (u.get("studied") != studied_ids)
            u["favorites"] = fav_ids
            u["studied"] = studied_ids
            normalize_user(u)
            if changed:
                append_log(
                    u,
                    "progress",
                    f"Изучено: {len(studied_ids)}, избранное: {len(fav_ids)}",
                    "/dashboard/progress",
                )
            save_json(USERS_PATH, users)
            return {"message": "Прогресс сохранён", "user": u}
    raise HTTPException(status_code=404, detail="Пользователь не найден")


@app.post("/api/auth/register")
def register(user: UserRegister):
    users = [normalize_user(u) for u in load_json(USERS_PATH)]
    if any(u["email"] == user.email for u in users):
        raise HTTPException(status_code=400, detail="Email уже занят")
    role = "admin" if user.secret_key == "ADMIN2026" else "user"
    new_user = normalize_user({
        "id": len(users) + 1,
        "username": user.username,
        "email": user.email,
        "password": user.password,
        "role": role,
        "score": 0,
        "favorites": [],
        "studied": [],
        "is_online": True,
        "login_count": 1,
    })
    append_log(new_user, "login", "Регистрация и вход", "/")
    users.append(new_user)
    save_json(USERS_PATH, users)
    return {"message": "Регистрация успешна", "user": new_user}


@app.post("/api/auth/login")
def login(user: UserLogin):
    users = [normalize_user(u) for u in load_json(USERS_PATH)]
    found = next((u for u in users if u["email"] == user.email and u["password"] == user.password), None)
    if not found:
        raise HTTPException(status_code=400, detail="Неверные данные")
    found["is_online"] = True
    found["login_count"] = int(found.get("login_count") or 0) + 1
    append_log(found, "login", "Вход в систему", user.page or "/")
    save_json(USERS_PATH, users)
    return {"message": "Вход выполнен", "user": found}


@app.post("/api/auth/logout")
def logout(payload: UserLogout):
    users = [normalize_user(u) for u in load_json(USERS_PATH)]
    found = next(
        (
            u
            for u in users
            if (payload.user_id is not None and u.get("id") == payload.user_id)
            or (payload.email and u.get("email") == payload.email)
        ),
        None,
    )
    if not found:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    found["is_online"] = False
    found["logout_count"] = int(found.get("logout_count") or 0) + 1
    append_log(found, "logout", "Выход из системы", payload.page or "/dashboard")
    save_json(USERS_PATH, users)
    return {"message": "Выход выполнен", "user": found}


@app.post("/api/telemetry/ping")
def telemetry_ping(payload: TelemetryPing):
    users = [normalize_user(u) for u in load_json(USERS_PATH)]
    found = next(
        (
            u
            for u in users
            if (payload.user_id is not None and u.get("id") == payload.user_id)
            or (payload.email and u.get("email") == payload.email)
        ),
        None,
    )
    if not found:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    found["is_online"] = True
    label = payload.action_label or f"Открыл {payload.page}"
    append_log(found, "track", label, payload.page)
    save_json(USERS_PATH, users)
    return {"message": "Пинг зафиксирован", "user": found}


@app.get("/api/admin/surveillance", dependencies=[Depends(require_admin)])
def admin_surveillance():
    users = [normalize_user(u) for u in load_json(USERS_PATH)]
    save_json(USERS_PATH, users)

    safe_users = [{k: v for k, v in u.items() if k != "password"} for u in users]
    safe_users.sort(
        key=lambda u: (1 if u.get("is_online") else 0, str(u.get("last_seen") or "")),
        reverse=True,
    )

    feed: list[dict[str, Any]] = []
    for u in safe_users:
        for entry in u.get("activity_log") or []:
            feed.append({
                "user_id": u["id"],
                "username": u["username"],
                "role": u["role"],
                "action": entry.get("action", "track"),
                "detail": entry.get("detail", ""),
                "page": entry.get("page", "/"),
                "at": entry.get("at", ""),
            })
    feed.sort(key=lambda item: str(item["at"]), reverse=True)

    return {
        "online_users": [u for u in safe_users if u.get("is_online")],
        "users": safe_users,
        "feed": feed[:50],
    }


@app.get("/api/admin/stats", dependencies=[Depends(require_admin)])
def admin_stats():
    users = [normalize_user(u) for u in load_json(USERS_PATH)]
    save_json(USERS_PATH, users)

    safe_users = [{k: v for k, v in u.items() if k != "password"} for u in users]
    online_count = sum(1 for u in safe_users if u.get("is_online"))
    total_logins = sum(int(u.get("login_count") or 0) for u in safe_users)
    total_logouts = sum(int(u.get("logout_count") or 0) for u in safe_users)
    avg_level = round(
        sum(int(u.get("level") or 1) for u in safe_users) / max(len(safe_users), 1),
        1,
    )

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
    }


@app.get("/api/notes")
def get_notes(email: str):
    notes = load_json(NOTES_PATH)
    return [n for n in notes if n.get("email") == email]


@app.post("/api/notes")
def add_note(note: NoteModel):
    notes = load_json(NOTES_PATH)
    new_note = {"id": len(notes) + 1, **note.dict()}
    notes.append(new_note)
    save_json(NOTES_PATH, notes)
    return {"message": "Заметка сохранена", "note": new_note}


@app.get("/api/users/me")
def get_current_user_profile(email: str):
    users = [normalize_user(u) for u in load_json(USERS_PATH)]
    found = next((u for u in users if u.get("email") == email), None)
    if not found:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    return {k: v for k, v in found.items() if k != "password"}