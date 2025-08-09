import { generateId } from './utils';

// Storage keys
const STORAGE_KEYS = {
  WORKOUTS: 'fitness-tracker-workouts',
  GOALS: 'fitness-tracker-goals',
  PROFILE: 'fitness-tracker-profile',
  MEASUREMENTS: 'fitness-tracker-measurements',
  SETTINGS: 'fitness-tracker-settings',
} as const;

// Types for storage
export interface StoredWorkout {
  id: string;
  name: string;
  type: 'cardio' | 'strength' | 'flexibility' | 'sports';
  date: string;
  duration: number; // in minutes
  exercises: StoredExercise[];
  notes?: string;
  caloriesBurned?: number;
}

export interface StoredExercise {
  id: string;
  name: string;
  type: 'cardio' | 'strength' | 'flexibility';
  sets?: StoredSet[];
  duration?: number; // for cardio/flexibility
  distance?: number; // for cardio
  calories?: number;
  notes?: string;
}

export interface StoredSet {
  id: string;
  reps?: number;
  weight?: number; // in kg
  duration?: number; // in seconds for time-based exercises
  restTime?: number; // in seconds
}

export interface StoredGoal {
  id: string;
  title: string;
  description: string;
  type: 'weight_loss' | 'weight_gain' | 'muscle_gain' | 'endurance' | 'strength' | 'custom';
  targetValue: number;
  currentValue: number;
  unit: string;
  targetDate: string;
  createdAt: string;
  isCompleted: boolean;
  priority: 'low' | 'medium' | 'high';
}

export interface StoredProfile {
  name: string;
  age?: number;
  gender?: 'male' | 'female' | 'other';
  height?: number; // in cm
  weight?: number; // in kg
  activityLevel?: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active' | 'extremely_active';
  fitnessGoals?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface StoredMeasurement {
  id: string;
  date: string;
  weight?: number; // in kg
  bodyFat?: number; // percentage
  muscleMass?: number; // in kg
  measurements?: {
    chest?: number; // in cm
    waist?: number;
    hips?: number;
    biceps?: number;
    thighs?: number;
    neck?: number;
  };
  notes?: string;
}

export interface StoredSettings {
  theme: 'light' | 'dark' | 'system';
  units: {
    weight: 'kg' | 'lbs';
    height: 'cm' | 'ft';
    distance: 'km' | 'miles';
  };
  notifications: {
    workoutReminders: boolean;
    goalDeadlines: boolean;
    achievements: boolean;
  };
  privacy: {
    shareProgress: boolean;
    publicProfile: boolean;
  };
}

// Storage utility functions
export const storage = {
  // Generic storage functions
  get: <T>(key: string): T | null => {
    if (typeof window === 'undefined') return null;
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    } catch (error) {
      console.error(`Error getting ${key} from storage:`, error);
      return null;
    }
  },

