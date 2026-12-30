import React, { useState } from "react";
import { Link } from "react-router-dom";
import { motion, type Variants } from "framer-motion";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Package,
  AlertTriangle,
  Thermometer,
  Droplets,
  Download,
  Plus,
  ArrowRight,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { AdminCard } from "@/components/AdminCard";
import { StatusBadge } from "@/components/StatusBadge";

// Types
interface MarketTrend {
  crop: string;
  change: number;
  price: string;
}

interface Booking {
  id: string;
  farmerName: string;
  cropType: string;
  quantity: number;
  status: "APPROVED" | "PENDING" | "REJECTED";
}

interface ColdRoom {
  id: string;
  name: string;
  temperature: number;
  humidity: number;
  status: "NORMAL" | "ALERT";
}

interface PendingAction {
  id: string;
  type: "BOOKING" | "VERIFICATION" | "DISPUTE";
  title: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
}

// Helper Components
const getFormattedDate = (): string => {
  const now = new Date();
  const options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    year: "numeric",
    month: "short",
    day: "2-digit",
  };
  return now.toLocaleDateString("en-US", options);
};

const MarketTrendCard: React.FC<{ trend: MarketTrend }> = ({ trend }) => {
  const isPositive = trend.change >= 0;
  return (
    <div className="flex items-center justify-between p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg border border-emerald-100 dark:border-emerald-800">
      <div>
        <p className="font-semibold text-sm text-emerald-900 dark:text-emerald-100">{trend.crop}</p>
        <p className="text-xs text-emerald-600 dark:text-emerald-400">{trend.price}</p>
      </div>
      <div
        className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
          isPositive
            ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
            : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
        }`}
      >
        {isPositive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
        <span>{Math.abs(trend.change)}%</span>
      </div>
    </div>
  );
};

const BookingRow: React.FC<{ booking: Booking }> = ({ booking }) => {
  const statusMap = {
    APPROVED: { variant: "success" as const, label: "Approved" },
    PENDING: { variant: "pending" as const, label: "Pending" },
    REJECTED: { variant: "danger" as const, label: "Rejected" },
  };

  return (
    <div className="flex items-center justify-between py-3 border-b border-emerald-100 dark:border-slate-700 last:border-0">
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm text-slate-900 dark:text-slate-100 truncate">
          {booking.farmerName}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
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
        <button className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 text-sm font-medium">
          View
        </button>
      </div>
    </div>
  );
};

const ColdRoomCard: React.FC<{ room: ColdRoom }> = ({ room }) => {
  const isAlert = room.status === "ALERT";
  return (
    <div
      className={`p-4 rounded-xl border ${
        isAlert
          ? "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800"
          : "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-800"
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-semibold text-sm text-slate-900 dark:text-slate-100">{room.name}</h4>
        {isAlert ? (
          <AlertTriangle size={16} className="text-red-600 dark:text-red-400" />
        ) : (
          <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400" />
        )}
      </div>
      <div className="space-y-2">
        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1">
              <Thermometer size={12} />
              Temperature
            </span>
            <span
              className={`font-medium ${isAlert ? "text-red-600 dark:text-red-400" : "text-slate-900 dark:text-slate-100"}`}
            >
              {room.temperature}°C
            </span>
          </div>
          <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                isAlert ? "bg-red-500" : "bg-emerald-500"
              }`}
              style={{ width: `${Math.min((Math.abs(room.temperature) / 10) * 100, 100)}%` }}
            />
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1">
              <Droplets size={12} />
              Humidity
            </span>
            <span className="font-medium text-slate-900 dark:text-slate-100">{room.humidity}%</span>
          </div>
          <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 rounded-full transition-all"
              style={{ width: `${room.humidity}%` }}
            />
          </div>
        </div>
      </div>
      <p
        className={`text-xs mt-3 font-medium ${isAlert ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400"}`}
      >
        {isAlert ? "⚠️ Alert" : "Normal"}
      </p>
    </div>
  );
};

