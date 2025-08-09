'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import ProgressCharts from '@/components/ProgressCharts';
import BMICalculator from '@/components/BMICalculator';
import { storage, StoredWorkout, StoredGoal, StoredMeasurement } from '@/lib/storage';
import { formatDate, formatDuration, formatNumber, calculatePercentageChange, getChangeColor, getStartOfWeek, getStartOfMonth } from '@/lib/utils';
import { TrendingUp, Calendar, Activity, Target, BarChart3, LineChart, Scale, Ruler, Trophy, Zap, Timer, Flame, Dumbbell, CheckCircle, Clock } from 'lucide-react';

interface ProgressStats {
  totalWorkouts: number;
  totalDuration: number;
  totalCalories: number;
  averageWorkoutDuration: number;
  weeklyWorkouts: number;
  monthlyWorkouts: number;
  currentStreak: number;
  longestStreak: number;
  completedGoals: number;
  activeGoals: number;
  goalCompletionRate: number;
  lastWeekWorkouts: number;
  lastMonthWorkouts: number;
  weeklyChange: number;
  monthlyChange: number;
}

interface ExerciseTypeStats {
  type: string;
  count: number;
  duration: number;
  calories: number;
  percentage: number;
}

interface WeightProgress {
  date: string;
  weight: number;
  bmi: number;
}

