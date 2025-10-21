import React, { useState, useEffect } from 'react';

const PermissionsManager = ({ onPermissionsGranted }) => {
  const [step, setStep] = useState(1);
  const [permissionsStatus, setPermissionsStatus] = useState({
    notifications: false,
    camera: false,
    microphone: false,
    location: false
  });

  useEffect(() => {
    // Check if all required permissions are granted
    if (Object.values(permissionsStatus).every(status => status)) {
      onPermissionsGranted();
    }
  }, [permissionsStatus, onPermissionsGranted]);

  const requestNotificationPermission = async () => {
    try {
      if ('Notification' in window) {
        const permission = await Notification.requestPermission();
        setPermissionsStatus(prev => ({
          ...prev,
          notifications: permission === 'granted'
        }));
        
        if (permission === 'granted') {
          // Show a test notification
          new Notification('jojoLive', {
            body: 'Notifications enabled successfully!',
            icon: '/vite.svg'
          });
        }
      }
      setStep(2);
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      setStep(2);
    }
  };

  const requestCameraAndMicrophonePermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: true, 
        audio: true 
      });
      
      // Check if we got both permissions
      const tracks = stream.getTracks();
      const hasVideo = tracks.some(track => track.kind === 'video');
      const hasAudio = tracks.some(track => track.kind === 'audio');
      
      setPermissionsStatus(prev => ({
        ...prev,
        camera: hasVideo,
        microphone: hasAudio
      }));
      
      // Stop the stream after checking
      tracks.forEach(track => track.stop());
      
      setStep(3);
    } catch (error) {
      console.error('Error requesting camera/microphone permission:', error);
      setStep(3);
    }
  };

  const requestLocationPermission = async () => {
    try {
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            setPermissionsStatus(prev => ({
              ...prev,
              location: true
            }));
            setStep(4);
          },
          (error) => {
            console.error('Error getting location:', error);
            setStep(4);
          }
        );
      } else {
        setStep(4);
      }
    } catch (error) {
      console.error('Error requesting location permission:', error);
      setStep(4);
    }
  };

  const handleSkip = () => {
    onPermissionsGranted();
  };

  const handleContinue = () => {
    onPermissionsGranted();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center">
      <div className="bg-gradient-to-br from-purple-900 to-indigo-800 p-6 rounded-2xl max-w-md w-full shadow-2xl">
        <h2 className="text-2xl font-bold text-white text-center mb-4">
          {step === 1 && "Enable Notifications"}
          {step === 2 && "Camera & Microphone Access"}
          {step === 3 && "Location Access"}
          {step === 4 && "All Set!"}
        </h2>
        
        <div className="mb-6">
          {step === 1 && (
            <div className="text-center">
              <div className="bg-white/20 p-4 rounded-xl mb-4">
                <svg className="w-16 h-16 mx-auto text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
              </div>
              <p className="text-white/90 mb-4">
                Enable notifications to stay updated with messages, calls, and important updates.
              </p>
            </div>
          )}
          
          {step === 2 && (
            <div className="text-center">
              <div className="flex justify-center space-x-4 mb-4">
                <div className="bg-white/20 p-4 rounded-xl">
                  <svg className="w-12 h-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="bg-white/20 p-4 rounded-xl">
                  <svg className="w-12 h-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                  </svg>
                </div>
              </div>
              <p className="text-white/90 mb-4">
                Allow camera and microphone access to make video calls and connect with others.
              </p>
            </div>
          )}
          
          {step === 3 && (
            <div className="text-center">
              <div className="bg-white/20 p-4 rounded-xl mb-4">
                <svg className="w-16 h-16 mx-auto text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <p className="text-white/90 mb-4">
                Share your location to discover nearby users and personalize your experience.
              </p>
            </div>
          )}
          
          {step === 4 && (
            <div className="text-center">
              <div className="bg-white/20 p-4 rounded-xl mb-4">
                <svg className="w-16 h-16 mx-auto text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-white/90 mb-4">
                You're all set! Enjoy the full experience of jojoLive.
              </p>
            </div>
          )}
        </div>
        
        {/* Progress Indicator */}
        <div className="flex justify-center space-x-2 mb-6">
          {[1, 2, 3, 4].map((i) => (
            <div 
              key={i}
              className={`h-2 rounded-full transition-all ${
                i === step ? 'w-8 bg-pink-500' : 'w-2 bg-white/30'
              }`}
            ></div>
          ))}
        </div>
        
        <div className="flex space-x-3">
          {step < 4 ? (
            <>
              <button 
                onClick={handleSkip} 
                className="flex-1 py-3 rounded-xl bg-white/10 text-white font-medium hover:bg-white/20 transition-all"
              >
                Skip
              </button>
              <button 
                onClick={
                  step === 1 ? requestNotificationPermission : 
                  step === 2 ? requestCameraAndMicrophonePermission : 
                  requestLocationPermission
                } 
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-pink-500 to-purple-500 text-white font-medium hover:opacity-90 transition-all"
              >
                Allow
              </button>
            </>
          ) : (
            <button 
              onClick={handleContinue} 
              className="w-full py-3 rounded-xl bg-gradient-to-r from-pink-500 to-purple-500 text-white font-medium hover:opacity-90 transition-all"
            >
              Continue
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default PermissionsManager;