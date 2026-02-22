# AGENTS.md — Frontend (React + Vite)

Plik konfiguracyjny dla agentów AI pracujących nad częścią frontendową aplikacji Asystent Kuchenny.
Dokument nadrzędny dla całego projektu znajduje się w `../AGENTS.md`.

---

## 1. Odpowiedzialność frontendu

Frontend to aplikacja React obsługująca cały interfejs użytkownika. Jego zadania to:

- Udostępnienie formularza do wpisywania składników
- Umożliwienie wyboru typu posiłku
- Wysłanie danych do backendu i odebranie odpowiedzi
- Wyświetlenie listy przepisów lub listy zakupów
- Obsługa stanów ładowania i błędów

Frontend **nie zawiera żadnej logiki biznesowej** — nie buduje promptów, nie komunikuje się bezpośrednio z OpenRouter. Całą logikę deleguje do backendu przez REST API.

---

## 2. Stack technologiczny

| Technologia  | Wersja | Zastosowanie                               |
| ------------ | ------ | ------------------------------------------ |
| React        | 19     | Biblioteka UI                              |
| Vite         | 7      | Bundler i dev server                       |
| Tailwind CSS | 4      | Stylowanie komponentów (utility-first CSS) |

Brak zewnętrznych bibliotek UI (np. Material UI, Ant Design) — czysty React z Tailwind CSS.
Brak bibliotek do zarządzania stanem (np. Redux) — wystarczy `useState` i `useEffect`.

---

## 3. Struktura katalogów

```
frontend/
├── src/
│   ├── App.jsx                     # Główny komponent — zarządza stanem globalnym aplikacji
│   ├── main.jsx                    # Punkt wejścia React
│   ├── index.css                   # Import Tailwind (@import "tailwindcss")
│   ├── components/
│   │   ├── IngredientInput.jsx       # Pole tekstowe do wpisywania składników
│   │   ├── MealTypeSelector.jsx      # Przyciski wyboru typu posiłku
│   │   ├── RecipeList.jsx            # Lista przepisów z krokami
│   │   ├── ShoppingList.jsx          # Lista brakujących składników do kupienia
│   │   └── ErrorMessage.jsx          # Wyświetlanie błędów
│   └── services/
│       └── api.js                  # Funkcje do komunikacji z backendem
├── index.html
├── vite.config.js
├── package.json
└── AGENTS.md                       # Ten plik
```

### Odpowiedzialność każdego pliku

**`App.jsx`** — jedyne miejsce gdzie przechowywany jest globalny stan aplikacji (składniki, typ posiłku, wyniki, stan ładowania, błędy). Renderuje komponenty i przekazuje im dane przez props.

**`components/`** — komponenty czysto prezentacyjne (lub z minimalnym lokalnym stanem). Nie wywołują API samodzielnie — otrzymują dane i callbacki przez props.

**`services/api.js`** — jedyne miejsce gdzie następują wywołania `fetch` do backendu. Komponenty nigdy nie wywołują `fetch` bezpośrednio.

---

## 4. Przepływ danych i stan aplikacji

Cały stan aplikacji żyje w `App.jsx`. Komponenty potomne są sterowane przez props.

```jsx
// Stan w App.jsx
const [ingredients, setIngredients] = useState(""); // tekst z pola składników
const [mealType, setMealType] = useState("śniadanie"); // wybrany typ posiłku
const [recipes, setRecipes] = useState([]); // lista przepisów z backendu
const [shoppingList, setShoppingList] = useState([]); // lista zakupów z backendu
const [status, setStatus] = useState(null); // "recipes_found" | "missing_ingredients" | null
const [isLoading, setIsLoading] = useState(false); // stan ładowania
const [error, setError] = useState(null); // komunikat błędu lub null
```

### Schemat przepływu

```
App.jsx
  ├── <IngredientInput>       value={ingredients}  onChange={setIngredients}
  ├── <MealTypeSelector>      value={mealType}     onChange={setMealType}
  ├── <button onClick={handleSubmit}>Znajdź przepisy</button>
  ├── {isLoading && <Spinner />}
  ├── {error && <ErrorMessage message={error} />}
  ├── {status === 'recipes_found' && <RecipeList recipes={recipes} />}
  └── {status === 'missing_ingredients' && <ShoppingList items={shoppingList} />}
```

