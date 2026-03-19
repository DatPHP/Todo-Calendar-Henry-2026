import React, { useState } from 'react';
import { MoreVertical, CheckCircle2, Circle, Trash2, Edit2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface TodoItemProps {
  key?: any;
  todo: {
    id: string;
    content: string;
    status: string;
  };
  onToggle: (id: string, status: string) => void | Promise<void>;
  onDelete: (id: string) => void | Promise<void>;
  onEdit: (todo: any) => void;
}

export default function TodoItem({ todo, onToggle, onDelete, onEdit }: TodoItemProps) {
  const [showMenu, setShowMenu] = useState(false);
  const isCompleted = todo.status === 'completed';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="group relative flex items-center justify-between p-4 bg-zinc-900/50 border border-zinc-800/50 rounded-xl hover:border-zinc-700 transition-all"
    >
      <div className="flex items-center space-x-3 flex-1">
        <button
          onClick={() => onToggle(todo.id, isCompleted ? 'not_completed' : 'completed')}
          className={cn(
            "transition-colors",
            isCompleted ? "text-emerald-500" : "text-zinc-600 hover:text-zinc-400"
          )}
        >
          {isCompleted ? <CheckCircle2 size={24} /> : <Circle size={24} />}
        </button>
        <span 
          onClick={() => onToggle(todo.id, isCompleted ? 'not_completed' : 'completed')}
          className={cn(
          "text-zinc-100 transition-all cursor-pointer hover:text-emerald-400",
          isCompleted && "text-zinc-500 line-through hover:text-zinc-400"
        )}>
          {todo.content}
        </span>
      </div>

      <div className="relative">
        <button
          onClick={() => setShowMenu(!showMenu)}
          className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-500 hover:text-zinc-200 transition-colors"
        >
          <MoreVertical size={20} />
        </button>

        <AnimatePresence>
          {showMenu && (
            <>
              <div 
                className="fixed inset-0 z-10" 
                onClick={() => setShowMenu(false)} 
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: -10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -10 }}
                className="absolute right-0 mt-2 w-32 bg-zinc-900 border border-zinc-800 rounded-lg shadow-xl z-20 overflow-hidden"
              >
                <button
                  onClick={() => {
                    onEdit(todo);
                    setShowMenu(false);
                  }}
                  className="w-full flex items-center space-x-2 px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-800 transition-colors"
                >
                  <Edit2 size={14} />
                  <span>Edit</span>
                </button>
                <button
                  onClick={() => {
                    onDelete(todo.id);
                    setShowMenu(false);
                  }}
                  className="w-full flex items-center space-x-2 px-3 py-2 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
                >
                  <Trash2 size={14} />
                  <span>Delete</span>
                </button>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
