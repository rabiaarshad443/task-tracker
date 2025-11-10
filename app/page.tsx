'use client'

import { useState, useEffect } from 'react'
import { supabase, Project, Task } from '@/lib/supabase'

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([])
  const [tasks, setTasks] = useState<{ [key: string]: Task[] }>({})
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set())

  const [newProject, setNewProject] = useState({
    title: '',
    client_name: '',
    deadline: ''
  })
  const [selectedProject, setSelectedProject] = useState('')
  const [newTaskName, setNewTaskName] = useState('')

  const fetchProjects = async () => {
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .order('deadline', { ascending: true })

      if (error) throw error

      const filtered = data?.filter((p: Project) => p.title?.trim() !== '') || []
      setProjects(filtered)
    } catch (err) {
      console.error('Error fetching projects:', err)
    }
  }

  const fetchTasks = async (projectId: string) => {
    try {
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: true })

      if (error) throw error

      setTasks(prev => ({ ...prev, [projectId]: (data as Task[]) || [] }))
    } catch (err) {
      console.error('Error fetching tasks:', err)
    }
  }

  useEffect(() => {
    fetchProjects()
  }, [])

  const createProject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newProject.title.trim()) return

    try {
      const { data, error } = await supabase
        .from('projects')
        .insert([newProject])
        .select()

      if (error) throw error

      if (data) {
        setProjects(prev => [...prev, data[0] as Project])
        setNewProject({ title: '', client_name: '', deadline: '' })
      }
    } catch (err) {
      console.error('Error creating project:', err)
    }
  }

  const deleteProject = async (projectId: string) => {
    if (!window.confirm('Are you sure you want to delete this project? This will delete all associated tasks too.')) return

    try {
      
      const { error } = await supabase
        .from('projects')
        .delete()
        .eq('id', projectId)

      if (error) throw error

      setProjects(prev => prev.filter(p => p.id !== projectId))
      setTasks(prev => {
        const newTasks = { ...prev }
        delete newTasks[projectId]
        return newTasks
      })
      setExpandedProjects(prev => {
        const newSet = new Set(prev)
        newSet.delete(projectId)
        return newSet
      })

    } catch (err) {
      console.error('Error deleting project:', err)
    }
  }


  const createTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedProject || !newTaskName.trim()) return

    try {
      const { data, error } = await supabase
        .from('tasks')
        .insert([{ project_id: selectedProject, task_name: newTaskName, status: 'todo' }])
        .select()

      if (error) throw error

      if (data) {
        setTasks(prev => ({
          ...prev,
          [selectedProject]: [...(prev[selectedProject] || []), data[0] as Task]
        }))
        setNewTaskName('')
      }
    } catch (err) {
      console.error('Error creating task:', err)
    }
  }

  const updateTaskStatus = async (taskId: string, projectId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .update({ status: newStatus })
        .eq('id', taskId)

      if (error) throw error

      setTasks(prev => ({
        ...prev,
        [projectId]: prev[projectId].map(task =>
          task.id === taskId ? { ...task, status: newStatus as Task['status'] } : task
        )
      }))
    } catch (err) {
      console.error('Error updating task status:', err)
    }
  }

  const toggleProject = (projectId: string) => {
    setExpandedProjects(prev => {
      const newSet = new Set(prev)
      if (newSet.has(projectId)) {
        newSet.delete(projectId)
      } else {
        newSet.add(projectId)
        if (!tasks[projectId]) fetchTasks(projectId)
      }
      return newSet
    })
  }

  const notifyDeadline = (project: Project) => {
    console.log(`Mock: Email reminder set for "${project.title}" (3 days before ${project.deadline})`)
    alert(`Reminder set for "${project.title}" — 3 days before ${project.deadline}`)
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8 text-gray-800">Task Tracker for Accountants</h1>

        <div className="bg-white p-6 rounded-lg shadow mb-8">
          <h2 className="text-xl font-semibold mb-4">Create New Project</h2>
          <form onSubmit={createProject} className="space-y-4">
            <input
              type="text"
              placeholder="Project Title"
              value={newProject.title}
              onChange={(e) => setNewProject({ ...newProject, title: e.target.value })}
              className="w-full p-2 border rounded"
              required
            />
            <input
              type="text"
              placeholder="Client Name"
              value={newProject.client_name}
              onChange={(e) => setNewProject({ ...newProject, client_name: e.target.value })}
              className="w-full p-2 border rounded"
              required
            />
            <input
              type="date"
              value={newProject.deadline}
              onChange={(e) => setNewProject({ ...newProject, deadline: e.target.value })}
              className="w-full p-2 border rounded"
              required
            />
            <button
              type="submit"
              className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700"
            >
              Create Project
            </button>
          </form>
        </div>

        <div className="bg-white p-6 rounded-lg shadow mb-8">
          <h2 className="text-xl font-semibold mb-4">Add Task to Project</h2>
          <form onSubmit={createTask} className="space-y-4">
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="w-full p-2 border rounded"
              required
            >
              <option value="">Select Project</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>
                  {p.title} - {p.client_name}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Task Name"
              value={newTaskName}
              onChange={(e) => setNewTaskName(e.target.value)}
              className="w-full p-2 border rounded"
              required
            />
            <button
              type="submit"
              className="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700"
            >
              Add Task
            </button>
          </form>
        </div>

        <div className="space-y-4">
          <h2 className="text-2xl font-semibold">Projects</h2>
          {projects.length === 0 && (
            <p className="text-gray-500">No projects found. Create one above!</p>
          )}

          {projects.map(project => (
            <div key={project.id} className="bg-white rounded-lg shadow">
              <div
                onClick={() => toggleProject(project.id)}
                className="p-4 cursor-pointer hover:bg-gray-50 flex justify-between items-start"
              >
                <div>
                  <h3 className="text-lg font-semibold">{project.title}</h3>
                  <p className="text-gray-600">Client: {project.client_name}</p>
                  <p className="text-sm text-gray-500">
                    Deadline: {new Date(project.deadline).toLocaleDateString()}
                  </p>
                  <div className="mt-2 flex space-x-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        notifyDeadline(project)
                      }}
                      className="bg-orange-400 text-white px-3 py-1 rounded hover:bg-orange-500 text-sm"
                    >
                      Notify Deadline
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation() 
                        deleteProject(project.id)
                      }}
                      className="bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700 text-sm"
                    >
                      Delete Project
                    </button>
                  </div>
                </div>
                <span className="text-2xl">
                  {expandedProjects.has(project.id) ? '▼' : '▶'}
                </span>
              </div>

              {expandedProjects.has(project.id) && (
                <div className="border-t p-4 bg-gray-50">
                  <h4 className="font-semibold mb-2">Tasks:</h4>
                  {tasks[project.id]?.length > 0 ? (
                    <div className="space-y-2">
                      {tasks[project.id].map(task => (
                        <div
                          key={task.id}
                          className="flex items-center justify-between bg-white p-3 rounded"
                        >
                          <span>{task.task_name}</span>
                          <select
                            value={task.status}
                            onChange={(e) =>
                              updateTaskStatus(task.id, project.id, e.target.value)
                            }
                            className="p-1 border rounded"
                          >
                            <option value="todo">To Do</option>
                            <option value="in-progress">In Progress</option>
                            <option value="done">Done</option>
                          </select>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500">No tasks yet.</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}