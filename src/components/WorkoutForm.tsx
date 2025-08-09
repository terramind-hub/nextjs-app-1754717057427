'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { storage, StoredWorkout, StoredExercise, StoredSet } from '@/lib/storage';
import { generateId, formatDateTime } from '@/lib/utils';
import { Plus, Trash2, Save, X } from 'lucide-react';

interface WorkoutFormProps {
  workout?: StoredWorkout;
  onSave?: (workout: StoredWorkout) => void;
  onCancel?: () => void;
}

export default function WorkoutForm({ workout, onSave, onCancel }: WorkoutFormProps) {
  const [formData, setFormData] = useState<Partial<StoredWorkout>>({
    id: workout?.id || generateId(),
    name: workout?.name || '',
    type: workout?.type || 'strength',
    date: workout?.date || new Date().toISOString().split('T')[0],
    duration: workout?.duration || 0,
    calories: workout?.calories || 0,
    notes: workout?.notes || '',
    exercises: workout?.exercises || []
  });

  const [currentExercise, setCurrentExercise] = useState<Partial<StoredExercise>>({
    id: generateId(),
    name: '',
    type: 'strength',
    sets: []
  });

  const [currentSet, setCurrentSet] = useState<Partial<StoredSet>>({
    reps: 0,
    weight: 0,
    duration: 0,
    distance: 0,
    restTime: 0
  });

  const exerciseTypes = [
    { value: 'strength', label: 'Strength Training' },
    { value: 'cardio', label: 'Cardio' },
    { value: 'flexibility', label: 'Flexibility' },
    { value: 'sports', label: 'Sports' },
    { value: 'other', label: 'Other' }
  ];

  const addSet = () => {
    if (!currentSet.reps && !currentSet.duration && !currentSet.distance) return;

    const newSet: StoredSet = {
      id: generateId(),
      reps: currentSet.reps || 0,
      weight: currentSet.weight || 0,
      duration: currentSet.duration || 0,
      distance: currentSet.distance || 0,
      restTime: currentSet.restTime || 0
    };

    setCurrentExercise(prev => ({
      ...prev,
      sets: [...(prev.sets || []), newSet]
    }));

    setCurrentSet({
      reps: 0,
      weight: 0,
      duration: 0,
      distance: 0,
      restTime: 0
    });
  };

  const removeSet = (setId: string) => {
    setCurrentExercise(prev => ({
      ...prev,
      sets: prev.sets?.filter(set => set.id !== setId) || []
    }));
  };

  const addExercise = () => {
    if (!currentExercise.name || !currentExercise.sets?.length) return;

    const newExercise: StoredExercise = {
      id: currentExercise.id || generateId(),
      name: currentExercise.name,
      type: currentExercise.type || 'strength',
      sets: currentExercise.sets
    };

    setFormData(prev => ({
      ...prev,
      exercises: [...(prev.exercises || []), newExercise]
    }));

    setCurrentExercise({
      id: generateId(),
      name: '',
      type: 'strength',
      sets: []
    });
  };

  const removeExercise = (exerciseId: string) => {
    setFormData(prev => ({
      ...prev,
      exercises: prev.exercises?.filter(exercise => exercise.id !== exerciseId) || []
    }));
  };

  const handleSave = () => {
    if (!formData.name || !formData.exercises?.length) return;

    const workoutToSave: StoredWorkout = {
      id: formData.id!,
      name: formData.name,
      type: formData.type!,
      date: formData.date!,
      duration: formData.duration || 0,
      calories: formData.calories || 0,
      notes: formData.notes || '',
      exercises: formData.exercises,
      createdAt: workout?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (workout) {
      storage.updateWorkout(workout.id, workoutToSave);
    } else {
      storage.addWorkout(workoutToSave);
    }

    onSave?.(workoutToSave);
  };

  const isCardioExercise = currentExercise.type === 'cardio';
  const isFlexibilityExercise = currentExercise.type === 'flexibility';

  return (
    <div className="space-y-6">
      {/* Workout Details */}
      <Card>
        <CardHeader>
          <CardTitle>Workout Details</CardTitle>
          <CardDescription>
            {workout ? 'Edit workout information' : 'Add a new workout'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="workout-name">Workout Name</Label>
              <Input
                id="workout-name"
                placeholder="e.g., Morning Run, Chest & Triceps"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="workout-type">Workout Type</Label>
              <Select
                value={formData.type}
                onValueChange={(value) => setFormData(prev => ({ ...prev, type: value as any }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select workout type" />
                </SelectTrigger>
                <SelectContent>
                  {exerciseTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="workout-date">Date</Label>
              <Input
                id="workout-date"
                type="date"
                value={formData.date}
                onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="workout-duration">Duration (minutes)</Label>
              <Input
                id="workout-duration"
                type="number"
                placeholder="0"
                value={formData.duration || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, duration: parseInt(e.target.value) || 0 }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="workout-calories">Calories Burned</Label>
              <Input
                id="workout-calories"
                type="number"
                placeholder="0"
                value={formData.calories || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, calories: parseInt(e.target.value) || 0 }))}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="workout-notes">Notes (optional)</Label>
            <Textarea
              id="workout-notes"
              placeholder="Add any notes about your workout..."
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
            />
          </div>
        </CardContent>
      </Card>

      {/* Add Exercise */}
      <Card>
        <CardHeader>
          <CardTitle>Add Exercise</CardTitle>
          <CardDescription>
            Add exercises to your workout
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="exercise-name">Exercise Name</Label>
              <Input
                id="exercise-name"
                placeholder="e.g., Bench Press, Running"
                value={currentExercise.name}
                onChange={(e) => setCurrentExercise(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="exercise-type">Exercise Type</Label>
              <Select
                value={currentExercise.type}
                onValueChange={(value) => setCurrentExercise(prev => ({ ...prev, type: value as any }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select exercise type" />
                </SelectTrigger>
                <SelectContent>
                  {exerciseTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Add Set */}
          <div className="border rounded-lg p-4 space-y-4">
            <h4 className="font-medium">Add Set</h4>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {!isCardioExercise && !isFlexibilityExercise && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="set-reps">Reps</Label>
                    <Input
                      id="set-reps"
                      type="number"
                      placeholder="0"
                      value={currentSet.reps || ''}
                      onChange={(e) => setCurrentSet(prev => ({ ...prev, reps: parseInt(e.target.value) || 0 }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="set-weight">Weight (lbs)</Label>
                    <Input
                      id="set-weight"
                      type="number"
                      step="0.5"
                      placeholder="0"
                      value={currentSet.weight || ''}
                      onChange={(e) => setCurrentSet(prev => ({ ...prev, weight: parseFloat(e.target.value) || 0 }))}
                    />
                  </div>
                </>
              )}
              
              {(isCardioExercise || isFlexibilityExercise) && (
                <div className="space-y-2">
                  <Label htmlFor="set-duration">Duration (min)</Label>
                  <Input
                    id="set-duration"
                    type="number"
                    placeholder="0"
                    value={currentSet.duration || ''}
                    onChange={(e) => setCurrentSet(prev => ({ ...prev, duration: parseInt(e.target.value) || 0 }))}
                  />
                </div>
              )}

              {isCardioExercise && (
                <div className="space-y-2">
                  <Label htmlFor="set-distance">Distance (miles)</Label>
                  <Input
                    id="set-distance"
                    type="number"
                    step="0.1"
                    placeholder="0"
                    value={currentSet.distance || ''}
                    onChange={(e) => setCurrentSet(prev => ({ ...prev, distance: parseFloat(e.target.value) || 0 }))}
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="set-rest">Rest (sec)</Label>
                <Input
                  id="set-rest"
                  type="number"
                  placeholder="0"
                  value={currentSet.restTime || ''}
                  onChange={(e) => setCurrentSet(prev => ({ ...prev, restTime: parseInt(e.target.value) || 0 }))}
                />
              </div>

              <div className="flex items-end">
                <Button onClick={addSet} size="sm" className="w-full">
                  <Plus className="h-4 w-4 mr-1" />
                  Add Set
                </Button>
              </div>
            </div>

            {/* Current Exercise Sets */}
            {currentExercise.sets && currentExercise.sets.length > 0 && (
              <div className="space-y-2">
                <h5 className="font-medium text-sm">Sets for {currentExercise.name}</h5>
                <div className="space-y-2">
                  {currentExercise.sets.map((set, index) => (
                    <div key={set.id} className="flex items-center justify-between bg-muted p-2 rounded">
                      <div className="flex items-center gap-4 text-sm">
                        <Badge variant="outline">Set {index + 1}</Badge>
                        {!isCardioExercise && !isFlexibilityExercise && (
                          <>
                            <span>{set.reps} reps</span>
                            {set.weight > 0 && <span>{set.weight} lbs</span>}
                          </>
                        )}
                        {(isCardioExercise || isFlexibilityExercise) && set.duration > 0 && (
                          <span>{set.duration} min</span>
                        )}
                        {isCardioExercise && set.distance > 0 && (
                          <span>{set.distance} miles</span>
                        )}
                        {set.restTime > 0 && <span>{set.restTime}s rest</span>}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeSet(set.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Button 
            onClick={addExercise} 
            disabled={!currentExercise.name || !currentExercise.sets?.length}
            className="w-full"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Exercise to Workout
          </Button>
        </CardContent>
      </Card>

      {/* Current Workout Exercises */}
      {formData.exercises && formData.exercises.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Workout Exercises</CardTitle>
            <CardDescription>
              {formData.exercises.length} exercise{formData.exercises.length !== 1 ? 's' : ''} added
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {formData.exercises.map((exercise, exerciseIndex) => (
              <div key={exercise.id} className="border rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">{exercise.name}</h4>
                    <Badge variant="secondary" className="text-xs">
                      {exerciseTypes.find(t => t.value === exercise.type)?.label}
                    </Badge>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeExercise(exercise.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                
                <div className="space-y-2">
                  {exercise.sets.map((set, setIndex) => (
                    <div key={set.id} className="flex items-center gap-4 text-sm bg-muted p-2 rounded">
                      <Badge variant="outline" className="text-xs">
                        Set {setIndex + 1}
                      </Badge>
                      {exercise.type !== 'cardio' && exercise.type !== 'flexibility' && (
                        <>
                          <span>{set.reps} reps</span>
                          {set.weight > 0 && <span>{set.weight} lbs</span>}
                        </>
                      )}
                      {(exercise.type === 'cardio' || exercise.type === 'flexibility') && set.duration > 0 && (
                        <span>{set.duration} min</span>
                      )}
                      {exercise.type === 'cardio' && set.distance > 0 && (
                        <span>{set.distance} miles</span>
                      )}
                      {set.restTime > 0 && <span>{set.restTime}s rest</span>}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Action Buttons */}
      <div className="flex gap-4">
        <Button 
          onClick={handleSave}
          disabled={!formData.name || !formData.exercises?.length}
          className="flex-1"
        >
          <Save className="h-4 w-4 mr-2" />
          {workout ? 'Update Workout' : 'Save Workout'}
        </Button>
        {onCancel && (
          <Button variant="outline" onClick={onCancel}>
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
        )}
      </div>
    </div>
  );
}