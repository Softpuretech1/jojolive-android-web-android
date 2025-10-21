import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BackButton from '../components/BackButton';

const Settings = () => {
  const navigate = useNavigate();
  const [selectedOption, setSelectedOption] = useState(null);
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const settingsOptions = [
    {
      title: 'Privacy Policy',
      icon: '🔒',
      description: 'Read our privacy policy',
      content: `
        <div class="prose prose-invert max-w-none">
          <h1>Privacy Policy</h1>
          
          <p>Last updated: March 14, 2024</p>

          <p>This Privacy Policy describes Our policies and procedures on the collection, use and disclosure of Your information when You use the Service and tells You about Your privacy rights and how the law protects You.</p>

          <h2>Information We Collect</h2>
          <ul>
            <li>Account Information: When you create an account, we collect your name, email address, and profile picture.</li>
            <li>Usage Data: We collect information about how you use our service, including your viewing history and interaction patterns.</li>
            <li>Device Information: We collect information about the device you use to access our service.</li>
          </ul>

          <h2>How We Use Your Information</h2>
          <ul>
            <li>To provide and maintain our Service</li>
            <li>To notify you about changes to our Service</li>
            <li>To provide customer support</li>
            <li>To gather analysis or valuable information so that we can improve our Service</li>
          </ul>

          <h2>Data Security</h2>
          <p>The security of Your Personal Data is important to us. We implement appropriate technical and organizational measures to protect your data.</p>

          <h2>Contact Us</h2>
          <p>If you have any questions about this Privacy Policy, You can contact us at jojoliveofficials@gmail.com</p>
        </div>
      `
    },
    {
      title: 'Terms & Conditions',
      icon: '📜',
      description: 'View our terms and conditions',
      content: `
        <div class="prose prose-invert max-w-none">
          <h1>Terms and Conditions</h1>
          
          <p>Last updated: March 14, 2024</p>

          <p>Please read these terms and conditions carefully before using Our Service.</p>

          <h2>Interpretation and Definitions</h2>
          <p>The words of which the initial letter is capitalized have meanings defined under the following conditions.</p>

          <h2>User Accounts</h2>
          <ul>
            <li>You must be at least 18 years old to use this service</li>
            <li>You are responsible for maintaining the security of your account</li>
            <li>You must not share your account credentials with others</li>
          </ul>

          <h2>Prohibited Activities</h2>
          <ul>
            <li>Violating any applicable laws or regulations</li>
            <li>Impersonating others or providing false information</li>
            <li>Attempting to gain unauthorized access to our systems</li>
          </ul>

          <h2>Content Guidelines</h2>
          <p>Users must follow our content guidelines and community standards when using the service.</p>

          <h2>Changes to Terms</h2>
          <p>We reserve the right to modify these terms at any time. We will notify users of any material changes.</p>
        </div>
      `
    },
    {
      title: 'Contact Us',
      icon: 'ℹ️',
      description: 'Learn more about jojoLive',
      content: `
        <div class="prose prose-invert max-w-none">
          <h1>About jojoLive</h1>
          
          <p>jojoLive is a leading video calling and live streaming platform that connects people worldwide.</p>

          <h2>Our Mission</h2>
          <p>To create meaningful connections through live video interactions and bring people closer together.</p>

          <h2>What We Offer</h2>
          <ul>
            <li>High-quality video calls</li>
            <li>Live streaming capabilities</li>
            <li>Global community</li>
            <li>Secure communication</li>
          </ul>

          <h2>Our Values</h2>
          <ul>
            <li>Privacy and Security</li>
            <li>User Safety</li>
            <li>Innovation</li>
            <li>Community</li>
          </ul>

          <h2>Contact Information</h2>
          <p>For support or inquiries, Contact us at jojoliveofficials@gmail.com</p>
        </div>
      `
    }
  ];

  const handleOptionClick = (option) => {
    if (option.title === 'Delete Account') {
      setShowDeleteConfirm(true);
    } else {
      setSelectedOption(option);
      setContent(option.content);
    }
  };

  const handleBack = () => {
    setSelectedOption(null);
    setContent('');
  };

  const handleDeleteAccount = () => {
    // Clear all local storage
    localStorage.clear();
    // Navigate to dashboard
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-700 via-purple-500 to-pink-400">
      <div className="p-4">
        {showDeleteConfirm ? (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 max-w-md w-full">
              <h3 className="text-xl font-bold text-white mb-4">Delete Account</h3>
              <p className="text-white/80 mb-6">
                Are you sure you want to delete your account? This action cannot be undone.
              </p>
              <div className="flex space-x-4">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 py-3 rounded-xl bg-white/10 text-white font-medium hover:bg-white/20 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteAccount}
                  className="flex-1 py-3 rounded-xl bg-red-500 text-white font-medium hover:bg-red-600 transition-all"
                >
                  Delete Account
                </button>
              </div>
            </div>
          </div>
        ) : selectedOption ? (
          <>
            <button
              onClick={handleBack}
              className="flex items-center text-white mb-4"
            >
              <svg
                className="w-6 h-6 mr-2"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
                />
              </svg>
              Back to Settings
            </button>
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 text-white">
              <h2 className="text-2xl font-bold mb-6 flex items-center">
                <span className="text-3xl mr-3">{selectedOption.icon}</span>
                {selectedOption.title}
              </h2>
              <div 
                className="prose prose-invert max-w-none"
                dangerouslySetInnerHTML={{ __html: content }}
              />
            </div>
          </>
        ) : (
          <>
            <BackButton />
            <h1 className="text-2xl font-bold text-white mt-8 mb-6">Settings</h1>

            <div className="space-y-4">
              {settingsOptions.map((option, index) => (
                <button
                  key={index}
                  onClick={() => handleOptionClick(option)}
                  className="w-full bg-white/10 backdrop-blur-md rounded-xl p-4 text-left transition-all hover:bg-white/20"
                >
                  <div className="flex items-center">
                    <span className="text-2xl mr-4">{option.icon}</span>
                    <div className="flex-1">
                      <h3 className="text-white font-medium">{option.title}</h3>
                      <p className="text-white/60 text-sm">{option.description}</p>
                    </div>
                    <svg 
                      className="w-5 h-5 text-white/60" 
                      fill="none" 
                      viewBox="0 0 24 24" 
                      stroke="currentColor"
                    >
                      <path 
                        strokeLinecap="round" 
                        strokeLinejoin="round" 
                        strokeWidth={2} 
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </div>
                </button>
              ))}

              {/* Delete Account Button */}
              <button
                onClick={() => handleOptionClick({ title: 'Delete Account' })}
                className="w-full bg-red-500/10 backdrop-blur-md rounded-xl p-4 text-left transition-all hover:bg-red-500/20"
              >
                <div className="flex items-center">
                  <span className="text-2xl mr-4">🗑️</span>
                  <div className="flex-1">
                    <h3 className="text-red-400 font-medium">Delete Account</h3>
                    <p className="text-red-400/60 text-sm">Permanently delete your account</p>
                  </div>
                  <svg 
                    className="w-5 h-5 text-red-400/60" 
                    fill="none" 
                    viewBox="0 0 24 24" 
                    stroke="currentColor"
                  >
                    <path 
                      strokeLinecap="round" 
                      strokeLinejoin="round" 
                      strokeWidth={2} 
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </div>
              </button>

              <div className="mt-8 text-center">
                <p className="text-white/60 text-sm">JojoLive v1.0.0</p>
                <p className="text-white/40 text-xs mt-1">© 2025 JojoLive By Softpuretech Solutions Pvt Ltd. All rights reserved.</p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Settings;