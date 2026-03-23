export type UserRole = 'employee' | 'admin'

export type TaskCategory = 'production' | 'maintenance' | 'break' | 'education'

export type TaskStatus = 'active' | 'paused' | 'completed'

export type QualityRating = 'excellent' | 'acceptable' | 'non-conforming'

export type EntryType = 'active' | 'paused'

export interface User {
  id: string
  username: string
  full_name: string
  role: UserRole
  created_at: string
}

export interface Task {
  id: string
  user_id: string
  category: TaskCategory
  description: string
  training_type?: string
  status: TaskStatus
  quality_rating?: QualityRating
  rating_comment?: string
  rated_by?: string
  rated_at?: string
  created_at: string
  updated_at: string
}

export interface TimeEntry {
  id: string
  task_id: string
  start_time: string
  end_time?: string
  duration_seconds?: number
  entry_type: EntryType
}

export interface WorkSession {
  id: string
  user_id: string
  start_of_day: string
  end_of_day?: string
  date: string
  day_of_week: string
}

export interface TaskWithEntries extends Task {
  time_entries: TimeEntry[]
}

export interface DailyReportData {
  employee: User
  date: string
  workSession?: WorkSession
  tasks: TaskWithEntries[]
  totalHours: number
  categoryTotals: {
    production: number
    maintenance: number
    break: number
    education: number
  }
  idleTime: number
  lateStart: boolean
  overtime: boolean
}

export interface MonthlyReportData {
  employee: User
  startDate: string
  endDate: string
  totalHours: number
  categoryTotals: {
    production: number
    maintenance: number
    break: number
    education: number
  }
  educationByType: Record<string, number>
  taskCounts: {
    production: number
    maintenance: number
    break: number
    education: number
  }
  averageDailyHours: number
  lateStartCount: number
  overtimeCount: number
  averageStartTime: string
  averageEndTime: string
}
