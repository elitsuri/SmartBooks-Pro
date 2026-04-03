import React from 'react';
import { motion } from 'motion/react';
import { 
  LayoutDashboard, 
  FileText, 
  Users, 
  TrendingDown, 
  PieChart, 
  Clock,
  Settings,
  ChevronLeft,
  LogOut,
  PlusCircle,
  Menu,
  X as CloseIcon
} from 'lucide-react';
import { useAppStore } from './store/useAppStore';
import Dashboard from './pages/Dashboard';
import Invoices from './pages/Invoices';
import Customers from './pages/Customers';
import Expenses from './pages/Expenses';
import Reports from './pages/Reports';
import SettingsPage from './pages/Settings';
import AuditLogs from './pages/AuditLogs';
import ToastContainer from './components/ToastContainer';

const SidebarItem = ({ icon: Icon, label, active, onClick }: any) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
      active 
        ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' 
        : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
    }`}
  >
    <Icon size={20} />
    <span className="font-medium">{label}</span>
  </button>
);

export default function App() {
  const [activeTab, setActiveTab] = React.useState('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const { user, business, setUser, setBusiness, setIsLoading } = useAppStore();

  React.useEffect(() => {
    document.documentElement.dir = 'rtl';
    const init = async () => {
      try {
        const { user, business } = await fetch('/api/me').then(res => res.json());
        setUser(user);
        setBusiness(business);
      } catch (e) {
        console.error('Failed to load user', e);
      } finally {
        setIsLoading(false);
      }
    };
    init();
  }, []);

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard />;
      case 'invoices': return <Invoices />;
      case 'customers': return <Customers />;
      case 'expenses': return <Expenses />;
      case 'reports': return <Reports />;
      case 'settings': return <SettingsPage />;
      case 'audit': return <AuditLogs />;
      default: return <Dashboard />;
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'בוקר טוב';
    if (hour < 18) return 'צהריים טובים';
    return 'ערב טוב';
  };

  return (
    <div className="flex h-screen bg-gray-50 font-sans text-gray-900 overflow-hidden">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex w-72 bg-white border-l border-gray-200 flex-col p-6">
        <div className="flex items-center gap-3 mb-10 px-2">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-xl">
            S
          </div>
          <h1 className="text-xl font-bold tracking-tight text-gray-900">SmartBooks Pro</h1>
        </div>

        <nav className="flex-1 space-y-2">
          <SidebarItem 
            icon={LayoutDashboard} 
            label="לוח בקרה" 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
          />
          <SidebarItem 
            icon={FileText} 
            label="חשבוניות וקבלות" 
            active={activeTab === 'invoices'} 
            onClick={() => setActiveTab('invoices')} 
          />
          <SidebarItem 
            icon={Users} 
            label="לקוחות" 
            active={activeTab === 'customers'} 
            onClick={() => setActiveTab('customers')} 
          />
          <SidebarItem 
            icon={TrendingDown} 
            label="הוצאות" 
            active={activeTab === 'expenses'} 
            onClick={() => setActiveTab('expenses')} 
          />
          <SidebarItem 
            icon={PieChart} 
            label="דוחות" 
            active={activeTab === 'reports'} 
            onClick={() => setActiveTab('reports')} 
          />
          <SidebarItem 
            icon={Settings} 
            label="הגדרות עסק" 
            active={activeTab === 'settings'} 
            onClick={() => setActiveTab('settings')} 
          />
          <SidebarItem 
            icon={Clock} 
            label="לוג פעולות" 
            active={activeTab === 'audit'} 
            onClick={() => setActiveTab('audit')} 
          />
        </nav>

        <div className="mt-auto pt-6 border-t border-gray-100">
          <div className="flex items-center gap-3 px-2 mb-6">
            <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center text-gray-600 font-medium">
              {user?.name?.[0]}
            </div>
            <div>
              <p className="text-sm font-semibold">{user?.name}</p>
              <p className="text-xs text-gray-500">{business?.name}</p>
            </div>
          </div>
          <SidebarItem icon={LogOut} label="התנתק" />
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      <motion.div
        initial={false}
        animate={{ opacity: isMobileMenuOpen ? 1 : 0, pointerEvents: isMobileMenuOpen ? 'auto' : 'none' }}
        className="fixed inset-0 bg-black/50 z-40 lg:hidden"
        onClick={() => setIsMobileMenuOpen(false)}
      />

      {/* Mobile Sidebar */}
      <motion.aside
        initial={false}
        animate={{ x: isMobileMenuOpen ? 0 : '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="fixed top-0 right-0 bottom-0 w-72 bg-white z-50 p-6 flex flex-col lg:hidden"
      >
        <div className="flex items-center justify-between mb-10 px-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-xl">
              S
            </div>
            <h1 className="text-xl font-bold tracking-tight text-gray-900">SmartBooks Pro</h1>
          </div>
          <button onClick={() => setIsMobileMenuOpen(false)} className="p-2 text-gray-500">
            <CloseIcon size={24} />
          </button>
        </div>

        <nav className="flex-1 space-y-2">
          <SidebarItem 
            icon={LayoutDashboard} 
            label="לוח בקרה" 
            active={activeTab === 'dashboard'} 
            onClick={() => { setActiveTab('dashboard'); setIsMobileMenuOpen(false); }} 
          />
          <SidebarItem 
            icon={FileText} 
            label="חשבוניות וקבלות" 
            active={activeTab === 'invoices'} 
            onClick={() => { setActiveTab('invoices'); setIsMobileMenuOpen(false); }} 
          />
          <SidebarItem 
            icon={Users} 
            label="לקוחות" 
            active={activeTab === 'customers'} 
            onClick={() => { setActiveTab('customers'); setIsMobileMenuOpen(false); }} 
          />
          <SidebarItem 
            icon={TrendingDown} 
            label="הוצאות" 
            active={activeTab === 'expenses'} 
            onClick={() => { setActiveTab('expenses'); setIsMobileMenuOpen(false); }} 
          />
          <SidebarItem 
            icon={PieChart} 
            label="דוחות" 
            active={activeTab === 'reports'} 
            onClick={() => { setActiveTab('reports'); setIsMobileMenuOpen(false); }} 
          />
          <SidebarItem 
            icon={Settings} 
            label="הגדרות עסק" 
            active={activeTab === 'settings'} 
            onClick={() => { setActiveTab('settings'); setIsMobileMenuOpen(false); }} 
          />
          <SidebarItem 
            icon={Clock} 
            label="לוג פעולות" 
            active={activeTab === 'audit'} 
            onClick={() => { setActiveTab('audit'); setIsMobileMenuOpen(false); }} 
          />
        </nav>

        <div className="mt-auto pt-6 border-t border-gray-100">
          <SidebarItem icon={LogOut} label="התנתק" />
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4 md:p-10">
        <ToastContainer />
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8 md:mb-10">
          <div className="flex items-center gap-4 w-full md:w-auto">
            <button 
              onClick={() => setIsMobileMenuOpen(true)}
              className="p-2 -mr-2 text-gray-500 lg:hidden"
            >
              <Menu size={24} />
            </button>
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-gray-900">
                {activeTab === 'dashboard' && `${getGreeting()}, ${user?.name || ''}`}
                {activeTab === 'invoices' && 'חשבוניות וקבלות'}
                {activeTab === 'customers' && 'ניהול לקוחות'}
                {activeTab === 'expenses' && 'ניהול הוצאות'}
                {activeTab === 'reports' && 'דוחות פיננסיים'}
                {activeTab === 'settings' && 'הגדרות עסק'}
                {activeTab === 'audit' && 'תיעוד פעולות (Audit Trail)'}
              </h2>
              <p className="text-gray-500 mt-1 text-sm md:text-base">
                {new Date().toLocaleDateString('he-IL', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>
          </div>
          
          <div className="flex gap-4 w-full md:w-auto">
            <button 
              onClick={() => setActiveTab('invoices')}
              className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl font-semibold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-100"
            >
              <PlusCircle size={20} />
              מסמך חדש
            </button>
          </div>
        </header>

        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          {renderContent()}
        </motion.div>
      </main>
    </div>
  );
}
