import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { customersApi, productsApi, ordersApi } from '../../api/client'

export default function CreateOrderModal({ onClose, onSaved }) {
  const [customers, setCustomers] = useState([])
  const [products, setProducts] = useState([])
  const [customerId, setCustomerId] = useState('')
  const [items, setItems] = useState([{ product_id: '', quantity: 1 }])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([customersApi.getAll(), productsApi.getAll()]).then(([c, p]) => {
      setCustomers(c.data)
      setProducts(p.data)
    })
  }, [])

  const addItem = () => setItems(i => [...i, { product_id: '', quantity: 1 }])
  const removeItem = (idx) => setItems(i => i.filter((_, j) => j !== idx))
  const updateItem = (idx, field, value) =>
    setItems(i => i.map((item, j) => j === idx ? { ...item, [field]: value } : item))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!customerId) return toast.error('Please select a customer')
    if (items.some(i => !i.product_id)) return toast.error('Please select a product for each item')
    setSaving(true)
    try {
      await ordersApi.create({
        customer_id: parseInt(customerId),
        items: items.map(i => ({ product_id: parseInt(i.product_id), quantity: parseInt(i.quantity) })),
      })
      toast.success('Order created')
      onSaved()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Error creating order')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
        <h2 className="text-lg font-semibold mb-4">Create Order</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Customer</label>
            <select
              required
              value={customerId}
              onChange={e => setCustomerId(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select customer...</option>
              {customers.map(c => <option key={c.id} value={c.id}>{c.full_name} ({c.email})</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Items</label>
            {items.map((item, idx) => (
              <div key={idx} className="flex gap-2 mb-2">
                <select
                  value={item.product_id}
                  onChange={e => updateItem(idx, 'product_id', e.target.value)}
                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select product...</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Stock: {p.quantity}) — ${p.price.toFixed(2)}
                    </option>
                  ))}
                </select>
                <input
                  type="number" min="1" value={item.quantity}
                  onChange={e => updateItem(idx, 'quantity', e.target.value)}
                  className="w-20 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {items.length > 1 && (
                  <button type="button" onClick={() => removeItem(idx)}
                    className="text-red-500 text-xl px-1 hover:text-red-700">
                    &times;
                  </button>
                )}
              </div>
            ))}
            <button type="button" onClick={addItem}
              className="text-blue-600 text-sm hover:underline mt-1">
              + Add another item
            </button>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 border border-gray-300 rounded-lg py-2 text-sm hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="flex-1 bg-blue-600 text-white rounded-lg py-2 text-sm hover:bg-blue-700 disabled:opacity-50">
              {saving ? 'Creating...' : 'Create Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
