import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchRechargePlans } from '../components/api';

const Plans = () => {
  const navigate = useNavigate();
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [selectedTab, setSelectedTab] = useState('recommend');
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const response = await fetchRechargePlans();
        if (response.success) {
          setPlans(response.result);
        } else {
          setError('Failed to fetch plans');
        }
      } catch (err) {
        setError('Something went wrong');
      } finally {
        setLoading(false);
      }
    };

    fetchPlans();
  }, []);

  const handlePurchase = (plan) => {
    setSelectedPlan(plan);
    navigate('/payment', { state: { selectedPlan: plan } });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-700 via-purple-500 to-pink-400 flex justify-center items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-700 via-purple-500 to-pink-400">
      {/* Header */}
      <div className="bg-black/20 backdrop-blur-md p-4 flex items-center justify-between">
        <button onClick={() => navigate(-1)} className="text-white">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
        </button>
        <div className="text-center">
          <h1 className="text-xl font-bold text-white">Recharge</h1>
          {/* <p className="text-sm text-white/80">Current Balance: 0 🌟</p> */}
        </div>
        <div className="w-6"></div> {/* Spacer for alignment */}
      </div>

      {/* Tabs */}
      <div className="flex p-2 bg-white/10 backdrop-blur-md">
        {['recommend', 'popular', 'special'].map((tab) => (
          <button
            key={tab}
            onClick={() => setSelectedTab(tab)}
            className={`flex-1 py-3 text-white font-medium transition-all ${
              selectedTab === tab
                ? 'border-b-2 border-pink-500'
                : 'text-white/60'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-4 text-red-400 text-center bg-red-400/10 backdrop-blur-md">
          {error}
        </div>
      )}

      {/* Plans Grid */}
      <div className="p-4 grid grid-cols-2 gap-4">
        {plans.map((plan) => (
          <div
            key={plan.id}
            onClick={() => handlePurchase(plan)}
            className={`relative overflow-hidden rounded-xl backdrop-blur-md transition-all duration-300 ${
              selectedPlan?.id === plan.id
                ? 'bg-white/30 scale-95'
                : 'bg-white/20 hover:bg-white/25'
            }`}
          >
            {plan.is_popular && (
              <div className="absolute top-0 right-0 bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-xs px-3 py-1 rounded-bl-lg">
                Popular
              </div>
            )}
            
            <div className="p-4 text-center">
              <div className="text-3xl font-bold text-white mb-2">
                {plan.plan_points} 🌟
              </div>
              <div className="text-sm text-white/80 mb-2">
                {plan.plan_description || 'Standard Plan'}
              </div>
              <div className="text-2xl font-bold text-white">
                ₹{plan.plan_amount}
              </div>
              {plan.bonus_points > 0 && (
                <div className="mt-2 text-xs text-yellow-300">
                  +{plan.bonus_points} Bonus Points!
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Purchase Button */}
      {selectedPlan && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-black/20 backdrop-blur-md">
          <button 
            onClick={() => navigate('/payment', { state: { selectedPlan } })}
            className="w-full bg-gradient-to-r from-pink-500 to-purple-500 text-white py-3 rounded-xl font-semibold"
          >
            Purchase {selectedPlan.plan_points} Points for ₹{selectedPlan.plan_amount}
          </button>
        </div>
      )}
    </div>
  );
};

export default Plans;