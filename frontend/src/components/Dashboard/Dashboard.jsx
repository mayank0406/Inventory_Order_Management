import { useEffect, useState } from 'react'
import { dashboardApi } from '../../api/client'

function StatCard({ title, value, color }) {
  return (
    <div className={`bg-white rounded-lg shadow p-6 border-l-4 ${color}`}>
      <p className="text-sm font-medium text-gray-500">{title}</p>
      <p className="text-3xl font-bold text-gray-800 mt-1">{value}</p>
    </div>
  )
}

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    dashboardApi.get().then(res => setData(res.data)).finally(() => setLoading(false))
  }, [])

  if (loading) return <p className="text-center text-gray-500 mt-10">Loading dashboard...</p>
  if (!data) return <p className="text-center text-red-500 mt-10">Failed to load dashboard.</p>

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Dashboard</h1>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
        <StatCard title="Total Products" value={data.total_products} color="border-blue-500" />
        <StatCard title="Total Customers" value={data.total_customers} color="border-green-500" />
        <StatCard title="Total Orders" value={data.total_orders} color="border-purple-500" />
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-700 mb-4">
          Low Stock Products
          <span className="ml-2 text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full">
            qty &lt; 10
          </span>
        </h2>
        {data.low_stock_products.length === 0 ? (
          <p className="text-gray-400 text-sm">All products are well stocked.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b">
                <th className="pb-2">Name</th>
                <th className="pb-2">SKU</th>
                <th className="pb-2">Qty</th>
              </tr>
            </thead>
            <tbody>
              {data.low_stock_products.map(p => (
                <tr key={p.id} className="border-b last:border-0">
                  <td className="py-2 font-medium">{p.name}</td>
                  <td className="py-2 text-gray-500">{p.sku}</td>
                  <td className="py-2 text-red-600 font-semibold">{p.quantity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
