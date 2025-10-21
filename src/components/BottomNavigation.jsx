import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import RechargeBottomSheet from './RechargeBottomSheet';

function BottomNavigation() {
  const navigate = useNavigate();
  const location = useLocation();
  const [showRechargeSheet, setShowRechargeSheet] = useState(false);
  const [requiredPoints, setRequiredPoints] = useState(100);

  const handleProfileClick = () => {
    const token = localStorage.getItem('userToken');
    
    if (token) {
      console.log('✅ Navigating to Profile');
      navigate('/profile');
    } else {
      console.log('❌ No token found. Showing recharge sheet.');
     // navigate('/profile');
      setShowRechargeSheet(true);
    }
  };

  const handleCloseRechargeSheet = () => {
    setShowRechargeSheet(false);
  };

  return (
    <>
      <div className="fixed bottom-0 left-0 right-0 bg-white/10 backdrop-blur-lg border-t border-white/20">
        <div className="flex justify-around items-center h-16 max-w-md mx-auto">
          <button
            onClick={() => navigate('/dashboard')}
            className={`flex flex-col items-center justify-center w-full h-full ${
              location.pathname === '/' ? 'text-white' : 'text-white/60'
            }`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="w-6 h-6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"
              />
            </svg>
            <span className="text-xs mt-1">Home</span>
          </button>
          <button
            onClick={handleProfileClick}
            className={`flex flex-col items-center justify-center w-full h-full ${
              location.pathname === '/profile' ? 'text-white' : 'text-white/60'
            }`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="w-6 h-6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
              />
            </svg>
            <span className="text-xs mt-1">Profile</span>
          </button>
        </div>
      </div>

      {/* Recharge Bottom Sheet */}
      <RechargeBottomSheet 
        isOpen={showRechargeSheet} 
        onClose={handleCloseRechargeSheet}
        requiredPoints={requiredPoints}
      />
    </>
  );
}

export default BottomNavigation;