---

## 5. Komponenty

### `IngredientInput`

Pole tekstowe (`<textarea>`) do wpisywania składników. Użytkownik wpisuje składniki oddzielone przecinkami lub każdy w nowej linii — obie formy są akceptowane i parsowane przed wysłaniem do backendu.

Props:
| Prop | Typ | Opis |
|---|---|---|
| `value` | `string` | Aktualna zawartość pola |
| `onChange` | `(value: string) => void` | Callback przy zmianie |

### `MealTypeSelector`

Cztery przyciski do wyboru typu posiłku. Aktywny typ jest wizualnie wyróżniony.

Dostępne wartości: `śniadanie`, `obiad`, `kolacja`, `deser`

Props:
| Prop | Typ | Opis |
|---|---|---|
| `value` | `string` | Aktualnie wybrany typ |
| `onChange` | `(mealType: string) => void` | Callback przy zmianie |

### `RecipeList`

Wyświetla listę przepisów. Każdy przepis zawiera: nazwę, użyte składniki, brakujące składniki (jeśli są) i listę kroków.

Props:
| Prop | Typ | Opis |
|---|---|---|
| `recipes` | `Recipe[]` | Lista przepisów z backendu |

Typ `Recipe`:

```js
{
  name: string,
  ingredients_used: string[],
  missing_ingredients: string[],
  steps: string[]
}
```

### `ShoppingList`

Wyświetla listę składników do kupienia. Prosta lista `<ul>` z możliwością wizualnego odznaczania pozycji (lokalny stan w komponencie).

Props:
| Prop | Typ | Opis |
|---|---|---|
| `items` | `string[]` | Lista brakujących składników |

### `ErrorMessage`

Wyświetla komunikat błędu. Renderowany tylko gdy `error !== null`.

Props:
| Prop | Typ | Opis |
|---|---|---|
| `message` | `string` | Treść błędu do wyświetlenia |

---

## 6. Komunikacja z backendem (`services/api.js`)

Jedyna funkcja eksportowana z `api.js`:

```js
const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

/**
 * Wysyła składniki i typ posiłku do backendu i zwraca przepisy lub listę zakupów.
 * @param {string[]} ingredients - Lista składników
 * @param {string} mealType - Typ posiłku
 * @returns {Promise<Object>} Odpowiedź z backendu
 * @throws {Error} Gdy request się nie powiedzie lub backend zwróci błąd
 */
export async function fetchRecipes(ingredients, mealType) {
  const response = await fetch(`${API_BASE_URL}/api/recipes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ingredients, meal_type: mealType }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Wystąpił błąd. Spróbuj ponownie.");
  }

  return data;
}
```

### Parsowanie składników przed wysłaniem

Przed wywołaniem `fetchRecipes` należy sparsować tekst ze składnikami:

```js
function parseIngredients(raw) {
  return raw
    .split(/[\n,]+/) // podziel po przecinkach lub nowych liniach
    .map((s) => s.trim()) // usuń białe znaki
    .filter((s) => s.length > 0); // usuń puste
}
```

---

## 7. Walidacja po stronie frontendu

Przed wysłaniem requestu do backendu `handleSubmit` w `App.jsx` powinien sprawdzić:

- Pole składników nie może być puste po sparsowaniu (brak niepustych tokenów)
- Typ posiłku musi być wybrany (jest domyślnie ustawiony, więc zawsze będzie)

Przy błędzie walidacji ustawić `setError(komunikat)` i nie wysyłać requestu.

---

## 8. Stany UI

| Stan                                              | Co wyświetlić                                                       |
| ------------------------------------------------- | ------------------------------------------------------------------- |
| Początkowy (brak akcji)                           | Formularz, brak wyników                                             |
| Ładowanie (`isLoading: true`)                     | Formularz zablokowany + spinner lub komunikat "Szukam przepisów..." |
| Wyniki — przepisy (`status: 'recipes_found'`)     | `<RecipeList>` pod formularzem                                      |
| Wyniki — zakupy (`status: 'missing_ingredients'`) | `<ShoppingList>` pod formularzem                                    |
| Błąd (`error !== null`)                           | `<ErrorMessage>` pod formularzem, brak wyników                      |

Przy każdym nowym wysłaniu formularza: wyczyścić poprzednie wyniki i błędy przed wywołaniem API.

---

## 9. Zmienne środowiskowe

Plik `.env` w katalogu `frontend/`. **Nie commitować do repozytorium.**

| Zmienna        | Wymagana | Domyślna                | Opis           |
| -------------- | -------- | ----------------------- | -------------- |
| `VITE_API_URL` | nie      | `http://localhost:5000` | Adres backendu |

