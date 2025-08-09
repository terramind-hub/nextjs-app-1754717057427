'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { storage, StoredWorkout } from '@/lib/storage';
import { formatDate, getStartOfWeek, getStartOfMonth, formatNumber } from '@/lib/utils';
import { TrendingUp, Calendar, Activity, Target, BarChart3, LineChart } from 'lucide-react';

interface ProgressChartsProps {
  className?: string;
}

interface ChartData {
  date: string;
  workouts: number;
  duration: number;
  calories: number;
  weight?: number;
}

interface ExerciseProgress {
  name: string;
  sessions: number;
  totalWeight: number;
  totalReps: number;
  avgWeight: number;
  improvement: number;
}

export default function ProgressCharts({ className }: ProgressChartsProps) {
  const [workouts, setWorkouts] = useState<StoredWorkout[]>([]);
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'quarter' | 'year'>('month');
  const [chartType, setChartType] = useState<'workouts' | 'duration' | 'calories' | 'strength'>('workouts');
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [exerciseProgress, setExerciseProgress] = useState<ExerciseProgress[]>([]);

  useEffect(() => {
    loadWorkouts();
  }, []);

  useEffect(() => {
    if (workouts.length > 0) {
      generateChartData();
      generateExerciseProgress();
    }
  }, [workouts, timeRange]);

  const loadWorkouts = () => {
    const allWorkouts = storage.getWorkouts();
    setWorkouts(allWorkouts);
  };

  const generateChartData = () => {
    const now = new Date();
    let startDate: Date;
    let dateFormat: string;
    let groupBy: 'day' | 'week' | 'month';

    switch (timeRange) {
      case 'week':
        startDate = getStartOfWeek(now);
        dateFormat = 'MMM dd';
        groupBy = 'day';
        break;
      case 'month':
        startDate = getStartOfMonth(now);
        dateFormat = 'MMM dd';
        groupBy = 'day';
        break;
      case 'quarter':
        startDate = new Date(now.getFullYear(), now.getMonth() - 3, 1);
        dateFormat = 'MMM yyyy';
        groupBy = 'week';
        break;
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1);
        dateFormat = 'MMM yyyy';
        groupBy = 'month';
        break;
      default:
        startDate = getStartOfMonth(now);
        dateFormat = 'MMM dd';
        groupBy = 'day';
    }

    const filteredWorkouts = workouts.filter(workout => 
      new Date(workout.date) >= startDate && new Date(workout.date) <= now
    );

    const groupedData = new Map<string, ChartData>();

    // Initialize data points
    const current = new Date(startDate);
    while (current <= now) {
      const key = getDateKey(current, groupBy);
      if (!groupedData.has(key)) {
        groupedData.set(key, {
          date: formatDate(current),
          workouts: 0,
          duration: 0,
          calories: 0,
        });
      }

      if (groupBy === 'day') {
        current.setDate(current.getDate() + 1);
      } else if (groupBy === 'week') {
        current.setDate(current.getDate() + 7);
      } else {
        current.setMonth(current.getMonth() + 1);
      }
    }

    // Aggregate workout data
    filteredWorkouts.forEach(workout => {
      const workoutDate = new Date(workout.date);
      const key = getDateKey(workoutDate, groupBy);
      const existing = groupedData.get(key);

      if (existing) {
        existing.workouts += 1;
        existing.duration += workout.duration;
        existing.calories += workout.caloriesBurned;
      }
    });

    const data = Array.from(groupedData.values()).sort((a, b) => 
      new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    setChartData(data);
  };

  const generateExerciseProgress = () => {
    const strengthWorkouts = workouts.filter(workout => 
      workout.exercises.some(exercise => exercise.type === 'strength')
    );

    const exerciseMap = new Map<string, {
      sessions: number;
      weights: number[];
      reps: number[];
      dates: Date[];
    }>();

    strengthWorkouts.forEach(workout => {
      workout.exercises
        .filter(exercise => exercise.type === 'strength')
        .forEach(exercise => {
          const existing = exerciseMap.get(exercise.name) || {
            sessions: 0,
            weights: [],
            reps: [],
            dates: []
          };

          existing.sessions += 1;
          existing.dates.push(new Date(workout.date));

          exercise.sets.forEach(set => {
            if (set.weight) existing.weights.push(set.weight);
            if (set.reps) existing.reps.push(set.reps);
          });

          exerciseMap.set(exercise.name, existing);
        });
    });

    const progress: ExerciseProgress[] = Array.from(exerciseMap.entries())
      .map(([name, data]) => {
        const totalWeight = data.weights.reduce((sum, weight) => sum + weight, 0);
        const totalReps = data.reps.reduce((sum, reps) => sum + reps, 0);
        const avgWeight = data.weights.length > 0 ? totalWeight / data.weights.length : 0;

        // Calculate improvement (comparing first vs last sessions)
        const sortedDates = data.dates.sort((a, b) => a.getTime() - b.getTime());
        const firstSession = sortedDates[0];
        const lastSession = sortedDates[sortedDates.length - 1];
        
        let improvement = 0;
        if (data.weights.length >= 2) {
          const firstWeight = data.weights[0];
          const lastWeight = data.weights[data.weights.length - 1];
          improvement = ((lastWeight - firstWeight) / firstWeight) * 100;
        }

        return {
          name,
          sessions: data.sessions,
          totalWeight,
          totalReps,
          avgWeight,
          improvement
        };
      })
      .filter(exercise => exercise.sessions >= 2)
      .sort((a, b) => b.sessions - a.sessions)
      .slice(0, 10);

    setExerciseProgress(progress);
  };

  const getDateKey = (date: Date, groupBy: 'day' | 'week' | 'month'): string => {
    if (groupBy === 'day') {
      return date.toISOString().split('T')[0];
    } else if (groupBy === 'week') {
      const startOfWeek = getStartOfWeek(date);
      return startOfWeek.toISOString().split('T')[0];
    } else {
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    }
  };

  const getChartTitle = () => {
    switch (chartType) {
      case 'workouts':
        return 'Workout Frequency';
      case 'duration':
        return 'Workout Duration';
      case 'calories':
        return 'Calories Burned';
      case 'strength':
        return 'Strength Progress';
      default:
        return 'Progress Chart';
    }
  };

  const getChartValue = (data: ChartData) => {
    switch (chartType) {
      case 'workouts':
        return data.workouts;
      case 'duration':
        return Math.round(data.duration / 60); // Convert to minutes
      case 'calories':
        return data.calories;
      default:
        return data.workouts;
    }
  };

  const getMaxValue = () => {
    return Math.max(...chartData.map(getChartValue));
  };

  const getChartUnit = () => {
    switch (chartType) {
      case 'workouts':
        return 'workouts';
      case 'duration':
        return 'minutes';
      case 'calories':
        return 'calories';
      default:
        return '';
    }
  };

  const getTotalValue = () => {
    return chartData.reduce((sum, data) => sum + getChartValue(data), 0);
  };

  const getAverageValue = () => {
    const total = getTotalValue();
    return chartData.length > 0 ? Math.round(total / chartData.length) : 0;
  };

  return (
    <div className={className}>
      <div className="grid gap-6">
        {/* Chart Controls */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Progress Analytics
                </CardTitle>
                <CardDescription>
                  Track your fitness progress over time
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Select value={timeRange} onValueChange={(value: any) => setTimeRange(value)}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="week">This Week</SelectItem>
                    <SelectItem value="month">This Month</SelectItem>
                    <SelectItem value="quarter">3 Months</SelectItem>
                    <SelectItem value="year">This Year</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={chartType} onValueChange={(value: any) => setChartType(value)}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="workouts">Workout Count</SelectItem>
                    <SelectItem value="duration">Duration</SelectItem>
                    <SelectItem value="calories">Calories</SelectItem>
                    <SelectItem value="strength">Strength</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Main Chart */}
        {chartType !== 'strength' ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>{getChartTitle()}</span>
                <div className="flex gap-4 text-sm text-muted-foreground">
                  <span>Total: {formatNumber(getTotalValue())} {getChartUnit()}</span>
                  <span>Avg: {formatNumber(getAverageValue())} {getChartUnit()}</span>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {chartData.length === 0 ? (
                  <div className="flex items-center justify-center h-64 text-muted-foreground">
                    <div className="text-center">
                      <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No workout data available for this period</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {chartData.map((data, index) => {
                      const value = getChartValue(data);
                      const maxValue = getMaxValue();
                      const percentage = maxValue > 0 ? (value / maxValue) * 100 : 0;
                      
                      return (
                        <div key={index} className="flex items-center gap-4">
                          <div className="w-20 text-sm text-muted-foreground">
                            {data.date}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 bg-muted rounded-full h-6 relative overflow-hidden">
                                <div 
                                  className="h-full bg-primary rounded-full transition-all duration-300"
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                              <div className="w-16 text-sm font-medium text-right">
                                {formatNumber(value)} {getChartUnit()}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ) : (
          /* Strength Progress */
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Strength Progress
              </CardTitle>
              <CardDescription>
                Track your strength improvements across exercises
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {exerciseProgress.length === 0 ? (
                  <div className="flex items-center justify-center h-64 text-muted-foreground">
                    <div className="text-center">
                      <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No strength training data available</p>
                      <p className="text-sm">Complete at least 2 strength workouts to see progress</p>
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {exerciseProgress.map((exercise, index) => (
                      <div key={index} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="font-medium">{exercise.name}</h4>
                          <div className="flex items-center gap-2">
                            <Badge variant={exercise.improvement > 0 ? 'default' : 'secondary'}>
                              {exercise.improvement > 0 ? '+' : ''}{exercise.improvement.toFixed(1)}%
                            </Badge>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <p className="text-muted-foreground">Sessions</p>
                            <p className="font-medium">{exercise.sessions}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Avg Weight</p>
                            <p className="font-medium">{formatNumber(exercise.avgWeight)} lbs</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Total Weight</p>
                            <p className="font-medium">{formatNumber(exercise.totalWeight)} lbs</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Total Reps</p>
                            <p className="font-medium">{formatNumber(exercise.totalReps)}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                  <Calendar className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Workouts</p>
                  <p className="text-2xl font-bold">
                    {chartData.reduce((sum, data) => sum + data.workouts, 0)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
                  <Activity className="h-6 w-6 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Duration</p>
                  <p className="text-2xl font-bold">
                    {Math.round(chartData.reduce((sum, data) => sum + data.duration, 0) / 60)}m
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-2 bg-orange-100 dark:bg-orange-900 rounded-lg">
                  <TrendingUp className="h-6 w-6 text-orange-600 dark:text-orange-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Calories</p>
                  <p className="text-2xl font-bold">
                    {formatNumber(chartData.reduce((sum, data) => sum + data.calories, 0))}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}