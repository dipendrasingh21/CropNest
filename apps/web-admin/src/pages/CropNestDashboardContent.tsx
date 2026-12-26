import React from 'react';
import { motion } from 'framer-motion';
import {
  DollarSign,
  Package,
  AlertTriangle,
  Thermometer,
  Droplets,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  Clock,
  MoreVertical,
} from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';

// Types
interface Booking {
  id: string;
  farmerName: string;
  cropType: string;
  quantity: number;
  status: 'APPROVED' | 'PENDING' | 'REJECTED';
}

interface ColdRoom {
  id: string;
  name: string;
  temperature: number;
  humidity: number;
  status: 'NORMAL' | 'ALERT';
}

// Glassmorphism Card Component
const GlassCard: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div
    className={`bg-white/80 dark:bg-[#1A2A25]/80 backdrop-blur-sm rounded-2xl border border-[#D8E4DA] dark:border-[#223D35] shadow-lg ${className}`}
  >
    {children}
  </div>
);

// Metric Card Component
const MetricCard: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  trend?: { value: string; positive: boolean };
  accent: 'green' | 'blue' | 'amber' | 'red';
  footnote?: string;
}> = ({ icon, label, value, trend, accent, footnote }) => {
  const accentColors = {
    green: 'from-[#16423C] to-[#10B981]',
    blue: 'from-[#1E40AF] to-[#3B82F6]',
    amber: 'from-[#A96316] to-[#F59E0B]',
    red: 'from-[#B83A32] to-[#EF4444]',
  };

  return (
    <GlassCard className="p-6 hover:-translate-y-1 hover:shadow-xl transition-all duration-300">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-[#61736A] dark:text-[#9CA3AF] mb-2">
            {label}
          </p>
          <p className="text-2xl font-bold text-[#16423C] dark:text-[#F9FAFB] mb-2">
            {value}
          </p>
          {trend && (
            <div
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                trend.positive
                  ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                  : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
              }`}
            >
              {trend.positive ? (
                <TrendingUp size={12} />
              ) : (
                <TrendingDown size={12} />
              )}
              <span>{trend.value}</span>
            </div>
          )}
          {footnote && (
            <p className="text-xs text-[#61736A] dark:text-[#9CA3AF] mt-2">
              {footnote}
            </p>
          )}
        </div>
        <div
          className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${accentColors[accent]} text-white shadow-md`}
        >
          {icon}
        </div>
      </div>
    </GlassCard>
  );
};

// Booking Row Component
const BookingRow: React.FC<{ booking: Booking }> = ({ booking }) => {
  const statusMap = {
    APPROVED: { variant: 'success' as const, label: 'Approved' },
    PENDING: { variant: 'pending' as const, label: 'Pending' },
    REJECTED: { variant: 'danger' as const, label: 'Rejected' },
  };

  return (
    <div className="flex items-center justify-between py-4 border-b border-[#D8E4DA] dark:border-[#223D35] last:border-0 hover:bg-[#F9F8F3]/50 dark:hover:bg-[#1A2A25]/50 transition-colors px-2 -mx-2 rounded-lg">
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm text-[#16423C] dark:text-[#F9FAFB] truncate">
          {booking.farmerName}
        </p>
        <p className="text-xs text-[#61736A] dark:text-[#9CA3AF] mt-0.5">
          {booking.cropType} · {booking.quantity} Quintals
        </p>
      </div>
      <div className="flex items-center gap-3 ml-4">
        <StatusBadge
          status={booking.status as any}
          variant={statusMap[booking.status].variant}
          label={statusMap[booking.status].label}
          showDot
        />
        <button className="text-[#16423C] dark:text-[#10B981] hover:text-[#10B981] dark:hover:text-[#34D399] text-sm font-medium transition-colors">
          View
        </button>
      </div>
    </div>
  );
};

// Cold Room Card Component
const ColdRoomCard: React.FC<{ room: ColdRoom }> = ({ room }) => {
  const isAlert = room.status === 'ALERT';

  return (
    <GlassCard
      className={`p-5 ${
        isAlert
          ? 'border-red-300 dark:border-red-800/50'
          : 'border-[#D8E4DA] dark:border-[#223D35]'
      }`}
    >
      <div className="flex items-center justify-between mb-4">
        <h4 className="font-semibold text-sm text-[#16423C] dark:text-[#F9FAFB]">
          {room.name}
        </h4>
        {isAlert ? (
          <AlertTriangle size={16} className="text-red-600 dark:text-red-400" />
        ) : (
          <CheckCircle2 size={16} className="text-[#10B981]" />
        )}
      </div>
      <div className="space-y-3">
        {/* Temperature Gauge */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-[#61736A] dark:text-[#9CA3AF] flex items-center gap-1.5">
              <Thermometer size={12} />
              Temperature
            </span>
            <span
              className={`font-medium ${
                isAlert
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-[#16423C] dark:text-[#F9FAFB]'
              }`}
            >
              {room.temperature}°C
            </span>
          </div>
          <div className="h-2 bg-[#D8E4DA] dark:bg-[#223D35] rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isAlert ? 'bg-red-500' : 'bg-gradient-to-r from-[#16423C] to-[#10B981]'
              }`}
              style={{
                width: `${Math.min(Math.abs(room.temperature) / 10 * 100, 100)}%`,
              }}
            />
          </div>
        </div>

        {/* Humidity Gauge */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-[#61736A] dark:text-[#9CA3AF] flex items-center gap-1.5">
              <Droplets size={12} />
              Humidity
            </span>
            <span className="font-medium text-[#16423C] dark:text-[#F9FAFB]">
              {room.humidity}%
            </span>
          </div>
          <div className="h-2 bg-[#D8E4DA] dark:bg-[#223D35] rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full transition-all duration-500"
              style={{ width: `${room.humidity}%` }}
            />
          </div>
        </div>
      </div>
      <p
        className={`text-xs mt-4 font-medium ${
          isAlert
            ? 'text-red-600 dark:text-red-400'
            : 'text-[#10B981] dark:text-[#34D399]'
        }`}
      >
        {isAlert ? '⚠️ Alert' : 'Normal'}
      </p>
    </GlassCard>
  );
};

// Main Dashboard Content Component
export const CropNestDashboardContent: React.FC = () => {
  // Mock data - replace with actual API calls
  const bookings: Booking[] = [
    { id: 'BK-9021', farmerName: 'Ramesh Kumar', cropType: 'Potato', quantity: 45, status: 'PENDING' },
    { id: 'BK-9020', farmerName: 'Suresh Patel', cropType: 'Tomato', quantity: 30, status: 'APPROVED' },
    { id: 'BK-9019', farmerName: 'Anita Devi', cropType: 'Onion', quantity: 25, status: 'APPROVED' },
    { id: 'BK-9018', farmerName: 'Mohan Singh', cropType: 'Wheat', quantity: 50, status: 'PENDING' },
    { id: 'BK-9017', farmerName: 'Priya Sharma', cropType: 'Rice', quantity: 35, status: 'REJECTED' },
  ];

  const coldRooms: ColdRoom[] = [
    { id: 'CR-001', name: 'Cold Room A1', temperature: -2, humidity: 90, status: 'NORMAL' },
    { id: 'CR-002', name: 'Cold Room A2', temperature: 8, humidity: 75, status: 'ALERT' },
    { id: 'CR-003', name: 'Cold Room B1', temperature: -5, humidity: 85, status: 'NORMAL' },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  } as const;

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.3,
      },
    },
  } as const;

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Top Metrics Cards */}
      <motion.div variants={itemVariants}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <MetricCard
            icon={<DollarSign size={22} />}
            label="Total Revenue"
            value="₹4,85,000"
            trend={{ value: '12.5%', positive: true }}
            accent="green"
            footnote="This month"
          />
          <MetricCard
            icon={<Package size={22} />}
            label="Active Storage Capacity"
            value="1,240 / 1,500 Tons"
            accent="blue"
            footnote="82% Occupied"
          />
          <MetricCard
            icon={<Clock size={22} />}
            label="Active Bookings"
            value="42 Bookings"
            accent="amber"
            footnote="8 Pending Approval"
          />
          <MetricCard
            icon={<AlertTriangle size={22} />}
            label="Live IoT Alerts"
            value="2 Warnings"
            accent="red"
            footnote="High Temp in Cold Room A2"
          />
        </div>
      </motion.div>

      {/* Two Column Layout */}
      <motion.div
        variants={itemVariants}
        className="grid grid-cols-1 lg:grid-cols-3 gap-6"
      >
        {/* Left Column - Bookings Table */}
        <div className="lg:col-span-2">
          <GlassCard className="p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-bold text-[#16423C] dark:text-[#F9FAFB]">
                  Recent Farmer Bookings
                </h2>
                <p className="text-sm text-[#61736A] dark:text-[#9CA3AF] mt-1">
                  Latest storage bookings awaiting attention
                </p>
              </div>
              <button className="text-sm font-medium text-[#16423C] dark:text-[#10B981] hover:text-[#10B981] dark:hover:text-[#34D399] transition-colors">
                View All
              </button>
            </div>
            <div className="space-y-1">
              {bookings.map((booking) => (
                <BookingRow key={booking.id} booking={booking} />
              ))}
            </div>
          </GlassCard>
        </div>

        {/* Right Column - IoT Monitor */}
        <div className="space-y-6">
          <GlassCard className="p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-bold text-[#16423C] dark:text-[#F9FAFB]">
                  Cold Room Monitor
                </h2>
                <p className="text-sm text-[#61736A] dark:text-[#9CA3AF] mt-1">
                  Real-time temperature & humidity
                </p>
              </div>
              <button className="p-2 hover:bg-[#F9F8F3] dark:hover:bg-[#1A2A25]/50 rounded-lg transition-colors">
                <MoreVertical size={18} className="text-[#61736A] dark:text-[#9CA3AF]" />
              </button>
            </div>
            <div className="space-y-4">
              {coldRooms.map((room) => (
                <ColdRoomCard key={room.id} room={room} />
              ))}
            </div>
          </GlassCard>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default CropNestDashboardContent;
