'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import WorkoutForm from '@/components/WorkoutForm';
import WorkoutHistory from '@/components/WorkoutHistory';
import { storage, StoredWorkout } from '@/lib/storage';
import { formatDate, formatDuration, formatNumber } from '@/lib/utils';
import { 
  Dumbbell, 
  Plus, 
  Calendar, 
  Clock, 
  Flame, 
  Activity, 
  TrendingUp, 
  Target,
  Timer,
  BarChart3,
  Trophy,
  Zap
} from 'lucide-react';

export default function WorkoutsPage() {
  const [workouts, setWorkouts] = useState<StoredWorkout[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingWorkout, setEditingWorkout] = useState<StoredWorkout | null>(null);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    loadWorkouts();
  }, []);

  const loadWorkouts = () => {
    const storedWorkouts = storage.getWorkouts();
    setWorkouts(storedWorkouts);
  };

  const handleWorkoutSaved = () => {
    loadWorkouts();
    setShowForm(false);
    setEditingWorkout(null);
  };

  const handleEditWorkout = (workout: StoredWorkout) => {
    setEditingWorkout(workout);
    setShowForm(true);
    setActiveTab('add');
  };

  const handleNewWorkout = () => {
    setEditingWorkout(null);
    setShowForm(true);
    setActiveTab('add');
  };

  // Calculate workout statistics
  const getWorkoutStats = () => {
    const now = new Date();
    const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const thisWeekWorkouts = workouts.filter(w => new Date(w.date) >= startOfWeek);
    const thisMonthWorkouts = workouts.filter(w => new Date(w.date) >= startOfMonth);
    
    const totalDuration = workouts.reduce((sum, w) => sum + w.duration, 0);
    const totalCalories = workouts.reduce((sum, w) => sum + w.caloriesBurned, 0);
    const averageDuration = workouts.length > 0 ? totalDuration / workouts.length : 0;
    
    const exerciseTypes = workouts.reduce((acc, workout) => {
      workout.exercises.forEach(exercise => {
        acc[exercise.type] = (acc[exercise.type] || 0) + 1;
      });
      return acc;
    }, {} as Record<string, number>);

    return {
      total: workouts.length,
      thisWeek: thisWeekWorkouts.length,
      thisMonth: thisMonthWorkouts.length,
      totalDuration,
      totalCalories,
      averageDuration,
      exerciseTypes
    };
  };

  const getRecentWorkouts = () => {
    return workouts
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);
  };

  const getWorkoutTypeColor = (type: string) => {
    switch (type) {
      case 'strength':
        return 'bg-blue-500';
      case 'cardio':
        return 'bg-red-500';
      case 'flexibility':
        return 'bg-green-500';
      case 'sports':
        return 'bg-purple-500';
      case 'other':
        return 'bg-gray-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getWorkoutTypeIcon = (type: string) => {
    switch (type) {
      case 'strength':
        return <Dumbbell className="h-4 w-4" />;
      case 'cardio':
        return <Activity className="h-4 w-4" />;
      case 'flexibility':
        return <Target className="h-4 w-4" />;
      case 'sports':
        return <Trophy className="h-4 w-4" />;
      default:
        return <Zap className="h-4 w-4" />;
    }
  };

  const stats = getWorkoutStats();
  const recentWorkouts = getRecentWorkouts();

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Workouts</h1>
          <p className="text-muted-foreground">
            Track and manage your fitness workouts
          </p>
        </div>
        <Button onClick={handleNewWorkout} className="gap-2">
          <Plus className="h-4 w-4" />
          New Workout
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="add">Add Workout</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Workout Statistics */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Workouts</CardTitle>
                <Dumbbell className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.total}</div>
                <p className="text-xs text-muted-foreground">
                  {stats.thisWeek} this week
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Duration</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatDuration(stats.totalDuration)}</div>
                <p className="text-xs text-muted-foreground">
                  Avg: {formatDuration(stats.averageDuration)}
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
                  {stats.thisMonth} this month
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">This Week</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.thisWeek}</div>
                <p className="text-xs text-muted-foreground">
                  workouts completed
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Exercise Types Distribution */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Exercise Types
              </CardTitle>
              <CardDescription>
                Distribution of your workout types
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {Object.entries(stats.exerciseTypes).map(([type, count]) => (
                  <div key={type} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {getWorkoutTypeIcon(type)}
                      <span className="capitalize">{type}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{count}</Badge>
                      <div className={`w-2 h-2 rounded-full ${getWorkoutTypeColor(type)}`} />
                    </div>
                  </div>
                ))}
                {Object.keys(stats.exerciseTypes).length === 0 && (
                  <p className="text-muted-foreground text-center py-4">
                    No workouts recorded yet. Start by adding your first workout!
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Recent Workouts */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Recent Workouts
              </CardTitle>
              <CardDescription>
                Your latest workout sessions
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentWorkouts.map((workout) => (
                  <div
                    key={workout.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium">{workout.name}</h4>
                        <div className="flex gap-1">
                          {Array.from(new Set(workout.exercises.map(e => e.type))).map(type => (
                            <Badge key={type} variant="outline" className="text-xs">
                              {type}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatDate(workout.date)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDuration(workout.duration)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Flame className="h-3 w-3" />
                          {formatNumber(workout.caloriesBurned)} cal
                        </span>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditWorkout(workout)}
                    >
                      View
                    </Button>
                  </div>
                ))}
                {recentWorkouts.length === 0 && (
                  <div className="text-center py-8">
                    <Dumbbell className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">
                      No workouts recorded yet. Start by adding your first workout!
                    </p>
                    <Button onClick={handleNewWorkout} className="mt-4 gap-2">
                      <Plus className="h-4 w-4" />
                      Add Your First Workout
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="add" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5" />
                {editingWorkout ? 'Edit Workout' : 'Add New Workout'}
              </CardTitle>
              <CardDescription>
                {editingWorkout 
                  ? 'Update your workout details and exercises'
                  : 'Record a new workout session with exercises and sets'
                }
              </CardDescription>
            </CardHeader>
            <CardContent>
              <WorkoutForm
                workout={editingWorkout}
                onSave={handleWorkoutSaved}
                onCancel={() => {
                  setShowForm(false);
                  setEditingWorkout(null);
                  setActiveTab('overview');
                }}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="space-y-6">
          <WorkoutHistory
            onEdit={handleEditWorkout}
            refreshTrigger={workouts.length}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}