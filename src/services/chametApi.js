import axios from 'axios';

// Create axios instance with default config
const chametApi = axios.create({
  baseURL: 'https://api.chametw.com',
  headers: {
    'Accept': 'application/json, text/plain, */*',
    'Accept-Language': 'en-US,en;q=0.9',
    'Content-Type': 'application/json',
    'Origin': 'https://www.chametw.com',
    'Referer': 'https://www.chametw.com/',
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    'sec-ch-ua': '"Chromium";v="122", "Not(A:Brand";v="24", "Google Chrome";v="122"',
    'sec-ch-ua-mobile': '?0',
    'sec-ch-ua-platform': '"Windows"'
  },
  timeout: 90000
});

// Add response interceptor to handle errors
chametApi.interceptors.response.use(
  response => response,
  error => {
    console.error('Chamet API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

export const loginToChamet = async () => {
  try {
    const deviceId = localStorage.getItem('device_id') || `web_${Date.now()}`;
    localStorage.setItem('device_id', deviceId);

    const loginData = {
      deviceId,
      deviceType: 3,
      webSourceType: '5',
      cversion: '2025021203',
      apptype: 36,
      ctype: 3,
      language: 'en',
      systemRealLanguage: 'en',
      _timestamp: Math.floor(Date.now() / 1000),
      _websignid: 1024
    };

    console.log('🔄 Attempting Chamet login...');
    console.log('📤 Login Payload:', loginData);
    
    const response = await chametApi.post('/pub/webapp/webLogin', loginData);

    if (response.data?.info?.userid) {
      localStorage.setItem('chametuserid', response.data.info.userid);
      console.log('✅ Chamet login successful:', {
        userId: response.data.info.userid,
        deviceId
      });
      return response.data.info.userid;
    } else {
      throw new Error('Invalid login response');
    }
  } catch (error) {
    console.error('❌ Chamet login failed:', error);
    throw error;
  }
};

export const fetchLiveList = async (pageNo = 1, pageSize = 20, category = 'all') => {
  try {
    const userId = localStorage.getItem('chametuserid');
    const deviceId = localStorage.getItem('device_id');

    console.log('🔍 Starting fetchLiveList:', {
      pageNo,
      pageSize,
      category,
      userId,
      deviceId
    });

    if (!userId || !deviceId) {
      console.log('🔑 No Chamet credentials found, attempting login...');
      await loginToChamet();
      return fetchLiveList(pageNo, pageSize, category);
    }

    console.log(`📡 Fetching live list - Page ${pageNo}, Category: ${category}`);

    const payload = {
      pageSize,
      pageNo,
      vid: userId,
      deviceId,
      language: 'en',
      cversion: '2025021203',
      apptype: 36,
      ctype: 3,
      systemRealLanguage: 'en',
      _timestamp: Math.floor(Date.now() / 1000),
      _websignid: 1024
    };

    // Add category-specific parameters
    if (category === 'new') {
      payload.sortType = 1; // Sort by newest
    } else if (category === 'trending') {
      payload.sortType = 2; // Sort by popularity
    }

    console.log('📤 API Request Payload:', payload);

    const response = await chametApi.post('/pub/webapp/recommendLiveInfo', payload);
    console.log('📥 Raw API Response:', response.data);

    if (response.data?.info) {
      const processedData = (response.data.info || []).map(item => ({
        ...item,
        ownerPic: processImageUrl(item.ownerPic),
        roomName: item.roomName || item.name || 'Live Stream',
        isLine: item.isLine || 0,
        onLineUserCount: item.onLineUserCount || 0,
        countryName: item.countryName || 'Unknown',
        pullUrl: item.authPullUrl || item.pullUrl || null,
        authToken: item.authToken
      }));

      const totalItems = response.data.totalCount ?? processedData.length;
      const hasMore = totalItems > pageNo * pageSize;

      console.log('📊 Pagination Details:', {
        currentPage: pageNo,
        pageSize,
        totalItems,
        hasMore,
        itemsInThisPage: processedData.length,
        totalPages: Math.ceil(totalItems / pageSize)
      });

      console.log(`✅ Processed ${processedData.length} items for page ${pageNo}`);

      return {
        data: processedData,
        hasMore,
        currentPage: pageNo,
        totalItems,
        pageSize
      };
    }

    console.warn('⚠️ No data received from Chamet API.');
    console.log('📊 Response structure:', {
      hasInfo: !!response.data?.info,
      responseKeys: Object.keys(response.data || {})
    });

    return {
      data: [],
      hasMore: false,
      currentPage: pageNo,
      totalItems: 0,
      pageSize
    };
  } catch (error) {
    console.error(`❌ Failed to fetch live list for ${category}:`, error);
    console.error('🔍 Error details:', {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status
    });
    throw error;
  }
};

// Function to process image URL based on environment and domain
const processImageUrl = (url) => {
  if (!url) return 'https://via.placeholder.com/300';
  
  try {
    const urlObj = new URL(url);
    
    // Handle ws-img.chametw.com images
    if (urlObj.hostname === 'ws-img.chametw.com') {
      // In production, use a proxy endpoint on your domain
      if (window.location.hostname === 'meuapp.in') {
        return `https://meuapp.in/image-proxy${urlObj.pathname}${urlObj.search}`;
      }
      // In development, use the Vite proxy
      return `/ws-img.chametw.com${urlObj.pathname}${urlObj.search}`;
    }
    
    return url;
  } catch (error) {
    console.error('Error processing image URL:', error);
    return 'https://via.placeholder.com/300';
  }
};

export const joinLiveRoom = async (roomData) => {
  try {
    if (!roomData || !roomData.authToken || !roomData.ownerId) {
      console.error('❌ Missing required room data:', roomData);
      throw new Error('Missing required room data');
    }

    let userId = localStorage.getItem('chametuserid');
    let deviceId = localStorage.getItem('device_id');

    if (!userId || !deviceId) {
      console.log('🔑 No Chamet credentials found, attempting login...');
      const loginSuccess = await loginToChamet();
      
      if (!loginSuccess) {
        console.error('❌ Login failed. Unable to join the room.');
        throw new Error('Login failed');
      }

      userId = localStorage.getItem('chametuserid');
      deviceId = localStorage.getItem('device_id');
    }

    const roomLoginData = {
      vid: userId,
      authToken: roomData.authToken,
      deviceId: deviceId,
      roomOwnerId: roomData.ownerId,
      cversion: '2025021203',
      apptype: 36,
      ctype: 3,
      language: 'en',
      systemRealLanguage: 'en',
      _timestamp: Math.floor(Date.now() / 1000),
      _websignid: 1024
    };

    console.log('🚪 Joining live room:', {
      roomId: roomData.roomId,
      ownerId: roomData.ownerId,
      payload: roomLoginData
    });

    const response = await chametApi.post('/pub/webapp/joinLiveRoom', roomLoginData);

    if (response.data?.msg === 'success' && response.data.info) {
      console.log('✅ Successfully joined room:', response.data);

      return {
        success: true,
        data: response.data.info,
        pullUrl: response.data.info.pullUrl || response.data.info.authPullUrl || null
      };
    } else {
      console.error('❌ Failed to join room:', response.data);
      throw new Error(response.data?.msg || 'Failed to join room');
    }
  } catch (error) {
    console.error('❌ Error while joining room:', error);
    throw error;
  }
};

export default chametApi;