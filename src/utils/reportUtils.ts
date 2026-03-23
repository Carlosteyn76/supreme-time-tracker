import { supabase } from '../lib/supabase'
import { Task, TimeEntry, WorkSession } from '../types'
import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { formatDuration, formatTime } from './timeUtils'

export interface ReportData {
  employee: {
    id: string
    full_name: string
    username: string
  }
  dateRange: {
    start: string
    end: string
  }
  workSessions: WorkSession[]
  tasks: Task[]
  timeEntries: TimeEntry[]
  summary: {
    totalHours: number
    productionHours: number
    maintenanceHours: number
    breakHours: number
    educationHours: number
    lateStarts: number
    overtimeDays: number
    totalDays: number
    qualityRatings: {
      excellent: number
      acceptable: number
      nonConforming: number
      unrated: number
    }
  }
}

export async function generateReportData(
  employeeId: string,
  startDate: string,
  endDate: string
): Promise<ReportData | null> {
  try {
    // Fetch employee
    const { data: employee, error: empError } = await supabase
      .from('users')
      .select('*')
      .eq('id', employeeId)
      .single()

    if (empError || !employee) throw new Error('Employee not found')

    // Fetch work sessions
    const { data: workSessions, error: sessError } = await supabase
      .from('work_sessions')
      .select('*')
      .eq('user_id', employeeId)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: true })

    if (sessError) throw sessError

    // Fetch tasks
    const { data: tasks, error: tasksError } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', employeeId)
      .gte('created_at', `${startDate}T00:00:00`)
      .lte('created_at', `${endDate}T23:59:59`)
      .order('created_at', { ascending: true })

    if (tasksError) throw tasksError

    // Fetch time entries for these tasks
    let timeEntries: TimeEntry[] = []
    if (tasks && tasks.length > 0) {
      const taskIds = tasks.map(t => t.id)
      const { data: entries, error: entriesError } = await supabase
        .from('time_entries')
        .select('*')
        .in('task_id', taskIds)
        .order('start_time', { ascending: true })

      if (entriesError) throw entriesError
      timeEntries = entries || []
    }

    // Calculate summary
    const summary = calculateSummary(workSessions || [], tasks || [], timeEntries)

    return {
      employee: {
        id: employee.id,
        full_name: employee.full_name,
        username: employee.username,
      },
      dateRange: {
        start: startDate,
        end: endDate,
      },
      workSessions: workSessions || [],
      tasks: tasks || [],
      timeEntries,
      summary,
    }
  } catch (error) {
    console.error('Error generating report data:', error)
    return null
  }
}

function calculateSummary(
  sessions: WorkSession[],
  tasks: Task[],
  entries: TimeEntry[]
) {
  let totalSeconds = 0
  let productionSeconds = 0
  let maintenanceSeconds = 0
  let breakSeconds = 0
  let educationSeconds = 0
  let lateStarts = 0
  let overtimeDays = 0

  // Calculate time by category
  entries.forEach(entry => {
    if (entry.duration_seconds) {
      const task = tasks.find(t => t.id === entry.task_id)
      if (task) {
        totalSeconds += entry.duration_seconds
        switch (task.category) {
          case 'production':
            productionSeconds += entry.duration_seconds
            break
          case 'maintenance':
            maintenanceSeconds += entry.duration_seconds
            break
          case 'break':
            breakSeconds += entry.duration_seconds
            break
          case 'education':
            educationSeconds += entry.duration_seconds
            break
        }
      }
    }
  })

  // Check for late starts and overtime
  sessions.forEach(session => {
    const startTime = new Date(session.start_of_day)
    const startHour = startTime.getHours()
    const startMinute = startTime.getMinutes()

    // Late start: after 08:30
    if (startHour > 8 || (startHour === 8 && startMinute > 30)) {
      lateStarts++
    }

    // Overtime check
    if (session.end_of_day) {
      const endTime = new Date(session.end_of_day)
      const endHour = endTime.getHours()
      const endMinute = endTime.getMinutes()
      const dayOfWeek = session.day_of_week.toLowerCase()

      // Friday: after 15:00, Mon-Thu: after 16:30
      if (dayOfWeek === 'friday') {
        if (endHour > 15 || (endHour === 15 && endMinute > 0)) {
          overtimeDays++
        }
      } else if (['monday', 'tuesday', 'wednesday', 'thursday'].includes(dayOfWeek)) {
        if (endHour > 16 || (endHour === 16 && endMinute > 30)) {
          overtimeDays++
        }
      }
    }
  })

  // Calculate quality ratings
  const qualityRatings = {
    excellent: tasks.filter(t => t.quality_rating === 'excellent').length,
    acceptable: tasks.filter(t => t.quality_rating === 'acceptable').length,
    nonConforming: tasks.filter(t => t.quality_rating === 'non-conforming').length,
    unrated: tasks.filter(t => t.status === 'completed' && !t.quality_rating).length,
  }

  return {
    totalHours: totalSeconds / 3600,
    productionHours: productionSeconds / 3600,
    maintenanceHours: maintenanceSeconds / 3600,
    breakHours: breakSeconds / 3600,
    educationHours: educationSeconds / 3600,
    lateStarts,
    overtimeDays,
    totalDays: sessions.length,
    qualityRatings,
  }
}

