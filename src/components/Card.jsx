import React from 'react';

function Card({ data, onClick }) {
  console.log('data in Card.jsx', data);

  const truncateName = (name) => {
    if (!name) return '';
    return name.length > 8 ? name.slice(0, 8) + '...' : name;
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 p-4">
      {data?.length > 0 ? (
        data.map((item, index) => (
          <div
            key={index}
            className="relative bg-gray-800 text-white rounded-2xl overflow-hidden shadow-lg transform transition-all hover:scale-105 hover:shadow-xl"
          >
            {/* Thumbnail */}
            <div 
              className="relative cursor-pointer"
              onClick={() => onClick(item.user_id)}
            >
              <img
                src={item.user_profile_image || 'https://via.placeholder.com/300'}
                alt={item.name}
                className="w-full h-48 object-cover"
              />

              {/* Live Badge */}
              {item.user_status && (
                <span className="absolute top-2 right-2 bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                  LIVE
                </span>
              )}

              {/* Gradient Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
            </div>

            {/* Details Section */}
            <div className="p-3">
              <h3 className="text-base font-semibold">{truncateName(item.name)}</h3>
              <div className="flex items-center text-sm text-gray-400 space-x-2">
                <span className="truncate">{item.user_country || 'Unknown'}</span>
                <span>•</span>
                <span className="whitespace-nowrap">{item.watching || '0'} watching</span>
              </div>
            </div>
          </div>
        ))
      ) : (
        <p className="text-white">No live broadcasts available</p>
      )}
    </div>
  );
}

export default Card;