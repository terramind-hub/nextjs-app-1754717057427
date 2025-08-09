'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { storage, StoredGoal } from '@/lib/storage';
import { generateId, formatDate, formatNumber } from '@/lib/utils';
import { Target, Plus, Edit, Trash2, Calendar, TrendingUp, CheckCircle, Clock, Trophy, Zap } from 'lucide-react';

interface GoalTrackerProps {
  onGoalUpdate?: () => void;
}

export default function GoalTracker({ onGoalUpdate }: GoalTrackerProps) {
  const [goals, setGoals] = useState<StoredGoal[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState<StoredGoal | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: 'weight_loss' as StoredGoal['type'],
    targetValue: '',
    currentValue: '',
    unit: '',
    targetDate: '',
    priority: 'medium' as StoredGoal['priority']
  });

  useEffect(() => {
    loadGoals();
  }, []);

  const loadGoals = () => {
    const storedGoals = storage.getGoals();
    setGoals(storedGoals);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      type: 'weight_loss',
      targetValue: '',
      currentValue: '',
      unit: '',
      targetDate: '',
      priority: 'medium'
    });
    setEditingGoal(null);
    setShowForm(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title || !formData.targetValue || !formData.targetDate) {
      return;
    }

    const goalData: Omit<StoredGoal, 'id' | 'createdAt' | 'updatedAt'> = {
      title: formData.title,
      description: formData.description,
      type: formData.type,
      targetValue: parseFloat(formData.targetValue),
      currentValue: parseFloat(formData.currentValue) || 0,
      unit: formData.unit,
      targetDate: formData.targetDate,
      priority: formData.priority,
      status: 'active'
    };

    if (editingGoal) {
      storage.updateGoal(editingGoal.id, goalData);
    } else {
      storage.addGoal(goalData);
    }

    loadGoals();
    resetForm();
    onGoalUpdate?.();
  };

  const handleEdit = (goal: StoredGoal) => {
    setFormData({
      title: goal.title,
      description: goal.description,
      type: goal.type,
      targetValue: goal.targetValue.toString(),
      currentValue: goal.currentValue.toString(),
      unit: goal.unit,
      targetDate: goal.targetDate,
      priority: goal.priority
    });
    setEditingGoal(goal);
    setShowForm(true);
  };

  const handleDelete = (goalId: string) => {
    if (confirm('Are you sure you want to delete this goal?')) {
      storage.deleteGoal(goalId);
      loadGoals();
      onGoalUpdate?.();
    }
  };

  const updateGoalProgress = (goalId: string, newValue: number) => {
    const goal = goals.find(g => g.id === goalId);
    if (goal) {
      storage.updateGoal(goalId, { currentValue: newValue });
      loadGoals();
      onGoalUpdate?.();
    }
  };

  const markGoalComplete = (goalId: string) => {
    storage.updateGoal(goalId, { status: 'completed' });
    loadGoals();
    onGoalUpdate?.();
  };

  const getGoalProgress = (goal: StoredGoal): number => {
    if (goal.targetValue === 0) return 0;
    
    // For weight loss goals, progress is calculated differently
    if (goal.type === 'weight_loss') {
      const progress = Math.min(100, (goal.currentValue / goal.targetValue) * 100);
      return Math.max(0, progress);
    }
    
    // For other goals, current value should approach target value
    const progress = Math.min(100, (goal.currentValue / goal.targetValue) * 100);
    return Math.max(0, progress);
  };

  const getGoalTypeIcon = (type: StoredGoal['type']) => {
    switch (type) {
      case 'weight_loss':
        return <TrendingUp className="h-4 w-4" />;
      case 'muscle_gain':
        return <Zap className="h-4 w-4" />;
      case 'endurance':
        return <Clock className="h-4 w-4" />;
      case 'strength':
        return <Trophy className="h-4 w-4" />;
      default:
        return <Target className="h-4 w-4" />;
    }
  };

  const getGoalTypeColor = (type: StoredGoal['type']) => {
    switch (type) {
      case 'weight_loss':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'muscle_gain':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'endurance':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'strength':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const getPriorityColor = (priority: StoredGoal['priority']) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'low':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const getDaysRemaining = (targetDate: string): number => {
    const target = new Date(targetDate);
    const today = new Date();
    const diffTime = target.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const goalTypes = [
    { value: 'weight_loss', label: 'Weight Loss' },
    { value: 'muscle_gain', label: 'Muscle Gain' },
    { value: 'endurance', label: 'Endurance' },
    { value: 'strength', label: 'Strength' },
    { value: 'other', label: 'Other' }
  ];

  const priorities = [
    { value: 'high', label: 'High' },
    { value: 'medium', label: 'Medium' },
    { value: 'low', label: 'Low' }
  ];

  const activeGoals = goals.filter(goal => goal.status === 'active');
  const completedGoals = goals.filter(goal => goal.status === 'completed');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Goals</h2>
          <p className="text-muted-foreground">
            Set and track your fitness goals
          </p>
        </div>
        <Button onClick={() => setShowForm(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Add Goal
        </Button>
      </div>

      {/* Goal Form */}
      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              {editingGoal ? 'Edit Goal' : 'Add New Goal'}
            </CardTitle>
            <CardDescription>
              {editingGoal ? 'Update your goal details' : 'Create a new fitness goal to track your progress'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Goal Title</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g., Lose 10 pounds"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="type">Goal Type</Label>
                  <Select value={formData.type} onValueChange={(value: StoredGoal['type']) => setFormData({ ...formData, type: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select goal type" />
                    </SelectTrigger>
                    <SelectContent>
                      {goalTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe your goal and motivation..."
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="targetValue">Target Value</Label>
                  <Input
                    id="targetValue"
                    type="number"
                    step="0.1"
                    value={formData.targetValue}
                    onChange={(e) => setFormData({ ...formData, targetValue: e.target.value })}
                    placeholder="e.g., 10"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="currentValue">Current Value</Label>
                  <Input
                    id="currentValue"
                    type="number"
                    step="0.1"
                    value={formData.currentValue}
                    onChange={(e) => setFormData({ ...formData, currentValue: e.target.value })}
                    placeholder="e.g., 2"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="unit">Unit</Label>
                  <Input
                    id="unit"
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    placeholder="e.g., lbs, kg, reps"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="targetDate">Target Date</Label>
                  <Input
                    id="targetDate"
                    type="date"
                    value={formData.targetDate}
                    onChange={(e) => setFormData({ ...formData, targetDate: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="priority">Priority</Label>
                  <Select value={formData.priority} onValueChange={(value: StoredGoal['priority']) => setFormData({ ...formData, priority: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                      {priorities.map((priority) => (
                        <SelectItem key={priority.value} value={priority.value}>
                          {priority.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <Button type="submit">
                  {editingGoal ? 'Update Goal' : 'Create Goal'}
                </Button>
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Active Goals */}
      {activeGoals.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Active Goals ({activeGoals.length})</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeGoals.map((goal) => {
              const progress = getGoalProgress(goal);
              const daysRemaining = getDaysRemaining(goal.targetDate);
              const isOverdue = daysRemaining < 0;
              const isNearDeadline = daysRemaining <= 7 && daysRemaining >= 0;

              return (
                <Card key={goal.id} className="relative">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <CardTitle className="text-lg flex items-center gap-2">
                          {getGoalTypeIcon(goal.type)}
                          {goal.title}
                        </CardTitle>
                        <div className="flex gap-2">
                          <Badge className={getGoalTypeColor(goal.type)}>
                            {goalTypes.find(t => t.value === goal.type)?.label}
                          </Badge>
                          <Badge className={getPriorityColor(goal.priority)}>
                            {goal.priority}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(goal)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(goal.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {goal.description && (
                      <p className="text-sm text-muted-foreground">{goal.description}</p>
                    )}

                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Progress</span>
                        <span className="font-medium">
                          {formatNumber(goal.currentValue)} / {formatNumber(goal.targetValue)} {goal.unit}
                        </span>
                      </div>
                      <Progress value={progress} className="h-2" />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>{Math.round(progress)}% complete</span>
                        <span>
                          {isOverdue ? (
                            <span className="text-red-600 font-medium">
                              {Math.abs(daysRemaining)} days overdue
                            </span>
                          ) : isNearDeadline ? (
                            <span className="text-yellow-600 font-medium">
                              {daysRemaining} days left
                            </span>
                          ) : (
                            <span>{daysRemaining} days left</span>
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      <span>Target: {formatDate(goal.targetDate)}</span>
                    </div>

                    <div className="flex gap-2">
                      <div className="flex-1">
                        <Input
                          type="number"
                          step="0.1"
                          placeholder="Update progress"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              const value = parseFloat((e.target as HTMLInputElement).value);
                              if (!isNaN(value)) {
                                updateGoalProgress(goal.id, value);
                                (e.target as HTMLInputElement).value = '';
                              }
                            }
                          }}
                        />
                      </div>
                      {progress >= 100 && (
                        <Button
                          size="sm"
                          onClick={() => markGoalComplete(goal.id)}
                          className="gap-1"
                        >
                          <CheckCircle className="h-4 w-4" />
                          Complete
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Completed Goals */}
      {completedGoals.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Completed Goals ({completedGoals.length})</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {completedGoals.map((goal) => (
              <Card key={goal.id} className="opacity-75">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <CheckCircle className="h-5 w-5 text-green-600" />
                        {goal.title}
                      </CardTitle>
                      <div className="flex gap-2">
                        <Badge className={getGoalTypeColor(goal.type)}>
                          {goalTypes.find(t => t.value === goal.type)?.label}
                        </Badge>
                        <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                          Completed
                        </Badge>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(goal.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  {goal.description && (
                    <p className="text-sm text-muted-foreground">{goal.description}</p>
                  )}
                  <div className="flex justify-between text-sm">
                    <span>Final Result:</span>
                    <span className="font-medium">
                      {formatNumber(goal.currentValue)} / {formatNumber(goal.targetValue)} {goal.unit}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>Target: {formatDate(goal.targetDate)}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {goals.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Target className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No goals yet</h3>
            <p className="text-muted-foreground text-center mb-4">
              Start by creating your first fitness goal to track your progress
            </p>
            <Button onClick={() => setShowForm(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              Create Your First Goal
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}