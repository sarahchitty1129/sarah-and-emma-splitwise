import React, { useState, useRef, useEffect } from 'react';
import { Plus, Trash2, Users, DollarSign, Receipt, Calculator, Camera, Share2, Download, Send, History, LogOut, Save } from 'lucide-react';
import HistoryModal from './HistoryModal';

export default function SplitCalculator({ user, onLogout }) {
  const [people, setPeople] = useState(['Person 1', 'Person 2']);
  const [items, setItems] = useState([]);
  const [tax, setTax] = useState('');
  const [tip, setTip] = useState('');
  const [newPersonName, setNewPersonName] = useState('');
  const [showResults, setShowResults] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [exportContent, setExportContent] = useState('');
  const [venmoUsernames, setVenmoUsernames] = useState({});
  const [scanning, setScanning] = useState(false);
  const [mealHistory, setMealHistory] = useState([]);
  const [mealName, setMealName] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (user) loadMealHistory();
  }, [user]);

  const loadMealHistory = () => {
    const meals = [];
    const prefix = `meal:${user.email}:`;
    
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(prefix)) {
        try {
          const mealData = localStorage.getItem(key);
          if (mealData) {
            meals.push(JSON.parse(mealData));
          }
        } catch (err) {
          console.error('Error loading meal:', err);
        }
      }
    }
    
    meals.sort((a, b) => new Date(b.date) - new Date(a.date));
    setMealHistory(meals);
  };

  const saveMeal = () => {
    if (!user) return;
    const name = mealName.trim() || `Meal - ${new Date().toLocaleDateString()}`;
    const mealId = Date.now();
    const mealData = {
      id: mealId,
      name,
      date: new Date().toISOString(),
      people,
      items,
      tax,
      tip,
      venmoUsernames,
      results: calculateSplit()
    };

    try {
      localStorage.setItem(`meal:${user.email}:${mealId}`, JSON.stringify(mealData));
      loadMealHistory();
      alert('Meal saved successfully!');
      setMealName('');
    } catch (err) {
      alert('Error saving meal.');
      console.error(err);
    }
  };

  const loadMeal = (meal) => {
    setPeople(meal.people);
    setItems(meal.items);
    setTax(meal.tax);
    setTip(meal.tip);
    setVenmoUsernames(meal.venmoUsernames);
    setShowHistoryModal(false);
    setShowResults(false);
  };

  const deleteMeal = (mealId) => {
    if (!confirm('Delete this meal?')) return;
    try {
      localStorage.removeItem(`meal:${user.email}:${mealId}`);
      loadMealHistory();
    } catch (err) {
      alert('Error deleting meal.');
      console.error(err);
    }
  };

  const addPerson = () => {
    if (newPersonName.trim()) {
      setPeople([...people, newPersonName.trim()]);
      setNewPersonName('');
    }
  };

  const removePerson = (index) => {
    const personName = people[index];
    const newPeople = people.filter((_, i) => i !== index);
    setPeople(newPeople);
    const newVenmoUsernames = { ...venmoUsernames };
    delete newVenmoUsernames[personName];
    setVenmoUsernames(newVenmoUsernames);
    setItems(items.map(item => ({
      ...item,
      splitBy: item.splitBy.filter(personIndex => personIndex < newPeople.length)
    })));
  };

  const addItem = () => setItems([...items, { name: '', price: '', splitBy: [] }]);

  const updateItem = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  };

  const togglePersonForItem = (itemIndex, personIndex) => {
    const newItems = [...items];
    const splitBy = newItems[itemIndex].splitBy;
    if (splitBy.includes(personIndex)) {
      newItems[itemIndex].splitBy = splitBy.filter(i => i !== personIndex);
    } else {
      newItems[itemIndex].splitBy = [...splitBy, personIndex];
    }
    setItems(newItems);
  };

  const removeItem = (index) => setItems(items.filter((_, i) => i !== index));

  const handleReceiptScan = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    setScanning(true);
    await new Promise(resolve => setTimeout(resolve, 2000));
    const mockScannedItems = [
      { name: 'Burger', price: '15.99', splitBy: [] },
      { name: 'Fries', price: '6.50', splitBy: [] },
      { name: 'Soda', price: '3.50', splitBy: [] },
      { name: 'Pizza', price: '18.99', splitBy: [] }
    ];
    setItems([...items, ...mockScannedItems]);
    setTax('4.25');
    setTip('8.00');
    setScanning(false);
    alert('Receipt scanned!');
  };

  const calculateSplit = () => {
    const results = {};
    people.forEach(person => {
      results[person] = { subtotal: 0, tax: 0, tip: 0, total: 0, items: [] };
    });

    let grandSubtotal = 0;
    items.forEach(item => {
      const price = parseFloat(item.price) || 0;
      const splitCount = item.splitBy.length;
      if (splitCount > 0) {
        const pricePerPerson = price / splitCount;
        item.splitBy.forEach(personIndex => {
          const personName = people[personIndex];
          results[personName].subtotal += pricePerPerson;
          results[personName].items.push({
            name: item.name,
            price: pricePerPerson,
            shared: splitCount > 1
          });
        });
        grandSubtotal += price;
      }
    });

    const taxAmount = parseFloat(tax) || 0;
    const tipAmount = parseFloat(tip) || 0;

    people.forEach(person => {
      const subtotal = results[person].subtotal;
      const ratio = grandSubtotal > 0 ? subtotal / grandSubtotal : 0;
      results[person].tax = taxAmount * ratio;
      results[person].tip = tipAmount * ratio;
      results[person].total = subtotal + results[person].tax + results[person].tip;
    });

    return results;
  };

  const exportToCSV = () => {
    const results = calculateSplit();
    let csv = 'Person,Item,Price,Tax,Tip,Total\n';
    people.forEach(person => {
      const result = results[person];
      result.items.forEach(item => {
        csv += `${person},"${item.name}",${item.price.toFixed(2)},,,\n`;
      });
      csv += `${person},TOTALS,,${result.tax.toFixed(2)},${result.tip.toFixed(2)},${result.total.toFixed(2)}\n`;
    });
    setExportContent(csv);
    setShowExportModal(true);
  };

  const shareResults = async () => {
    const results = calculateSplit();
    let text = '💰 Bill Split Summary 💰\n\n';
    people.forEach(person => {
      const result = results[person];
      text += `${person}: $${result.total.toFixed(2)}\n`;
      result.items.forEach(item => {
        text += `  • ${item.name}: $${item.price.toFixed(2)}\n`;
      });
      text += '\n';
    });
    text += `Total: $${Object.values(results).reduce((sum, person) => sum + person.total, 0).toFixed(2)}`;

    if (navigator.share) {
      try {
        await navigator.share({ title: 'Bill Split', text });
      } catch (err) {
        navigator.clipboard.writeText(text);
        alert('Copied to clipboard!');
      }
    } else {
      navigator.clipboard.writeText(text);
      alert('Copied to clipboard!');
    }
  };

  const generateVenmoLink = (person, amount) => {
    const username = venmoUsernames[person] || '';
    if (!username) {
      alert(`Set Venmo username for ${person} first!`);
      return;
    }
    const note = encodeURIComponent(`Bill split - ${new Date().toLocaleDateString()}`);
    window.open(`https://venmo.com/${username}?txn=pay&amount=${amount.toFixed(2)}&note=${note}`, '_blank');
  };

  const handleLogout = () => {
    setPeople(['Person 1', 'Person 2']);
    setItems([]);
    setTax('');
    setTip('');
    setVenmoUsernames({});
    setShowResults(false);
    setMealHistory([]);
    onLogout();
  };

  const results = showResults ? calculateSplit() : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100">
      <div className="max-w-6xl mx-auto p-6">
        <div className="flex items-center justify-between mb-8">
          <div className="text-center flex-1">
            <h1 className="text-4xl font-bold text-purple-900 mb-2">SplitEasy</h1>
            <p className="text-gray-600">Welcome back, {user.name}!</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowHistoryModal(true)}
              className="px-4 py-2 bg-white text-purple-600 rounded-lg hover:bg-purple-50 transition-colors flex items-center gap-2 shadow"
            >
              <History size={20} />
              History
            </button>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-white text-gray-600 rounded-lg hover:bg-gray-100 transition-colors flex items-center gap-2 shadow"
            >
              <LogOut size={20} />
              Logout
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Left Column */}
          <div className="space-y-6">
            {/* Save Meal Section */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center gap-2 mb-4">
                <Save className="text-purple-600" />
                <h2 className="text-xl font-bold text-gray-800">Save This Split</h2>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={mealName}
                  onChange={(e) => setMealName(e.target.value)}
                  placeholder="Meal name (optional)"
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <button
                  onClick={saveMeal}
                  disabled={items.length === 0}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50"
                >
                  Save
                </button>
              </div>
            </div>

            {/* Receipt Scanner */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center gap-2 mb-4">
                <Camera className="text-purple-600" />
                <h2 className="text-xl font-bold text-gray-800">Scan Receipt</h2>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleReceiptScan}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={scanning}
                className="w-full py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Camera size={20} />
                {scanning ? 'Scanning...' : 'Upload & Scan Receipt'}
              </button>
              <p className="text-xs text-gray-500 mt-2 text-center">Demo mode: Will add sample items</p>
            </div>

            {/* People Section */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center gap-2 mb-4">
                <Users className="text-purple-600" />
                <h2 className="text-xl font-bold text-gray-800">Who's Splitting?</h2>
              </div>
              <div className="space-y-2 mb-4">
                {people.map((person, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                      <span className="font-medium text-gray-700">{person}</span>
                      {people.length > 1 && (
                        <button
                          onClick={() => removePerson(index)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 size={18} />
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={venmoUsernames[person] || ''}
                      onChange={(e) => setVenmoUsernames({ ...venmoUsernames, [person]: e.target.value })}
                      placeholder="Venmo username (optional)"
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newPersonName}
                  onChange={(e) => setNewPersonName(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addPerson()}
                  placeholder="Add person..."
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <button
                  onClick={addPerson}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                >
                  <Plus size={20} />
                </button>
              </div>
            </div>

            {/* Items Section */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Receipt className="text-purple-600" />
                  <h2 className="text-xl font-bold text-gray-800">Receipt Items</h2>
                </div>
                <button
                  onClick={addItem}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2"
                >
                  <Plus size={18} />
                  Add Item
                </button>
              </div>
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {items.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">No items yet!</p>
                ) : (
                  items.map((item, itemIndex) => (
                    <div key={itemIndex} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex gap-2 mb-3">
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => updateItem(itemIndex, 'name', e.target.value)}
                          placeholder="Item name..."
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                        <input
                          type="number"
                          value={item.price}
                          onChange={(e) => updateItem(itemIndex, 'price', e.target.value)}
                          placeholder="Price"
                          step="0.01"
                          className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                        <button
                          onClick={() => removeItem(itemIndex)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {people.map((person, personIndex) => (
                          <button
                            key={personIndex}
                            onClick={() => togglePersonForItem(itemIndex, personIndex)}
                            className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                              item.splitBy.includes(personIndex)
                                ? 'bg-purple-600 text-white'
                                : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                            }`}
                          >
                            {person}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Tax & Tip */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center gap-2 mb-4">
                <DollarSign className="text-purple-600" />
                <h2 className="text-xl font-bold text-gray-800">Tax & Tip</h2>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Tax Amount</label>
                  <input
                    type="number"
                    value={tax}
                    onChange={(e) => setTax(e.target.value)}
                    placeholder="0.00"
                    step="0.01"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Tip Amount</label>
                  <input
                    type="number"
                    value={tip}
                    onChange={(e) => setTip(e.target.value)}
                    placeholder="0.00"
                    step="0.01"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowResults(true)}
              className="w-full py-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl font-bold text-lg hover:from-purple-700 hover:to-indigo-700 transition-all shadow-lg flex items-center justify-center gap-2"
            >
              <Calculator size={24} />
              Calculate Split
            </button>
          </div>

          {/* Right Column - Results */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-800">Split Results</h2>
              {showResults && (
                <div className="flex gap-2">
                  <button
                    onClick={shareResults}
                    className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg"
                    title="Share"
                  >
                    <Share2 size={20} />
                  </button>
                  <button
                    onClick={exportToCSV}
                    className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg"
                    title="Export"
                  >
                    <Download size={20} />
                  </button>
                </div>
              )}
            </div>
            {!showResults ? (
              <div className="text-center py-16 text-gray-500">
                <Calculator size={64} className="mx-auto mb-4 opacity-30" />
                <p>Add items and calculate</p>
              </div>
            ) : (
              <div className="space-y-6">
                {people.map(person => {
                  const personResult = results[person];
                  return (
                    <div key={person} className="border border-purple-200 rounded-lg p-4 bg-purple-50">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-lg font-bold text-purple-900">{person}</h3>
                        {venmoUsernames[person] && personResult.total > 0 && (
                          <button
                            onClick={() => generateVenmoLink(person, personResult.total)}
                            className="px-3 py-1 bg-blue-500 text-white rounded-lg hover:bg-blue-600 text-sm flex items-center gap-1"
                          >
                            <Send size={14} />
                            Venmo
                          </button>
                        )}
                      </div>
                      {personResult.items.length > 0 ? (
                        <>
                          <div className="space-y-2 mb-3">
                            {personResult.items.map((item, idx) => (
                              <div key={idx} className="flex justify-between text-sm">
                                <span className="text-gray-700">
                                  {item.name} {item.shared && <span className="text-purple-600">(shared)</span>}
                                </span>
                                <span className="font-medium">${item.price.toFixed(2)}</span>
                              </div>
                            ))}
                          </div>
                          <div className="border-t border-purple-200 pt-3 space-y-1">
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600">Subtotal:</span>
                              <span className="font-medium">${personResult.subtotal.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600">Tax:</span>
                              <span className="font-medium">${personResult.tax.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600">Tip:</span>
                              <span className="font-medium">${personResult.tip.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-lg font-bold border-t border-purple-300 pt-2 mt-2">
                              <span className="text-purple-900">Total:</span>
                              <span className="text-purple-900">${personResult.total.toFixed(2)}</span>
                            </div>
                          </div>
                        </>
                      ) : (
                        <p className="text-gray-500 text-sm">No items assigned</p>
                      )}
                    </div>
                  );
                })}
                <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg p-4">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-lg">Grand Total:</span>
                    <span className="font-bold text-2xl">
                      ${Object.values(results).reduce((sum, person) => sum + person.total, 0).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <HistoryModal
        show={showHistoryModal}
        onClose={() => setShowHistoryModal(false)}
        meals={mealHistory}
        onLoad={loadMeal}
        onDelete={deleteMeal}
      />

      {showExportModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-96">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-800">Export Data (CSV)</h3>
              <button onClick={() => setShowExportModal(false)} className="text-gray-500 hover:text-gray-700">
                ✕
              </button>
            </div>
            <p className="text-sm text-gray-600 mb-3">Copy this data and paste into Excel/Sheets:</p>
            <textarea
              value={exportContent}
              readOnly
              className="w-full h-64 p-3 border border-gray-300 rounded-lg font-mono text-sm"
              onClick={(e) => e.target.select()}
            />
            <button
              onClick={() => {
                navigator.clipboard.writeText(exportContent);
                alert('CSV data copied!');
              }}
              className="mt-4 w-full py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
            >
              Copy to Clipboard
            </button>
          </div>
        </div>
      )}
    </div>
  );
}