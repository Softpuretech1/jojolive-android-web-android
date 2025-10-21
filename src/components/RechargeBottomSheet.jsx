import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { fetchRechargePlans } from './api';

const RechargeBottomSheet = ({ 
  isOpen, 
  onClose, 
  requiredPoints = 0,
  onPlanSelect
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [error, setError] = useState(null);
  const [shouldFetchPlans, setShouldFetchPlans] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShouldFetchPlans(true);
    }
  }, [isOpen]);

  useEffect(() => {
    const getPlans = async () => {
      if (!shouldFetchPlans) return;
      
      try {
        setLoading(true);
        
        const response = await fetchRechargePlans();
        if (response?.success) {
          const sortedPlans = response.result.sort((a, b) => a.plan_amount - b.plan_amount);
          setPlans(sortedPlans);
          
          if (requiredPoints > 0) {
            const recommendedPlan = sortedPlans.find(plan => plan.plan_points >= requiredPoints);
            handlePlanSelection(recommendedPlan || sortedPlans[0]);
          }
        } else {
          setError('Failed to load recharge plans');
        }
      } catch (err) {
        setError('Something went wrong');
      } finally {
        setLoading(false);
        setShouldFetchPlans(false);
      }
    };

    getPlans();
  }, [shouldFetchPlans, requiredPoints]);

  const handlePlanSelection = (plan) => {
    console.log('Selected plan in RechargeBottomSheet:', plan);
    setSelectedPlan(plan);
    if (onPlanSelect) {
      onPlanSelect(plan);
    }
  };

  const handlePurchase = () => {
    console.log('Proceeding with plan:', selectedPlan);
    if (selectedPlan) {
      navigate('/payment', { state: { selectedPlan } });
    } else {
      navigate('/payment');
    }
  //  onClose();
  };

  const handleCancel = () => {
    console.log('Cancel clicked in RechargeBottomSheet');
    console.log('Current location:', location.pathname);

    // Close the bottom sheet first
    onClose();

    // Only navigate if we're not on the video player page
    if (location.pathname !== '/video-player') {
      console.log('Navigating to dashboard');
      navigate('/dashboard');
    } else {
      console.log('On video player page, just closing sheet');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm transition-all">
      <div 
        className="bg-gradient-to-br from-purple-900 to-indigo-800 rounded-t-3xl w-full max-w-md p-5 pb-8 transform transition-transform duration-300 ease-out"
        style={{ 
          maxHeight: '80vh',
          overflowY: 'auto',
          boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.3)'
        }}
      >
        {/* Handle for dragging */}
        <div className="flex justify-center mb-4">
          <div className="w-12 h-1.5 bg-white/30 rounded-full"></div>
        </div>
        
        {/* Header */}
        <div className="text-center mb-6">
          <h3 className="text-xl font-bold text-white">Recharge Required</h3>
          {requiredPoints > 0 && (
            <p className="text-white/80 mt-1">
              You need at least {requiredPoints} points to make this call
            </p>
          )}
        </div>
        
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-white"></div>
          </div>
        ) : error ? (
          <div className="bg-red-500/20 text-white p-4 rounded-lg text-center">
            {error}
          </div>
        ) : (
          <>
            {/* Plans Grid */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              {plans.slice(0, 4).map((plan) => (
                <div
                  key={plan.id}
                  onClick={() => handlePlanSelection(plan)}
                  className={`relative overflow-hidden rounded-xl backdrop-blur-md transition-all duration-200 ${
                    selectedPlan?.id === plan.id
                      ? 'bg-white/30 scale-95 border-2 border-pink-400'
                      : 'bg-white/10 hover:bg-white/20'
                  }`}
                >
                  {plan.is_popular && (
                    <div className="absolute top-0 right-0 bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-xs px-2 py-0.5 rounded-bl-lg">
                      Popular
                    </div>
                  )}
                  
                  <div className="p-3 text-center">
                    <div className="text-2xl font-bold text-white mb-1">
                      {plan.plan_points} 🌟
                    </div>
                    <div className="text-lg font-bold text-white">
                      ₹{plan.plan_amount}
                    </div>
                    {plan.bonus_points > 0 && (
                      <div className="mt-1 text-xs text-yellow-300">
                        +{plan.bonus_points} Bonus!
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
            
            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={handleCancel}
                className="flex-1 py-3 rounded-xl bg-white/10 text-white font-medium hover:bg-white/20 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handlePurchase}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-pink-500 to-purple-500 text-white font-medium hover:opacity-90 transition-all"
              >
                Recharge Now
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default RechargeBottomSheet;