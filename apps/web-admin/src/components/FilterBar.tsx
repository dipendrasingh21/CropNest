import React from 'react';

export interface FilterBarProps {
  children?: React.ReactNode;
  className?: string;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  children,
  className = '',
}) => {
  return (
    <div className={`filter-bar ${className}`.trim()}>
      {children}
    </div>
  );
};

export default FilterBar;