export function exportToExcel(reportData: ReportData, reportType: 'daily' | 'monthly') {
  const wb = XLSX.utils.book_new()

  // Summary sheet
  const summaryData = [
    ['Employee Time Tracking Report'],
    [''],
    ['Employee:', reportData.employee.full_name],
    ['Username:', reportData.employee.username],
    ['Period:', `${reportData.dateRange.start} to ${reportData.dateRange.end}`],
    ['Report Type:', reportType === 'daily' ? 'Daily Report' : 'Monthly Report'],
    [''],
    ['Summary'],
    ['Total Hours:', reportData.summary.totalHours.toFixed(2)],
    ['Production Hours:', reportData.summary.productionHours.toFixed(2)],
    ['Maintenance Hours:', reportData.summary.maintenanceHours.toFixed(2)],
    ['Break Hours:', reportData.summary.breakHours.toFixed(2)],
    ['Education Hours:', reportData.summary.educationHours.toFixed(2)],
    [''],
    ['Compliance'],
    ['Total Days Worked:', reportData.summary.totalDays],
    ['Late Starts:', reportData.summary.lateStarts],
    ['Overtime Days:', reportData.summary.overtimeDays],
    [''],
    ['Quality Ratings'],
    ['Excellent:', reportData.summary.qualityRatings.excellent],
    ['Acceptable:', reportData.summary.qualityRatings.acceptable],
    ['Non-conforming:', reportData.summary.qualityRatings.nonConforming],
    ['Unrated:', reportData.summary.qualityRatings.unrated],
  ]
  const summarySheet = XLSX.utils.aoa_to_sheet(summaryData)
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary')

  // Work Sessions sheet
  const sessionsData = [
    ['Date', 'Day of Week', 'Start Time', 'End Time', 'Late Start', 'Overtime'],
    ...reportData.workSessions.map(session => {
      const startTime = new Date(session.start_of_day)
      const endTime = session.end_of_day ? new Date(session.end_of_day) : null
      const startHour = startTime.getHours()
      const startMinute = startTime.getMinutes()
      const lateStart = startHour > 8 || (startHour === 8 && startMinute > 30) ? 'Yes' : 'No'
      
      let overtime = 'No'
      if (endTime) {
        const endHour = endTime.getHours()
        const endMinute = endTime.getMinutes()
        const dayOfWeek = session.day_of_week.toLowerCase()
        if (dayOfWeek === 'friday') {
          overtime = (endHour > 15 || (endHour === 15 && endMinute > 0)) ? 'Yes' : 'No'
        } else if (['monday', 'tuesday', 'wednesday', 'thursday'].includes(dayOfWeek)) {
          overtime = (endHour > 16 || (endHour === 16 && endMinute > 30)) ? 'Yes' : 'No'
        }
      }

      return [
        session.date,
        session.day_of_week,
        formatTime(session.start_of_day),
        session.end_of_day ? formatTime(session.end_of_day) : 'In Progress',
        lateStart,
        overtime,
      ]
    }),
  ]
  const sessionsSheet = XLSX.utils.aoa_to_sheet(sessionsData)
  XLSX.utils.book_append_sheet(wb, sessionsSheet, 'Work Sessions')

  // Task Time Entries sheet
  const timeEntriesData = [
    ['Category', 'Description', 'Training Type', 'Start Time', 'End Time', 'Duration', 'Quality Rating', 'Comment'],
    ...reportData.tasks.flatMap(task => {
      const taskEntries = reportData.timeEntries.filter(e => e.task_id === task.id)
      return taskEntries.map(entry => {
        const startTime = new Date(entry.start_time)
        const endTime = entry.end_time ? new Date(entry.end_time) : null
        const rating = task.quality_rating ? task.quality_rating.charAt(0).toUpperCase() + task.quality_rating.slice(1) : 'Not Rated'
        return [
          task.category,
          task.description,
          task.training_type || '-',
          startTime.toLocaleString(),
          endTime ? endTime.toLocaleString() : 'In Progress',
          formatDuration(entry.duration_seconds || 0),
          rating,
          task.rating_comment || '-',
        ]
      })
    }),
  ]
  const timeEntriesSheet = XLSX.utils.aoa_to_sheet(timeEntriesData)
  XLSX.utils.book_append_sheet(wb, timeEntriesSheet, 'Task Time Entries')

  // Generate filename
  const filename = `TimeReport_${reportData.employee.username}_${reportData.dateRange.start}_${reportData.dateRange.end}.xlsx`
  
  // Download
  XLSX.writeFile(wb, filename)
}

