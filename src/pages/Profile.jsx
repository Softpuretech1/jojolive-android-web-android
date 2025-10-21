import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PullToRefresh from '../components/PullToRefresh';
import BottomNavigation from '../components/BottomNavigation';
import { fetchUserDetails, logoutUser } from '../components/api';
import RechargeBottomSheet from '../components/RechargeBottomSheet';

function Profile() {
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showRechargeSheet, setShowRechargeSheet] = useState(false);
  const [requiredPoints, setRequiredPoints] = useState(100);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('userToken');
        if (token) {
          const userDetails = await fetchUserDetails();
          setUserData(userDetails?.result || {});
        } else {
          // If no token, set minimal user data
          setUserData({});
        }
      } catch (error) {
        console.error('Error fetching user details:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleOptionClick = async (option) => {
    const token = localStorage.getItem('userToken');
    
    if (option === 'Plans') {
      if (token) {
        navigate('/plans');
      } else {
        setShowRechargeSheet(true);
      }
    } else if (option === 'Edit Profile') {
      if (token) {
        navigate('/editprofile', { state: { ...userData } });
      } else {
        setShowRechargeSheet(true);
      }
    } else if (option === 'Transactions') {
      if (token) {
        navigate('/talktimehistory');
      } else {
        setShowRechargeSheet(true);
      }
    } else if (option === 'Settings') {
      if (token) {
        navigate('/settings');
      } else {
       // navigate('/settings');
        setShowRechargeSheet(true);
      }
    } else if (option === 'Logout') {
      if (token) {
        const success = logoutUser();
        if (success) {
          navigate('/dashboard');
        }
      } else {
        navigate('/dashboard');
      }
    }
  };

  const handleCloseRechargeSheet = () => {
    setShowRechargeSheet(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-700 via-purple-500 to-pink-400 flex justify-center items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white"></div>
      </div>
    );
  }

  return (
    <PullToRefresh>
      <div className="min-h-screen bg-gradient-to-br from-blue-700 via-purple-500 to-pink-400 text-white pb-20">
        {/* Profile Header with Background Image */}
        <div className="relative h-64 overflow-hidden">
          {/* Background Image */}
          <div 
            className="absolute inset-0 bg-cover bg-center"
            style={{ 
              backgroundImage: `url(${userData?.user_profile_image || 'https://via.placeholder.com/800'})`,
            }}
          ></div>
          
          {/* Overlay - Reduced opacity for clearer image */}
          <div className="absolute inset-0 bg-black/30"></div>
          
          <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/60 to-transparent">
            <div className="flex items-end space-x-4">
              <img
                src={userData?.user_profile_image || 'https://via.placeholder.com/100'}
                alt="Profile"
                className="w-24 h-24 rounded-full border-4 border-white shadow-lg object-cover"
              />
              <div className="flex-1">
                <h1 className="text-2xl font-bold">{userData?.name || 'User'}</h1>
                <p className="text-white/80">ID: {userData?.user_profile_id || '-'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Section */}
        <div className="grid grid-cols-3 gap-4 p-4 bg-white/10 backdrop-blur-md mx-4 rounded-xl -mt-6">
          <div className="text-center p-2">
            <p className="text-2xl font-bold">{userData?.followers_count || '0'}</p>
            <p className="text-sm text-white/80">Followers</p>
          </div>
          <div className="text-center p-2 border-x border-white/20">
            <p className="text-2xl font-bold">{userData?.following_count || '0'}</p>
            <p className="text-sm text-white/80">Following</p>
          </div>
          <div className="text-center p-2">
            <p className="text-2xl font-bold">{userData?.user_points || '0'}</p>
            <p className="text-sm text-white/80">Points</p>
          </div>
        </div>

        {/* Bio Section */}
        <div className="p-4 mx-4 mt-4 bg-white/10 backdrop-blur-md rounded-xl">
          <h2 className="text-lg font-semibold mb-2">About Me</h2>
          <p className="text-white/80">{userData?.user_bio || 'No bio yet'}</p>
        </div>

        {/* Options Grid */}
        <div className="grid grid-cols-2 gap-4 p-4">
          {[
            { name: 'Edit Profile', icon: '✏️' },
            { name: 'Transactions', icon: '💰' },
            { name: 'Plans', icon: '⭐' },
            { name: 'Settings', icon: '⚙️' },
            { name: 'Logout', icon: '🚪' }
          ].map((option) => (
            <button
              key={option.name}
              onClick={() => handleOptionClick(option.name)}
              className="flex flex-col items-center justify-center p-6 bg-white/10 backdrop-blur-md rounded-xl hover:bg-white/20 transition-all duration-300"
            >
              <span className="text-2xl mb-2">{option.icon}</span>
              <span className="font-medium">{option.name}</span>
            </button>
          ))}
        </div>

        {/* Achievement Badges */}
        <div className="p-4 mx-4 mt-2 bg-white/10 backdrop-blur-md rounded-xl">
          <h2 className="text-lg font-semibold mb-4">Achievements</h2>
          <div className="flex space-x-4 overflow-x-auto pb-2">
            {['🌟', '💎', '👑', '🎯', '🎮'].map((badge, index) => (
              <div key={index} className="flex-shrink-0 w-12 h-12 bg-white/20 rounded-full flex items-center justify-center text -2xl">
                {badge}
              </div>
            ))}
          </div>
        </div>

        {/* Recharge Bottom Sheet */}
        <RechargeBottomSheet 
          isOpen={showRechargeSheet} 
          onClose={handleCloseRechargeSheet}
          requiredPoints={requiredPoints}
        />

        <BottomNavigation />
      </div>
    </PullToRefresh>
  );
}

export default Profile;