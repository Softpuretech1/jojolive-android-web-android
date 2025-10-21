import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import PullToRefresh from '../components/PullToRefresh';
import BottomNavigation from '../components/BottomNavigation';
import { registerUserWithGoogle, bindGoogleAccount } from '../components/api';
import { jwtDecode } from 'jwt-decode';

const LoginPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleGoogleSuccess = async (response) => {
    try {
      console.log('✅ Google Login Success:', response);

      if (!response.credential) {
        console.error('❌ Google Login Failed: No credential received.');
        alert('Google login failed. Please try again.');
        return;
      }

      setLoading(true);
      setError('');

      const loginType = localStorage.getItem('loginType');
      if (loginType === 'temporary') {
        const decodedToken = jwtDecode(response.credential);
        const bindResponse = await bindGoogleAccount({
          name: decodedToken.name,
          user_login_id: decodedToken.sub,
          email: decodedToken.email
        });

        if (bindResponse.success) {
          navigate('/dashboard');
          return;
        } else {
          throw new Error(bindResponse.message || 'Failed to bind Google account');
        }
      }

      const apiResponse = await registerUserWithGoogle(response.credential);
      
      if (apiResponse?.result?.token) {
        console.log('✅ API Login Successful - Token Received:', apiResponse.result.token);
        localStorage.setItem('userToken', apiResponse.result.token);
        navigate('/dashboard');
      } else {
        console.error('❌ API Response Error:', apiResponse);
        setError('Login failed. Please try again.');
      }
    } catch (error) {
      console.error('❌ Registration Error:', error);
      setError(error.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleFailure = (error) => {
    console.error('❌ Google Login Failed:', error);
    setError('Google login failed. Please try again.');
  };

  const handleCredentialLogin = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');

      const response = await loginWithCredentials(username, password);
      
      if (response?.result?.token) {
        localStorage.setItem('userToken', response.result.token);
        navigate('/dashboard');
      } else {
        setError('Invalid credentials. Please try again.');
      }
    } catch (error) {
      console.error('❌ Login Error:', error);
      setError('Login failed. Please check your credentials and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PullToRefresh>
      <div className="min-h-screen bg-gradient-to-br from-purple-700 via-pink-500 to-red-400 flex flex-col justify-center items-center text-white pb-20">
        <div className="bg-white/20 backdrop-blur-lg p-8 rounded-3xl shadow-xl text-center w-80 border border-white/30">
          <h1 className="text-3xl font-bold mb-6">jojoLive</h1>

          {error && (
            <div className="mb-4 p-3 bg-red-500/20 rounded-lg text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleCredentialLogin} className="mb-6 space-y-4">
            <div>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username"
                className="w-full px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/60 focus:outline-none focus:border-white/40"
                required
              />
            </div>
            <div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/60 focus:outline-none focus:border-white/40"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2 rounded-lg bg-white/20 hover:bg-white/30 transition-all duration-300 disabled:opacity-50"
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>

          <div className="relative mb-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/20"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-transparent text-white/60">Or continue with</span>
            </div>
          </div>

          <div className="flex justify-center">
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={handleGoogleFailure}
            />
          </div>
        </div>
        <BottomNavigation />
      </div>
    </PullToRefresh>
  );
};

export default LoginPage;