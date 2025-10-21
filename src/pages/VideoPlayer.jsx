import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import flvjs from 'flv.js';
import RechargeBottomSheet from '../components/RechargeBottomSheet';
import { getRandomCallUnique } from '../components/api';

const VideoPlayer = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { videoUrl, userData } = location.state || {};
  const [showRechargeSheet, setShowRechargeSheet] = useState(false);
  const [error, setError] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [viewerCount, setViewerCount] = useState(Math.floor(Math.random() * 1000) + 500);
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const flvPlayerRef = useRef(null);
  const retryAttemptsRef = useRef(0);
  const controlsTimeoutRef = useRef(null);
  const lastTapRef = useRef(0);
  const maxRetryAttempts = 3;
  const apiInProgressRef = useRef(false);

  const truncateName = (name) => {
    if (!name) return 'User';
    return name.length > 12 ? name.slice(0, 12) + '..' : name;
  };

  const getProxiedImageUrl = (url) => {
    if (!url) return 'https://via.placeholder.com/300';
    
    try {
      const urlObj = new URL(url);
      
      // Check if we're on production domain
      if (window.location.hostname === 'meuapp.in') {
        // For production, use the image proxy endpoint
        if (urlObj.hostname === 'ws-img.chametw.com') {
          return `https://meuapp.in/image-proxy${urlObj.pathname}${urlObj.search}`;
        }
      } else {
        // For development, use the Vite proxy
        if (urlObj.hostname === 'ws-img.chametw.com') {
          return `/ws-img.chametw.com${urlObj.pathname}${urlObj.search}`;
        }
      }
      
      return url;
    } catch (e) {
      console.error('Error processing image URL:', e);
      return 'https://via.placeholder.com/300';
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
        setIsFullscreen(true);
        screen.orientation.lock('landscape').catch(() => {});
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
        screen.orientation.unlock();
      }
    } catch (err) {
      console.error('Error toggling fullscreen:', err);
    }
  };

  const handleDoubleTap = (e) => {
    const now = Date.now();
    const timeSinceLastTap = now - lastTapRef.current;
    
    if (timeSinceLastTap < 300) {
      toggleFullscreen();
    }
    
    lastTapRef.current = now;
  };

  const showControlsTemporarily = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    controlsTimeoutRef.current = setTimeout(() => {
      if (!isMuted) {
        setShowControls(false);
      }
    }, 3000);
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  useEffect(() => {
    // Get the stream URL from authPullUrl or fallback to videoUrl
    let streamUrl = userData?.authPullUrl || videoUrl;
    
    // Format the URL correctly for rtmp streams
    if (streamUrl?.startsWith('rtmp://')) {
      // Keep the full path but just change the protocol and add .flv extension
      streamUrl = streamUrl.replace('rtmp://', 'https://') + '.flv';
    }
    
    // Log the stream URL and source
    console.log('Stream URL Source:', userData?.authPullUrl ? 'authPullUrl' : 'videoUrl');
    console.log('Original Stream URL:', userData?.authPullUrl || videoUrl);
    console.log('Modified Stream URL:', streamUrl);
    console.log('Full userData:', userData);
    
    if (!streamUrl || !videoRef.current) return;

    const initializeFlvPlayer = () => {
      if (flvjs.isSupported()) {
        const flvPlayer = flvjs.createPlayer({
          type: 'flv',
          url: streamUrl,
          isLive: true,
          cors: true,
          hasAudio: true,
          hasVideo: true,
          enableStashBuffer: false,
          stashInitialSize: 128,
          lazyLoad: false,
          lazyLoadMaxDuration: 0,
          seekType: 'range',
          liveSyncDuration: 1,
          liveMaxLatencyDuration: 5,
          enableWorker: true,
          autoCleanupSourceBuffer: true
        });

        flvPlayer.attachMediaElement(videoRef.current);
        flvPlayer.load();
        flvPlayer.play().catch(error => {
          console.error('Error playing video:', error);
          videoRef.current.muted = true;
          setIsMuted(true);
          flvPlayer.play();
        });

        flvPlayerRef.current = flvPlayer;

        flvPlayer.on(flvjs.Events.ERROR, (errorType, errorDetail) => {
          console.error('FLV Player Error:', errorType, errorDetail);
          if (retryAttemptsRef.current < maxRetryAttempts) {
            retryAttemptsRef.current++;
            flvPlayer.unload();
            flvPlayer.load();
            flvPlayer.play();
          } else {
            setError(true);
          }
        });

        flvPlayer.on(flvjs.Events.STATISTICS_INFO, (stats) => {
          console.log('FLV Player Stats:', stats);
        });
      } else {
        console.error('FLV is not supported');
        setError(true);
      }
    };

    initializeFlvPlayer();

    const videoElement = videoRef.current;
    
    const onPlaying = () => {
      setIsPlaying(true);
      setIsBuffering(false);
      console.log('Video is playing');
    };

    const onWaiting = () => {
      setIsBuffering(true);
      console.log('Video is buffering');
    };

    const onError = (e) => {
      console.error('Video error:', e);
      if (retryAttemptsRef.current < maxRetryAttempts) {
        retryAttemptsRef.current++;
        if (flvPlayerRef.current) {
          flvPlayerRef.current.unload();
          flvPlayerRef.current.load();
          flvPlayerRef.current.play();
        }
      } else {
        setError(true);
      }
    };

    const onEnded = () => {
      console.log('Video ended');
      setIsPlaying(false);
    };

    videoElement.addEventListener('playing', onPlaying);
    videoElement.addEventListener('waiting', onWaiting);
    videoElement.addEventListener('error', onError);
    videoElement.addEventListener('ended', onEnded);

    return () => {
      if (flvPlayerRef.current) {
        flvPlayerRef.current.pause();
        flvPlayerRef.current.unload();
        flvPlayerRef.current.detachMediaElement();
        flvPlayerRef.current.destroy();
        flvPlayerRef.current = null;
      }
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current);
      }
      videoElement.removeEventListener('playing', onPlaying);
      videoElement.removeEventListener('waiting', onWaiting);
      videoElement.removeEventListener('error', onError);
      videoElement.removeEventListener('ended', onEnded);
    };
  }, [videoUrl, userData]);

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !videoRef.current.muted;
      setIsMuted(videoRef.current.muted);
      showControlsTemporarily();
    }
  };

  const handleCallClick = async () => {
    const token = localStorage.getItem('userToken');
    
    if (apiInProgressRef.current) return;
    
    if (!token) {
      setShowRechargeSheet(true);
      return;
    }

    try {
      apiInProgressRef.current = true;

      // Check if we came from the "All" category
      console.log('Random call Category:', userData?.fromCategory);
      if (userData?.fromCategory === 'all' || userData?.fromCategory === 'trending'){
        const randomCallResponse = await getRandomCallUnique();
        console.log('Random call response:', randomCallResponse);
        
        if (randomCallResponse?.success && randomCallResponse?.result) {
          const { receiver_user_id } = randomCallResponse.result;
          
          navigate('/calling', { 
            state: { 
              hostData: {
                user_id: receiver_user_id,
                name: userData?.name,
                user_profile_image: userData.user_profile_image // Use current stream's image
              }
            } 
          });
        } else {
          console.error('Invalid random call response:', randomCallResponse);
          if (randomCallResponse?.error === "Don't have enough Coins to Call.") {
            setShowRechargeSheet(true);
          }
        }
      } else {
        // Regular call flow for other categories
        navigate('/calling', { 
          state: { 
            hostData: userData 
          }
        });
      }
    } catch (error) {
      console.error('Error initiating call:', error);
      if (error.response?.data?.error === "Don't have enough Coins to Call.") {
        setShowRechargeSheet(true);
      }
    } finally {
      apiInProgressRef.current = false;
    }
  };

  const handleCloseRechargeSheet = () => {
    setShowRechargeSheet(false);
  };

  if (!videoUrl && !userData?.authPullUrl) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center">
        <p className="text-white/80 mb-4">Live stream not available</p>
        <button
          onClick={() => navigate(-1)}
          className="px-6 py-2 bg-white/10 rounded-lg text-white hover:bg-white/20 transition-colors"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div 
      ref={containerRef}
      className="fixed inset-0 bg-black"
      onClick={() => showControlsTemporarily()}
      onDoubleClick={handleDoubleTap}
    >
      {error ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <p className="text-white/80 mb-2">Failed to connect to live stream</p>
            <button
              onClick={() => navigate(-1)}
              className="px-6 py-2 bg-white/10 rounded-lg text-white hover:bg-white/20 transition-colors"
            >
              Go Back
            </button>
          </div>
        </div>
      ) : (
        <>
          <video 
            ref={videoRef}
            className={`absolute inset-0 w-full h-full bg-black ${isFullscreen ? 'object-contain' : 'object-cover'}`}
            playsInline
            muted={isMuted}
            poster={getProxiedImageUrl(userData?.user_profile_image)}
          />

          {(!isPlaying || isBuffering) && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60">
              <div className="flex flex-col items-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white mb-4"></div>
                <p className="text-white/80">Loading stream...</p>
              </div>
            </div>
          )}
        </>
      )}

      <div 
        className={`absolute inset-0 flex flex-col transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="p-4 bg-gradient-to-b from-black/80 to-transparent">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <button
                onClick={() => navigate(-1)}
                className="p-2 rounded-full bg-black/40 backdrop-blur-sm hover:bg-black/60 transition-colors"
              >
                <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>

              <div className="flex items-center space-x-2">
                <img
                  src={getProxiedImageUrl(userData?.user_profile_image)}
                  alt={userData?.name || "User"}
                  className="w-10 h-10 rounded-full object-cover border-2 border-white"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = 'https://via.placeholder.com/40';
                  }}
                />
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-white font-medium">{truncateName(userData?.name)}</span>
                    <span className="flex items-center space-x-1 bg-red-500/80 px-2 py-0.5 rounded-full text-xs text-white">
                      <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span>
                      <span>LIVE</span>
                    </span>
                  </div>
                  <div className="flex items-center space-x-2 text-white/60 text-sm">
                    <span>🌍 {userData?.user_country || "Unknown"}</span>
                    <span>• {viewerCount.toLocaleString()} Views</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-auto">
          <div className="absolute bottom-20 right-6 z-10">
            <button
              onClick={handleCallClick}
              className="bg-gradient-to-r from-pink-500 to-purple-500 rounded-full p-4 shadow-lg hover:shadow-xl transform hover:scale-110 transition-all duration-300 animate-pulse"
            >
              <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
            </button>
          </div>

          <div className="p-4 bg-gradient-to-t from-black/80 to-transparent">
            <div className="flex items-center space-x-4">
              <div className="flex-1 bg-white/10 rounded-full px-4 py-2 text-white/40">
                Send a message...
              </div>
              <button className="p-2 rounded-full bg-white/10">
                <svg className="w-6 h-6 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      <RechargeBottomSheet 
        isOpen={showRechargeSheet} 
        onClose={handleCloseRechargeSheet}
        requiredPoints={100}
      />
    </div>
  );
};

export default VideoPlayer;