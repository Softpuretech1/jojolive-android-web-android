import React from 'react';
import { usePullToRefresh } from '../hooks/usePullToRefresh';

function PullToRefresh({ onRefresh, children }) {
  const refreshing = usePullToRefresh(onRefresh);

  return (
    <div className="relative min-h-screen">
      {refreshing && (
        <div className="absolute top-0 left-0 w-full flex justify-center items-center h-16 text-white z-50">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-white"></div>
        </div>
      )}
      {children}
    </div>
  );
}

export default PullToRefresh;