'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { storage, StoredWorkout } from '@/lib/storage';
import { formatDate, formatDuration, formatNumber } from '@/lib/utils';
import { Calendar, Clock, Flame, Search, Filter, Trash2, Edit, Activity } from 'lucide-react';

interface WorkoutHistoryProps {
  onEditWorkout?: (workout: StoredWorkout) => void;
}

export default function WorkoutHistory({ onEditWorkout }: WorkoutHistoryProps) {
  const [workouts, setWorkouts] = useState<StoredWorkout[]>([]);
  const [filteredWorkouts, setFilteredWorkouts] = useState<StoredWorkout[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date' | 'duration' | 'calories'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    loadWorkouts();
  }, []);

  useEffect(() => {
    filterAndSortWorkouts();
  }, [workouts, searchTerm, filterType, sortBy, sortOrder]);

  const loadWorkouts = () => {
    const allWorkouts = storage.getWorkouts();
    setWorkouts(allWorkouts);
  };

  const filterAndSortWorkouts = () => {
    let filtered = [...workouts];

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(workout =>
        workout.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        workout.exercises.some(exercise =>
          exercise.name.toLowerCase().includes(searchTerm.toLowerCase())
        )
      );
    }

    // Apply type filter
    if (filterType !== 'all') {
      filtered = filtered.filter(workout =>
        workout.exercises.some(exercise => exercise.type === filterType)
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue: number;
      let bValue: number;

      switch (sortBy) {
        case 'date':
          aValue = new Date(a.date).getTime();
          bValue = new Date(b.date).getTime();
          break;
        case 'duration':
          aValue = a.duration;
          bValue = b.duration;
          break;
        case 'calories':
          aValue = a.caloriesBurned;
          bValue = b.caloriesBurned;
          break;
        default:
          aValue = new Date(a.date).getTime();
          bValue = new Date(b.date).getTime();
      }

      return sortOrder === 'asc' ? aValue - bValue : bValue - aValue;
    });

    setFilteredWorkouts(filtered);
  };

  const handleDeleteWorkout = (workoutId: string) => {
    if (confirm('Are you sure you want to delete this workout?')) {
      storage.deleteWorkout(workoutId);
      loadWorkouts();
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
      case 'sports':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
    }
  };

  const getUniqueExerciseTypes = (workout: StoredWorkout) => {
    const types = [...new Set(workout.exercises.map(ex => ex.type))];
    return types;
  };

  const getTotalSets = (workout: StoredWorkout) => {
    return workout.exercises.reduce((total, exercise) => total + exercise.sets.length, 0);
  };

  const getTotalReps = (workout: StoredWorkout) => {
    return workout.exercises.reduce((total, exercise) => 
      total + exercise.sets.reduce((setTotal, set) => setTotal + (set.reps || 0), 0), 0
    );
  };

  const getTotalWeight = (workout: StoredWorkout) => {
    return workout.exercises.reduce((total, exercise) => 
      total + exercise.sets.reduce((setTotal, set) => setTotal + (set.weight || 0), 0), 0
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold">Workout History</h2>
          <p className="text-muted-foreground">
            {filteredWorkouts.length} workout{filteredWorkouts.length !== 1 ? 's' : ''} found
          </p>
        </div>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters & Search
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search workouts..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Type Filter */}
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="strength">Strength</SelectItem>
                <SelectItem value="cardio">Cardio</SelectItem>
                <SelectItem value="flexibility">Flexibility</SelectItem>
                <SelectItem value="sports">Sports</SelectItem>
              </SelectContent>
            </Select>

            {/* Sort By */}
            <Select value={sortBy} onValueChange={(value: 'date' | 'duration' | 'calories') => setSortBy(value)}>
              <SelectTrigger>
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date">Date</SelectItem>
                <SelectItem value="duration">Duration</SelectItem>
                <SelectItem value="calories">Calories</SelectItem>
              </SelectContent>
            </Select>

            {/* Sort Order */}
            <Select value={sortOrder} onValueChange={(value: 'asc' | 'desc') => setSortOrder(value)}>
              <SelectTrigger>
                <SelectValue placeholder="Sort order" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="desc">Newest First</SelectItem>
                <SelectItem value="asc">Oldest First</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Workout List */}
      {filteredWorkouts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Activity className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No workouts found</h3>
            <p className="text-muted-foreground text-center">
              {workouts.length === 0 
                ? "Start tracking your workouts to see them here."
                : "Try adjusting your search or filter criteria."
              }
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredWorkouts.map((workout) => (
            <Card key={workout.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <CardTitle className="text-lg">{workout.name}</CardTitle>
                    <CardDescription className="flex items-center gap-4 text-sm">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        {formatDate(workout.date)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        {formatDuration(workout.duration)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Flame className="h-4 w-4" />
                        {formatNumber(workout.caloriesBurned)} cal
                      </span>
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    {onEditWorkout && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onEditWorkout(workout)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteWorkout(workout.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Exercise Types */}
                <div className="flex flex-wrap gap-2">
                  {getUniqueExerciseTypes(workout).map((type) => (
                    <Badge key={type} className={getWorkoutTypeColor(type)}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </Badge>
                  ))}
                </div>

                {/* Workout Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div className="text-center p-2 bg-muted rounded-lg">
                    <div className="font-semibold">{workout.exercises.length}</div>
                    <div className="text-muted-foreground">Exercises</div>
                  </div>
                  <div className="text-center p-2 bg-muted rounded-lg">
                    <div className="font-semibold">{getTotalSets(workout)}</div>
                    <div className="text-muted-foreground">Sets</div>
                  </div>
                  <div className="text-center p-2 bg-muted rounded-lg">
                    <div className="font-semibold">{formatNumber(getTotalReps(workout))}</div>
                    <div className="text-muted-foreground">Reps</div>
                  </div>
                  <div className="text-center p-2 bg-muted rounded-lg">
                    <div className="font-semibold">{formatNumber(getTotalWeight(workout))} lbs</div>
                    <div className="text-muted-foreground">Total Weight</div>
                  </div>
                </div>

                {/* Exercise List */}
                <div className="space-y-2">
                  <h4 className="font-medium text-sm text-muted-foreground">Exercises:</h4>
                  <div className="space-y-1">
                    {workout.exercises.map((exercise, index) => (
                      <div key={index} className="flex justify-between items-center text-sm p-2 bg-muted/50 rounded">
                        <span className="font-medium">{exercise.name}</span>
                        <span className="text-muted-foreground">
                          {exercise.sets.length} set{exercise.sets.length !== 1 ? 's' : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Notes */}
                {workout.notes && (
                  <div className="space-y-1">
                    <h4 className="font-medium text-sm text-muted-foreground">Notes:</h4>
                    <p className="text-sm p-2 bg-muted/50 rounded">{workout.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}