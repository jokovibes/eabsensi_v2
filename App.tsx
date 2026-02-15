
import React, { useState, useMemo, useEffect } from 'react';
import { 
  Users, 
  Clock, 
  Calendar, 
  CheckCircle, 
  AlertCircle, 
  Search, 
  BarChart2, 
  BrainCircuit,
  LayoutDashboard,
  Filter,
  RefreshCw,
  TrendingUp,
  X,
  ChevronRight,
  Info,
  User,
  MapPin,
  Tag,
  History,
  ClipboardList,
  CalendarDays,
  GraduationCap,
  FileDown,
  UserCircle2,
  PieChart as PieChartIcon
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Legend } from 'recharts';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { INITIAL_DATA, GOOGLE_SHEET_ID } from './constants';
import { AttendanceStatus, StudentAttendance, DashboardStats } from './types';
import StatCard from './components/StatCard';
import { analyzeAttendance } from './services/geminiService';
import { fetchSheetData } from './services/sheetService';

type ViewMode = 'general' | 'daily' | 'monthly';

const App: React.FC = () => {
  const [data, setData] = useState<StudentAttendance[]>(INITIAL_DATA);
  const [viewMode, setViewMode] = useState<ViewMode>('general');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]); // YYYY-MM-DD
  const [selectedMonth, setSelectedMonth] = useState<string>(new Date().toISOString().substring(0, 7)); // YYYY-MM
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [lastSync, setLastSync] = useState<string>(new Date().toLocaleTimeString());
  const [selectedStudent, setSelectedStudent] = useState<StudentAttendance | null>(null);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const freshData = await fetchSheetData();
      if (freshData && freshData.length > 0) {
        setData(freshData);
        setLastSync(new Date().toLocaleTimeString());
      }
    } catch (error) {
      console.error("Refresh failed:", error);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    handleRefresh();
  }, []);

  const normalizeSheetDate = (dateStr: string) => {
    if (!dateStr) return "";
    const parts = dateStr.split('/');
    if (parts.length === 3) {
      return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
    }
    return dateStr;
  };

  const classes = useMemo(() => {
    return Array.from(new Set(data.map(item => item.kelas))).sort();
  }, [data]);

  const totalUniqueStudents = useMemo(() => {
    return new Set(data.map(s => s.nis)).size;
  }, [data]);

  const contextData = useMemo(() => {
    let filtered = data;
    if (viewMode === 'daily' && selectedDate) {
      filtered = filtered.filter(item => normalizeSheetDate(item.tanggal) === selectedDate);
    } else if (viewMode === 'monthly' && selectedMonth) {
      filtered = filtered.filter(item => normalizeSheetDate(item.tanggal).startsWith(selectedMonth));
    }
    return filtered;
  }, [data, viewMode, selectedDate, selectedMonth]);

  const stats: DashboardStats = useMemo(() => {
    const filteredByClass = classFilter === 'all' 
      ? contextData 
      : contextData.filter(item => item.kelas === classFilter);

    return {
      total: filteredByClass.length,
      hadir: filteredByClass.filter(s => s.status === AttendanceStatus.HADIR).length,
      terlambat: filteredByClass.filter(s => s.status === AttendanceStatus.TERLAMBAT).length,
      sakit: filteredByClass.filter(s => s.status === AttendanceStatus.SAKIT).length,
      izin: filteredByClass.filter(s => s.status === AttendanceStatus.IZIN).length,
      alpa: filteredByClass.filter(s => s.status === AttendanceStatus.ALPA).length,
    };
  }, [contextData, classFilter]);

  const classComparisonData = useMemo(() => {
    const classMap: { [key: string]: any } = {};
    contextData.forEach(item => {
      if (!classMap[item.kelas]) {
        classMap[item.kelas] = { name: item.kelas, hadir: 0, terlambat: 0, alpa: 0 };
      }
      if (item.status === AttendanceStatus.HADIR) classMap[item.kelas].hadir++;
      else if (item.status === AttendanceStatus.TERLAMBAT) classMap[item.kelas].terlambat++;
      else if (item.status === AttendanceStatus.ALPA) classMap[item.kelas].alpa++;
    });
    return Object.values(classMap).sort((a, b) => a.name.localeCompare(b.name));
  }, [contextData]);

  const logTableData = useMemo(() => {
    return contextData.filter(student => {
      const matchesSearch = student.namaSiswa.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          student.nis.includes(searchTerm);
      const matchesStatus = statusFilter === 'all' || student.status === statusFilter;
      const matchesClass = classFilter === 'all' || student.kelas === classFilter;
      return matchesSearch && matchesStatus && matchesClass;
    }).sort((a, b) => {
      const dateA = new Date(normalizeSheetDate(a.tanggal)).getTime();
      const dateB = new Date(normalizeSheetDate(b.tanggal)).getTime();
      return dateB - dateA;
    });
  }, [contextData, searchTerm, statusFilter, classFilter]);

  const monthlyRecapData = useMemo(() => {
    const recap: { [key: string]: any } = {};
    contextData.forEach(item => {
      if (!recap[item.nis]) {
        recap[item.nis] = {
          nis: item.nis,
          nama: item.namaSiswa,
          kelas: item.kelas,
          hadir: 0,
          terlambat: 0,
          sakit: 0,
          izin: 0,
          alpa: 0,
          total: 0
        };
      }
      recap[item.nis].total++;
      if (item.status === AttendanceStatus.HADIR) recap[item.nis].hadir++;
      else if (item.status === AttendanceStatus.TERLAMBAT) recap[item.nis].terlambat++;
      else if (item.status === AttendanceStatus.SAKIT) recap[item.nis].sakit++;
      else if (item.status === AttendanceStatus.IZIN) recap[item.nis].izin++;
      else if (item.status === AttendanceStatus.ALPA) recap[item.nis].alpa++;
    });

    return Object.values(recap).filter((s: any) => {
      const matchesSearch = s.nama.toLowerCase().includes(searchTerm.toLowerCase()) || s.nis.includes(searchTerm);
      const matchesClass = classFilter === 'all' || s.kelas === classFilter;
      return matchesSearch && matchesClass;
    });
  }, [contextData, searchTerm, classFilter]);

  const distributionChartData = useMemo(() => [
    { name: 'Hadir', value: stats.hadir, color: '#10b981' },
    { name: 'Terlambat', value: stats.terlambat, color: '#f59e0b' },
    { name: 'Sakit', value: stats.sakit, color: '#3b82f6' },
    { name: 'Izin', value: stats.izin, color: '#8b5cf6' },
    { name: 'Alpa', value: stats.alpa, color: '#ef4444' },
  ], [stats]);

  const trendData = useMemo(() => {
    const filteredByClass = classFilter === 'all' 
      ? data 
      : data.filter(item => item.kelas === classFilter);

    const months: { [key: string]: number } = {};
    filteredByClass.forEach(item => {
      if (item.status === AttendanceStatus.TERLAMBAT) {
        const parts = item.tanggal.split('/');
        if (parts.length === 3) {
          const monthYear = `${parts[1]}/${parts[2]}`;
          months[monthYear] = (months[monthYear] || 0) + 1;
        }
      }
    });
    return Object.keys(months).sort().map(key => ({ label: key, count: months[key] }));
  }, [data, classFilter]);

  const handleAiAnalysis = async () => {
    setIsAnalyzing(true);
    const dataToAnalyze = classFilter === 'all' 
      ? contextData 
      : contextData.filter(i => i.kelas === classFilter);
    const result = await analyzeAttendance(dataToAnalyze);
    setAiAnalysis(result);
    setIsAnalyzing(false);
  };

  const handleExportPDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    
    // Header
    doc.setFontSize(18);
    doc.setTextColor(30, 41, 59); // slate-800
    const title = viewMode === 'daily' ? 'Laporan Kehadiran Harian Siswa' : 'Rekapitulasi Kehadiran Bulanan Siswa';
    doc.text(title, pageWidth / 2, 20, { align: 'center' });
    
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139); // slate-500
    const subTitle = viewMode === 'daily' 
      ? `Tanggal: ${new Date(selectedDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`
      : `Bulan: ${new Date(selectedMonth).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}`;
    doc.text(subTitle, pageWidth / 2, 28, { align: 'center' });

    // Stats Summary Table
    (doc as any).autoTable({
      startY: 35,
      head: [['Total Record', 'Hadir', 'Terlambat', 'S/I', 'Alpa']],
      body: [[stats.total, stats.hadir, stats.terlambat, stats.sakit + stats.izin, stats.alpa]],
      theme: 'grid',
      headStyles: { fillColor: [79, 70, 229], halign: 'center' }, // indigo-600
      columnStyles: { 0: { halign: 'center' }, 1: { halign: 'center' }, 2: { halign: 'center' }, 3: { halign: 'center' }, 4: { halign: 'center' } }
    });

    if (viewMode === 'daily' || viewMode === 'general') {
      const tableRows = logTableData.map(item => [
        item.tanggal,
        item.nis,
        item.namaSiswa,
        item.kelas,
        item.status,
        item.keterangan || '-'
      ]);

      (doc as any).autoTable({
        startY: (doc as any).lastAutoTable.finalY + 10,
        head: [['Tanggal', 'NIS', 'Nama Siswa', 'Kelas', 'Status', 'Keterangan']],
        body: tableRows,
        styles: { fontSize: 9 },
        headStyles: { fillColor: [30, 41, 59] }, // slate-800
        alternateRowStyles: { fillColor: [248, 250, 252] }
      });
    } else {
      const tableRows = monthlyRecapData.map((s: any) => [
        s.nis,
        s.nama,
        s.kelas,
        s.hadir,
        s.terlambat,
        s.sakit + s.izin,
        s.alpa,
        s.total
      ]);

      (doc as any).autoTable({
        startY: (doc as any).lastAutoTable.finalY + 10,
        head: [['NIS', 'Nama Siswa', 'Kelas', 'Hadir', 'Telat', 'S/I', 'Alpa', 'Total']],
        body: tableRows,
        styles: { fontSize: 9 },
        headStyles: { fillColor: [30, 41, 59] },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        columnStyles: { 3: { halign: 'center' }, 4: { halign: 'center' }, 5: { halign: 'center' }, 6: { halign: 'center' }, 7: { halign: 'center' } }
      });
    }

    // Footer
    const finalY = (doc as any).lastAutoTable.finalY || 150;
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184); // slate-400
    doc.text(`Dicetak pada: ${new Date().toLocaleString('id-ID')}`, 14, finalY + 10);
    doc.text('e-Absensi Siswa - Sistem Monitoring Kehadiran Siswa', pageWidth - 14, finalY + 10, { align: 'right' });

    doc.save(`e_Absensi_Siswa_${viewMode}_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const getStatusColor = (status: AttendanceStatus) => {
    switch(status) {
      case AttendanceStatus.HADIR: return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case AttendanceStatus.TERLAMBAT: return 'bg-amber-50 text-amber-600 border-amber-100';
      case AttendanceStatus.ALPA: return 'bg-rose-50 text-rose-600 border-rose-100';
      case AttendanceStatus.SAKIT: return 'bg-blue-50 text-blue-600 border-blue-100';
      case AttendanceStatus.IZIN: return 'bg-purple-50 text-purple-600 border-purple-100';
      default: return 'bg-slate-50 text-slate-600 border-slate-100';
    }
  };

  const getHeaderGradient = (status: AttendanceStatus) => {
    switch(status) {
      case AttendanceStatus.HADIR: return 'from-emerald-600 to-teal-700';
      case AttendanceStatus.TERLAMBAT: return 'from-amber-500 to-orange-600';
      case AttendanceStatus.ALPA: return 'from-rose-600 to-red-700';
      case AttendanceStatus.SAKIT: return 'from-blue-600 to-indigo-700';
      case AttendanceStatus.IZIN: return 'from-purple-600 to-fuchsia-700';
      default: return 'from-slate-600 to-slate-800';
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans text-slate-900">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-slate-900 text-white fixed h-full shadow-xl z-20">
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-2 font-bold text-xl">
            <div className="bg-indigo-500 p-1.5 rounded-lg">
              <LayoutDashboard size={20} />
            </div>
            <span className="tracking-tight">e-Absensi Siswa.</span>
          </div>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 mt-4">
          <button 
            onClick={() => { setViewMode('general'); setClassFilter('all'); setStatusFilter('all'); }}
            className={`flex items-center gap-3 w-full p-3 rounded-xl font-medium transition-all ${viewMode === 'general' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
          >
            <LayoutDashboard size={18} /> Ringkasan Umum
          </button>
          <div className="pt-4 pb-2 px-3">
            <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">Fitur Utama</p>
          </div>
          <button 
            onClick={() => { setViewMode('daily'); }}
            className={`flex items-center gap-3 w-full p-3 rounded-xl font-medium transition-all ${viewMode === 'daily' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
          >
            <Calendar size={18} /> Rekap Harian
          </button>
          <button 
            onClick={() => setViewMode('monthly')}
            className={`flex items-center gap-3 w-full p-3 rounded-xl font-medium transition-all ${viewMode === 'monthly' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
          >
            <ClipboardList size={18} /> Rekap Bulanan
          </button>
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="bg-slate-800 p-4 rounded-xl text-[10px]">
            <p className="text-slate-500 uppercase font-bold mb-1">Sheet ID Terhubung</p>
            <p className="text-slate-300 truncate font-mono mb-2">{GOOGLE_SHEET_ID}</p>
            <p className="text-slate-500 italic">Sinkron: {lastSync}</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 p-4 md:p-8">
        <header className="flex flex-col lg:flex-row lg:items-center justify-between mb-8 gap-6">
          <div className="flex items-center gap-4">
            <div>
              <div className="flex items-center gap-2 text-slate-400 text-sm mb-1">
                <span>Dashboard</span>
                <ChevronRight size={14} />
                <span className="text-slate-600 font-medium">
                  {viewMode === 'general' ? 'Ringkasan' : viewMode === 'daily' ? 'Harian' : 'Bulanan'}
                </span>
              </div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
                {viewMode === 'daily' && selectedDate ? `Laporan: ${new Date(selectedDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}` : 
                 viewMode === 'monthly' ? `Rekap: ${new Date(selectedMonth).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}` :
                 'Statistik Keseluruhan'}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {viewMode === 'daily' && (
              <div className="relative flex items-center bg-white border border-slate-200 rounded-xl px-3 py-1.5 shadow-sm group focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all">
                <Calendar size={16} className="text-slate-400 mr-2" />
                <input 
                  type="date" 
                  className="bg-transparent text-sm text-slate-700 outline-none cursor-pointer"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                />
              </div>
            )}

            {viewMode === 'monthly' && (
              <div className="relative flex items-center bg-white border border-slate-200 rounded-xl px-3 py-1.5 shadow-sm group focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all">
                <CalendarDays size={16} className="text-slate-400 mr-2" />
                <input 
                  type="month" 
                  className="bg-transparent text-sm text-slate-700 outline-none cursor-pointer"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                />
              </div>
            )}

            <button 
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="flex items-center gap-2 bg-white text-slate-700 border border-slate-200 px-4 py-2.5 rounded-xl font-medium shadow-sm hover:bg-slate-50 transition-all disabled:opacity-50"
            >
              <RefreshCw size={18} className={isRefreshing ? 'animate-spin' : ''} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button 
              onClick={handleExportPDF}
              className="flex items-center gap-2 bg-indigo-50 text-indigo-700 border border-indigo-200 px-4 py-2.5 rounded-xl font-medium shadow-sm hover:bg-indigo-100 transition-all"
            >
              <FileDown size={18} />
              <span className="hidden sm:inline">Ekspor PDF</span>
            </button>

            <button 
              onClick={handleAiAnalysis}
              disabled={isAnalyzing}
              className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2.5 rounded-xl font-medium shadow-lg hover:bg-slate-800 transition-all disabled:opacity-50"
            >
              <BrainCircuit size={18} />
              <span className="hidden sm:inline">Analisis AI</span>
            </button>
          </div>
        </header>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 mb-8">
          <StatCard label="Total Siswa" value={totalUniqueStudents} icon={<UserCircle2 size={24} />} colorClass="bg-slate-700" />
          <StatCard label="Total Record" value={stats.total} icon={<Users size={24} />} colorClass="bg-indigo-500" />
          <StatCard label="Hadir" value={stats.hadir} icon={<CheckCircle size={24} />} colorClass="bg-emerald-500" />
          <StatCard label="Terlambat" value={stats.terlambat} icon={<Clock size={24} />} colorClass="bg-amber-500" />
          <StatCard label="Izin/Sakit" value={stats.izin + stats.sakit} icon={<AlertCircle size={24} />} colorClass="bg-blue-500" />
          <StatCard label="Alpa" value={stats.alpa} icon={<AlertCircle size={24} />} colorClass="bg-rose-500" />
        </div>

        {/* Charts Grid - Triple Column for Analytics */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-8">
          {/* Chart 1: Distribution */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <h2 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
              <BarChart2 size={20} className="text-indigo-500" /> 
              Proporsi Kehadiran
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={distributionChartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                  <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '12px', border: 'none' }} />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={30}>
                    {distributionChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Trends */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <h2 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
              <TrendingUp size={20} className="text-amber-500" /> Tren Terlambat Bulanan
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none' }} />
                  <Bar dataKey="count" fill="#f59e0b" radius={[4, 4, 0, 0]} barSize={30} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 3: Class Comparison */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <h2 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
              <GraduationCap size={20} className="text-indigo-500" /> Perbandingan Antar Kelas
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={classComparisonData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none' }} />
                  <Legend verticalAlign="top" height={36} iconType="circle" />
                  <Bar dataKey="hadir" name="Hadir" fill="#10b981" radius={[4, 4, 0, 0]} barSize={12} />
                  <Bar dataKey="terlambat" name="Telat" fill="#f59e0b" radius={[4, 4, 0, 0]} barSize={12} />
                  <Bar dataKey="alpa" name="Alpa" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={12} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* AI Insight Section */}
        {aiAnalysis && (
          <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-xl mb-8 animate-in fade-in slide-in-from-bottom-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <BrainCircuit size={20} className="text-indigo-400" /> Wawasan Cerdas Gemini
              </h2>
              <button onClick={() => setAiAnalysis(null)} className="text-slate-400 hover:text-white transition-colors">
                <X size={18} />
              </button>
            </div>
            <div className="text-slate-300 text-sm leading-relaxed whitespace-pre-wrap font-light">
              {aiAnalysis}
            </div>
          </div>
        )}

        {/* Filters Bar */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 mb-6 flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-[200px] relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Cari Nama atau NIS Siswa..." 
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
              <select 
                className="pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 appearance-none min-w-[140px]"
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
              >
                <option value="all">Semua Kelas</option>
                {classes.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {viewMode !== 'monthly' && (
              <div className="relative">
                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                <select 
                  className="pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 appearance-none min-w-[140px]"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">Semua Status</option>
                  <option value={AttendanceStatus.HADIR}>Hadir</option>
                  <option value={AttendanceStatus.TERLAMBAT}>Terlambat</option>
                  <option value={AttendanceStatus.SAKIT}>Sakit</option>
                  <option value={AttendanceStatus.IZIN}>Izin</option>
                  <option value={AttendanceStatus.ALPA}>Alpa</option>
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Tables Section */}
        {viewMode === 'monthly' ? (
          /* Monthly Recap Table */
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden animate-in fade-in slide-in-from-bottom-6">
            <div className="p-6 border-b border-slate-50">
              <h2 className="text-lg font-bold text-slate-800">Rekapitulasi Siswa Per Bulan</h2>
              <p className="text-xs text-slate-500">Total kehadiran yang diakumulasi berdasarkan NIS dan Kelas</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/50 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                    <th className="px-6 py-4">NIS</th>
                    <th className="px-6 py-4">Nama Siswa</th>
                    <th className="px-6 py-4">Kelas</th>
                    <th className="px-6 py-4 text-center">Hadir</th>
                    <th className="px-6 py-4 text-center">Telat</th>
                    <th className="px-6 py-4 text-center">S/I</th>
                    <th className="px-6 py-4 text-center">Alpa</th>
                    <th className="px-6 py-4 text-center">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {monthlyRecapData.map((s: any) => (
                    <tr key={s.nis} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-6 py-4 text-sm font-mono text-slate-600">{s.nis}</td>
                      <td className="px-6 py-4 text-sm font-semibold text-slate-800">{s.nama}</td>
                      <td className="px-6 py-4 text-sm text-slate-500">{s.kelas}</td>
                      <td className="px-6 py-4 text-center text-emerald-600 font-bold">{s.hadir}</td>
                      <td className={`px-6 py-4 text-center font-bold ${s.terlambat > 0 ? 'text-amber-600' : 'text-slate-400'}`}>{s.terlambat}</td>
                      <td className="px-6 py-4 text-center text-blue-600 font-bold">{s.sakit + s.izin}</td>
                      <td className={`px-6 py-4 text-center font-bold ${s.alpa > 0 ? 'text-rose-600' : 'text-slate-400'}`}>{s.alpa}</td>
                      <td className="px-6 py-4 text-center text-slate-500 font-medium bg-slate-50/50">{s.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {monthlyRecapData.length === 0 && (
              <div className="p-12 text-center">
                <History size={32} className="text-slate-300 mx-auto mb-4" />
                <p className="text-slate-400 italic text-sm">Tidak ada rekap bulanan yang sesuai filter.</p>
              </div>
            )}
          </div>
        ) : (
          /* General & Daily Log Table with Highlights */
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden animate-in fade-in slide-in-from-bottom-6">
            <div className="p-6 border-b border-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  Daftar Riwayat Kehadiran
                  <span className="text-xs bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full font-medium">
                    {logTableData.length} Data
                  </span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">Baris merah menunjukkan siswa yang terlambat</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/50 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                    <th className="px-6 py-4">Tanggal</th>
                    <th className="px-6 py-4">NIS</th>
                    <th className="px-6 py-4">Nama</th>
                    <th className="px-6 py-4">Kelas</th>
                    <th className="px-6 py-4 text-center">L/P</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logTableData.map((student) => {
                    const isLate = student.status === AttendanceStatus.TERLAMBAT;
                    return (
                      <tr 
                        key={`${student.nis}-${student.tanggal}-${student.no}`} 
                        className={`transition-colors group cursor-pointer border-l-4 ${
                          isLate ? 'bg-rose-50/70 border-rose-500 hover:bg-rose-100/80' : 'border-transparent hover:bg-indigo-50/40'
                        }`}
                        onClick={() => setSelectedStudent(student)}
                      >
                        <td className="px-6 py-4 text-sm font-medium text-slate-500 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <Calendar size={14} className={isLate ? 'text-rose-400' : 'text-slate-300'} />
                            {student.tanggal}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm font-mono text-slate-600">{student.nis}</td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold transition-colors ${
                              isLate ? 'bg-rose-200 text-rose-700' : 'bg-slate-100 text-slate-600 group-hover:bg-indigo-100 group-hover:text-indigo-600'
                            }`}>
                              {student.namaSiswa.charAt(0)}
                            </div>
                            <span className={`text-sm font-semibold ${isLate ? 'text-rose-900' : 'text-slate-800'}`}>{student.namaSiswa}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-500">{student.kelas}</td>
                        <td className="px-6 py-4 text-sm text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${student.lp === 'L' ? 'text-blue-600 bg-blue-50' : 'text-pink-600 bg-pink-50'}`}>
                            {student.lp}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold inline-flex items-center gap-1.5 border ${
                            isLate ? 'bg-rose-600 text-white border-rose-700 shadow-sm' : getStatusColor(student.status)
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${
                              isLate ? 'bg-white' : 
                              student.status === AttendanceStatus.HADIR ? 'bg-emerald-500' :
                              student.status === AttendanceStatus.ALPA ? 'bg-rose-500' :
                              'bg-blue-500'
                            }`}></span>
                            {student.status}
                          </span>
                        </td>
                        <td className={`px-6 py-4 text-sm truncate max-w-[150px] ${isLate ? 'text-rose-700 italic' : 'text-slate-500'}`} title={student.keterangan}>
                          {student.keterangan || "-"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {logTableData.length === 0 && (
              <div className="p-12 text-center">
                <History size={32} className="text-slate-300 mx-auto mb-4" />
                <p className="text-slate-400 italic text-sm">Tidak ada riwayat kehadiran yang sesuai filter.</p>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Student Detail Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            {/* Modal Header Adaptif */}
            <div className={`relative h-40 bg-gradient-to-br ${getHeaderGradient(selectedStudent.status)} p-8 flex items-end`}>
              <button 
                onClick={() => setSelectedStudent(null)}
                className="absolute top-6 right-6 p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all hover:rotate-90"
              >
                <X size={20} />
              </button>
              
              <div className="flex items-center gap-5 translate-y-12">
                {/* Foto Profil / Avatar Dinamis */}
                <div className="w-24 h-24 bg-white rounded-3xl shadow-xl border-[5px] border-white overflow-hidden flex items-center justify-center group">
                  <img 
                    src={`https://ui-avatars.com/api/?name=${encodeURIComponent(selectedStudent.namaSiswa)}&background=random&size=128&bold=true`} 
                    alt={selectedStudent.namaSiswa}
                    className="w-full h-full object-cover transition-transform group-hover:scale-110"
                    onError={(e) => {
                       (e.target as HTMLImageElement).src = 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y';
                    }}
                  />
                </div>
                <div className="mb-4">
                  <h2 className="text-2xl font-bold text-white drop-shadow-sm leading-tight">{selectedStudent.namaSiswa}</h2>
                  <div className="flex items-center gap-2 text-white/90 text-sm font-medium mt-1">
                    <span className="bg-white/20 px-2 py-0.5 rounded-lg">NIS: {selectedStudent.nis}</span>
                    <span className="bg-white/20 px-2 py-0.5 rounded-lg">{selectedStudent.kelas}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Content */}
            <div className="pt-16 p-8 pb-10">
              <div className="grid grid-cols-2 gap-4 mb-8">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center gap-3">
                  <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-400 shadow-sm border border-slate-50">
                    <User size={20} />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Jenis Kelamin</p>
                    <p className="text-sm font-bold text-slate-700">{selectedStudent.lp === 'L' ? 'Laki-laki' : 'Perempuan'}</p>
                  </div>
                </div>
                
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center gap-3">
                  <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-400 shadow-sm border border-slate-50">
                    <Calendar size={20} />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Tanggal</p>
                    <p className="text-sm font-bold text-slate-700">{selectedStudent.tanggal}</p>
                  </div>
                </div>

                <div className="col-span-2 bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center justify-between">
                   <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-400 shadow-sm border border-slate-50">
                        <CheckCircle size={20} />
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Status Kehadiran</p>
                        <p className="text-sm font-bold text-slate-700">{selectedStudent.status}</p>
                      </div>
                   </div>
                   <div className={`px-4 py-1.5 rounded-xl border text-xs font-bold ${getStatusColor(selectedStudent.status)}`}>
                      Indikator Sistem
                   </div>
                </div>
              </div>

              {/* Keterangan / Catatan */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 px-1">
                  <Tag size={16} className="text-indigo-500" />
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Keterangan / Alasan</p>
                </div>
                <div className={`p-6 rounded-3xl border-l-4 shadow-sm italic text-sm leading-relaxed ${
                  selectedStudent.status === AttendanceStatus.TERLAMBAT 
                    ? 'bg-rose-50 border-rose-500 text-rose-900' 
                    : 'bg-indigo-50 border-indigo-500 text-indigo-900'
                }`}>
                  {selectedStudent.keterangan ? `"${selectedStudent.keterangan}"` : "Tidak ada keterangan atau alasan tambahan yang dilaporkan untuk data ini."}
                </div>
              </div>

              <div className="mt-10 flex gap-3">
                <button 
                  onClick={() => setSelectedStudent(null)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-4 rounded-2xl transition-all active:scale-95"
                >
                  Tutup
                </button>
                <button 
                  onClick={() => {
                    alert(`Mencetak detail ${selectedStudent.namaSiswa}...`);
                  }}
                  className="flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold py-4 px-6 rounded-2xl transition-all active:scale-95"
                >
                  <FileDown size={20} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;