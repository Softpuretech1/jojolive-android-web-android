import { useEffect, useState } from 'react';

export function usePullToRefresh(onRefresh) {
  const [startY, setStartY] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const threshold = 100; // Distance needed to trigger refresh

  useEffect(() => {
    let touchStartY = 0;
    let touchEndY = 0;
    let isScrolledToTop = false;
    let isRefreshing = false;

    const handleTouchStart = (e) => {
      if (isRefreshing) return;
      
      const scrollTop = document.documentElement.scrollTop || document.body.scrollTop;
      isScrolledToTop = scrollTop === 0;
      
      if (isScrolledToTop) {
        touchStartY = e.touches[0].clientY;
        setStartY(touchStartY);
      }
    };

    const handleTouchMove = (e) => {
      if (!isScrolledToTop || isRefreshing) return;
      
      touchEndY = e.touches[0].clientY;
      const distance = touchEndY - touchStartY;
      
      if (distance > 0) {
        e.preventDefault();
        const dampedDistance = Math.min(distance * 0.4, threshold * 1.5);
        setPullDistance(dampedDistance);
        document.body.style.transform = `translateY(${dampedDistance}px)`;
      }
    };

    const handleTouchEnd = async () => {
      if (!isScrolledToTop || isRefreshing) return;
      
      const distance = pullDistance;
      document.body.style.transform = '';
      setPullDistance(0);
      
      if (distance > threshold) {
        isRefreshing = true;
        setRefreshing(true);
        try {
          await onRefresh();
        } finally {
          isRefreshing = false;
          setRefreshing(false);
        }
      }
    };

    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchend', handleTouchEnd);

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
      document.body.style.transform = '';
    };
  }, [onRefresh, pullDistance, threshold]);

  return refreshing;
}