function MealTypeSelector({ value, onChange, disabled }) {
  const mealTypes = ["śniadanie", "obiad", "kolacja", "deser"];

  return (
    <div className="w-full">
      <label className="block text-sm font-medium text-gray-700 mb-3">
        Typ posiłku
      </label>
      <div className="flex gap-3 flex-wrap">
        {mealTypes.map((type) => (
          <button
            key={type}
            onClick={() => onChange(type)}
            disabled={disabled}
            className={`px-6 py-2 rounded-lg font-medium transition-all capitalize ${
              value === type
                ? "bg-blue-500 text-white shadow-md"
                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {type}
          </button>
        ))}
      </div>
    </div>
  );
}

export default MealTypeSelector;
