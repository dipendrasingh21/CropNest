import React from 'react';

export type LoadingSkeletonVariant = 'line' | 'card' | 'table';

export interface LoadingSkeletonProps {
  lines?: number;
  variant?: LoadingSkeletonVariant;
  className?: string;
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  lines = 3,
  variant = 'line',
  className = '',
}) => {
  if (variant === 'card') {
    return (
      <div className={`admin-card ${className}`.trim()}>
        <div className="skeleton skeleton-h20" style={{ width: '40%', marginBottom: 16 }} />
        <div style={{ display: 'grid', gap: 10 }}>
          {Array.from({ length: Math.max(lines, 3) }).map((_, i) => (
            <div
              key={i}
              className="skeleton skeleton-h20"
              style={{
                width: i % 3 === 0 ? '100%' : i % 3 === 1 ? '85%' : '65%',
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'table') {
    const cols = 4;
    const rows = Math.max(lines, 3);
    return (
      <div className={`data-table-wrap ${className}`.trim()}>
        <table>
          <thead>
            <tr>
              {Array.from({ length: cols }).map((_, i) => (
                <th key={`th-${i}`}>
                  <div
                    className="skeleton skeleton-h20"
                    style={{ width: i === 0 ? '80%' : '60%' }}
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, r) => (
              <tr key={`tr-${r}`}>
                {Array.from({ length: cols }).map((_, c) => (
                  <td key={`td-${r}-${c}`}>
                    <div
                      className="skeleton skeleton-h20"
                      style={{
                        width: c === 0 ? '70%' : c === cols - 1 ? '40%' : '55%',
                      }}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: 10 }} className={className}>
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="skeleton skeleton-h20"
          style={{
            width: i === lines - 1 ? '55%' : i % 2 === 0 ? '100%' : '80%',
          }}
        />
      ))}
    </div>
  );
};

export default LoadingSkeleton;
