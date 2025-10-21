import React, { useState, useEffect } from 'react';

const InstallPrompt = () => {
  const [showPrompt, setShowPrompt] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [appInfo] = useState({
    name: 'jojoLive - Video Call',
    subtitle: 'Video Call App',
    rating: '4.7',
    reviews: '48.7K',
    downloads: '500K+',
    ageRating: '18+',
    icon: 'https://admin.eatsuru.com/profileimages/app_logo.jpg',//'https://admin.eatsuru.com/profileimages/17413705953682.jpg',
    videos: [
      // 'https://admin.eatsuru.com/video/c.mp4',
      // 'https://admin.eatsuru.com/video/a.mp4',
      // 'https://admin.eatsuru.com/video/b.mp4'
    ],
    description: 'Top App in Entertainment! Watch and connect with new people every day 🌟'
  });

  useEffect(() => {
    const checkIfInstalled = () => {
      const isStandalone = window.matchMedia('(display-mode: standalone)').matches || 
                          window.navigator.standalone || 
                          document.referrer.includes('android-app://');
      
      setIsInstalled(isStandalone);
      return isStandalone;
    };

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowPrompt(true);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      // Don't hide prompt after installation
      // setShowPrompt(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    // Initial check for installation status
    checkIfInstalled();

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (isInstalled) {
      // If already installed, open the app
      window.location.href = window.location.origin;
      return;
    }

    if (!deferredPrompt) {
      window.location.href = 'https://onelink.to/5t9f66';
      return;
    }

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
      // Don't hide prompt after successful installation
      // setShowPrompt(false);
      setIsInstalled(true);
    }
    
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    localStorage.setItem('installPromptDismissed', Date.now().toString());
  };

  const handleAddToWishlist = () => {
    window.location.href = 'https://onelink.to/5t9f66';
    setShowPrompt(false);
  };

  if (!showPrompt) return null;

  return (
    <div className="fixed inset-0 z-50 bg-white overflow-y-auto">
      {/* Header */}
      <div className="p-4">
        <div className="flex items-start space-x-4">
          <img 
            src={appInfo.icon}
            alt={appInfo.name}
            className="w-16 h-16 rounded-xl"
          />
          <div className="flex-1">
            <h1 className="text-xl font-bold text-black">{appInfo.name}</h1>
            <p className="text-sm text-gray-600">{appInfo.subtitle}</p>
          </div>
        </div>

        {/* Stats */}
        <div className="flex justify-between mt-6 bg-gray-50 rounded-xl p-4">
          <div className="text-center">
            <div className="flex items-center justify-center">
              <span className="text-lg font-semibold">{appInfo.rating}</span>
              <span className="text-yellow-500 ml-1">★</span>
            </div>
            <p className="text-sm text-gray-600">{appInfo.reviews}</p>
            <p className="text-xs text-gray-500">reviews</p>
          </div>
          <div className="text-center border-l border-r border-gray-200 px-6">
            <div className="text-lg font-semibold">{appInfo.downloads}</div>
            <p className="text-xs text-gray-500">Downloads</p>
          </div>
          <div className="text-center">
            <div className="inline-block border border-red-500 text-red-500 px-2 py-1 rounded text-sm">
              {appInfo.ageRating}
            </div>
            <p className="text-xs text-gray-500 mt-1">Rated for</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 space-y-3">
          <button
            onClick={handleInstall}
            className={`w-full py-3 font-bold rounded-xl transition-colors ${
              isInstalled 
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'bg-green-600 hover:bg-green-700 text-white'
            }`}
          >
            {isInstalled ? 'Open App' : 'Install'}
          </button>
          
          <button
            onClick={handleAddToWishlist}
            className="w-full py-3 text-green-600 font-medium hover:bg-gray-50 rounded-xl transition-colors flex items-center justify-center border border-green-600"
          >
            <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
            </svg>
            Add to Wishlist
          </button>
        </div>

        <p className="text-xs text-center text-gray-500 mt-2">Contains Ads</p>

        {/* Video Previews */}
        <div className="mt-8">
          <h2 className="text-lg font-semibold mb-4">Preview</h2>
          <div className="grid grid-cols-3 gap-4">
            {appInfo.videos.map((video, index) => (
              <div key={index} className="aspect-[3/4] rounded-xl overflow-hidden bg-black">
                <video
                  className="w-full h-full object-cover"
                  muted
                  autoPlay
                  loop
                  playsInline
                >
                  <source src={video} type="video/mp4" />
                </video>
              </div>
            ))}
          </div>
        </div>

        {/* About Section */}
        <div className="mt-8">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">About this app</h2>
            <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </div>
          <p className="mt-2 text-gray-600">{appInfo.description}</p>
        </div>

        {/* Close Button */}
        <button
          onClick={handleDismiss}
          className="fixed top-4 right-4 p-2 text-gray-500 hover:text-gray-700"
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default InstallPrompt;