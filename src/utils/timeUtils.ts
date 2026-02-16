import { differenceInSeconds } from 'date-fns'

export const formatTime = (isoString: string | number): string => {
  if (typeof isoString === 'number') {
    const hours = Math.floor(isoString / 3600)
    const minutes = Math.floor((isoString % 3600) / 60)
    const secs = isoString % 60
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }
  const date = new Date(isoString)
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })
}

export const formatDuration = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

export const formatHours = (seconds: number): string => {
  const hours = (seconds / 3600).toFixed(2)
  return `${hours}h`
}

export const getStandardEndTime = (dayOfWeek: string): string => {
  if (dayOfWeek === 'Friday') {
    return '15:00'
  }
  return '16:30'
}

export const isLateStart = (startTime: string): boolean => {
  const start = new Date(startTime)
  const standardStart = new Date(start)
  standardStart.setHours(8, 30, 0, 0)
  return start > standardStart
}

export const isOvertime = (endTime: string, dayOfWeek: string): boolean => {
  const end = new Date(endTime)
  const standardEnd = new Date(end)
  const [hours, minutes] = getStandardEndTime(dayOfWeek).split(':')
  standardEnd.setHours(parseInt(hours), parseInt(minutes), 0, 0)
  return end > standardEnd
}

export const calculateDuration = (startTime: string, endTime?: string): number => {
  const start = new Date(startTime)
  const end = endTime ? new Date(endTime) : new Date()
  return differenceInSeconds(end, start)
}

export const getDayOfWeek = (date: Date): string => {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  return days[date.getDay()]
}

export const getCategoryColor = (category: string): string => {
  const colors: Record<string, string> = {
    production: 'bg-blue-500',
    maintenance: 'bg-orange-500',
    break: 'bg-green-500',
    education: 'bg-purple-500',
  }
  return colors[category] || 'bg-gray-500'
}

export const getCategoryTextColor = (category: string): string => {
  const colors: Record<string, string> = {
    production: 'text-blue-600',
    maintenance: 'text-orange-600',
    break: 'text-green-600',
    education: 'text-purple-600',
  }
  return colors[category] || 'text-gray-600'
}

export const getCategoryBorderColor = (category: string): string => {
  const colors: Record<string, string> = {
    production: 'border-blue-500',
    maintenance: 'border-orange-500',
    break: 'border-green-500',
    education: 'border-purple-500',
  }
  return colors[category] || 'border-gray-500'
}
