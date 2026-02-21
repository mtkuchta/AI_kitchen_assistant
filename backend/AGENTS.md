# AGENTS.md — Backend (Flask)

Plik konfiguracyjny dla agentów AI pracujących nad częścią backendową aplikacji Asystent Kuchenny.
Dokument nadrzędny dla całego projektu znajduje się w `../AGENTS.md`.

---

## 1. Odpowiedzialność backendu

Backend pełni rolę pośrednika między frontendem a OpenRouter API. Jego zadania to:

- Przyjęcie i walidacja requestu od frontendu
- Zbudowanie promptu na podstawie danych wejściowych
- Wywołanie wybranego modelu AI przez OpenRouter API
- Sparsowanie odpowiedzi JSON z modelu
- Zwrócenie ustrukturyzowanej odpowiedzi do frontendu

Backend jest **stateless** — nie przechowuje żadnych danych między requestami. Nie używa bazy danych.

---

## 2. Stack technologiczny

| Technologia | Wersja | Zastosowanie |
|---|---|---|
| Python | 3.11+ | Język programowania |
| Flask | 3.x | Framework HTTP |
| flask-cors | najnowsza | Obsługa CORS dla frontendu na porcie 5173 |
| python-dotenv | najnowsza | Ładowanie zmiennych środowiskowych z `.env` |
| openai | najnowsza | Klient do OpenRouter API (kompatybilny format) |

---

## 3. Struktura katalogów

```
backend/
├── app.py                      # Punkt wejścia — inicjalizacja Flask, rejestracja blueprintów, CORS
├── routes/
│   └── recipes.py              # Blueprint z endpointem POST /api/recipes
├── services/
│   └── openrouter_service.py   # Cała logika komunikacji z OpenRouter API
├── models/
│   └── schemas.py              # Dataclassy — modele requestu i response z type hints
├── requirements.txt            # Zależności Python
├── .env                        # Zmienne środowiskowe — NIE commitować
├── .env.example                # Szablon zmiennych środowiskowych — commitować
└── AGENTS.md                   # Ten plik
```

### Odpowiedzialność każdego pliku

**`app.py`** — wyłącznie inicjalizacja. Tworzy instancję Flask, konfiguruje CORS, rejestruje blueprinty. Nie zawiera logiki biznesowej.

**`routes/recipes.py`** — obsługuje HTTP: parsuje request body, wywołuje serwis, zwraca response. Nie zawiera logiki biznesowej ani komunikacji z API.

**`services/openrouter_service.py`** — jedyne miejsce gdzie następuje komunikacja z OpenRouter. Buduje prompt, wywołuje API, parsuje odpowiedź, obsługuje retry przy błędnym JSON.

**`models/schemas.py`** — definicje struktur danych używanych w całej aplikacji. Używać dataclass z type hints.

---

## 4. Endpoint API

### `POST /api/recipes`

**Request body:**

```json
{
  "ingredients": ["jajka", "mąka", "mleko", "masło"],
  "meal_type": "śniadanie"
}
```

| Pole | Typ | Wymagane | Walidacja |
|---|---|---|---|
| `ingredients` | `list[str]` | tak | Niepusta lista, każdy element niepusty string |
| `meal_type` | `str` | tak | Jeden z: `śniadanie`, `obiad`, `kolacja`, `deser` |

**Response 200 — przepisy znalezione:**

```json
{
  "status": "recipes_found",
  "recipes": [
    {
      "name": "Naleśniki",
      "ingredients_used": ["jajka", "mąka", "mleko", "masło"],
      "missing_ingredients": [],
      "steps": [
        "Wymieszaj mąkę z mlekiem i jajkami.",
        "Rozpuść masło na patelni.",
        "Smaż naleśniki po 2 minuty z każdej strony."
      ]
    }
  ],
  "shopping_list": []
}
```

**Response 200 — brak pełnych przepisów, potrzebne zakupy:**

```json
{
  "status": "missing_ingredients",
  "recipes": [],
  "shopping_list": ["drożdże", "cukier", "sól"]
}
```

**Response 400 — błąd walidacji:**

```json
{
  "status": "error",
  "message": "Pole 'ingredients' nie może być puste."
}
```

