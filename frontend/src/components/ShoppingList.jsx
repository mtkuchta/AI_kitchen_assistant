import { useState } from "react";

function ShoppingList({ items }) {
  const [checkedItems, setCheckedItems] = useState(new Set());

  if (!items || items.length === 0) return null;

  const toggleItem = (index) => {
    const newCheckedItems = new Set(checkedItems);
    if (newCheckedItems.has(index)) {
      newCheckedItems.delete(index);
    } else {
      newCheckedItems.add(index);
    }
    setCheckedItems(newCheckedItems);
  };

  return (
    <section className="mt-8">
      <h2 className="text-2xl font-semibold text-gray-800 mb-4">Lista zakupów</h2>
      <div className="rounded-2xl border border-gray-200 p-6 shadow-sm">
        <ul className="space-y-3">
          {items.map((item, idx) => (
            <li
              key={idx}
              className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
              onClick={() => toggleItem(idx)}
            >
              <input
                type="checkbox"
                checked={checkedItems.has(idx)}
                onChange={() => toggleItem(idx)}
                className="w-5 h-5 rounded border-gray-300 text-blue-500 focus:ring-blue-500 cursor-pointer"
              />
              <span
                className={`text-gray-700 transition-all ${
                  checkedItems.has(idx)
                    ? "line-through text-gray-400"
                    : "text-gray-900"
                }`}
              >
                {item}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-gray-600">
          Zaznaczono: {checkedItems.size} z {items.length}
        </p>
      </div>
    </section>
  );
}

export default ShoppingList;
