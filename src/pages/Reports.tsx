import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportService } from '../services/api';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie
} from 'recharts';

export default function Reports() {
  const { data: summary, isLoading } = useQuery({ queryKey: ['summary'], queryFn: reportService.getSummary });

  const pieData = [
    { name: 'הכנסות', value: summary?.income || 0, color: '#3b82f6' },
    { name: 'הוצאות', value: summary?.expenses || 0, color: '#ef4444' },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500 gap-2">
        <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        טוען דוחות...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <div className="bg-white p-4 md:p-8 rounded-2xl border border-gray-100 shadow-sm">
          <h4 className="text-lg font-bold mb-8">התפלגות הכנסות מול הוצאות</h4>
          <div className="h-64 md:h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={window.innerWidth < 768 ? 40 : 60}
                  outerRadius={window.innerWidth < 768 ? 70 : 100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 md:gap-8 mt-4">
            {pieData.map((item) => (
              <div key={item.name} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-xs md:text-sm font-medium text-gray-600">{item.name}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-4 md:p-8 rounded-2xl border border-gray-100 shadow-sm">
          <h4 className="text-lg font-bold mb-8">סיכום פיננסי</h4>
          <div className="space-y-4 md:space-y-6">
            <div className="flex justify-between items-center p-3 md:p-4 bg-gray-50 rounded-xl">
              <span className="text-sm md:text-base font-medium text-gray-600">סה״כ הכנסות (ברוטו)</span>
              <span className="text-lg md:text-xl font-bold text-blue-600">₪{summary?.income.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center p-3 md:p-4 bg-gray-50 rounded-xl">
              <span className="text-sm md:text-base font-medium text-gray-600">סה״כ הוצאות</span>
              <span className="text-lg md:text-xl font-bold text-red-600">₪{summary?.expenses.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center p-3 md:p-4 bg-gray-50 rounded-xl">
              <span className="text-sm md:text-base font-medium text-gray-600">מע״מ עסקאות</span>
              <span className="text-lg md:text-xl font-bold text-orange-600">₪{summary?.incomeVat.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center p-3 md:p-4 bg-gray-50 rounded-xl">
              <span className="text-sm md:text-base font-medium text-gray-600">מע״מ תשומות</span>
              <span className="text-lg md:text-xl font-bold text-orange-400">₪{summary?.expensesVat.toLocaleString()}</span>
            </div>
            <div className="pt-6 border-t border-gray-100 flex justify-between items-center">
              <span className="text-base md:text-lg font-bold">רווח נקי</span>
              <span className="text-xl md:text-2xl font-black text-green-600">₪{summary?.profit.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
