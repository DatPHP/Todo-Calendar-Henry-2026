import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { LogOut, Plus, Calendar as CalendarIcon, ListTodo, Loader2, User as UserIcon } from 'lucide-react';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import { useUser, useTodos } from '../lib/api.ts';
import Calendar from '../components/Calendar.tsx';
import TodoItem from '../components/TodoItem.tsx';
import TodoForm from '../components/TodoForm.tsx';
import { toast } from 'react-toastify';

export default function Home() {
  const { user, isLoading: userLoading } = useUser();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const { todos, isLoading: todosLoading, mutate } = useTodos(format(selectedDate, 'yyyy-MM-dd'));
  const [showForm, setShowForm] = useState(false);
  const [editingTodo, setEditingTodo] = useState<any>(null);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    navigate('/login');
    window.location.reload();
  };

  const handleCreateOrUpdate = async (data: any) => {
    const isUpdate = !!data.id;
    const url = isUpdate ? `/api/todos/${data.id}` : '/api/todos';
    const method = isUpdate ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (res.ok) {
        mutate();
        setShowForm(false);
        setEditingTodo(null);
        toast.success(isUpdate ? 'Task updated!' : 'Task created!');
      } else {
        toast.error('Failed to save task');
      }
    } catch (err) {
      console.error('Failed to save todo:', err);
      toast.error('Failed to save task');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this todo?')) return;
    try {
      const res = await fetch(`/api/todos/${id}`, { method: 'DELETE' });
      if (res.ok) {
        mutate();
        toast.success('Task deleted!');
      } else {
        toast.error('Failed to delete task');
      }
    } catch (err) {
      console.error('Failed to delete todo:', err);
      toast.error('Failed to delete task');
    }
  };

  const handleToggle = async (id: string, status: string) => {
    try {
      const res = await fetch(`/api/todos/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        mutate();
      } else {
        toast.error('Failed to update status');
      }
    } catch (err) {
      console.error('Failed to toggle todo:', err);
      toast.error('Failed to update status');
    }
  };

  if (userLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-950">
        <Loader2 className="animate-spin text-emerald-500" size={40} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 pb-20">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-zinc-950/80 backdrop-blur-md border-b border-zinc-800">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center text-emerald-950">
              <ListTodo size={20} />
            </div>
            <span className="font-bold text-xl tracking-tight">FocusFlow</span>
          </div>

          <div className="flex items-center space-x-4">
            <div className="hidden sm:block text-right">
              <p className="text-sm font-medium text-zinc-100">Hi, {user?.name}!</p>
              <p className="text-xs text-zinc-500">{user?.email}</p>
            </div>
            <Link
              to="/profile"
              className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-all"
              title="Profile"
            >
              <UserIcon size={20} />
            </Link>
            <button
              onClick={handleLogout}
              className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-all"
              title="Logout"
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Calendar */}
        <div className="lg:col-span-5 space-y-6">
          <div className="flex items-center space-x-2 text-zinc-400 mb-2">
            <CalendarIcon size={18} />
            <span className="text-sm font-medium uppercase tracking-wider">Calendar</span>
          </div>
          <Calendar selectedDate={selectedDate} onDateSelect={setSelectedDate} birthday={user?.birthday} />
          
          <div className="p-6 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl">
            <h4 className="text-emerald-500 font-semibold mb-1">Productivity Tip</h4>
            <p className="text-sm text-zinc-400">Focus on your most important task first thing in the morning for maximum efficiency.</p>
          </div>
        </div>

        {/* Right Column: Todo List */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h2 className="text-2xl font-bold text-zinc-100">
                {format(selectedDate, 'EEEE, MMM do')}
              </h2>
              <p className="text-zinc-500 text-sm">
                {todos?.length || 0} tasks scheduled for today
              </p>
            </div>
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-emerald-500 text-emerald-950 rounded-xl font-bold hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/20"
            >
              <Plus size={20} />
              <span>Add Task</span>
            </button>
          </div>

          <div className="space-y-3">
            {todosLoading ? (
              <div className="flex flex-col items-center justify-center py-20 space-y-4">
                <Loader2 className="animate-spin text-zinc-700" size={32} />
                <p className="text-zinc-500 text-sm">Loading your tasks...</p>
              </div>
            ) : todos && todos.length > 0 ? (
              <AnimatePresence mode="popLayout">
                {todos.map((todo: any) => (
                  <TodoItem
                    key={todo.id}
                    todo={todo}
                    onToggle={handleToggle}
                    onDelete={handleDelete}
                    onEdit={(t) => {
                      const [year, month, day] = t.date.split('T')[0].split('-').map(Number);
                      setEditingTodo({ ...t, date: new Date(year, month - 1, day) });
                      setShowForm(true);
                    }}
                  />
                ))}
              </AnimatePresence>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center py-20 border-2 border-dashed border-zinc-800 rounded-2xl"
              >
                <div className="w-16 h-16 bg-zinc-900 rounded-full flex items-center justify-center text-zinc-700 mb-4">
                  <ListTodo size={32} />
                </div>
                <h3 className="text-zinc-300 font-medium">Todo is empty</h3>
                <p className="text-zinc-500 text-sm mt-1">No tasks scheduled for this day</p>
                <button
                  onClick={() => setShowForm(true)}
                  className="mt-6 text-emerald-500 hover:text-emerald-400 text-sm font-medium transition-colors"
                >
                  Create your first task
                </button>
              </motion.div>
            )}
          </div>
        </div>
      </main>

      {/* Modals */}
      <AnimatePresence>
        {showForm && (
          <TodoForm
            initialData={editingTodo ? editingTodo : { content: '', date: selectedDate, status: 'not_completed' }}
            onSubmit={handleCreateOrUpdate}
            onCancel={() => {
              setShowForm(false);
              setEditingTodo(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
