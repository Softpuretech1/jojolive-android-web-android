import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { updateUserProfile, fetchUserDetails } from '../components/api';
import BackButton from '../components/BackButton';

const EditProfile = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { name, image, dob, bio, user_gender } = location.state || {};

  const [userName, setUserName] = useState(name || '');
  const [userDob, setUserDob] = useState(dob || '2000-01-01');
  const [userGender, setUserGender] = useState(user_gender || '');
  const [userBio, setUserBio] = useState(bio || '');
  const [userProfileImage, setUserProfileImage] = useState(image || ''); // Holds selected image preview
  const [selectedFile, setSelectedFile] = useState(null); // Holds the actual file
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Fetch user details if not provided in location state
  useEffect(() => {
    const getUserDetails = async () => {
      if (!name && !image && !dob && !bio) {
        try {
          setLoading(true);
          const response = await fetchUserDetails();
          if (response?.success && response?.result) {
            const userData = response.result;
            setUserName(userData.name || '');
            setUserDob(userData.user_dob || '2000-01-01');
            setUserGender(userData.user_gender || '');
            setUserBio(userData.user_bio || '');
            setUserProfileImage(userData.user_profile_image || '');
          }
        } catch (err) {
          console.error('Error fetching user details:', err);
          setError('Failed to load user profile. Please try again.');
        } finally {
          setLoading(false);
        }
      }
    };

    getUserDetails();
  }, [name, image, dob, bio]);

  const handleImageChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setUserProfileImage(reader.result); // Set preview image
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveChanges = async () => {
    try {
      setLoading(true);
      setError('');
      setSuccess('');

      // Prepare user data
      const userData = {
        name: userName,
        user_dob: userDob,
        user_gender: userGender,
        user_bio: userBio,
      };

      // Add profile image if selected
      if (selectedFile) {
        userData.user_profile_image = selectedFile;
      }

      // Call API to update profile
      const response = await updateUserProfile(userData);

      if (response.success) {
        setSuccess('Profile updated successfully!');
        
        // Navigate back after a short delay
        setTimeout(() => {
          navigate(-1);
        }, 1500);
      } else {
        setError(response.message || 'Failed to update profile. Please try again.');
      }
    } catch (err) {
      console.error('Error updating profile:', err);
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (loading && !userName && !userProfileImage) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-700 via-purple-500 to-pink-400 flex justify-center items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-700 via-purple-500 to-pink-400 p-4">
      <BackButton />
      
      <div className="max-w-md mx-auto mt-12 bg-white/20 backdrop-blur-md p-6 rounded-2xl shadow-xl text-white">
        <h2 className="text-2xl font-bold text-center mb-6">Edit Profile</h2>

        {error && (
          <div className="mb-4 p-3 bg-red-500/30 rounded-lg text-white text-center">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 p-3 bg-green-500/30 rounded-lg text-white text-center">
            {success}
          </div>
        )}

        <div className="flex flex-col items-center mb-6">
          <label htmlFor="profileImageInput" className="cursor-pointer">
            <div className="w-24 h-24 bg-white/30 rounded-full flex items-center justify-center overflow-hidden border-2 border-white/50">
              {userProfileImage ? (
                <img
                  src={userProfileImage}
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-white/70">Add Photo</span>
              )}
            </div>
            <p className="text-center text-sm mt-2 text-white/80">Tap to change</p>
          </label>
          <input
            id="profileImageInput"
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImageChange}
          />
        </div>

        <div className="space-y-4">
          <InputField 
            label="Name" 
            value={userName} 
            onChange={setUserName} 
            placeholder="Your name"
          />
          
          <DatePickerField
            label="Date of Birth"
            value={userDob}
            onChange={setUserDob}
          />
          
          <SelectField
            label="Gender"
            options={[
              { value: 'Male', label: 'Male' },
              { value: 'Female', label: 'Female' },
              { value: 'Other', label: 'Other' }
            ]}
            value={userGender}
            onChange={setUserGender}
          />
          
          <div className="flex flex-col">
            <label className="text-sm text-white/80 mb-1">Bio</label>
            <textarea
              value={userBio}
              onChange={(e) => setUserBio(e.target.value)}
              placeholder="Tell us about yourself..."
              className="bg-white/10 border border-white/20 rounded-lg p-3 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-white/30 resize-none h-24"
            />
          </div>
        </div>

        <button
          onClick={handleSaveChanges}
          disabled={loading}
          className="w-full mt-6 bg-gradient-to-r from-pink-500 to-purple-500 py-3 rounded-lg text-white font-semibold hover:opacity-90 transition-all disabled:opacity-50 flex items-center justify-center"
        >
          {loading ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
              Saving...
            </>
          ) : (
            'Save Changes'
          )}
        </button>
      </div>
    </div>
  );
};

// Input Field Component
const InputField = ({ label, value, onChange, placeholder }) => (
  <div className="flex flex-col">
    <label className="text-sm text-white/80 mb-1">{label}</label>
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="bg-white/10 border border-white/20 rounded-lg p-3 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-white/30"
    />
  </div>
);

// Date Picker Component
const DatePickerField = ({ label, value, onChange }) => {
  const today = new Date();
  const minYear = today.getFullYear() - 100;
  const maxYear = today.getFullYear() - 18;
  const minDate = `${minYear}-01-01`;
  const maxValidDate = `${maxYear}-12-31`;

  return (
    <div className="flex flex-col">
      <label className="text-sm text-white/80 mb-1">{label}</label>
      <input
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        min={minDate}
        max={maxValidDate}
        className="bg-white/10 border border-white/20 rounded-lg p-3 text-white focus:outline-none focus:ring-2 focus:ring-white/30 cursor-pointer"
      />
    </div>
  );
};

// Select Dropdown Component
const SelectField = ({ label, options, value, onChange }) => (
  <div className="flex flex-col">
    <label className="text-sm text-white/80 mb-1">{label}</label>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="bg-white/10 border border-white/20 rounded-lg p-3 text-white focus:outline-none focus:ring-2 focus:ring-white/30 cursor-pointer"
    >
      <option value="">Select {label}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </div>
);

export default EditProfile;