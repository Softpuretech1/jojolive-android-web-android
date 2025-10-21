import React, { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import TRTC from "trtc-js-sdk";
import TencentCloudChat from "@tencentcloud/chat";
import { getCallUnique, callStartEndPrivateCall } from "../components/api";
import RechargeBottomSheet from "../components/RechargeBottomSheet";

const APP_ID = 20027684;
const timeout = 20 * 1000;

const CallingScreen = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { hostData } = location.state || {};
  const [callDuration, setCallDuration] = useState(0);
  const [callStatus, setCallStatus] = useState("connecting");
  const [error, setError] = useState(null);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [maxCallDuration, setMaxCallDuration] = useState(null);
  const [uniqueCallId, setUniqueCallId] = useState(null);
  const [userPoints, setUserPoints] = useState(null);
  const [toast, setToast] = useState({ show: false, message: "", type: "" });
  const [showRechargeSheet, setShowRechargeSheet] = useState(false);
  const [requiredPoints, setRequiredPoints] = useState(0);
  const [isWindowFocused, setIsWindowFocused] = useState(true);
  const [isSecurityActive, setIsSecurityActive] = useState(false);

  const myUserId = localStorage.getItem('userId') || "";
  
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const clientRef = useRef(null);
  const chatRef = useRef(null);
  const hasJoinedRef = useRef(false);
  const timerRef = useRef(null);
  const callStartedRef = useRef(false);
  const callEndedRef = useRef(false);
  const connectionErrorTimerRef = useRef(null);
  const streamArrivalTimerRef = useRef(null);
  const inviteIdRef = useRef(null);
  const videoContainerRef = useRef(null);
  const securityTimeoutRef = useRef(null);
  const lastFPSRef = useRef(30);
  const fpsCheckIntervalRef = useRef(null);
  const frameCountRef = useRef(0);
  const rafIdRef = useRef(null);

  useEffect(() => {
    // Initialize FPS monitoring
    const startFPSMonitoring = () => {
      const checkFPS = () => {
        frameCountRef.current = 0;
        rafIdRef.current = requestAnimationFrame(function count() {
          frameCountRef.current++;
          rafIdRef.current = requestAnimationFrame(count);
        });

        setTimeout(() => {
          if (rafIdRef.current) {
            cancelAnimationFrame(rafIdRef.current);
          }
          
          // If FPS drops significantly, it might indicate screen recording
          if (frameCountRef.current < lastFPSRef.current / 2) {
            console.log("⚠️ Significant FPS drop detected - possible screen recording");
            setIsSecurityActive(true);
            handleEndCall("fps_drop_detected");
          }
          
          lastFPSRef.current = frameCountRef.current;
        }, 1000);
      };

      fpsCheckIntervalRef.current = setInterval(checkFPS, 3000);
    };

    startFPSMonitoring();

    return () => {
      if (fpsCheckIntervalRef.current) {
        clearInterval(fpsCheckIntervalRef.current);
      }
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const securityStyles = document.createElement('style');
    securityStyles.textContent = `
      .secure-video-container {
        -webkit-user-select: none !important;
        -ms-user-select: none !important;
        user-select: none !important;
        -webkit-touch-callout: none !important;
        pointer-events: none !important;
      }

      .security-overlay {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0);
        pointer-events: none;
        z-index: 9999;
        mix-blend-mode: difference;
      }

      .security-active {
        filter: brightness(0);
        background: #000;
      }

      @media print {
        body * {
          display: none !important;
        }
      }

      @-moz-document url-prefix() {
        .secure-video-container {
          -moz-user-select: none !important;
        }
      }
    `;
    document.head.appendChild(securityStyles);

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setIsSecurityActive(true);
        if (securityTimeoutRef.current) {
          clearTimeout(securityTimeoutRef.current);
        }
        handleEndCall("visibility_changed");
      }
    };

    const handleFocus = () => {
      setIsWindowFocused(true);
      setIsSecurityActive(false);
      if (videoContainerRef.current) {
        videoContainerRef.current.style.display = 'block';
      }
    };

    const handleBlur = () => {
      setIsWindowFocused(false);
      setIsSecurityActive(true);
      if (videoContainerRef.current) {
        videoContainerRef.current.style.display = 'none';
      }
      handleEndCall("window_unfocused");
    };

    const handleKeyDown = (e) => {
      // Detect common screenshot shortcuts
      if (
        (e.key === 'PrintScreen') ||
        (e.ctrlKey && e.shiftKey && e.key === 'I') ||
        (e.ctrlKey && e.shiftKey && e.key === 'C') ||
        (e.metaKey && e.shiftKey && e.key === '3') ||
        (e.metaKey && e.shiftKey && e.key === '4')
      ) {
        e.preventDefault();
        setIsSecurityActive(true);
        handleEndCall("screenshot_attempted");
        return false;
      }
    };

    const handleTouchStart = (e) => {
      if (e.touches.length >= 3) {
        e.preventDefault();
        setIsSecurityActive(true);
        handleEndCall("multi_touch_detected");
        return false;
      }
    };

    const handleContextMenu = (e) => {
      e.preventDefault();
      return false;
    };

    // Detect screen capture API
    if ('mediaDevices' in navigator && 'getDisplayMedia' in navigator.mediaDevices) {
      const originalGetDisplayMedia = navigator.mediaDevices.getDisplayMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getDisplayMedia = async function() {
        setIsSecurityActive(true);
        handleEndCall("screen_capture_attempted");
        throw new Error('Screen capture is not allowed');
      };
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('touchstart', handleTouchStart, { passive: false });
    document.addEventListener('contextmenu', handleContextMenu);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.head.removeChild(securityStyles);
      if (securityTimeoutRef.current) {
        clearTimeout(securityTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let interval;
    
    if (callStatus === "ongoing") {
      if (!callStartedRef.current && uniqueCallId) {
        callStartedRef.current = true;
        console.log("🟢 TIMER STARTED - Calling start API");
        callStartEndPrivateCall(uniqueCallId, hostData.user_id, true)
          .then(response => {
            console.log("✅ Call start API response:", response);
          })
          .catch(error => {
            console.error("❌ Call start API error:", error);
          });
      }
      
      interval = setInterval(() => {
        setCallDuration(prev => {
          if (maxCallDuration !== null && prev >= maxCallDuration) {
            clearInterval(interval);
            handleEndCall("timer_expired");
            return prev;
          }
          return prev + 1;
        });
      }, 1000);
    } else if (callStatus === "ended" && !callEndedRef.current && callStartedRef.current && uniqueCallId) {
      endCallAPI("status_changed");
    }
    
    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [callStatus, maxCallDuration, uniqueCallId, hostData]);

  useEffect(() => {
    if (toast.show) {
      const timer = setTimeout(() => {
        setToast({ ...toast, show: false });
      }, 3000);
      
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const endCallAPI = async (reason) => {
    if (callEndedRef.current) return;
    
    callEndedRef.current = true;
    console.log(`🔴 TIMER STOPPED - Calling end API (Reason: ${reason})`);
    
    try {
      const response = await callStartEndPrivateCall(uniqueCallId, hostData.user_id, false);
      console.log("✅ Call end API response:", response);
    } catch (error) {
      console.error("❌ Call end API error:", error);
    }
  };

  useEffect(() => {
    const initCall = async () => {
      if (!myUserId) {
        setError("User not logged in");
        setCallStatus("error");
        return;
      }
      
      if (!hostData?.user_id) {
        setError("No host data provided");
        setCallStatus("error");
        return;
      }

      try {
        await initializeCall();
        hasJoinedRef.current = true;
      } catch (err) {
        setError(err.message);
        setCallStatus("error");
      }
    };

    if (!hasJoinedRef.current) {
      initCall();
    }

    return () => {
      if (callStartedRef.current && !callEndedRef.current && uniqueCallId) {
        endCallAPI("component_unmounted");
      }
      cleanupCall();
    };
  }, [hostData, myUserId]);

  useEffect(() => {
    if ((callStatus === "connecting" || callStatus === "ringing") && !connectionErrorTimerRef.current) {
      connectionErrorTimerRef.current = setTimeout(() => {
        console.log("⚠️ Connection timeout - ending call");
        handleEndCall("connection_timeout");
      }, 30000);
    } else if (callStatus !== "connecting" && callStatus !== "ringing" && connectionErrorTimerRef.current) {
      clearTimeout(connectionErrorTimerRef.current);
      connectionErrorTimerRef.current = null;
    }

    return () => {
      if (connectionErrorTimerRef.current) {
        clearTimeout(connectionErrorTimerRef.current);
        connectionErrorTimerRef.current = null;
      }
    };
  }, [callStatus]);

  const sendInvite = async (receiver_user_id, userSig, unique_call_id, points) => {
    try {
      if (!receiver_user_id || !userSig || !myUserId) {
        throw new Error("Missing required parameters for chat invite");
      }

      chatRef.current = TencentCloudChat.create({ SDKAppID: APP_ID });

      await chatRef.current.login({
        userID: myUserId.toString(),
        userSig
      });

      return new Promise((resolve, reject) => {
        chatRef.current.on(TencentCloudChat.EVENT.SDK_READY, async () => {
          try {
            console.log("📱 Sending invite with caller_points:", points);
            
            const inviteResult = await chatRef.current.invite({
              userID: receiver_user_id.toString(),
              data: JSON.stringify({
                type: "live",
                caller_id: myUserId.toString(),
                caller_name: localStorage.getItem("name") || "User",
                call_time: new Date().getTime(),
                caller_image: localStorage.getItem("userProfileImage") || "https://admin.eatsuru.com/profileimages/app_logo.jpg",
                unique_id: unique_call_id.toString(),
                caller_points: points.toString()
              }),
              timeout: Number(timeout),
              onlineUserOnly: true,
              offlinePushInfo: { desc: "Incoming video call" }
            });

            inviteIdRef.current = inviteResult.inviteID;
            console.log("📞 Invitation sent with ID:", inviteIdRef.current);
            
            resolve(inviteResult);
          } catch (error) {
            reject(error);
          }
        });

        chatRef.current.on(TencentCloudChat.EVENT.SDK_NOT_READY, () => {
          reject(new Error("Chat SDK not ready"));
        });

        chatRef.current.addSignalingListener("INVITEE_ACCEPTED", (event) => {
          if (event.data.data === "Invite Accept") {
            setCallStatus("connecting");
          }
        });

        chatRef.current.addSignalingListener("INVITEE_REJECTED", () => {
          handleEndCall("invitee_rejected");
          navigate('/dashboard');
        });

        chatRef.current.addSignalingListener("INVITATION_TIMEOUT", () => {
          console.log("⚠️ Invitation timeout - invitee didn't respond");
          handleEndCall("invitation_timeout");
        });
      });
    } catch (err) {
      throw err;
    }
  };

  const cancelInvitation = async () => {
    if (chatRef.current && inviteIdRef.current) {
      try {
        console.log("🚫 Cancelling invitation with ID:", inviteIdRef.current);
        await chatRef.current.cancel({
          inviteID: inviteIdRef.current,
          data: JSON.stringify({
            reason: "call_cancelled_by_caller"
          })
        });
        console.log("✅ Invitation cancelled successfully");
      } catch (error) {
        console.error("❌ Error cancelling invitation:", error);
      }
    }
  };

  const initializeCall = async () => {
    if (isJoining) return;
    setIsJoining(true);

    try {
      const callResponse = await getCallUnique(hostData.user_id);
      
      if (!callResponse?.success && callResponse?.error === "Don't have enough Coins to Call.") {
        setRequiredPoints(100);
        setShowRechargeSheet(true);
        await cleanupCall();
        setCallStatus("ended");
        return;
      }
      
      if (!callResponse?.success) {
        throw new Error(callResponse?.error || "Failed to get call unique ID");
      }

      const { user_sig: userSig, unique_call_id, user_points, receiver_call_rate } = callResponse.result;
      
      setUniqueCallId(unique_call_id);
      console.log("🔑 Unique Call ID set:", unique_call_id);
      
      setUserPoints(user_points);
      console.log("💰 User Points set:", user_points);
      
      if (user_points && receiver_call_rate) {
        const maxDuration = Math.floor(user_points / receiver_call_rate) - 10;
        setMaxCallDuration(maxDuration);
      }

      if (!unique_call_id || !userSig) {
        throw new Error("Invalid call data received");
      }

      await cleanupCall();

      await sendInvite(hostData.user_id, userSig, unique_call_id, user_points);

      clientRef.current = TRTC.createClient({
        mode: "rtc",
        sdkAppId: APP_ID,
        userId: myUserId.toString(),
        userSig: userSig,
        useStringRoomId: true
      });

      setupEventHandlers();

      localStreamRef.current = TRTC.createStream({
        userId: myUserId.toString(),
        audio: true,
        video: true,
      });

      await localStreamRef.current.initialize();
      await clientRef.current.join({ roomId: unique_call_id.toString() });
      
      setCallStatus("ringing");
      
      localStreamRef.current.play("localVideo");
      await clientRef.current.publish(localStreamRef.current);

      streamArrivalTimerRef.current = setTimeout(() => {
        if (callStatus !== "ongoing") {
          console.log("⚠️ Stream arrival timeout - no stream received within 30 seconds");
          handleEndCall("stream_timeout");
        }
      }, 30000);

    } catch (err) {
      setError(err.message);
      setCallStatus("error");
    } finally {
      setIsJoining(false);
    }
  };

  const showToast = (message, type = "info") => {
    setToast({
      show: true,
      message,
      type
    });
  };

  const setupEventHandlers = () => {
    if (!clientRef.current) return;

    clientRef.current.on("stream-added", async (event) => {
      const remoteStream = event.stream;
      await clientRef.current.subscribe(remoteStream);
    });

    clientRef.current.on("stream-subscribed", (event) => {
      const remoteStream = event.stream;
      remoteStreamRef.current = remoteStream;
      remoteStream.play("remoteVideo");
      setCallStatus("ongoing");
      setCallDuration(0);
      
      if (streamArrivalTimerRef.current) {
        clearTimeout(streamArrivalTimerRef.current);
        streamArrivalTimerRef.current = null;
      }
    });

    clientRef.current.on("stream-removed", (event) => {
      console.log("⚠️ Stream removed event:", event);
      handleEndCall("stream_removed");
    });

    clientRef.current.on("stream-unsubscribed", (event) => {
      console.log("⚠️ Stream unsubscribed event:", event);
      handleEndCall("stream_unsubscribed");
    });

    clientRef.current.on("peer-leave", (event) => {
      console.log("⚠️ Peer left event:", event);
      handleEndCall("peer_left");
    });

    clientRef.current.on("client-banned", (event) => {
      console.log("⚠️ Client banned event:", event);
      handleEndCall("client_banned");
    });

    clientRef.current.on("error", (error) => {
      console.error("⚠️ TRTC error:", error);
      setError(`Call error: ${error.message || "Unknown error"}`);
      
      if (error.code === 'ICE_TRANSPORT_ERROR' || 
          error.code === 'ICE_CONNECTION_TIMEOUT' ||
          error.code === 'PEER_CONNECTION_FAILED') {
        console.log("⚠️ Connection error detected - ending call");
        handleEndCall("connection_error");
      } else {
        setCallStatus("error");
      }
    });

    clientRef.current.on("network-quality", (event) => {
      console.log("Network quality update:", event);
      
      if (event.uplinkNetworkQuality === 6 || event.downlinkNetworkQuality === 6) {
        console.log("⚠️ Poor network quality detected");
      }
    });
  };

  const cleanupCall = async () => {
    try {
      if (streamArrivalTimerRef.current) {
        clearTimeout(streamArrivalTimerRef.current);
        streamArrivalTimerRef.current = null;
      }
      
      if (connectionErrorTimerRef.current) {
        clearTimeout(connectionErrorTimerRef.current);
        connectionErrorTimerRef.current = null;
      }
      
      if (localStreamRef.current) {
        localStreamRef.current.stop();
        localStreamRef.current.close();
        localStreamRef.current = null;
      }
      if (remoteStreamRef.current) {
        remoteStreamRef.current.stop();
        remoteStreamRef.current.close();
        remoteStreamRef.current = null;
      }
      if (clientRef.current) {
        try {
          await clientRef.current.leave();
        } catch (err) {
          console.error("Error leaving TRTC room:", err);
        }
        clientRef.current = null;
      }
      if (chatRef.current) {
        try {
          await chatRef.current.logout();
        } catch (err) {
          console.error("Error logging out of chat:", err);
        }
        chatRef.current = null;
      }
      hasJoinedRef.current = false;
    } catch (err) {
      console.error("Cleanup error:", err);
    }
  };

  const handleEndCall = async (reason = "user_ended") => {
    if ((callStatus === "connecting" || callStatus === "ringing") && !callStartedRef.current) {
      await cancelInvitation();
    }
    
    if (callStartedRef.current && !callEndedRef.current && uniqueCallId) {
      await endCallAPI(reason);
    } else if (!callStartedRef.current && !callEndedRef.current && uniqueCallId) {
      console.log(`🔴 Call never started but ending anyway (Reason: ${reason})`);
      await endCallAPI(`never_started_${reason}`);
    }
    
    setCallStatus("ended");
    await cleanupCall();
    
    navigate('/dashboard');
  };

  const handleCloseRechargeSheet = () => {
    setShowRechargeSheet(false);
    navigate('/dashboard');
  };

  const toggleMic = () => {
    if (localStreamRef.current) {
      if (isMicMuted) {
        localStreamRef.current.unmuteAudio();
      } else {
        localStreamRef.current.muteAudio();
      }
      setIsMicMuted(!isMicMuted);
    }
  };

  const toggleCamera = () => {
    if (localStreamRef.current) {
      if (isCameraOff) {
        localStreamRef.current.unmuteVideo();
      } else {
        localStreamRef.current.muteVideo();
      }
      setIsCameraOff(!isCameraOff);
    }
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const getRemainingTime = () => {
    if (maxCallDuration === null || callStatus !== "ongoing") return null;
    const remaining = Math.max(0, maxCallDuration - callDuration);
    return formatDuration(remaining);
  };

  return (
    <div className="fixed inset-0 bg-black">
      <div className="security-overlay"></div>
      <div 
        ref={videoContainerRef} 
        className={`relative h-full secure-video-container ${isSecurityActive ? 'security-active' : ''}`}
      >
        <div id="remoteVideo" className="absolute inset-0 bg-gray-900"></div>
        <div id="localVideo" className="absolute top-4 right-4 w-32 h-48 bg-gray-800 rounded-lg overflow-hidden"></div>
        
        {(!isWindowFocused || isSecurityActive) && (
          <div className="absolute inset-0 bg-black flex items-center justify-center">
            <p className="text-white text-xl">Video paused - Security measure active</p>
          </div>
        )}
        
        <div className="absolute top-4 left-4 bg-black/40 backdrop-blur-sm rounded-lg overflow-hidden">
          <div className="flex items-center p-2">
            <div className="flex flex-col">
              <span className="text-white font-medium">{hostData?.name || "User"}</span>
              <span className="text-white/80 text-sm">
                {callStatus === "connecting" && "Connecting..."}
                {callStatus === "ringing" && "Ringing..."}
                {callStatus === "ongoing" && formatDuration(callDuration)}
                {callStatus === "ended" && "Call Ended" }
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/60">
        <div className="absolute bottom-16 left-0 right-0 flex justify-center gap-6">
          <button 
            className={`w-14 h-14 rounded-full ${isMicMuted ? 'bg-red-500/50' : 'bg-white/10'} flex items-center justify-center`}
            onClick={toggleMic}
          >
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {isMicMuted ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              )}
            </svg>
          </button>

          <button 
            className="w-20 h-20 rounded-full bg-red-500 flex items-center justify-center animate-pulse hover:bg-red-600 transition-colors"
            onClick={() => handleEndCall("user_ended")}
          >
            <svg className="w-8 h-8 text-white rotate-135" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
            </svg>
          </button>

          <button 
            className={`w-14 h-14 rounded-full ${isCameraOff ? 'bg-red-500/50' : 'bg-white/10'} flex items-center justify-center`}
            onClick={toggleCamera}
          >
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {isCameraOff ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {toast.show && (
        <div className={`fixed top-20 left-1/2 transform -translate-x-1/2 px-4 py-2 rounded-lg shadow-lg z-50 ${
          toast.type === 'error' ? 'bg-red-500' : 'bg-green-500'
        } text-white font-medium`}>
          {toast.message}
        </div>
      )}

      <RechargeBottomSheet 
        isOpen={showRechargeSheet} 
        onClose={handleCloseRechargeSheet}
        requiredPoints={requiredPoints}
      />
    </div>
  );
};

export default CallingScreen;