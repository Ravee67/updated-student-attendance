import React, { useState, useEffect } from 'react';
import { useAttendance } from '../../context/AttendanceContext';
import { useAuth } from '../../context/AuthContext';
import { Clock, Calendar, Settings, CheckCircle } from 'lucide-react';

export default function SessionControl() {
  const { user } = useAuth();
  const { currentSession } = useAttendance();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [sessionStatus, setSessionStatus] = useState<'before' | 'active' | 'after'>('before');

  // Session hours: 9:00 AM to 4:00 PM
  const SESSION_START_HOUR = 9;
  const SESSION_START_MINUTE = 0;
  const SESSION_END_HOUR = 16;
  const SESSION_END_MINUTE = 0;
  const LATE_CUTOFF_MINUTE = 15; // 9:15 AM

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now);

      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();

      if (currentHour < SESSION_START_HOUR || 
          (currentHour === SESSION_START_HOUR && currentMinute < SESSION_START_MINUTE)) {
        setSessionStatus('before');
      } else if (currentHour > SESSION_END_HOUR || 
                 (currentHour === SESSION_END_HOUR && currentMinute >= SESSION_END_MINUTE)) {
        setSessionStatus('after');
      } else {
        setSessionStatus('active');
      }
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const getTimeUntilSession = () => {
    const now = new Date();
    const sessionStart = new Date();
    sessionStart.setHours(SESSION_START_HOUR, SESSION_START_MINUTE, 0, 0);
    
    if (now > sessionStart) {
      sessionStart.setDate(sessionStart.getDate() + 1);
    }

    const diff = sessionStart.getTime() - now.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    return { hours, minutes };
  };

  const getTimeRemaining = () => {
    const now = new Date();
    const sessionEnd = new Date();
    sessionEnd.setHours(SESSION_END_HOUR, SESSION_END_MINUTE, 0, 0);
    
    const diff = sessionEnd.getTime() - now.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    return { hours, minutes };
  };

  const isLateTime = () => {
    const now = new Date();
    const lateTime = new Date();
    lateTime.setHours(SESSION_START_HOUR, LATE_CUTOFF_MINUTE, 0, 0);
    return now > lateTime && sessionStatus === 'active';
  };

  if (sessionStatus === 'before') {
    const timeUntil = getTimeUntilSession();
    return (
      <div className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-semibold mb-2">Session Scheduled</h3>
            <p className="text-blue-100 mb-1">Next session: 9:00 AM - 4:00 PM</p>
            <p className="text-blue-100 mb-4">
              Current time: {currentTime.toLocaleTimeString()}
            </p>
            <div className="flex items-center space-x-2 text-blue-100">
              <Clock className="w-4 h-4" />
              <span>
                Starts in: {timeUntil.hours}h {timeUntil.minutes}m
              </span>
            </div>
          </div>
          <div className="text-center">
            <Calendar className="w-12 h-12 text-blue-200 mx-auto mb-2" />
            <p className="text-sm text-blue-200">Waiting</p>
          </div>
        </div>
      </div>
    );
  }

  if (sessionStatus === 'after') {
    return (
      <div className="bg-gradient-to-r from-gray-500 to-slate-600 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-semibold mb-2">Session Completed</h3>
            <p className="text-gray-100 mb-1">Today's session: 9:00 AM - 4:00 PM</p>
            <p className="text-gray-100 mb-4">
              Current time: {currentTime.toLocaleTimeString()}
            </p>
            <div className="flex items-center space-x-2 text-gray-100">
              <CheckCircle className="w-4 h-4" />
              <span>Session ended at 4:00 PM</span>
            </div>
          </div>
          <div className="text-center">
            <CheckCircle className="w-12 h-12 text-gray-200 mx-auto mb-2" />
            <p className="text-sm text-gray-200">Completed</p>
          </div>
        </div>
      </div>
    );
  }

  // Active session
  const timeRemaining = getTimeRemaining();
  return (
    <div className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-xl p-6 text-white">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-semibold mb-2">Session Active</h3>
          <p className="text-emerald-100 mb-1">Daily Session: 9:00 AM - 4:00 PM</p>
          <p className="text-emerald-100 mb-4">
            Current time: {currentTime.toLocaleTimeString()}
          </p>
          <div className="space-y-1">
            <div className="flex items-center space-x-2 text-emerald-100">
              <Clock className="w-4 h-4" />
              <span>
                Time remaining: {timeRemaining.hours}h {timeRemaining.minutes}m
              </span>
            </div>
            <div className="flex items-center space-x-2 text-emerald-100">
              <Settings className="w-4 h-4" />
              <span>
                Late cutoff: {SESSION_START_HOUR}:{LATE_CUTOFF_MINUTE.toString().padStart(2, '0')} AM
                {isLateTime() ? ' (Now marking late arrivals)' : ''}
              </span>
            </div>
          </div>
        </div>
        <div className="text-center">
          <div className="w-12 h-12 bg-emerald-400 rounded-full flex items-center justify-center mx-auto mb-2">
            <Clock className="w-6 h-6 text-white" />
          </div>
          <p className="text-sm text-emerald-200">Live</p>
        </div>
      </div>
    </div>
  );
}