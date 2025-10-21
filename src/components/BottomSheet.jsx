import React, { useEffect, useRef, useState } from 'react';

const BottomSheet = ({ 
  isOpen, 
  onClose, 
  children, 
  title = '', 
  height = 'auto',
  showHandle = true,
  showCloseButton = true,
  backdropColor = 'rgba(0, 0, 0, 0.6)'
}) => {
  const [startY, setStartY] = useState(null);
  const [currentY, setCurrentY] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const sheetRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const handleTouchStart = (e) => {
    setStartY(e.touches[0].clientY);
    setIsDragging(true);
  };

  const handleTouchMove = (e) => {
    if (!isDragging) return;
    setCurrentY(e.touches[0].clientY);
  };

  const handleTouchEnd = () => {
    if (!isDragging) return;
    
    const dragDistance = currentY - startY;
    
    if (dragDistance > 100) {
      // User dragged down more than threshold, close the sheet
      onClose();
    }
    
    setIsDragging(false);
    setStartY(null);
    setCurrentY(null);
  };

  if (!isOpen) return null;

  const sheetStyle = {
    transform: isDragging && currentY && startY 
      ? `translateY(${Math.max(0, currentY - startY)}px)` 
      : 'translateY(0)',
    height: height,
    maxHeight: '90vh',
    transition: isDragging ? 'none' : 'transform 0.3s ease-out'
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-end justify-center"
      style={{ backgroundColor: backdropColor, backdropFilter: 'blur(5px)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div 
        ref={sheetRef}
        className="bg-gradient-to-br from-purple-900 to-indigo-800 w-full max-w-md rounded-t-3xl overflow-hidden shadow-xl"
        style={sheetStyle}
        onClick={(e) => e.stopPropagation()}
      >
        {showHandle && (
          <div 
            className="w-full py-2 cursor-grab active:cursor-grabbing"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <div className="w-12 h-1.5 bg-white/30 rounded-full mx-auto"></div>
          </div>
        )}
        
        {(title || showCloseButton) && (
          <div className="px-4 py-3 flex items-center justify-between border-b border-white/10">
            {title && <h3 className="text-lg font-semibold text-white">{title}</h3>}
            {showCloseButton && (
              <button 
                onClick={onClose}
                className="p-1 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
              >
                <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        )}
        
        <div className="overflow-y-auto" style={{ maxHeight: 'calc(90vh - 60px)' }}>
          {children}
        </div>
      </div>
    </div>
  );
};

export default BottomSheet;