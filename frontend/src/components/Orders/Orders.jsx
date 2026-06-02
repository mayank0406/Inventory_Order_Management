import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { ordersApi } from '../../api/client'
import CreateOrderModal from './CreateOrderModal'
import OrderDetailModal from './OrderDetailModal'

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState(null)

  const load = () => ordersApi.getAll().then(r => setOrders(r.data)).finally(() => setLoading(false))

  useEffect(() => { load() }, [])

  const handleCancel = async (id) => {
    if (!confirm('Cancel this order? Stock will be restored.')) return
    try {
      await ordersApi.delete(id)
      toast.success('Order cancelled')
      load()
    } catch {
      toast.error('Failed to cancel order')
    }
  }

  if (loading) return <p className="text-center text-gray-500 mt-10">Loading...</p>

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Orders</h1>
        <button
          onClick={() => setShowCreate(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700"
        >
          + Create Order
        </button>
      </div>

      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr className="text-left text-gray-500">
              <th className="px-4 py-3">Order ID</th>
              <th className="px-4 py-3">Customer ID</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr><td colSpan={5} className="text-center text-gray-400 py-8">No orders found</td></tr>
            ) : orders.map(o => (
              <tr key={o.id} className="border-b last:border-0 hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">#{o.id}</td>
                <td className="px-4 py-3 text-gray-500">Customer #{o.customer_id}</td>
                <td className="px-4 py-3 font-semibold text-green-700">${o.total_amount.toFixed(2)}</td>
                <td className="px-4 py-3 text-gray-400">{new Date(o.created_at).toLocaleDateString()}</td>
                <td className="px-4 py-3 flex gap-2">
                  <button onClick={() => setSelectedOrder(o)} className="text-blue-600 hover:underline text-xs">
                    View
                  </button>
                  <button onClick={() => handleCancel(o.id)} className="text-red-500 hover:underline text-xs">
                    Cancel
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showCreate && (
        <CreateOrderModal onClose={() => setShowCreate(false)} onSaved={() => { setShowCreate(false); load() }} />
      )}
      {selectedOrder && (
        <OrderDetailModal order={selectedOrder} onClose={() => setSelectedOrder(null)} />
      )}
    </div>
  )
}
