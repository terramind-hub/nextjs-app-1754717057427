'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import DashboardCards from '@/components/DashboardCards';
import WorkoutForm from '@/components/WorkoutForm';
import WorkoutHistory from '@/components/WorkoutHistory';
import ProgressCharts from '@/components/ProgressCharts';
import GoalTracker from '@/components/GoalTracker';
import BMICalculator from '@/components/BMICalculator';
import { storage, StoredWorkout, StoredGoal } from '@/lib/storage';
import { formatDate, formatDuration, formatNumber } from '@/lib/utils';
import { 
  Activity, 
  Plus, 
  TrendingUp, 
  Target, 
  Calendar, 
  Dumbbell,
  Timer,
  Trophy,
  Zap,
  BarChart3
} from 'lucide-react';

export default function DashboardPage() {
  const [recentWorkouts, setRecentWorkouts] = useState<StoredWorkout[]>([]);
  const [activeGoals, setActiveGoals] = useState<StoredGoal[]>([]);
  const [showWorkoutForm, setShowWorkoutForm] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    loadDashboardData();
  }, [refreshKey]);

  const loadDashboardData = () => {
    // Load recent workouts (last 5)
    const workouts = storage.getWorkouts();
    const sortedWorkouts = workouts
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);
    setRecentWorkouts(sortedWorkouts);

    // Load active goals (not completed, limit to 3)
    const goals = storage.getGoals();
    const activeGoalsList = goals
      .filter(goal => !goal.completed)
      .sort((a, b) => new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime())
      .slice(0, 3);
    setActiveGoals(activeGoalsList);
  };

  const handleWorkoutSaved = () => {
    setShowWorkoutForm(false);
    setRefreshKey(prev => prev + 1);
  };

  const getWorkoutTypeIcon = (type: string) => {
    switch (type) {
      case 'strength':
        return <Dumbbell className="h-4 w-4" />;
      case 'cardio':
        return <Activity className="h-4 w-4" />;
      case 'flexibility':
        return <Timer className="h-4 w-4" />;
      default:
        return <Activity className="h-4 w-4" />;
    }
  };

  const getWorkoutTypeColor = (type: string) => {
    switch (type) {
      case 'strength':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300';
      case 'cardio':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      case 'flexibility':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
    }
  };

  const getGoalProgress = (goal: StoredGoal) => {
    if (goal.type === 'weight_loss' || goal.type === 'weight_gain') {
      // For weight goals, we'd need current weight from measurements
      // For now, return a placeholder
      return Math.min((goal.currentValue / goal.targetValue) * 100, 100);
    } else if (goal.type === 'workout_frequency') {
      // Calculate based on workouts this week/month
      const now = new Date();
      const startOfPeriod = goal.timeframe === 'weekly' 
        ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay())
        : new Date(now.getFullYear(), now.getMonth(), 1);
      
      const workouts = storage.getWorkouts();
      const periodWorkouts = workouts.filter(w => new Date(w.date) >= startOfPeriod);
      return Math.min((periodWorkouts.length / goal.targetValue) * 100, 100);
    } else {
      return Math.min((goal.currentValue / goal.targetValue) * 100, 100);
    }
  };

  const getDaysUntilDeadline = (targetDate: string) => {
    const today = new Date();
    const target = new Date(targetDate);
    const diffTime = target.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  return (
    <div className="container mx-auto p-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back! Here's your fitness overview for today.
          </p>
        </div>
        <Button 
          onClick={() => setShowWorkoutForm(true)}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Log Workout
        </Button>
      </div>

      {/* Quick Stats Cards */}
      <DashboardCards key={refreshKey} />

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Workouts */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Recent Workouts
                </CardTitle>
                <CardDescription>
                  Your latest training sessions
                </CardDescription>
              </div>
              <Button variant="outline" size="sm" asChild>
                <a href="/workouts">View All</a>
              </Button>
            </CardHeader>
            <CardContent>
              {recentWorkouts.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No workouts logged yet</p>
                  <p className="text-sm">Start by logging your first workout!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentWorkouts.map((workout) => (
                    <div
                      key={workout.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2">
                          {getWorkoutTypeIcon(workout.type)}
                          <div>
                            <h4 className="font-medium">{workout.name}</h4>
                            <p className="text-sm text-muted-foreground">
                              {formatDate(workout.date)}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge className={getWorkoutTypeColor(workout.type)}>
                          {workout.type}
                        </Badge>
                        <div className="text-right">
                          <p className="text-sm font-medium">
                            {formatDuration(workout.duration)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatNumber(workout.caloriesBurned)} cal
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Active Goals */}
        <div>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Active Goals
                </CardTitle>
                <CardDescription>
                  Track your progress
                </CardDescription>
              </div>
              <Button variant="outline" size="sm" asChild>
                <a href="/goals">View All</a>
              </Button>
            </CardHeader>
            <CardContent>
              {activeGoals.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No active goals</p>
                  <p className="text-sm">Set your first fitness goal!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {activeGoals.map((goal) => {
                    const progress = getGoalProgress(goal);
                    const daysLeft = getDaysUntilDeadline(goal.targetDate);
                    const isOverdue = daysLeft < 0;
                    const isNearDeadline = daysLeft <= 7 && daysLeft >= 0;

                    return (
                      <div key={goal.id} className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-medium text-sm">{goal.title}</h4>
                            <p className="text-xs text-muted-foreground">
                              {isOverdue 
                                ? `Overdue by ${Math.abs(daysLeft)} days`
                                : `${daysLeft} days left`
                              }
                            </p>
                          </div>
                          <Badge 
                            variant={isOverdue ? "destructive" : isNearDeadline ? "secondary" : "outline"}
                            className="text-xs"
                          >
                            {Math.round(progress)}%
                          </Badge>
                        </div>
                        <Progress value={progress} className="h-2" />
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>{formatNumber(goal.currentValue)}</span>
                          <span>{formatNumber(goal.targetValue)} {goal.unit}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover:shadow-md transition-shadow cursor-pointer" asChild>
          <a href="/workouts">
            <CardContent className="flex items-center gap-3 p-6">
              <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                <Dumbbell className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h3 className="font-medium">Workouts</h3>
                <p className="text-sm text-muted-foreground">Log & track exercises</p>
              </div>
            </CardContent>
          </a>
        </Card>

        <Card className="hover:shadow-md transition-shadow cursor-pointer" asChild>
          <a href="/progress">
            <CardContent className="flex items-center gap-3 p-6">
              <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
                <TrendingUp className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <h3 className="font-medium">Progress</h3>
                <p className="text-sm text-muted-foreground">View charts & stats</p>
              </div>
            </CardContent>
          </a>
        </Card>

        <Card className="hover:shadow-md transition-shadow cursor-pointer" asChild>
          <a href="/goals">
            <CardContent className="flex items-center gap-3 p-6">
              <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
                <Target className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <h3 className="font-medium">Goals</h3>
                <p className="text-sm text-muted-foreground">Set & achieve targets</p>
              </div>
            </CardContent>
          </a>
        </Card>

        <Card className="hover:shadow-md transition-shadow cursor-pointer" asChild>
          <a href="/profile">
            <CardContent className="flex items-center gap-3 p-6">
              <div className="p-2 bg-orange-100 dark:bg-orange-900 rounded-lg">
                <Trophy className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
              <div>
                <h3 className="font-medium">Profile</h3>
                <p className="text-sm text-muted-foreground">Settings & measurements</p>
              </div>
            </CardContent>
          </a>
        </Card>
      </div>

      {/* Workout Form Modal */}
      {showWorkoutForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-background rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <WorkoutForm 
              onSave={handleWorkoutSaved}
              onCancel={() => setShowWorkoutForm(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}