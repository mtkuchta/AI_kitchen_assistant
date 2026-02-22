function RecipeList({ recipes }) {
  if (!recipes || recipes.length === 0) return null;

  return (
    <section className="mt-8 space-y-6">
      <h2 className="text-2xl font-semibold text-gray-800">Proponowane przepisy</h2>
      {recipes.map((recipe) => (
        <article
          key={recipe.name}
          className="rounded-2xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow"
        >
          <h3 className="text-xl font-semibold text-gray-900 mb-4">{recipe.name}</h3>

          {recipe.ingredients_used && recipe.ingredients_used.length > 0 && (
            <div className="mb-4">
              <h4 className="text-sm font-semibold text-gray-700 mb-2">
                Dostępne składniki:
              </h4>
              <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
                {recipe.ingredients_used.map((ingredient, idx) => (
                  <li key={idx}>{ingredient}</li>
                ))}
              </ul>
            </div>
          )}

          {recipe.missing_ingredients && recipe.missing_ingredients.length > 0 && (
            <div className="mb-4 p-3 bg-amber-50 rounded-lg border border-amber-200">
              <h4 className="text-sm font-semibold text-amber-900 mb-2">
                Brakujące składniki:
              </h4>
              <ul className="list-disc list-inside space-y-1 text-sm text-amber-800">
                {recipe.missing_ingredients.map((ingredient, idx) => (
                  <li key={idx}>{ingredient}</li>
                ))}
              </ul>
            </div>
          )}

          {recipe.steps && recipe.steps.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-3">Kroki przygotowania:</h4>
              <ol className="list-decimal list-inside space-y-2 text-gray-700">
                {recipe.steps.map((step, idx) => (
                  <li key={idx} className="text-sm">
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </article>
      ))}
    </section>
  );
}

export default RecipeList;
