import axios from 'axios';
import { jwtDecode } from 'jwt-decode';
import { getDeviceUUID } from '../utils/uuid';

const API_URL = 'https://admin.eatsuru.com/api';

const getAuthToken = () => {
  const token = localStorage.getItem('userToken');
  return token || null;
};

// Cache to store ongoing API requests and prevent duplicate calls
const pendingRequests = new Map();

export const getRandomCallUnique = async () => {
  try {
    const token = getAuthToken();
    if (!token) throw new Error('❌ No token found. Please log in.');

    const response = await axios.get(
      `${API_URL}/getrandomcallunique`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          'appid': 1
        },
      }
    );

    console.log('✅ Random Call Unique Generated:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ Error getting random call unique:', error);
    throw error;
  }
};

export const getCallUnique = async (receiverUserId) => {
  try {
    const token = getAuthToken();
    if (!token) throw new Error('❌ No token found. Please log in.');

    // Check if a request for this receiverUserId is already in progress
    if (pendingRequests.has(receiverUserId)) {
      console.log(`⏳ Call Unique request already in progress for user ${receiverUserId}, returning existing promise.`);
      return pendingRequests.get(receiverUserId); // Return the existing promise
    }

    // Store the request promise to prevent duplicate calls
    const requestPromise = axios.get(
      `${API_URL}/getcallunique?receiver_user_id=${receiverUserId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          'appid': 1
        },
      }
    )
    .then(response => {
      console.log('✅ Call Unique Generated:', response.data);
      pendingRequests.delete(receiverUserId); // Remove from cache after completion
      return response.data;
    })
    .catch(error => {
      console.error('❌ Error getting call unique:', error);
      pendingRequests.delete(receiverUserId); // Remove from cache if an error occurs
      throw error;
    });

    pendingRequests.set(receiverUserId, requestPromise); // Store the promise in the cache

    return requestPromise;
  } catch (error) {
    console.error('❌ Error getting call unique:', error);
    throw error;
  }
};

export const callStartEndPrivateCall = async (uniqueCallId, receiverUserId, isStart = true) => {
  try {
    const token = getAuthToken();
    if (!token) throw new Error('❌ No token found. Please log in.');

    console.log(`🔄 ${isStart ? '🟢 STARTING' : '🔴 ENDING'} CALL API REQUEST:`);
    console.log(`📡 URL: ${API_URL}/call-start-end-privatecall`);
    console.log(`📊 Params: unique_call_id=${uniqueCallId}, receiver_user_id=${receiverUserId}`);
    
    // Create request data
    const requestData = {
      unique_call_id: uniqueCallId,
      receiver_user_id: receiverUserId
    };
    
    console.log('📤 Request Data:', requestData);
    
    const response = await axios.post(
      `${API_URL}/call-start-end-privatecall`, 
      requestData,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          'appid': 1
        },
      }
    );

    console.log(`✅ CALL ${isStart ? 'START' : 'END'} API RESPONSE:`, response.data);
    console.log(`📊 Response Status:`, response.status);
    console.log(`📋 Full Response Data:`, JSON.stringify(response.data, null, 2));
    
    return response.data;
  } catch (error) {
    console.error(`❌ ERROR IN CALL ${isStart ? 'START' : 'END'} API:`, error);
    console.error('📋 Error Details:', error.response?.data || error.message);
    console.error('🔢 Status Code:', error.response?.status || 'No status code');
    throw error;
  }
};

const fetchImageAsBlob = async (imageUrl) => {
  try {
    const response = await fetch(imageUrl);
    return await response.blob();
  } catch (error) {
    console.error('❌ Error fetching image:', error);
    throw error;
  }
};

export const loginWithCredentials = async (username, password) => {
  try {
    const deviceUUID = getDeviceUUID();
    
    const response = await axios.post(`${API_URL}/mylogin`, {
      username,
      password,
      device_uuid: deviceUUID
    });

    if (response.data?.result) {
      const userData = response.data.result;
      
      // Store all user data in localStorage
      localStorage.setItem('userToken', userData.token);
      localStorage.setItem('userId', userData.id);
      localStorage.setItem('userProfileId', userData.user_profile_id);
      localStorage.setItem('userData', JSON.stringify(userData));

      return response.data;
    } else {
      throw new Error('❌ Login failed. No user data received.');
    }
  } catch (error) {
    console.error('❌ Login API Error:', error.response?.data || error.message);
    throw error;
  }
};

export const registerUserWithGoogle = async (googleToken) => {
  try {
    console.log('✅ Received Google Token:', googleToken);

    if (!googleToken) throw new Error('❌ Google token is missing!');

    const decodedToken = jwtDecode(googleToken);
    console.log('✅ Decoded Google Token:', decodedToken);
    
    const deviceUUID = getDeviceUUID();

    const formData = new FormData();
    formData.append('user_login_method', 'google');
    formData.append('user_login_id', decodedToken.sub);
    formData.append('name', decodedToken.name || '');
    formData.append('email', decodedToken.email || '');
    formData.append('user_device_type', '1');
    formData.append('device_uuid', deviceUUID);

    if (decodedToken.picture) {
      const imageBlob = await fetchImageAsBlob(decodedToken.picture);
      const file = new File([imageBlob], 'profile.jpg', { type: 'image/jpeg' });
      formData.append('user_profile_image', file);
    }

    console.log('📤 Sending FormData to Backend:', formData);

    const response = await axios.post(`${API_URL}/myregistration`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        Accept: 'application/json',
        'appid': 1
      },
    });

    console.log('✅ API Response:', response.data);

    if (response.data?.result) {
      const userData = response.data.result;
      
      // Store all user data in localStorage
      localStorage.setItem('userToken', userData.token);
      localStorage.setItem('userId', userData.id);
      localStorage.setItem('userProfileId', userData.user_profile_id);
      localStorage.setItem('userData', JSON.stringify(userData));

      return response.data;
    } else {
      throw new Error('❌ Registration/Login failed. No user data received.');
    }
  } catch (error) {
    console.error(
      '❌ Registration/Login API Error:',
      error.response?.data || error.message
    );
    throw error;
  }
};

export const fetchBroadcastList = async (page = 1, limit = 10) => {
  try {
    const response = await axios.get(
      `${API_URL}/hostbroadcastlist?listtype=all&page=${page}&limit=${limit}`,
      {
        headers: {
          'Content-Type': 'application/json',
          'appid': 1
        },
      }
    );

    console.log('✅ Broadcast List Fetched:', response.data);
    return response.data;
  } catch (error) {
    console.error(
      '❌ Error fetching broadcast list:',
      error.response?.data || error.message
    );
    throw error;
  }
};

export const fetchUserDetails = async () => {
  try {
    const token = getAuthToken();
    if (!token) throw new Error('❌ No token found. Please log in.');

    const response = await axios.get(`${API_URL}/userdetails`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'appid': 1
      },
    });

    console.log('✅ User Details Fetched:', response.data);
    return response.data;
  } catch (error) {
    console.error(
      '❌ Error fetching user details:',
      error.response?.data || error.message
    );
    throw error;
  }
};

export const fetchRechargePlans = async () => {
  try {
    const token = getAuthToken();
    const headers = {
      'Content-Type': 'application/json',
      'appid': 1
    };

    // Add authorization header if token exists
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await axios.get(`${API_URL}/rechargeplanlist`, { headers });

    console.log('✅ Recharge Plans Fetched:', response.data);
    return response.data;
  } catch (error) {
    console.error(
      '❌ Error fetching recharge plans:',
      error.response?.data || error.message
    );
    throw error;
  }
};

export const fetchHostDetails = async (userId) => {
  try {
    if (!userId) throw new Error('❌ userId is missing!');

    const token = getAuthToken();
    if (!token) throw new Error('❌ No token found. Please log in.');

    console.log(
      `🚀 Making API request to: ${API_URL}/gethostdetails?user_id=${userId}`
    );

    const response = await axios.get(
      `${API_URL}/gethostdetails?user_id=${userId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    console.log('✅ Host Details Fetched:', response.data);
    return response.data;
  } catch (error) {
    console.error(
      '❌ Error fetching host details:',
      error.response?.data || error.message
    );
    throw error;
  }
};

export const updateUserProfile = async (userData) => {
  try {
    const token = getAuthToken();
    if (!token) throw new Error('❌ No token found. Please log in.');

    console.log('🚀 Updating user profile with data:', userData);

    // Create FormData object for file upload support
    const formData = new FormData();
    
    // Append all user data to FormData
    Object.keys(userData).forEach(key => {
      // Skip null or undefined values
      if (userData[key] !== null && userData[key] !== undefined) {
        // Handle file objects specially
        if (key === 'user_profile_image' && userData[key] instanceof File) {
          formData.append(key, userData[key]);
        } else {
          formData.append(key, userData[key]);
        }
      }
    });
    
    // Add device UUID
    formData.append('device_uuid', getDeviceUUID());

    const response = await axios.post(
      `${API_URL}/userupdateprofile`,
      formData,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      }
    );

    console.log('✅ Profile Updated Successfully:', response.data);
    
    // Update localStorage with new user data if update was successful
    if (response.data?.success) {
      const updatedData = response.data.result || {};
      
      // Update the complete userData object
      const currentUserData = JSON.parse(localStorage.getItem('userData') || '{}');
      const newUserData = { ...currentUserData, ...updatedData };
      localStorage.setItem('userData', JSON.stringify(newUserData));
    }
    
    return response.data;
  } catch (error) {
    console.error(
      '❌ Error updating profile:',
      error.response?.data || error.message
    );
    throw error;
  }
};

export const fetchSpendEarningHistory = async (page = 1) => {
  try {
    const token = getAuthToken();
    if (!token) throw new Error('❌ No token found. Please log in.');

    console.log('🚀 Fetching spend/earning history...');
    
    const response = await axios.get(
      `${API_URL}/get-spend-earning-history?type=1&page=${page}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    console.log('✅ Spend/Earning History Fetched:', response.data);
    return response.data;
  } catch (error) {
    console.error(
      '❌ Error fetching spend/earning history:',
      error.response?.data || error.message
    );
    throw error;
  }
};

export const logoutUser = () => {
  try {
    const token = getAuthToken();
    if (!token) {
      console.log('❌ No token found. User is already logged out.');
      return;
    }

    console.log('🔴 Logging out user...');

    // Clear all stored data
    localStorage.clear();
    sessionStorage.clear();

    console.log('✅ Logout Successful');
    
    return true;
  } catch (error) {
    console.error('❌ Logout Error:', error.message);
    return false;
  }
};

// Payment API
export const initializePayment = async (planId = 7) => {
  try {
    const token = getAuthToken();
    
    if (token) {
      // Authenticated payment initialization
      const response = await axios.post(
        `${API_URL}/paymentupiInit`,
        { plan_id: planId },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            'appid': 1
          },
        }
      );

      if (response.data?.success) {
        return {
          ...response.data,
          order_id: response.data.order_id || 'N/A'
        };
      } else {
        throw new Error('Failed to initialize payment');
      }
    } else {
      // Non-authenticated payment initialization
      const deviceUUID = getDeviceUUID();
      const response = await axios.post(
        `${API_URL}/paymentupiInitpublic?plan_id=${planId}&unique_id=${deviceUUID}`
      );

      if (response.data?.success) {
        return {
          ...response.data,
          order_id: response.data.order_id || 'N/A'
        };
      } else {
        throw new Error('Failed to initialize payment');
      }
    }
  } catch (error) {
    console.error('Payment initialization failed:', error);
    throw error;
  }
};

// Check payment status
export const checkPaymentStatus = async (orderId) => {
  try {
    const token = getAuthToken();
    if (!token) {
      throw new Error('No token found');
    }

    const response = await axios.get(`${API_URL}/check-payment`, {
      params: { order_id: orderId },
      headers: {
        Authorization: `Bearer ${token}`,
        'appid': 1
      },
    });

    return response.data;
  } catch (error) {
    console.error('Payment status check failed:', error);
    throw error;
  }
};

export const bindGoogleAccount = async (userData) => {
  try {
    console.log('🔄 Binding Google Account - Request Parameters:', userData);
    
    const token = getAuthToken();
    if (!token) {
      console.error('❌ No token found for binding account');
      throw new Error('No token found');
    }

    console.log('📡 Making API request to:', `${API_URL}/bindgoogleaccount`);
    console.log('🔑 Using token:', token);

    const response = await axios.post(
      `${API_URL}/bindgoogleaccount`,
      userData,
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'appid': 1
        }
      }
    );

    console.log('✅ Bind Account API Response:', response.data);
    
    if (response.data.success) {
      console.log('🎉 Account binding successful! Removing loginType from localStorage');
      localStorage.removeItem('loginType');
    } else {
      console.warn('⚠️ Bind account response indicates failure:', response.data);
    }
    
    return response.data;
  } catch (error) {
    console.error('❌ Error binding Google account:', error);
    console.error('📋 Error Details:', error.response?.data || error.message);
    console.error('🔢 Status Code:', error.response?.status || 'No status code');
    throw error;
  }
};