// Core fitness tracking types and interfaces

// Base types
export type ExerciseType = 'strength' | 'cardio' | 'flexibility' | 'sports' | 'other';
export type GoalType = 'weight_loss' | 'muscle_gain' | 'endurance' | 'strength' | 'flexibility' | 'general_fitness' | 'custom';
export type GoalPriority = 'low' | 'medium' | 'high';
export type GoalStatus = 'active' | 'completed' | 'paused' | 'cancelled';
export type WeightUnit = 'kg' | 'lbs';
export type HeightUnit = 'cm' | 'ft';
export type DistanceUnit = 'km' | 'miles';
export type FitnessLevel = 'beginner' | 'intermediate' | 'advanced' | 'expert';
export type Gender = 'male' | 'female' | 'other' | 'prefer_not_to_say';
export type ActivityLevel = 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active' | 'extremely_active';

// Exercise and workout types
export interface Exercise {
  id: string;
  name: string;
  type: ExerciseType;
  muscleGroups: string[];
  equipment?: string[];
  instructions?: string;
  tips?: string;
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
}

export interface Set {
  id: string;
  reps?: number;
  weight?: number;
  duration?: number; // in seconds
  distance?: number; // in meters/km
  restTime?: number; // in seconds
  notes?: string;
  completed: boolean;
}

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  exerciseName: string;
  exerciseType: ExerciseType;
  sets: Set[];
  notes?: string;
  targetMuscleGroups?: string[];
}

export interface Workout {
  id: string;
  name: string;
  date: string; // ISO date string
  startTime?: string; // ISO datetime string
  endTime?: string; // ISO datetime string
  duration?: number; // in minutes
  exercises: WorkoutExercise[];
  notes?: string;
  caloriesBurned?: number;
  difficulty?: 'easy' | 'moderate' | 'hard' | 'extreme';
  tags?: string[];
  location?: string;
  weather?: string;
  mood?: 'great' | 'good' | 'okay' | 'tired' | 'unmotivated';
  createdAt: string;
  updatedAt: string;
}

