import React, { useState } from 'react';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  isSameMonth, 
  isSameDay, 
  addDays, 
  eachDayOfInterval 
} from 'date-fns';
import { ChevronLeft, ChevronRight, Cake } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface CalendarProps {
  selectedDate: Date;
  onDateSelect: (date: Date) => void;
  birthday?: string | null;
}

export default function Calendar({ selectedDate, onDateSelect, birthday }: CalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const isBirthday = (day: Date) => {
    if (!birthday) return false;
    const bDay = new Date(birthday);
    return day.getMonth() === bDay.getMonth() && day.getDate() === bDay.getDate();
  };

  const renderHeader = () => {
    return (
      <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-800">
        <h2 className="text-lg font-semibold text-zinc-100">
          {format(currentMonth, 'MMMM yyyy')}
        </h2>
        <div className="flex space-x-2">
          <button
            onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
            className="p-1 rounded-full hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
            className="p-1 rounded-full hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    );
  };

  const renderDays = () => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return (
      <div className="grid grid-cols-7 mb-2 border-b border-zinc-800">
        {days.map((day) => (
          <div key={day} className="text-center py-2 text-xs font-medium text-zinc-500 uppercase tracking-wider">
            {day}
          </div>
        ))}
      </div>
    );
  };

  const renderCells = () => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);

    const calendarDays = eachDayOfInterval({
      start: startDate,
      end: endDate,
    });

    return (
      <div className="grid grid-cols-7 gap-px bg-zinc-800">
        {calendarDays.map((day) => {
          const isSelected = isSameDay(day, selectedDate);
          const isCurrentMonth = isSameMonth(day, monthStart);
          const isToday = isSameDay(day, new Date());
          const isBDay = isBirthday(day);

          return (
            <div
              key={day.toString()}
              onClick={() => onDateSelect(day)}
              className={cn(
                "relative h-14 bg-zinc-950 cursor-pointer transition-colors hover:bg-zinc-900 group",
                !isCurrentMonth && "text-zinc-700",
                isSelected && "bg-zinc-900"
              )}
            >
              <div className="absolute top-2 left-1/2 -translate-x-1/2 flex flex-col items-center">
                <span className={cn(
                  "text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full transition-all",
                  isSelected ? "bg-emerald-500 text-emerald-950" : "text-zinc-400 group-hover:text-zinc-100",
                  isToday && !isSelected && "text-emerald-500 font-bold border border-emerald-500/30",
                  isBDay && !isSelected && "text-pink-500 font-bold"
                )}>
                  {format(day, 'd')}
                </span>
                {isBDay && (
                  <div className="mt-0.5 text-pink-500">
                    <Cake size={10} />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
      {renderHeader()}
      <div className="p-2">
        {renderDays()}
        {renderCells()}
      </div>
    </div>
  );
}
