
import React, { useState } from 'react';

interface CashRequestFormProps {
  onBack: () => void;
}

const CURRENCIES = [
  { code: 'USD', symbol: '$', name: 'Dollar Américain' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'CDF', symbol: 'FC', name: 'Franc Congolais' },
  { code: 'CFA', symbol: 'CFA', name: 'Franc CFA' },
  { code: 'GBP', symbol: '£', name: 'Livre Sterling' },
  { code: 'JPY', symbol: '¥', name: 'Yen Japonais' },
];

const CashRequestForm: React.FC<CashRequestFormProps> = ({ onBack }) => {
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState(CURRENCIES[2]); // Par défaut CDF
  const [reason, setReason] = useState('');
  const [project, setProject] = useState('Opérations Générales');
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    alert(`Demande de ${amount} ${currency.code} soumise avec succès !`);
    onBack();
  };

  const selectCurrency = (curr: typeof CURRENCIES[0]) => {
    setCurrency(curr);
    setIsPickerOpen(false);
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 relative overflow-hidden">
      {/* Header */}
      <div className="bg-white px-6 pt-12 pb-4 flex items-center justify-between border-b border-slate-100 z-10">
        <button onClick={onBack} className="p-2 -ml-2 text-slate-600 active:bg-slate-50 rounded-full transition-colors">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"/></svg>
        </button>
        <h2 className="text-lg font-bold text-slate-900">Demande de Fonds</h2>
        <div className="w-10"></div>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
        {/* Main Amount Card */}
        <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-8 rounded-[32px] text-white relative overflow-hidden shadow-2xl shadow-blue-200">
          <div className="flex justify-between items-center mb-6 relative z-10">
            <span className="text-blue-100 text-[10px] font-black uppercase tracking-[0.2em]">Montant à solliciter</span>
            
            {/* Currency Selector Trigger */}
            <button 
              type="button"
              onClick={() => setIsPickerOpen(true)}
              className="bg-white/10 hover:bg-white/20 active:scale-95 transition-all border border-white/20 text-sm font-bold py-2 px-4 rounded-2xl flex items-center space-x-2 backdrop-blur-md"
            >
              <span className="text-blue-200 font-medium">{currency.symbol}</span>
              <span className="font-black">{currency.code}</span>
              <svg className="w-4 h-4 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7"/></svg>
            </button>
          </div>
          
          <div className="flex items-baseline relative z-10">
            <input 
              type="number"
              required
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className="bg-transparent border-none text-6xl font-black text-white placeholder:text-blue-300/50 outline-none w-full p-0"
            />
          </div>
          
          {/* Decorative shapes */}
          <div className="absolute -top-12 -right-12 w-48 h-48 bg-white/5 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-indigo-400/20 rounded-full blur-2xl"></div>
        </div>

        {/* Fields */}
        <div className="space-y-5">
          <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-3 px-1 tracking-widest">Motif de la demande</label>
            <textarea 
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Détaillez ici les besoins (ex: Frais de mission, achat fournitures...)"
              className="w-full bg-slate-50 border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-blue-100 outline-none h-28 transition-all resize-none"
            />
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-3 px-1 tracking-widest">Département / Projet</label>
            <div className="relative">
              <select 
                value={project}
                onChange={(e) => setProject(e.target.value)}
                className="w-full px-4 py-4 bg-slate-50 border-none rounded-2xl font-bold text-slate-800 outline-none appearance-none transition-all focus:ring-2 focus:ring-blue-100"
              >
                <option>Opérations Générales</option>
                <option>Ventes & Marketing</option>
                <option>Ressources Humaines</option>
                <option>Informatique / IT</option>
                <option>Logistique</option>
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7"/></svg>
              </div>
            </div>
          </div>
        </div>

        {/* Info Box */}
        <div className="bg-indigo-50 border border-indigo-100 p-5 rounded-3xl flex items-start space-x-3">
          <div className="w-8 h-8 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center shrink-0">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
          </div>
          <p className="text-xs text-indigo-900/70 leading-relaxed font-medium">
            Votre demande sera transmise instantanément à votre responsable. Un justificatif pourra être demandé ultérieurement.
          </p>
        </div>

        <button 
          type="submit"
          className="w-full py-5 bg-blue-600 text-white rounded-3xl font-bold shadow-xl shadow-blue-100 active:bg-blue-700 active:scale-[0.98] transition-all"
        >
          Soumettre la Demande
        </button>
      </form>

      {/* Modern Bottom Sheet for Currency Picker */}
      {isPickerOpen && (
        <div className="fixed inset-0 z-[100] flex flex-col justify-end">
          {/* Overlay flouté */}
          <div 
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300"
            onClick={() => setIsPickerOpen(false)}
          ></div>
          
          {/* Sheet Container */}
          <div className="bg-white rounded-t-[40px] p-8 relative z-10 animate-in slide-in-from-bottom duration-300 shadow-2xl">
            {/* Handle bar */}
            <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-8"></div>
            
            <h3 className="text-center text-xl font-black text-slate-900 mb-8">Choisir la devise</h3>
            
            {/* Scrollable list area */}
            <div 
              className="space-y-3 overflow-y-auto max-h-[50vh] pr-1 overscroll-contain"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {CURRENCIES.map((curr) => (
                <button
                  key={curr.code}
                  type="button"
                  onClick={() => selectCurrency(curr)}
                  className={`w-full flex items-center justify-between p-5 rounded-3xl transition-all ${
                    currency.code === curr.code 
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-100' 
                      : 'bg-slate-50 text-slate-700 active:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center space-x-5">
                    <span className={`w-12 h-12 flex items-center justify-center rounded-2xl font-bold text-xl ${
                      currency.code === curr.code ? 'bg-white/20 text-white' : 'bg-white text-slate-900 shadow-sm'
                    }`}>
                      {curr.symbol}
                    </span>
                    <div className="text-left">
                      <p className="font-black text-base">{curr.code}</p>
                      <p className={`text-xs ${currency.code === curr.code ? 'text-blue-100' : 'text-slate-400 font-medium'}`}>
                        {curr.name}
                      </p>
                    </div>
                  </div>
                  {currency.code === curr.code && (
                    <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"/>
                      </svg>
                    </div>
                  )}
                </button>
              ))}
            </div>

            <button 
              type="button"
              onClick={() => setIsPickerOpen(false)}
              className="w-full mt-8 py-4 text-slate-400 font-bold hover:text-slate-600 transition-colors"
            >
              Fermer
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CashRequestForm;
