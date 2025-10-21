import React, { useEffect, useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { fetchHostDetails, getCallUnique } from '../components/api';
import RechargeBottomSheet from '../components/RechargeBottomSheet';
import BackButton from '../components/BackButton';

const ProfileDetail = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const userId = location.state?.selectedIndex;
  const [host, setHost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [showRechargeSheet, setShowRechargeSheet] = useState(false);
  const [requiredPoints, setRequiredPoints] = useState(0);
  const [callLoading, setCallLoading] = useState(false);
  const apiInProgressRef = useRef(false); // Track if API call is in progress

  useEffect(() => {
    const fetchHostData = async () => {
      if (!userId) {
        console.error('❌ No userId provided!');
        setLoading(false);
        return;
      }

      try {
        const response = await fetchHostDetails(userId);
        if (response.success && response.result) {
          setHost(response.result);
        }
      } catch (error) {
        console.error('❌ Error fetching host details:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchHostData();
  }, [userId]);

  const handleStartCall = async () => {
    // Prevent duplicate API calls
    if (apiInProgressRef.current || callLoading) return;
    
    try {
      setCallLoading(true);
      apiInProgressRef.current = true;
      
      // Check if user has enough points by making a preliminary API call
      const callResponse = await getCallUnique(userId);
      
      if (!callResponse?.success && callResponse?.error === "Don't have enough Coins to Call.") {
        // Show recharge bottom sheet
        setRequiredPoints(100); // Default value, ideally this would come from the API
        setShowRechargeSheet(true);
      } else if (callResponse?.success) {
        // User has enough points, proceed to calling screen
        navigate('/calling', { 
          state: { 
            hostData: {
              ...host,
              user_id: userId
            }
          } 
        });
      } else {
        // Handle other errors
        console.error('Error checking call availability:', callResponse?.error);
      }
    } catch (error) {
      console.error('Error initiating call:', error);
    } finally {
      setCallLoading(false);
      apiInProgressRef.current = false;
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

  if (!host) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-700 via-purple-500 to-pink-400 flex justify-center items-center">
        <p className="text-white text-lg">Profile not found.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-700 via-purple-500 to-pink-400">
      {/* Header Section with Full Background Image */}
      <div className="relative h-80">
        {/* Background Image with Overlay - Removed blur for clear image */}
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ 
            backgroundImage: `url(${host.user_profile_image || 'https://via.placeholder.com/800'})`,
          }}
        >
          {/* Reduced opacity overlay for clearer image */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/20 to-black/40"></div>
        </div>

        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="absolute top-4 left-4 z-10 bg-white/20 p-2 rounded-full backdrop-blur-md hover:bg-white/30 transition-all"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            className="w-6 h-6 text-white"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
            />
          </svg>
        </button>

        {/* Call Button - Added to top right */}
        <button
          onClick={handleStartCall}
          disabled={callLoading}
          className="absolute top-4 right-4 z-10 bg-gradient-to-r from-pink-500 to-purple-500 p-3 rounded-full backdrop-blur-md hover:scale-110 transition-all shadow-lg"
        >
          {callLoading ? (
            <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          ) : (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              className="w-6 h-6 text-white"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
              />
            </svg>
          )}
        </button>

        {/* Profile Info */}
        <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/80 to-transparent">
          <div className="flex items-end space-x-4">
            <img
              src={host.user_profile_image || 'https://via.placeholder.com/100'}
              alt={host.name}
              className="w-24 h-24 rounded-full border-4 border-white shadow-xl object-cover"
            />
            <div className="flex-1">
              <div className="flex items-center space-x-2">
                <h1 className="text-2xl font-bold text-white">{host.name}</h1>
                {host.is_verified && (
                  <span className="bg-blue-500 p-1 rounded-full">
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" />
                    </svg>
                  </span>
                )}
              </div>
              <p className="text-white/80">ID: {host.user_profile_id}</p>
              <div className="flex items-center space-x-2 mt-1">
                <span className="text-white/90">🌍 {host.user_country || 'Unknown'}</span>
                <span className="text-white/90">• {host.user_dob || 'Age: N/A'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className="grid grid-cols-3 gap-4 p-4 bg-white/10 backdrop-blur-md mx-4 rounded-xl -mt-6">
        <div className="text-center p-2">
          <p className="text-2xl font-bold text-white">{host.followers_count || '0'}</p>
          <p className="text-sm text-white/80">Followers</p>
        </div>
        <div className="text-center p-2 border-x border-white/20">
          <p className="text-2xl font-bold text-white">{host.following_count || '0'}</p>
          <p className="text-sm text-white/80">Following</p>
        </div>
        <div className="text-center p-2">
          <p className="text-2xl font-bold text-white">{host.user_points || '0'}</p>
          <p className="text-sm text-white/80">Points</p>
        </div>
      </div>

      {/* About Section */}
      <div className="p-4 mx-4 mt-4 bg-white/10 backdrop-blur-md rounded-xl">
        <h2 className="text-lg font-semibold text-white mb-2">About Me</h2>
        <p className="text-white/80">{host.user_bio || 'No bio available'}</p>
      </div>

      {/* Status and Interests */}
      <div className="p-4 mx-4 mt-4 bg-white/10 backdrop-blur-md rounded-xl">
        <div className="flex items-center justify-between mb-4">
          <span className="text-white font-semibold">Current Status</span>
          <span className={`px-3 py-1 rounded-full text-sm ${
            host.is_host ? 'bg-green-500' : 'bg-gray-500'
          } text-white`}>
            {host.is_host ? '🟢 Online' : '⚪ Offline'}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {['Music', 'Travel', 'Movies', 'Food'].map((interest) => (
            <span key={interest} className="px-3 py-1 bg-white/20 rounded-full text-sm text-white">
              {interest}
            </span>
          ))}
        </div>
      </div>

      {/* Call Button in the middle section - Added as requested */}
      <div className="mx-4 mt-4 mb-24">
        <button
          onClick={handleStartCall}
          disabled={callLoading}
          className="w-full py-4 bg-gradient-to-r from-pink-500 to-purple-500 rounded-xl text-white font-bold text-lg shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-3"
        >
          {callLoading ? (
            <>
              <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>Connecting...</span>
            </>
          ) : (
            <>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                className="w-7 h-7 animate-pulse"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                />
              </svg>
              <span>Start Video Call Now</span>
            </>
          )}
        </button>
      </div>

      {/* Action Buttons */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-black/20 backdrop-blur-md">
        <div className="flex gap-4 max-w-md mx-auto">
          <button
            onClick={() => setIsFollowing(!isFollowing)}
            className={`flex-1 py-3 rounded-xl font-semibold transition-all ${
              isFollowing 
                ? 'bg-white/20 text-white' 
                : 'bg-white/10 text-white'
            }`}
          >
            {isFollowing ? '✓ Following' : '+ Follow'}
          </button>
          <button 
            onClick={handleStartCall}
            disabled={callLoading}
            className="flex-1 bg-gradient-to-r from-pink-500 to-purple-500 py-3 rounded-xl text-white font-semibold hover:opacity-90 transition-all flex items-center justify-center gap-2"
          >
            {callLoading ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Connecting...</span>
              </>
            ) : (
              <>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  className="w-5 h-5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                  />
                </svg>
                <span>Start Call</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Recharge Bottom Sheet */}
      <RechargeBottomSheet 
        isOpen={showRechargeSheet} 
        onClose={handleCloseRechargeSheet}
        requiredPoints={requiredPoints}
      />
    </div>
  );
};

export default ProfileDetail;