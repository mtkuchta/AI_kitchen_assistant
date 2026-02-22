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

/**
 * Parsuje tekst ze składnikami i zwraca tablicę
 * @param {string} raw - Tekst ze składnikami (oddzielone przecinkami lub nowymi liniami)
 * @returns {string[]} - Tablica niepustych składników
 */
export function parseIngredients(raw) {
  return raw
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}