**Response 500 — błąd wewnętrzny:**

```json
{
  "status": "error",
  "message": "Błąd komunikacji z modelem AI. Spróbuj ponownie."
}
```

---

## 5. Komunikacja z OpenRouter API

Backend używa biblioteki `openai` z niestandardowym `base_url` wskazującym na OpenRouter.
Model jest konfigurowalny przez zmienną środowiskową `AI_MODEL` — zmiana modelu nie wymaga modyfikacji kodu.

```python
from openai import OpenAI
import os

client = OpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key=os.getenv("OPENROUTER_API_KEY"),
)

response = client.chat.completions.create(
    model=os.getenv("AI_MODEL", "anthropic/claude-sonnet-4-6"),
    messages=[
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": user_prompt},
    ],
)

result = response.choices[0].message.content
```

### System prompt

```
Jesteś asystentem kuchennym. Twoim zadaniem jest proponowanie przepisów na podstawie dostępnych składników.
Odpowiadaj wyłącznie w języku polskim.
Zawsze zwracaj odpowiedź w formacie JSON zgodnym ze schematem który otrzymasz.
Nie dodawaj żadnego tekstu poza JSON-em. Nie używaj bloków kodu (``` json).
```

### User prompt (budowany dynamicznie)

```
Mam następujące składniki: {składnik1}, {składnik2}, {składnik3}.
Chcę przygotować: {meal_type}.

Zaproponuj 2-3 przepisy które można przygotować z tych składników (lub większości z nich).
Jeśli żaden przepis nie jest możliwy wyłącznie z podanych składników, wskaż jakich składników brakuje.

Zwróć odpowiedź jako JSON w następującym formacie:
{
  "status": "recipes_found" lub "missing_ingredients",
  "recipes": [
    {
      "name": "nazwa przepisu",
      "ingredients_used": ["składnik1", "składnik2"],
      "missing_ingredients": ["brakujący składnik"],
      "steps": ["krok 1", "krok 2", "krok 3"]
    }
  ],
  "shopping_list": ["składnik do kupienia"]
}

Jeśli status to "recipes_found", shopping_list może być pustą listą [].
Jeśli status to "missing_ingredients", recipes może być pustą listą [].
```

### Obsługa błędnego JSON z modelu

Jeśli model zwróci odpowiedź której nie da się sparsować jako JSON, należy wykonać **jeden retry** z tym samym promptem. Jeśli drugi wywołanie również zwróci błędny JSON, rzucić wyjątek który zostanie obsłużony przez endpoint i zwrócony jako `500`.

```python
import json

def parse_model_response(content: str) -> dict:
    """Parsuje odpowiedź modelu AI jako JSON.

    Args:
        content: Surowa odpowiedź tekstowa z modelu.

    Returns:
        Sparsowany słownik z odpowiedzią.

    Raises:
        ValueError: Gdy odpowiedź nie jest prawidłowym JSON-em.
    """
    # Usuń ewentualne bloki kodu które model mógł dodać mimo instrukcji
    content = content.strip()
    if content.startswith("```"):
        content = content.split("```")[1]
        if content.startswith("json"):
            content = content[4:]
    return json.loads(content)
```

---

## 6. Modele danych (`models/schemas.py`)

```python
from dataclasses import dataclass

VALID_MEAL_TYPES = {"śniadanie", "obiad", "kolacja", "deser"}


@dataclass
class RecipeRequest:
    ingredients: list[str]
    meal_type: str


@dataclass
class Recipe:
    name: str
    ingredients_used: list[str]
    missing_ingredients: list[str]
    steps: list[str]


@dataclass
class RecipeResponse:
    status: str  # "recipes_found" | "missing_ingredients" | "error"
    recipes: list[Recipe]
    shopping_list: list[str]
