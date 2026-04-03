import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { documentService, customerService } from '../services/api';
import { Plus, Download, FileText, Search, Filter, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useToastStore } from '../store/useToastStore';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';

export default function Invoices() {
  const queryClient = useQueryClient();
  const { addToast } = useToastStore();
  const [searchTerm, setSearchTerm] = React.useState('');
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [confirmCancel, setConfirmCancel] = React.useState<{ isOpen: boolean; docId: number | null }>({
    isOpen: false,
    docId: null
  });
  const createMutation = useMutation({
    mutationFn: documentService.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      setIsModalOpen(false);
      addToast('המסמך הופק בהצלחה');
    },
    onError: () => addToast('שגיאה בהפקת המסמך', 'error')
  });

  const cancelMutation = useMutation({
    mutationFn: documentService.cancel,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      addToast('החשבונית בוטלה והופק זיכוי');
    },
    onError: () => addToast('שגיאה בביטול החשבונית', 'error')
  });

  const [formData, setFormData] = React.useState({
    customer_id: '',
    type: 'invoice',
    payment_method: 'transfer',
    items: [{ description: '', quantity: 1, unit_price: 0 }],
    notes: '',
    business_id: 1
  });

  const { data: docs, isLoading } = useQuery({ queryKey: ['documents'], queryFn: documentService.getAll });
  const { data: customers } = useQuery({ queryKey: ['customers'], queryFn: customerService.getAll });

  const filteredDocs = docs?.filter((doc: any) => 
    doc.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doc.number.toString().includes(searchTerm)
  );

  const handleAddItem = () => {
    setFormData({ ...formData, items: [...formData.items, { description: '', quantity: 1, unit_price: 0 }] });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customer_id) {
      addToast('אנא בחר לקוח', 'error');
      return;
    }
    if (formData.items.some(item => !item.description || item.unit_price <= 0)) {
      addToast('אנא מלא את כל פרטי הפריטים (תיאור ומחיר)', 'error');
      return;
    }
    createMutation.mutate(formData);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4">
        <div className="relative w-full sm:w-96">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input 
            type="text" 
            placeholder="חפש לפי לקוח או מספר מסמך..." 
            className="w-full pr-10 pl-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all text-sm md:text-base"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-3">
          <button className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl font-semibold text-gray-600 hover:bg-gray-50 transition-all text-sm md:text-base">
            <Filter size={18} />
            <span className="hidden xs:inline">סינון</span>
          </button>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 text-sm md:text-base"
          >
            <Plus size={18} />
            יצירת מסמך
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right min-w-[800px] lg:min-w-0">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="px-4 md:px-6 py-4 text-sm font-bold text-gray-500">מספר</th>
                <th className="px-4 md:px-6 py-4 text-sm font-bold text-gray-500">לקוח</th>
                <th className="px-4 md:px-6 py-4 text-sm font-bold text-gray-500">סוג</th>
                <th className="px-4 md:px-6 py-4 text-sm font-bold text-gray-500">תאריך</th>
                <th className="px-4 md:px-6 py-4 text-sm font-bold text-gray-500">סכום</th>
                <th className="px-4 md:px-6 py-4 text-sm font-bold text-gray-500">סטטוס</th>
                <th className="px-4 md:px-6 py-4 text-sm font-bold text-gray-500">פעולות</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                      טוען נתונים...
                    </div>
                  </td>
                </tr>
              ) : filteredDocs?.map((doc: any) => (
                <tr key={doc.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 md:px-6 py-4 font-bold text-blue-600">#{doc.number}</td>
                  <td className="px-4 md:px-6 py-4 font-medium">{doc.customer_name}</td>
                  <td className="px-4 md:px-6 py-4">
                    <span className={`px-2 py-1 rounded-lg text-[10px] md:text-xs font-bold ${
                      doc.type === 'invoice' ? 'bg-purple-50 text-purple-600' : 
                      doc.type === 'credit' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'
                    }`}>
                      {doc.type === 'invoice' ? 'חשבונית מס' : doc.type === 'credit' ? 'חשבונית זיכוי' : 'קבלה'}
                    </span>
                  </td>
                  <td className="px-4 md:px-6 py-4 text-gray-500 text-sm">{new Date(doc.issue_date).toLocaleDateString('he-IL')}</td>
                  <td className={`px-4 md:px-6 py-4 font-bold ${doc.type === 'credit' ? 'text-red-600' : ''}`}>
                    ₪{doc.total.toLocaleString()}
                  </td>
                  <td className="px-4 md:px-6 py-4">
                    <span className={`flex items-center gap-1.5 font-bold text-[10px] md:text-xs ${doc.status === 'cancelled' ? 'text-red-500' : 'text-green-600'}`}>
                      <div className={`w-1.5 h-1.5 rounded-full ${doc.status === 'cancelled' ? 'bg-red-500' : 'bg-green-600'}`} />
                      {doc.status === 'cancelled' ? 'מבוטל' : 'הופק'}
                    </span>
                  </td>
                  <td className="px-4 md:px-6 py-4">
                    <div className="flex gap-2">
                      <a 
                        href={documentService.getDownloadUrl(doc.type, doc.id)}
                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                        title="הורד PDF"
                      >
                        <Download size={18} />
                      </a>
                      {doc.type === 'invoice' && doc.status !== 'cancelled' && (
                        <button 
                          onClick={() => setConfirmCancel({ isOpen: true, docId: doc.id })}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                          title="בטל חשבונית (הפק זיכוי)"
                        >
                          <X size={18} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {!isLoading && (!filteredDocs || filteredDocs.length === 0) && (
          <EmptyState 
            icon={FileText}
            title="אין מסמכים להצגה"
            description="עדיין לא הפקת מסמכים במערכת. התחל ביצירת החשבונית הראשונה שלך."
            actionText="הפק מסמך ראשון"
            onAction={() => setIsModalOpen(true)}
          />
        )}
      </div>

      <ConfirmModal 
        isOpen={confirmCancel.isOpen}
        title="ביטול חשבונית"
        message="האם אתה בטוח שברצונך לבטל חשבונית זו? פעולה זו תפיק חשבונית זיכוי נגדית ולא ניתן יהיה לבטל אותה."
        type="danger"
        confirmText="כן, בטל והפק זיכוי"
        onConfirm={() => {
          if (confirmCancel.docId) {
            cancelMutation.mutate(confirmCancel.docId);
            setConfirmCancel({ isOpen: false, docId: null });
          }
        }}
        onCancel={() => setConfirmCancel({ isOpen: false, docId: null })}
      />

      {/* Create Modal */}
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
              className="relative bg-white w-full max-w-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col h-full sm:h-auto max-h-[100vh] sm:max-h-[90vh]"
            >
              <div className="p-4 md:p-6 border-b border-gray-100 flex justify-between items-center">
                <h3 className="text-lg md:text-xl font-bold">יצירת מסמך חדש</h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-4 md:p-8 space-y-6 overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">לקוח</label>
                    <select 
                      required
                      className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100"
                      value={formData.customer_id}
                      onChange={(e) => setFormData({...formData, customer_id: e.target.value})}
                    >
                      <option value="">בחר לקוח...</option>
                      {customers?.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">סוג מסמך</label>
                    <select 
                      className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100"
                      value={formData.type}
                      onChange={(e) => setFormData({...formData, type: e.target.value})}
                    >
                      <option value="invoice">חשבונית מס</option>
                      <option value="receipt">קבלה</option>
                    </select>
                  </div>
                </div>

                {formData.type === 'receipt' && (
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">אמצעי תשלום</label>
                    <select 
                      className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100"
                      value={formData.payment_method}
                      onChange={(e) => setFormData({...formData, payment_method: e.target.value})}
                    >
                      <option value="transfer">העברה בנקאית</option>
                      <option value="cash">מזומן</option>
                      <option value="credit_card">כרטיס אשראי</option>
                      <option value="check">צ׳ק</option>
                    </select>
                  </div>
                )}

                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <label className="text-sm font-bold text-gray-700">פריטים</label>
                    <button type="button" onClick={handleAddItem} className="text-sm font-bold text-blue-600 hover:underline">
                      + הוסף פריט
                    </button>
                  </div>
                  {formData.items.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-3 bg-gray-50 sm:bg-transparent rounded-xl sm:p-0">
                      <input 
                        placeholder="תיאור" 
                        className="col-span-1 sm:col-span-6 p-2.5 bg-white sm:bg-gray-50 border border-gray-200 rounded-xl outline-none"
                        value={item.description}
                        onChange={(e) => {
                          const newItems = [...formData.items];
                          newItems[idx].description = e.target.value;
                          setFormData({...formData, items: newItems});
                        }}
                      />
                      <div className="col-span-1 sm:col-span-6 grid grid-cols-2 gap-3">
                        <input 
                          type="number" placeholder="כמות" 
                          className="p-2.5 bg-white sm:bg-gray-50 border border-gray-200 rounded-xl outline-none"
                          value={item.quantity}
                          onChange={(e) => {
                            const newItems = [...formData.items];
                            newItems[idx].quantity = Number(e.target.value);
                            setFormData({...formData, items: newItems});
                          }}
                        />
                        <input 
                          type="number" placeholder="מחיר" 
                          className="p-2.5 bg-white sm:bg-gray-50 border border-gray-200 rounded-xl outline-none"
                          value={item.unit_price}
                          onChange={(e) => {
                            const newItems = [...formData.items];
                            newItems[idx].unit_price = Number(e.target.value);
                            setFormData({...formData, items: newItems});
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700">הערות</label>
                  <textarea 
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none h-24"
                    value={formData.notes}
                    onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  />
                </div>

                <button 
                  type="submit"
                  disabled={createMutation.isPending}
                  className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-xl shadow-blue-100 disabled:opacity-50"
                >
                  {createMutation.isPending ? 'מפיק מסמך...' : 'הפק מסמך'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
