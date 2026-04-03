import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { businessService } from '../services/api';
import { Save, Building, Hash, MapPin, Mail, Phone, Percent } from 'lucide-react';
import { motion } from 'motion/react';

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const { data: business, isLoading } = useQuery({ queryKey: ['business'], queryFn: businessService.get });

  const updateMutation = useMutation({
    mutationFn: businessService.update,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business'] });
      alert('ההגדרות עודכנו בהצלחה');
    }
  });

  const [formData, setFormData] = React.useState({
    name: '',
    tax_id: '',
    address: '',
    email: '',
    phone: '',
    vat_rate: 17
  });

  React.useEffect(() => {
    if (business) {
      setFormData({
        name: business.name,
        tax_id: business.tax_id,
        address: business.address || '',
        email: business.email || '',
        phone: business.phone || '',
        vat_rate: business.vat_rate
      });
    }
  }, [business]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate(formData);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500 gap-2">
        <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        טוען הגדרות...
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-8">
      <div className="bg-white p-4 md:p-8 rounded-3xl border border-gray-100 shadow-sm">
        <div className="flex items-center gap-4 mb-8">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl">
            <Building size={24} />
          </div>
          <div>
            <h3 className="text-lg md:text-xl font-bold">פרטי העסק</h3>
            <p className="text-xs md:text-sm text-gray-500">נהל את המידע הרשמי שיופיע על גבי המסמכים</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
              <Building size={16} className="text-gray-400" />
              שם העסק
            </label>
            <input 
              required
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100 text-sm md:text-base"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
              <Hash size={16} className="text-gray-400" />
              ח.פ / עוסק מורשה
            </label>
            <input 
              required
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100 text-sm md:text-base"
              value={formData.tax_id}
              onChange={(e) => setFormData({...formData, tax_id: e.target.value})}
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
              <MapPin size={16} className="text-gray-400" />
              כתובת מלאה
            </label>
            <input 
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100 text-sm md:text-base"
              value={formData.address}
              onChange={(e) => setFormData({...formData, address: e.target.value})}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
              <Mail size={16} className="text-gray-400" />
              אימייל ליצירת קשר
            </label>
            <input 
              type="email"
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100 text-sm md:text-base"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
              <Phone size={16} className="text-gray-400" />
              טלפון
            </label>
            <input 
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100 text-sm md:text-base"
              value={formData.phone}
              onChange={(e) => setFormData({...formData, phone: e.target.value})}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
              <Percent size={16} className="text-gray-400" />
              שיעור מע״מ (%)
            </label>
            <input 
              type="number"
              step="0.1"
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100 text-sm md:text-base"
              value={formData.vat_rate}
              onChange={(e) => setFormData({...formData, vat_rate: Number(e.target.value)})}
            />
          </div>

          <div className="md:col-span-2 pt-6">
            <button 
              type="submit"
              disabled={updateMutation.isPending}
              className="flex items-center justify-center gap-2 w-full md:w-auto px-10 py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-xl shadow-blue-100 disabled:opacity-50 text-sm md:text-base"
            >
              <Save size={20} />
              {updateMutation.isPending ? 'שומר שינויים...' : 'שמור הגדרות'}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-orange-50 border border-orange-100 p-4 md:p-6 rounded-2xl">
        <h4 className="text-orange-800 font-bold mb-2 text-sm md:text-base">שים לב</h4>
        <p className="text-orange-700 text-xs md:text-sm leading-relaxed">
          שינוי פרטי העסק ישפיע על כל המסמכים שיופקו מרגע זה ואילך. 
          מסמכים שהופקו בעבר ישמרו את המידע שהיה קיים בזמן הפקתם (Immutable History).
        </p>
      </div>
    </div>
  );
}
