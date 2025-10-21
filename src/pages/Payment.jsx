import { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import QRCode from 'qrcode';
import { initializePayment, checkPaymentStatus } from '../components/api';
import BackButton from '../components/BackButton';
import bhimSvg from '../assets/bhim.svg';
import googlepaySvg from '../assets/googlepay.svg';
import paytmSvg from '../assets/paytm.svg';
import phonepeSvg from '../assets/phonepe.svg';

function Payment() {
  const location = useLocation();
  const { selectedPlan } = location.state || {};
  const [paymentData, setPaymentData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState(null);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [showFailureMessage, setShowFailureMessage] = useState(false);
  const qrCanvasRef = useRef(null);
  const statusCheckInterval = useRef(null);
  const navigate = useNavigate();
  const initialized = useRef(false);
  const startTime = useRef(Date.now());
  const maxCheckDuration = 3 * 60 * 1000; // 3 minutes in milliseconds

  const checkPublicPaymentStatus = async (orderId) => {
    try {
      const response = await fetch(`https://admin.eatsuru.com/api/check-payment-public?order_id=${orderId}`);
      const data = await response.json();
      
      if (data.success && data.result) {
        localStorage.setItem('userToken', data.result.token);
        localStorage.setItem('userId', data.result.id);
        localStorage.setItem('name', data.result.name);
        localStorage.setItem('loginType', data.result.user_login_method);
        
        if (statusCheckInterval.current) {
          clearInterval(statusCheckInterval.current);
          statusCheckInterval.current = null;
        }
        setShowSuccessMessage(true);
        
        setTimeout(() => {
          navigate('/dashboard');
        }, 2000);
      }
      return data;
    } catch (error) {
      console.error('Error checking public payment status:', error);
      return null;
    }
  };

  const loadPaymentData = useCallback(async () => {
    if (initialized.current) return;
    initialized.current = true;

    try {
      const planId = selectedPlan?.id || 7;
      console.log('Initializing payment for plan ID:', planId);
      
      const data = await initializePayment(planId);
      setPaymentData(data);
    } catch (err) {
      console.error('Payment initialization failed:', err);
      setError('Failed to initialize payment. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [selectedPlan]);

  useEffect(() => {
    loadPaymentData();
    return () => {
      if (statusCheckInterval.current) {
        clearInterval(statusCheckInterval.current);
      }
    };
  }, [loadPaymentData]);

  useEffect(() => {
    if (paymentData?.order_id) {
      const token = localStorage.getItem('userToken');
      startTime.current = Date.now();
      
      statusCheckInterval.current = setInterval(async () => {
        try {
          const currentTime = Date.now();
          const elapsedTime = currentTime - startTime.current;

          if (elapsedTime >= maxCheckDuration) {
            if (statusCheckInterval.current) {
              clearInterval(statusCheckInterval.current);
              statusCheckInterval.current = null;
            }
            setShowFailureMessage(true);
            setTimeout(() => {
              navigate('/dashboard');
            }, 2000);
            return;
          }

          if (token) {
            const status = await checkPaymentStatus(paymentData.order_id);
            setPaymentStatus(status);
            
            if (status.success && status.result === 1) {
              if (statusCheckInterval.current) {
                clearInterval(statusCheckInterval.current);
                statusCheckInterval.current = null;
              }
              setShowSuccessMessage(true);
              setTimeout(() => {
                navigate('/dashboard');
              }, 2000);
            }
          } else {
            const status = await checkPublicPaymentStatus(paymentData.order_id);
            setPaymentStatus(status);
          }
        } catch (err) {
          console.error('Error checking payment status:', err);
        }
      }, 2000);
    }

    return () => {
      if (statusCheckInterval.current) {
        clearInterval(statusCheckInterval.current);
      }
    };
  }, [paymentData, navigate]);

  useEffect(() => {
    if (paymentData?.main_url && qrCanvasRef.current) {
      QRCode.toCanvas(qrCanvasRef.current, paymentData.main_url, {
        width: 200,
        margin: 2,
        errorCorrectionLevel: 'H',
      });
    }
  }, [paymentData]);

  const handlePaymentOption = useCallback((url) => {
    if (!url) {
      setError('Payment URL not available. Please try again.');
      return;
    }
    window.location.href = url;
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-700 via-purple-500 to-pink-400 flex justify-center items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-700 via-purple-500 to-pink-400 p-4">
        <BackButton />
        <div className="max-w-md mx-auto text-center text-white">
          <p className="text-red-300 mb-4">{error}</p>
          <button
            onClick={() => navigate('/plans')}
            className="bg-white/20 backdrop-blur-md text-white px-6 py-2 rounded-lg hover:bg-white/30"
          >
            Return to Plans
          </button>
        </div>
      </div>
    );
  }

  if (!paymentData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-700 via-purple-500 to-pink-400 p-4">
        <BackButton />
        <div className="max-w-md mx-auto text-center text-white">
          <p className="text-red-300 mb-4">Payment data not available. Please try again.</p>
          <button
            onClick={() => navigate('/plans')}
            className="bg-white/20 backdrop-blur-md text-white px-6 py-2 rounded-lg hover:bg-white/30"
          >
            Return to Plans
          </button>
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-700 via-purple-500 to-pink-400 p-4">
      <div className="max-w-md mx-auto">
        <BackButton />
        <h2 className="text-2xl font-bold text-white mt-8 mb-6">Choose Payment Method</h2>

        {/* Success Message */}
        {showSuccessMessage && (
          <div className="fixed inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm z-50">
            <div className="bg-white rounded-xl p-8 text-center max-w-sm mx-4 animate-bounce">
              <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Payment Successful!</h3>
              <p className="text-gray-600">Your payment has been processed successfully. Redirecting to dashboard...</p>
            </div>
          </div>
        )}

        {/* Failure Message */}
        {showFailureMessage && (
          <div className="fixed inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm z-50">
            <div className="bg-white rounded-xl p-8 text-center max-w-sm mx-4">
              <div className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Payment Timeout</h3>
              <p className="text-gray-600">The payment session has expired. Please try again. Redirecting to dashboard...</p>
            </div>
          </div>
        )}

        {/* Selected Plan Info */}
        {selectedPlan && (
          <div className="mb-6 bg-white/20 backdrop-blur-md p-4 rounded-lg text-white">
            <h3 className="text-lg font-semibold mb-2">Selected Plan</h3>
            <div className="flex justify-between items-center">
              <div>
                <p className="text-xl font-bold">{selectedPlan.plan_points} Points</p>
                {selectedPlan.bonus_points > 0 && (
                  <p className="text-sm text-yellow-300">+{selectedPlan.bonus_points} Bonus</p>
                )}
              </div>
              <p className="text-xl font-bold">₹{selectedPlan.plan_amount}</p>
            </div>
          </div>
        )}

        {/* QR Code Section */}
        {paymentData.main_url && (
          <div className="mb-8 bg-white/20 backdrop-blur-md p-6 rounded-lg shadow-md text-center">
            <h3 className="text-lg font-semibold mb-4 text-white">Scan QR Code to Pay</h3>
            <div className="flex justify-center mb-4 bg-white p-4 rounded-lg inline-block">
              <canvas
                ref={qrCanvasRef}
                className="rounded"
              />
            </div>
            <p className="text-sm text-white/80">
              Scan with any UPI app to pay
            </p>
          </div>
        )}
        
        <div className="space-y-4">
          {paymentData.googlepay_url && (
            <button
              onClick={() => handlePaymentOption(paymentData.googlepay_url)}
              className="w-full bg-white/20 backdrop-blur-md p-4 rounded-lg shadow-md flex items-center justify-between hover:bg-white/30 text-white"
            >
              <div className="flex items-center">
                <span className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                  <img
                    src={googlepaySvg}
                    alt="Google Pay"
                    className="w-6 h-6 object-contain"
                  />
                </span>
                <span className="ml-3 font-medium">Google Pay</span>
              </div>
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}

          {paymentData.phonepe_url && (
            <button
              onClick={() => handlePaymentOption(paymentData.phonepe_url)}
              className="w-full bg-white/20 backdrop-blur-md p-4 rounded-lg shadow-md flex items-center justify-between hover:bg-white/30 text-white"
            >
              <div className="flex items-center">
                <span className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                  <img
                    src={phonepeSvg}
                    alt="PhonePe"
                    className="w-6 h-6 object-contain"
                  />
                </span>
                <span className="ml-3 font-medium">PhonePe</span>
              </div>
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}

          {paymentData.paytm_url && (
            <button
              onClick={() => handlePaymentOption(paymentData.paytm_url)}
              className="w-full bg-white/20 backdrop-blur-md p-4 rounded-lg shadow-md flex items-center justify-between hover:bg-white/30 text-white"
            >
              <div className="flex items-center">
                <span className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                  <img
                    src={paytmSvg}
                    alt="Paytm"
                    className="w-6 h-6 object-contain"
                  />
                </span>
                <span className="ml-3 font-medium">Paytm</span>
              </div>
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}
          
          {paymentData.main_url && (
            <button
              onClick={() => handlePaymentOption(paymentData.main_url)}
              className="w-full bg-white/20 backdrop-blur-md p-4 rounded-lg shadow-md flex items-center justify-between hover:bg-white/30 text-white"
            >
              <div className="flex items-center">
                <span className="w-8 h-8 bg-white/30 rounded-full flex items-center justify-center">
                  <img
                    src={bhimSvg}
                    alt="BHIM UPI"
                    className="w-6 h-6 object-contain"
                  />
                </span>
                <span className="ml-3 font-medium">BHIM UPI</span>
              </div>
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}
        </div>

        <div className="mt-6 text-center text-sm text-white/70">
          <p>Order ID: {paymentData.order_id}</p>
          <p className="mt-2">Checking payment status every 10 seconds...</p>
        </div>
      </div>
    </div>
  );
}

export default Payment;