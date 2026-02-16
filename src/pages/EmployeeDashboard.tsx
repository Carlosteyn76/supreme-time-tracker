import { useState, useEffect } from 'react'
import { useAuthStore } from '../store/authStore'
import { supabase } from '../lib/supabase'
import { Task, TimeEntry, WorkSession, TaskCategory } from '../types'
import TaskCard from '../components/TaskCard'
import CreateTaskModal from '../components/CreateTaskModal'
import { LogOut, Plus, Clock } from 'lucide-react'
import { getDayOfWeek } from '../utils/timeUtils'

export default function EmployeeDashboard() {
  const { user, signOut } = useAuthStore()
  const [tasks, setTasks] = useState<Task[]>([])
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([])
  const [workSession, setWorkSession] = useState<WorkSession | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [loading, setLoading] = useState(true)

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

      if (tasksData && tasksData.length > 0) {
        const taskIds = tasksData.map(t => t.id)
        const { data: entriesData } = await supabase
          .from('time_entries')
          .select('*')
          .in('task_id', taskIds)
          .order('start_time', { ascending: true })

        setTimeEntries(entriesData || [])
      }
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }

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
      const { data: entryData, error: entryError } = await supabase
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

  const activeTasks = tasks.filter(t => t.status === 'active')
  const pausedTasks = tasks.filter(t => t.status === 'paused')
  const activeProductionCount = activeTasks.filter(t => t.category === 'production').length
  const hasExclusiveTask = activeTasks.some(t => ['maintenance', 'break', 'education'].includes(t.category))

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