export function exportToPDF(reportData: ReportData, reportType: 'daily' | 'monthly') {
  const doc = new jsPDF()

  // Title
  doc.setFontSize(18)
  doc.text('Employee Time Tracking Report', 14, 20)

  // Employee info
  doc.setFontSize(12)
  doc.text(`Employee: ${reportData.employee.full_name}`, 14, 35)
  doc.text(`Username: ${reportData.employee.username}`, 14, 42)
  doc.text(`Period: ${reportData.dateRange.start} to ${reportData.dateRange.end}`, 14, 49)
  doc.text(`Report Type: ${reportType === 'daily' ? 'Daily Report' : 'Monthly Report'}`, 14, 56)

  // Summary table
  doc.setFontSize(14)
  doc.text('Summary', 14, 70)
  
  autoTable(doc, {
    startY: 75,
    head: [['Metric', 'Value']],
    body: [
      ['Total Hours', reportData.summary.totalHours.toFixed(2)],
      ['Production Hours', reportData.summary.productionHours.toFixed(2)],
      ['Maintenance Hours', reportData.summary.maintenanceHours.toFixed(2)],
      ['Break Hours', reportData.summary.breakHours.toFixed(2)],
      ['Education Hours', reportData.summary.educationHours.toFixed(2)],
      ['Total Days Worked', reportData.summary.totalDays.toString()],
      ['Late Starts', reportData.summary.lateStarts.toString()],
      ['Overtime Days', reportData.summary.overtimeDays.toString()],
      ['', ''],
      ['Quality Ratings', ''],
      ['Excellent', reportData.summary.qualityRatings.excellent.toString()],
      ['Acceptable', reportData.summary.qualityRatings.acceptable.toString()],
      ['Non-conforming', reportData.summary.qualityRatings.nonConforming.toString()],
      ['Unrated', reportData.summary.qualityRatings.unrated.toString()],
    ],
  })

  // Work Sessions table
  doc.addPage()
  doc.setFontSize(14)
  doc.text('Work Sessions', 14, 20)

  autoTable(doc, {
    startY: 25,
    head: [['Date', 'Day', 'Start', 'End', 'Late', 'OT']],
    body: reportData.workSessions.map(session => {
      const startTime = new Date(session.start_of_day)
      const endTime = session.end_of_day ? new Date(session.end_of_day) : null
      const startHour = startTime.getHours()
      const startMinute = startTime.getMinutes()
      const lateStart = startHour > 8 || (startHour === 8 && startMinute > 30) ? 'Yes' : 'No'
      
      let overtime = 'No'
      if (endTime) {
        const endHour = endTime.getHours()
        const endMinute = endTime.getMinutes()
        const dayOfWeek = session.day_of_week.toLowerCase()
        if (dayOfWeek === 'friday') {
          overtime = (endHour > 15 || (endHour === 15 && endMinute > 0)) ? 'Yes' : 'No'
        } else if (['monday', 'tuesday', 'wednesday', 'thursday'].includes(dayOfWeek)) {
          overtime = (endHour > 16 || (endHour === 16 && endMinute > 30)) ? 'Yes' : 'No'
        }
      }

      return [
        session.date,
        session.day_of_week,
        formatTime(session.start_of_day),
        endTime ? formatTime(session.end_of_day!) : 'In Progress',
        lateStart,
        overtime,
      ]
    }),
  })

  // Task Time Entries table
  doc.addPage()
  doc.setFontSize(14)
  doc.text('Task Time Entries', 14, 20)

  autoTable(doc, {
    startY: 25,
    head: [['Category', 'Description', 'Training', 'Start Time', 'End Time', 'Duration', 'Rating']],
    body: reportData.tasks.flatMap(task => {
      const taskEntries = reportData.timeEntries.filter(e => e.task_id === task.id)
      return taskEntries.map(entry => {
        const startTime = new Date(entry.start_time)
        const endTime = entry.end_time ? new Date(entry.end_time) : null
        const rating = task.quality_rating ? task.quality_rating.charAt(0).toUpperCase() + task.quality_rating.slice(1) : 'Not Rated'
        return [
          task.category,
          task.description.substring(0, 20) + (task.description.length > 20 ? '...' : ''),
          task.training_type || '-',
          startTime.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }),
          endTime ? endTime.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) : 'In Progress',
          formatDuration(entry.duration_seconds || 0),
          rating,
        ]
      })
    }),
  })

  // Generate filename
  const filename = `TimeReport_${reportData.employee.username}_${reportData.dateRange.start}_${reportData.dateRange.end}.pdf`
  
  // Download
  doc.save(filename)
}
