module.exports = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: {
        cropnext: {
          // Primary Accent - Burnt Orange Gradient
          'orange-dark': '#802300',
          'orange': '#A33B08',
          'orange-light': '#C04810',
          
          // Secondary Accent - Deep Forest Green
          'forest': '#0F382C',
          'forest-light': '#16423C',
          
          // Backgrounds & Surfaces
          'cream': '#F9F9F6',
          'white': '#FFFFFF',
          
          // Borders & Subtle Elements
          'border': '#E5E7EB',
          'border-light': '#F3F4F6',
          
          // Status Colors
          'success': '#10B981',
          'success-light': '#D1FAE5',
          'warning': '#F59E0B',
          'warning-light': '#FEF3C7',
          'danger': '#EF4444',
          'danger-light': '#FEE2E2',
          'info': '#3B82F6',
          'info-light': '#DBEAFE',
          
          // Text Colors
          'text-primary': '#1F2937',
          'text-secondary': '#6B7280',
          'text-muted': '#9CA3AF',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        'card': '16px',
        'button': '10px',
      },
      boxShadow: {
        'card': '0 1px 3px rgba(0, 0, 0, 0.05), 0 1px 2px rgba(0, 0, 0, 0.04)',
        'card-hover': '0 4px 6px rgba(0, 0, 0, 0.07), 0 2px 4px rgba(0, 0, 0, 0.05)',
        'elevated': '0 10px 15px rgba(0, 0, 0, 0.1), 0 4px 6px rgba(0, 0, 0, 0.05)',
      },
      spacing: {
        '18': '4.5rem',
      },
    },
  },
  plugins: [],
};
