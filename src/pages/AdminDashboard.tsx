import { useState, useEffect } from 'react'
import { useAuthStore } from '../store/authStore'
import { supabase } from '../lib/supabase'
import { User, Task, TimeEntry, QualityRating } from '../types'
import { LogOut, FileText, RefreshCw, Users, Star, CheckCircle, AlertTriangle } from 'lucide-react'
import { formatTime, getCategoryColor, calculateDuration } from '../utils/timeUtils'
import { useNavigate } from 'react-router-dom'

export default function AdminDashboard() {
  const { signOut } = useAuthStore()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const [employees, setEmployees] = useState<User[]>([])
  const [selectedEmployee, setSelectedEmployee] = useState<string>('')
  const [tasks, setTasks] = useState<Task[]>([])
  const [completedTasks, setCompletedTasks] = useState<Task[]>([])
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [lastRefresh, setLastRefresh] = useState(new Date())
  const [ratingTaskId, setRatingTaskId] = useState<string | null>(null)
  const [ratingValue, setRatingValue] = useState<QualityRating>('acceptable')
  const [ratingComment, setRatingComment] = useState('')
  const [completedTasksDays, setCompletedTasksDays] = useState(7)

  useEffect(() => {
    loadEmployees()
    const interval = setInterval(() => {
      if (selectedEmployee) {
        loadEmployeeTasks(selectedEmployee)
      }
      setLastRefresh(new Date())
    }, 30000)

    return () => clearInterval(interval)
  }, [selectedEmployee])

  const loadEmployees = async () => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('role', 'employee')
        .order('full_name')

      if (error) throw error
      setEmployees(data || [])
      
      if (data && data.length > 0 && !selectedEmployee) {
        setSelectedEmployee(data[0].id)
        loadEmployeeTasks(data[0].id)
      }
    } catch (error) {
      console.error('Error loading employees:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadEmployeeTasks = async (employeeId: string) => {
    try {
      // Load active/paused tasks
      const { data: tasksData } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', employeeId)
        .in('status', ['active', 'paused'])
        .order('created_at', { ascending: false })

      setTasks(tasksData || [])

      // Load completed tasks from the last N days for rating
      const daysAgo = new Date()
      daysAgo.setDate(daysAgo.getDate() - completedTasksDays)
      const cutoffDate = daysAgo.toISOString().split('T')[0]
      
      const { data: completedData } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', employeeId)
        .eq('status', 'completed')
        .gte('updated_at', cutoffDate)
        .order('updated_at', { ascending: false })

      setCompletedTasks(completedData || [])

      if (tasksData && tasksData.length > 0) {
        const taskIds = tasksData.map(t => t.id)
        const { data: entriesData } = await supabase
          .from('time_entries')
          .select('*')
          .in('task_id', taskIds)
          .order('start_time', { ascending: true })

        setTimeEntries(entriesData || [])
      } else {
        setTimeEntries([])
      }
    } catch (error) {
      console.error('Error loading tasks:', error)
    }
  }

  const handleEmployeeChange = (employeeId: string) => {
    setSelectedEmployee(employeeId)
    loadEmployeeTasks(employeeId)
  }

  const handleLogout = async () => {
    await signOut()
    navigate('/login')
  }

  const openRatingModal = (taskId: string, currentRating?: QualityRating, currentComment?: string) => {
    setRatingTaskId(taskId)
    setRatingValue(currentRating || 'acceptable')
    setRatingComment(currentComment || '')
  }

  const closeRatingModal = () => {
    setRatingTaskId(null)
    setRatingValue('acceptable')
    setRatingComment('')
  }

  const submitRating = async () => {
    if (!ratingTaskId || !user) return

    try {
      const { error } = await supabase
        .from('tasks')
        .update({
          quality_rating: ratingValue,
          rating_comment: ratingComment,
          rated_by: user.id,
          rated_at: new Date().toISOString()
        })
        .eq('id', ratingTaskId)

      if (error) throw error

      await loadEmployeeTasks(selectedEmployee)
      closeRatingModal()
      alert('Rating saved successfully!')
    } catch (error) {
      console.error('Error saving rating:', error)
      alert('Error saving rating')
    }
  }

  const getRatingIcon = (rating?: QualityRating) => {
    if (!rating) return null
    switch (rating) {
      case 'excellent':
        return <Star className="w-4 h-4 text-green-500" />
      case 'acceptable':
        return <CheckCircle className="w-4 h-4 text-blue-500" />
      case 'non-conforming':
        return <AlertTriangle className="w-4 h-4 text-red-500" />
    }
  }

  const getRatingBadge = (rating?: QualityRating) => {
    if (!rating) return <span className="text-gray-400 text-sm">Not rated</span>
    
    const badges = {
      excellent: 'bg-green-900/50 text-green-200 border-green-500',
      acceptable: 'bg-blue-900/50 text-blue-200 border-blue-500',
      'non-conforming': 'bg-red-900/50 text-red-200 border-red-500'
    }

    const labels = {
      excellent: 'Excellent',
      acceptable: 'Acceptable',
      'non-conforming': 'Non-conforming'
    }

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-semibold border ${badges[rating]} flex items-center gap-1`}>
        {getRatingIcon(rating)}
        {labels[rating]}
      </span>
    )
  }

  const calculateTaskTime = (taskId: string) => {
    const entries = timeEntries.filter(e => e.task_id === taskId)
    let total = 0
    
    for (const entry of entries) {
      if (entry.end_time) {
        total += entry.duration_seconds || 0
      } else {
        total += calculateDuration(entry.start_time)
      }
    }
    
    return total
  }

  const getCategoryTotals = () => {
    const totals = {
      production: 0,
      maintenance: 0,
      break: 0,
      education: 0,
    }

    tasks.forEach(task => {
      const time = calculateTaskTime(task.id)
      totals[task.category] += time
    })

    return totals
  }

  const categoryTotals = getCategoryTotals()
  const activeTasks = tasks.filter(t => t.status === 'active')
  const selectedEmployeeData = employees.find(e => e.id === selectedEmployee)

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-900 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Admin Dashboard</h1>
            <p className="text-gray-400">Real-time employee monitoring</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => navigate('/users')}
              className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition duration-200 flex items-center"
            >
              <Users className="w-4 h-4 mr-2" />
              Users
            </button>
            <button
              onClick={() => navigate('/reports')}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition duration-200 flex items-center"
            >
              <FileText className="w-4 h-4 mr-2" />
              Reports
            </button>
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition duration-200 flex items-center"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </button>
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-white">Select Employee</h2>
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <RefreshCw className="w-4 h-4" />
              Last updated: {lastRefresh.toLocaleTimeString()}
            </div>
          </div>
          <select
            value={selectedEmployee}
            onChange={(e) => handleEmployeeChange(e.target.value)}
            className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg"
          >
            {employees.map(emp => (
              <option key={emp.id} value={emp.id}>
                {emp.full_name} ({emp.username})
              </option>
            ))}
          </select>
        </div>

        {selectedEmployeeData && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              <div className="bg-blue-900/50 border border-blue-500 rounded-lg p-6">
                <h3 className="text-blue-300 text-sm font-semibold mb-2">PRODUCTION</h3>
                <p className="text-white text-2xl font-bold">{formatTime(categoryTotals.production)}</p>
              </div>
              <div className="bg-orange-900/50 border border-orange-500 rounded-lg p-6">
                <h3 className="text-orange-300 text-sm font-semibold mb-2">MAINTENANCE</h3>
                <p className="text-white text-2xl font-bold">{formatTime(categoryTotals.maintenance)}</p>
              </div>
              <div className="bg-green-900/50 border border-green-500 rounded-lg p-6">
                <h3 className="text-green-300 text-sm font-semibold mb-2">BREAK</h3>
                <p className="text-white text-2xl font-bold">{formatTime(categoryTotals.break)}</p>
              </div>
              <div className="bg-purple-900/50 border border-purple-500 rounded-lg p-6">
                <h3 className="text-purple-300 text-sm font-semibold mb-2">EDUCATION</h3>
                <p className="text-white text-2xl font-bold">{formatTime(categoryTotals.education)}</p>
              </div>
            </div>

            {activeTasks.length > 0 && (
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-white mb-4">Active Tasks</h2>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {activeTasks.map(task => (
                    <div key={task.id} className="bg-gray-800 rounded-lg p-4 border-l-4" style={{ borderLeftColor: getCategoryColor(task.category).replace('bg-', '#') }}>
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className={`${getCategoryColor(task.category)} text-white text-xs font-semibold px-2 py-1 rounded`}>
                              {task.category.toUpperCase()}
                            </span>
                            <span className="bg-green-900 text-green-200 text-xs px-2 py-1 rounded">
                              ACTIVE
                            </span>
                          </div>
                          <p className="text-white font-medium">{task.description}</p>
                          {task.training_type && (
                            <p className="text-purple-300 text-sm mt-1">Training: {task.training_type}</p>
                          )}
                        </div>
                      </div>
                      <div className="text-2xl font-bold text-white timer-display">
                        {formatTime(calculateTaskTime(task.id))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tasks.length === 0 && (
              <div className="bg-gray-800 rounded-lg p-8 text-center">
                <p className="text-gray-400 text-lg">No active or paused tasks for this employee</p>
              </div>
            )}

            {completedTasks.length > 0 && (
              <div className="mt-8">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-2xl font-bold text-white">Completed Tasks</h2>
                  <select
                    value={completedTasksDays}
                    onChange={(e) => {
                      setCompletedTasksDays(Number(e.target.value))
                      loadEmployeeTasks(selectedEmployee)
                    }}
                    className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value={1}>Today</option>
                    <option value={7}>Last 7 days</option>
                    <option value={14}>Last 14 days</option>
                    <option value={30}>Last 30 days</option>
                    <option value={90}>Last 90 days</option>
                  </select>
                </div>
                <div className="space-y-3">
                  {completedTasks.map(task => (
                    <div key={task.id} className="bg-gray-800 rounded-lg p-4 border border-gray-700">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className={`${getCategoryColor(task.category)} text-white text-xs font-semibold px-2 py-1 rounded`}>
                              {task.category.toUpperCase()}
                            </span>
                            {getRatingBadge(task.quality_rating)}
                            <span className="text-gray-400 text-xs">
                              {new Date(task.updated_at).toLocaleDateString()} {new Date(task.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className="text-white font-medium mb-1">{task.description}</p>
                          {task.training_type && (
                            <p className="text-purple-300 text-sm">Training: {task.training_type}</p>
                          )}
                          {task.rating_comment && (
                            <p className="text-gray-400 text-sm mt-2 italic">"{task.rating_comment}"</p>
                          )}
                        </div>
                        <button
                          onClick={() => openRatingModal(task.id, task.quality_rating, task.rating_comment)}
                          className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm transition duration-200"
                        >
                          {task.quality_rating ? 'Edit Rating' : 'Rate Task'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Rating Modal */}
      {ratingTaskId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-white mb-4">Rate Task Quality</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Quality Rating
                </label>
                <select
                  value={ratingValue}
                  onChange={(e) => setRatingValue(e.target.value as QualityRating)}
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="excellent">🌟 Excellent</option>
                  <option value="acceptable">✓ Acceptable</option>
                  <option value="non-conforming">⚠️ Non-conforming</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Comment (Optional)
                </label>
                <textarea
                  value={ratingComment}
                  onChange={(e) => setRatingComment(e.target.value)}
                  placeholder="Add feedback or notes..."
                  rows={3}
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={submitRating}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-200"
                >
                  Save Rating
                </button>
                <button
                  onClick={closeRatingModal}
                  className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-4 rounded-lg transition duration-200"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
