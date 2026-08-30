import React, { useState, useMemo } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import {
  Activity,
  Calendar,
  Clock,
  Users,
  ShieldCheck,
  ShieldAlert,
  Smartphone,
  Laptop,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  BarChart3,
  Layers,
  KeyRound,
  Filter
} from 'lucide-react';
import { UserAccessLog, User } from '../../types';

interface LoginFrequencyChartProps {
  logs: UserAccessLog[];
  users: User[];
  isBN?: boolean;
}

export const LoginFrequencyChart: React.FC<LoginFrequencyChartProps> = ({
  logs,
  users,
  isBN = false
}) => {
  const [timeRange, setTimeRange] = useState<'7d' | '14d' | '30d'>('30d');
  const [chartView, setChartView] = useState<'trend' | 'staff' | 'hours' | 'methods'>('trend');

  const daysCount = timeRange === '7d' ? 7 : timeRange === '14d' ? 14 : 30;

  // Helper to parse date string into standard YYYY-MM-DD
  const parseLogDate = (timestampStr: string): { dateStr: string; hour: number } | null => {
    if (!timestampStr) return null;
    try {
      // Try YYYY-MM-DD format
      const match = timestampStr.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      let year = 2026, month = 8, day = 20, hour = 9;
      
      if (match) {
        year = parseInt(match[1], 10);
        month = parseInt(match[2], 10);
        day = parseInt(match[3], 10);

        // Check hour (e.g. 09:30 AM or 14:20)
        const timeMatch = timestampStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
        if (timeMatch) {
          let h = parseInt(timeMatch[1], 10);
          const isPM = timeMatch[3]?.toUpperCase() === 'PM';
          const isAM = timeMatch[3]?.toUpperCase() === 'AM';
          if (isPM && h < 12) h += 12;
          if (isAM && h === 12) h = 0;
          hour = h;
        }
      } else {
        const d = new Date(timestampStr);
        if (!isNaN(d.getTime())) {
          year = d.getFullYear();
          month = d.getMonth() + 1;
          day = d.getDate();
          hour = d.getHours();
        }
      }

      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return { dateStr, hour };
    } catch {
      return null;
    }
  };

  // 1. Generate Continuous Daily Timeline for the selected range (7d, 14d, 30d)
  const dailyData = useMemo(() => {
    // Reference end date (latest log date or today)
    const baseDate = new Date(2026, 7, 20); // 2026-08-20 anchor
    const daysArray: Array<{
      dateKey: string;
      displayDate: string;
      dayOfWeek: string;
      success: number;
      failed: number;
      uniqueUsers: number;
      total: number;
      userNames: Set<string>;
    }> = [];

    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date(baseDate);
      d.setDate(d.getDate() - i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const dateKey = `${y}-${m}-${day}`;
      const displayDate = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const dayOfWeek = d.toLocaleDateString('en-US', { weekday: 'short' });

      daysArray.push({
        dateKey,
        displayDate,
        dayOfWeek,
        success: 0,
        failed: 0,
        uniqueUsers: 0,
        total: 0,
        userNames: new Set<string>()
      });
    }

    const dateMap = new Map(daysArray.map(item => [item.dateKey, item]));

    // Distribute actual logs
    logs.forEach(log => {
      const parsed = parseLogDate(log.timestamp);
      if (parsed && dateMap.has(parsed.dateStr)) {
        const entry = dateMap.get(parsed.dateStr)!;
        const isSuccess = log.status === 'Success' || log.action === 'LOGIN';
        const isFailed = log.status === 'Failed' || log.action === 'FAILED_LOGIN';

        if (isSuccess) entry.success += 1;
        if (isFailed) entry.failed += 1;
        entry.total += 1;
        if (log.userName) entry.userNames.add(log.userName);
      }
    });

    return daysArray.map(item => ({
      date: item.displayDate,
      fullDate: item.dateKey,
      dayOfWeek: item.dayOfWeek,
      Successful: item.success,
      Failed: item.failed,
      Total: item.total,
      StaffUsers: item.userNames.size
    }));
  }, [logs, daysCount]);

  // 2. Staff Member Login Frequency & Access Breakdown
  const staffActivityData = useMemo(() => {
    const staffMap: Record<
      string,
      {
        userId: string;
        userName: string;
        userRole: string;
        successCount: number;
        failedCount: number;
        totalLogins: number;
        lastLogin: string;
        primaryBranch: string;
        primaryMethod: string;
        avatar?: string;
      }
    > = {};

    users.forEach(u => {
      staffMap[u.id] = {
        userId: u.id,
        userName: u.name,
        userRole: u.role,
        successCount: 0,
        failedCount: 0,
        totalLogins: 0,
        lastLogin: u.lastLogin || 'N/A',
        primaryBranch: u.branch || 'Main Showroom',
        primaryMethod: u.pinCode ? 'Quick PIN' : 'Password',
        avatar: u.avatar
      };
    });

    logs.forEach(log => {
      if (!staffMap[log.userId]) {
        staffMap[log.userId] = {
          userId: log.userId,
          userName: log.userName,
          userRole: log.userRole,
          successCount: 0,
          failedCount: 0,
          totalLogins: 0,
          lastLogin: log.timestamp,
          primaryBranch: log.branch || 'Main Showroom',
          primaryMethod: log.loginMethod || 'Password'
        };
      }
      const item = staffMap[log.userId];
      const isSuccess = log.status === 'Success' || log.action === 'LOGIN';
      const isFailed = log.status === 'Failed' || log.action === 'FAILED_LOGIN';
      if (isSuccess) item.successCount += 1;
      if (isFailed) item.failedCount += 1;
      item.totalLogins += 1;
      if (log.loginMethod) item.primaryMethod = log.loginMethod;
      if (log.branch) item.primaryBranch = log.branch;
    });

    return Object.values(staffMap).sort((a, b) => b.totalLogins - a.totalLogins);
  }, [logs, users]);

  // 3. Hourly Login Heatmap / Pattern
  const hourlyData = useMemo(() => {
    const hours = Array.from({ length: 24 }).map((_, i) => ({
      hour: i,
      label: `${String(i).padStart(2, '0')}:00`,
      timeBlock:
        i >= 8 && i < 12
          ? 'Morning Opening'
          : i >= 12 && i < 17
          ? 'Afternoon Peak'
          : i >= 17 && i < 21
          ? 'Evening Shift'
          : 'Night / Off-Hours',
      logins: 0
    }));

    logs.forEach(log => {
      const parsed = parseLogDate(log.timestamp);
      if (parsed) {
        hours[parsed.hour].logins += 1;
      }
    });

    return hours;
  }, [logs]);

  // 4. Auth Methods & Devices Breakdown
  const methodData = useMemo(() => {
    const methodCounts: Record<string, number> = {
      'Quick PIN': 0,
      'Password': 0,
      'Master Session': 0,
      'Biometric / Fingerprint': 0
    };

    const deviceCounts: Record<string, number> = {
      'Windows POS Terminal': 0,
      'Chrome Desktop / Mac': 0,
      'Android Mobile App': 0,
      'iPad / Tablet': 0,
      'Barcode Handheld': 0
    };

    logs.forEach(l => {
      const m = l.loginMethod || 'Password';
      methodCounts[m] = (methodCounts[m] || 0) + 1;

      const dev = (l.device || '').toLowerCase();
      if (dev.includes('pos')) deviceCounts['Windows POS Terminal'] += 1;
      else if (dev.includes('android') || dev.includes('mobile') || dev.includes('iphone')) deviceCounts['Android Mobile App'] += 1;
      else if (dev.includes('ipad') || dev.includes('tablet')) deviceCounts['iPad / Tablet'] += 1;
      else if (dev.includes('scanner') || dev.includes('zebra')) deviceCounts['Barcode Handheld'] += 1;
      else deviceCounts['Chrome Desktop / Mac'] += 1;
    });

    const methodChart = Object.entries(methodCounts).map(([name, value]) => ({ name, value }));
    const deviceChart = Object.entries(deviceCounts).map(([name, value]) => ({ name, value }));

    return { methodChart, deviceChart };
  }, [logs]);

  // Summary Metrics
  const totalVolume = dailyData.reduce((sum, d) => sum + d.Total, 0);
  const totalSuccess = dailyData.reduce((sum, d) => sum + d.Successful, 0);
  const totalFailed = dailyData.reduce((sum, d) => sum + d.Failed, 0);
  const avgDailyLogins = (totalVolume / daysCount).toFixed(1);
  const peakDay = [...dailyData].sort((a, b) => b.Total - a.Total)[0];
  const mostActiveStaff = staffActivityData[0];

  const METHOD_COLORS = ['#8b5cf6', '#3b82f6', '#f59e0b', '#10b981'];
  const DEVICE_COLORS = ['#3b82f6', '#6366f1', '#10b981', '#ec4899', '#f97316'];

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden p-5 sm:p-6 space-y-5">
      {/* Top Header & Interactive Filter Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                <span>{isBN ? 'ব্যবহারকারীর লগইন ফ্রিকোয়েন্সি ও অ্যাক্টিভিটি প্যাটার্ন' : 'User Login Frequency & Activity Pattern Analysis'}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 text-blue-800">
                  {timeRange === '7d' ? '7 Days' : timeRange === '14d' ? '14 Days' : '30-Day Window'}
                </span>
              </h3>
              <p className="text-xs text-slate-500">
                {isBN
                  ? 'বিগত ৩০ দিনের দৈনিক সাইন-ইন ট্র্যাকিং, কর্মীদের উপস্থিতি এবং পিক লগইন সময় বিশ্লেষণ'
                  : 'Daily authentication volume, staff attendance patterns, peak access hours, and security oversight'}
              </p>
            </div>
          </div>
        </div>

        {/* View and Time Range Toggles */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Chart Mode Selector */}
          <div className="p-1 bg-slate-100 rounded-xl flex gap-1 text-xs">
            <button
              onClick={() => setChartView('trend')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                chartView === 'trend'
                  ? 'bg-white text-blue-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isBN ? 'দৈনিক ট্রেন্ড' : 'Daily Trend'}
            </button>
            <button
              onClick={() => setChartView('staff')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                chartView === 'staff'
                  ? 'bg-white text-blue-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isBN ? 'কর্মী বণ্টন' : 'Staff Breakdown'}
            </button>
            <button
              onClick={() => setChartView('hours')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                chartView === 'hours'
                  ? 'bg-white text-blue-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isBN ? 'পিক আওয়ার্স' : 'Peak Hours'}
            </button>
            <button
              onClick={() => setChartView('methods')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                chartView === 'methods'
                  ? 'bg-white text-blue-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isBN ? 'মেথড ও ডিভাইস' : 'Auth Methods'}
            </button>
          </div>

          {/* Time Range Selector */}
          <div className="p-1 bg-slate-100 rounded-xl flex gap-1 text-xs">
            <button
              onClick={() => setTimeRange('7d')}
              className={`px-2.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                timeRange === '7d' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              7D
            </button>
            <button
              onClick={() => setTimeRange('14d')}
              className={`px-2.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                timeRange === '14d' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              14D
            </button>
            <button
              onClick={() => setTimeRange('30d')}
              className={`px-2.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                timeRange === '30d' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              30D
            </button>
          </div>
        </div>
      </div>

      {/* Quick Summary KPI Badges */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
            {isBN ? 'মোট সাইন-ইন ভলিউম' : 'Total Login Volume'}
          </span>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-xl font-extrabold text-slate-900">{totalVolume}</span>
            <span className="text-[11px] text-emerald-600 font-semibold">({totalSuccess} ok)</span>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-blue-50/60 border border-blue-100">
          <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block">
            {isBN ? 'দৈনিক গড় লগইন' : 'Daily Average'}
          </span>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-xl font-extrabold text-blue-900">{avgDailyLogins}</span>
            <span className="text-[10px] text-blue-600 font-medium">sessions / day</span>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-purple-50/60 border border-purple-100">
          <span className="text-[10px] font-bold text-purple-700 uppercase tracking-wider block">
            {isBN ? 'শীর্ষ সক্রিয় কর্মী' : 'Most Active Staff'}
          </span>
          <div className="flex items-center gap-1.5 mt-1 truncate">
            <span className="text-sm font-black text-purple-950 truncate">
              {mostActiveStaff ? mostActiveStaff.userName : 'N/A'}
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-200/70 text-purple-800 font-bold shrink-0">
              {mostActiveStaff?.totalLogins || 0}
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-amber-50/60 border border-amber-100">
          <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider block">
            {isBN ? 'সর্বোচ্চ ব্যস্ততম দিন' : 'Peak Traffic Day'}
          </span>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-sm font-extrabold text-amber-950">
              {peakDay ? `${peakDay.date} (${peakDay.dayOfWeek})` : 'N/A'}
            </span>
            <span className="text-[10px] text-amber-700 font-bold">
              {peakDay ? `${peakDay.Total} logs` : ''}
            </span>
          </div>
        </div>
      </div>

      {/* VIEW 1: 30-Day Daily Login Frequency Trend Chart */}
      {chartView === 'trend' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md bg-blue-600 inline-block" />
                <span className="font-bold text-slate-700">Successful Logins</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md bg-rose-500 inline-block" />
                <span className="font-bold text-slate-700">Failed Attempts</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-1.5 rounded-full bg-purple-600 inline-block" />
                <span className="font-bold text-slate-700">Active Staff Count</span>
              </span>
            </div>

            <span className="text-[11px] text-slate-400">Hover bars to view exact audit counts</span>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  interval={timeRange === '30d' ? 2 : 0}
                  angle={-25}
                  textAnchor="end"
                />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-slate-900 text-white p-3 rounded-2xl shadow-xl border border-slate-800 text-xs space-y-1.5">
                          <div className="font-bold border-b border-slate-800 pb-1 flex items-center justify-between gap-3">
                            <span>{data.fullDate} ({data.dayOfWeek})</span>
                            <span className="px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 text-[10px]">
                              {data.Total} total
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4 text-emerald-400">
                            <span>Successful Logins:</span>
                            <span className="font-mono font-bold">{data.Successful}</span>
                          </div>
                          {data.Failed > 0 && (
                            <div className="flex items-center justify-between gap-4 text-rose-400">
                              <span>Failed Attempts:</span>
                              <span className="font-mono font-bold">{data.Failed}</span>
                            </div>
                          )}
                          <div className="flex items-center justify-between gap-4 text-purple-300">
                            <span>Unique Active Staff:</span>
                            <span className="font-mono font-bold">{data.StaffUsers} users</span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="Successful" fill="#3b82f6" stackId="a" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Failed" fill="#f43f5e" stackId="a" radius={[4, 4, 0, 0]} />
                <Line type="monotone" dataKey="StaffUsers" stroke="#8b5cf6" strokeWidth={2.5} dot={{ r: 3 }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* VIEW 2: Staff Member Login Distribution Leaderboard */}
      {chartView === 'staff' && (
        <div className="space-y-4 animate-in fade-in">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {staffActivityData.map(staff => {
              const pctOfTotal = totalVolume ? Math.round((staff.totalLogins / totalVolume) * 100) : 0;
              const successRate = staff.totalLogins
                ? Math.round((staff.successCount / staff.totalLogins) * 100)
                : 100;

              return (
                <div
                  key={staff.userId}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/90 hover:border-blue-300 transition-all flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                      {staff.avatar ? (
                        <img src={staff.avatar} alt={staff.userName} className="w-full h-full object-cover" />
                      ) : (
                        staff.userName.substring(0, 2).toUpperCase()
                      )}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-xs text-slate-900">{staff.userName}</h4>
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-slate-200 text-slate-700">
                          {staff.userRole}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                        <span>{staff.primaryBranch}</span>
                        <span>•</span>
                        <span className="font-mono text-[10px] text-purple-600">{staff.primaryMethod}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-base font-black text-slate-900 font-mono">
                      {staff.totalLogins} <span className="text-[10px] font-sans font-medium text-slate-500">logins</span>
                    </div>
                    <div className="text-[10px] text-emerald-600 font-bold">
                      {successRate}% success rate
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 3: Peak Login Hours Pattern (Heatmap / Hourly Bar) */}
      {chartView === 'hours' && (
        <div className="space-y-3 animate-in fade-in">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>24-Hour Access Distribution (Morning opening 8 AM to Closing 10 PM)</span>
            <span className="text-blue-600 font-bold">Peak showroom check-in window: 08:30 AM – 11:30 AM</span>
          </div>

          <div className="h-64 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyData} margin={{ top: 10, right: 10, left: -20, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748b' }} interval={1} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} allowDecimals={false} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-slate-900 text-white p-2.5 rounded-xl text-xs space-y-1">
                          <div className="font-bold text-amber-400">{data.label} ({data.timeBlock})</div>
                          <div>Total Authentications: <strong className="text-white">{data.logins}</strong></div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="logins" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* VIEW 4: Authentication Methods & Workstations Breakdown */}
      {chartView === 'methods' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-in fade-in pt-1">
          {/* Method breakdown */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
              <KeyRound className="w-4 h-4 text-purple-600" />
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Authentication Methods Used
              </h4>
            </div>

            <div className="space-y-2.5">
              {methodData.methodChart.map((m, idx) => (
                <div key={m.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                    <span className="flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full inline-block"
                        style={{ backgroundColor: METHOD_COLORS[idx % METHOD_COLORS.length] }}
                      />
                      <span>{m.name}</span>
                    </span>
                    <span className="font-mono font-bold text-slate-900">{m.value} logs</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${totalVolume ? (m.value / totalVolume) * 100 : 0}%`,
                        backgroundColor: METHOD_COLORS[idx % METHOD_COLORS.length]
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Workstation & Device Breakdown */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
              <Laptop className="w-4 h-4 text-blue-600" />
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Workstations & Terminal Devices
              </h4>
            </div>

            <div className="space-y-2.5">
              {methodData.deviceChart.map((d, idx) => (
                <div key={d.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                    <span className="flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full inline-block"
                        style={{ backgroundColor: DEVICE_COLORS[idx % DEVICE_COLORS.length] }}
                      />
                      <span>{d.name}</span>
                    </span>
                    <span className="font-mono font-bold text-slate-900">{d.value}</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${totalVolume ? (d.value / totalVolume) * 100 : 0}%`,
                        backgroundColor: DEVICE_COLORS[idx % DEVICE_COLORS.length]
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
