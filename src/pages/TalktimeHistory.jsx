import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchSpendEarningHistory } from '../components/api';
import BackButton from '../components/BackButton';

const TalktimeHistory = () => {
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [balance, setBalance] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);

  const fetchHistory = async (page = 1) => {
    try {
      if (page === 1) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }
      
      const response = await fetchSpendEarningHistory(page);
      
      if (response.success) {
        const { data, last_page, current_page } = response.result;
        
        // Update transactions based on page number
        setTransactions(prev => page === 1 ? data : [...prev, ...data]);
        setTotalPages(last_page);
        setCurrentPage(current_page);
        
        // Set the current balance from the latest transaction
        if (data?.length > 0 && page === 1) {
          setBalance(data[0].points || 0);
        }
      } else {
        setError('Failed to load transaction history');
      }
    } catch (err) {
      console.error('Error fetching history:', err);
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    fetchHistory(1);
  }, []);

  // Function to format date
  const formatDate = (dateString) => {
    if (!dateString) return '';
    
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      hour12: true
    });
  };

  // Function to format duration
  const formatDuration = (seconds) => {
    if (!seconds) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Function to determine transaction type and get appropriate icon
  const getTransactionDetails = (transaction) => {
    if (transaction.call_duration > 0) {
      return {
        icon: '📞',
        color: 'text-red-400',
        bgColor: 'bg-red-400/20',
        type: 'Call'
      };
    } else if (transaction.recharge_amount > 0) {
      return {
        icon: '💰',
        color: 'text-green-400',
        bgColor: 'bg-green-400/20',
        type: 'Recharge'
      };
    } else if (transaction.credit > 0) {
      return {
        icon: '💎',
        color: 'text-blue-400',
        bgColor: 'bg-blue-400/20',
        type: 'Credit'
      };
    } else {
      return {
        icon: '💸',
        color: 'text-gray-400',
        bgColor: 'bg-gray-400/20',
        type: 'Debit'
      };
    }
  };

  const handleLoadMore = () => {
    if (!loadingMore && currentPage < totalPages) {
      fetchHistory(currentPage + 1);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-700 via-purple-500 to-pink-400 p-4">
      <BackButton />
      
      <div className="max-w-md mx-auto mt-12">
        {/* Header */}
        <h2 className="text-white text-2xl font-bold text-center mb-6">
          Points History
        </h2>

        {/* Balance Card */}
        <div className="bg-white/20 backdrop-blur-md p-6 rounded-xl text-white mb-6 shadow-lg">
          <p className="text-lg font-semibold">Current Balance</p>
          <div className="flex items-baseline mt-2">
            <p className="text-3xl font-bold">{balance}</p>
            <p className="ml-2 text-white/80">Points</p>
          </div>
        </div>

        {/* Transactions List */}
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white"></div>
          </div>
        ) : error ? (
          <div className="bg-red-500/20 text-white p-4 rounded-lg text-center">
            {error}
          </div>
        ) : transactions.length === 0 ? (
          <div className="bg-white/10 backdrop-blur-md p-8 rounded-xl text-center text-white">
            <p className="text-lg">No transaction history found</p>
            <p className="text-sm text-white/70 mt-2">Your transactions will appear here</p>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {transactions.map((item, index) => {
                const { icon, color, bgColor, type } = getTransactionDetails(item);
                const isCredit = item.credit > 0;
                const amount = isCredit ? item.credit : item.debit;
                
                return (
                  <div
                    key={item.transaction_id || index}
                    className="bg-white/10 backdrop-blur-md p-4 rounded-xl text-white flex items-center"
                  >
                    <div className={`${bgColor} p-3 rounded-full mr-4`}>
                      <span className="text-xl">{icon}</span>
                    </div>
                    
                    <div className="flex-1">
                      <p className="font-semibold">
                        {item.transaction_narration || `${type} Transaction`}
                      </p>
                      <p className="text-sm text-white/70">{formatDate(item.created_at)}</p>
                      {item.call_duration > 0 && (
                        <p className="text-xs text-blue-200">
                          Duration: {formatDuration(item.call_duration)}
                        </p>
                      )}
                      {item.recharge_amount > 0 && (
                        <p className="text-xs text-green-200">
                          Amount: ₹{item.recharge_amount}
                        </p>
                      )}
                      <p className="text-xs text-white/60">
                        ID: {item.transaction_id}
                      </p>
                    </div>
                    
                    <div className="text-right">
                      <p className={`font-bold ${isCredit ? 'text-green-400' : 'text-red-400'}`}>
                        {isCredit ? '+' : '-'}{amount}
                      </p>
                      <p className="text-xs text-white/60">
                        Balance: {item.points}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Load More Button */}
            {currentPage < totalPages && (
              <button
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="w-full mt-4 py-3 bg-white/20 backdrop-blur-md rounded-xl text-white font-medium hover:bg-white/30 transition-all disabled:opacity-50 flex items-center justify-center"
              >
                {loadingMore ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
                ) : (
                  'Load More'
                )}
              </button>
            )}

            {/* Pagination Info */}
            <p className="text-center text-white/60 text-sm mt-4">
              Page {currentPage} of {totalPages}
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default TalktimeHistory;