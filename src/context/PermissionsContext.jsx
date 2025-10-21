import React, { createContext, useContext, useState, useEffect } from 'react';

const PermissionsContext = createContext(null);

export const PermissionsProvider = ({ children }) => {
  const [permissions, setPermissions] = useState({
    notifications: false,
    camera: false,
    microphone: false,
    location: false
  });
  
  const [permissionsRequested, setPermissionsRequested] = useState(false);

  useEffect(() => {
    // Check if permissions have been requested before
    const hasRequested = localStorage.getItem('permissionsRequested') === 'true';
    setPermissionsRequested(hasRequested);
    
    // Check current permission statuses
    const checkPermissions = async () => {
      // Check notification permission
      if ('Notification' in window) {
        const notificationPermission = Notification.permission;
        setPermissions(prev => ({
          ...prev,
          notifications: notificationPermission === 'granted'
        }));
      }
      
      // Check camera and microphone permissions
      if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const hasCamera = devices.some(device => device.kind === 'videoinput' && device.label);
          const hasMicrophone = devices.some(device => device.kind === 'audioinput' && device.label);
          
          setPermissions(prev => ({
            ...prev,
            camera: hasCamera,
            microphone: hasMicrophone
          }));
        } catch (error) {
          console.error('Error checking media permissions:', error);
        }
      }
      
      // Check location permission
      if ('geolocation' in navigator) {
        navigator.permissions.query({ name: 'geolocation' }).then(result => {
          setPermissions(prev => ({
            ...prev,
            location: result.state === 'granted'
          }));
        }).catch(error => {
          console.error('Error checking location permission:', error);
        });
      }
    };
    
    if (hasRequested) {
      checkPermissions();
    }
  }, []);

  const requestPermissions = async () => {
    try {
      // Request notification permission
      if ('Notification' in window) {
        const notificationPermission = await Notification.requestPermission();
        setPermissions(prev => ({
          ...prev,
          notifications: notificationPermission === 'granted'
        }));
      }
      
      // Request camera and microphone permissions
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
          
          // Check if we got both permissions
          const tracks = stream.getTracks();
          const hasVideo = tracks.some(track => track.kind === 'video');
          const hasAudio = tracks.some(track => track.kind === 'audio');
          
          setPermissions(prev => ({
            ...prev,
            camera: hasVideo,
            microphone: hasAudio
          }));
          
          // Stop the stream after checking
          tracks.forEach(track => track.stop());
        } catch (error) {
          console.error('Error requesting camera/microphone permission:', error);
        }
      }
      
      // Request location permission
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          () => {
            setPermissions(prev => ({
              ...prev,
              location: true
            }));
          },
          (error) => {
            console.error('Error getting location:', error);
          }
        );
      }
      
      // Mark permissions as requested
      localStorage.setItem('permissionsRequested', 'true');
      setPermissionsRequested(true);
      
      return true;
    } catch (error) {
      console.error('Error requesting permissions:', error);
      return false;
    }
  };

  return (
    <PermissionsContext.Provider 
      value={{ 
        permissions, 
        permissionsRequested,
        requestPermissions
      }}
    >
      {children}
    </PermissionsContext.Provider>
  );
};

export const usePermissions = () => {
  const context = useContext(PermissionsContext);
  if (!context) {
    throw new Error('usePermissions must be used within a PermissionsProvider');
  }
  return context;
};