```

---

## 7. Walidacja requestu

Walidacja odbywa się w `routes/recipes.py`, przed wywołaniem serwisu. Reguły:

- `ingredients` musi istnieć i być niepustą listą
- Każdy element `ingredients` musi być niepustym stringiem po `.strip()`
- `meal_type` musi należeć do zbioru `VALID_MEAL_TYPES` z `schemas.py`
- Przy błędzie walidacji zwrócić `400` z polem `message` opisującym problem

---

## 8. Zmienne środowiskowe

Plik `.env` w katalogu `backend/`. **Nigdy nie commitować do repozytorium.**

| Zmienna | Wymagana | Domyślna | Opis |
|---|---|---|---|
| `OPENROUTER_API_KEY` | tak | — | Klucz API. Pobierz z https://openrouter.ai/keys |
| `AI_MODEL` | nie | `anthropic/claude-sonnet-4-6` | Model AI do użycia |
| `FLASK_ENV` | nie | `development` | Środowisko Flask |
| `FLASK_PORT` | nie | `5000` | Port nasłuchiwania |

Plik `.env.example` (commitować do repo):

```
OPENROUTER_API_KEY=your_key_here
AI_MODEL=anthropic/claude-sonnet-4-6
FLASK_ENV=development
FLASK_PORT=5000
```

Przykładowe wartości `AI_MODEL`:

| Model | Wartość `AI_MODEL` |
|---|---|
| Claude Sonnet 4.6 | `anthropic/claude-sonnet-4-6` |
| GPT-4o | `openai/gpt-4o` |
| Gemini 2.0 Flash | `google/gemini-2.0-flash-exp` |
| Llama 3.3 70B | `meta-llama/llama-3.3-70b-instruct` |

---

## 9. Uruchomienie lokalne

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Linux/macOS
venv\Scripts\activate           # Windows

pip install -r requirements.txt

cp .env.example .env
# Uzupełnij OPENROUTER_API_KEY w pliku .env

python app.py
```

Backend dostępny pod: `http://localhost:5000`

### Testowanie endpointu bez frontendu

```bash
curl -X POST http://localhost:5000/api/recipes \
  -H "Content-Type: application/json" \
  -d '{"ingredients": ["jajka", "masło", "mąka"], "meal_type": "śniadanie"}'
```

---

## 10. Konwencje kodu

- Type hints obowiązkowe we wszystkich funkcjach i metodach
- Docstringi w formacie **Google Style** dla wszystkich funkcji publicznych
- Nazwy zmiennych i funkcji: `snake_case`
- Nazwy klas: `PascalCase`
- Stałe: `UPPER_SNAKE_CASE`
- Maksymalna długość linii: 100 znaków
- Formatter: `black`
- Linter: `flake8`

Przykład poprawnie napisanej funkcji:

```python
def build_user_prompt(ingredients: list[str], meal_type: str) -> str:
    """Buduje prompt użytkownika dla modelu AI.

    Args:
        ingredients: Lista składników dostępnych użytkownikowi.
        meal_type: Typ posiłku (śniadanie, obiad, kolacja, deser).

    Returns:
        Gotowy prompt do wysłania jako wiadomość użytkownika.
    """
    ingredients_str = ", ".join(ingredients)
    return (
        f"Mam następujące składniki: {ingredients_str}.\n"
        f"Chcę przygotować: {meal_type}.\n"
        ...
    )
```

---

## 11. Obsługa błędów

| Scenariusz | HTTP | Odpowiedź |
|---|---|---|
| Brak pola `ingredients` | `400` | `{"status": "error", "message": "Pole 'ingredients' jest wymagane."}` |
| Pusta lista `ingredients` | `400` | `{"status": "error", "message": "Lista składników nie może być pusta."}` |
| Nieprawidłowy `meal_type` | `400` | `{"status": "error", "message": "Nieprawidłowy typ posiłku. Dozwolone: śniadanie, obiad, kolacja, deser."}` |
| Brak `OPENROUTER_API_KEY` | `500` | `{"status": "error", "message": "Błąd konfiguracji serwera."}` |
| Timeout OpenRouter API (>30s) | `500` | `{"status": "error", "message": "Błąd komunikacji z modelem AI. Spróbuj ponownie."}` |
| Błędny JSON z modelu (po retry) | `500` | `{"status": "error", "message": "Błąd komunikacji z modelem AI. Spróbuj ponownie."}` |

Błędy `500` powinny być logowane na serwerze z pełnym traceback, ale do klienta zwracać tylko ogólny komunikat bez szczegółów technicznych.