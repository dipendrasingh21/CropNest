import React from "react";

export interface TabDefinition {
  key: string;
  label: React.ReactNode;
  badge?: React.ReactNode;
}

export interface TabsProps {
  tabs: TabDefinition[];
  activeKey: string;
  onChange: (key: string) => void;
  className?: string;
}

export interface TabsPanelProps {
  activeKey: string;
  panelKey: string;
  children?: React.ReactNode;
  className?: string;
}

export const Tabs: React.FC<TabsProps & { children?: React.ReactNode }> = ({
  tabs,
  activeKey,
  onChange,
  className = "",
  children,
}) => {
  return (
    <>
      <div className={`tabs-nav ${className}`.trim()} role="tablist">
        {tabs.map((tab) => {
          const isActive = tab.key === activeKey;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`tabs-trigger ${isActive ? "active" : ""}`.trim()}
              onClick={() => onChange(tab.key)}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <span>{tab.label}</span>
                {tab.badge !== undefined && <span className="badge-chip">{tab.badge}</span>}
              </span>
            </button>
          );
        })}
      </div>
      {children}
    </>
  );
};

export const TabsPanel: React.FC<TabsPanelProps> = ({
  activeKey,
  panelKey,
  children,
  className = "",
}) => {
  if (activeKey !== panelKey) return null;
  return (
    <div className={`tabs-content ${className}`.trim()} role="tabpanel">
      {children}
    </div>
  );
};

export default Tabs;
