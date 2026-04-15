const vehicleEntryLogs = [
  {
    id: 'LOG-001',
    plateNumber: 'ABC-1234',
    vehicleType: 'Sedan',
    entryDate: '2026-04-15',
    entryTime: '07:42 AM',
  },
  {
    id: 'LOG-002',
    plateNumber: 'XYZ-5678',
    vehicleType: 'SUV',
    entryDate: '2026-04-15',
    entryTime: '08:05 AM',
  },
  {
    id: 'LOG-003',
    plateNumber: 'JLM-9021',
    vehicleType: 'Motorcycle',
    entryDate: '2026-04-15',
    entryTime: '08:26 AM',
  },
  {
    id: 'LOG-004',
    plateNumber: 'QWE-7410',
    vehicleType: 'Van',
    entryDate: '2026-04-15',
    entryTime: '09:14 AM',
  },
]

export default function DataLogs() {
  return (
    <section className="panel">
      <h2 className="panel-title">Vehicle Entry Data Logs</h2>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Log ID</th>
              <th>Plate Number</th>
              <th>Vehicle Type</th>
              <th>Date</th>
              <th>Time</th>
            </tr>
          </thead>
          <tbody>
            {vehicleEntryLogs.map((log) => (
              <tr key={log.id}>
                <td>{log.id}</td>
                <td>{log.plateNumber}</td>
                <td>{log.vehicleType}</td>
                <td>{log.entryDate}</td>
                <td>{log.entryTime}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

