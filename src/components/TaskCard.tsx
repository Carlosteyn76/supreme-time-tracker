import { useState, useEffect } from 'react'
import { Play, Pause, Square } from 'lucide-react'
import { Task, TimeEntry } from '../types'
import { formatTime, getCategoryColor, getCategoryBorderColor, calculateDuration } from '../utils/timeUtils'

interface TaskCardProps {
  task: Task
  timeEntries: TimeEntry[]
  onPause: (taskId: string) => void
  onResume: (taskId: string) => void
  onComplete: (taskId: string) => void
}

export default function TaskCard({ task, timeEntries, onPause, onResume, onComplete }: TaskCardProps) {
  const [currentTime, setCurrentTime] = useState(0)

  useEffect(() => {
    const calculateTotalTime = () => {
      let total = 0
      
      for (const entry of timeEntries) {
        if (entry.end_time) {
          total += entry.duration_seconds || 0
        } else {
          total += calculateDuration(entry.start_time)
        }
      }
      
      return total
    }

    if (task.status === 'active') {
      const interval = setInterval(() => {
        setCurrentTime(calculateTotalTime())
      }, 1000)
      return () => clearInterval(interval)
    } else {
      setCurrentTime(calculateTotalTime())
    }
  }, [task.status, timeEntries])

  const activeEntry = timeEntries.find(e => !e.end_time)

  return (
    <div className={`bg-gray-800 rounded-lg p-4 border-l-4 ${getCategoryBorderColor(task.category)}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className={`${getCategoryColor(task.category)} text-white text-xs font-semibold px-2 py-1 rounded`}>
              {task.category.toUpperCase()}
            </span>
            <span className={`text-xs px-2 py-1 rounded ${
              task.status === 'active' ? 'bg-green-900 text-green-200' : 
              task.status === 'paused' ? 'bg-yellow-900 text-yellow-200' : 
              'bg-gray-700 text-gray-300'
            }`}>
              {task.status.toUpperCase()}
            </span>
          </div>
          <p className="text-white font-medium">{task.description}</p>
          {task.training_type && (
            <p className="text-purple-300 text-sm mt-1">Training: {task.training_type}</p>
          )}
        </div>
      </div>

      <div className="mb-4">
        <div className="text-3xl font-bold text-white timer-display mb-1">
          {formatTime(currentTime)}
        </div>
        {activeEntry && (
          <div className="text-xs text-gray-400">
            Started: {new Date(activeEntry.start_time).toLocaleTimeString()}
          </div>
        )}
      </div>

      <div className="flex gap-2">
        {task.status === 'active' && (
          <>
            <button
              onClick={() => onPause(task.id)}
              className="flex-1 bg-yellow-600 hover:bg-yellow-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-200 flex items-center justify-center"
            >
              <Pause className="w-4 h-4 mr-2" />
              Pause
            </button>
            <button
              onClick={() => onComplete(task.id)}
              className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-200 flex items-center justify-center"
            >
              <Square className="w-4 h-4 mr-2" />
              Complete
            </button>
          </>
        )}
        {task.status === 'paused' && (
          <>
            <button
              onClick={() => onResume(task.id)}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-200 flex items-center justify-center"
            >
              <Play className="w-4 h-4 mr-2" />
              Resume
            </button>
            <button
              onClick={() => onComplete(task.id)}
              className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-200 flex items-center justify-center"
            >
              <Square className="w-4 h-4 mr-2" />
              Complete
            </button>
          </>
        )}
      </div>
    </div>
  )
}
