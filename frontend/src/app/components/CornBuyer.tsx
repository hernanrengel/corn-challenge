'use client';

import { useEffect } from 'react';
import { useBuyCorn, useGetCorn } from '../hooks/useBuyCorn';
import { Bounce, ToastContainer, toast } from 'react-toastify';

interface CornBuyerProps {
  clientId: string;
}

export default function CornBuyer({ clientId }: CornBuyerProps) {
  const { cornCount, loading, error, animate, buyCorn } = useBuyCorn(clientId);

  const { totalCornCount, loading: loadingGetCount, error: errorGetCount, getCorn } = useGetCorn();

  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  useEffect(() => {
    if (errorGetCount) {
      toast.error(errorGetCount);
    }
  }, [errorGetCount]);

  useEffect(() => {
    getCorn();
  }, [cornCount]);

  return (
    <div className="w-screen h-screen flex items-center justify-center bg-yellow-50 p-4">
      <div className="bg-white shadow-lg rounded-2xl p-8 w-full max-w-sm text-center">
        <h1 className="text-3xl font-bold mb-6 text-yellow-600">Bob’s Corn</h1>

        <p
          className={`text-xl mb-6 transition-transform duration-200 text-gray-500 ${
            animate ? 'scale-110 text-black-700' : ''
          }`}
        >
          Corn bought: <span className="font-bold text-gray-600">{loadingGetCount ? 'Loading...' : totalCornCount}</span>
        </p>

        <button
          onClick={() => {
            buyCorn();
            getCorn();
          }}
          disabled={loading}
          aria-busy={loading}
          className={`bg-yellow-400 hover:bg-yellow-500 text-white font-bold py-3 px-6 rounded-xl shadow transition duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          {loading ? 'Buying...' : 'Buy Corn'}
        </button>

        <p className="text-sm text-gray-600 mt-4">
          You can buy 1 corn per minute. Click the button to buy corn.
        </p>
      </div>

      <ToastContainer
        position="top-right"
        autoClose={2000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick={true}
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
        transition={Bounce}
      />
    </div>
  );
}
