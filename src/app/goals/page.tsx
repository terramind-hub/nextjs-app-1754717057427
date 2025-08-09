'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { GoalTracker } from '@/components/GoalTracker';
import { storage, StoredGoal, StoredWorkout } from '@/lib/storage';
import { formatDate, formatDuration, formatNumber, calculatePercentageChange, getChangeColor } from '@/lib/utils';
import { Target, Plus, TrendingUp, Calendar, Trophy, Zap, CheckCircle, Clock, Activity, BarChart3, Timer, Flame, Dumbbell } from 'lucide-react';

interface GoalStats {
  totalGoals: number;
  activeGoals: number;
  completedGoals: number;
  completionRate: number;
  nearDeadline: number;
  overdue: number;
  thisMonthCompleted: number;
  lastMonthCompleted: number;
  monthlyChange: number;
}

interface GoalProgress {
  goal: StoredGoal;
  progress: number;
  daysRemaining: number;
  isOverdue: boolean;
  isNearDeadline: boolean;
}

export default function GoalsPage() {
  const [goals, setGoals] = useState<StoredGoal[]>([]);
  const [workouts, setWorkouts] = useState<StoredWorkout[]>([]);
  const [stats, setStats] = useState<GoalStats>({
    totalGoals: 0,
    activeGoals: 0,
    completedGoals: 0,
    completionRate: 0,
    nearDeadline: 0,
    overdue: 0,
    thisMonthCompleted: 0,
    lastMonthCompleted: 0,
    monthlyChange: 0
  });
  const [goalProgress, setGoalProgress] = useState<GoalProgress[]>([]);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    loadGoalsData();
  }, []);

  const loadGoalsData = () => {
    const storedGoals = storage.getGoals();
    const storedWorkouts = storage.getWorkouts();
    setGoals(storedGoals);
    setWorkouts(storedWorkouts);
    
    const goalStats = calculateGoalStats(storedGoals);
    setStats(goalStats);
    
    const progressData = calculateGoalProgress(storedGoals, storedWorkouts);
    setGoalProgress(progressData);
  };

  const calculateGoalStats = (goals: StoredGoal[]): GoalStats => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    const totalGoals = goals.length;
    const activeGoals = goals.filter(goal => goal.status === 'active').length;
    const completedGoals = goals.filter(goal => goal.status === 'completed').length;
    const completionRate = totalGoals > 0 ? (completedGoals / totalGoals) * 100 : 0;

    let nearDeadline = 0;
    let overdue = 0;

    goals.forEach(goal => {
      if (goal.status === 'active' && goal.deadline) {
        const deadline = new Date(goal.deadline);
        const daysUntilDeadline = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        
        if (daysUntilDeadline < 0) {
          overdue++;
        } else if (daysUntilDeadline <= 7) {
          nearDeadline++;
        }
      }
    });

    const thisMonthCompleted = goals.filter(goal => 
      goal.status === 'completed' && 
      goal.completedAt && 
      new Date(goal.completedAt) >= startOfMonth
    ).length;

    const lastMonthCompleted = goals.filter(goal => 
      goal.status === 'completed' && 
      goal.completedAt && 
      new Date(goal.completedAt) >= startOfLastMonth && 
      new Date(goal.completedAt) <= endOfLastMonth
    ).length;

    const monthlyChange = calculatePercentageChange(lastMonthCompleted, thisMonthCompleted);

    return {
      totalGoals,
      activeGoals,
      completedGoals,
      completionRate,
      nearDeadline,
      overdue,
      thisMonthCompleted,
      lastMonthCompleted,
      monthlyChange
    };
  };

  const calculateGoalProgress = (goals: StoredGoal[], workouts: StoredWorkout[]): GoalProgress[] => {
    const now = new Date();
    
    return goals
      .filter(goal => goal.status === 'active')
      .map(goal => {
        let progress = 0;
        
        // Calculate progress based on goal type
        switch (goal.type) {
          case 'workout_frequency':
            const targetWorkouts = goal.targetValue;
            const period = goal.period || 'weekly';
            let startDate: Date;
            
            if (period === 'weekly') {
              startDate = new Date(now);
              startDate.setDate(now.getDate() - now.getDay());
            } else if (period === 'monthly') {
              startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            } else {
              startDate = new Date(goal.createdAt);
            }
            
            const periodWorkouts = workouts.filter(workout => 
              new Date(workout.date) >= startDate && new Date(workout.date) <= now
            );
            
            progress = Math.min((periodWorkouts.length / targetWorkouts) * 100, 100);
            break;
            
          case 'weight_loss':
          case 'weight_gain':
            // This would require weight measurements from BMI calculator
            progress = goal.currentValue ? Math.min((goal.currentValue / goal.targetValue) * 100, 100) : 0;
            break;
            
          case 'strength':
            // Calculate based on exercise performance improvements
            const exerciseName = goal.exerciseName;
            if (exerciseName) {
              const exerciseWorkouts = workouts.filter(workout =>
                workout.exercises.some(ex => ex.name.toLowerCase().includes(exerciseName.toLowerCase()))
              );
              
              if (exerciseWorkouts.length > 0) {
                const latestWorkout = exerciseWorkouts[exerciseWorkouts.length - 1];
                const exercise = latestWorkout.exercises.find(ex => 
                  ex.name.toLowerCase().includes(exerciseName.toLowerCase())
                );
                
                if (exercise && exercise.sets.length > 0) {
                  const maxWeight = Math.max(...exercise.sets.map(set => set.weight || 0));
                  progress = Math.min((maxWeight / goal.targetValue) * 100, 100);
                }
              }
            }
            break;
            
          case 'endurance':
            // Calculate based on cardio improvements
            const cardioWorkouts = workouts.filter(workout =>
              workout.exercises.some(ex => ex.type === 'cardio')
            );
            
            if (cardioWorkouts.length > 0) {
              const totalDuration = cardioWorkouts.reduce((sum, workout) => sum + workout.duration, 0);
              progress = Math.min((totalDuration / goal.targetValue) * 100, 100);
            }
            break;
            
          default:
            progress = goal.currentValue ? Math.min((goal.currentValue / goal.targetValue) * 100, 100) : 0;
        }
        
        const daysRemaining = goal.deadline ? 
          Math.ceil((new Date(goal.deadline).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : 
          Infinity;
        
        const isOverdue = daysRemaining < 0;
        const isNearDeadline = daysRemaining <= 7 && daysRemaining >= 0;
        
        return {
          goal,
          progress,
          daysRemaining,
          isOverdue,
          isNearDeadline
        };
      })
      .sort((a, b) => {
        // Sort by urgency: overdue first, then near deadline, then by progress
        if (a.isOverdue && !b.isOverdue) return -1;
        if (!a.isOverdue && b.isOverdue) return 1;
        if (a.isNearDeadline && !b.isNearDeadline) return -1;
        if (!a.isNearDeadline && b.isNearDeadline) return 1;
        return b.progress - a.progress;
      });
  };

  const handleGoalSaved = () => {
    loadGoalsData();
  };

  const getGoalTypeIcon = (type: string) => {
    switch (type) {
      case 'workout_frequency':
        return <Calendar className="h-4 w-4" />;
      case 'weight_loss':
      case 'weight_gain':
        return <Activity className="h-4 w-4" />;
      case 'strength':
        return <Dumbbell className="h-4 w-4" />;
      case 'endurance':
        return <Timer className="h-4 w-4" />;
      case 'calories':
        return <Flame className="h-4 w-4" />;
      default:
        return <Target className="h-4 w-4" />;
    }
  };

  const getGoalTypeColor = (type: string) => {
    switch (type) {
      case 'workout_frequency':
        return 'bg-blue-500';
      case 'weight_loss':
        return 'bg-red-500';
      case 'weight_gain':
        return 'bg-green-500';
      case 'strength':
        return 'bg-purple-500';
      case 'endurance':
        return 'bg-orange-500';
      case 'calories':
        return 'bg-yellow-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'destructive';
      case 'medium':
        return 'default';
      case 'low':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  const formatGoalType = (type: string) => {
    return type.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Goals</h1>
          <p className="text-muted-foreground">
            Set, track, and achieve your fitness goals
          </p>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Goals</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalGoals}</div>
            <p className="text-xs text-muted-foreground">
              {stats.activeGoals} active, {stats.completedGoals} completed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
            <Trophy className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatNumber(stats.completionRate)}%</div>
            <Progress value={stats.completionRate} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">This Month</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.thisMonthCompleted}</div>
            <p className={`text-xs ${getChangeColor(stats.monthlyChange)}`}>
              {stats.monthlyChange > 0 ? '+' : ''}{formatNumber(stats.monthlyChange)}% from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Urgent</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.overdue}</div>
            <p className="text-xs text-muted-foreground">
              {stats.nearDeadline} due this week
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="active">Active Goals</TabsTrigger>
          <TabsTrigger value="manage">Manage Goals</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          {/* Goal Progress Overview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Goal Progress Overview
              </CardTitle>
              <CardDescription>
                Track your progress towards active goals
              </CardDescription>
            </CardHeader>
            <CardContent>
              {goalProgress.length === 0 ? (
                <div className="text-center py-8">
                  <Target className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Active Goals</h3>
                  <p className="text-muted-foreground mb-4">
                    Set your first fitness goal to start tracking your progress
                  </p>
                  <Button onClick={() => setActiveTab('manage')}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Goal
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {goalProgress.slice(0, 5).map(({ goal, progress, daysRemaining, isOverdue, isNearDeadline }) => (
                    <div key={goal.id} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={`p-1 rounded-full ${getGoalTypeColor(goal.type)}`}>
                            {getGoalTypeIcon(goal.type)}
                          </div>
                          <div>
                            <h4 className="font-medium">{goal.title}</h4>
                            <p className="text-sm text-muted-foreground">
                              {formatGoalType(goal.type)} • {goal.targetValue} {goal.unit}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={getPriorityColor(goal.priority)}>
                            {goal.priority}
                          </Badge>
                          {isOverdue && (
                            <Badge variant="destructive">Overdue</Badge>
                          )}
                          {isNearDeadline && (
                            <Badge variant="secondary">Due Soon</Badge>
                          )}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-sm">
                          <span>{formatNumber(progress)}% complete</span>
                          {goal.deadline && (
                            <span className={isOverdue ? 'text-red-600' : isNearDeadline ? 'text-orange-600' : 'text-muted-foreground'}>
                              {isOverdue ? 
                                `${Math.abs(daysRemaining)} days overdue` : 
                                `${daysRemaining} days left`
                              }
                            </span>
                          )}
                        </div>
                        <Progress 
                          value={progress} 
                          className={`h-2 ${isOverdue ? 'bg-red-100' : isNearDeadline ? 'bg-orange-100' : ''}`}
                        />
                      </div>
                    </div>
                  ))}
                  {goalProgress.length > 5 && (
                    <Button 
                      variant="outline" 
                      onClick={() => setActiveTab('active')}
                      className="w-full"
                    >
                      View All {goalProgress.length} Active Goals
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Achievements */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-5 w-5" />
                Recent Achievements
              </CardTitle>
              <CardDescription>
                Goals completed in the last 30 days
              </CardDescription>
            </CardHeader>
            <CardContent>
              {(() => {
                const recentlyCompleted = goals.filter(goal => {
                  if (goal.status !== 'completed' || !goal.completedAt) return false;
                  const completedDate = new Date(goal.completedAt);
                  const thirtyDaysAgo = new Date();
                  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
                  return completedDate >= thirtyDaysAgo;
                }).sort((a, b) => new Date(b.completedAt!).getTime() - new Date(a.completedAt!).getTime());

                return recentlyCompleted.length === 0 ? (
                  <div className="text-center py-8">
                    <Trophy className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No Recent Achievements</h3>
                    <p className="text-muted-foreground">
                      Complete your active goals to see achievements here
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {recentlyCompleted.map(goal => (
                      <div key={goal.id} className="flex items-center gap-3 p-3 bg-green-50 dark:bg-green-950 rounded-lg">
                        <div className="p-2 bg-green-500 text-white rounded-full">
                          <CheckCircle className="h-4 w-4" />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-medium">{goal.title}</h4>
                          <p className="text-sm text-muted-foreground">
                            Completed on {formatDate(goal.completedAt!)}
                          </p>
                        </div>
                        <Badge variant="outline" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                          {formatGoalType(goal.type)}
                        </Badge>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="active" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Active Goals</CardTitle>
              <CardDescription>
                Monitor progress on your current fitness goals
              </CardDescription>
            </CardHeader>
            <CardContent>
              {goalProgress.length === 0 ? (
                <div className="text-center py-8">
                  <Target className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Active Goals</h3>
                  <p className="text-muted-foreground mb-4">
                    Create your first goal to start tracking progress
                  </p>
                  <Button onClick={() => setActiveTab('manage')}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Goal
                  </Button>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {goalProgress.map(({ goal, progress, daysRemaining, isOverdue, isNearDeadline }) => (
                    <Card key={goal.id} className={`${isOverdue ? 'border-red-200 dark:border-red-800' : isNearDeadline ? 'border-orange-200 dark:border-orange-800' : ''}`}>
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className={`p-1 rounded-full ${getGoalTypeColor(goal.type)}`}>
                              {getGoalTypeIcon(goal.type)}
                            </div>
                            <CardTitle className="text-lg">{goal.title}</CardTitle>
                          </div>
                          <Badge variant={getPriorityColor(goal.priority)}>
                            {goal.priority}
                          </Badge>
                        </div>
                        <CardDescription>{goal.description}</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span>Progress</span>
                            <span className="font-medium">{formatNumber(progress)}%</span>
                          </div>
                          <Progress value={progress} className="h-2" />
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="text-muted-foreground">Target</p>
                            <p className="font-medium">{goal.targetValue} {goal.unit}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Type</p>
                            <p className="font-medium">{formatGoalType(goal.type)}</p>
                          </div>
                        </div>
                        
                        {goal.deadline && (
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Deadline</span>
                            <span className={`font-medium ${isOverdue ? 'text-red-600' : isNearDeadline ? 'text-orange-600' : ''}`}>
                              {isOverdue ? 
                                `${Math.abs(daysRemaining)} days overdue` : 
                                `${daysRemaining} days left`
                              }
                            </span>
                          </div>
                        )}
                        
                        {(isOverdue || isNearDeadline) && (
                          <div className="flex gap-2">
                            {isOverdue && (
                              <Badge variant="destructive" className="text-xs">
                                <Clock className="h-3 w-3 mr-1" />
                                Overdue
                              </Badge>
                            )}
                            {isNearDeadline && (
                              <Badge variant="secondary" className="text-xs">
                                <Zap className="h-3 w-3 mr-1" />
                                Due Soon
                              </Badge>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="manage" className="space-y-4">
          <GoalTracker onGoalSaved={handleGoalSaved} />
        </TabsContent>
      </Tabs>
    </div>
  );
}