import { jwtDecode } from 'jwt-decode';

export const handleGoogleLogin = async (credential) => {
  try {
    const decodedToken = jwtDecode(credential);
    
    const response = await fetch('https://admin.jojolive.in/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: decodedToken.email,
        name: decodedToken.name,
        google_id: decodedToken.sub,
        user_profile_image: decodedToken.picture,
      }),
    });

    const data = await response.json();
    
    if (data.success) {
      return {
        success: true,
        token: data.token,
        user: data.user,
      };
    } else {
      throw new Error(data.message || 'Login failed');
    }
  } catch (error) {
    console.error('Google login error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};