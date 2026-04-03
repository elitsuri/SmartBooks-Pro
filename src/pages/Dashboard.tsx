import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportService, documentService } from '../services/api';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Clock,
  PieChart,
  ArrowUpRight,
  ArrowDownRight,
  FileText
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';

const StatCard = ({ title, value, icon: Icon, trend, color }: any) => (
  <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
    <div className="flex justify-between items-start mb-4">
      <div className={`p-3 rounded-xl ${color}`}>
        <Icon size={24} className="text-white" />
      </div>
      {trend && (
        <span className={`flex items-center text-xs font-bold ${trend > 0 ? 'text-green-600' : 'text-red-600'}`}>
          {trend > 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
          {Math.abs(trend)}%
        </span>
      )}
    </div>
    <p className="text-gray-500 text-sm font-medium">{title}</p>
    <h3 className="text-2xl font-bold mt-1">₪{value.toLocaleString()}</h3>
  </div>
);

export default function Dashboard() {
  const { data: summary, isLoading: isSummaryLoading } = useQuery({ queryKey: ['summary'], queryFn: reportService.getSummary });
  const { data: docs, isLoading: isDocsLoading } = useQuery({ queryKey: ['documents'], queryFn: documentService.getAll });

  const chartData = [
    { name: 'ינואר', income: 45000, expenses: 32000 },
    { name: 'פברואר', income: 52000, expenses: 35000 },
    { name: 'מרץ', income: 48000, expenses: 38000 },
    { name: 'אפריל', income: 61000, expenses: 42000 },
  ];

  if (isSummaryLoading || isDocsLoading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500 gap-2">
        <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        טוען נתונים...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="סה״כ הכנסות (חודשי)" 
          value={summary?.income || 0} 
          icon={TrendingUp} 
          trend={12} 
          color="bg-green-500" 
        />
        <StatCard 
          title="סה״כ הוצאות (חודשי)" 
          value={summary?.expenses || 0} 
          icon={TrendingDown} 
          trend={-5} 
          color="bg-red-500" 
        />
        <StatCard 
          title="מע״מ לתשלום" 
          value={(summary?.incomeVat || 0) - (summary?.expensesVat || 0)} 
          icon={Clock} 
          color="bg-orange-500" 
        />
        <StatCard 
          title="רווח נקי" 
          value={summary?.profit || 0} 
          icon={DollarSign} 
          trend={8} 
          color="bg-blue-500" 
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <button className="flex flex-col items-center justify-center gap-3 p-6 bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md hover:border-blue-100 transition-all group">
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
            <FileText size={24} />
          </div>
          <span className="font-semibold text-gray-700 group-hover:text-blue-600 transition-colors">חשבונית חדשה</span>
        </button>
        <button className="flex flex-col items-center justify-center gap-3 p-6 bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md hover:border-green-100 transition-all group">
          <div className="w-12 h-12 bg-green-50 text-green-600 rounded-full flex items-center justify-center group-hover:bg-green-600 group-hover:text-white transition-colors">
            <FileText size={24} />
          </div>
          <span className="font-semibold text-gray-700 group-hover:text-green-600 transition-colors">קבלה חדשה</span>
        </button>
        <button className="flex flex-col items-center justify-center gap-3 p-6 bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md hover:border-red-100 transition-all group">
          <div className="w-12 h-12 bg-red-50 text-red-600 rounded-full flex items-center justify-center group-hover:bg-red-600 group-hover:text-white transition-colors">
            <TrendingDown size={24} />
          </div>
          <span className="font-semibold text-gray-700 group-hover:text-red-600 transition-colors">הוסף הוצאה</span>
        </button>
        <button className="flex flex-col items-center justify-center gap-3 p-6 bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md hover:border-purple-100 transition-all group">
          <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-full flex items-center justify-center group-hover:bg-purple-600 group-hover:text-white transition-colors">
            <PieChart size={24} />
          </div>
          <span className="font-semibold text-gray-700 group-hover:text-purple-600 transition-colors">הפקת דוח</span>
        </button>
      </div>

      {/* VAT Summary Section */}
      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-orange-50 text-orange-600 rounded-xl">
            <PieChart size={24} />
          </div>
          <div>
            <h4 className="font-bold text-gray-900">סיכום מע״מ תקופתי</h4>
            <p className="text-sm text-gray-500">חישוב מע״מ עסקאות פחות מע״מ תשומות</p>
          </div>
        </div>
        <div className="flex flex-wrap md:flex-nowrap gap-6 md:gap-8 w-full md:w-auto">
          <div className="text-right flex-1 md:flex-none">
            <p className="text-xs text-gray-400 font-bold uppercase">מע״מ עסקאות (+)</p>
            <p className="text-lg font-bold text-green-600">₪{(summary?.incomeVat || 0).toLocaleString()}</p>
          </div>
          <div className="text-right flex-1 md:flex-none">
            <p className="text-xs text-gray-400 font-bold uppercase">מע״מ תשומות (-)</p>
            <p className="text-lg font-bold text-red-600">₪{(summary?.expensesVat || 0).toLocaleString()}</p>
          </div>
          <div className="text-right border-r border-gray-100 pr-6 md:pr-8 flex-1 md:flex-none">
            <p className="text-xs text-gray-400 font-bold uppercase">לתשלום / החזר</p>
            <p className="text-lg font-bold text-orange-600">₪{((summary?.incomeVat || 0) - (summary?.expensesVat || 0)).toLocaleString()}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Chart */}
        <div className="lg:col-span-2 bg-white p-4 md:p-8 rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
            <h4 className="text-lg font-bold">תזרים מזומנים</h4>
            <select className="w-full sm:w-auto bg-gray-50 border-none rounded-lg text-sm font-medium px-3 py-1.5 focus:ring-2 focus:ring-blue-100">
              <option>6 חודשים אחרונים</option>
              <option>שנה אחרונה</option>
            </select>
          </div>
          <div className="h-64 md:h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} tickFormatter={(v) => `₪${v/1000}k`} />
                <Tooltip 
                  contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                />
                <Area type="monotone" dataKey="income" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorIncome)" />
                <Area type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={3} fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Documents */}
        <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm">
          <h4 className="text-lg font-bold mb-6">מסמכים אחרונים</h4>
          <div className="space-y-4">
            {docs?.slice(0, 5).map((doc: any) => (
              <div key={doc.id} className="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer group">
                <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  <FileText size={20} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold truncate">{doc.customer_name}</p>
                  <p className="text-xs text-gray-500">#{doc.number} • {new Date(doc.issue_date).toLocaleDateString('he-IL')}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold">₪{doc.total.toLocaleString()}</p>
                  <p className="text-[10px] text-green-600 font-bold uppercase tracking-wider">שולם</p>
                </div>
              </div>
            ))}
            {!docs?.length && <p className="text-center text-gray-400 py-10">אין מסמכים להצגה</p>}
          </div>
          <button className="w-full mt-6 py-2 text-sm font-bold text-blue-600 hover:bg-blue-50 rounded-xl transition-colors">
            צפה בכל המסמכים
          </button>
        </div>
      </div>
    </div>
  );
}
