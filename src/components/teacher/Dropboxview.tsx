import React, { useState, useEffect } from 'react';
import { useAttendance } from '../../context/AttendanceContext';
import { mockDatabase } from '../../data/mockDatabase';
import { MapPin, Clock, CheckCircle, ArrowRight, Timer } from 'lucide-react';

export default function DropBoxView() {
  const { studentLocations, manualOverride, updateStudentLocation } = useAttendance();
  const [currentTime, setCurrentTime] = useState(new Date());

  // Session configuration
  const SESSION_START_HOUR = 9;
  const SESSION_END_HOUR = 16;
  const LATE_CUTOFF_MINUTE = 15; // 9:15 AM

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
      // Automatically update student statuses based on time and geofence
      updateStudentStatuses();
    }, 1000);

    return () => clearInterval(timer);
  }, [studentLocations]);

  const isSessionActive = () => {
    const now = new Date();
    const currentHour = now.getHours();
    return currentHour >= SESSION_START_HOUR && currentHour < SESSION_END_HOUR;
  };

  const isLateTime = () => {
    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    return currentHour === SESSION_START_HOUR && currentMinute >= LATE_CUTOFF_MINUTE;
  };

  const getAttendedHours = (studentId: string) => {
    // Calculate hours attended based on session time
    const now = new Date();
    const sessionStart = new Date();
    sessionStart.setHours(SESSION_START_HOUR, 0, 0, 0);
    
    if (now < sessionStart) return 0;
    
    const sessionEnd = new Date();
    sessionEnd.setHours(SESSION_END_HOUR, 0, 0, 0);
    
    const endTime = now > sessionEnd ? sessionEnd : now;
    const attendedMs = endTime.getTime() - sessionStart.getTime();
    const attendedHours = Math.max(0, attendedMs / (1000 * 60 * 60));
    
    return Math.round(attendedHours * 10) / 10; // Round to 1 decimal place
  };

  const updateStudentStatuses = () => {
    if (!isSessionActive()) return;

    studentLocations.forEach(location => {
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();

      if (location.isInGeofence) {
        // Student is inside geofence
        if (currentHour === SESSION_START_HOUR && currentMinute >= LATE_CUTOFF_MINUTE && 
            location.status !== 'present') {
          // Mark as late if arriving after cutoff time
          manualOverride(location.studentId, 'late');
        } else if (location.status !== 'present' && location.status !== 'late') {
          // Mark as present if not already marked as late
          manualOverride(location.studentId, 'present');
        }
      } else {
        // Student is outside geofence - mark as outside
        if (location.status !== 'outside') {
          manualOverride(location.studentId, 'outside');
        }
      }
    });
  };

  const getStudentsByStatus = (status: 'outside' | 'present' | 'late') => {
    if (!isSessionActive()) return [];
    return studentLocations.filter(location => location.status === status);
  };

  const getStudentName = (studentId: string) => {
    const student = mockDatabase.students.find(s => s.id === studentId);
    return student?.name || 'Unknown Student';
  };

  const getStudentReg = (studentId: string) => {
    const student = mockDatabase.students.find(s => s.id === studentId);
    return student?.registrationNumber || 'N/A';
  };

  const dropBoxes = [
    {
      status: 'outside',
      title: 'Absent (Outside Zone)',
      icon: MapPin,
      bgColor: 'bg-red-50',
      borderColor: 'border-red-200',
      iconColor: 'text-red-500',
      headerBg: 'bg-red-100',
      count: getStudentsByStatus('outside').length
    },
    {
      status: 'present',
      title: 'Present',
      icon: CheckCircle,
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-200',
      iconColor: 'text-emerald-500',
      headerBg: 'bg-emerald-100',
      count: getStudentsByStatus('present').length
    },
    {
      status: 'late',
      title: 'Late Arrivals',
      icon: Clock,
      bgColor: 'bg-yellow-50',
      borderColor: 'border-yellow-200',
      iconColor: 'text-yellow-500',
      headerBg: 'bg-yellow-100',
      count: getStudentsByStatus('late').length
    }
  ] as const;

  const simulateStudentMovement = (studentId: string) => {
    const isCurrentlyInside = studentLocations.find(s => s.studentId === studentId)?.isInGeofence;
    updateStudentLocation(studentId, !isCurrentlyInside);
  };

  if (!isSessionActive()) {
    return (
      <div className="space-y-6">
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-8 text-center">
          <Timer className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Session Inactive</h3>
          <p className="text-gray-600 mb-4">
            Attendance tracking is only active from 9:00 AM to 4:00 PM
          </p>
          <p className="text-sm text-gray-500">
            Current time: {currentTime.toLocaleTimeString()}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Automatic Attendance Monitor</h3>
          <p className="text-sm text-gray-600">
            Active Session: 9:00 AM - 4:00 PM | Late Cutoff: 9:15 AM
          </p>
        </div>
        <div className="text-right">
          <div className="text-sm font-medium text-gray-900">
            Total Students: {studentLocations.length}
          </div>
          <div className="text-xs text-gray-500">
            {currentTime.toLocaleTimeString()}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {dropBoxes.map((box) => {
          const students = getStudentsByStatus(box.status);
          const Icon = box.icon;

          return (
            <div key={box.status} className={`${box.bgColor} ${box.borderColor} border rounded-xl overflow-hidden`}>
              {/* Header */}
              <div className={`${box.headerBg} px-4 py-3 flex items-center justify-between`}>
                <div className="flex items-center space-x-2">
                  <Icon className={`w-5 h-5 ${box.iconColor}`} />
                  <h4 className="font-semibold text-gray-900">{box.title}</h4>
                </div>
                <span className="bg-white px-2 py-1 rounded-full text-sm font-medium text-gray-700">
                  {box.count}
                </span>
              </div>

              {/* Student List */}
              <div className="p-4 space-y-3 max-h-96 overflow-y-auto">
                {students.length === 0 ? (
                  <div className="text-center py-8">
                    <Icon className={`w-8 h-8 ${box.iconColor} mx-auto mb-2 opacity-50`} />
                    <p className="text-gray-500 text-sm">No students</p>
                  </div>
                ) : (
                  students.map((location) => (
                    <div key={location.studentId} className="bg-white rounded-lg p-3 shadow-sm border border-gray-200">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <p className="font-medium text-gray-900">{getStudentName(location.studentId)}</p>
                          <p className="text-xs text-gray-600">{getStudentReg(location.studentId)}</p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className={`w-3 h-3 rounded-full ${location.isInGeofence ? 'bg-emerald-500' : 'bg-red-500'}`} 
                               title={location.isInGeofence ? 'In geofence' : 'Outside geofence'}>
                          </div>
                          <span className="text-xs text-gray-500">
                            {location.status === 'outside' && (
                              <span className="text-orange-600 font-medium">
                                {getAttendedHours(location.studentId)}h
                              </span>
                            )}
                          </span>
                        </div>
                      </div>
                      
                      <div className="text-xs text-gray-500 mb-3 space-y-1">
                        <div>Last updated: {location.lastUpdated.toLocaleTimeString()}</div>
                        {box.status === 'outside' && (
                          <div className="text-orange-600">
                            Hours attended: {getAttendedHours(location.studentId)} / 7.0
                          </div>
                        )}
                        {box.status === 'late' && isLateTime() && (
                          <div className="text-yellow-600">
                            Arrived after 9:15 AM cutoff
                          </div>
                        )}
                      </div>

                      {/* Simulation Button */}
                      <div className="flex items-center justify-center">
                        <button
                          onClick={() => simulateStudentMovement(location.studentId)}
                          className="text-xs px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
                          title="Simulate geo-fence detection"
                        >
                          📍 Toggle Geofence
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Session Info */}
      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <h4 className="font-semibold text-gray-900 mb-3">Automatic Tracking Rules</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 text-emerald-500" />
            <span className="text-gray-700">
              <strong>Present:</strong> Inside geofence during 9AM-4PM
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <Clock className="w-4 h-4 text-yellow-500" />
            <span className="text-gray-700">
              <strong>Late:</strong> Arriving after 9:15 AM
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <MapPin className="w-4 h-4 text-red-500" />
            <span className="text-gray-700">
              <strong>Absent:</strong> Outside geofence (shows attended hours)
            </span>
          </div>
        </div>
      </div>

      {/* Quick Simulation Actions */}
      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <h4 className="font-semibold text-gray-900 mb-3">Simulation Controls</h4>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              studentLocations.forEach(location => {
                updateStudentLocation(location.studentId, true);
              });
            }}
            className="flex items-center space-x-1 px-3 py-2 bg-emerald-100 text-emerald-700 rounded-lg hover:bg-emerald-200 transition-colors text-sm"
          >
            <CheckCircle className="w-4 h-4" />
            <span>All Enter Geofence</span>
          </button>
          <button
            onClick={() => {
              const randomStudents = studentLocations.slice(0, Math.floor(studentLocations.length * 0.4));
              randomStudents.forEach(location => {
                updateStudentLocation(location.studentId, false);
              });
            }}
            className="flex items-center space-x-1 px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors text-sm"
          >
            <MapPin className="w-4 h-4" />
            <span>Some Leave Geofence</span>
          </button>
          <button
            onClick={() => {
              const randomStudents = studentLocations.slice(0, Math.floor(studentLocations.length * 0.3));
              randomStudents.forEach(location => {
                const randomStatus = Math.random() > 0.5;
                updateStudentLocation(location.studentId, randomStatus);
              });
            }}
            className="flex items-center space-x-1 px-3 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors text-sm"
          >
            <ArrowRight className="w-4 h-4" />
            <span>Random Movement</span>
          </button>
        </div>
      </div>
    </div>
  );
}