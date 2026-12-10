import React from 'react';
import { Package } from 'lucide-react';
import { formatPKR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { ProductImage } from './ProductImage';

export const OrdersPage: React.FC = () => {
  const { store, navigate } = useStore();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="pb-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700 mb-1">
            Order Tracking
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Previous Orders ({store.orders.length})
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            All Cash on Delivery and transfer receipts placed on this browser are saved locally.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate({ page: 'shop' })}
          className="px-4 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 self-start"
        >
          Continue Shopping
        </button>
      </div>

      {store.orders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <Package className="w-10 h-10 text-slate-300 mx-auto mb-3" strokeWidth={1.5} />
          <h2 className="font-display text-lg font-bold text-slate-900 mb-1">
            No orders placed yet
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
            Complete a Cash on Delivery demo checkout to see your itemized receipt and order status saved here.
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'shop' })}
            className="px-6 py-2.5 bg-blue-700 text-white text-sm font-semibold rounded-lg hover:bg-blue-800"
          >
            Start Shopping
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {store.orders.map((order) => (
            <article
              key={order.orderId}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
            >
              <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 text-sm">
                <div className="flex flex-wrap items-center gap-5">
                  <div>
                    <span className="text-xs text-slate-500 block">Order ID</span>
                    <span className="font-mono font-semibold text-slate-900">{order.orderId}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Status</span>
                    <span className="font-semibold text-emerald-700">{order.status}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Placed On</span>
                    <span className="font-medium text-slate-800">
                      {new Date(order.createdAt).toLocaleDateString('en-PK', {
                        dateStyle: 'medium',
                      })}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Destination</span>
                    <span className="font-medium text-slate-800">
                      {order.customer.area}, {order.customer.city}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <span className="text-xs text-slate-500 block">
                      Total ({order.customer.paymentMethod === 'cod' ? 'COD' : 'Transfer'})
                    </span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      {formatPKR(order.total)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'order-confirmation', orderId: order.orderId })}
                    className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
                  >
                    View Receipt
                  </button>
                </div>
              </div>

              <div className="p-5 divide-y divide-slate-100">
                {order.items.map((item) => (
                  <div
                    key={`${order.orderId}-${item.productId}-${item.variation}`}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center gap-3"
                  >
                    <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                      <ProductImage src={item.image} alt={item.name} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{item.name}</p>
                      <p className="text-xs text-slate-500">
                        {item.variation} · Qty {item.quantity}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-slate-900 tabular-nums">
                      {formatPKR(item.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
