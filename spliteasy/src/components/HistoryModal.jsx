import React from 'react';

export default function HistoryModal({ show, onClose, meals, onLoad, onDelete }) {
  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-96 overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-gray-800">Meal History</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">✕</button>
        </div>
        {meals.length === 0 ? (
          <p className="text-center text-gray-500 py-8">No saved meals yet</p>
        ) : (
          <div className="space-y-3">
            {meals.map(meal => (
              <div key={meal.id} className="border border-gray-200 rounded-lg p-4 hover:border-purple-300 transition-colors">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-bold text-gray-800">{meal.name}</h4>
                  <span className="text-sm text-gray-500">{new Date(meal.date).toLocaleDateString()}</span>
                </div>
                <p className="text-sm text-gray-600 mb-3">{meal.people.join(', ')} • {meal.items.length} items</p>
                <div className="flex gap-2">
                  <button onClick={() => onLoad(meal)} className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm">Load</button>
                  <button onClick={() => onDelete(meal.id)} className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors text-sm">Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}