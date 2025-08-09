'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { storage } from '@/lib/storage';
import { formatNumber, calculatePercentageChange, getChangeColor } from '@/lib/utils';
import { Activity, Target, TrendingUp, Calendar, Flame, Clock, Trophy, Zap } from 'lucide-react';

interface DashboardStats {
  totalWorkouts: number;
  totalDuration: number;
  totalCalories: number;
  weeklyWorkouts: number;
  monthlyWorkouts: number;
  activeGoals: number;
  completedGoals: number;
  weeklyProgress: number;
  monthlyProgress: number;
  currentStreak: number;
  longestStreak: number;
  averageWorkoutDuration: number;
}

export default function DashboardCards() {
  const [stats, setStats] = useState<DashboardStats>({
    totalWorkouts: 0,
    totalDuration: 0,
    totalCalories: 0,
    weeklyWorkouts: 0,
    monthlyWorkouts: 0,
    activeGoals: 0,
    completedGoals: 0,
    weeklyProgress: 0,
    monthlyProgress: 0,
    currentStreak: 0,
    longestStreak: 0,
    averageWorkoutDuration: 0,
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStats = () => {
      try {
        const workouts = storage.getWorkouts();
        const goals = storage.getGoals();
        const now = new Date();
        
        // Calculate date ranges
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - now.getDay());
        startOfWeek.setHours(0, 0, 0, 0);
        
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        
        const startOfLastWeek = new Date(startOfWeek);
        startOfLastWeek.setDate(startOfLastWeek.getDate() - 7);
        
        const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
        
        // Filter workouts by time periods
        const thisWeekWorkouts = workouts.filter(w => new Date(w.date) >= startOfWeek);
        const thisMonthWorkouts = workouts.filter(w => new Date(w.date) >= startOfMonth);
        const lastWeekWorkouts = workouts.filter(w => {
          const date = new Date(w.date);
          return date >= startOfLastWeek && date < startOfWeek;
        });
        const lastMonthWorkouts = workouts.filter(w => {
          const date = new Date(w.date);
          return date >= startOfLastMonth && date <= endOfLastMonth;
        });
        
        // Calculate totals
        const totalDuration = workouts.reduce((sum, w) => sum + w.duration, 0);
        const totalCalories = workouts.reduce((sum, w) => sum + w.caloriesBurned, 0);
        
        // Calculate averages
        const averageWorkoutDuration = workouts.length > 0 ? totalDuration / workouts.length : 0;
        
        // Calculate progress percentages
        const weeklyProgress = calculatePercentageChange(thisWeekWorkouts.length, lastWeekWorkouts.length);
        const monthlyProgress = calculatePercentageChange(thisMonthWorkouts.length, lastMonthWorkouts.length);
        
        // Calculate streaks
        const sortedWorkouts = [...workouts].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        let currentStreak = 0;
        let longestStreak = 0;
        let tempStreak = 0;
        
        if (sortedWorkouts.length > 0) {
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          
          // Check if there's a workout today or yesterday
          const lastWorkoutDate = new Date(sortedWorkouts[0].date);
          lastWorkoutDate.setHours(0, 0, 0, 0);
          
          const daysDiff = Math.floor((today.getTime() - lastWorkoutDate.getTime()) / (1000 * 60 * 60 * 24));
          
          if (daysDiff <= 1) {
            // Calculate current streak
            const workoutDates = new Set(sortedWorkouts.map(w => {
              const date = new Date(w.date);
              date.setHours(0, 0, 0, 0);
              return date.toDateString();
            }));
            
            let checkDate = new Date(today);
            if (daysDiff === 1) {
              checkDate.setDate(checkDate.getDate() - 1);
            }
            
            while (workoutDates.has(checkDate.toDateString())) {
              currentStreak++;
              checkDate.setDate(checkDate.getDate() - 1);
            }
            
            // Calculate longest streak
            const allDates = Array.from(workoutDates).map(d => new Date(d)).sort((a, b) => a.getTime() - b.getTime());
            
            for (let i = 0; i < allDates.length; i++) {
              tempStreak = 1;
              for (let j = i + 1; j < allDates.length; j++) {
                const prevDate = allDates[j - 1];
                const currDate = allDates[j];
                const diff = Math.floor((currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
                
                if (diff === 1) {
                  tempStreak++;
                } else {
                  break;
                }
              }
              longestStreak = Math.max(longestStreak, tempStreak);
            }
          }
        }
        
        // Goal statistics
        const activeGoals = goals.filter(g => !g.completed && new Date(g.targetDate) >= now).length;
        const completedGoals = goals.filter(g => g.completed).length;
        
        setStats({
          totalWorkouts: workouts.length,
          totalDuration,
          totalCalories,
          weeklyWorkouts: thisWeekWorkouts.length,
          monthlyWorkouts: thisMonthWorkouts.length,
          activeGoals,
          completedGoals,
          weeklyProgress,
          monthlyProgress,
          currentStreak,
          longestStreak,
          averageWorkoutDuration,
        });
      } catch (error) {
        console.error('Error loading dashboard stats:', error);
      } finally {
        setLoading(false);
      }
    };

    loadStats();
    
    // Set up interval to refresh stats every minute
    const interval = setInterval(loadStats, 60000);
    
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="h-4 bg-muted rounded w-24"></div>
              <div className="h-4 w-4 bg-muted rounded"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-muted rounded w-16 mb-2"></div>
              <div className="h-3 bg-muted rounded w-32"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {/* Total Workouts */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Workouts</CardTitle>
          <Activity className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatNumber(stats.totalWorkouts)}</div>
          <p className="text-xs text-muted-foreground">
            {stats.weeklyWorkouts} this week
          </p>
        </CardContent>
      </Card>

      {/* Total Duration */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Duration</CardTitle>
          <Clock className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatDuration(stats.totalDuration)}</div>
          <p className="text-xs text-muted-foreground">
            Avg: {formatDuration(Math.round(stats.averageWorkoutDuration))} per workout
          </p>
        </CardContent>
      </Card>

      {/* Calories Burned */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Calories Burned</CardTitle>
          <Flame className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatNumber(stats.totalCalories)}</div>
          <p className="text-xs text-muted-foreground">
            Total calories burned
          </p>
        </CardContent>
      </Card>

      {/* Current Streak */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Current Streak</CardTitle>
          <Zap className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.currentStreak}</div>
          <p className="text-xs text-muted-foreground">
            Best: {stats.longestStreak} days
          </p>
        </CardContent>
      </Card>

      {/* Weekly Progress */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Weekly Progress</CardTitle>
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.weeklyWorkouts}</div>
          <div className="flex items-center space-x-2 text-xs">
            <span className="text-muted-foreground">vs last week</span>
            <Badge 
              variant="secondary" 
              className={`${getChangeColor(stats.weeklyProgress)} text-xs`}
            >
              {stats.weeklyProgress > 0 ? '+' : ''}{stats.weeklyProgress.toFixed(0)}%
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Monthly Progress */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Monthly Progress</CardTitle>
          <Calendar className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.monthlyWorkouts}</div>
          <div className="flex items-center space-x-2 text-xs">
            <span className="text-muted-foreground">vs last month</span>
            <Badge 
              variant="secondary" 
              className={`${getChangeColor(stats.monthlyProgress)} text-xs`}
            >
              {stats.monthlyProgress > 0 ? '+' : ''}{stats.monthlyProgress.toFixed(0)}%
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Active Goals */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Active Goals</CardTitle>
          <Target className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.activeGoals}</div>
          <p className="text-xs text-muted-foreground">
            {stats.completedGoals} completed
          </p>
        </CardContent>
      </Card>

      {/* Goal Completion Rate */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Goal Success Rate</CardTitle>
          <Trophy className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {stats.activeGoals + stats.completedGoals > 0 
              ? Math.round((stats.completedGoals / (stats.activeGoals + stats.completedGoals)) * 100)
              : 0}%
          </div>
          <div className="mt-2">
            <Progress 
              value={stats.activeGoals + stats.completedGoals > 0 
                ? (stats.completedGoals / (stats.activeGoals + stats.completedGoals)) * 100
                : 0} 
              className="h-2"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}