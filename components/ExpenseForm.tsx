
import React, { useState } from 'react';
import { analyzeExpenseReceipt } from '../services/geminiService';

interface ExpenseFormProps {
  onBack: () => void;
}

const ExpenseForm: React.FC<ExpenseFormProps> = ({ onBack }) => {
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('Fuel');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [suggestedCategories, setSuggestedCategories] = useState<string[]>([]);
  const [analyzing, setAnalyzing] = useState(false);

  const handleDescriptionChange = async (val: string) => {
    setDescription(val);
    if (val.length > 5) {
      setAnalyzing(true);
      const suggestions = await analyzeExpenseReceipt(val);
      setSuggestedCategories(suggestions);
      setAnalyzing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    alert("Expense recorded successfully!");
    onBack();
  };

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <div className="bg-white px-6 pt-12 pb-4 flex items-center justify-between border-b border-slate-100">
        <button onClick={onBack} className="p-2 -ml-2 text-slate-600">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"/></svg>
        </button>
        <h2 className="text-lg font-bold text-slate-900">Record Expense</h2>
        <div className="w-10"></div>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-8 space-y-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1 px-1">Amount</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-900">$</span>
              <input 
                type="number" 
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full pl-8 pr-4 py-4 bg-slate-50 rounded-2xl font-bold text-xl border-none focus:ring-2 focus:ring-blue-100 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1 px-1">Expense Type</label>
            <select 
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full px-4 py-4 bg-slate-50 rounded-2xl font-semibold border-none focus:ring-2 focus:ring-blue-100 outline-none appearance-none"
            >
              <option>Fuel</option>
              <option>Meal</option>
              <option>Travel</option>
              <option>Office Supplies</option>
              <option>Others</option>
              {suggestedCategories.map(cat => <option key={cat}>{cat}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1 px-1">Date</label>
            <input 
              type="date" 
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-4 py-4 bg-slate-50 rounded-2xl font-semibold border-none focus:ring-2 focus:ring-blue-100 outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1 px-1">Reason / Description</label>
            <textarea 
              required
              value={description}
              onChange={(e) => handleDescriptionChange(e.target.value)}
              placeholder="What was this for?"
              className="w-full px-4 py-4 bg-slate-50 rounded-2xl font-medium border-none focus:ring-2 focus:ring-blue-100 outline-none h-24"
            />
            {analyzing && <p className="text-[10px] text-blue-500 animate-pulse mt-1">Analyzing...</p>}
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col items-center justify-center space-y-4 border-dashed">
          <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center">
             <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
          </div>
          <div className="text-center">
            <h4 className="font-bold text-slate-900">Attach Receipt</h4>
            <p className="text-slate-400 text-xs">Snap a photo or upload from gallery</p>
          </div>
          <button type="button" className="text-blue-600 font-bold text-sm">Open Camera</button>
        </div>
        
        <button 
          type="submit"
          className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95 mb-10"
        >
          Submit Expense
        </button>
      </form>
    </div>
  );
};

export default ExpenseForm;
