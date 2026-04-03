import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { expenseService } from '../services/api';
import { Plus, TrendingDown, Calendar, Tag, Search, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function Expenses() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const { data: expenses, isLoading } = useQuery({ queryKey: ['expenses'], queryFn: expenseService.getAll });

  const createMutation = useMutation({
    mutationFn: expenseService.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      setIsModalOpen(false);
    }
  });

  const [formData, setFormData] = React.useState({
    description: '',
    amount: 0,
    vat_amount: 0,
    date: new Date().toISOString().split('T')[0],
    category: 'כללי',
    business_id: 1
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4">
        <div className="relative w-full sm:w-96">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input 
            type="text" 
            placeholder="חפש הוצאה..." 
            className="w-full pr-10 pl-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all"
          />
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 transition-all shadow-lg shadow-red-100"
        >
          <Plus size={18} />
          הוצאה חדשה
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right min-w-[600px] lg:min-w-0">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="px-4 md:px-6 py-4 text-sm font-bold text-gray-500">תיאור</th>
                <th className="px-4 md:px-6 py-4 text-sm font-bold text-gray-500">קטגוריה</th>
                <th className="px-4 md:px-6 py-4 text-sm font-bold text-gray-500">תאריך</th>
                <th className="px-4 md:px-6 py-4 text-sm font-bold text-gray-500">מע״מ</th>
                <th className="px-4 md:px-6 py-4 text-sm font-bold text-gray-500">סה״כ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-5 h-5 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
                      טוען נתונים...
                    </div>
                  </td>
                </tr>
              ) : expenses?.map((expense: any) => (
                <tr key={expense.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 md:px-6 py-4 font-medium">{expense.description}</td>
                  <td className="px-4 md:px-6 py-4">
                    <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded-lg text-xs font-bold">
                      {expense.category}
                    </span>
                  </td>
                  <td className="px-4 md:px-6 py-4 text-gray-500">{new Date(expense.date).toLocaleDateString('he-IL')}</td>
                  <td className="px-4 md:px-6 py-4 text-gray-500">₪{expense.vat_amount.toLocaleString()}</td>
                  <td className="px-4 md:px-6 py-4 font-bold text-red-600">₪{expense.amount.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {!isLoading && (!expenses || expenses.length === 0) && (
          <div className="p-12 text-center flex flex-col items-center">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4 text-gray-400">
              <TrendingDown size={32} />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">אין הוצאות להצגה</h3>
            <p className="text-gray-500 max-w-sm mx-auto mb-6">
              עדיין לא הוספת הוצאות למערכת. הוסף את ההוצאה הראשונה שלך כדי להתחיל לעקוב אחר תזרים המזומנים.
            </p>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="px-6 py-3 bg-white border border-gray-200 text-gray-700 rounded-xl font-bold hover:bg-gray-50 transition-colors"
            >
              הוסף הוצאה ראשונה
            </button>
          </div>
        )}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-black/20 backdrop-blur-sm" 
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="relative bg-white w-full max-w-md sm:rounded-3xl shadow-2xl overflow-hidden h-full sm:h-auto max-h-[100vh] sm:max-h-[90vh] flex flex-col"
            >
              <div className="p-4 md:p-6 border-b border-gray-100 flex justify-between items-center">
                <h3 className="text-lg md:text-xl font-bold">הוספת הוצאה חדשה</h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-4 md:p-8 space-y-4 overflow-y-auto">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700">תיאור ההוצאה</label>
                  <input 
                    required
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100"
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">סכום כולל</label>
                    <input 
                      type="number"
                      required
                      className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100"
                      value={formData.amount}
                      onChange={(e) => {
                        const amount = Number(e.target.value);
                        setFormData({...formData, amount, vat_amount: amount * 0.17 / 1.17});
                      }}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">מתוכו מע״מ</label>
                    <input 
                      type="number"
                      className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100"
                      value={formData.vat_amount.toFixed(2)}
                      readOnly
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700">תאריך</label>
                  <input 
                    type="date"
                    required
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100"
                    value={formData.date}
                    onChange={(e) => setFormData({...formData, date: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700">קטגוריה</label>
                  <select 
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100"
                    value={formData.category}
                    onChange={(e) => setFormData({...formData, category: e.target.value})}
                  >
                    <option value="כללי">כללי</option>
                    <option value="שיווק">שיווק</option>
                    <option value="ציוד">ציוד</option>
                    <option value="שכירות">שכירות</option>
                    <option value="רכב">רכב</option>
                  </select>
                </div>

                <button 
                  type="submit"
                  disabled={createMutation.isPending}
                  className="w-full py-4 bg-red-600 text-white rounded-2xl font-bold hover:bg-red-700 transition-all shadow-xl shadow-red-100 disabled:opacity-50"
                >
                  {createMutation.isPending ? 'שומר...' : 'שמור הוצאה'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
