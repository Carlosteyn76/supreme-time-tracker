import { useState, useEffect } from 'react'
import { useAuthStore } from '../store/authStore'
import { supabase } from '../lib/supabase'
import { User } from '../types'
import { LogOut, Calendar, FileSpreadsheet, FileText, Eye, Users } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import { generateReportData, exportToExcel, exportToPDF, ReportData } from '../utils/reportUtils'

export default function Reports() {
  const { signOut } = useAuthStore()
  const navigate = useNavigate()
  const [employees, setEmployees] = useState<User[]>([])
  const [reportType, setReportType] = useState<'daily' | 'monthly'>('daily')
  const [selectedEmployee, setSelectedEmployee] = useState<string>('')
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [reportData, setReportData] = useState<ReportData | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadEmployees()
  }, [])

  const loadEmployees = async () => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('role', 'employee')
        .order('full_name')

      if (error) throw error
      setEmployees(data || [])
      
      if (data && data.length > 0) {
        setSelectedEmployee(data[0].id)
      }
    } catch (error) {
      console.error('Error loading employees:', error)
    }
  }

  const generateReport = async () => {
    if (!selectedEmployee) {
      alert('Please select an employee')
      return
    }

    setLoading(true)
    try {
      const data = await generateReportData(
        selectedEmployee,
        startDate,
        reportType === 'daily' ? startDate : endDate
      )
      
      if (data) {
        setReportData(data)
      } else {
        alert('Failed to generate report')
      }
    } catch (error) {
      console.error('Error generating report:', error)
      alert('Error generating report')
    } finally {
      setLoading(false)
    }
  }

  const handleExportExcel = () => {
    if (reportData) {
      exportToExcel(reportData, reportType)
    }
  }

  const handleExportPDF = () => {
    if (reportData) {
      exportToPDF(reportData, reportType)
    }
  }

  const openReportInNewTab = () => {
    if (!reportData) return

    const reportWindow = window.open('', '_blank')
    if (!reportWindow) {
      alert('Please allow popups to view the report')
      return
    }

    const html = generateReportHTML(reportData, reportType)
    reportWindow.document.write(html)
    reportWindow.document.close()
  }

  const generateReportHTML = (data: ReportData, type: 'daily' | 'monthly') => {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Time Report - ${data.employee.full_name}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
          .container { max-width: 1200px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
          h1 { color: #1f2937; border-bottom: 3px solid #3b82f6; padding-bottom: 10px; }
          h2 { color: #374151; margin-top: 30px; border-bottom: 2px solid #e5e7eb; padding-bottom: 8px; }
          .info { background: #f3f4f6; padding: 15px; border-radius: 6px; margin: 20px 0; }
          .info p { margin: 5px 0; color: #4b5563; }
          table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          th { background: #3b82f6; color: white; padding: 12px; text-align: left; font-weight: 600; }
          td { padding: 10px; border-bottom: 1px solid #e5e7eb; }
          tr:hover { background: #f9fafb; }
          .summary-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; margin: 20px 0; }
          .summary-card { background: #f3f4f6; padding: 15px; border-radius: 6px; border-left: 4px solid #3b82f6; }
          .summary-card h3 { margin: 0 0 5px 0; color: #6b7280; font-size: 14px; }
          .summary-card p { margin: 0; font-size: 24px; font-weight: bold; color: #1f2937; }
          .badge { display: inline-block; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: 600; }
          .badge-yes { background: #fef3c7; color: #92400e; }
          .badge-no { background: #d1fae5; color: #065f46; }
          .print-btn { background: #3b82f6; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer; font-size: 16px; margin: 10px 5px; }
          .print-btn:hover { background: #2563eb; }
          @media print { .no-print { display: none; } }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="no-print">
            <button class="print-btn" onclick="window.print()">🖨️ Print Report</button>
            <button class="print-btn" onclick="window.close()">✖️ Close</button>
          </div>
          
          <h1>Employee Time Tracking Report</h1>
          
          <div class="info">
            <p><strong>Employee:</strong> ${data.employee.full_name} (${data.employee.username})</p>
            <p><strong>Period:</strong> ${data.dateRange.start} to ${data.dateRange.end}</p>
            <p><strong>Report Type:</strong> ${type === 'daily' ? 'Daily Report' : 'Monthly Report'}</p>
            <p><strong>Generated:</strong> ${new Date().toLocaleString()}</p>
          </div>

          <h2>Summary</h2>
          <div class="summary-grid">
            <div class="summary-card">
              <h3>Total Hours</h3>
              <p>${data.summary.totalHours.toFixed(2)}h</p>
            </div>
            <div class="summary-card">
              <h3>Production Hours</h3>
              <p>${data.summary.productionHours.toFixed(2)}h</p>
            </div>
            <div class="summary-card">
              <h3>Maintenance Hours</h3>
              <p>${data.summary.maintenanceHours.toFixed(2)}h</p>
            </div>
            <div class="summary-card">
              <h3>Break Hours</h3>
              <p>${data.summary.breakHours.toFixed(2)}h</p>
            </div>
            <div class="summary-card">
              <h3>Education Hours</h3>
              <p>${data.summary.educationHours.toFixed(2)}h</p>
            </div>
            <div class="summary-card">
              <h3>Days Worked</h3>
              <p>${data.summary.totalDays}</p>
            </div>
            <div class="summary-card">
              <h3>Late Starts</h3>
              <p>${data.summary.lateStarts}</p>
            </div>
            <div class="summary-card">
              <h3>Overtime Days</h3>
              <p>${data.summary.overtimeDays}</p>
            </div>
          </div>

          <h2>Work Sessions</h2>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Day</th>
                <th>Start Time</th>
                <th>End Time</th>
                <th>Late Start</th>
                <th>Overtime</th>
              </tr>
            </thead>
            <tbody>
              ${data.workSessions.map(session => {
                const startTime = new Date(session.start_of_day)
                const endTime = session.end_of_day ? new Date(session.end_of_day) : null
                const startHour = startTime.getHours()
                const startMinute = startTime.getMinutes()
                const lateStart = startHour > 8 || (startHour === 8 && startMinute > 30)
                
                let overtime = false
                if (endTime) {
                  const endHour = endTime.getHours()
                  const endMinute = endTime.getMinutes()
                  const dayOfWeek = session.day_of_week.toLowerCase()
                  if (dayOfWeek === 'friday') {
                    overtime = endHour > 15 || (endHour === 15 && endMinute > 0)
                  } else if (['monday', 'tuesday', 'wednesday', 'thursday'].includes(dayOfWeek)) {
                    overtime = endHour > 16 || (endHour === 16 && endMinute > 30)
                  }
                }

                return `
                  <tr>
                    <td>${session.date}</td>
                    <td>${session.day_of_week}</td>
                    <td>${startTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}</td>
                    <td>${endTime ? endTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }) : 'In Progress'}</td>
                    <td><span class="badge ${lateStart ? 'badge-yes' : 'badge-no'}">${lateStart ? 'Yes' : 'No'}</span></td>
                    <td><span class="badge ${overtime ? 'badge-yes' : 'badge-no'}">${overtime ? 'Yes' : 'No'}</span></td>
                  </tr>
                `
              }).join('')}
            </tbody>
          </table>

          <h2>Task Time Entries</h2>
          <table>
            <thead>
              <tr>
                <th>Category</th>
                <th>Description</th>
                <th>Training Type</th>
                <th>Start Time</th>
                <th>End Time</th>
                <th>Duration</th>
              </tr>
            </thead>
            <tbody>
              ${data.tasks.map(task => {
                const taskEntries = data.timeEntries.filter(e => e.task_id === task.id)
                
                return taskEntries.map(entry => {
                  const startTime = new Date(entry.start_time)
                  const endTime = entry.end_time ? new Date(entry.end_time) : null
                  const durationSeconds = entry.duration_seconds || 0
                  const hours = Math.floor(durationSeconds / 3600)
                  const minutes = Math.floor((durationSeconds % 3600) / 60)
                  const duration = hours + 'h ' + minutes + 'm'
                  
                  return `
                    <tr>
                      <td><strong>${task.category}</strong></td>
                      <td>${task.description}</td>
                      <td>${task.training_type || '-'}</td>
                      <td>${startTime.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })}</td>
                      <td>${endTime ? endTime.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) : 'In Progress'}</td>
                      <td>${duration}</td>
                    </tr>
                  `
                }).join('')
              }).join('')}
            </tbody>
          </table>
        </div>
      </body>
      </html>
    `
  }

  return (
    <div className="min-h-screen bg-gray-900 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Reports</h1>
            <p className="text-gray-400">Generate daily and monthly reports</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => navigate('/admin')}
              className="bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-4 rounded-lg transition duration-200"
            >
              Dashboard
            </button>
            <button
              onClick={() => navigate('/users')}
              className="bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-200 flex items-center"
            >
              <Users className="w-5 h-5 mr-2" />
              Users
            </button>
            <button
              onClick={() => signOut()}
              className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-200 flex items-center"
            >
              <LogOut className="w-5 h-5 mr-2" />
              Sign Out
            </button>
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Report Type</label>
            <div className="flex gap-4">
              <button
                onClick={() => setReportType('daily')}
                className={`flex-1 py-3 px-4 rounded-lg font-semibold transition duration-200 ${
                  reportType === 'daily'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                <Calendar className="w-5 h-5 inline mr-2" />
                Daily Report
              </button>
              <button
                onClick={() => setReportType('monthly')}
                className={`flex-1 py-3 px-4 rounded-lg font-semibold transition duration-200 ${
                  reportType === 'monthly'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                <Calendar className="w-5 h-5 inline mr-2" />
                Monthly Report
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Employee</label>
            <select
              value={selectedEmployee}
              onChange={(e) => setSelectedEmployee(e.target.value)}
              className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {employees.map(emp => (
                <option key={emp.id} value={emp.id}>
                  {emp.full_name}
                </option>
              ))}
            </select>
          </div>

          {reportType === 'daily' && (
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}

          {reportType === 'monthly' && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          )}

          <div className="pt-4">
            <button
              onClick={generateReport}
              disabled={loading || !selectedEmployee}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-lg transition duration-200 flex items-center justify-center"
            >
              <Calendar className="w-5 h-5 mr-2" />
              {loading ? 'Generating...' : 'Generate Report'}
            </button>
          </div>

          {reportData && (
            <div className="mt-6 space-y-3">
              <div className="bg-green-900/50 border border-green-500 rounded-lg p-4">
                <p className="text-green-200 font-semibold mb-3">✓ Report Generated Successfully</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <button
                    onClick={openReportInNewTab}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-200 flex items-center justify-center"
                  >
                    <Eye className="w-5 h-5 mr-2" />
                    View in New Tab
                  </button>
                  <button
                    onClick={handleExportExcel}
                    className="bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-200 flex items-center justify-center"
                  >
                    <FileSpreadsheet className="w-5 h-5 mr-2" />
                    Export to Excel
                  </button>
                  <button
                    onClick={handleExportPDF}
                    className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-200 flex items-center justify-center"
                  >
                    <FileText className="w-5 h-5 mr-2" />
                    Export to PDF
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="bg-gray-700 rounded-lg p-4">
            <h3 className="text-white font-semibold mb-2">Export Options</h3>
            <p className="text-gray-300 text-sm mb-3">
              Reports will include:
            </p>
            <ul className="text-gray-300 text-sm space-y-1 list-disc list-inside">
              <li>Working hours compliance (late starts, overtime)</li>
              <li>Time breakdown by category</li>
              <li>Task details and descriptions</li>
              <li>Education training types</li>
              {reportType === 'monthly' && (
                <>
                  <li>Monthly aggregated totals</li>
                  <li>Average daily hours</li>
                  <li>Compliance summary</li>
                </>
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