export default function ProgressPage() {
  const [stats, setStats] = useState<ProgressStats>({
    totalWorkouts: 0,
    totalDuration: 0,
    totalCalories: 0,
    averageWorkoutDuration: 0,
    weeklyWorkouts: 0,
    monthlyWorkouts: 0,
    currentStreak: 0,
    longestStreak: 0,
    completedGoals: 0,
    activeGoals: 0,
    goalCompletionRate: 0,
    lastWeekWorkouts: 0,
    lastMonthWorkouts: 0,
    weeklyChange: 0,
    monthlyChange: 0,
  });
  const [exerciseStats, setExerciseStats] = useState<ExerciseTypeStats[]>([]);
  const [weightProgress, setWeightProgress] = useState<WeightProgress[]>([]);
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'year' | 'all'>('month');
  const [selectedMetric, setSelectedMetric] = useState<'workouts' | 'duration' | 'calories'>('workouts');

  useEffect(() => {
    loadProgressData();
  }, [timeRange]);

  const loadProgressData = () => {
    const workouts = storage.getWorkouts();
    const goals = storage.getGoals();
    const measurements = storage.getMeasurements();

    const now = new Date();
    const startOfWeek = getStartOfWeek(now);
    const startOfMonth = getStartOfMonth(now);
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const startOfLastWeek = new Date(startOfWeek.getTime() - 7 * 24 * 60 * 60 * 1000);
    const startOfLastMonth = new Date(startOfMonth.getFullYear(), startOfMonth.getMonth() - 1, 1);

    // Filter workouts based on time range
    let filteredWorkouts = workouts;
    let startDate = new Date(0);
    
    switch (timeRange) {
      case 'week':
        startDate = startOfWeek;
        break;
      case 'month':
        startDate = startOfMonth;
        break;
      case 'year':
        startDate = startOfYear;
        break;
      case 'all':
      default:
        startDate = new Date(0);
        break;
    }

    if (timeRange !== 'all') {
      filteredWorkouts = workouts.filter(workout => new Date(workout.date) >= startDate);
    }

    // Calculate basic stats
    const totalWorkouts = filteredWorkouts.length;
    const totalDuration = filteredWorkouts.reduce((sum, workout) => sum + workout.duration, 0);
    const totalCalories = filteredWorkouts.reduce((sum, workout) => sum + workout.caloriesBurned, 0);
    const averageWorkoutDuration = totalWorkouts > 0 ? totalDuration / totalWorkouts : 0;

    // Weekly and monthly stats
    const thisWeekWorkouts = workouts.filter(workout => new Date(workout.date) >= startOfWeek);
    const thisMonthWorkouts = workouts.filter(workout => new Date(workout.date) >= startOfMonth);
    const lastWeekWorkouts = workouts.filter(workout => {
      const date = new Date(workout.date);
      return date >= startOfLastWeek && date < startOfWeek;
    });
    const lastMonthWorkouts = workouts.filter(workout => {
      const date = new Date(workout.date);
      return date >= startOfLastMonth && date < startOfMonth;
    });

    const weeklyChange = calculatePercentageChange(lastWeekWorkouts.length, thisWeekWorkouts.length);
    const monthlyChange = calculatePercentageChange(lastMonthWorkouts.length, thisMonthWorkouts.length);

    // Calculate streaks
    const sortedWorkouts = [...workouts].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Calculate current streak
    const workoutDates = sortedWorkouts.map(w => {
      const date = new Date(w.date);
      date.setHours(0, 0, 0, 0);
      return date.getTime();
    });

    const uniqueDates = [...new Set(workoutDates)].sort((a, b) => b - a);
    
    for (let i = 0; i < uniqueDates.length; i++) {
      const checkDate = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
      if (uniqueDates.includes(checkDate.getTime())) {
        currentStreak++;
      } else {
        break;
      }
    }

    // Calculate longest streak
    const allDates = uniqueDates.sort((a, b) => a - b);
    for (let i = 0; i < allDates.length; i++) {
      tempStreak = 1;
      for (let j = i + 1; j < allDates.length; j++) {
        const prevDate = new Date(allDates[j - 1]);
        const currDate = new Date(allDates[j]);
        const diff = (currDate.getTime() - prevDate.getTime()) / (24 * 60 * 60 * 1000);
        
        if (diff === 1) {
          tempStreak++;
        } else {
          break;
        }
      }
      longestStreak = Math.max(longestStreak, tempStreak);
    }

    // Goal stats
    const completedGoals = goals.filter(goal => goal.completed).length;
    const activeGoals = goals.filter(goal => !goal.completed).length;
    const goalCompletionRate = goals.length > 0 ? (completedGoals / goals.length) * 100 : 0;

    setStats({
      totalWorkouts,
      totalDuration,
      totalCalories,
      averageWorkoutDuration,
      weeklyWorkouts: thisWeekWorkouts.length,
      monthlyWorkouts: thisMonthWorkouts.length,
      currentStreak,
      longestStreak,
      completedGoals,
      activeGoals,
      goalCompletionRate,
      lastWeekWorkouts: lastWeekWorkouts.length,
      lastMonthWorkouts: lastMonthWorkouts.length,
      weeklyChange,
      monthlyChange,
    });

    // Exercise type breakdown
    const exerciseTypeMap = new Map<string, { count: number; duration: number; calories: number }>();
    
    filteredWorkouts.forEach(workout => {
      workout.exercises.forEach(exercise => {
        const existing = exerciseTypeMap.get(exercise.type) || { count: 0, duration: 0, calories: 0 };
        exerciseTypeMap.set(exercise.type, {
          count: existing.count + 1,
          duration: existing.duration + (exercise.duration || 0),
          calories: existing.calories + (exercise.caloriesBurned || 0),
        });
      });
    });

    const exerciseStatsArray: ExerciseTypeStats[] = Array.from(exerciseTypeMap.entries()).map(([type, data]) => ({
      type,
      count: data.count,
      duration: data.duration,
      calories: data.calories,
      percentage: totalWorkouts > 0 ? (data.count / totalWorkouts) * 100 : 0,
    })).sort((a, b) => b.count - a.count);

    setExerciseStats(exerciseStatsArray);

    // Weight progress
    const weightData: WeightProgress[] = measurements
      .filter(m => m.weight && m.weight > 0)
      .map(m => ({
        date: m.date,
        weight: m.weight,
        bmi: m.bmi || 0,
      }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    setWeightProgress(weightData);
  };

  const getMetricValue = (stat: ExerciseTypeStats) => {
    switch (selectedMetric) {
      case 'duration':
        return stat.duration;
      case 'calories':
        return stat.calories;
      case 'workouts':
      default:
        return stat.count;
    }
  };

  const getMetricUnit = () => {
    switch (selectedMetric) {
      case 'duration':
        return 'min';
      case 'calories':
        return 'cal';
      case 'workouts':
      default:
        return '';
    }
  };

  const formatMetricValue = (value: number) => {
    switch (selectedMetric) {
      case 'duration':
        return formatDuration(value);
      case 'calories':
        return formatNumber(value);
      case 'workouts':
      default:
        return value.toString();
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Progress Tracking</h1>
          <p className="text-muted-foreground">Monitor your fitness journey and achievements</p>
        </div>
        <div className="flex gap-2">
          <Select value={timeRange} onValueChange={(value: 'week' | 'month' | 'year' | 'all') => setTimeRange(value)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">This Week</SelectItem>
              <SelectItem value="month">This Month</SelectItem>
              <SelectItem value="year">This Year</SelectItem>
              <SelectItem value="all">All Time</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Workouts</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalWorkouts}</div>
            <div className="flex items-center text-xs text-muted-foreground">
              <TrendingUp className={`mr-1 h-3 w-3 ${getChangeColor(stats.weeklyChange)}`} />
              <span className={getChangeColor(stats.weeklyChange)}>
                {stats.weeklyChange > 0 ? '+' : ''}{stats.weeklyChange.toFixed(1)}% from last week
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Duration</CardTitle>
            <Timer className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatDuration(stats.totalDuration)}</div>
            <p className="text-xs text-muted-foreground">
              Avg: {formatDuration(stats.averageWorkoutDuration)} per workout
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Calories Burned</CardTitle>
            <Flame className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatNumber(stats.totalCalories)}</div>
            <p className="text-xs text-muted-foreground">
              Avg: {formatNumber(stats.totalCalories / Math.max(stats.totalWorkouts, 1))} per workout
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Streak</CardTitle>
            <Trophy className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.currentStreak}</div>
            <p className="text-xs text-muted-foreground">
              Best: {stats.longestStreak} days
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Progress Charts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Workout Progress Charts
          </CardTitle>
          <CardDescription>
            Visualize your fitness progress over time
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProgressCharts />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Exercise Type Breakdown */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Dumbbell className="h-5 w-5" />
                  Exercise Breakdown
                </CardTitle>
                <CardDescription>
                  Distribution of workout types
                </CardDescription>
              </div>
              <Select value={selectedMetric} onValueChange={(value: 'workouts' | 'duration' | 'calories') => setSelectedMetric(value)}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="workouts">Workouts</SelectItem>
                  <SelectItem value="duration">Duration</SelectItem>
                  <SelectItem value="calories">Calories</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {exerciseStats.length > 0 ? (
              exerciseStats.map((stat, index) => {
                const value = getMetricValue(stat);
                const maxValue = Math.max(...exerciseStats.map(s => getMetricValue(s)));
                const percentage = maxValue > 0 ? (value / maxValue) * 100 : 0;
                
                return (
                  <div key={stat.type} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="capitalize">
                          {stat.type}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          {formatMetricValue(value)} {getMetricUnit()}
                        </span>
                      </div>
                      <span className="text-sm font-medium">
                        {percentage.toFixed(1)}%
                      </span>
                    </div>
                    <Progress value={percentage} className="h-2" />
                  </div>
                );
              })
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No workout data available for the selected time range</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Goals Progress */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Goals Overview
            </CardTitle>
            <CardDescription>
              Your goal completion progress
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{stats.completedGoals}</div>
                <p className="text-sm text-muted-foreground">Completed</p>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{stats.activeGoals}</div>
                <p className="text-sm text-muted-foreground">Active</p>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Completion Rate</span>
                <span className="text-sm text-muted-foreground">
                  {stats.goalCompletionRate.toFixed(1)}%
                </span>
              </div>
              <Progress value={stats.goalCompletionRate} className="h-2" />
            </div>

            <div className="flex items-center justify-center pt-4">
              <div className="text-center">
                <CheckCircle className="h-8 w-8 mx-auto mb-2 text-green-600" />
                <p className="text-sm text-muted-foreground">
                  Keep up the great work!
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Weight Progress & BMI Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weight Progress Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Scale className="h-5 w-5" />
              Weight Progress
            </CardTitle>
            <CardDescription>
              Track your weight changes over time
            </CardDescription>
          </CardHeader>
          <CardContent>
            {weightProgress.length > 0 ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold">
                      {weightProgress[weightProgress.length - 1]?.weight || 0} kg
                    </div>
                    <p className="text-sm text-muted-foreground">Current Weight</p>
                  </div>
                  <div>
                    <div className="text-2xl font-bold">
                      {weightProgress[weightProgress.length - 1]?.bmi.toFixed(1) || 0}
                    </div>
                    <p className="text-sm text-muted-foreground">Current BMI</p>
                  </div>
                </div>
                
                {weightProgress.length > 1 && (
                  <div className="space-y-2">
                    <h4 className="font-medium">Recent Measurements</h4>
                    <div className="space-y-1">
                      {weightProgress.slice(-5).reverse().map((measurement, index) => (
                        <div key={index} className="flex justify-between text-sm">
                          <span>{formatDate(measurement.date)}</span>
                          <span>{measurement.weight} kg</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Scale className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No weight measurements recorded</p>
                <p className="text-sm">Add measurements in the BMI calculator</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* BMI Calculator */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Ruler className="h-5 w-5" />
              BMI Calculator
            </CardTitle>
            <CardDescription>
              Calculate and track your Body Mass Index
            </CardDescription>
          </CardHeader>
          <CardContent>
            <BMICalculator onMeasurementSaved={loadProgressData} />
          </CardContent>
        </Card>
      </div>

      {/* Weekly/Monthly Comparison */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Period Comparison
          </CardTitle>
          <CardDescription>
            Compare your performance across different time periods
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h4 className="font-medium">Weekly Performance</h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm">This Week</span>
                  <Badge variant="outline">{stats.weeklyWorkouts} workouts</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Last Week</span>
                  <Badge variant="outline">{stats.lastWeekWorkouts} workouts</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Change</span>
                  <Badge variant={stats.weeklyChange >= 0 ? "default" : "destructive"}>
                    {stats.weeklyChange > 0 ? '+' : ''}{stats.weeklyChange.toFixed(1)}%
                  </Badge>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-medium">Monthly Performance</h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm">This Month</span>
                  <Badge variant="outline">{stats.monthlyWorkouts} workouts</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Last Month</span>
                  <Badge variant="outline">{stats.lastMonthWorkouts} workouts</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Change</span>
                  <Badge variant={stats.monthlyChange >= 0 ? "default" : "destructive"}>
                    {stats.monthlyChange > 0 ? '+' : ''}{stats.monthlyChange.toFixed(1)}%
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}