import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { auditService } from '../services/api';
import { Clock, User, Activity, Database, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';

const ActionBadge = ({ action }: { action: string }) => {
  const colors: Record<string, string> = {
    'CREATE': 'bg-green-50 text-green-700 border-green-100',
    'UPDATE': 'bg-blue-50 text-blue-700 border-blue-100',
    'DELETE': 'bg-red-50 text-red-700 border-red-100',
    'CANCEL': 'bg-orange-50 text-orange-700 border-orange-100',
  };
  
  return (
    <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${colors[action] || 'bg-gray-50 text-gray-600 border-gray-100'}`}>
      {action}
    </span>
  );
};

export default function AuditLogs() {
  const { data: logs, isLoading } = useQuery({ queryKey: ['audit-logs'], queryFn: auditService.getAll });

  if (isLoading) return <div className="animate-pulse space-y-4">{[1,2,3,4,5].map(i => <div key={i} className="h-16 bg-gray-100 rounded-xl" />)}</div>;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-50 bg-gray-50/30">
          <div className="flex items-center gap-2 text-gray-500 text-sm font-medium">
            <AlertCircle size={16} />
            תיעוד זה הינו בלתי ניתן לשינוי ומשמש לצרכי ביקורת חוקית.
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead>
              <tr className="bg-gray-50/50 border-b border-gray-100">
                <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">זמן</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">פעולה</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">ישות</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">מזהה</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">פרטים נוספים</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {logs?.map((log: any) => (
                <tr key={log.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-gray-700">
                        {new Date(log.timestamp).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="text-[10px] text-gray-400">
                        {new Date(log.timestamp).toLocaleDateString('he-IL')}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <ActionBadge action={log.action} />
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-sm font-medium text-gray-600">
                      <Database size={14} className="text-gray-300" />
                      {log.entity_type}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm font-mono text-gray-400">
                    #{log.entity_id}
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-xs text-gray-500 max-w-xs truncate font-mono bg-gray-50 p-1.5 rounded-lg border border-gray-100">
                      {log.new_data}
                    </p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
