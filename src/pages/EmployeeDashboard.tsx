import { useState, useEffect } from 'react'
import { useAuthStore } from '../store/authStore'
import { supabase } from '../lib/supabase'
import { Task, TimeEntry, WorkSession, TaskCategory, QualityRating } from '../types'
import TaskCard from '../components/TaskCard'
import CreateTaskModal from '../components/CreateTaskModal'
import { LogOut, Plus, Clock, Star, CheckCircle, AlertTriangle, AlertCircle } from 'lucide-react'
import { getDayOfWeek } from '../utils/timeUtils'

export default function EmployeeDashboard() {
  const { user, signOut } = useAuthStore()
  const [tasks, setTasks] = useState<Task[]>([])
  const [completedTasks, setCompletedTasks] = useState<Task[]>([])
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([])
  const [workSession, setWorkSession] = useState<WorkSession | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [loading, setLoading] = useState(true)
  const [idleMinutes, setIdleMinutes] = useState(0)
  const [lastActivityTime, setLastActivityTime] = useState<Date | null>(null)

  useEffect(() => {
    if (user) {
      loadData()
    }
  }, [user])

  const loadData = async () => {
    if (!user) return

    try {
      const today = new Date().toISOString().split('T')[0]

      const { data: sessionData } = await supabase
        .from('work_sessions')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', today)
        .single()

      setWorkSession(sessionData)

      const { data: tasksData } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', user.id)
        .in('status', ['active', 'paused'])
        .order('created_at', { ascending: false })

      setTasks(tasksData || [])

      // Load completed tasks from today
      const { data: completedData } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'completed')
        .gte('updated_at', today)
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
      }

      // Calculate last activity time for idle detection
      calculateLastActivity(tasksData || [], completedData || [])
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }

  const calculateLastActivity = (activeTasks: Task[], completedTasksList: Task[]) => {
    const allTasks = [...activeTasks, ...completedTasksList]
    if (allTasks.length === 0) {
      setLastActivityTime(null)
      return
    }

    // Find most recent activity (task pause/complete time)
    const mostRecentTask = allTasks.reduce((latest, task) => {
      const taskTime = new Date(task.updated_at)
      const latestTime = new Date(latest.updated_at)
      return taskTime > latestTime ? task : latest
    })

    setLastActivityTime(new Date(mostRecentTask.updated_at))
  }

  // Idle time monitoring
  useEffect(() => {
    const interval = setInterval(() => {
      if (!workSession || workSession.end_of_day || !lastActivityTime) {
        setIdleMinutes(0)
        return
      }

      // Check if there are any active tasks
      const hasActiveTasks = tasks.some(t => t.status === 'active')
      
      // Don't show idle warning if there's an active break task
      const hasActiveBreak = tasks.some(t => t.status === 'active' && t.category === 'break')
      
      if (hasActiveTasks || hasActiveBreak) {
        setIdleMinutes(0)
        return
      }

      // Calculate idle time
      const now = new Date()
      const idleMs = now.getTime() - lastActivityTime.getTime()
      const idleMins = Math.floor(idleMs / 60000)
      
      setIdleMinutes(idleMins)
    }, 30000) // Check every 30 seconds

    return () => clearInterval(interval)
  }, [workSession, lastActivityTime, tasks])

  const startDay = async () => {
    if (!user) return

    try {
      const now = new Date()
      const today = now.toISOString().split('T')[0]
      const dayOfWeek = getDayOfWeek(now)

      const { data, error } = await supabase
        .from('work_sessions')
        .insert({
          user_id: user.id,
          start_of_day: now.toISOString(),
          date: today,
          day_of_week: dayOfWeek,
        })
        .select()
        .single()

      if (error) throw error
      setWorkSession(data)
    } catch (error) {
      console.error('Error starting day:', error)
    }
  }

  const endDay = async () => {
    if (!user || !workSession) return

    try {
      const activeTasks = tasks.filter(t => t.status === 'active')
      
      for (const task of activeTasks) {
        await pauseTask(task.id)
      }

      const { data, error } = await supabase
        .from('work_sessions')
        .update({ end_of_day: new Date().toISOString() })
        .eq('id', workSession.id)
        .select()
        .single()

      if (error) throw error
      setWorkSession(data)
    } catch (error) {
      console.error('Error ending day:', error)
    }
  }

  const restartDay = async () => {
    if (!user || !workSession) return

    try {
      const { data, error } = await supabase
        .from('work_sessions')
        .update({ end_of_day: null })
        .eq('id', workSession.id)
        .select()
        .single()

      if (error) throw error
      setWorkSession(data)
    } catch (error) {
      console.error('Error restarting day:', error)
    }
  }

  const createTask = async (category: TaskCategory, description: string, trainingType?: string) => {
    if (!user) return

    try {
      const { data: taskData, error: taskError } = await supabase
        .from('tasks')
        .insert({
          user_id: user.id,
          category,
          description,
          training_type: trainingType,
          status: 'active',
        })
        .select()
        .single()

      if (taskError) throw taskError

      const { data: entryData, error: entryError } = await supabase
        .from('time_entries')
        .insert({
          task_id: taskData.id,
          start_time: new Date().toISOString(),
          entry_type: 'active',
        })
        .select()
        .single()

      if (entryError) throw entryError

      setTasks([taskData, ...tasks])
      setTimeEntries([...timeEntries, entryData])
    } catch (error) {
      console.error('Error creating task:', error)
      throw error
    }
  }

  const pauseTask = async (taskId: string) => {
    try {
      const activeEntry = timeEntries.find(e => e.task_id === taskId && !e.end_time)
      if (!activeEntry) return

      const now = new Date().toISOString()
      const duration = Math.floor((new Date(now).getTime() - new Date(activeEntry.start_time).getTime()) / 1000)

      await supabase
        .from('time_entries')
        .update({
          end_time: now,
          duration_seconds: duration,
        })
        .eq('id', activeEntry.id)

      await supabase
        .from('tasks')
        .update({ status: 'paused', updated_at: now })
        .eq('id', taskId)

      await loadData()
    } catch (error) {
      console.error('Error pausing task:', error)
    }
  }

  const resumeTask = async (taskId: string) => {
    try {
      const { error: entryError } = await supabase
        .from('time_entries')
        .insert({
          task_id: taskId,
          start_time: new Date().toISOString(),
          entry_type: 'active',
        })
        .select()
        .single()

      if (entryError) throw entryError

      await supabase
        .from('tasks')
        .update({ status: 'active', updated_at: new Date().toISOString() })
        .eq('id', taskId)

      await loadData()
    } catch (error) {
      console.error('Error resuming task:', error)
    }
  }

  const completeTask = async (taskId: string) => {
    try {
      const activeEntry = timeEntries.find(e => e.task_id === taskId && !e.end_time)
      
      if (activeEntry) {
        const now = new Date().toISOString()
        const duration = Math.floor((new Date(now).getTime() - new Date(activeEntry.start_time).getTime()) / 1000)

        await supabase
          .from('time_entries')
          .update({
            end_time: now,
            duration_seconds: duration,
          })
          .eq('id', activeEntry.id)
      }

      await supabase
        .from('tasks')
        .update({ status: 'completed', updated_at: new Date().toISOString() })
        .eq('id', taskId)

      await loadData()
    } catch (error) {
      console.error('Error completing task:', error)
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
    if (!rating) return null
    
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

  const getRatingStats = () => {
    const stats = {
      excellent: 0,
      acceptable: 0,
      'non-conforming': 0,
      unrated: 0
    }

    completedTasks.forEach(task => {
      if (task.quality_rating) {
        stats[task.quality_rating]++
      } else {
        stats.unrated++
      }
    })

    return stats
  }

  const activeTasks = tasks.filter(t => t.status === 'active')
  const pausedTasks = tasks.filter(t => t.status === 'paused')
  const activeProductionCount = activeTasks.filter(t => t.category === 'production').length
  const hasExclusiveTask = activeTasks.some(t => ['maintenance', 'break', 'education'].includes(t.category))
  const ratingStats = getRatingStats()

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
            <h1 className="text-3xl font-bold text-white mb-2">Employee Dashboard</h1>
            <p className="text-gray-400">Welcome, {user?.full_name}</p>
          </div>
          <button
            onClick={() => signOut()}
            className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-200 flex items-center"
          >
            <LogOut className="w-5 h-5 mr-2" />
            Sign Out
          </button>
        </div>

        {!workSession?.start_of_day && (
          <div className="bg-blue-900/50 border border-blue-500 rounded-lg p-6 mb-8">
            <h2 className="text-xl font-bold text-white mb-4">Start Your Day</h2>
            <p className="text-gray-300 mb-4">Click the button below to log your start time</p>
            <button
              onClick={startDay}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition duration-200 flex items-center"
            >
              <Clock className="w-5 h-5 mr-2" />
              Start Day
            </button>
          </div>
        )}

        {workSession?.start_of_day && !workSession?.end_of_day && (
          <div className="bg-gray-800 rounded-lg p-6 mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-white mb-2">Day Started</h3>
                <p className="text-gray-400">
                  {new Date(workSession.start_of_day).toLocaleString()}
                </p>
              </div>
              <button
                onClick={endDay}
                className="bg-orange-600 hover:bg-orange-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-200"
              >
                End Day
              </button>
            </div>
          </div>
        )}

        {workSession?.end_of_day && (
          <div className="bg-green-900/50 border border-green-500 rounded-lg p-6 mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-white mb-2">Day Ended</h3>
                <p className="text-gray-400">
                  Started: {new Date(workSession.start_of_day).toLocaleString()}
                </p>
                <p className="text-gray-400">
                  Ended: {new Date(workSession.end_of_day).toLocaleString()}
                </p>
              </div>
              <button
                onClick={restartDay}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-200 flex items-center"
              >
                <Clock className="w-5 h-5 mr-2" />
                Restart Day
              </button>
            </div>
          </div>
        )}

        {/* Idle Time Warning */}
        {idleMinutes >= 6 && workSession?.start_of_day && !workSession?.end_of_day && (
          <div className={`rounded-lg p-4 mb-6 border-2 ${
            idleMinutes >= 10 
              ? 'bg-red-900/50 border-red-500 animate-pulse' 
              : 'bg-yellow-900/50 border-yellow-500'
          }`}>
            <div className="flex items-center gap-3">
              <AlertCircle className={`w-6 h-6 ${idleMinutes >= 10 ? 'text-red-300' : 'text-yellow-300'}`} />
              <div className="flex-1">
                <h3 className={`font-bold ${idleMinutes >= 10 ? 'text-red-200' : 'text-yellow-200'}`}>
                  {idleMinutes >= 10 ? '⚠️ CRITICAL: No Active Task' : '⚠️ Warning: No Active Task'}
                </h3>
                <p className={`text-sm ${idleMinutes >= 10 ? 'text-red-300' : 'text-yellow-300'}`}>
                  No activity for {idleMinutes} minutes - Please start or resume a task
                </p>
              </div>
              <button
                onClick={() => setShowCreateModal(true)}
                className={`${
                  idleMinutes >= 10 ? 'bg-red-600 hover:bg-red-700' : 'bg-yellow-600 hover:bg-yellow-700'
                } text-white font-semibold py-2 px-4 rounded-lg transition duration-200`}
              >
                Create Task
              </button>
            </div>
          </div>
        )}

        {/* Performance Summary */}
        {completedTasks.length > 0 && (
          <div className="bg-gray-800 rounded-lg p-6 mb-8">
            <h3 className="text-xl font-bold text-white mb-4">Today's Performance</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-green-900/30 border border-green-500 rounded-lg p-4 text-center">
                <div className="flex items-center justify-center mb-2">
                  <Star className="w-5 h-5 text-green-500" />
                </div>
                <p className="text-2xl font-bold text-green-200">{ratingStats.excellent}</p>
                <p className="text-xs text-green-300">Excellent</p>
              </div>
              <div className="bg-blue-900/30 border border-blue-500 rounded-lg p-4 text-center">
                <div className="flex items-center justify-center mb-2">
                  <CheckCircle className="w-5 h-5 text-blue-500" />
                </div>
                <p className="text-2xl font-bold text-blue-200">{ratingStats.acceptable}</p>
                <p className="text-xs text-blue-300">Acceptable</p>
              </div>
              <div className="bg-red-900/30 border border-red-500 rounded-lg p-4 text-center">
                <div className="flex items-center justify-center mb-2">
                  <AlertTriangle className="w-5 h-5 text-red-500" />
                </div>
                <p className="text-2xl font-bold text-red-200">{ratingStats['non-conforming']}</p>
                <p className="text-xs text-red-300">Non-conforming</p>
              </div>
              <div className="bg-gray-700 border border-gray-500 rounded-lg p-4 text-center">
                <div className="flex items-center justify-center mb-2">
                  <Clock className="w-5 h-5 text-gray-400" />
                </div>
                <p className="text-2xl font-bold text-gray-200">{ratingStats.unrated}</p>
                <p className="text-xs text-gray-300">Pending Rating</p>
              </div>
            </div>
          </div>
        )}

        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-white">Tasks</h2>
          <button
            onClick={() => setShowCreateModal(true)}
            disabled={!workSession?.start_of_day || !!workSession?.end_of_day}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-semibold py-2 px-4 rounded-lg transition duration-200 flex items-center"
          >
            <Plus className="w-5 h-5 mr-2" />
            Create Task
          </button>
        </div>

        {activeProductionCount === 4 && (
          <div className="bg-yellow-900/50 border border-yellow-500 rounded-lg p-4 mb-6">
            <p className="text-yellow-200 font-semibold">
              Maximum production tasks reached (4/4)
            </p>
          </div>
        )}

        {activeTasks.length > 0 && (
          <div className="mb-8">
            <h3 className="text-xl font-semibold text-white mb-4">Active Tasks</h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {activeTasks.map(task => (
                <TaskCard
                  key={task.id}
                  task={task}
                  timeEntries={timeEntries.filter(e => e.task_id === task.id)}
                  onPause={pauseTask}
                  onResume={resumeTask}
                  onComplete={completeTask}
                />
              ))}
            </div>
          </div>
        )}

        {pausedTasks.length > 0 && (
          <div>
            <h3 className="text-xl font-semibold text-white mb-4">Paused Tasks</h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {pausedTasks.map(task => (
                <TaskCard
                  key={task.id}
                  task={task}
                  timeEntries={timeEntries.filter(e => e.task_id === task.id)}
                  onPause={pauseTask}
                  onResume={resumeTask}
                  onComplete={completeTask}
                />
              ))}
            </div>
          </div>
        )}

        {tasks.length === 0 && workSession?.start_of_day && !workSession?.end_of_day && (
          <div className="bg-gray-800 rounded-lg p-8 text-center">
            <p className="text-gray-400 text-lg">No active tasks. Create a task to get started.</p>
          </div>
        )}

        {/* Completed Tasks with Ratings */}
        {completedTasks.length > 0 && (
          <div className="mt-8">
            <h3 className="text-xl font-semibold text-white mb-4">Completed Tasks (Today)</h3>
            <div className="space-y-3">
              {completedTasks.map(task => (
                <div key={task.id} className="bg-gray-800 rounded-lg p-4 border border-gray-700">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-gray-400 text-sm">
                          {task.category.toUpperCase()}
                        </span>
                        {getRatingBadge(task.quality_rating)}
                      </div>
                      <p className="text-white font-medium mb-1">{task.description}</p>
                      {task.training_type && (
                        <p className="text-purple-300 text-sm">Training: {task.training_type}</p>
                      )}
                      {task.rating_comment && (
                        <div className="mt-2 bg-gray-700/50 rounded p-2">
                          <p className="text-gray-300 text-sm italic">
                            <span className="font-semibold">Feedback:</span> "{task.rating_comment}"
                          </p>
                        </div>
                      )}
                      {!task.quality_rating && (
                        <p className="text-gray-400 text-sm mt-2">⏳ Awaiting quality rating from supervisor</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {showCreateModal && (
        <CreateTaskModal
          onClose={() => setShowCreateModal(false)}
          onCreate={createTask}
          activeTasksCount={activeTasks.length}
          hasExclusiveTask={hasExclusiveTask}
        />
      )}
    </div>
  )
}
