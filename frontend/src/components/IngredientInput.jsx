function IngredientInput({ value, onChange, disabled }) {
  return (
    <div className="w-full">
      <label htmlFor="ingredients" className="block text-sm font-medium text-gray-700 mb-2">
        Wpisz składniki
      </label>
      <textarea
        id="ingredients"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder="np. jajko, mleko, mąka&#10;lub każdy składnik w nowej linii"
        className="w-full h-24 rounded-lg border border-gray-300 px-4 py-3 text-gray-900 placeholder-gray-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-colors disabled:bg-gray-100 disabled:cursor-not-allowed"
      />
      <p className="mt-1 text-xs text-gray-500">
        Oddziel składniki przecinkami lub wpisz każdy w nowej linii
      </p>
    </div>
  );
}

export default IngredientInput;
