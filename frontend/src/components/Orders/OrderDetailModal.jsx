export default function OrderDetailModal({ order, onClose }) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
        <h2 className="text-lg font-semibold mb-4">Order #{order.id} Details</h2>
        <div className="space-y-2 text-sm mb-4">
          <p><span className="font-medium text-gray-600">Customer ID:</span> {order.customer_id}</p>
          <p><span className="font-medium text-gray-600">Date:</span> {new Date(order.created_at).toLocaleString()}</p>
          <p><span className="font-medium text-gray-600">Total:</span> <span className="text-green-700 font-bold">${order.total_amount.toFixed(2)}</span></p>
        </div>
        <table className="w-full text-sm border rounded-lg overflow-hidden">
          <thead className="bg-gray-50 border-b">
            <tr className="text-left text-gray-500">
              <th className="px-3 py-2">Product ID</th>
              <th className="px-3 py-2">Qty</th>
              <th className="px-3 py-2">Unit Price</th>
              <th className="px-3 py-2">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map(item => (
              <tr key={item.id} className="border-b last:border-0">
                <td className="px-3 py-2">#{item.product_id}</td>
                <td className="px-3 py-2">{item.quantity}</td>
                <td className="px-3 py-2">${item.unit_price.toFixed(2)}</td>
                <td className="px-3 py-2 font-medium">${(item.quantity * item.unit_price).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <button onClick={onClose}
          className="mt-4 w-full border border-gray-300 rounded-lg py-2 text-sm hover:bg-gray-50">
          Close
        </button>
      </div>
    </div>
  )
}
