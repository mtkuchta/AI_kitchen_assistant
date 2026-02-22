import { useState } from "react";
import IngredientInput from "./components/IngredientInput";
import MealTypeSelector from "./components/MealTypeSelector";
import RecipeList from "./components/RecipeList";
import ShoppingList from "./components/ShoppingList";
import ErrorMessage from "./components/ErrorMessage";
import { fetchRecipes, parseIngredients } from "./services/api";

function App() {
  const [ingredients, setIngredients] = useState("");
  const [mealType, setMealType] = useState("śniadanie");
  const [recipes, setRecipes] = useState([]);
  const [shoppingList, setShoppingList] = useState([]);
  const [status, setStatus] = useState(null); // "recipes_found" | "missing_ingredients" | null
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Walidacja
    const parsedIngredients = parseIngredients(ingredients);
    if (parsedIngredients.length === 0) {
      setError("Proszę wpisać co najmniej jeden składnik");
      return;
    }

    // Wyczyszczenie poprzednich stanów
    setError(null);
    setStatus(null);
    setRecipes([]);
    setShoppingList([]);
    setIsLoading(true);

    try {
      const data = await fetchRecipes(parsedIngredients, mealType);

      if (data.status === "recipes_found") {
        setRecipes(data.recipes || []);
        setStatus("recipes_found");
      } else if (data.status === "missing_ingredients") {
        setShoppingList(data.missing_ingredients || []);
        setStatus("missing_ingredients");
      } else {
        setError("Nieznana odpowiedź z serwera");
      }
    } catch (err) {
      setError(
        err.message || "Nie można połączyć się z serwerem. Sprawdź czy backend jest uruchomiony."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            🍳 Asystent Kuchenny
          </h1>
          <p className="text-gray-600">
            Wpisz składniki, a my podpowiemy Ci przepisy na smaczne dania
          </p>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl shadow-lg p-8 mb-8"
        >
          <div className="space-y-6">
            <IngredientInput
              value={ingredients}
              onChange={setIngredients}
              disabled={isLoading}
            />

            <MealTypeSelector
              value={mealType}
              onChange={setMealType}
              disabled={isLoading}
            />

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white font-semibold py-3 px-6 rounded-lg transition-colors disabled:cursor-not-allowed"
            >
              {isLoading ? "🔄 Szukam przepisów..." : "🔍 Znajdź przepisy"}
            </button>
          </div>
        </form>

        {/* Loading */}
        {isLoading && (
          <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
            <div className="inline-block">
              <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-500 rounded-full animate-spin"/>
            </div>
            <p className="mt-4 text-gray-600">Szukam przepisów...</p>
          </div>
        )}

        {/* Error */}
        <ErrorMessage message={error} />

        {/* Results */}
        {status === "recipes_found" && <RecipeList recipes={recipes} />}
        {status === "missing_ingredients" && <ShoppingList items={shoppingList} />}

        {/* Empty state */}
        {!isLoading && !error && status === null && (
          <div className="text-center text-gray-500 py-8">
            <p>Wpisz składniki i naciśnij przycisk, aby znaleźć przepisy</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
