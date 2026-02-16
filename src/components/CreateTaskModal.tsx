import { useState } from 'react'
import { X } from 'lucide-react'
import { TaskCategory } from '../types'

interface CreateTaskModalProps {
  onClose: () => void
  onCreate: (category: TaskCategory, description: string, trainingType?: string) => Promise<void>
  activeTasksCount: number
  hasExclusiveTask: boolean
}

export default function CreateTaskModal({ onClose, onCreate, activeTasksCount, hasExclusiveTask }: CreateTaskModalProps) {
  const [category, setCategory] = useState<TaskCategory>('production')
  const [description, setDescription] = useState('')
  const [trainingType, setTrainingType] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const canCreateProduction = activeTasksCount < 4 && !hasExclusiveTask
  const canCreateExclusive = activeTasksCount === 0

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (description.trim().length < 3) {
      setError('Description must be at least 3 characters')
      return
    }

    if (category === 'education' && trainingType.trim().length < 3) {
      setError('Training type is required for education tasks')
      return
    }

    if (category === 'production' && !canCreateProduction) {
      setError('Cannot create production task: maximum 4 concurrent tasks or exclusive task is active')
      return
    }

    if (category !== 'production' && !canCreateExclusive) {
      setError('Cannot create exclusive task: other tasks are currently active')
      return
    }

    setLoading(true)
    try {
      await onCreate(category, description, category === 'education' ? trainingType : undefined)
      onClose()
    } catch (err) {
      setError('Failed to create task')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-lg shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <h2 className="text-xl font-bold text-white">Create New Task</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as TaskCategory)}
              className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="production">Production</option>
              <option value="maintenance">Maintenance</option>
              <option value="break">Break</option>
              <option value="education">Education</option>
            </select>
            {category === 'production' && !canCreateProduction && (
              <p className="text-yellow-400 text-xs mt-1">
                {hasExclusiveTask ? 'Exclusive task is active' : 'Maximum 4 production tasks allowed'}
              </p>
            )}
            {category !== 'production' && !canCreateExclusive && (
              <p className="text-yellow-400 text-xs mt-1">
                Other tasks must be completed before starting exclusive task
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              rows={3}
              placeholder="Enter task description (min 3 characters)"
              required
            />
          </div>

          {category === 'education' && (
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Training Type</label>
              <input
                type="text"
                value={trainingType}
                onChange={(e) => setTrainingType(e.target.value)}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., Machine Safety, New Software, ISO Training"
                required
              />
            </div>
          )}

          {error && (
            <div className="bg-red-900/50 border border-red-500 text-red-200 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-4 rounded-lg transition duration-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white font-semibold py-2 px-4 rounded-lg transition duration-200"
            >
              {loading ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
