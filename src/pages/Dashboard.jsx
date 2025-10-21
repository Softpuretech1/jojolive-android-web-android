import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { jwtDecode } from 'jwt-decode';
import PullToRefresh from '../components/PullToRefresh';
import { fetchBroadcastList, getRandomCallUnique, registerUserWithGoogle, bindGoogleAccount, fetchUserDetails } from '../components/api';
import { fetchLiveList, joinLiveRoom } from '../services/chametApi';
import RechargeBottomSheet from '../components/RechargeBottomSheet';
import Toast from '../components/Toast';

function Dashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('new');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [showRechargeSheet, setShowRechargeSheet] = useState(false);
  const [requiredPoints, setRequiredPoints] = useState(100);
  const [selectedHostData, setSelectedHostData] = useState(null);
  const [userPoints, setUserPoints] = useState(0);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const scrollContainerRef = useRef(null);
  const fetchingRef = useRef(false);
  const apiInProgressRef = useRef(false);

  const ITEMS_PER_PAGE = 20;

  const categories = [
  //  { id: 'all', name: 'All', icon: '🌟' },
    { id: 'new', name: 'New', icon: '✨' }
   // { id: 'trending', name: 'Trending', icon: '🔥' },
  ];

  const truncateName = (name) => {
    if (!name) return '';
    return name.length > 8 ? name.slice(0, 8) + '..' : name;
  };

  const checkMediaPermissions = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      stream.getTracks().forEach(track => track.stop());
      return true;
    } catch (error) {
      console.error('Media permission error:', error);
      return false;
    }
  };

  const requestMediaPermissions = async () => {
    try {
      setToastMessage('Please allow camera and microphone access');
      setShowToast(true);
      
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      stream.getTracks().forEach(track => track.stop());
      return true;
    } catch (error) {
      console.error('Failed to get media permissions:', error);
      setToastMessage('Camera and microphone access is required for calls');
      setShowToast(true);
      return false;
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('userToken');
    if (token) {
      const getUserDetails = async () => {
        try {
          const response = await fetchUserDetails();
          if (response?.success && response?.result) {
            setUserPoints(response.result.user_points || 0);
            // Save user ID to localStorage
            if (response.result.id) {
              localStorage.setItem('userId', response.result.id.toString());
            }
          }
        } catch (error) {
          console.error('Error fetching user details:', error);
        }
      };
      getUserDetails();
    }
  }, []);

  const fetchData = useCallback(async (pageNum = 1, refresh = false) => {
    if (fetchingRef.current && !refresh) {
      console.log('🚫 Fetch already in progress, skipping...');
      return;
    }
    
    try {
      if (pageNum === 1) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }
      
      console.log(`📥 Fetching page ${pageNum} for category ${selectedCategory}`);
      fetchingRef.current = true;

      let response;
      if (selectedCategory === 'new') {
        response = await fetchBroadcastList(pageNum, ITEMS_PER_PAGE);
        console.log('New category API response:', response);
        
        if (response?.success && response?.result?.data) {
          const filteredData = response.result.data.filter(item => 
            item.user_status === 2 || item.user_status === 3
          );
          
          const formattedData = filteredData.map(item => ({
            roomId: item.user_id,
            roomName: item.name,
            ownerPic: item.user_profile_image,
            isLine: item.user_status,
            countryName: item.user_country || 'India',
            ownerId: item.user_id,
            onLineUserCount: item.watching || 0,
            user_profile_video: item.user_profile_video,
            user_status: item.user_status,
            user_id: item.user_id,
            name: item.name
          }));

          console.log('Formatted data for new category:', formattedData);
          
          if (pageNum === 1) {
            setData(formattedData);
          } else {
            setData(prev => [...prev, ...formattedData]);
          }
          
          setHasMore(pageNum < (response.result.last_page || 1));
          console.log(`✅ Loaded ${formattedData.length} items for page ${pageNum}`);
          console.log('Has more pages:', pageNum < (response.result.last_page || 1));
        } else {
          console.log('No data in response or invalid response structure:', response);
          if (pageNum === 1) {
            setData([]);
          }
          setHasMore(false);
        }
      } else {
        response = await fetchLiveList(pageNum, ITEMS_PER_PAGE, selectedCategory);
        console.log('Live list API response:', response);
        
        if (response?.data) {
          if (pageNum === 1) {
            setData(response.data);
          } else {
            setData(prev => [...prev, ...response.data]);
          }
          setHasMore(response.hasMore);
          console.log(`✅ Loaded ${response.data.length} items for page ${pageNum}`);
        } else {
          if (pageNum === 1) {
            setData([]);
          }
          setHasMore(false);
        }
      }

      setPage(pageNum);
      setError(null);
    } catch (error) {
      console.error('Error fetching data:', error);
      setError('Failed to load data. Please try again.');
      setHasMore(false);
    } finally {
      setLoading(false);
      setLoadingMore(false);
      fetchingRef.current = false;
    }
  }, [selectedCategory]);

  useEffect(() => {
    console.log('Category changed to:', selectedCategory);
    setData([]);
    setPage(1);
    setHasMore(true);
    setError(null);
    fetchData(1, true);
  }, [selectedCategory, fetchData]);

  const handleScroll = useCallback((e) => {
    if (loading || loadingMore || !hasMore || fetchingRef.current) {
      console.log('🚫 Skipping scroll handler:', { loading, loadingMore, hasMore, fetchInProgress: fetchingRef.current });
      return;
    }

    const element = e.target;
    const scrollBottom = element.scrollHeight - element.scrollTop - element.clientHeight;
    
    if (scrollBottom <= 100) {
      console.log(`🔄 Loading more data, current page: ${page}, next page: ${page + 1}`);
      fetchData(page + 1);
    }
  }, [loading, loadingMore, hasMore, page, fetchData]);

  useEffect(() => {
    const scrollContainer = scrollContainerRef.current;
    if (scrollContainer) {
      scrollContainer.addEventListener('scroll', handleScroll);
      return () => scrollContainer.removeEventListener('scroll', handleScroll);
    }
  }, [handleScroll]);

  const handleRefresh = useCallback(async () => {
    await fetchData(1, true);
  }, [fetchData]);

  const handleCardClick = useCallback(async (item) => {
    try {
      if (selectedCategory === 'new' && item.user_profile_video) {

        navigate('/profiledetail', {
        state: {
        selectedIndex: item.user_id
      }
    });
        
        // navigate('/video-player', {
        //   state: {
        //     videoUrl: item.user_profile_video,
        //     userData: {
        //       name: item.roomName || item.name,
        //       user_country: item.countryName,
        //       user_profile_image: item.ownerPic,
        //       user_id: item.ownerId || item.user_id,
        //       user_status: item.user_status,
        //       fromCategory: selectedCategory
        //     }
        //   }
        // });
        // return;
      }

      const joinResponse = await joinLiveRoom(item);
      if (joinResponse.success && joinResponse.data) {
        navigate('/video-player', {
          state: {
            videoUrl: joinResponse.data.pullUrl || joinResponse.data.authPullUrl,
            userData: {
              name: joinResponse.data.roomName,
              user_country: joinResponse.data.countryName,
              user_profile_image: joinResponse.data.ownerPic,
              user_id: joinResponse.data.ownerId,
              fromCategory: selectedCategory
            }
          }
        });
      } else {
        console.error('Failed to join room:', joinResponse);
      }
    } catch (error) {
      console.error('Failed to join room:', error);
    }
  }, [navigate, selectedCategory]);

  const handleCallClick = async (e, item) => {
    e.stopPropagation();
    const token = localStorage.getItem('userToken');
    
    if (apiInProgressRef.current) return;
    
    if (!token) {
      setRequiredPoints(100);
      setSelectedHostData(item);
      setShowRechargeSheet(true);
      return;
    }

    // Check for media permissions first
    const hasPermissions = await checkMediaPermissions();
    if (!hasPermissions) {
      const granted = await requestMediaPermissions();
      if (!granted) {
        return;
      }
    }

    try {
      apiInProgressRef.current = true;
      
      if (selectedCategory === 'all' || selectedCategory === 'trending') {
        const randomCallResponse = await getRandomCallUnique();
        console.log('Random call response:', randomCallResponse);
        
        if (randomCallResponse?.success && randomCallResponse?.result) {
          const { receiver_user_id } = randomCallResponse.result;
          
          navigate('/calling', { 
            state: { 
              hostData: {
                user_id: receiver_user_id,
                name: item.name,
                user_profile_image: item.ownerPic
              }
            } 
          });
        } else {
          console.error('Invalid random call response:', randomCallResponse);
          if (randomCallResponse?.error === "Don't have enough Coins to Call.") {
            setRequiredPoints(100);
            setSelectedHostData(item);
            setShowRechargeSheet(true);
          }
        }
      } else {
        navigate('/calling', { 
          state: { 
            hostData: {
              ...item,
              user_id: item.user_id || item.ownerId,
            }
          } 
        });
      }
    } catch (error) {
      console.error('Error initiating call:', error);
      if (error.response?.data?.error === "Don't have enough Coins to Call.") {
        setRequiredPoints(100);
        setSelectedHostData(item);
        setShowRechargeSheet(true);
      }
    } finally {
      apiInProgressRef.current = false;
    }
  };

  const handleGoogleSuccess = async (response) => {
    try {
      if (!response.credential) {
        console.error('Google Login Failed: No credential received.');
        alert('Google login failed. Please try again.');
        return;
      }

      setLoading(true);
      setError('');

      const loginType = localStorage.getItem('loginType');
      if (loginType === 'temporary') {
        const decodedToken = jwtDecode(response.credential);
        const bindResponse = await bindGoogleAccount({
          name: decodedToken.name,
          user_login_id: decodedToken.sub,
          email: decodedToken.email
        });

        if (bindResponse.success) {
          navigate('/dashboard');
          return;
        } else {
          throw new Error(bindResponse.message || 'Failed to bind Google account');
        }
      }

      const apiResponse = await registerUserWithGoogle(response.credential);
      
      if (apiResponse?.result?.token) {
        localStorage.setItem('userToken', apiResponse.result.token);
        navigate('/dashboard');
      } else {
        setError('Login failed. Please try again.');
      }
    } catch (error) {
      console.error('Registration Error:', error);
      setError(error.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleFailure = (error) => {
    console.error('Google Login Failed:', error);
    setError('Google login failed. Please try again.');
  };

  const handleCloseRechargeSheet = () => {
    setShowRechargeSheet(false);
  };

  const userToken = localStorage.getItem('userToken');
  const shouldShowGoogleLogin = localStorage.getItem('loginType') === 'temporary' || (!userToken || userToken.trim() === '');

  const getStatusLabel = (status) => {
    switch (status) {
      case 2:
        return 'LIVE';
      case 3:
        return 'BUSY';
      default:
        return 'AWAY';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 2:
        return 'bg-yellow-500';
      case 3:
        return 'bg-gray-500';
      default:
        return 'bg-red-500';
    }
  };

  const renderItems = () => {
    return data.map((item) => (
      <div
        key={item.roomId}
        onClick={() => handleCardClick(item)}
        className="relative rounded-xl overflow-hidden aspect-[3/4] group cursor-pointer"
      >
        <img
          src={item.ownerPic}
          alt={item.roomName || "Live Stream"}
          className="w-full h-full object-cover transition-transform group-hover:scale-110"
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = 'https://via.placeholder.com/300';
          }}
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent">
          {selectedCategory === 'new' ? (
            <span className={`absolute top-2 left-2 ${getStatusColor(item.user_status)} text-white text-xs px-2 py-1 rounded-full`}>
              {getStatusLabel(item.user_status)}
            </span>
          ) : item.isLine === 1 && (
            <span className="absolute top-2 left-2 bg-red-500 text-white text-xs px-2 py-1 rounded-full">
              LIVE
            </span>
          )}
          <div className="absolute bottom-0 left-0 right-0 p-3">
            <div className="flex justify-between items-end">
              <div>
                <h3 className="text-white font-semibold truncate max-w-[150px]">{truncateName(item.roomName)}</h3>
                <div className="flex items-center space-x-2 text-white/80 text-sm">
                  <span>🌍 {item.countryName}</span>
                </div>
              </div>
              <div className="relative">
                <div className="absolute inset-0 animate-ping bg-gradient-to-r from-pink-500 to-purple-500 rounded-full opacity-75"></div>
                <div className="absolute -inset-1 animate-pulse bg-gradient-to-r from-pink-500 to-purple-500 rounded-full opacity-50"></div>
                <button
                  onClick={(e) => handleCallClick(e, item)}
                  className="relative bg-gradient-to-r from-pink-500 to-purple-500 p-2 rounded-full shadow-lg transform transition-all hover:scale-110 active:scale-95 hover:rotate-12"
                >
                  <svg className="w-6 h-6 text-white animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    ));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-700 via-purple-500 to-pink-400 flex flex-col">
      <div className="fixed top-0 left-0 right-0 z-50 bg-black/20 backdrop-blur-md">
        <div className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-bold text-white">Discover</h1>
            <div className="flex items-center">
              {shouldShowGoogleLogin && (
                <div className="mr-2">
                  <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={handleGoogleFailure}
                    size="medium"
                    theme="filled_black"
                    shape="circle"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex space-x-2 overflow-x-auto pb-2 scrollbar-hide">
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-full whitespace-nowrap transition-all ${
                  selectedCategory === category.id
                    ? 'bg-white text-purple-600'
                    : 'bg-white/10 text-white'
                }`}
              >
                <span>{category.icon}</span>
                <span>{category.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div 
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto pt-36 overscroll-contain"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        <PullToRefresh onRefresh={handleRefresh}>
          {loading && !data.length ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white"></div>
            </div>
          ) : error ? (
            <div className="p-4 text-center text-red-400">{error}</div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 p-4">
                {renderItems()}
              </div>
              
              {loadingMore && (
                <div className="p-4 flex justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-white"></div>
                </div>
              )}
              
              {!hasMore && data.length > 0 && (
                <p className="text-white/60 text-center p-4">No more profiles to load</p>
              )}
            </>
          )}
        </PullToRefresh>
      </div>

      <RechargeBottomSheet 
        isOpen={showRechargeSheet} 
        onClose={handleCloseRechargeSheet}
        requiredPoints={requiredPoints}
      />

      {showToast && (
        <Toast
          message={toastMessage}
          type="info"
          duration={3000}
          onClose={() => setShowToast(false)}
        />
      )}
    </div>
  );
}

export default Dashboard;