  set: <T>(key: string, value: T): void => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`Error setting ${key} in storage:`, error);
    }
  },

  remove: (key: string): void => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error(`Error removing ${key} from storage:`, error);
    }
  },

  clear: (): void => {
    if (typeof window === 'undefined') return;
    try {
      Object.values(STORAGE_KEYS).forEach(key => {
        localStorage.removeItem(key);
      });
    } catch (error) {
      console.error('Error clearing storage:', error);
    }
  },

  // Workout-specific functions
  getWorkouts: (): StoredWorkout[] => {
    return storage.get<StoredWorkout[]>(STORAGE_KEYS.WORKOUTS) || [];
  },

  saveWorkout: (workout: Omit<StoredWorkout, 'id'>): StoredWorkout => {
    const workouts = storage.getWorkouts();
    const newWorkout: StoredWorkout = {
      ...workout,
      id: generateId(),
    };
    workouts.push(newWorkout);
    storage.set(STORAGE_KEYS.WORKOUTS, workouts);
    return newWorkout;
  },

  updateWorkout: (id: string, updates: Partial<StoredWorkout>): StoredWorkout | null => {
    const workouts = storage.getWorkouts();
    const index = workouts.findIndex(w => w.id === id);
    if (index === -1) return null;
    
    workouts[index] = { ...workouts[index], ...updates };
    storage.set(STORAGE_KEYS.WORKOUTS, workouts);
    return workouts[index];
  },

  deleteWorkout: (id: string): boolean => {
    const workouts = storage.getWorkouts();
    const filteredWorkouts = workouts.filter(w => w.id !== id);
    if (filteredWorkouts.length === workouts.length) return false;
    
    storage.set(STORAGE_KEYS.WORKOUTS, filteredWorkouts);
    return true;
  },

  getWorkoutsByDateRange: (startDate: string, endDate: string): StoredWorkout[] => {
    const workouts = storage.getWorkouts();
    return workouts.filter(workout => {
      const workoutDate = new Date(workout.date);
      const start = new Date(startDate);
      const end = new Date(endDate);
      return workoutDate >= start && workoutDate <= end;
    });
  },

  // Goal-specific functions
  getGoals: (): StoredGoal[] => {
    return storage.get<StoredGoal[]>(STORAGE_KEYS.GOALS) || [];
  },

  saveGoal: (goal: Omit<StoredGoal, 'id' | 'createdAt'>): StoredGoal => {
    const goals = storage.getGoals();
    const newGoal: StoredGoal = {
      ...goal,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    goals.push(newGoal);
    storage.set(STORAGE_KEYS.GOALS, goals);
    return newGoal;
  },

  updateGoal: (id: string, updates: Partial<StoredGoal>): StoredGoal | null => {
    const goals = storage.getGoals();
    const index = goals.findIndex(g => g.id === id);
    if (index === -1) return null;
    
    goals[index] = { ...goals[index], ...updates };
    storage.set(STORAGE_KEYS.GOALS, goals);
    return goals[index];
  },

  deleteGoal: (id: string): boolean => {
    const goals = storage.getGoals();
    const filteredGoals = goals.filter(g => g.id !== id);
    if (filteredGoals.length === goals.length) return false;
    
    storage.set(STORAGE_KEYS.GOALS, filteredGoals);
    return true;
  },

  // Profile functions
  getProfile: (): StoredProfile | null => {
    return storage.get<StoredProfile>(STORAGE_KEYS.PROFILE);
  },

  saveProfile: (profile: Omit<StoredProfile, 'createdAt' | 'updatedAt'>): StoredProfile => {
    const existingProfile = storage.getProfile();
    const now = new Date().toISOString();
    
    const newProfile: StoredProfile = {
      ...profile,
      createdAt: existingProfile?.createdAt || now,
      updatedAt: now,
    };
    
    storage.set(STORAGE_KEYS.PROFILE, newProfile);
    return newProfile;
  },

  updateProfile: (updates: Partial<StoredProfile>): StoredProfile | null => {
    const profile = storage.getProfile();
    if (!profile) return null;
    
    const updatedProfile: StoredProfile = {
      ...profile,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    
    storage.set(STORAGE_KEYS.PROFILE, updatedProfile);
    return updatedProfile;
  },

  // Measurements functions
  getMeasurements: (): StoredMeasurement[] => {
    return storage.get<StoredMeasurement[]>(STORAGE_KEYS.MEASUREMENTS) || [];
  },

  saveMeasurement: (measurement: Omit<StoredMeasurement, 'id'>): StoredMeasurement => {
    const measurements = storage.getMeasurements();
    const newMeasurement: StoredMeasurement = {
      ...measurement,
      id: generateId(),
    };
    measurements.push(newMeasurement);
    // Sort by date (newest first)
    measurements.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    storage.set(STORAGE_KEYS.MEASUREMENTS, measurements);
    return newMeasurement;
  },

  updateMeasurement: (id: string, updates: Partial<StoredMeasurement>): StoredMeasurement | null => {
    const measurements = storage.getMeasurements();
    const index = measurements.findIndex(m => m.id === id);
    if (index === -1) return null;
    
    measurements[index] = { ...measurements[index], ...updates };
    storage.set(STORAGE_KEYS.MEASUREMENTS, measurements);
    return measurements[index];
  },

  deleteMeasurement: (id: string): boolean => {
    const measurements = storage.getMeasurements();
    const filteredMeasurements = measurements.filter(m => m.id !== id);
    if (filteredMeasurements.length === measurements.length) return false;
    
    storage.set(STORAGE_KEYS.MEASUREMENTS, filteredMeasurements);
    return true;
  },

  getLatestMeasurement: (): StoredMeasurement | null => {
    const measurements = storage.getMeasurements();
    return measurements.length > 0 ? measurements[0] : null;
  },

  // Settings functions
  getSettings: (): StoredSettings => {
    return storage.get<StoredSettings>(STORAGE_KEYS.SETTINGS) || {
      theme: 'system',
      units: {
        weight: 'kg',
        height: 'cm',
        distance: 'km',
      },
      notifications: {
        workoutReminders: true,
        goalDeadlines: true,
        achievements: true,
      },
      privacy: {
        shareProgress: false,
        publicProfile: false,
      },
    };
  },

  saveSettings: (settings: StoredSettings): void => {
    storage.set(STORAGE_KEYS.SETTINGS, settings);
  },

  updateSettings: (updates: Partial<StoredSettings>): StoredSettings => {
    const currentSettings = storage.getSettings();
    const newSettings = { ...currentSettings, ...updates };
    storage.set(STORAGE_KEYS.SETTINGS, newSettings);
    return newSettings;
  },

  // Analytics and statistics
  getWorkoutStats: () => {
    const workouts = storage.getWorkouts();
    const now = new Date();
    const thisWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const thisWeekWorkouts = workouts.filter(w => new Date(w.date) >= thisWeek);
    const thisMonthWorkouts = workouts.filter(w => new Date(w.date) >= thisMonth);
    
    const totalDuration = workouts.reduce((sum, w) => sum + w.duration, 0);
    const totalCalories = workouts.reduce((sum, w) => sum + (w.caloriesBurned || 0), 0);
    
    return {
      totalWorkouts: workouts.length,
      thisWeekWorkouts: thisWeekWorkouts.length,
      thisMonthWorkouts: thisMonthWorkouts.length,
      totalDuration,
      totalCalories,
      averageDuration: workouts.length > 0 ? totalDuration / workouts.length : 0,
      workoutsByType: workouts.reduce((acc, w) => {
        acc[w.type] = (acc[w.type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
    };
  },

  // Export/Import functions
  exportData: () => {
    return {
      workouts: storage.getWorkouts(),
      goals: storage.getGoals(),
      profile: storage.getProfile(),
      measurements: storage.getMeasurements(),
      settings: storage.getSettings(),
      exportDate: new Date().toISOString(),
    };
  },

  importData: (data: any): boolean => {
    try {
      if (data.workouts) storage.set(STORAGE_KEYS.WORKOUTS, data.workouts);
      if (data.goals) storage.set(STORAGE_KEYS.GOALS, data.goals);
      if (data.profile) storage.set(STORAGE_KEYS.PROFILE, data.profile);
      if (data.measurements) storage.set(STORAGE_KEYS.MEASUREMENTS, data.measurements);
      if (data.settings) storage.set(STORAGE_KEYS.SETTINGS, data.settings);
      return true;
    } catch (error) {
      console.error('Error importing data:', error);
      return false;
    }
  },
};