Plik `.env.example` (commitować do repo):

```
VITE_API_URL=http://localhost:5000
```

Przy deploymencie frontendu na Vercel/Netlify zmienić `VITE_API_URL` na adres produkcyjnego backendu.

---

## 10. Uruchomienie lokalne

```bash
cd frontend
npm install
npm run dev
```

Frontend dostępny pod: `http://localhost:5173`

Backend musi być uruchomiony równolegle na `http://localhost:5000` (patrz `../backend/AGENTS.md`).

### Konfiguracja Tailwind CSS

Tailwind 4 nie wymaga pliku `tailwind.config.js`. Konfiguracja odbywa się przez CSS. W pliku `src/index.css` wystarczy jeden import:

```css
@import "tailwindcss";
```

Plik `index.css` musi być zaimportowany w `src/main.jsx`:

```jsx
import "./index.css";
```

Instalacja:

```bash
npm install tailwindcss @tailwindcss/vite
```

W `vite.config.js` dodać plugin:

```js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
});
```

### Przydatne komendy

```bash
npm run dev       # uruchom dev server z hot reload
npm run build     # zbuduj produkcyjną wersję do katalogu dist/
npm run preview   # podgląd zbudowanej wersji produkcyjnej lokalnie
```

---

## 11. Konwencje kodu

- Komponenty funkcyjne z hookami — bez klas
- Nazwy komponentów: `PascalCase`
- Nazwy zmiennych, funkcji, propsów: `camelCase`
- Nazwy plików komponentów: `PascalCase` (np. `RecipeList.jsx`)
- Stylowanie wyłącznie przez klasy Tailwind bezpośrednio w JSX — bez osobnych plików CSS
- Nie używać CSS Modules ani inline styles
- Formatter: `prettier`
- Brak `console.log` w kodzie produkcyjnym

### Przykład poprawnego komponentu

```jsx
// RecipeList.jsx
function RecipeList({ recipes }) {
  if (recipes.length === 0) return null;

  return (
    <section className="mt-8 space-y-6">
      <h2 className="text-2xl font-semibold text-gray-800">
        Proponowane przepisy
      </h2>
      {recipes.map((recipe) => (
        <article
          key={recipe.name}
          className="rounded-2xl border border-gray-200 p-6 shadow-sm"
        >
          <h3 className="text-xl font-medium text-gray-900 mb-3">
            {recipe.name}
          </h3>
          <ol className="list-decimal list-inside space-y-1 text-gray-700">
            {recipe.steps.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
        </article>
      ))}
    </section>
  );
}

export default RecipeList;
```

---

## 12. Obsługa błędów

| Scenariusz                 | Zachowanie                                                                                |
| -------------------------- | ----------------------------------------------------------------------------------------- |
| Puste pole składników      | Wyświetl walidację, nie wysyłaj requestu                                                  |
| Backend niedostępny (sieć) | Ustaw `error`: "Nie można połączyć się z serwerem. Sprawdź czy backend jest uruchomiony." |
| Backend zwraca `400`       | Ustaw `error` z treścią `data.message` z odpowiedzi                                       |
| Backend zwraca `500`       | Ustaw `error`: "Błąd serwera. Spróbuj ponownie za chwilę."                                |
| Timeout (>30s)             | Ustaw `error`: "Zapytanie trwa zbyt długo. Spróbuj ponownie."                             |