const PendingActionItem: React.FC<{ action: PendingAction }> = ({ action }) => {
  const priorityColors = {
    HIGH: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    MEDIUM: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
    LOW: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  };

  const typeIcons = {
    BOOKING: <Package size={14} />,
    VERIFICATION: <CheckCircle2 size={14} />,
    DISPUTE: <AlertTriangle size={14} />,
  };

  return (
    <div className="flex items-start gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors">
      <div className="p-2 bg-white dark:bg-slate-700 rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300">
        {typeIcons[action.type]}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm text-slate-900 dark:text-slate-100 truncate">
          {action.title}
        </p>
        <span
          className={`inline-block mt-1.5 px-2 py-0.5 rounded text-xs font-medium ${priorityColors[action.priority]}`}
        >
          {action.priority}
        </span>
      </div>
      <button className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300">
        <ArrowRight size={16} />
      </button>
    </div>
  );
};

// Main Component
export const DashboardOverview: React.FC = () => {
  const [, setIsLoading] = useState(false);

  // Mock data - replace with actual API calls
  const marketTrends: MarketTrend[] = [
    { crop: "Potato", change: 15, price: "₹1,200/qtl" },
    { crop: "Tomato", change: -5, price: "₹800/qtl" },
    { crop: "Onion", change: 8, price: "₹1,500/qtl" },
    { crop: "Wheat", change: 3, price: "₹2,100/qtl" },
  ];

  const recentBookings: Booking[] = [
    {
      id: "BK-9021",
      farmerName: "Ramesh Kumar",
      cropType: "Potato",
      quantity: 45,
      status: "PENDING",
    },
    {
      id: "BK-9020",
      farmerName: "Suresh Patel",
      cropType: "Tomato",
      quantity: 30,
      status: "APPROVED",
    },
    {
      id: "BK-9019",
      farmerName: "Anita Devi",
      cropType: "Onion",
      quantity: 25,
      status: "APPROVED",
    },
    {
      id: "BK-9018",
      farmerName: "Mohan Singh",
      cropType: "Wheat",
      quantity: 50,
      status: "PENDING",
    },
  ];

  const coldRooms: ColdRoom[] = [
    { id: "CR-001", name: "Cold Room 1", temperature: -2, humidity: 90, status: "NORMAL" },
    { id: "CR-002", name: "Cold Room 2", temperature: 8, humidity: 75, status: "ALERT" },
  ];

  const pendingActions: PendingAction[] = [
    { id: "PA-001", type: "BOOKING", title: "Approve Farmer Booking #BK-9021", priority: "HIGH" },
    {
      id: "PA-002",
      type: "VERIFICATION",
      title: "Verify Transport Registration #TR-4521",
      priority: "MEDIUM",
    },
    { id: "PA-003", type: "DISPUTE", title: "Review Dispute #DS-1023", priority: "HIGH" },
    { id: "PA-004", type: "BOOKING", title: "Approve Farmer Booking #BK-9018", priority: "MEDIUM" },
  ];

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.3,
        ease: "easeOut",
      },
    },
  };

  return (
    <div className="min-h-screen bg-[#F4F8F5] dark:bg-[#0F1715]">
      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-8"
        >
          {/* Welcome Banner */}
          <motion.div variants={itemVariants} className="relative">
            <div className="bg-gradient-to-r from-[#16423C] to-[#2E7D32] rounded-2xl p-6 sm:p-8 shadow-lg">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">
                    Welcome back, Ritik 👋
                  </h1>
                  <p className="text-emerald-100 text-sm sm:text-base">{getFormattedDate()}</p>
                  <p className="text-emerald-200/80 text-sm mt-2">
                    Here is what's happening across your cold storages and mandi rates today.
                  </p>
                </div>
                <div className="flex gap-3">
                  <Link
                    to="/admin/facilities"
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-[#16423C] rounded-xl font-semibold text-sm hover:bg-emerald-50 transition-colors shadow-md"
                  >
                    <Plus size={18} />
                    <span>Add Facility</span>
                  </Link>
                  <button
                    onClick={() => setIsLoading(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-800/50 backdrop-blur text-white rounded-xl font-semibold text-sm hover:bg-emerald-800/70 transition-colors border border-emerald-600/30"
                  >
                    <Download size={18} />
                    <span>Export Report</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Key Performance Metrics */}
          <motion.div variants={itemVariants}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              <StatCard
                label="Total Revenue"
                value="₹4,85,000"
                trend={{ value: "12.5%", positive: true, label: "this month" }}
                accent="green"
                icon={<DollarSign size={22} className="text-[#2E7D32]" />}
                className="hover:-translate-y-1 hover:shadow-lg transition-all duration-200 border border-emerald-100 dark:border-slate-800 rounded-2xl"
              />
              <StatCard
                label="Active Storage Capacity"
                value="1,240 / 1,500 Tons"
                footnote="82% Occupied"
                accent="blue"
                icon={<Package size={22} className="text-blue-600" />}
                className="hover:-translate-y-1 hover:shadow-lg transition-all duration-200 border border-emerald-100 dark:border-slate-800 rounded-2xl"
              />
              <StatCard
                label="Active Bookings"
                value="42 Bookings"
                footnote="8 Pending Approval"
                accent="amber"
                icon={<Clock size={22} className="text-amber-600" />}
                className="hover:-translate-y-1 hover:shadow-lg transition-all duration-200 border border-emerald-100 dark:border-slate-800 rounded-2xl"
              />
              <StatCard
                label="Live IoT Alerts"
                value="2 Warnings"
                footnote="High Temp in Cold Room B3"
                accent="red"
                icon={<AlertTriangle size={22} className="text-red-600" />}
                className="hover:-translate-y-1 hover:shadow-lg transition-all duration-200 border border-emerald-100 dark:border-slate-800 rounded-2xl"
              />
            </div>
          </motion.div>

          {/* Two Column Layout */}
          <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - Main Focus */}
            <div className="lg:col-span-2 space-y-6">
              {/* Market Trends Card */}
              <AdminCard
                title="Live Market Trends & Price Advisor"
                subtitle="Real-time crop price movements from major mandis"
                actions={
                  <Link
                    to="/admin/market-prices"
                    className="inline-flex items-center gap-1 text-sm font-medium text-[#2E7D32] hover:text-[#16423C] dark:text-emerald-400 dark:hover:text-emerald-300 transition-colors"
                  >
                    View Mandi Rates
                    <ArrowRight size={16} />
                  </Link>
                }
                className="hover:-translate-y-1 hover:shadow-lg transition-all duration-200 border border-emerald-100 dark:border-slate-800 rounded-2xl"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {marketTrends.map((trend, index) => (
                    <MarketTrendCard key={index} trend={trend} />
                  ))}
                </div>
              </AdminCard>

              {/* Recent Bookings Table */}
              <AdminCard
                title="Recent Bookings"
                subtitle="Latest farmer storage bookings awaiting attention"
                actions={
                  <Link
                    to="/admin/orders"
                    className="inline-flex items-center gap-1 text-sm font-medium text-[#2E7D32] hover:text-[#16423C] dark:text-emerald-400 dark:hover:text-emerald-300 transition-colors"
                  >
                    View All
                    <ArrowRight size={16} />
                  </Link>
                }
                className="hover:-translate-y-1 hover:shadow-lg transition-all duration-200 border border-emerald-100 dark:border-slate-800 rounded-2xl"
              >
                <div className="space-y-1">
                  {recentBookings.map((booking) => (
                    <BookingRow key={booking.id} booking={booking} />
                  ))}
                </div>
              </AdminCard>
            </div>

            {/* Right Column - Quick Actions & Monitoring */}
            <div className="space-y-6">
              {/* Cold Rooms Monitor */}
              <AdminCard
                title="Cold Rooms Monitor"
                subtitle="Real-time temperature & humidity tracking"
                className="hover:-translate-y-1 hover:shadow-lg transition-all duration-200 border border-emerald-100 dark:border-slate-800 rounded-2xl"
              >
                <div className="space-y-4">
                  {coldRooms.map((room) => (
                    <ColdRoomCard key={room.id} room={room} />
                  ))}
                </div>
              </AdminCard>

              {/* Pending Actions */}
              <AdminCard
                title="Pending Actions"
                subtitle="Tasks requiring your attention"
                actions={
                  <Link
                    to="/admin/disputes"
                    className="inline-flex items-center gap-1 text-sm font-medium text-[#2E7D32] hover:text-[#16423C] dark:text-emerald-400 dark:hover:text-emerald-300 transition-colors"
                  >
                    View All
                    <ArrowRight size={16} />
                  </Link>
                }
                className="hover:-translate-y-1 hover:shadow-lg transition-all duration-200 border border-emerald-100 dark:border-slate-800 rounded-2xl"
              >
                <div className="space-y-3">
                  {pendingActions.map((action) => (
                    <PendingActionItem key={action.id} action={action} />
                  ))}
                </div>
              </AdminCard>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
};

export default DashboardOverview;