// Goal tracking types
export interface Goal {
  id: string;
  title: string;
  description?: string;
  type: GoalType;
  priority: GoalPriority;
  status: GoalStatus;
  targetValue: number;
  currentValue: number;
  unit: string;
  startDate: string; // ISO date string
  targetDate: string; // ISO date string
  completedDate?: string; // ISO date string
  milestones?: Milestone[];
  notes?: string;
  isPublic?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Milestone {
  id: string;
  title: string;
  description?: string;
  targetValue: number;
  targetDate: string;
  completed: boolean;
  completedDate?: string;
  reward?: string;
}

// Progress tracking types
export interface ProgressEntry {
  id: string;
  date: string; // ISO date string
  metric: string;
  value: number;
  unit: string;
  notes?: string;
  goalId?: string;
}

export interface BodyMeasurement {
  id: string;
  date: string; // ISO date string
  weight?: number;
  height?: number;
  bodyFat?: number;
  muscleMass?: number;
  bmi?: number;
  chest?: number;
  waist?: number;
  hips?: number;
  biceps?: number;
  thighs?: number;
  neck?: number;
  shoulders?: number;
  forearms?: number;
  calves?: number;
  notes?: string;
  photos?: string[]; // URLs or base64 strings
}

// User profile types
export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  dateOfBirth?: string; // ISO date string
  gender?: Gender;
  height?: number;
  heightUnit: HeightUnit;
  weightUnit: WeightUnit;
  distanceUnit: DistanceUnit;
  fitnessLevel: FitnessLevel;
  activityLevel: ActivityLevel;
  fitnessGoals?: string[];
  medicalConditions?: string[];
  injuries?: string[];
  allergies?: string[];
  medications?: string[];
  emergencyContact?: {
    name: string;
    phone: string;
    relationship: string;
  };
  preferences?: {
    workoutReminders: boolean;
    goalReminders: boolean;
    progressReports: boolean;
    socialSharing: boolean;
    dataExport: boolean;
  };
  avatar?: string; // URL or base64 string
  bio?: string;
  location?: string;
  timezone?: string;
  joinDate: string; // ISO date string
  lastActiveDate?: string; // ISO date string
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// Settings and preferences
export interface AppSettings {
  id: string;
  userId: string;
  theme: 'light' | 'dark' | 'system';
  language: string;
  units: {
    weight: WeightUnit;
    height: HeightUnit;
    distance: DistanceUnit;
    temperature: 'celsius' | 'fahrenheit';
  };
  notifications: {
    workoutReminders: boolean;
    goalDeadlines: boolean;
    progressMilestones: boolean;
    weeklyReports: boolean;
    monthlyReports: boolean;
    socialUpdates: boolean;
    systemUpdates: boolean;
  };
  privacy: {
    profileVisibility: 'public' | 'friends' | 'private';
    workoutVisibility: 'public' | 'friends' | 'private';
    goalVisibility: 'public' | 'friends' | 'private';
    allowDataExport: boolean;
    allowDataSharing: boolean;
  };
  workout: {
    defaultRestTime: number; // in seconds
    autoStartTimer: boolean;
    showProgressPhotos: boolean;
    trackLocation: boolean;
    trackWeather: boolean;
    trackMood: boolean;
  };
  backup: {
    autoBackup: boolean;
    backupFrequency: 'daily' | 'weekly' | 'monthly';
    cloudSync: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

// Statistics and analytics types
export interface WorkoutStats {
  totalWorkouts: number;
  totalDuration: number; // in minutes
  totalCalories: number;
  averageWorkoutDuration: number; // in minutes
  averageCaloriesPerWorkout: number;
  currentStreak: number; // days
  longestStreak: number; // days
  workoutsByType: Record<ExerciseType, number>;
  workoutsByMonth: Record<string, number>;
  favoriteExercises: Array<{
    name: string;
    count: number;
    type: ExerciseType;
  }>;
  personalRecords: Array<{
    exerciseName: string;
    type: 'weight' | 'reps' | 'duration' | 'distance';
    value: number;
    unit: string;
    date: string;
  }>;
}

export interface GoalStats {
  totalGoals: number;
  activeGoals: number;
  completedGoals: number;
  completionRate: number; // percentage
  averageCompletionTime: number; // in days
  goalsByType: Record<GoalType, number>;
  goalsByPriority: Record<GoalPriority, number>;
  upcomingDeadlines: Array<{
    goalId: string;
    title: string;
    daysRemaining: number;
  }>;
}

export interface ProgressStats {
  weightChange: {
    current: number;
    previous: number;
    change: number;
    changePercentage: number;
    period: string;
  };
  strengthProgress: Array<{
    exerciseName: string;
    improvement: number;
    unit: string;
    period: string;
  }>;
  enduranceProgress: Array<{
    exerciseName: string;
    improvement: number;
    unit: string;
    period: string;
  }>;
  consistencyScore: number; // percentage
  weeklyActivity: Array<{
    week: string;
    workouts: number;
    duration: number;
    calories: number;
  }>;
}

// Chart and visualization types
export interface ChartDataPoint {
  date: string;
  value: number;
  label?: string;
  color?: string;
}

export interface ChartConfig {
  type: 'line' | 'bar' | 'area' | 'pie' | 'doughnut';
  title: string;
  xAxisLabel?: string;
  yAxisLabel?: string;
  unit?: string;
  color?: string;
  showGrid?: boolean;
  showLegend?: boolean;
  showTooltip?: boolean;
}

// API and data transfer types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp: string;
}

export interface PaginatedResponse<T = any> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface FilterOptions {
  dateFrom?: string;
  dateTo?: string;
  exerciseType?: ExerciseType;
  goalType?: GoalType;
  status?: GoalStatus;
  priority?: GoalPriority;
  searchTerm?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

// Form and validation types
export interface ValidationError {
  field: string;
  message: string;
  code?: string;
}

export interface FormState<T = any> {
  data: T;
  errors: ValidationError[];
  isValid: boolean;
  isSubmitting: boolean;
  isDirty: boolean;
}

// Export utility types
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>;

export type OptionalFields<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

// Commonly used type combinations
export type WorkoutWithStats = Workout & {
  totalSets: number;
  totalReps: number;
  totalWeight: number;
  averageRestTime: number;
  exerciseTypes: ExerciseType[];
};

export type GoalWithProgress = Goal & {
  progressPercentage: number;
  daysRemaining: number;
  isOverdue: boolean;
  recentProgress: ProgressEntry[];
};

export type ExerciseWithHistory = Exercise & {
  lastPerformed?: string;
  personalBest?: {
    weight?: number;
    reps?: number;
    duration?: number;
    distance?: number;
  };
  totalSessions: number;
  averagePerformance: {
    weight?: number;
    reps?: number;
    duration?: number;
    distance?: number;
  };
};