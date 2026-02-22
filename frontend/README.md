# Asystent Kuchenny - Frontend

Aplikacja React służąca do wyszukiwania przepisów na podstawie dostępnych składników.

## 📋 Wymagania

- Node.js 16+ 
- npm lub yarn

## 🚀 Uruchomienie

### 1. Zainstaluj zależności

```bash
npm install
```

### 2. Konfiguracja środowiska

Skopiuj `.env.example` do `.env` (już jest gotowe):

```bash
copy .env.example .env
```

Domyślnie backend powinien być dostępny na `http://localhost:5000`.

### 3. Uruchom dev server

```bash
npm run dev
```

Frontend będzie dostępny na: **http://localhost:5173**

Backend musi być uruchomiony równolegle na `http://localhost:5000`.

## 📦 Dostępne komendy

| Komenda | Opis |
|---------|------|
| `npm run dev` | Uruchamia dev server z hot reload |
| `npm run build` | Buduje produkcyjną wersję do katalogu `dist/` |
| `npm run preview` | Podgląd zbudowanej wersji produkcyjnej lokalnie |

## 🎨 Stack technologiczny

- **React 19** — Biblioteka UI
- **Vite 7** — Bundler i dev server
- **Tailwind CSS 4** — Stylowanie (utility-first CSS)

## 📁 Struktura projektu

```
frontend/
├── src/
│   ├── App.jsx                          # Główny komponent (zarządza stanem)
│   ├── main.jsx                         # Punkt wejścia React
│   ├── index.css                        # Import Tailwind
│   ├── components/
│   │   ├── IngredientInput.jsx          # Pole tekstowe do składników
│   │   ├── MealTypeSelector.jsx         # Przyciski wyboru typu posiłku
│   │   ├── RecipeList.jsx               # Lista przepisów
│   │   ├── ShoppingList.jsx             # Lista zakupów
│   │   └── ErrorMessage.jsx             # Komunikaty błędów
│   └── services/
│       └── api.js                       # Komunikacja z backendem
├── index.html                           # HTML
├── vite.config.js                       # Konfiguracja Vite
├── package.json                         # Zależności
├── .env.example                         # Zmienne środowiskowe (template)
├── .env                                 # Zmienne środowiskowe (local)
├── .gitignore                           # Ignorowane pliki
├── .prettierrc                          # Konfiguracja Prettier
└── README.md                            # Ten plik
```

## 🔄 Przepływ danych

1. **Użytkownik** wpisuje składniki i wybiera typ posiłku
2. **App.jsx** waliduje dane i wysyła je do backendu
3. **api.js** komunikuje się z `/api/recipes` 
4. **Backend** odpowiada z przepisami lub listą zakupów
5. **React** wyświetla wyniki w odpowiednim komponencie

## ⚙️ Zmienne środowiskowe

| Zmienna | Wymagana | Domyślna | Opis |
|---------|----------|----------|------|
| `VITE_API_URL` | nie | `http://localhost:5000` | Adres API backendu |

## 🐛 Rozwiązywanie problemów

### Backend niedostępny

Jeśli aplikacja pokazuje błąd "Nie można połączyć się z serwerem", upewnij się że:

1. Backend jest uruchomiony na `http://localhost:5000`
2. Zmienna `VITE_API_URL` w `.env` wskazuje na poprawny adres
3. Firewall nie blokuje połączenia

### Hot reload nie działa

Spróbuj:
```bash
npm run dev
```

### Błędy przy buildzie

Wyczyść cache Vite:
```bash
rm -r node_modules/.vite
npm run build
```

## 📝 Konwencje kodu

- ✅ Komponenty funkcyjne z hookami
- ✅ Nazwy komponentów w `PascalCase`
- ✅ Nazwy zmiennych/funkcji w `camelCase`
- ✅ Stylowanie wyłącznie przez Tailwind CSS
- ✅ Brak `console.log` w kodzie produkcyjnym
- ✅ Formatowanie automatyczne przez Prettier

## 🤝 Komunikacja z backendem

Endpoint: `POST /api/recipes`

**Request:**
```json
{
  "ingredients": ["jajko", "mleko", "mąka"],
  "meal_type": "śniadanie"
}
```

**Response (sukces):**
```json
{
  "status": "recipes_found",
  "recipes": [
    {
      "name": "Naleśniki",
      "ingredients_used": ["jajko", "mleko", "mąka"],
      "missing_ingredients": [],
      "steps": ["Wymieszaj składniki", "Smaż naleśniki"]
    }
  ]
}
```

**Response (brakujące składniki):**
```json
{
  "status": "missing_ingredients",
  "missing_ingredients": ["cukier", "sól", "olej"]
}
```

## 📄 Licencja

Wewnętrzny projekt edukacyjny
